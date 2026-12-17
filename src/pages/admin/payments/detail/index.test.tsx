// @vitest-environment jsdom
import AdminPaymentDetailPage from "@/pages/admin/payments/detail";
import type { PaymentType } from "@/types/payment.type";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

const mockPayment = vi.hoisted(() => ({ data: null as PaymentType | null }));

vi.mock("@/services/payment/queries/useGetPayment", () => ({
  useGetPayment: () => ({
    data: mockPayment.data,
    isLoading: false,
    isError: false,
  }),
}));

const makePayment = (overrides: Partial<PaymentType> = {}): PaymentType => ({
  id: 11,
  orderId: 31,
  method: "BANK_TRANSFER",
  amount: 1500,
  status: "SUCCESS",
  reference: "TXN123",
  note: "note",
  image: "payment-proof.jpg",
  imagePublicId: "pid",
  paidAt: "2026-12-13T00:00:00.000Z",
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
      <MemoryRouter initialEntries={["/admin/payments/11"]}>
        <Routes>
          <Route path="/admin/payments/:id" element={<AdminPaymentDetailPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
};

afterEach(() => {
  cleanup();
  mockPayment.data = null;
});

describe("AdminPaymentDetailPage", () => {
  it("renders the payment screenshot when an image is present", () => {
    mockPayment.data = makePayment();
    renderPage();
    const img = screen.getByAltText("Payment proof");
    expect(img.getAttribute("src")).toContain("payment-proof.jpg");
  });

  it("shows a placeholder when no image is present", () => {
    mockPayment.data = makePayment({ image: null });
    renderPage();
    expect(screen.getByText(/No payment screenshot uploaded/i)).toBeTruthy();
  });

  it("shows user-friendly status label", () => {
    mockPayment.data = makePayment({ status: "SUCCESS" });
    renderPage();
    expect(screen.getByText("Successful")).toBeTruthy();
    expect(screen.queryByText("SUCCESS")).toBeNull();
  });

  it("shows void audit details when voided", () => {
    mockPayment.data = makePayment({
      status: "VOIDED",
      voidedAt: "2026-12-14T00:00:00.000Z",
      voidedById: 7,
      voidReason: "wrong amount",
    });
    renderPage();
    expect(screen.getByText(/Voided At/i)).toBeTruthy();
    expect(screen.getByText(/Voided By ID/i)).toBeTruthy();
    expect(screen.getByText(/wrong amount/i)).toBeTruthy();
  });

  it("does not show void audit when not voided", () => {
    mockPayment.data = makePayment({ status: "SUCCESS", voidedAt: null, voidReason: null });
    renderPage();
    expect(screen.queryByText(/Void Reason/i)).toBeNull();
    expect(screen.queryByText(/Voided By ID/i)).toBeNull();
  });
});
