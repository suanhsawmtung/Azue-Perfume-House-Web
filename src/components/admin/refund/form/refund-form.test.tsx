// @vitest-environment jsdom
import { RefundForm } from "@/components/admin/refund/form/refund-form";
import type { RefundType } from "@/types/refund.type";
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

const makeRefund = (overrides: Partial<RefundType> = {}): RefundType => ({
  id: 2,
  orderId: 5,
  amount: 20,
  reason: "damaged item",
  image: null,
  imagePublicId: null,
  status: "SUCCESS",
  voidedAt: null,
  voidedById: null,
  voidedBy: null,
  voidReason: null,
  createdAt: "2026-12-14T00:00:00.000Z",
  updatedAt: "2026-12-14T00:00:00.000Z",
  deletedAt: null,
  order: {
    id: 5,
    code: "AZUE-5",
    status: "DONE",
    paymentStatus: "REFUNDED",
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

const renderForm = (refund?: RefundType) =>
  render(
    <MemoryRouter initialEntries={["/admin/refunds"]}>
      <Routes>
        <Route path="/admin/refunds" element={<RefundForm refund={refund} />} />
      </Routes>
    </MemoryRouter>,
  );

afterEach(() => {
  cleanup();
});

describe("RefundForm", () => {
  it("renders the image file input and hides voidReason when creating", () => {
    renderForm();
    const input = document.querySelector('input[type="file"]') as HTMLInputElement | null;
    expect(input).toBeTruthy();
    expect(input?.disabled).toBe(false);
    expect(screen.queryByLabelText(/Void Reason/)).toBeNull();
  });

  it("shows voidReason when editing a VOIDED refund", () => {
    renderForm(
      makeRefund({ status: "VOIDED", voidReason: "duplicate refund" }),
    );
    expect(screen.getByLabelText(/Void Reason/)).toBeTruthy();
    expect(
      (screen.getByLabelText(/Void Reason/) as HTMLTextAreaElement).value,
    ).toBe("duplicate refund");
  });

  it("disables image selection and shows immutable-image warning when editing", () => {
    renderForm(makeRefund({ status: "SUCCESS" }));
    const input = document.querySelector('input[type="file"]') as HTMLInputElement | null;
    expect(input?.disabled).toBe(true);
    expect(screen.getByText(/cannot be changed after creation/i)).toBeTruthy();
    expect(screen.getByText(/void this refund and create a new one/i)).toBeTruthy();
    expect(screen.queryByLabelText(/Void Reason/)).toBeNull();
  });
});
