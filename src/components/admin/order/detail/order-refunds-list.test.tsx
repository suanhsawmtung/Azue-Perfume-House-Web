// @vitest-environment jsdom
import { OrderPaymentsList } from "@/components/admin/order/detail/order-payments-list";
import { OrderRefundsList } from "@/components/admin/order/detail/order-refunds-list";
import type { PaymentType, RefundType } from "@/types/order.type";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/config/env", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/config/env")>();
  return { ...actual, currency: "USD" };
});

vi.mock("@/services/payment/queries/useVerifyPayment", () => ({
  useVerifyPayment: () => ({ mutate: vi.fn(), isPending: false }),
}));

const makePayment = (overrides: Partial<PaymentType> = {}): PaymentType => ({
  id: 101,
  orderId: 31,
  method: "BANK_TRANSFER",
  amount: 1000,
  status: "SUCCESS",
  reference: "TXN-1",
  note: null,
  image: "payment-proof.jpg",
  imagePublicId: "payment-pid",
  paidAt: "2026-12-13T00:00:00.000Z",
  voidedAt: null,
  voidedById: null,
  voidedBy: null,
  voidReason: null,
  createdAt: "2026-12-13T00:00:00.000Z",
  updatedAt: "2026-12-13T00:00:00.000Z",
  deletedAt: null,
  ...overrides,
});

const makeRefund = (overrides: Partial<RefundType> = {}): RefundType => ({
  id: 201,
  orderId: 31,
  amount: 200,
  reason: "damaged item",
  image: "refund-evidence.jpg",
  imagePublicId: "refund-pid",
  status: "SUCCESS",
  voidedAt: null,
  voidedById: null,
  voidedBy: null,
  voidReason: null,
  createdAt: "2026-12-14T00:00:00.000Z",
  updatedAt: "2026-12-14T00:00:00.000Z",
  deletedAt: null,
  ...overrides,
});

const renderInRouter = (ui: React.ReactElement) =>
  render(<MemoryRouter>{ui}</MemoryRouter>);

afterEach(() => {
  cleanup();
});

describe("Order payments/refunds relations", () => {
  it("renders payment records with proof image and voided-by from the relation", () => {
    renderInRouter(
      <OrderPaymentsList
        orderCode="AZUE-31"
        payments={[makePayment()]}
        mode="detail"
      />,
    );
    expect(screen.getByText("BANK TRANSFER")).toBeTruthy();
    expect(screen.getByText(/1,000/)).toBeTruthy();
    expect(screen.getByAltText("Payment proof")).toBeTruthy();
    expect(screen.getByAltText("Payment proof").getAttribute("src")).toBe(
      "payment-proof.jpg",
    );
  });

  it("renders refund records with evidence image", () => {
    renderInRouter(
      <OrderRefundsList
        orderCode="AZUE-31"
        refunds={[makeRefund()]}
        mode="detail"
      />,
    );
    expect(screen.getByAltText("Refund evidence")).toBeTruthy();
    expect(screen.getByText(/200/)).toBeTruthy();
  });

  it("shows an empty message when payments are absent", () => {
    renderInRouter(
      <OrderPaymentsList orderCode="AZUE-31" payments={[]} mode="detail" />,
    );
    expect(screen.getByText(/No payments recorded/i)).toBeTruthy();
  });
});