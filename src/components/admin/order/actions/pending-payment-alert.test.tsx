// @vitest-environment jsdom
import { PendingPaymentAlert } from "@/components/admin/order/actions/pending-payment-alert";
import type { PaymentType } from "@/types/order.type";
import { cleanup, render, screen, fireEvent } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

// Mock useVerifyPayment at module level
const mockMutate = vi.fn();
const mockIsPending = { value: false };

vi.mock("@/services/payment/queries/useVerifyPayment", () => ({
  useVerifyPayment: () => ({ mutate: mockMutate, isPending: mockIsPending.value }),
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
  voidReason: null,
  createdAt: "2026-12-13T00:00:00.000Z",
  updatedAt: "2026-12-13T00:00:00.000Z",
  deletedAt: null,
  ...overrides,
});

const resetMocks = () => {
  mockMutate.mockClear();
  mockIsPending.value = false;
};

afterEach(() => {
  cleanup();
  resetMocks();
});

describe("PendingPaymentAlert", () => {
  it("renders a customer-submitted pending payment with null amount without crashing", () => {
    render(<PendingPaymentAlert payments={[makePayment()]} orderTotalPrice={1000} orderTotalPaidAmount={0} />);

    expect(screen.getByText(/awaiting verification/i)).toBeTruthy();
    expect(screen.getByText(/amount pending verification/i)).toBeTruthy();
    expect(screen.queryByText(/NaN/)).toBeNull();
    expect(screen.getByRole("button", { name: /Mark as Successful/i })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Mark as Failed/i })).toBeTruthy();
  });

  it("shows the formatted amount for a pending payment with a numeric amount", () => {
    render(<PendingPaymentAlert payments={[makePayment({ amount: 1500 })]} orderTotalPrice={1000} orderTotalPaidAmount={0} />);

    expect(screen.getByText(/1,500/)).toBeTruthy();
    expect(screen.queryByText(/amount pending verification/i)).toBeNull();
  });

  it("renders nothing when there is no pending payment", () => {
    const { container } = render(
      <PendingPaymentAlert payments={[makePayment({ status: "SUCCESS", amount: 1500 })]} orderTotalPrice={1000} orderTotalPaidAmount={0} />,
    );

    expect(container.firstChild).toBeNull();
  });

  it("renders payment screenshot when image is available", () => {
    render(
      <PendingPaymentAlert 
        payments={[makePayment({ image: "payment-proof.jpg", imagePublicId: "pid" })]} 
        orderTotalPrice={1000} 
        orderTotalPaidAmount={0} 
      />,
    );

    const img = screen.getByAltText("Payment proof");
    expect(img.getAttribute("src")).toContain("payment-proof.jpg");
  });

  it("shows placeholder when no screenshot is available", () => {
    render(<PendingPaymentAlert payments={[makePayment({ image: null })]} orderTotalPrice={1000} orderTotalPaidAmount={0} />);

    expect(screen.getByText(/No screenshot uploaded/i)).toBeTruthy();
  });

  it("shows remaining balance when orderTotalPrice and orderTotalPaidAmount are provided", () => {
    render(<PendingPaymentAlert payments={[makePayment()]} orderTotalPrice={1000} orderTotalPaidAmount={300} />);

    // The text is broken up by elements, so check the parent container
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toMatch(/Remaining balance: 700 MMK/i);
  });

  it("shows amount error when approve is clicked with empty amount", () => {
    render(<PendingPaymentAlert payments={[makePayment()]} orderTotalPrice={1000} orderTotalPaidAmount={0} />);

    const approveBtn = screen.getByRole("button", { name: /Mark as Successful/i });
    fireEvent.click(approveBtn);

    expect(screen.getByText(/Verified amount is required/i)).toBeTruthy();
    expect(approveBtn.hasAttribute("disabled")).toBe(true);
  });

  it("shows amount error when approve is clicked with zero amount", () => {
    render(<PendingPaymentAlert payments={[makePayment()]} orderTotalPrice={1000} orderTotalPaidAmount={0} />);

    const amountInput = screen.getByLabelText(/Verified Amount/);
    fireEvent.change(amountInput, { target: { value: "0" } });
    const approveBtn = screen.getByRole("button", { name: /Mark as Successful/i });
    fireEvent.click(approveBtn);

    expect(screen.getByText(/Amount must be a positive number/i)).toBeTruthy();
    expect(approveBtn.hasAttribute("disabled")).toBe(true);
  });

  it("shows amount error when approve is clicked with negative amount", () => {
    render(<PendingPaymentAlert payments={[makePayment()]} orderTotalPrice={1000} orderTotalPaidAmount={0} />);

    const amountInput = screen.getByLabelText(/Verified Amount/);
    fireEvent.change(amountInput, { target: { value: "-100" } });
    const approveBtn = screen.getByRole("button", { name: /Mark as Successful/i });
    fireEvent.click(approveBtn);

    expect(screen.getByText(/Amount must be a positive number/i)).toBeTruthy();
  });

  it("shows amount error when approved amount exceeds remaining balance", () => {
    render(<PendingPaymentAlert payments={[makePayment()]} orderTotalPrice={1000} orderTotalPaidAmount={300} />);

    const amountInput = screen.getByLabelText(/Verified Amount/);
    fireEvent.change(amountInput, { target: { value: "800" } }); // Remaining is 700
    const approveBtn = screen.getByRole("button", { name: /Mark as Successful/i });
    fireEvent.click(approveBtn);

    expect(screen.getByText(/Approved amount exceeds remaining balance/i)).toBeTruthy();
    expect(approveBtn.hasAttribute("disabled")).toBe(true);
  });

  it("allows valid partial amount approval", () => {
    render(<PendingPaymentAlert payments={[makePayment()]} orderTotalPrice={1000} orderTotalPaidAmount={300} />);

    const amountInput = screen.getByLabelText(/Verified Amount/);
    fireEvent.change(amountInput, { target: { value: "500" } }); // Valid partial
    const approveBtn = screen.getByRole("button", { name: /Mark as Successful/i });
    fireEvent.click(approveBtn);

    expect(mockMutate).toHaveBeenCalledWith({
      id: 11,
      data: { status: "SUCCESS", amount: 500 },
    });
    expect(screen.queryByText(/error/i)).toBeNull();
  });

  it("calls verifyPayment with only status for rejection (no amount)", () => {
    render(<PendingPaymentAlert payments={[makePayment()]} orderTotalPrice={1000} orderTotalPaidAmount={0} />);

    const rejectBtn = screen.getByRole("button", { name: /Mark as Failed/i });
    fireEvent.click(rejectBtn);

    expect(mockMutate).toHaveBeenCalledWith({
      id: 11,
      data: { status: "FAILED" },
    });
  });

  it("disables buttons when verification is pending", () => {
    mockIsPending.value = true;
    render(<PendingPaymentAlert payments={[makePayment()]} orderTotalPrice={1000} orderTotalPaidAmount={0} />);

    const approveBtn = screen.getByRole("button", { name: /Mark as Successful/i });
    const rejectBtn = screen.getByRole("button", { name: /Mark as Failed/i });

    expect(approveBtn.hasAttribute("disabled")).toBe(true);
    expect(rejectBtn.hasAttribute("disabled")).toBe(true);
  });
});
