// @vitest-environment jsdom
import { getColumns } from "@/components/admin/refund/list/table/columns";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/config/env", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/config/env")>();
  return { ...actual, currency: "USD" };
});

const safeUser = {
  id: 9,
  firstName: "John",
  lastName: "Smith",
  username: "john",
  email: "john@example.com",
};

const makeRefund = (
  overrides: Partial<import("@/types/refund.type").RefundType> = {},
) =>
  ({
    id: 22,
    orderId: 31,
    amount: 300,
    reason: "damaged item",
    image: "refund-evidence.jpg",
    imagePublicId: "refund-pid",
    voidedAt: null,
    voidedById: null,
    voidedBy: null,
    voidReason: null,
    createdAt: "2026-12-13T00:00:00.000Z",
    updatedAt: "2026-12-13T00:00:00.000Z",
    deletedAt: null,
    status: "SUCCESS",
    order: {
      id: 31,
      code: "AZUE-31",
      status: "DONE",
      paymentStatus: "REFUNDED",
      totalPrice: 1000,
      userId: 9,
      user: safeUser,
    },
    ...overrides,
  }) as import("@/types/refund.type").RefundType;

const renderCell = (
  columnId: string,
  refund: import("@/types/refund.type").RefundType,
) => {
  const column = getColumns("list").find(
    (c) =>
      c.id === columnId || ("accessorKey" in c && c.accessorKey === columnId),
  );
  if (!column || typeof column.cell !== "function") {
    throw new Error(`Column cell not found for ${columnId}`);
  }
  const element = column.cell({
    row: {
      original: refund,
      getValue: (key: string) => (refund as never)[key as never],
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

describe("admin refund list columns", () => {
  it("orders columns exactly as specified", () => {
    const ids = getColumns("list").map(
      (c) => c.id ?? (("accessorKey" in c && c.accessorKey) || undefined),
    );
    expect(ids).toEqual([
      "orderCode",
      "amount",
      "status",
      "createdAt",
      "image",
      "voidedAt",
      "voidedBy",
      "actions",
    ]);
  });

  it("does not render the long-text reason in the list table", () => {
    const ids = getColumns("list").map(
      (c) => c.id ?? (("accessorKey" in c && c.accessorKey) || undefined),
    );
    expect(ids).not.toContain("reason");
  });

  it("displays the order code from the relation", () => {
    renderCell(
      "orderCode",
      makeRefund({ order: { ...makeRefund().order, code: "CODE-99" } }),
    );
    expect(screen.getByRole("link", { name: "CODE-99" })).toBeTruthy();
  });

  it("formats createdAt and voidedAt with the shared date/time formatter", () => {
    renderCell(
      "createdAt",
      makeRefund({ createdAt: "2026-12-13T00:00:00.000Z" }),
    );
    expect(screen.getByText(/Dec 13, 2026/)).toBeTruthy();
    cleanup();

    renderCell(
      "voidedAt",
      makeRefund({ voidedAt: "2026-12-14T00:00:00.000Z" }),
    );
    expect(screen.getByText(/Dec 14, 2026/)).toBeTruthy();
  });

  it("renders a dash for null createdAt and voidedAt", () => {
    renderCell(
      "createdAt",
      makeRefund({ createdAt: null as unknown as string }),
    );
    expect(screen.getAllByText("-").length).toBeGreaterThan(0);
    cleanup();

    renderCell("voidedAt", makeRefund({ voidedAt: null }));
    expect(screen.getAllByText("-").length).toBeGreaterThan(0);
  });

  it("displays the voidedBy display name and a dash when null", () => {
    renderCell("voidedBy", makeRefund({ voidedBy: safeUser }));
    expect(screen.getByText("John Smith")).toBeTruthy();
    cleanup();

    renderCell("voidedBy", makeRefund({ voidedBy: null }));
    expect(screen.getAllByText("-").length).toBeGreaterThan(0);
  });

  it("renders the refund image when present", () => {
    renderCell("image", makeRefund({ image: "proof.jpg" }));
    const img = screen.getByRole("img", { name: "Refund evidence" });
    expect(img.tagName).toBe("IMG");
    expect(img.getAttribute("src")).toBe("proof.jpg");
  });

  it("renders a non-img placeholder when the image is missing", () => {
    renderCell("image", makeRefund({ image: null }));
    const fallback = screen.getByRole("img", { name: "Refund evidence" });
    expect(fallback.tagName).not.toBe("IMG");
  });

  it("shows a placeholder when the image errors", () => {
    renderCell("image", makeRefund({ image: "proof.jpg" }));
    const img = screen.getByRole("img", { name: "Refund evidence" });
    expect(img.tagName).toBe("IMG");
    fireEvent.error(img);
    const fallback = screen.getByRole("img", { name: "Refund evidence" });
    expect(fallback.tagName).not.toBe("IMG");
  });
});
