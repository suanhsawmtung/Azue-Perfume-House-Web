// @vitest-environment jsdom
import { getColumns } from "@/components/admin/payment/list/table/columns";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

const renderAmountCell = (value: unknown) => {
  const column = getColumns("list").find(
    (c) => "accessorKey" in c && c.accessorKey === "amount",
  );
  if (!column || typeof column.cell !== "function") {
    throw new Error("Amount column cell not found");
  }
  const element = column.cell({
    row: { getValue: () => value },
  } as never);
  return render(<>{element}</>);
};

afterEach(() => {
  cleanup();
});

describe("admin payment list amount column", () => {
  it("shows Pending for a null amount instead of NaN", () => {
    renderAmountCell(null);

    expect(screen.getByText("Pending")).toBeTruthy();
    expect(screen.queryByText(/NaN/)).toBeNull();
  });

  it("formats a numeric amount as before", () => {
    renderAmountCell(2500);

    expect(screen.getByText(/2,500/)).toBeTruthy();
  });
});
