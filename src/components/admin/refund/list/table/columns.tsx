import { ImageWithFallback } from "@/components/admin/shared/image-with-fallback";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  cn,
  formatDateTime,
  formatPrice,
  formatUserDisplayName,
  getRefundStatusLabel,
  getRefundStatusVariant,
} from "@/lib/utils";
import type { RefundType } from "@/types/refund.type";
import type { ColumnDef } from "@tanstack/react-table";
import { ArrowRightIcon, Ban, PencilLineIcon } from "lucide-react";
import { Link, useLocation } from "react-router";
import { VoidRefundDialog } from "../../actions/delete-refund-dialog";

const ActionsCell = ({ refund }: { refund: RefundType }) => {
  const location = useLocation();
  return (
    <div className="flex items-center justify-end gap-1">
      <Button
        variant="outline"
        size="sm"
        className="h-7 rounded-sm border-none px-2 text-xs font-normal"
        asChild
      >
        <Link
          to={`/admin/refunds/${refund.id}`}
          state={{ from: location }}
          className="flex items-center justify-center gap-1 bg-blue-50 text-blue-400 hover:bg-blue-50 hover:text-blue-400"
        >
          Details
          <ArrowRightIcon size={12} />
        </Link>
      </Button>

      <Button
        variant="outline"
        size="sm"
        className="h-7 w-7 rounded-sm border-none bg-blue-50 text-blue-400 hover:bg-blue-50 hover:text-blue-400"
        asChild
      >
        <Link
          to={`/admin/refunds/${refund.id}/edit`}
          state={{ from: location }}
        >
          <PencilLineIcon size={16} />
        </Link>
      </Button>

      <VoidRefundDialog refund={refund}>
        <Button
          variant="outline"
          size="sm"
          className={cn(
            "h-7 w-7 rounded-sm border-none bg-red-50 p-1 text-red-400 hover:bg-red-50 hover:text-red-400",
            refund.voidedAt != null && "cursor-not-allowed opacity-50",
          )}
          asChild
          disabled={refund.status === "VOIDED"}
        >
          <Ban size={16} />
        </Button>
      </VoidRefundDialog>
    </div>
  );
};

export type RefundTableMode = "list" | "detail" | "edit";

export const getColumns = (mode: RefundTableMode): ColumnDef<RefundType>[] => {
  const allColumns: ColumnDef<RefundType>[] = [
    {
      id: "image",
      accessorKey: "image",
      header: "Image",
      cell: ({ row }) => (
        <div className="flex items-center justify-center">
          <ImageWithFallback src={row.original.image} alt="Refund evidence" />
        </div>
      ),
    },
    {
      accessorKey: "order.code",
      id: "orderCode",
      header: "Order Code",
      cell: ({ row }) => {
        const order = row.original.order;
        if (!order) return "-";
        return (
          <div className="text-center">
            <Link
              to={`/admin/orders/${order.code}`}
              className="text-primary font-medium hover:underline"
            >
              {order.code}
            </Link>
          </div>
        );
      },
    },
    {
      accessorKey: "amount",
      header: "Amount",
      cell: ({ row }) => {
        const amount = row.getValue("amount");
        return (
          <div className="text-muted-foreground text-center text-sm font-normal">
            {amount == null || amount === "" || Number.isNaN(Number(amount))
              ? "-"
              : formatPrice(Number(amount))}
          </div>
        );
      },
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const status = row.getValue("status") as RefundType["status"];
        return (
          <div className="flex items-center justify-center">
            <Badge variant={getRefundStatusVariant(status)}>
              {getRefundStatusLabel(status)}
            </Badge>
          </div>
        );
      },
    },
    {
      accessorKey: "createdAt",
      header: "Created At",
      cell: ({ row }) => {
        const createdAt = row.getValue("createdAt") as string | null;
        return (
          <div className="text-center">
            {createdAt ? formatDateTime(createdAt) : "-"}
          </div>
        );
      },
    },
    {
      accessorKey: "voidedAt",
      header: "Voided At",
      cell: ({ row }) => {
        const voidedAt = row.getValue("voidedAt") as string | null;
        return (
          <div className="text-center">
            {voidedAt ? formatDateTime(voidedAt) : "-"}
          </div>
        );
      },
    },
    {
      id: "voidedBy",
      accessorKey: "voidedBy",
      header: "Voided By",
      cell: ({ row }) => {
        const voidedBy = row.original.voidedBy;
        return (
          <div className="text-center">
            {voidedBy ? formatUserDisplayName(voidedBy) : "-"}
          </div>
        );
      },
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => {
        return <ActionsCell refund={row.original} />;
      },
    },
  ];

  if (mode === "detail") {
    return allColumns.filter(
      (col) => col.id !== "orderCode" && col.id !== "actions",
    );
  }

  if (mode === "edit") {
    return allColumns.filter((col) => col.id !== "orderCode");
  }

  return allColumns;
};
