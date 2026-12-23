// @vitest-environment jsdom
import { PendingPaymentAlert } from "@/components/admin/order/actions/pending-payment-alert";
import type { PaymentType } from "@/types/order.type";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("./create-order-payment-dialog", () => ({
  CreateOrderPaymentDialog: ({
    children,
    open,
    pendingPayment,
  }: {
    children: React.ReactNode;
    open?: boolean;
    pendingPayment?: { id: number };
  }) => (
    <div>
      {children}
      {open ? <div data-testid="verify-dialog">dialog-{pendingPayment?.id}</div> : null}
    </div>
  ),
}));

const makePayment = (overrides: Partial<PaymentType> = {}): PaymentType => ({
  id: 11,
  orderId: 31,
  method: "BANK_TRANSFER",
  amount: null,
  status: "PENDING",
  reference: null,
  note: null,
  image: null,
  imagePublicId: null,
  paidAt: null,
  voidedAt: null,
  voidedById: null,
  voidedBy: null,
  voidReason: null,
  createdAt: "2026-12-13T00:00:00.000Z",
  updatedAt: "2026-12-13T00:00:00.000Z",
  deletedAt: null,
  ...overrides,
});

afterEach(() => {
  cleanup();
});

describe("PendingPaymentAlert", () => {
  it("renders nothing when there is no pending payment", () => {
    const { container } = render(
      <PendingPaymentAlert
        payments={[makePayment({ status: "SUCCESS", amount: 1500 })]}
        orderCode="ORD-1"
      />,
    );

    expect(container.firstChild).toBeNull();
  });

  it("renders all pending payments as compact cards", () => {
    render(
      <PendingPaymentAlert
        payments={[
          makePayment({ id: 1, amount: 1500, image: "proof-a.jpg" }),
          makePayment({ id: 2, method: "CASH", amount: null, image: null }),
          makePayment({ id: 3, status: "SUCCESS", amount: 500 }),
        ]}
        orderCode="ORD-1"
      />,
    );

    expect(screen.getByText(/Pending payments awaiting verification/i)).toBeTruthy();
    expect(screen.getAllByRole("button", { name: "Verify" })).toHaveLength(2);
    expect(screen.getByText(/1,500 MMK/)).toBeTruthy();
    expect(screen.getByText(/Amount not set/)).toBeTruthy();
    expect(screen.getByText(/No screenshot/)).toBeTruthy();
    expect(screen.getByAltText("Payment proof").getAttribute("src")).toContain("proof-a.jpg");
  });

  it("opens verify dialog for selected pending payment", () => {
    render(
      <PendingPaymentAlert
        payments={[makePayment({ id: 22, amount: 2000 })]}
        orderCode="ORD-9"
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Verify" }));

    expect(screen.getByTestId("verify-dialog").textContent).toContain("22");
  });
});
