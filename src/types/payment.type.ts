import type { paymentFilterFormSchema, paymentSchema } from "@/validations/payment.validation";
import type z from "zod";

export type PaymentStatus = "PENDING" | "SUCCESS" | "FAILED" | "VOIDED";

export type PaymentMethod = "BANK_TRANSFER" | "CASH" | "CARD" | "E_WALLET";

export type PaymentType = {
  id: number;
  orderId: number;
  method: PaymentMethod;
  amount: number | null;
  status: PaymentStatus;
  reference: string | null;
  note: string | null;
  image: string | null;
  imagePublicId: string | null;
  paidAt: string | null;
  voidedAt: string | null;
  voidedById: number | null;
  voidReason: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  order: {
    id: number;
    code: string;
  } | null;
};

export interface PaymentListResult {
  items: PaymentType[];
  currentPage: number;
  totalPages: number;
  pageSize: number;
}

export interface PaymentQueryParams {
  limit?: number;
  offset?: number;
  search?: string;
  method?: string;
  status?: string;
}

export interface VoidPaymentResponse {
  success: boolean;
  message: string;
}

export interface UpdatePaymentResponse {
  success: boolean;
  message: string;
  data: PaymentType;
}

export interface VerifyPaymentResponse {
  success: boolean;
  message: string;
  data: PaymentType;
}

export interface CreatePaymentResponse {
  success: boolean;
  message: string;
  data: PaymentType;
}

export interface DeleteCustomerPaymentResponse {
  success: boolean;
  message: string;
  data: null;
}

export type PaymentFormValues = z.infer<typeof paymentSchema>;

export type PaymentFilterFormValues = z.infer<typeof paymentFilterFormSchema>;
