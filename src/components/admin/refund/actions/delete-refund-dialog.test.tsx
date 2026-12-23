// @vitest-environment jsdom
import { VoidRefundDialog } from "@/components/admin/refund/actions/delete-refund-dialog";
import type { RefundType } from "@/types/refund.type";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const hookState = vi.hoisted(() => ({
  mutate: vi.fn(),
  isPending: false,
}));

vi.mock("@/services/refund/queries/useVoidRefund", () => ({
  useVoidRefundMutation: () => ({
    mutate: hookState.mutate,
    isPending: hookState.isPending,
  }),
}));

const makeRefund = (overrides: Partial<RefundType> = {}): RefundType => ({
  id: 22,
  orderId: 31,
  amount: 300,
  reason: null,
  image: null,
  imagePublicId: null,
  status: "SUCCESS",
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
    status: "DONE",
    paymentStatus: "REFUNDED",
    totalPrice: 1000,
    userId: 9,
    user: {
      id: 9,
      firstName: "John",
      lastName: "Smith",
      username: "john",
      email: "john@example.com",
    },
  },
  ...overrides,
});

const renderDialog = (refund: RefundType) => {
  return render(
    <MemoryRouter>
      <VoidRefundDialog refund={refund}>
        <button type="button">Void Refund</button>
      </VoidRefundDialog>
    </MemoryRouter>,
  );
};

const openDialog = () => {
  fireEvent.click(screen.getByRole("button", { name: /Void Refund/i }));
};

const typeReason = (value: string) => {
  fireEvent.change(screen.getByLabelText(/Void Reason/i), { target: { value } });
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

describe("VoidRefundDialog", () => {
  it("disables Void when reason is empty", () => {
    renderDialog(makeRefund());
    openDialog();
    submitVoid();
    expect(screen.getByRole("button", { name: /^Void$/i }).hasAttribute("disabled")).toBe(true);
  });

  it("shows required error for whitespace-only reason", () => {
    renderDialog(makeRefund());
    openDialog();
    typeReason("   ");
    fireEvent.blur(screen.getByLabelText(/Void Reason/i));
    expect(screen.getByText(/Void reason is required/i)).toBeTruthy();
  });

  it("accepts a 1-character reason and sends trimmed payload", () => {
    renderDialog(makeRefund());
    openDialog();
    typeReason("a");
    submitVoid();
    expect(hookState.mutate).toHaveBeenCalledWith(
      { id: 22, voidReason: "a" },
      expect.any(Object),
    );
  });

  it("accepts a 500-character reason and sends trimmed payload", () => {
    renderDialog(makeRefund());
    openDialog();
    const reason = "r".repeat(500);
    typeReason(reason);
    submitVoid();
    expect(hookState.mutate).toHaveBeenCalledWith(
      { id: 22, voidReason: reason },
      expect.any(Object),
    );
  });

  it("blocks void for more than 500 characters", () => {
    renderDialog(makeRefund());
    openDialog();
    typeReason("r".repeat(501));
    fireEvent.blur(screen.getByLabelText(/Void Reason/i));
    expect(screen.getByText(/between 1 and 500 characters/i).textContent).toMatch(/500 characters/);
    expect(hookState.mutate).not.toHaveBeenCalled();
  });

  it("trims whitespace around the reason before sending", () => {
    renderDialog(makeRefund());
    openDialog();
    typeReason("   with spaces   ");
    submitVoid();
    expect(hookState.mutate).toHaveBeenCalledWith(
      { id: 22, voidReason: "with spaces" },
      expect.any(Object),
    );
  });

  it("shows required error when submitting whitespace-only reason", () => {
    renderDialog(makeRefund());
    openDialog();
    typeReason("   ");
    fireEvent.blur(screen.getByLabelText(/Void Reason/i));
    expect(screen.getByText(/Void reason is required/i)).toBeTruthy();
    expect(hookState.mutate).not.toHaveBeenCalled();
  });

  it("shows loading state while pending", () => {
    hookState.isPending = true;
    renderDialog(makeRefund());
    openDialog();
    typeReason("reason");
    submitVoid();
    expect(screen.getByRole("button", { name: /Void/i }).hasAttribute("disabled")).toBe(true);
  });
});
