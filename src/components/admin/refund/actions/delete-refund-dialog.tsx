import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import DialogWrapper from "@/components/wrapper/dialog-wrapper";
import { useVoidRefundMutation } from "@/services/refund/queries/useVoidRefund";
import type { RefundType } from "@/types/refund.type";
import { Loader2 } from "lucide-react";
import { useState } from "react";

const MAX_VOID_REASON_LENGTH = 500;

interface VoidRefundDialogProps {
  refund: RefundType;
  children: React.ReactNode;
}

export function VoidRefundDialog({ refund, children }: VoidRefundDialogProps) {
  const voidRefundMutation = useVoidRefundMutation();
  const [open, setOpen] = useState(false);
  const [voidReason, setVoidReason] = useState("");
  const [reasonError, setReasonError] = useState<string | null>(null);

  const trimmedReason = voidReason.trim();
  const reasonLength = trimmedReason.length;
  const isReasonValid =
    reasonLength >= 1 && reasonLength <= MAX_VOID_REASON_LENGTH;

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
    voidRefundMutation.mutate(
      { id: refund.id, voidReason: trimmedReason },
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
        if (refund.voidedAt) return;
        setOpen(next);
        if (!next) {
          setVoidReason("");
          setReasonError(null);
        }
      }}
      title="Void Refund"
      close={() => setOpen(false)}
      triggerContent={children}
    >
      <div className="space-y-6">
        <p className="text-muted-foreground text-sm">
          Are you sure you want to void the refund for order{" "}
          <span className="text-foreground font-semibold">
            &quot;{refund.order?.code}&quot;
          </span>
          ? This action cannot be undone.
        </p>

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
            placeholder="Reason for voiding this refund"
            disabled={voidRefundMutation.isPending}
            aria-invalid={reasonError ? "true" : "false"}
            aria-describedby={reasonError ? "void-reason-error" : undefined}
            maxLength={MAX_VOID_REASON_LENGTH + 10}
          />
          <div className="flex items-center justify-between">
            {reasonError ? (
              <p
                id="void-reason-error"
                className="text-destructive text-sm"
                role="alert"
              >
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
            disabled={voidRefundMutation.isPending}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleVoid}
            disabled={voidRefundMutation.isPending || !isReasonValid}
          >
            {voidRefundMutation.isPending && (
              <Loader2 className="mr-2 size-4 animate-spin" />
            )}
            Void
          </Button>
        </div>
      </div>
    </DialogWrapper>
  );
}
