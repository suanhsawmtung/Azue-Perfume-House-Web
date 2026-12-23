// @vitest-environment jsdom
import AdminRefundDetailPage from "@/pages/admin/refunds/detail";
import type { RefundType } from "@/types/refund.type";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/config/env", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/config/env")>();
  return { ...actual, currency: "USD" };
});

const mockRefund = vi.hoisted(() => ({ data: null as RefundType | null }));

vi.mock("@/services/refund/queries/useGetRefund", () => ({
  useGetRefund: () => ({
    data: mockRefund.data,
    isLoading: false,
    isError: false,
  }),
}));

const safeUser = {
  id: 9,
  firstName: "John",
  lastName: "Smith",
  username: "john",
  email: "john@example.com",
};

const makeRefund = (overrides: Partial<RefundType> = {}): RefundType => ({
  id: 22,
  orderId: 31,
  amount: 300,
  reason: "damaged item",
  image: "refund-evidence.jpg",
  imagePublicId: "refund-pid",
  voidedAt: null,
  voidedById: null,
  voidedBy: null,
  voidReason: null,
  createdAt: "2026-12-13T00:00:00.000Z",
  updatedAt: "2026-12-13T00:00:00.000Z",
  deletedAt: null,
  status: "SUCCESS",
  order: {
    id: 31,
    code: "AZUE-31",
    status: "DONE",
    paymentStatus: "REFUNDED",
    totalPrice: 1000,
    userId: 9,
    user: safeUser,
  },
  ...overrides,
});

const renderPage = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={["/admin/refunds/22"]}>
        <Routes>
          <Route
            path="/admin/refunds/:id"
            element={<AdminRefundDetailPage />}
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
};

afterEach(() => {
  cleanup();
  mockRefund.data = null;
});

describe("AdminRefundDetailPage", () => {
  it("formats the refund amount with the shared currency formatter", () => {
    mockRefund.data = makeRefund({ amount: 1500 });
    renderPage();

    expect(screen.getAllByText(/1,500 USD/).length).toBeGreaterThan(0);
  });

  it("renders the refund image when present", () => {
    mockRefund.data = makeRefund();
    renderPage();
    const img = screen.getByAltText("Refund evidence");
    expect(img.getAttribute("src")).toContain("refund-evidence.jpg");
  });

  it("shows a placeholder when no image is present", () => {
    mockRefund.data = makeRefund({ image: null });
    renderPage();
    expect(screen.getByText(/No refund image uploaded/i)).toBeTruthy();
  });

  it("falls back to a placeholder when the image fails to load", () => {
    mockRefund.data = makeRefund();
    renderPage();
    const img = screen.getByAltText("Refund evidence");
    expect(img.tagName).toBe("IMG");
    fireEvent.error(img);
    expect(screen.queryByAltText("Refund evidence")).toBeNull();
  });

  it("shows user-friendly status label", () => {
    mockRefund.data = makeRefund({ status: "SUCCESS" });
    renderPage();
    expect(screen.getByText("Successful")).toBeTruthy();
    expect(screen.queryByText("SUCCESS")).toBeNull();
  });

  it("shows updatedAt and does not display deletedAt", () => {
    mockRefund.data = makeRefund({ deletedAt: "2026-12-15T00:00:00.000Z" });
    renderPage();
    expect(screen.getByText(/Updated At/i)).toBeTruthy();
    expect(screen.getAllByText(/Dec 13, 2026/).length).toBeGreaterThan(0);
    expect(screen.queryByText(/Deleted At/i)).toBeNull();
  });

  it("shows long reason text with wrapping on the detail page", () => {
    mockRefund.data = makeRefund({
      reason: "This is a very long refund reason that should wrap in the detail view",
    });
    renderPage();
    expect(
      screen.getByText(/This is a very long refund reason that should wrap/),
    ).toBeTruthy();
  });

  it("shows order relation fields and safe order user", () => {
    mockRefund.data = makeRefund();
    renderPage();
    expect(screen.getAllByText("AZUE-31").length).toBeGreaterThan(0);
    expect(screen.getByText("DONE")).toBeTruthy();
    expect(screen.getByText("REFUNDED")).toBeTruthy();
    expect(screen.getAllByText(/John Smith/i).length).toBeGreaterThan(0);
  });

  it("shows void audit details when voided, including safe user and reason", () => {
    mockRefund.data = makeRefund({
      status: "VOIDED",
      voidedAt: "2026-12-14T00:00:00.000Z",
      voidedById: 9,
      voidReason: "duplicate refund",
      voidedBy: safeUser,
    });
    renderPage();
    expect(screen.getByText(/Voided At/i)).toBeTruthy();
    expect(screen.getByText(/Voided By/i)).toBeTruthy();
    expect(screen.getAllByText(/John Smith/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/duplicate refund/i)).toBeTruthy();
  });

  it("shows a dash for voided by when the relation is null", () => {
    mockRefund.data = makeRefund({
      status: "VOIDED",
      voidedAt: "2026-12-14T00:00:00.000Z",
      voidedById: 9,
      voidedBy: null,
      voidReason: "duplicate refund",
    });
    renderPage();
    expect(screen.getAllByText(/John Smith/i).length).toBe(1);
    expect(screen.getAllByText("-").length).toBeGreaterThan(0);
  });

  it("does not show void reason value when not voided", () => {
    mockRefund.data = makeRefund({
      status: "SUCCESS",
      voidedAt: null,
      voidReason: null,
    });
    renderPage();
    expect(screen.queryByText(/duplicate refund/i)).toBeNull();
  });
});
