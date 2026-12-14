import { dashboardKeys } from "@/services/dashboard/key";
import { homeQueryKeys } from "@/services/home/key";
import { inventoryQueryKeys } from "@/services/inventory/key";
import { orderQueryKeys } from "@/services/order/key";
import {
  CustomerPaymentSubmissionError,
  submitPaymentForPlacedOrder,
} from "@/services/payment/customer-payment";
import { paymentQueryKeys } from "@/services/payment/key";
import { productQueryKeys } from "@/services/product/key";
import { useAuthStore } from "@/stores/auth.store";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { placeOrder } from "../api";
import {
  checkoutAttemptCoordinator,
  CheckoutSubmissionInProgressError,
  fingerprintCheckoutPayload,
} from "../checkout-idempotency";
import {
  formatInsufficientStockItems,
  parseInsufficientStockError,
  type InsufficientStockItem,
} from "../insufficient-stock";

interface UsePlaceOrderOptions {
  onInsufficientStock?: (items: InsufficientStockItem[]) => void;
}

export function usePlaceOrder(options?: UsePlaceOrderOptions) {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.authUser);

  return useMutation({
    mutationFn: ({ data }: { data: FormData }) => {
      if (!user) throw new Error("Unauthorized");
      const fingerprint = fingerprintCheckoutPayload(data);
      return checkoutAttemptCoordinator.run(
        fingerprint,
        async (idempotencyKey) => {
          const orderResult = await placeOrder(data, idempotencyKey);
          const paymentSubmitted = await submitPaymentForPlacedOrder(
            orderResult,
            data,
          );
          return paymentSubmitted
            ? { ...orderResult, paymentSubmitted }
            : orderResult;
        },
      );
    },
    onSuccess: (result) => {
      if (!user) return;
      queryClient.invalidateQueries({
        queryKey: orderQueryKeys.all,
      });

      queryClient.invalidateQueries({
        queryKey: productQueryKeys.all,
      });

      queryClient.invalidateQueries({
        queryKey: inventoryQueryKeys.all,
      });

      queryClient.invalidateQueries({
        queryKey: dashboardKeys.all,
      });

      queryClient.invalidateQueries({
        queryKey: homeQueryKeys.all,
      });
      const paymentSubmitted = result?.paymentSubmitted === true;
      if (paymentSubmitted) {
        queryClient.invalidateQueries({
          queryKey: paymentQueryKeys.all,
        });
      }
      toast.success(
        "Order placed successfully",
        paymentSubmitted
          ? {
              description:
                "Payment screenshot submitted and pending verification.",
            }
          : undefined,
      );
    },
    onError: (error: any) => {
      if (error instanceof CheckoutSubmissionInProgressError) {
        toast.error(
          "A checkout is already in progress. Please wait for it to finish before submitting again.",
        );
        return;
      }
      if (error instanceof CustomerPaymentSubmissionError) {
        const cause = error.cause as
          | {
              response?: { data?: { message?: unknown } };
              message?: unknown;
            }
          | undefined;
        const reason =
          (typeof cause?.response?.data?.message === "string" &&
            cause.response.data.message) ||
          (typeof cause?.message === "string" && cause.message) ||
          "Please try again.";
        toast.error(
          "Order placed, but your payment screenshot was not submitted.",
          {
            description: `Order ${error.orderCode} was created. Please try again to submit the screenshot for this order — do not place a new order. ${reason}`,
          },
        );
        return;
      }
      const stockItems = parseInsufficientStockError(error);
      if (stockItems) {
        if (options?.onInsufficientStock) {
          options.onInsufficientStock(stockItems);
          return;
        }
        toast.error("Some items no longer have enough available stock.", {
          description: formatInsufficientStockItems(stockItems).join("\n"),
        });
        return;
      }
      toast.error(error.response?.data?.message || "Failed to place order");
    },
  });
}
