// @vitest-environment jsdom
import { CustomerPaymentDialog } from "@/components/order/customer-payment-dialog";
import { formatDateTime } from "@/lib/utils";
import type { OrderType } from "@/types/order.type";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const hookState = vi.hoisted(() => ({
  submitMutate: vi.fn(),
  editMutate: vi.fn(),
  deleteMutate: vi.fn(),
  submitPending: false,
  editPending: false,
  deletePending: false,
}));

vi.mock("@/services/payment/queries/useSubmitOrderPayment", () => ({
  useSubmitOrderPayment: () => ({
    mutate: hookState.submitMutate,
    isPending: hookState.submitPending,
  }),
}));

vi.mock("@/services/payment/queries/useEditOrderPayment", () => ({
  useEditOrderPayment: () => ({
    mutate: hookState.editMutate,
    isPending: hookState.editPending,
  }),
}));

vi.mock("@/services/payment/queries/useDeleteOrderPayment", () => ({
  useDeleteOrderPayment: () => ({
    mutate: hookState.deleteMutate,
    isPending: hookState.deletePending,
  }),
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

const renderDialog = (order: OrderType) => {
  const onOpenChange = vi.fn();
  render(
    <MemoryRouter>
      <CustomerPaymentDialog
        open={true}
        onOpenChange={onOpenChange}
        order={order}
      />
    </MemoryRouter>,
  );
  return { onOpenChange };
};

const selectFile = (file: File) => {
  const input = screen.getByLabelText(/Payment screenshot/);
  fireEvent.change(input, { target: { files: [file] } });
};

const makeFile = (name: string, type: string, size = 4) =>
  new File([new Uint8Array(size)], name, { type });

beforeEach(() => {
  vi.clearAllMocks();
  hookState.submitPending = false;
  hookState.editPending = false;
  hookState.deletePending = false;
});

afterEach(() => {
  cleanup();
});

describe("CustomerPaymentDialog", () => {
  it("shows the persisted deadline and empty-proof state", () => {
    renderDialog(makeOrder());

    expect(
      screen.getByText(`Payment deadline: ${formatDateTime(futureDeadline)}`, {
        exact: false,
      }),
    ).toBeTruthy();
    expect(screen.getByText("No payment screenshot on file yet.")).toBeTruthy();
  });

  it("shows the current screenshot when one is on file", () => {
    renderDialog(makeOrder({ image: "proof.jpg" }));

    expect(screen.getByText("Screenshot currently on file")).toBeTruthy();
    expect(screen.getByAltText("Current payment proof")).toBeTruthy();
  });

  it("submits a valid screenshot and closes on success", () => {
    const { onOpenChange } = renderDialog(makeOrder());
    const file = makeFile("transfer.png", "image/png");

    selectFile(file);
    expect(screen.getByText("transfer.png")).toBeTruthy();

    const submitButton = screen.getByRole("button", {
      name: /Submit payment proof/,
    }) as HTMLButtonElement;
    expect(submitButton.disabled).toBe(false);

    fireEvent.click(submitButton);

    expect(hookState.submitMutate).toHaveBeenCalledTimes(1);
    const [params, options] = hookState.submitMutate.mock.calls[0];
    expect(params.orderCode).toBe("AZUE31");
    expect(params.image).toBe(file);
    options.onSuccess();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("replaces the proof through the edit mutation", () => {
    renderDialog(makeOrder({ image: "proof.jpg" }));
    const file = makeFile("new-transfer.jpg", "image/jpeg");

    selectFile(file);
    fireEvent.click(
      screen.getByRole("button", { name: /Replace payment proof/ }),
    );

    expect(hookState.editMutate).toHaveBeenCalledTimes(1);
    expect(hookState.editMutate.mock.calls[0][0]).toEqual({
      orderCode: "AZUE31",
      image: file,
    });
    expect(hookState.submitMutate).not.toHaveBeenCalled();
  });

  it("shows validation feedback and disables submission for unsupported types", () => {
    renderDialog(makeOrder());

    selectFile(makeFile("animation.gif", "image/gif"));

    expect(
      screen.getByText("Only .jpg, .jpeg and .png files are allowed."),
    ).toBeTruthy();
    const submitButton = screen.getByRole("button", {
      name: /Submit payment proof/,
    }) as HTMLButtonElement;
    expect(submitButton.disabled).toBe(true);
  });

  it("shows validation feedback and disables submission for files over 5 MB", () => {
    renderDialog(makeOrder());

    selectFile(makeFile("huge.png", "image/png", 5 * 1024 * 1024 + 1));

    expect(
      screen.getByText("File size exceeds the maximum limit of 5MB."),
    ).toBeTruthy();
    const submitButton = screen.getByRole("button", {
      name: /Submit payment proof/,
    }) as HTMLButtonElement;
    expect(submitButton.disabled).toBe(true);
  });

  it("disables actions while a submission is pending", () => {
    hookState.submitPending = true;
    renderDialog(makeOrder());

    selectFile(makeFile("transfer.png", "image/png"));

    const submitButton = screen.getByRole("button", {
      name: /Submit payment proof/,
    }) as HTMLButtonElement;
    expect(submitButton.disabled).toBe(true);
  });

  it("requires confirmation before deleting the payment proof", () => {
    renderDialog(makeOrder({ image: "proof.jpg" }));

    fireEvent.click(
      screen.getByRole("button", { name: /Delete payment proof/ }),
    );
    expect(
      screen.getByText(/Delete the submitted payment proof for this order\?/),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Confirm deletion/ }));
    expect(hookState.deleteMutate).toHaveBeenCalledWith(
      "AZUE31",
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    );
  });

  it("canceling the deletion confirmation does not delete", () => {
    renderDialog(makeOrder({ image: "proof.jpg" }));

    fireEvent.click(
      screen.getByRole("button", { name: /Delete payment proof/ }),
    );
    fireEvent.click(screen.getByRole("button", { name: /Cancel deletion/ }));

    expect(
      screen.queryByText(/Delete the submitted payment proof for this order\?/),
    ).toBeNull();
    expect(hookState.deleteMutate).not.toHaveBeenCalled();
  });
});
