import type {
  RefundFilterFormSchema,
  refundFormSchema,
} from "@/validations/refund.validation";
import type z from "zod";

export type RefundStatus = "PENDING" | "SUCCESS" | "FAILED" | "VOIDED";

export type SafeAdminUser = {
  id: number;
  firstName: string | null;
  lastName: string | null;
  username: string;
  email: string;
};

export type RefundOrder = {
  id: number;
  code: string;
  status: string;
  paymentStatus: string;
  totalPrice: number;
  userId: number;
  user: SafeAdminUser;
};

export type RefundType = {
  id: number;
  orderId: number;
  amount: number;
  reason: string | null;
  image: string | null;
  imagePublicId: string | null;
  voidedAt: string | null;
  voidedById: number | null;
  voidedBy: SafeAdminUser | null;
  voidReason: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  status: RefundStatus;
  order: RefundOrder;
};

export type RefundListResult = {
  items: RefundType[];
  currentPage: number;
  totalPages: number;
  pageSize: number;
};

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

export type RefundFormValues = z.infer<typeof refundFormSchema>;

export type RefundFilterFormValues = z.infer<typeof RefundFilterFormSchema>;
