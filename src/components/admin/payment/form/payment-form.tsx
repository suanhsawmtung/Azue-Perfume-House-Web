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
import type { PaymentFormValues, PaymentType } from "@/types/payment.type";
import { paymentFormSchema } from "@/validations/payment.validation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Camera, Image as ImageIcon, Loader2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef } from "react";
import type { Resolver } from "react-hook-form";
import { useForm } from "react-hook-form";
import { useNavigation, useSubmit } from "react-router";

interface PaymentFormProps {
  payment?: PaymentType;
}

export function PaymentForm({ payment }: PaymentFormProps) {
  const submit = useSubmit();
  const navigation = useNavigation();
  const isSubmitting = navigation.state === "submitting";
  const isUpdate = !!payment;
  const isVoided = isUpdate && payment?.status === "VOIDED";

  const fileInputRef = useRef<HTMLInputElement>(null);

  const form = useForm<PaymentFormValues>({
    resolver: zodResolver(paymentFormSchema) as Resolver<PaymentFormValues>,
    defaultValues: {
      orderCode: payment?.order?.code || "",
      method: payment?.method || "BANK_TRANSFER",
      amount: payment?.amount || 0,
      reference: payment?.reference || "",
      note: payment?.note || "",
      paidAt: payment?.paidAt
        ? new Date(payment.paidAt).toISOString().split("T")[0]
        : new Date().toISOString().split("T")[0],
      image: undefined,
      imagePublicId: payment?.imagePublicId || "",
      voidReason: payment?.voidReason || "",
    },
  });

  const handleImageClick = useCallback(() => {
    if (isUpdate || isSubmitting) return;
    fileInputRef.current?.click();
  }, [isUpdate, isSubmitting]);

  const handleImageChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (isUpdate) return;
      const file = e.target.files?.[0];
      if (file) {
        form.setValue("image", file, { shouldValidate: true });
      }
    },
    [form, isUpdate],
  );

  const imageFile = form.watch("image");
  const imageUrl = useMemo(() => {
    if (imageFile) {
      return URL.createObjectURL(imageFile);
    }
    if (isUpdate && payment?.image) {
      return formatImagePath(payment.image, "payment");
    }
    return null;
  }, [imageFile, isUpdate, payment?.image]);

  useEffect(() => {
    return () => {
      if (imageUrl && imageFile) {
        URL.revokeObjectURL(imageUrl);
      }
    };
  }, [imageUrl, imageFile]);

  const onSubmit = (values: PaymentFormValues) => {
    const formData = new FormData();

    if (!isUpdate) {
      formData.append("orderCode", values.orderCode);
      formData.append("amount", String(values.amount));

      if (values.image) {
        formData.append("image", values.image);
      }

      if (values.imagePublicId) {
        formData.append("imagePublicId", values.imagePublicId);
      }
    }

    if (values.reference) formData.append("reference", values.reference);
    if (values.note) formData.append("note", values.note);
    if (values.paidAt) formData.append("paidAt", values.paidAt);
    formData.append("method", values.method);

    if (isVoided && values.voidReason) {
      formData.append("voidReason", values.voidReason);
    }

    submit(formData, {
      method: isUpdate ? "PATCH" : "POST",
      encType: "multipart/form-data",
    });
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        {isUpdate && (
          <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-700">
            Payment screenshot cannot be changed after creation. If the
            screenshot or amount is wrong, void this payment and create a new
            one.
          </p>
        )}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <FormField
            control={form.control}
            name="image"
            render={() => (
              <FormItem className="flex flex-col justify-start">
                <FormLabel>
                  Payment Screenshot{isUpdate ? "" : " (Optional)"}
                </FormLabel>
                <FormControl>
                  <div
                    onClick={handleImageClick}
                    className={cn(
                      "bg-muted/10 flex h-auto w-full flex-col items-center justify-center gap-3 rounded-lg transition-colors",
                      !isUpdate && "hover:border-primary/50 cursor-pointer",
                      !isUpdate &&
                        !imageUrl &&
                        "border-muted-foreground/25 border-2 border-dashed p-8",
                      isUpdate && "cursor-not-allowed opacity-95",
                    )}
                    aria-disabled={isUpdate}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg, image/png, image/jpg"
                      onChange={handleImageChange}
                      className="hidden"
                      disabled={isSubmitting || isUpdate}
                    />
                    {imageUrl ? (
                      <div className="relative w-full overflow-hidden rounded-lg">
                        <img
                          src={imageUrl}
                          alt="Payment proof preview"
                          className="h-auto w-full rounded-lg object-cover"
                        />
                        {!isUpdate && (
                          <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
                            <Camera className="h-8 w-8 text-white" />
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="flex min-h-[182px] flex-col items-center justify-center gap-3 md:min-h-[440px]">
                        <ImageIcon className="text-muted-foreground h-6 w-6" />
                        <p className="text-muted-foreground text-xs font-normal">
                          {isUpdate ? "No image uploaded" : "Choose an image"}
                        </p>
                      </div>
                    )}
                  </div>
                </FormControl>

                <FormMessage />
              </FormItem>
            )}
          />
          <div className="space-y-6">
            <FormField
              control={form.control}
              name="orderCode"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Order Code</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Enter order code"
                      {...field}
                      disabled={isSubmitting || isUpdate}
                    />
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
                      {...field}
                      disabled={isSubmitting || isUpdate}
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
                <FormItem className="col-span-1 md:col-span-2">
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

            {isVoided && (
              <FormField
                control={form.control}
                name="voidReason"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Void Reason</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Reason this payment was voided"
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
            )}
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => window.history.back()}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
            {isUpdate ? "Update Payment" : "Record Payment"}
          </Button>
        </div>
      </form>
    </Form>
  );
}
