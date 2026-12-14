import { orderQueryKeys } from "@/services/order/key";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { submitCustomerPayment } from "../customer-payment";
import { paymentQueryKeys } from "../key";
import { getApiErrorMessage, getApiErrorStatus } from "../payment-error";

export function useSubmitOrderPayment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ orderCode, image }: { orderCode: string; image: File }) =>
      submitCustomerPayment({ orderCode, image }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: paymentQueryKeys.all });
      queryClient.invalidateQueries({ queryKey: orderQueryKeys.all });
      toast.success("Payment submitted successfully", {
        description: "Your payment is pending verification.",
      });
    },
    onError: (error: unknown) => {
      queryClient.invalidateQueries({ queryKey: orderQueryKeys.all });
      if (getApiErrorStatus(error) === 409) {
        toast.error(
          "A payment is already awaiting verification for this order.",
          {
            description: getApiErrorMessage(
              error,
              "You can replace or delete the submitted payment proof instead.",
            ),
          },
        );
        return;
      }
      toast.error(
        getApiErrorMessage(error, "Failed to submit payment proof"),
      );
    },
  });
}
