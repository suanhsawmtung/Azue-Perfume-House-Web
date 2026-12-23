import z from "zod";

export const refundSchema = z.object({
  orderCode: z.string().min(1, "Order code is required"),
  amount: z.coerce.number().min(0.01, "Amount must be greater than 0"),
  reason: z
    .string()
    .trim()
    .min(1, "Reason is required")
    .max(500, "Reason must be 500 characters or less"),
  image: z
    .string()
    .trim()
    .max(255, "Image path must be 255 characters or less")
    .optional()
    .nullable(),
  imagePublicId: z
    .string()
    .trim()
    .max(255, "Image public id must be 255 characters or less")
    .optional()
    .nullable(),
});

export const updateRefundSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(1, "Reason is required")
    .max(500, "Reason must be 500 characters or less"),
  image: z
    .string()
    .trim()
    .max(255, "Image path must be 255 characters or less")
    .optional()
    .nullable(),
  imagePublicId: z
    .string()
    .trim()
    .max(255, "Image public id must be 255 characters or less")
    .optional()
    .nullable(),
  voidReason: z
    .string()
    .trim()
    .max(500, "Void reason must be 500 characters or less")
    .optional()
    .nullable(),
});

export const refundFormSchema = z.object({
  orderCode: z.string().min(1, "Order code is required"),
  amount: z.coerce.number().min(0.01, "Amount must be greater than 0"),
  reason: z
    .string()
    .trim()
    .min(1, "Reason is required")
    .max(500, "Reason must be 500 characters or less"),
  image: z.instanceof(File).optional(),
  imagePublicId: z
    .string()
    .trim()
    .max(255, "Image public id must be 255 characters or less")
    .optional()
    .nullable(),
  voidReason: z
    .string()
    .trim()
    .max(500, "Void reason must be 500 characters or less")
    .optional()
    .nullable(),
});

export const RefundFilterFormSchema = z.object({
  search: z.string().optional(),
  status: z.enum(["PENDING", "SUCCESS", "FAILED", "VOIDED"]).optional(),
});
