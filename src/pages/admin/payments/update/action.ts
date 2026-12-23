import { queryClient } from "@/lib/query-client";
import { dashboardKeys } from "@/services/dashboard/key";
import { orderQueryKeys } from "@/services/order/key";
import { updatePayment } from "@/services/payment/api";
import { paymentQueryKeys } from "@/services/payment/key";
import { AxiosError } from "axios";
import { redirect, type ActionFunctionArgs } from "react-router";
import { toast } from "sonner";

export async function action({ request, params }: ActionFunctionArgs) {
  const { id } = params;
  const formData = await request.formData();

  if (!id) {
    throw new Response("Payment ID is required", { status: 400 });
  }

  const paymentId = Number(id);

  if (isNaN(paymentId)) {
    throw new Response("Invalid payment ID", { status: 400 });
  }

  try {
    const response = await updatePayment(paymentId, formData);

    await queryClient.invalidateQueries({
      queryKey: paymentQueryKeys.detail(paymentId),
    });

    await queryClient.invalidateQueries({
      queryKey: paymentQueryKeys.lists(),
    });

    await queryClient.invalidateQueries({
      queryKey: orderQueryKeys.all,
    });

    await queryClient.invalidateQueries({
      queryKey: dashboardKeys.all,
    });

    toast.success(response.message || "Payment updated successfully");

    return redirect(`/admin/payments/${paymentId}`);
  } catch (error) {
    if (error instanceof AxiosError) {
      const errorData = error.response?.data;
      toast.error(errorData?.message || "Failed to update payment");
      return { error: errorData?.message || "Failed to update payment" };
    }
    throw error;
  }
}
