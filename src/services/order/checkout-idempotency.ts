type CheckoutAttempt = {
  fingerprint: string;
  key: string;
};

export interface CheckoutAttemptCoordinator {
  getOrCreateKey: (fingerprint: string) => string;
  clearKey: () => void;
  isInFlight: () => boolean;
  run: <T>(
    fingerprint: string,
    attempt: (idempotencyKey: string) => Promise<T>,
  ) => Promise<T>;
}

export class CheckoutSubmissionInProgressError extends Error {
  readonly activeFingerprint: string;
  readonly incomingFingerprint: string;

  constructor(activeFingerprint: string, incomingFingerprint: string) {
    super(
      "A checkout submission with a different payload is already in progress.",
    );
    this.name = "CheckoutSubmissionInProgressError";
    this.activeFingerprint = activeFingerprint;
    this.incomingFingerprint = incomingFingerprint;
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const normalizeItemsField = (value: string): unknown => {
  const trimmed = value.trim();
  try {
    const parsed: unknown = JSON.parse(trimmed);
    if (!Array.isArray(parsed)) return trimmed;
    const quantities = new Map<number, number>();
    for (const entry of parsed) {
      if (!isRecord(entry)) return trimmed;
      const { productVariantId, quantity } = entry;
      if (
        typeof productVariantId !== "number" ||
        typeof quantity !== "number"
      ) {
        return trimmed;
      }
      quantities.set(
        productVariantId,
        (quantities.get(productVariantId) ?? 0) + quantity,
      );
    }
    return [...quantities.entries()]
      .sort(([left], [right]) => left - right)
      .map(([productVariantId, quantity]) => ({ productVariantId, quantity }));
  } catch {
    return trimmed;
  }
};

const fingerprintFileValue = (value: Blob): Record<string, unknown> => {
  const fileLike = value as {
    name?: unknown;
    lastModified?: unknown;
  };
  return {
    fileName: typeof fileLike.name === "string" ? fileLike.name : null,
    size: value.size,
    type: value.type || null,
    lastModified:
      typeof fileLike.lastModified === "number" ? fileLike.lastModified : null,
  };
};

const fingerprintFieldValue = (
  key: string,
  value: FormDataEntryValue,
): unknown => {
  if (typeof value === "string") {
    return key === "items" ? normalizeItemsField(value) : value.trim();
  }
  return fingerprintFileValue(value);
};

export function fingerprintCheckoutPayload(formData: FormData): string {
  const entries = [...formData.entries()].map(
    ([key, value]) =>
      [key, fingerprintFieldValue(key, value)] as [string, unknown],
  );
  entries.sort(([leftKey, leftValue], [rightKey, rightValue]) => {
    if (leftKey !== rightKey) return leftKey < rightKey ? -1 : 1;
    const leftSerialized = JSON.stringify(leftValue);
    const rightSerialized = JSON.stringify(rightValue);
    if (leftSerialized === rightSerialized) return 0;
    return leftSerialized < rightSerialized ? -1 : 1;
  });
  return JSON.stringify(entries);
}

export function createCheckoutAttemptCoordinator(
  generateKey: () => string = () => crypto.randomUUID(),
): CheckoutAttemptCoordinator {
  let current: CheckoutAttempt | null = null;
  let inFlight: Promise<unknown> | null = null;
  let inFlightFingerprint: string | null = null;

  const getOrCreateKey = (fingerprint: string): string => {
    if (!current || current.fingerprint !== fingerprint) {
      current = { fingerprint, key: generateKey() };
    }
    return current.key;
  };

  return {
    getOrCreateKey,
    clearKey: () => {
      current = null;
    },
    isInFlight: () => inFlight !== null,
    run: <T>(
      fingerprint: string,
      attempt: (idempotencyKey: string) => Promise<T>,
    ): Promise<T> => {
      if (inFlight) {
        if (inFlightFingerprint === fingerprint) {
          return inFlight as Promise<T>;
        }
        const rejected = Promise.reject<T>(
          new CheckoutSubmissionInProgressError(
            inFlightFingerprint ?? "",
            fingerprint,
          ),
        );
        rejected.catch(() => {});
        return rejected;
      }
      const idempotencyKey = getOrCreateKey(fingerprint);
      const promise = (async (): Promise<T> => {
        try {
          const result = await attempt(idempotencyKey);
          current = null;
          return result;
        } finally {
          inFlight = null;
          inFlightFingerprint = null;
        }
      })();
      inFlight = promise;
      inFlightFingerprint = fingerprint;
      return promise;
    },
  };
}

export const checkoutAttemptCoordinator = createCheckoutAttemptCoordinator();
