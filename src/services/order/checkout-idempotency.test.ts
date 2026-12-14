import { describe, expect, it, vi } from "vitest";
import {
  CheckoutSubmissionInProgressError,
  createCheckoutAttemptCoordinator,
  fingerprintCheckoutPayload,
} from "./checkout-idempotency";

const buildFormData = ({
  customerName = "Aung Khant",
  customerPhone = "09123456789",
  customerAddress = "123 Main Street",
  customerNotes = "",
  items = [{ productVariantId: 12, quantity: 2 }],
  image,
  reverseOrder = false,
}: {
  customerName?: string;
  customerPhone?: string;
  customerAddress?: string;
  customerNotes?: string;
  items?: { productVariantId: number; quantity: number }[];
  image?: File;
  reverseOrder?: boolean;
} = {}) => {
  const entries: [string, string | File][] = [
    ["customerName", customerName],
    ["customerPhone", customerPhone],
    ["customerAddress", customerAddress],
    ["items", JSON.stringify(items)],
  ];
  if (image) entries.push(["image", image]);
  if (customerNotes) entries.push(["customerNotes", customerNotes]);
  if (reverseOrder) entries.reverse();
  const formData = new FormData();
  entries.forEach(([key, value]) => formData.append(key, value));
  return formData;
};

const createSequentialKeyGenerator = () => {
  let counter = 0;
  return () => {
    counter += 1;
    return `00000000-0000-4000-8000-${String(counter).padStart(12, "0")}`;
  };
};

