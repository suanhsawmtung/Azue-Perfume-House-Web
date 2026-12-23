import axios from "@/lib/api";
import type {
  CreatePaymentResponse,
  DeleteCustomerPaymentResponse,
  PaymentFormValues,
  PaymentListResult,
  PaymentQueryParams,
  PaymentType,
  UpdatePaymentResponse,
  VerifyPaymentResponse,
  VoidPaymentResponse,
} from "@/types/payment.type";

export const DEFAULT_LIMIT = 10;

export const listPayments = async (
  params?: PaymentQueryParams,
): Promise<PaymentListResult> => {
  const response = await axios.get("/admin/payments", { params });
  const data = response.data?.data;

  return {
    items: data?.items || [],
    currentPage: data?.currentPage || 1,
    totalPages: data?.totalPages || 1,
    pageSize: data?.pageSize || DEFAULT_LIMIT,
  };
};

export const getPayment = async (id: number): Promise<PaymentType> => {
  const response = await axios.get(`/admin/payments/${id}`);
  return response.data.data;
};

export const createPayment = async (
  data: FormData | PaymentFormValues,
): Promise<CreatePaymentResponse> => {
  // Axios auto-detects FormData and sets Content-Type to multipart/form-data.
  // Plain objects are sent as JSON.
  const isFormData = data instanceof FormData;
  const response = await axios.post("/admin/payments", data, {
    headers: isFormData ? { "Content-Type": "multipart/form-data" } : undefined,
  });
  return response.data;
};

export const updatePayment = async (
  id: number,
  data: FormData | Partial<PaymentFormValues>,
): Promise<UpdatePaymentResponse> => {
  const isFormData = data instanceof FormData;
  const response = await axios.patch(`/admin/payments/${id}`, data, {
    headers: isFormData ? { "Content-Type": "multipart/form-data" } : undefined,
  });
  return response.data;
};

export const verifyPayment = async (
  id: number,
  data: { status: "SUCCESS" | "FAILED"; amount?: number },
): Promise<VerifyPaymentResponse> => {
  const response = await axios.patch(`/admin/payments/${id}/verify`, data);
  return response.data;
};

export const voidPayment = async (
  id: number,
  data: { voidReason: string },
): Promise<VoidPaymentResponse> => {
  const response = await axios.patch(`/admin/payments/${id}/void`, data);
  return response.data;
};

export const submitOrderPayment = async (
  orderCode: string,
  formData: FormData,
  idempotencyKey: string,
): Promise<CreatePaymentResponse> => {
  const response = await axios.post(`/orders/${orderCode}/payments`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
      "Idempotency-Key": idempotencyKey,
    },
  });
  return response.data;
};

export const editOrderPayment = async (
  orderCode: string,
  formData: FormData,
): Promise<CreatePaymentResponse> => {
  const response = await axios.patch(
    `/orders/${orderCode}/payments`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    },
  );
  return response.data;
};

export const deleteOrderPayment = async (
  orderCode: string,
): Promise<DeleteCustomerPaymentResponse> => {
  const response = await axios.delete(`/orders/${orderCode}/payments`);
  return response.data;
};
