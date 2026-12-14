import { createCheckoutAttemptCoordinator } from "@/services/order/checkout-idempotency";
import type { CreatePaymentResponse } from "@/types/payment.type";
import { describe, expect, it, vi } from "vitest";
import {
  CustomerPaymentSubmissionError,
  PAYMENT_PROOF_MAX_SIZE_BYTES,
  extractPlacedOrderCode,
  submitCustomerPayment,
  submitPaymentForPlacedOrder,
  validatePaymentProofImage,
} from "./customer-payment";

const makeImage = ({
  name = "screenshot.png",
  type = "image/png",
  size = 4,
  lastModified = 1000,
}: {
  name?: string;
  type?: string;
  size?: number;
  lastModified?: number;
} = {}) => new File([new Uint8Array(size)], name, { type, lastModified });

const createSequentialKeyGenerator = () => {
  let counter = 0;
  return () => {
    counter += 1;
    return `00000000-0000-4000-8000-${String(counter).padStart(12, "0")}`;
  };
};

const makePaymentResponse = () =>
  ({
    success: true,
    message: "Payment submitted successfully.",
    data: { id: 7, status: "PENDING" },
  }) as unknown as CreatePaymentResponse;

type SubmitFn = (
  orderCode: string,
  formData: FormData,
  idempotencyKey: string,
) => Promise<CreatePaymentResponse>;

const makeSubmit = () => vi.fn<SubmitFn>(async () => makePaymentResponse());

const makeCoordinator = () =>
  createCheckoutAttemptCoordinator(createSequentialKeyGenerator());

