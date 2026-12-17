// @vitest-environment jsdom
import AdminRefundDetailPage from "@/pages/admin/refunds/detail";
import type { RefundType } from "@/types/refund.type";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

const mockRefund = vi.hoisted(() => ({ data: null as RefundType | null }));

vi.mock("@/services/refund/queries/useGetRefund", () => ({
  useGetRefund: () => ({
    data: mockRefund.data,
    isLoading: false,
    isError: false,
  }),
}));

const makeRefund = (overrides: Partial<RefundType> = {}): RefundType => ({
  id: 22,
  orderId: 31,
  amount: 300,
  reason: "damaged item",
  image: "refund-evidence.jpg",
  imagePublicId: "refund-pid",
  status: "SUCCESS",
  voidedAt: null,
  voidedById: null,
  voidReason: null,
  createdAt: "2026-12-13T00:00:00.000Z",
  updatedAt: "2026-12-13T00:00:00.000Z",
  deletedAt: null,
  order: { id: 31, code: "AZUE-31" },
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
          <Route path="/admin/refunds/:id" element={<AdminRefundDetailPage />} />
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

  it("shows user-friendly status label", () => {
    mockRefund.data = makeRefund({ status: "SUCCESS" });
    renderPage();
    expect(screen.getByText("Successful")).toBeTruthy();
    expect(screen.queryByText("SUCCESS")).toBeNull();
  });

  it("shows void audit details when voided", () => {
    mockRefund.data = makeRefund({
      status: "VOIDED",
      voidedAt: "2026-12-14T00:00:00.000Z",
      voidedById: 9,
      voidReason: "duplicate refund",
    });
    renderPage();
    expect(screen.getByText(/Voided At/i)).toBeTruthy();
    expect(screen.getByText(/Voided By ID/i)).toBeTruthy();
    expect(screen.getByText(/duplicate refund/i)).toBeTruthy();
  });

  it("does not show void audit when not voided", () => {
    mockRefund.data = makeRefund({ status: "SUCCESS", voidedAt: null, voidReason: null });
    renderPage();
    expect(screen.queryByText(/Void Reason/i)).toBeNull();
    expect(screen.queryByText(/Voided By ID/i)).toBeNull();
  });
});
