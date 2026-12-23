import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatImagePath, formatPrice } from "@/lib/utils";
import type { PaymentType } from "@/types/order.type";
import { AlertCircle, Image as ImageIcon } from "lucide-react";
import { useState } from "react";
import { CreateOrderPaymentDialog } from "./create-order-payment-dialog";

interface PendingPaymentAlertProps {
  payments: PaymentType[];
  orderCode: string;
}

export function PendingPaymentAlert({
  payments,
  orderCode,
}: PendingPaymentAlertProps) {
  const pendingPayments = (payments ?? []).filter((p) => p.status === "PENDING");
  const [selectedPayment, setSelectedPayment] = useState<PaymentType | null>(null);
  const [open, setOpen] = useState(false);

  if (pendingPayments.length === 0) return null;

  const handleOpen = (payment: PaymentType) => {
    setSelectedPayment(payment);
    setOpen(true);
  };

  return (
    <div className="space-y-3 rounded-lg border border-amber-200 bg-amber-50/60 p-3 dark:border-muted dark:bg-secondary/40">
      <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300">
        <AlertCircle className="h-4 w-4 shrink-0" />
        <p className="text-sm font-semibold">
          Pending payment{pendingPayments.length > 1 ? "s" : ""} awaiting verification
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        {pendingPayments.map((payment) => {
          const imageUrl = payment.image
            ? formatImagePath(payment.image, "order")
            : null;
          return (
            <Card key={payment.id} className="w-[220px] shrink-0 gap-0 overflow-hidden py-0">
              <div className="bg-muted flex h-28 w-full items-center justify-center overflow-hidden">
                {imageUrl ? (
                  <img
                    src={imageUrl}
                    alt="Payment proof"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="text-muted-foreground flex flex-col items-center gap-1">
                    <ImageIcon className="h-5 w-5 opacity-60" />
                    <span className="text-[11px]">No screenshot</span>
                  </div>
                )}
              </div>
              <CardContent className="space-y-2 p-3">
                <div className="space-y-0.5 text-xs">
                  <p className="font-medium">{payment.method.replace("_", " ")}</p>
                  <p className="text-muted-foreground">
                    {payment.amount != null
                      ? formatPrice(Number(payment.amount))
                      : "Amount not set"}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 w-full text-xs"
                  onClick={() => handleOpen(payment)}
                >
                  Verify
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {selectedPayment && (
        <CreateOrderPaymentDialog
          orderCode={orderCode}
          pendingPayment={selectedPayment}
          open={open}
          onOpenChange={(next) => {
            setOpen(next);
            if (!next) setSelectedPayment(null);
          }}
        >
          <span className="hidden" />
        </CreateOrderPaymentDialog>
      )}
    </div>
  );
}
