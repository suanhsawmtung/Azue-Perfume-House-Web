import { queryClient } from "@/lib/query-client";
import { dashboardKeys } from "@/services/dashboard/key";
import { orderQueryKeys } from "@/services/order/key";
import { createPayment } from "@/services/payment/api";
import { paymentQueryKeys } from "@/services/payment/key";
import { AxiosError } from "axios";
import { redirect, type ActionFunctionArgs } from "react-router";
import { toast } from "sonner";

export async function action({ request }: ActionFunctionArgs) {
  const formData = await request.formData();
  const orderCode = formData.get("orderCode");
  const method = formData.get("method");
  const amount = formData.get("amount");

  if (!orderCode) {
    toast.error("Order code is required");
    return { error: "Order code is required" };
  }

  if (!method) {
    toast.error("Payment method is required");
    return { error: "Payment method is required" };
  }

  if (!amount || Number(amount) <= 0) {
    toast.error("Valid amount is required");
    return { error: "Valid amount is required" };
  }

  try {
    const response = await createPayment(formData);

    await queryClient.invalidateQueries({
      queryKey: paymentQueryKeys.all,
    });

    await queryClient.invalidateQueries({
      queryKey: orderQueryKeys.all,
    });

    await queryClient.invalidateQueries({
      queryKey: dashboardKeys.all,
    });

    toast.success(response.message || "Payment recorded successfully");

    return redirect("/admin/payments");
  } catch (error) {
    if (error instanceof AxiosError) {
      const errorData = error.response?.data;
      toast.error(errorData?.message || "Failed to record payment");
      return { error: errorData?.message || "Failed to record payment" };
    }
    throw error;
  }
}
