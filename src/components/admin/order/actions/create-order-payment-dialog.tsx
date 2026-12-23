import DialogWrapper from "@/components/wrapper/dialog-wrapper";
import { useState } from "react";
import type { PaymentType } from "@/types/order.type";
import { CreateOrderPaymentForm } from "../form/create-order-payment-form";

interface CreateOrderPaymentDialogProps {
  orderCode: string;
  children: React.ReactNode;
  pendingPayment?: PaymentType;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function CreateOrderPaymentDialog({
  orderCode,
  children,
  pendingPayment,
  open: controlledOpen,
  onOpenChange,
}: CreateOrderPaymentDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;

  const title = pendingPayment
    ? `Verify Pending Payment`
    : `Create Payment for Order ${orderCode}`;

  return (
    <DialogWrapper
      title={title}
      close={() => setOpen(false)}
      onOpenChange={setOpen}
      open={open}
      triggerContent={children}
      className="w-full lg:min-w-2xl"
    >
      <CreateOrderPaymentForm
        orderCode={orderCode}
        pendingPayment={pendingPayment}
        onClose={() => setOpen(false)}
      />
    </DialogWrapper>
  );
}
