// @vitest-environment jsdom
import { PaymentForm } from "@/components/admin/payment/form/payment-form";
import type { PaymentType } from "@/types/payment.type";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("react-router", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-router")>();
  return {
    ...actual,
    useSubmit: () => vi.fn(),
    useNavigation: () => ({ state: "idle" }),
  };
});

const makePayment = (overrides: Partial<PaymentType> = {}): PaymentType => ({
  id: 1,
  orderId: 5,
  method: "BANK_TRANSFER",
  amount: 50,
  status: "SUCCESS",
  reference: null,
  note: null,
  image: null,
  imagePublicId: null,
  paidAt: null,
  voidedAt: null,
  voidedById: null,
  voidedBy: null,
  voidReason: null,
  createdAt: "2026-12-13T00:00:00.000Z",
  updatedAt: "2026-12-13T00:00:00.000Z",
  deletedAt: null,
  order: {
    id: 5,
    code: "AZUE-5",
    status: "DONE",
    paymentStatus: "PAID",
    totalPrice: 100,
    userId: 1,
    user: {
      id: 1,
      firstName: "John",
      lastName: "Smith",
      username: "john",
      email: "john@example.com",
    },
  },
  ...overrides,
});

const renderForm = (payment?: PaymentType) =>
  render(
    <MemoryRouter initialEntries={["/admin/payments"]}>
      <Routes>
        <Route
          path="/admin/payments"
          element={<PaymentForm payment={payment} />}
        />
      </Routes>
    </MemoryRouter>,
  );

afterEach(() => {
  cleanup();
});

describe("PaymentForm", () => {
  it("renders the image file input and hides voidReason when creating", () => {
    renderForm();
    const input = document.querySelector('input[type="file"]') as HTMLInputElement | null;
    expect(input).toBeTruthy();
    expect(input?.disabled).toBe(false);
    expect(screen.queryByLabelText(/Void Reason/)).toBeNull();
  });

  it("shows voidReason when editing a VOIDED payment", () => {
    renderForm(makePayment({ status: "VOIDED", voidReason: "wrong amount" }));
    expect(screen.getByLabelText(/Void Reason/)).toBeTruthy();
    expect(
      (screen.getByLabelText(/Void Reason/) as HTMLTextAreaElement).value,
    ).toBe("wrong amount");
  });

  it("disables image selection and shows immutable-image warning when editing", () => {
    renderForm(makePayment({ status: "SUCCESS" }));
    const input = document.querySelector('input[type="file"]') as HTMLInputElement | null;
    expect(input?.disabled).toBe(true);
    expect(screen.getByText(/cannot be changed after creation/i)).toBeTruthy();
    expect(screen.getByText(/void this payment and create a new one/i)).toBeTruthy();
    expect(screen.queryByLabelText(/Void Reason/)).toBeNull();
  });
});
