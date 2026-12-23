import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { TabButton } from "@/components/ui/tab-button";
import { Textarea } from "@/components/ui/textarea";
import { PAYMENT_METHODS } from "@/constants/payment.constant";
import { cn, formatImagePath } from "@/lib/utils";
import { useCreatePayment } from "@/services/payment/queries/useCreatePayment";
import { useVerifyPayment } from "@/services/payment/queries/useVerifyPayment";
import { updatePayment } from "@/services/payment/api";
import { orderQueryKeys } from "@/services/order/key";
import { paymentQueryKeys } from "@/services/payment/key";
import { dashboardKeys } from "@/services/dashboard/key";
import type { PaymentFormValues } from "@/types/payment.type";
import type { PaymentType } from "@/types/order.type";
import { paymentFormSchema } from "@/validations/payment.validation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { Camera, Image as ImageIcon, Loader2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Resolver } from "react-hook-form";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

interface CreateOrderPaymentFormProps {
  orderCode: string;
  onClose: () => void;
  pendingPayment?: PaymentType;
}

export function CreateOrderPaymentForm({
  orderCode,
  onClose,
  pendingPayment,
}: CreateOrderPaymentFormProps) {
  const createPaymentMutation = useCreatePayment();
  const verifyPaymentMutation = useVerifyPayment();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isMarkingFailed, setIsMarkingFailed] = useState(false);

  const isPendingMode = !!pendingPayment;
  const isSubmitting =
    createPaymentMutation.isPending ||
    verifyPaymentMutation.isPending ||
    isMarkingFailed;

  const form = useForm<PaymentFormValues>({
    resolver: zodResolver(paymentFormSchema) as Resolver<PaymentFormValues>,
    defaultValues: {
      orderCode,
      method: "BANK_TRANSFER",
      amount: 0,
      reference: "",
      note: "",
      paidAt: new Date().toISOString().split("T")[0],
      image: undefined,
      imagePublicId: "",
      voidReason: "",
    },
  });

  useEffect(() => {
    form.reset({
      orderCode,
      method: (isPendingMode ? "" : "BANK_TRANSFER") as PaymentFormValues["method"],
      amount: (isPendingMode ? undefined : 0) as unknown as number,
      reference: "",
      note: "",
      paidAt: isPendingMode ? "" : new Date().toISOString().split("T")[0],
      image: undefined,
      imagePublicId: "",
      voidReason: "",
    });
  }, [form, orderCode, isPendingMode, pendingPayment]);

  const handleImageClick = useCallback(() => {
    if (isPendingMode || isSubmitting) return;
    fileInputRef.current?.click();
  }, [isPendingMode, isSubmitting]);

  const handleImageChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (isPendingMode) return;
      const file = e.target.files?.[0];
      if (file) {
        form.setValue("image", file, { shouldValidate: true });
      }
    },
    [form, isPendingMode],
  );

  const imageFile = form.watch("image");
  const imageUrl = useMemo(() => {
    if (imageFile) return URL.createObjectURL(imageFile);
    if (isPendingMode && pendingPayment?.image) {
      return formatImagePath(pendingPayment.image, "order");
    }
    return null;
  }, [imageFile, isPendingMode, pendingPayment?.image]);

  useEffect(() => {
    return () => {
      if (imageUrl && imageFile) URL.revokeObjectURL(imageUrl);
    };
  }, [imageUrl, imageFile]);

  const onSubmit = async (values: PaymentFormValues) => {
    if (isPendingMode && pendingPayment) {
      try {
        const formData = new FormData();
        formData.append("method", values.method);
        if (values.reference) formData.append("reference", values.reference);
        if (values.note) formData.append("note", values.note);
        if (values.paidAt) formData.append("paidAt", values.paidAt);
        await updatePayment(pendingPayment.id, formData);
      } catch (error: any) {
        toast.error(
          error?.response?.data?.message || "Failed to update payment",
        );
        return;
      }

      verifyPaymentMutation.mutate(
        {
          id: pendingPayment.id,
          data: { status: "SUCCESS", amount: values.amount },
        },
        { onSuccess: () => onClose() },
      );
      return;
    }

    const formData = new FormData();
    formData.append("orderCode", values.orderCode);
    formData.append("amount", String(values.amount));
    formData.append("method", values.method);
    if (values.reference) formData.append("reference", values.reference);
    if (values.note) formData.append("note", values.note);
    if (values.paidAt) formData.append("paidAt", values.paidAt);
    if (values.image) formData.append("image", values.image);
    if (values.imagePublicId)
      formData.append("imagePublicId", values.imagePublicId);

    createPaymentMutation.mutate(formData, {
      onSuccess: () => {
        onClose();
      },
    });
  };

  const handleMarkAsFailed = async () => {
    if (!pendingPayment) return;
    try {
      setIsMarkingFailed(true);
      await verifyPaymentMutation.mutateAsync({
        id: pendingPayment.id,
        data: { status: "FAILED" },
      });
      form.reset({
        orderCode,
        method: "" as PaymentFormValues["method"],
        amount: undefined as unknown as number,
        reference: "",
        note: "",
        paidAt: "",
        image: undefined,
        imagePublicId: "",
        voidReason: "",
      });
      onClose();
    } catch {
      // hook handles toast
    } finally {
      setIsMarkingFailed(false);
    }
  };

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="max-h-[500px] space-y-6 overflow-y-auto pr-2"
      >
        <FormField
          control={form.control}
          name="image"
          render={() => (
            <FormItem className="flex flex-col justify-start">
              <FormLabel>
                Payment Screenshot{isPendingMode ? "" : " (Optional)"}
              </FormLabel>
              <FormControl>
                <div
                  onClick={handleImageClick}
                  className={cn(
                    "bg-muted/10 flex h-auto w-full flex-col items-center justify-center gap-3 rounded-lg transition-colors",
                    !isPendingMode && "hover:border-primary/50 cursor-pointer",
                    imageUrl
                      ? ""
                      : "border-muted-foreground/25 border-2 border-dashed p-8",
                    isPendingMode && "cursor-not-allowed opacity-90",
                  )}
                  aria-disabled={isPendingMode}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg, image/png, image/jpg"
                    onChange={handleImageChange}
                    className="hidden"
                    disabled={isSubmitting || isPendingMode}
                  />
                  {imageUrl ? (
                    <div className="relative w-full overflow-hidden rounded-lg">
                      <img
                        src={imageUrl}
                        alt="Payment proof preview"
                        className="h-auto w-full rounded-lg object-cover"
                      />
                      {!isPendingMode && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity hover:opacity-100">
                          <Camera className="h-8 w-8 text-white" />
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex min-h-[140px] flex-col items-center justify-center gap-3">
                      <ImageIcon className="text-muted-foreground h-6 w-6" />
                      <p className="text-muted-foreground text-xs font-normal">
                        {isPendingMode ? "No image uploaded" : "Choose an image"}
                      </p>
                    </div>
                  )}
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="amount"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Amount</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  name={field.name}
                  ref={field.ref}
                  onBlur={field.onBlur}
                  onChange={(e) => {
                    const v = e.target.value;
                    field.onChange(v === "" ? undefined : Number(v));
                  }}
                  value={
                    field.value === undefined || Number.isNaN(field.value)
                      ? ""
                      : field.value
                  }
                  disabled={isSubmitting}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="method"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Payment Method</FormLabel>
              <FormControl>
                <div className="flex flex-wrap gap-2">
                  {PAYMENT_METHODS.map((method) => (
                    <TabButton
                      key={method.key}
                      text={method.text}
                      isSelected={field.value === method.key}
                      onClick={() => field.onChange(method.key)}
                      disabled={isSubmitting}
                    />
                  ))}
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="reference"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Reference (Optional)</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  placeholder="Transaction ID, etc."
                  value={field.value || ""}
                  disabled={isSubmitting}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="paidAt"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Paid At (Optional)</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  type="date"
                  value={field.value || ""}
                  disabled={isSubmitting}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="note"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Internal Note (Optional)</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Additional information..."
                  className="min-h-[100px] resize-none"
                  {...field}
                  value={field.value || ""}
                  disabled={isSubmitting}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex justify-end gap-3">
          {isPendingMode && (
            <Button
              type="button"
              variant="outline"
              onClick={handleMarkAsFailed}
              disabled={isSubmitting}
              className="mr-auto border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 hover:text-rose-800"
            >
              {isMarkingFailed && (
                <Loader2 className="mr-2 size-4 animate-spin" />
              )}
              Mark as Failed
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {(createPaymentMutation.isPending ||
              verifyPaymentMutation.isPending) &&
              !isMarkingFailed && (
                <Loader2 className="mr-2 size-4 animate-spin" />
              )}
            {isPendingMode ? "Submit Payment" : "Create Payment"}
          </Button>
        </div>
      </form>
    </Form>
  );
}
