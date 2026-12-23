import { queryClient } from "@/lib/query-client";
import { dashboardKeys } from "@/services/dashboard/key";
import { orderQueryKeys } from "@/services/order/key";
import { updateRefund } from "@/services/refund/api";
import { refundQueryKeys } from "@/services/refund/key";
import { AxiosError } from "axios";
import { redirect, type ActionFunctionArgs } from "react-router";
import { toast } from "sonner";

// Action for updating a refund
export async function action({ request, params }: ActionFunctionArgs) {
  const { id } = params;
  const formData = await request.formData();

  if (!id) {
    throw new Response("Refund ID is required", { status: 400 });
  }

  const refundId = Number(id);

  if (isNaN(refundId)) {
    throw new Response("Invalid refund ID", { status: 400 });
  }

  const reason = formData.get("reason") as string;

  if (!reason || reason.trim().length === 0) {
    toast.error("Reason is required");
    return { error: "Reason is required" };
  }

  try {
    const response = await updateRefund(refundId, formData);

    // Invalidate queries
    await queryClient.invalidateQueries({
      queryKey: refundQueryKeys.all,
    });

    await queryClient.invalidateQueries({
      queryKey: orderQueryKeys.all,
    });

    await queryClient.invalidateQueries({
      queryKey: dashboardKeys.all,
    });

    // Show success toast
    toast.success(response.message || "Refund updated successfully");

    // Redirect to refunds detail page
    return redirect(`/admin/refunds/${refundId}`);
  } catch (error) {
    if (error instanceof AxiosError) {
      const errorData = error.response?.data;
      toast.error(errorData?.message || "Failed to update refund");
      return { error: errorData?.message || "Failed to update refund" };
    }
    throw error;
  }
}
