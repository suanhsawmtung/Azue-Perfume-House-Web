// @vitest-environment jsdom
import OrderHistoryPage from "@/pages/profile/orders/index";
import { useAuthStore } from "@/stores/auth.store";
import type { OrderType } from "@/types/order.type";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { useGetInfiniteOrdersMock } = vi.hoisted(() => ({
  useGetInfiniteOrdersMock: vi.fn(),
}));

vi.mock("@/services/order/queries/useGetInfiniteOrders", () => ({
  useGetInfiniteOrders: useGetInfiniteOrdersMock,
}));

const futureDeadline = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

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
      quantity: 1,
      price: 75,
      size: 50,
      image: null,
      product: { id: 1, name: "Perfume", slug: "perfume", brand: "AZUE" },
    },
  ],
  ...overrides,
});

const mockInfiniteOrders = (partial: Record<string, unknown> = {}) => {
  const refetch = vi.fn();
  useGetInfiniteOrdersMock.mockReturnValue({
    data: undefined,
    fetchNextPage: vi.fn(),
    hasNextPage: false,
    isFetchingNextPage: false,
    isLoading: false,
    isError: false,
    refetch,
    ...partial,
  });
  return { refetch };
};

const renderPage = () => {
  useAuthStore.setState({ authUser: { id: 9 } as never });
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <OrderHistoryPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
};

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  cleanup();
  useAuthStore.setState({ authUser: null });
});

describe("OrderHistoryPage states", () => {
  it("shows a loading spinner while orders are loading", () => {
    mockInfiniteOrders({ isLoading: true });

    const { container } = renderPage();

    expect(container.querySelector(".animate-spin")).toBeTruthy();
    expect(screen.queryByText("No orders found")).toBeNull();
  });

  it("shows the empty state when the customer has no orders", () => {
    mockInfiniteOrders({
      data: { pages: [{ items: [], nextCursor: null, totalCount: 0 }] },
    });

    renderPage();

    expect(screen.getByText("No orders found")).toBeTruthy();
  });

  it("shows an error state with retry when loading orders fails", () => {
    const { refetch } = mockInfiniteOrders({ isError: true });

    renderPage();

    expect(screen.getByText("Failed to load orders")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Retry/ }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it("renders orders with deadline and payment management from the list API", () => {
    mockInfiniteOrders({
      data: {
        pages: [{ items: [makeOrder()], nextCursor: null, totalCount: 1 }],
      },
    });

    renderPage();

    expect(screen.getByText("#AZUE31")).toBeTruthy();
    expect(screen.getByText(/Payment deadline:/)).toBeTruthy();
    expect(
      screen.getByRole("button", { name: /Manage Payment Proof/ }),
    ).toBeTruthy();
  });
});
