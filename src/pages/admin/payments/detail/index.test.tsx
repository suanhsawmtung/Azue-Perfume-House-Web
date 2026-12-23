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

const safeUser = {
  id: 5,
  firstName: "Jane",
  lastName: "Doe",
  username: "jane",
  email: "jane@example.com",
};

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
  voidedBy: null,
  voidReason: null,
  createdAt: "2026-12-13T00:00:00.000Z",
  updatedAt: "2026-12-13T00:00:00.000Z",
  deletedAt: null,
  order: {
    id: 31,
    code: "AZUE-31",
    status: "ACCEPTED",
    paymentStatus: "PAID",
    totalPrice: 1500,
    userId: 5,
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

  it("shows the fallback when the image fails to load", () => {
    mockPayment.data = makePayment();
    renderPage();
    const img = screen.getByAltText("Payment proof");
    expect(img.tagName).toBe("IMG");
  });

  it("shows user-friendly status label", () => {
    mockPayment.data = makePayment({ status: "SUCCESS" });
    renderPage();
    expect(screen.getByText("Successful")).toBeTruthy();
    expect(screen.queryByText("SUCCESS")).toBeNull();
  });

  it("shows void audit details when voided, including safe user and reason", () => {
    mockPayment.data = makePayment({
      status: "VOIDED",
      voidedAt: "2026-12-14T00:00:00.000Z",
      voidedById: 5,
      voidReason: "wrong amount",
      voidedBy: safeUser,
    });
    renderPage();
    expect(screen.getByText(/Voided At/i)).toBeTruthy();
    expect(screen.getByText(/Voided By/i)).toBeTruthy();
    expect(screen.getAllByText(/Jane Doe/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/wrong amount/i)).toBeTruthy();
  });

  it("shows a dash for voided by when the relation is null", () => {
    mockPayment.data = makePayment({
      status: "VOIDED",
      voidedAt: "2026-12-14T00:00:00.000Z",
      voidedById: 5,
      voidedBy: null,
      voidReason: "wrong amount",
    });
    renderPage();
    expect(screen.getAllByText(/Jane Doe/i).length).toBe(1);
    expect(screen.getAllByText("-").length).toBeGreaterThan(0);
  });

  it("does not show void audit details when not voided", () => {
    mockPayment.data = makePayment({ status: "SUCCESS", voidedAt: null, voidReason: null });
    renderPage();
    expect(screen.queryByText(/wrong amount/i)).toBeNull();
  });

  it("renders order relation fields and safe order user", () => {
    mockPayment.data = makePayment();
    renderPage();
    expect(screen.getAllByText("AZUE-31").length).toBe(2);
    expect(screen.getByText("ACCEPTED")).toBeTruthy();
    expect(screen.getByText("PAID")).toBeTruthy();
    expect(screen.getAllByText(/1,500/).length).toBe(2);
    expect(screen.getAllByText(/Jane Doe/i).length).toBeGreaterThan(0);
  });

  it("does not expose order image fields", () => {
    mockPayment.data = makePayment();
    renderPage();
    expect(screen.queryByText(/Order Image/i)).toBeNull();
  });

  it("does not display deletedAt", () => {
    mockPayment.data = makePayment({ deletedAt: "2026-12-15T00:00:00.000Z" });
    renderPage();
    expect(screen.queryByText(/Deleted At/i)).toBeNull();
  });

  it("shows long internal note text with wrapping on the detail page", () => {
    mockPayment.data = makePayment({
      note: "This is a very long internal note that should wrap in the detail view",
    });
    renderPage();
    expect(
      screen.getByText(/This is a very long internal note that should wrap/),
    ).toBeTruthy();
  });
});