const createDeferred = <T>() => {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

describe("fingerprintCheckoutPayload", () => {
  it("produces the same fingerprint for identical payloads regardless of append order", () => {
    const first = buildFormData();
    const second = buildFormData({ reverseOrder: true });
    expect(fingerprintCheckoutPayload(first)).toBe(
      fingerprintCheckoutPayload(second),
    );
  });

  it("trims customer fields like the backend request hash", () => {
    expect(
      fingerprintCheckoutPayload(
        buildFormData({ customerName: "  Aung Khant  " }),
      ),
    ).toBe(fingerprintCheckoutPayload(buildFormData()));
  });

  it("produces a different fingerprint when customer details change", () => {
    expect(
      fingerprintCheckoutPayload(
        buildFormData({ customerAddress: "456 Other Street" }),
      ),
    ).not.toBe(fingerprintCheckoutPayload(buildFormData()));
  });

  it("produces a different fingerprint when an item quantity changes", () => {
    expect(
      fingerprintCheckoutPayload(
        buildFormData({ items: [{ productVariantId: 12, quantity: 3 }] }),
      ),
    ).not.toBe(fingerprintCheckoutPayload(buildFormData()));
  });

  it("aggregates and sorts items like the backend reservation request", () => {
    const split = buildFormData({
      items: [
        { productVariantId: 18, quantity: 1 },
        { productVariantId: 12, quantity: 1 },
        { productVariantId: 12, quantity: 2 },
      ],
    });
    const combined = buildFormData({
      items: [
        { productVariantId: 12, quantity: 3 },
        { productVariantId: 18, quantity: 1 },
      ],
    });
    expect(fingerprintCheckoutPayload(split)).toBe(
      fingerprintCheckoutPayload(combined),
    );
  });

  it("produces a different fingerprint when the attached image changes", () => {
    const first = new File(["a"], "screenshot.png", {
      type: "image/png",
      lastModified: 1000,
    });
    const same = new File(["a"], "screenshot.png", {
      type: "image/png",
      lastModified: 1000,
    });
    const different = new File(["ab"], "screenshot.png", {
      type: "image/png",
      lastModified: 2000,
    });
    expect(fingerprintCheckoutPayload(buildFormData({ image: first }))).toBe(
      fingerprintCheckoutPayload(buildFormData({ image: same })),
    );
    expect(
      fingerprintCheckoutPayload(buildFormData({ image: different })),
    ).not.toBe(fingerprintCheckoutPayload(buildFormData({ image: first })));
  });
});

describe("createCheckoutAttemptCoordinator", () => {
  it("reuses the key for the same fingerprint and generates a new one when the payload changes", () => {
    const coordinator = createCheckoutAttemptCoordinator(
      createSequentialKeyGenerator(),
    );
    const firstKey = coordinator.getOrCreateKey("fingerprint-a");
    expect(coordinator.getOrCreateKey("fingerprint-a")).toBe(firstKey);
    expect(coordinator.getOrCreateKey("fingerprint-b")).not.toBe(firstKey);
  });

  it("generates a new key after the current key is cleared", () => {
    const coordinator = createCheckoutAttemptCoordinator(
      createSequentialKeyGenerator(),
    );
    const firstKey = coordinator.getOrCreateKey("fingerprint-a");
    coordinator.clearKey();
    expect(coordinator.getOrCreateKey("fingerprint-a")).not.toBe(firstKey);
  });

  it("discards the key after a confirmed successful attempt", async () => {
    const coordinator = createCheckoutAttemptCoordinator(
      createSequentialKeyGenerator(),
    );
    const seenKeys: string[] = [];
    const attempt = async (key: string) => {
      seenKeys.push(key);
      return { success: true };
    };

    await coordinator.run("fingerprint-a", attempt);
    await coordinator.run("fingerprint-a", attempt);

    expect(seenKeys).toHaveLength(2);
    expect(seenKeys[1]).not.toBe(seenKeys[0]);
  });

  it("reuses the same key when retrying the same payload after a failure", async () => {
    const coordinator = createCheckoutAttemptCoordinator(
      createSequentialKeyGenerator(),
    );
    const seenKeys: string[] = [];
    let shouldFail = true;
    const attempt = async (key: string) => {
      seenKeys.push(key);
      if (shouldFail) throw new Error("Network error");
      return { success: true };
    };

    await expect(coordinator.run("fingerprint-a", attempt)).rejects.toThrow(
      "Network error",
    );
    shouldFail = false;
    await coordinator.run("fingerprint-a", attempt);

    expect(seenKeys).toHaveLength(2);
    expect(seenKeys[1]).toBe(seenKeys[0]);
  });

  it("generates a new key when the payload changes after a failure", async () => {
    const coordinator = createCheckoutAttemptCoordinator(
      createSequentialKeyGenerator(),
    );
    const seenKeys: string[] = [];
    const attempt = async (key: string) => {
      seenKeys.push(key);
      throw new Error("Network error");
    };

    await expect(coordinator.run("fingerprint-a", attempt)).rejects.toThrow();
    await expect(coordinator.run("fingerprint-b", attempt)).rejects.toThrow();

    expect(seenKeys).toHaveLength(2);
    expect(seenKeys[1]).not.toBe(seenKeys[0]);
  });

  it("runs the attempt only once for concurrent duplicate submissions", async () => {
    const coordinator = createCheckoutAttemptCoordinator(
      createSequentialKeyGenerator(),
    );
    const deferred = createDeferred<string>();
    const attempt = vi.fn(() => deferred.promise);

    const first = coordinator.run("fingerprint-a", attempt);
    const second = coordinator.run("fingerprint-a", attempt);

    expect(attempt).toHaveBeenCalledTimes(1);
    expect(coordinator.isInFlight()).toBe(true);

    deferred.resolve("created");
    await expect(first).resolves.toBe("created");
    await expect(second).resolves.toBe("created");
    expect(coordinator.isInFlight()).toBe(false);
  });

  it("rejects a different payload while an attempt is in flight and never runs it", async () => {
    const coordinator = createCheckoutAttemptCoordinator(
      createSequentialKeyGenerator(),
    );
    const deferred = createDeferred<string>();
    const firstAttempt = vi.fn<(key: string) => Promise<string>>(
      () => deferred.promise,
    );
    const secondAttempt = vi.fn<(key: string) => Promise<string>>(
      async () => "second",
    );
    const secondSuccess = vi.fn();

    const first = coordinator.run("fingerprint-a", firstAttempt);
    const second = coordinator.run("fingerprint-b", secondAttempt);
    second.then(
      () => secondSuccess(),
      () => {},
    );

    await expect(second).rejects.toBeInstanceOf(
      CheckoutSubmissionInProgressError,
    );
    await expect(second).rejects.toMatchObject({
      name: "CheckoutSubmissionInProgressError",
      activeFingerprint: "fingerprint-a",
      incomingFingerprint: "fingerprint-b",
    });
    expect(firstAttempt).toHaveBeenCalledTimes(1);
    expect(secondAttempt).not.toHaveBeenCalled();
    expect(coordinator.isInFlight()).toBe(true);

    deferred.resolve("first");
    await expect(first).resolves.toBe("first");
    expect(secondSuccess).not.toHaveBeenCalled();
    expect(coordinator.isInFlight()).toBe(false);
  });

  it("submits a changed payload with a new key after the in-flight attempt settles", async () => {
    const coordinator = createCheckoutAttemptCoordinator(
      createSequentialKeyGenerator(),
    );
    const deferred = createDeferred<string>();
    const firstKeys: string[] = [];
    const first = coordinator.run("fingerprint-a", async (key) => {
      firstKeys.push(key);
      return deferred.promise;
    });
    const rejected = coordinator.run("fingerprint-b", async () => "second");
    await expect(rejected).rejects.toBeInstanceOf(
      CheckoutSubmissionInProgressError,
    );

    deferred.resolve("first");
    await expect(first).resolves.toBe("first");

    const secondKey = await coordinator.run(
      "fingerprint-b",
      async (key) => key,
    );
    expect(secondKey).not.toBe(firstKeys[0]);
  });
});
