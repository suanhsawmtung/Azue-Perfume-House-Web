"use client";

import { ImageWithFallback } from "@/components/admin/shared/image-with-fallback";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  cn,
  formatDateTime,
  formatPrice,
  formatUserDisplayName,
  getPaymentStatusLabel,
  getPaymentStatusVariant,
} from "@/lib/utils";
import type { PaymentStatus, PaymentType } from "@/types/payment.type";
import type { ColumnDef } from "@tanstack/react-table";
import { ArrowRightIcon, Ban, PencilLineIcon } from "lucide-react";
import { Link, useLocation } from "react-router";
import { VoidPaymentDialog } from "../../actions/void-payment-dialog";

const ActionsCell = ({ payment }: { payment: PaymentType }) => {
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
          to={`/admin/payments/${payment.id}`}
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
          to={`/admin/payments/${payment.id}/edit`}
          state={{ from: location }}
        >
          <PencilLineIcon size={16} />
        </Link>
      </Button>

      <VoidPaymentDialog payment={payment}>
        <Button
          variant="outline"
          size="sm"
          className={cn(
            "h-7 w-7 rounded-sm border-none bg-red-50 p-1 text-red-400 hover:bg-red-50 hover:text-red-400",
            payment.status === "VOIDED" && "cursor-not-allowed opacity-50",
          )}
          asChild
          disabled={payment.status === "VOIDED"}
        >
          <Ban size={16} />
        </Button>
      </VoidPaymentDialog>
    </div>
  );
};

export type PaymentTableMode = "list" | "detail" | "edit";

export const getColumns = (
  mode: PaymentTableMode,
): ColumnDef<PaymentType>[] => {
  const allColumns: ColumnDef<PaymentType>[] = [
    {
      id: "image",
      accessorKey: "image",
      header: "",
      cell: ({ row }) => (
        <div className="flex items-center justify-center">
          <ImageWithFallback src={row.original.image} alt="Payment proof" />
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
      accessorKey: "method",
      header: "Method",
      cell: ({ row }) => {
        const method = row.getValue("method") as string;
        return (
          <div className="text-center">
            <Badge variant="outline">{method.replace("_", " ")}</Badge>
          </div>
        );
      },
    },
    {
      accessorKey: "amount",
      header: "Amount",
      cell: ({ row }) => {
        const rawAmount = row.getValue("amount");
        const amount =
          rawAmount == null ? null : parseFloat(rawAmount as string);
        return (
          <div className="text-center">
            <span className="font-medium">
              {amount == null || Number.isNaN(amount)
                ? "Pending"
                : formatPrice(amount)}
            </span>
          </div>
        );
      },
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const status = row.getValue("status") as PaymentStatus;
        return (
          <div className="text-center">
            <Badge variant={getPaymentStatusVariant(status)}>
              {getPaymentStatusLabel(status)}
            </Badge>
          </div>
        );
      },
    },
    {
      accessorKey: "paidAt",
      header: "Paid At",
      cell: ({ row }) => {
        const paidAt = row.getValue("paidAt") as string | null;
        return (
          <div className="text-center">
            {paidAt ? formatDateTime(paidAt) : "-"}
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
        return <ActionsCell payment={row.original} />;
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
