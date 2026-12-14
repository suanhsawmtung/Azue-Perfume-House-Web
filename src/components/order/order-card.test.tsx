// @vitest-environment jsdom
import { OrderCard } from "@/components/order/order-card";
import { formatDateTime } from "@/lib/utils";
import type { OrderType } from "@/types/order.type";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

const futureDeadline = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
const pastDeadline = new Date(Date.now() - 60 * 1000).toISOString();

const makeOrder = (overrides: Partial<OrderType> = {}): OrderType => ({
  id: 31,
  code: "AZUE31",
  image: null,
  status: "PENDING",
  paymentStatus: "UNPAID",
  paymentSubmissionDeadline: futureDeadline,
  createdAt: "2026-12-13T00:00:00.000Z",
  totalPrice: 75,
  customerAddress: "Address",
  customerName: "Customer",
  customerNotes: null,
  customerPhone: "0912345678",
  cancelledReason: null,
  rejectedReason: null,
  totalPaidAmount: 0,
  totalRefundAmount: 0,
  orderItems: [
    {
      quantity: 2,
      price: 75,
      size: 50,
      image: null,
      product: { id: 1, name: "Perfume", slug: "perfume", brand: "AZUE" },
    },
  ],
  ...overrides,
});

const renderOrderCard = (order: OrderType) => {
  const props = {
    order,
    cancellingOrderCode: null,
    setCancellingOrderCode: vi.fn(),
    setReceiptOpen: vi.fn(),
    setPaymentProofOpen: vi.fn(),
    setPaymentManagementOpen: vi.fn(),
    setSelectedOrder: vi.fn(),
  };
  render(
    <MemoryRouter>
      <OrderCard {...props} />
    </MemoryRouter>,
  );
  return props;
};

afterEach(() => {
  cleanup();
});

describe("OrderCard payment deadline and status display", () => {
  it("shows order code, statuses, totals, and the persisted payment deadline", () => {
    renderOrderCard(makeOrder());

    expect(screen.getByText("#AZUE31")).toBeTruthy();
    expect(screen.getByText("PENDING")).toBeTruthy();
    expect(screen.getByText("UNPAID")).toBeTruthy();
    expect(
      screen.getByText(`Payment deadline: ${formatDateTime(futureDeadline)}`, {
        exact: false,
      }),
    ).toBeTruthy();
  });

  it("shows the Manage Payment Proof action for an eligible order and opens the dialog on click", () => {
    const props = renderOrderCard(makeOrder());

    const button = screen.getByRole("button", {
      name: /Manage Payment Proof/,
    });
    fireEvent.click(button);

    expect(props.setSelectedOrder).toHaveBeenCalledWith(
      expect.objectContaining({ code: "AZUE31" }),
    );
    expect(props.setPaymentManagementOpen).toHaveBeenCalledWith(true);
  });

  it("marks a past deadline as expired and hides payment management", () => {
    renderOrderCard(makeOrder({ paymentSubmissionDeadline: pastDeadline }));

    expect(screen.getByText("(expired)")).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: /Manage Payment Proof/ }),
    ).toBeNull();
  });

  it("handles a null deadline without showing deadline text or payment management", () => {
    renderOrderCard(makeOrder({ paymentSubmissionDeadline: null }));

    expect(screen.queryByText(/Payment deadline:/)).toBeNull();
    expect(
      screen.queryByRole("button", { name: /Manage Payment Proof/ }),
    ).toBeNull();
  });

  it("hides payment management for paid orders even before the deadline", () => {
    renderOrderCard(makeOrder({ paymentStatus: "PAID", totalPaidAmount: 75 }));

    expect(screen.getByText("PAID")).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: /Manage Payment Proof/ }),
    ).toBeNull();
  });

  it("hides payment management for shipped orders even before the deadline", () => {
    renderOrderCard(makeOrder({ status: "SHIPPED" }));

    expect(screen.getByText("SHIPPED")).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: /Manage Payment Proof/ }),
    ).toBeNull();
  });
});
