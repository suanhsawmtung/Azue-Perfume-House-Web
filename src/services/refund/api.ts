import axios from "@/lib/api";
import type {
  CreateRefundResponse,
  RefundFormValues,
  RefundListResult,
  RefundQueryParams,
  RefundType,
  UpdateRefundResponse,
  VoidRefundResponse,
} from "@/types/refund.type";
export const DEFAULT_LIMIT = 10;

export const listRefunds = async (
  params?: RefundQueryParams,
): Promise<RefundListResult> => {
  const response = await axios.get("/admin/refunds", { params });
  const data = response.data?.data;

  return {
    items: data?.items || [],
    currentPage: data?.currentPage || 1,
    totalPages: data?.totalPages || 1,
    pageSize: data?.pageSize || DEFAULT_LIMIT,
  };
};

export const getRefund = async (id: number): Promise<RefundType> => {
  const response = await axios.get(`/admin/refunds/${id}`);
  return response.data.data;
};

export const createRefund = async (
  data: FormData | RefundFormValues,
): Promise<CreateRefundResponse> => {
  const isFormData = data instanceof FormData;
  const response = await axios.post("/admin/refunds", data, {
    headers: isFormData ? { "Content-Type": "multipart/form-data" } : undefined,
  });
  return response.data;
};

export const updateRefund = async (
  id: number,
  data: FormData | Partial<RefundFormValues>,
): Promise<UpdateRefundResponse> => {
  const isFormData = data instanceof FormData;
  const response = await axios.patch(`/admin/refunds/${id}`, data, {
    headers: isFormData ? { "Content-Type": "multipart/form-data" } : undefined,
  });
  return response.data;
};

export const voidRefund = async (
  id: number,
  data: { voidReason: string },
): Promise<VoidRefundResponse> => {
  const response = await axios.patch(`/admin/refunds/${id}/void`, data);
  return response.data;
};
