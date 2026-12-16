import { Button } from "@/components/ui/button";
import DialogWrapper from "@/components/wrapper/dialog-wrapper";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useVoidPayment } from "@/services/payment/queries/useVoidPayment";
import type { PaymentType } from "@/types/payment.type";
import { Loader2 } from "lucide-react";
import { useState } from "react";

const MAX_VOID_REASON_LENGTH = 500;

interface DeletePaymentDialogProps {
  payment: PaymentType;
  children: React.ReactNode;
}

export function VoidPaymentDialog({
  payment,
  children,
}: DeletePaymentDialogProps) {
  const voidPaymentMutation = useVoidPayment();
  const [open, setOpen] = useState(false);
  const [voidReason, setVoidReason] = useState("");
  const [reasonError, setReasonError] = useState<string | null>(null);

  const trimmedReason = voidReason.trim();
  const reasonLength = trimmedReason.length;
  const isReasonValid = reasonLength >= 1 && reasonLength <= MAX_VOID_REASON_LENGTH;

  const handleVoid = () => {
    if (!isReasonValid) {
      setReasonError(
        reasonLength === 0
          ? "Void reason is required."
          : `Void reason must be between 1 and ${MAX_VOID_REASON_LENGTH} characters.`,
      );
      return;
    }
    setReasonError(null);
    voidPaymentMutation.mutate(
      { id: payment.id, voidReason: trimmedReason },
      {
        onSuccess: () => {
          setOpen(false);
          setVoidReason("");
        },
        onError: () => {
          setVoidReason("");
        },
      },
    );
  };

  return (
    <DialogWrapper
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setVoidReason("");
          setReasonError(null);
        }
      }}
      title="Void Payment"
      close={() => setOpen(false)}
      triggerContent={children}
    >
      <div className="space-y-6">
        {payment.status === "SUCCESS" ? (
          <p className="text-muted-foreground text-sm">
            Are you sure you want to void the payment for order{" "}
            <span className="text-foreground font-semibold">
              &quot;{payment?.order?.code}&quot;
            </span>
            ? This action cannot be undone.
          </p>
        ) : (
          <p className="text-muted-foreground text-sm">
            Only SUCCESS payment can be voided.
          </p>
        )}

        <div className="space-y-2">
          <Label htmlFor="void-reason" className="text-sm font-medium">
            Void Reason
          </Label>
          <Textarea
            id="void-reason"
            value={voidReason}
            onChange={(e) => {
              setVoidReason(e.target.value);
              if (reasonError) setReasonError(null);
            }}
            onBlur={() => {
              if (!isReasonValid) {
                setReasonError(
                  reasonLength === 0
                    ? "Void reason is required."
                    : `Void reason must be between 1 and ${MAX_VOID_REASON_LENGTH} characters.`,
                );
              }
            }}
            placeholder="Reason for voiding this payment"
            disabled={voidPaymentMutation.isPending}
            aria-invalid={reasonError ? "true" : "false"}
            aria-describedby={reasonError ? "void-reason-error" : undefined}
            maxLength={MAX_VOID_REASON_LENGTH + 10}
          />
          <div className="flex items-center justify-between">
            {reasonError ? (
              <p id="void-reason-error" className="text-sm text-destructive" role="alert">
                {reasonError}
              </p>
            ) : (
              <span />
            )}
            <span
              className={`text-xs ${
                reasonLength > MAX_VOID_REASON_LENGTH
                  ? "text-destructive"
                  : "text-muted-foreground"
              }`}
            >
              {reasonLength}/{MAX_VOID_REASON_LENGTH}
            </span>
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={voidPaymentMutation.isPending}
          >
            {payment.status === "SUCCESS" ? "Cancel" : "Close"}
          </Button>
          {payment.status === "SUCCESS" && (
            <Button
              type="button"
              variant="destructive"
              onClick={handleVoid}
              disabled={voidPaymentMutation.isPending || !isReasonValid}
            >
              {voidPaymentMutation.isPending && (
                <Loader2 className="mr-2 size-4 animate-spin" />
              )}
              Void
            </Button>
          )}
        </div>
      </div>
    </DialogWrapper>
  );
}
