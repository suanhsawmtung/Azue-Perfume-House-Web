import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatPrice } from "@/lib/utils";
import { useVerifyPayment } from "@/services/payment/queries/useVerifyPayment";
import type { PaymentType } from "@/types/order.type";
import { AlertCircle, CheckCircle2, XCircle, Image as ImageIcon } from "lucide-react";
import { useState } from "react";
import { formatImagePath } from "@/lib/utils";

interface PendingPaymentAlertProps {
  payments: PaymentType[];
  orderTotalPrice?: number;
  orderTotalPaidAmount?: number;
}

export function PendingPaymentAlert({ 
  payments, 
  orderTotalPrice, 
  orderTotalPaidAmount
}: PendingPaymentAlertProps) {
  const { mutate: verifyPayment, isPending } = useVerifyPayment();

  const [verifiedAmount, setVerifiedAmount] = useState("");
  const [amountError, setAmountError] = useState<string | null>(null);

  const pendingPayment = payments?.find((p) => p.status === "PENDING");

  if (!pendingPayment) return null;

  // Calculate remaining balance
  const approvedPaymentsTotal = orderTotalPaidAmount || 0;
  const totalPrice = orderTotalPrice || 0;
  const remainingBalance = totalPrice - approvedPaymentsTotal;

  const handleApprove = () => {
    const amount = Number(verifiedAmount);
    
    // Validate amount
    if (!verifiedAmount.trim()) {
      setAmountError("Verified amount is required");
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      setAmountError("Amount must be a positive number");
      return;
    }
    if (remainingBalance > 0 && amount > remainingBalance) {
      setAmountError(`Approved amount exceeds remaining balance of ${formatPrice(remainingBalance)}`);
      return;
    }
    
    setAmountError(null);
    verifyPayment({
      id: pendingPayment.id,
      data: { status: "SUCCESS", amount },
    });
  };

  const handleReject = () => {
    setAmountError(null);
    verifyPayment({
      id: pendingPayment.id,
      data: { status: "FAILED" },
    });
  };

  // Format the payment screenshot URL
  const paymentImageUrl = pendingPayment.image 
    ? formatImagePath(pendingPayment.image, "order")
    : null;

  return (
    <Alert variant="default" className="border-amber-200 bg-amber-50 dark:border-muted dark:bg-secondary">
      <AlertCircle className="h-5 w-5 text-amber-600" />
      <div className="flex w-full flex-col gap-4">
        <div className="w-full">
          <AlertTitle className="text-amber-800 dark:text-amber-300 font-bold">Action Required: Pending Payment</AlertTitle>
          <AlertDescription className="text-amber-700 dark:text-amber-200 inline-block">
            {pendingPayment.amount != null ? (
              <>A payment of <span className="font-bold">{formatPrice(Number(pendingPayment.amount))}</span> via <span className="font-semibold">{pendingPayment.method.replace("_", " ")}</span> is awaiting verification.</>
            ) : (
              <>A payment via <span className="font-semibold">{pendingPayment.method.replace("_", " ")}</span> is awaiting verification (amount pending verification).</>
            )}
            Please verify the transfer screenshot before proceeding.
          </AlertDescription>
        </div>

        {/* Payment Screenshot */}
        <div className="space-y-2">
          <Label className="text-sm font-medium">Payment Screenshot</Label>
          {paymentImageUrl ? (
            <div className="relative aspect-[2/3] w-full max-w-xs border rounded-lg overflow-hidden bg-muted">
              <img
                src={paymentImageUrl}
                alt="Payment proof"
                className="h-full w-full object-cover"
              />
            </div>
          ) : (
            <div className="relative aspect-[2/3] w-full max-w-xs border rounded-lg overflow-hidden bg-muted flex items-center justify-center">
              <div className="text-center text-muted-foreground">
                <ImageIcon className="mx-auto mb-2 h-8 w-8 opacity-50" />
                <p className="text-sm">No screenshot uploaded</p>
              </div>
            </div>
          )}
        </div>

        {/* Verified Amount Input */}
        <div className="space-y-2">
          <Label className="text-sm font-medium" htmlFor="verified-amount">
            Verified Amount (Ks)
            {remainingBalance > 0 && (
              <span className="ml-2 text-xs text-muted-foreground">
                (Remaining balance: {formatPrice(remainingBalance)})
              </span>
            )}
          </Label>
          <Input
            id="verified-amount"
            type="number"
            step="0.01"
            min="0.01"
            value={verifiedAmount}
            onChange={(e) => {
              setVerifiedAmount(e.target.value);
              if (amountError) setAmountError(null);
            }}
            onBlur={() => {
              const amount = Number(verifiedAmount);
              if (!verifiedAmount.trim()) {
                setAmountError("Verified amount is required");
              } else if (!Number.isFinite(amount) || amount <= 0) {
                setAmountError("Amount must be a positive number");
              } else if (remainingBalance > 0 && amount > remainingBalance) {
                setAmountError(`Approved amount exceeds remaining balance of ${formatPrice(remainingBalance)}`);
              } else {
                setAmountError(null);
              }
            }}
            disabled={isPending}
            className={amountError ? "border-destructive focus:border-destructive focus:ring-destructive" : ""}
            aria-invalid={amountError ? "true" : "false"}
            aria-describedby={amountError ? "amount-error" : undefined}
          />
          {amountError && (
            <p id="amount-error" className="text-sm text-destructive" role="alert">
              {amountError}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant={amountError ? "outline" : "default"}
            className="border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 hover:text-emerald-800"
            disabled={isPending || !!amountError}
            onClick={handleApprove}
          >
            <CheckCircle2 className="mr-2 h-4 w-4" />
            Mark as Successful
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 hover:text-rose-800"
            disabled={isPending}
            onClick={handleReject}
          >
            <XCircle className="mr-2 h-4 w-4" />
            Mark as Failed
          </Button>
        </div>
      </div>
    </Alert>
  );
}
