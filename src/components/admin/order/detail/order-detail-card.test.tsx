// @vitest-environment jsdom
import OrderDetailCard from "@/components/admin/order/detail/order-detail-card";
import type { OrderDetailType } from "@/types/order.type";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/config/env", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/config/env")>();
  return { ...actual, currency: "USD" };
});

const safeUser = {
  id: 9,
  firstName: "John",
  lastName: "Smith",
  username: "john",
  phone: null,
  email: "john@example.com",
};

const makeOrder = (overrides: Partial<OrderDetailType> = {}): OrderDetailType => ({
  id: 31,
  code: "AZUE-31",
  totalPrice: 1000,
  status: "DONE",
  paymentStatus: "PAID",
  customerName: null,
  customerPhone: null,
  customerAddress: null,
  customerNotes: null,
  rejectedReason: null,
  cancelledReason: null,
  createdAt: "2026-12-13T00:00:00.000Z",
  updatedAt: "2026-12-13T00:00:00.000Z",
  deletedAt: null,
  userId: 9,
  source: "CUSTOMER",
  user: safeUser,
  orderItems: [],
  payments: [],
  refunds: [],
  totalPaidAmount: 1000,
  totalRefundAmount: 0,
  ...overrides,
});

const renderCard = (order: OrderDetailType) =>
  render(
    <MemoryRouter>
      <OrderDetailCard order={order} />
    </MemoryRouter>,
  );

afterEach(() => {
  cleanup();
});

describe("OrderDetailCard", () => {
  it("shows the order image when present and does not label it a payment slip", () => {
    renderCard(makeOrder({ image: "order-cover.jpg" } as Partial<OrderDetailType>));
    const img = screen.getByAltText("Order AZUE-31");
    expect(img.getAttribute("src")).toContain("order-cover.jpg");
    expect(screen.queryByText(/No Payment Slip/i)).toBeNull();
  });

  it("shows a placeholder when there is no order image", () => {
    renderCard(makeOrder({ image: undefined } as Partial<OrderDetailType>));
    expect(screen.getByText(/No Order Image/i)).toBeTruthy();
  });

  it("renders totals and order dates", () => {
    renderCard(makeOrder());
    expect(screen.getAllByText(/1,000/).length).toBe(2);
    expect(screen.getByText(/Dec 13, 2026/)).toBeTruthy();
  });

  it("does not crash when payments or refunds relations are absent", () => {
    renderCard(makeOrder({ payments: undefined as unknown as [], refunds: undefined as unknown as [] }));
    expect(screen.getAllByText(/1,000 USD/).length).toBe(2);
  });
});