const createDeferred = <T>() => {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

describe("validatePaymentProofImage", () => {
  it("accepts a png screenshot within the size limit", () => {
    expect(validatePaymentProofImage(makeImage())).toBeNull();
  });

  it("rejects unsupported file types", () => {
    expect(validatePaymentProofImage(makeImage({ type: "image/gif" }))).toBe(
      "Only .jpg, .jpeg and .png files are allowed.",
    );
  });

  it("rejects files larger than 5MB", () => {
    expect(
      validatePaymentProofImage(
        makeImage({
          type: "image/jpeg",
          size: PAYMENT_PROOF_MAX_SIZE_BYTES + 1,
        }),
      ),
    ).toBe("File size exceeds the maximum limit of 5MB.");
  });

  it("rejects empty or non-file values", () => {
    expect(validatePaymentProofImage(makeImage({ size: 0 }))).toBe(
      "Payment screenshot is required.",
    );
    expect(validatePaymentProofImage({} as File)).toBe(
      "Payment screenshot is required.",
    );
  });
});

describe("submitCustomerPayment", () => {
  it("sends only the screenshot image for the order with a generated idempotency key", async () => {
    const submit = makeSubmit();
    const coordinator = makeCoordinator();
    const image = makeImage();

    await submitCustomerPayment(
      { orderCode: "AZ-2026-001", image },
      { submit, coordinator },
    );

    expect(submit).toHaveBeenCalledTimes(1);
    const [orderCode, formData, idempotencyKey] = submit.mock.calls[0];
    expect(orderCode).toBe("AZ-2026-001");
    expect(formData.get("image")).toBe(image);
    expect(formData.get("amount")).toBeNull();
    expect(formData.get("note")).toBeNull();
    expect(idempotencyKey).toBe("00000000-0000-4000-8000-000000000001");
  });

  it("validates the image before calling the API", async () => {
    const submit = makeSubmit();
    const coordinator = makeCoordinator();

    await expect(
      submitCustomerPayment(
        { orderCode: "AZ-2026-001", image: makeImage({ type: "image/gif" }) },
        { submit, coordinator },
      ),
    ).rejects.toThrow("Only .jpg, .jpeg and .png files are allowed.");
    expect(submit).not.toHaveBeenCalled();
  });

  it("discards the key after a confirmed successful submission", async () => {
    const submit = makeSubmit();
    const coordinator = makeCoordinator();
    const image = makeImage();

    await submitCustomerPayment(
      { orderCode: "AZ-2026-001", image },
      { submit, coordinator },
    );
    await submitCustomerPayment(
      { orderCode: "AZ-2026-001", image },
      { submit, coordinator },
    );

    const keys = submit.mock.calls.map(([, , key]) => key);
    expect(keys[1]).not.toBe(keys[0]);
  });

  it("reuses the same key when retrying the same screenshot after a failure", async () => {
    const submit = vi
      .fn<SubmitFn>()
      .mockRejectedValueOnce(new Error("Network error"))
      .mockResolvedValue(makePaymentResponse());
    const coordinator = makeCoordinator();
    const image = makeImage();

    await expect(
      submitCustomerPayment(
        { orderCode: "AZ-2026-001", image },
        { submit, coordinator },
      ),
    ).rejects.toThrow("Network error");
    await submitCustomerPayment(
      { orderCode: "AZ-2026-001", image },
      { submit, coordinator },
    );

    const keys = submit.mock.calls.map(([, , key]) => key);
    expect(keys[1]).toBe(keys[0]);
  });

  it("generates a new key when the screenshot changes after a failure", async () => {
    const submit = vi
      .fn<SubmitFn>()
      .mockRejectedValueOnce(new Error("Network error"))
      .mockResolvedValue(makePaymentResponse());
    const coordinator = makeCoordinator();

    await expect(
      submitCustomerPayment(
        { orderCode: "AZ-2026-001", image: makeImage() },
        { submit, coordinator },
      ),
    ).rejects.toThrow("Network error");
    await submitCustomerPayment(
      {
        orderCode: "AZ-2026-001",
        image: makeImage({ name: "other.png", lastModified: 2000 }),
      },
      { submit, coordinator },
    );

    const keys = submit.mock.calls.map(([, , key]) => key);
    expect(keys[1]).not.toBe(keys[0]);
  });

  it("runs the submission only once for concurrent duplicate calls", async () => {
    const deferred = createDeferred<CreatePaymentResponse>();
    const submit = vi.fn<SubmitFn>(() => deferred.promise);
    const coordinator = makeCoordinator();
    const image = makeImage();

    const first = submitCustomerPayment(
      { orderCode: "AZ-2026-001", image },
      { submit, coordinator },
    );
    const second = submitCustomerPayment(
      { orderCode: "AZ-2026-001", image },
      { submit, coordinator },
    );

    expect(submit).toHaveBeenCalledTimes(1);

    deferred.resolve(makePaymentResponse());
    await expect(first).resolves.toMatchObject({ success: true });
    await expect(second).resolves.toMatchObject({ success: true });
  });
});

describe("extractPlacedOrderCode", () => {
  it("extracts the order code from a successful order response", () => {
    expect(
      extractPlacedOrderCode({
        success: true,
        data: { code: "AZ-2026-001" },
        message: "Order created successfully.",
      }),
    ).toBe("AZ-2026-001");
  });

  it("returns null when the order code is unavailable", () => {
    expect(extractPlacedOrderCode(null)).toBeNull();
    expect(extractPlacedOrderCode({ data: {} })).toBeNull();
    expect(extractPlacedOrderCode({ data: { code: 42 } })).toBeNull();
  });
});

describe("submitPaymentForPlacedOrder", () => {
  const orderResult = { success: true, data: { code: "AZ-2026-001" } };

  const makeCheckoutFormData = (image: File) => {
    const formData = new FormData();
    formData.append("customerName", "Aung Khant");
    formData.append("image", image);
    return formData;
  };

  it("submits the checkout screenshot against the placed order", async () => {
    const submit = makeSubmit();
    const result = await submitPaymentForPlacedOrder(
      orderResult,
      makeCheckoutFormData(makeImage()),
      { submit, coordinator: makeCoordinator() },
    );

    expect(result).toBe(true);
    expect(submit).toHaveBeenCalledTimes(1);
    expect(submit.mock.calls[0][0]).toBe("AZ-2026-001");
  });

  it("wraps payment failures so callers can tell the order was still created", async () => {
    const failure = new Error("Network error");
    const submit = vi.fn<SubmitFn>(async () => {
      throw failure;
    });

    await expect(
      submitPaymentForPlacedOrder(
        orderResult,
        makeCheckoutFormData(makeImage()),
        { submit, coordinator: makeCoordinator() },
      ),
    ).rejects.toMatchObject({
      name: "CustomerPaymentSubmissionError",
      orderCode: "AZ-2026-001",
      cause: failure,
    });
    await expect(
      submitPaymentForPlacedOrder(
        orderResult,
        makeCheckoutFormData(makeImage()),
        { submit, coordinator: makeCoordinator() },
      ),
    ).rejects.toBeInstanceOf(CustomerPaymentSubmissionError);
  });

  it("skips submission when the checkout payload has no screenshot or the order code is missing", async () => {
    const submit = makeSubmit();
    const coordinator = makeCoordinator();
    const formDataWithoutImage = new FormData();
    formDataWithoutImage.append("customerName", "Aung Khant");

    await expect(
      submitPaymentForPlacedOrder(orderResult, formDataWithoutImage, {
        submit,
        coordinator,
      }),
    ).resolves.toBe(false);
    await expect(
      submitPaymentForPlacedOrder(
        { success: true, data: {} },
        makeCheckoutFormData(makeImage()),
        { submit, coordinator },
      ),
    ).resolves.toBe(false);
    expect(submit).not.toHaveBeenCalled();
  });
});
