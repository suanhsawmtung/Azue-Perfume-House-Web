import {
  createCheckoutAttemptCoordinator,
  fingerprintCheckoutPayload,
  type CheckoutAttemptCoordinator,
} from "@/services/order/checkout-idempotency";
import type { CreatePaymentResponse } from "@/types/payment.type";
import { submitOrderPayment } from "./api";

export const PAYMENT_PROOF_MAX_SIZE_BYTES = 1024 * 1024 * 5;

const ALLOWED_PAYMENT_PROOF_TYPES = ["image/jpg", "image/jpeg", "image/png"];

export class CustomerPaymentSubmissionError extends Error {
  readonly orderCode: string;
  readonly cause: unknown;

  constructor(orderCode: string, cause: unknown) {
    super(`Payment screenshot could not be submitted for order ${orderCode}.`);
    this.name = "CustomerPaymentSubmissionError";
    this.orderCode = orderCode;
    this.cause = cause;
  }
}

export interface SubmitCustomerPaymentParams {
  orderCode: string;
  image: File;
}

export interface SubmitCustomerPaymentDeps {
  submit?: (
    orderCode: string,
    formData: FormData,
    idempotencyKey: string,
  ) => Promise<CreatePaymentResponse>;
  coordinator?: CheckoutAttemptCoordinator;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

export function validatePaymentProofImage(image: File): string | null {
  if (!(image instanceof File) || image.size === 0) {
    return "Payment screenshot is required.";
  }
  if (!ALLOWED_PAYMENT_PROOF_TYPES.includes(image.type)) {
    return "Only .jpg, .jpeg and .png files are allowed.";
  }
  if (image.size > PAYMENT_PROOF_MAX_SIZE_BYTES) {
    return "File size exceeds the maximum limit of 5MB.";
  }
  return null;
}

export function buildCustomerPaymentFormData(image: File): FormData {
  const formData = new FormData();
  formData.append("image", image);
  return formData;
}

export const customerPaymentCoordinator = createCheckoutAttemptCoordinator();

export async function submitCustomerPayment(
  params: SubmitCustomerPaymentParams,
  deps: SubmitCustomerPaymentDeps = {},
): Promise<CreatePaymentResponse> {
  const validationMessage = validatePaymentProofImage(params.image);
  if (validationMessage) {
    throw new Error(validationMessage);
  }

  const submit = deps.submit ?? submitOrderPayment;
  const coordinator = deps.coordinator ?? customerPaymentCoordinator;
  const formData = buildCustomerPaymentFormData(params.image);
  const fingerprint = `${params.orderCode}:${fingerprintCheckoutPayload(formData)}`;

  return coordinator.run(fingerprint, (idempotencyKey) =>
    submit(params.orderCode, formData, idempotencyKey),
  );
}

export function extractPlacedOrderCode(orderResult: unknown): string | null {
  if (!isRecord(orderResult)) return null;
  const data = orderResult.data;
  if (!isRecord(data)) return null;
  return typeof data.code === "string" && data.code ? data.code : null;
}

export async function submitPaymentForPlacedOrder(
  orderResult: unknown,
  checkoutFormData: FormData,
  deps: SubmitCustomerPaymentDeps = {},
): Promise<boolean> {
  const orderCode = extractPlacedOrderCode(orderResult);
  const image = checkoutFormData.get("image");
  if (!orderCode || !(image instanceof File)) {
    return false;
  }

  try {
    await submitCustomerPayment({ orderCode, image }, deps);
    return true;
  } catch (cause) {
    throw new CustomerPaymentSubmissionError(orderCode, cause);
  }
}
