// @vitest-environment jsdom
import { PendingPaymentAlert } from "@/components/admin/order/actions/pending-payment-alert";
import type { PaymentType } from "@/types/order.type";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/services/payment/queries/useVerifyPayment", () => ({
  useVerifyPayment: () => ({ mutate: vi.fn(), isPending: false }),
}));

const makePayment = (overrides: Partial<PaymentType> = {}): PaymentType => ({
  id: 11,
  orderId: 31,
  method: "BANK_TRANSFER",
  amount: null,
  status: "PENDING",
  reference: null,
  note: null,
  paidAt: null,
  createdAt: "2026-12-13T00:00:00.000Z",
  updatedAt: "2026-12-13T00:00:00.000Z",
  deletedAt: null,
  ...overrides,
});

afterEach(() => {
  cleanup();
});

describe("PendingPaymentAlert", () => {
  it("renders a customer-submitted pending payment with null amount without crashing", () => {
    render(<PendingPaymentAlert payments={[makePayment()]} />);

    expect(screen.getByText(/awaiting verification/i)).toBeTruthy();
    expect(screen.getByText(/amount pending verification/i)).toBeTruthy();
    expect(screen.queryByText(/NaN/)).toBeNull();
    expect(screen.getByRole("button", { name: /Mark as Successful/i })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Mark as Failed/i })).toBeTruthy();
  });

  it("shows the formatted amount for a pending payment with a numeric amount", () => {
    render(<PendingPaymentAlert payments={[makePayment({ amount: 1500 })]} />);

    expect(screen.getByText(/1,500/)).toBeTruthy();
    expect(screen.queryByText(/amount pending verification/i)).toBeNull();
  });

  it("renders nothing when there is no pending payment", () => {
    const { container } = render(
      <PendingPaymentAlert payments={[makePayment({ status: "SUCCESS", amount: 1500 })]} />,
    );

    expect(container.firstChild).toBeNull();
  });
});
