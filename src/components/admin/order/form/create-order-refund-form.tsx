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
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { useCreateRefund } from "@/services/refund/queries/useCreateRefund";
import type { RefundFormValues } from "@/types/refund.type";
import { refundFormSchema } from "@/validations/refund.validation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Camera, Image as ImageIcon, Loader2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef } from "react";
import type { Resolver } from "react-hook-form";
import { useForm } from "react-hook-form";

interface CreateOrderRefundFormProps {
  orderCode: string;
  onClose: () => void;
}

export function CreateOrderRefundForm({
  orderCode,
  onClose,
}: CreateOrderRefundFormProps) {
  const createRefundMutation = useCreateRefund();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const form = useForm<RefundFormValues>({
    resolver: zodResolver(refundFormSchema) as Resolver<RefundFormValues>,
    defaultValues: {
      orderCode,
      amount: 0,
      reason: "",
      image: undefined,
      imagePublicId: "",
      voidReason: "",
    },
  });

  const handleImageClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleImageChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        form.setValue("image", file, { shouldValidate: true });
      }
    },
    [form],
  );

  const imageFile = form.watch("image");
  const imageUrl = useMemo(() => {
    if (imageFile) return URL.createObjectURL(imageFile);
    return null;
  }, [imageFile]);

  useEffect(() => {
    return () => {
      if (imageUrl) URL.revokeObjectURL(imageUrl);
    };
  }, [imageUrl]);

  const onSubmit = (values: RefundFormValues) => {
    const formData = new FormData();
    formData.append("orderCode", values.orderCode);
    formData.append("amount", String(values.amount));
    formData.append("reason", values.reason);
    if (values.image) formData.append("image", values.image);
    if (values.imagePublicId)
      formData.append("imagePublicId", values.imagePublicId);

    createRefundMutation.mutate(formData, {
      onSuccess: () => {
        onClose();
      },
    });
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
              <FormLabel>Refund Image (Optional)</FormLabel>
              <FormControl>
                <div
                  onClick={handleImageClick}
                  className={cn(
                    "bg-muted/10 hover:border-primary/50 flex h-auto w-full cursor-pointer flex-col items-center justify-center gap-3 rounded-lg transition-colors",
                    imageUrl
                      ? ""
                      : "border-muted-foreground/25 border-2 border-dashed p-8",
                  )}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg, image/png, image/jpg"
                    onChange={handleImageChange}
                    className="hidden"
                    disabled={createRefundMutation.isPending}
                  />
                  {imageUrl ? (
                    <div className="relative w-full overflow-hidden rounded-lg">
                      <img
                        src={imageUrl}
                        alt="Refund evidence preview"
                        className="h-auto w-full rounded-lg object-cover"
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity hover:opacity-100">
                        <Camera className="h-8 w-8 text-white" />
                      </div>
                    </div>
                  ) : (
                    <div className="flex min-h-[140px] flex-col items-center justify-center gap-3">
                      <ImageIcon className="text-muted-foreground h-6 w-6" />
                      <p className="text-muted-foreground text-xs font-normal">
                        Choose an image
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
                  {...field}
                  disabled={createRefundMutation.isPending}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="reason"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Reason</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Reason for refund..."
                  className="min-h-[120px]"
                  {...field}
                  disabled={createRefundMutation.isPending}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={createRefundMutation.isPending}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={createRefundMutation.isPending}>
            {createRefundMutation.isPending && (
              <Loader2 className="mr-2 size-4 animate-spin" />
            )}
            Create Refund
          </Button>
        </div>
      </form>
    </Form>
  );
}
