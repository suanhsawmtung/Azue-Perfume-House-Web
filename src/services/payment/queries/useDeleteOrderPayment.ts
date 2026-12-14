import { orderQueryKeys } from "@/services/order/key";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { deleteOrderPayment } from "../api";
import { paymentQueryKeys } from "../key";
import { getApiErrorMessage, getApiErrorStatus } from "../payment-error";

export function useDeleteOrderPayment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (orderCode: string) => deleteOrderPayment(orderCode),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: paymentQueryKeys.all });
      queryClient.invalidateQueries({ queryKey: orderQueryKeys.all });
      toast.success("Payment proof deleted", {
        description:
          "You can submit a new payment screenshot before the payment deadline.",
      });
    },
    onError: (error: unknown) => {
      queryClient.invalidateQueries({ queryKey: orderQueryKeys.all });
      if (getApiErrorStatus(error) === 404) {
        toast.error("No payment proof found for this order.", {
          description: getApiErrorMessage(
            error,
            "There is no submitted payment proof to delete.",
          ),
        });
        return;
      }
      toast.error(
        getApiErrorMessage(error, "Failed to delete payment proof"),
      );
    },
  });
}
