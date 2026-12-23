// @vitest-environment jsdom
import { getColumns } from "@/components/admin/payment/list/table/columns";
import { ImageWithFallback } from "@/components/admin/shared/image-with-fallback";
import type { PaymentType } from "@/types/payment.type";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it } from "vitest";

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
  note: null,
  image: "payment-proof.jpg",
  imagePublicId: "pid",
  paidAt: "2026-12-13T00:00:00.000Z",
  voidedAt: null,
  voidedById: null,
  voidedBy: null,
  voidReason: null,
  createdAt: "2026-12-12T00:00:00.000Z",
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

const renderCell = (columnId: string, payment: PaymentType) => {
  const column = getColumns("list").find(
    (c) => c.id === columnId || ("accessorKey" in c && c.accessorKey === columnId),
  );
  if (!column || typeof column.cell !== "function") {
    throw new Error(`Column cell not found for ${columnId}`);
  }
  const element = column.cell({
    row: {
      original: payment,
      getValue: (key: string) => (payment as never)[key as never],
    },
  } as never);
  return render(
    <MemoryRouter>
      <>{element}</>
    </MemoryRouter>,
  );
};

afterEach(() => {
  cleanup();
});

describe("admin payment list columns", () => {
  it("orders columns exactly as specified", () => {
    const ids = getColumns("list").map(
    (c) => c.id ?? (("accessorKey" in c && c.accessorKey) || undefined),
  );
    expect(ids).toEqual([
      "orderCode",
      "method",
      "amount",
      "status",
      "paidAt",
      "createdAt",
      "image",
      "voidedAt",
      "voidedBy",
      "actions",
    ]);
  });

  it("uses formatDateTime for paidAt and voidedAt", () => {
    renderCell("paidAt", makePayment({ paidAt: "2026-12-13T00:00:00.000Z" }));
    expect(screen.getByText(/Dec 13, 2026/)).toBeTruthy();
    cleanup();

    renderCell(
      "voidedAt",
      makePayment({ voidedAt: "2026-12-14T00:00:00.000Z" }),
    );
    expect(screen.getByText(/Dec 14, 2026/)).toBeTruthy();
  });

  it("renders a dash for null paidAt and voidedAt", () => {
    renderCell("paidAt", makePayment({ paidAt: null }));
    expect(screen.getAllByText("-").length).toBeGreaterThan(0);
    cleanup();

    renderCell("voidedAt", makePayment({ voidedAt: null }));
    expect(screen.getAllByText("-").length).toBeGreaterThan(0);
  });

  it("displays the order code from the relation", () => {
    renderCell(
      "orderCode",
      makePayment({ order: { ...makePayment().order, code: "CODE-99" } }),
    );
    expect(screen.getByRole("link", { name: "CODE-99" })).toBeTruthy();
  });

  it("displays the voidedBy display name and a dash when null", () => {
    renderCell("voidedBy", makePayment({ voidedBy: safeUser }));
    expect(screen.getByText("Jane Doe")).toBeTruthy();
    cleanup();

    renderCell("voidedBy", makePayment({ voidedBy: null }));
    expect(screen.getAllByText("-").length).toBeGreaterThan(0);
  });

  it("renders a placeholder (not an img) when the image is missing", () => {
    renderCell("image", makePayment({ image: null }));
    const fallback = screen.getByRole("img", { name: "Payment proof" });
    expect(fallback.tagName).not.toBe("IMG");
  });

  it("renders the image when present", () => {
    renderCell("image", makePayment({ image: "proof.jpg" }));
    const img = screen.getByRole("img", { name: "Payment proof" });
    expect(img.tagName).toBe("IMG");
    expect(img.getAttribute("src")).toBe("proof.jpg");
  });

  it("falls back to a placeholder when the image errors", () => {
    render(<ImageWithFallback src="proof.jpg" alt="Payment proof" />);
    const img = screen.getByRole("img", { name: "Payment proof" });
    expect(img.tagName).toBe("IMG");
    fireEvent.error(img);
    const after = screen.getByRole("img", { name: "Payment proof" });
    expect(after.tagName).not.toBe("IMG");
  });
});
