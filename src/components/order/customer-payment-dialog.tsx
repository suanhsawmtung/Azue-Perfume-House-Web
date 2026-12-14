import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatDateTime, formatImagePath } from "@/lib/utils";
import { validatePaymentProofImage } from "@/services/payment/customer-payment";
import { useDeleteOrderPayment } from "@/services/payment/queries/useDeleteOrderPayment";
import { useEditOrderPayment } from "@/services/payment/queries/useEditOrderPayment";
import { useSubmitOrderPayment } from "@/services/payment/queries/useSubmitOrderPayment";
import type { OrderType } from "@/types/order.type";
import { Loader2, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";

interface CustomerPaymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: OrderType | null;
}

export function CustomerPaymentDialog({
  open,
  onOpenChange,
  order,
}: CustomerPaymentDialogProps) {
  const [image, setImage] = useState<File | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const submitMutation = useSubmitOrderPayment();
  const editMutation = useEditOrderPayment();
  const deleteMutation = useDeleteOrderPayment();
  const isPending =
    submitMutation.isPending ||
    editMutation.isPending ||
    deleteMutation.isPending;

  useEffect(() => {
    if (open) {
      setImage(null);
      setValidationError(null);
      setConfirmingDelete(false);
    }
  }, [open, order?.code]);

  if (!order) return null;

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    if (!file) {
      setImage(null);
      setValidationError(null);
      return;
    }
    const message = validatePaymentProofImage(file);
    if (message) {
      setImage(null);
      setValidationError(message);
      return;
    }
    setValidationError(null);
    setImage(file);
  };

  const handleSubmit = () => {
    if (!image || validationError) return;
    submitMutation.mutate(
      { orderCode: order.code, image },
      {
        onSuccess: () => onOpenChange(false),
      },
    );
  };

  const handleEdit = () => {
    if (!image || validationError) return;
    editMutation.mutate(
      { orderCode: order.code, image },
      {
        onSuccess: () => onOpenChange(false),
      },
    );
  };

  const handleDelete = () => {
    deleteMutation.mutate(order.code, {
      onSuccess: () => onOpenChange(false),
    });
  };

  const hasInvalidImage = !image || validationError !== null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Payment Proof for Order #{order.code}</DialogTitle>
          <DialogDescription>
            Upload your bank transfer screenshot. Your payment remains pending
            until our team verifies it.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {order.paymentSubmissionDeadline && (
            <p className="text-muted-foreground text-sm">
              Payment deadline:{" "}
              {formatDateTime(order.paymentSubmissionDeadline)}
            </p>
          )}

          {order.image ? (
            <div className="space-y-2">
              <p className="text-sm font-medium">
                Screenshot currently on file
              </p>
              <img
                src={formatImagePath(order.image, "order")}
                alt="Current payment proof"
                className="h-40 w-full rounded-lg border object-contain"
              />
            </div>
          ) : (
            <p className="text-muted-foreground text-sm">
              No payment screenshot on file yet.
            </p>
          )}

          <div className="space-y-2">
            <Label htmlFor="customer-payment-proof">
              Payment screenshot (JPG, JPEG, or PNG, max 5 MB)
            </Label>
            <Input
              id="customer-payment-proof"
              type="file"
              accept="image/jpeg,image/png,image/jpg"
              onChange={handleFileChange}
              disabled={isPending}
            />
            {image && (
              <p className="text-muted-foreground text-sm">{image.name}</p>
            )}
            {validationError && (
              <p className="text-sm text-red-600">{validationError}</p>
            )}
          </div>

          {!confirmingDelete ? (
            <Button
              type="button"
              variant="outline"
              className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950/50"
              onClick={() => setConfirmingDelete(true)}
              disabled={isPending}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Delete payment proof
            </Button>
          ) : (
            <div className="space-y-3 rounded-lg border border-red-200 p-3 dark:border-red-800">
              <p className="text-sm">
                Delete the submitted payment proof for this order? This cannot
                be undone.
              </p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setConfirmingDelete(false)}
                  disabled={isPending}
                >
                  Cancel deletion
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  onClick={handleDelete}
                  disabled={isPending}
                >
                  {deleteMutation.isPending && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Confirm deletion
                </Button>
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isPending}
          >
            Close
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={isPending || hasInvalidImage}
          >
            {submitMutation.isPending && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            )}
            Submit payment proof
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={handleEdit}
            disabled={isPending || hasInvalidImage}
          >
            {editMutation.isPending && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            )}
            Replace payment proof
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
