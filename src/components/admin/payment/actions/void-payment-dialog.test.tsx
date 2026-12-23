// @vitest-environment jsdom
import { VoidPaymentDialog } from "@/components/admin/payment/actions/void-payment-dialog";
import type { PaymentType } from "@/types/payment.type";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const hookState = vi.hoisted(() => ({
  mutate: vi.fn(),
  isPending: false,
}));

vi.mock("@/services/payment/queries/useVoidPayment", () => ({
  useVoidPayment: () => ({
    mutate: hookState.mutate,
    isPending: hookState.isPending,
  }),
}));

const makePayment = (overrides: Partial<PaymentType> = {}): PaymentType => ({
  id: 11,
  orderId: 31,
  method: "BANK_TRANSFER",
  amount: 1500,
  status: "SUCCESS",
  reference: null,
  note: null,
  image: null,
  imagePublicId: null,
  paidAt: null,
  voidedAt: null,
  voidedById: null,
  voidReason: null,
  voidedBy: null,
  createdAt: "2026-12-13T00:00:00.000Z",
  updatedAt: "2026-12-13T00:00:00.000Z",
  deletedAt: null,
  order: {
    id: 31,
    code: "AZUE-31",
    status: "PENDING",
    paymentStatus: "UNPAID",
    totalPrice: 1500,
    userId: 1,
    user: {
      id: 1,
      firstName: "Test",
      lastName: "User",
      username: "testuser",
      email: "test@example.com",
    },
  },
  ...overrides,
});

const renderDialog = (payment: PaymentType) => {
  return render(
    <MemoryRouter>
      <VoidPaymentDialog payment={payment}>
        <button type="button">Void Payment</button>
      </VoidPaymentDialog>
    </MemoryRouter>,
  );
};

const openDialog = () => {
  fireEvent.click(screen.getByRole("button", { name: /Void Payment/i }));
};

const typeReason = (value: string) => {
  fireEvent.change(screen.getByLabelText(/Void Reason/i), {
    target: { value },
  });
};

const submitVoid = () => {
  fireEvent.click(screen.getByRole("button", { name: /^Void$/i }));
};

beforeEach(() => {
  hookState.mutate.mockClear();
  hookState.isPending = false;
});

afterEach(() => {
  cleanup();
});

describe("VoidPaymentDialog", () => {
  it("disables Void when reason is empty", () => {
    renderDialog(makePayment());
    openDialog();
    submitVoid();
    expect(
      screen.getByRole("button", { name: /^Void$/i }).hasAttribute("disabled"),
    ).toBe(true);
  });

  it("shows required error for whitespace-only reason", () => {
    renderDialog(makePayment());
    openDialog();
    typeReason("   ");
    fireEvent.blur(screen.getByLabelText(/Void Reason/i));
    expect(screen.getByText(/Void reason is required/i)).toBeTruthy();
  });

  it("accepts a 1-character reason and sends trimmed payload", () => {
    renderDialog(makePayment());
    openDialog();
    typeReason("a");
    submitVoid();
    expect(hookState.mutate).toHaveBeenCalledWith(
      { id: 11, voidReason: "a" },
      expect.any(Object),
    );
  });

  it("accepts a 500-character reason and sends trimmed payload", () => {
    renderDialog(makePayment());
    openDialog();
    const reason = "r".repeat(500);
    typeReason(reason);
    submitVoid();
    expect(hookState.mutate).toHaveBeenCalledWith(
      { id: 11, voidReason: reason },
      expect.any(Object),
    );
  });

  it("blocks void for more than 500 characters", () => {
    renderDialog(makePayment());
    openDialog();
    typeReason("r".repeat(501));
    fireEvent.blur(screen.getByLabelText(/Void Reason/i));
    expect(
      screen.getByText(/between 1 and 500 characters/i).textContent,
    ).toMatch(/500 characters/);
    expect(hookState.mutate).not.toHaveBeenCalled();
  });

  it("trims whitespace around the reason before sending", () => {
    renderDialog(makePayment());
    openDialog();
    typeReason("   with spaces   ");
    submitVoid();
    expect(hookState.mutate).toHaveBeenCalledWith(
      { id: 11, voidReason: "with spaces" },
      expect.any(Object),
    );
  });

  it("shows required error when submitting whitespace-only reason", () => {
    renderDialog(makePayment());
    openDialog();
    typeReason("   ");
    fireEvent.blur(screen.getByLabelText(/Void Reason/i));
    expect(screen.getByText(/Void reason is required/i)).toBeTruthy();
    expect(hookState.mutate).not.toHaveBeenCalled();
  });

  it("does not show void button for non-SUCCESS payment", () => {
    renderDialog(makePayment({ status: "PENDING" }));
    openDialog();
    expect(screen.queryByRole("button", { name: /^Void$/i })).toBeNull();
  });

  it("shows loading state while pending", () => {
    hookState.isPending = true;
    renderDialog(makePayment());
    openDialog();
    typeReason("reason");
    submitVoid();
    expect(
      screen.getByRole("button", { name: /Void/i }).hasAttribute("disabled"),
    ).toBe(true);
  });
});
