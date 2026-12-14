import { orderQueryKeys } from "@/services/order/key";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { editOrderPayment } from "../api";
import {
  buildCustomerPaymentFormData,
  validatePaymentProofImage,
} from "../customer-payment";
import { paymentQueryKeys } from "../key";
import { getApiErrorMessage, getApiErrorStatus } from "../payment-error";

export function useEditOrderPayment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ orderCode, image }: { orderCode: string; image: File }) => {
      const validationMessage = validatePaymentProofImage(image);
      if (validationMessage) throw new Error(validationMessage);
      return editOrderPayment(orderCode, buildCustomerPaymentFormData(image));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: paymentQueryKeys.all });
      queryClient.invalidateQueries({ queryKey: orderQueryKeys.all });
      toast.success("Payment proof updated successfully", {
        description: "Your payment is pending verification.",
      });
    },
    onError: (error: unknown) => {
      queryClient.invalidateQueries({ queryKey: orderQueryKeys.all });
      if (getApiErrorStatus(error) === 404) {
        toast.error("No payment proof found for this order.", {
          description: getApiErrorMessage(
            error,
            "Submit your payment screenshot first.",
          ),
        });
        return;
      }
      toast.error(
        getApiErrorMessage(error, "Failed to update payment proof"),
      );
    },
  });
}
