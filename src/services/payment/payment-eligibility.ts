import type { OrderPaymentStatus, OrderStatus } from "@/types/order.type";

export interface CustomerPaymentOrderFields {
  status: OrderStatus;
  paymentStatus: OrderPaymentStatus;
  paymentSubmissionDeadline: string | null;
}

const MANAGEABLE_ORDER_STATUSES: OrderStatus[] = ["PENDING", "ACCEPTED"];

const MANAGEABLE_PAYMENT_STATUSES: OrderPaymentStatus[] = [
  "UNPAID",
  "PARTIALLY_PAID",
  "FAILED",
];

export function parsePaymentDeadline(
  deadline: string | null | undefined,
): Date | null {
  if (!deadline) return null;
  const parsed = new Date(deadline);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function isPaymentDeadlineActive(
  deadline: string | null | undefined,
  now: Date = new Date(),
): boolean {
  const parsedDeadline = parsePaymentDeadline(deadline);
  return parsedDeadline !== null && parsedDeadline.getTime() > now.getTime();
}

export function isPaymentDeadlineExpired(
  deadline: string | null | undefined,
  now: Date = new Date(),
): boolean {
  const parsedDeadline = parsePaymentDeadline(deadline);
  return parsedDeadline !== null && parsedDeadline.getTime() <= now.getTime();
}

export function canManageCustomerPayment(
  order: CustomerPaymentOrderFields,
  now: Date = new Date(),
): boolean {
  return (
    isPaymentDeadlineActive(order.paymentSubmissionDeadline, now) &&
    MANAGEABLE_ORDER_STATUSES.includes(order.status) &&
    MANAGEABLE_PAYMENT_STATUSES.includes(order.paymentStatus)
  );
}
