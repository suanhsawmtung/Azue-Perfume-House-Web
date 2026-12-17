import type { RefundFilterFormSchema, refundSchema } from "@/validations/refund.validation";
import type z from "zod";

export type RefundStatus = "PENDING" | "SUCCESS" | "FAILED" | "VOIDED";

export type RefundType = {
  id: number;
  orderId: number;
  amount: number;
  reason: string | null;
  image: string | null;
  imagePublicId: string | null;
  status: RefundStatus;
  voidedAt: string | null;
  voidedById: number | null;
  voidReason: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  order: {
    id: number;
    code: string;
    totalPrice?: number;
    status?: string;
  } | null;
};

export interface RefundListResult {
  items: RefundType[];
  currentPage: number;
  totalPages: number;
  pageSize: number;
}

export interface RefundQueryParams {
  limit?: number;
  offset?: number;
  search?: string;
  status?: string;
}

export interface VoidRefundResponse {
  success: boolean;
  message: string;
}

export interface UpdateRefundResponse {
  success: boolean;
  message: string;
  data: RefundType;
}

export interface CreateRefundResponse {
  success: boolean;
  message: string;
  data: RefundType;
}

export type RefundFormValues = z.infer<typeof refundSchema>;

export type RefundFilterFormValues = z.infer<typeof RefundFilterFormSchema>;
