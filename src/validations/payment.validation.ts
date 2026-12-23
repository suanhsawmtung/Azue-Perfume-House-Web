import z from "zod";

export const paymentSchema = z.object({
  orderCode: z.string().min(1, "Order code is required"),
  method: z.enum(["BANK_TRANSFER", "CASH", "CARD", "E_WALLET"]),
  amount: z.preprocess(
    (val) => Number(val),
    z.number().min(0.01, "Amount must be at least 0.01"),
  ),
  reference: z
    .string()
    .trim()
    .max(255, "Reference must be 255 characters or less")
    .optional()
    .nullable(),
  note: z
    .string()
    .trim()
    .max(500, "Note must be 500 characters or less")
    .optional()
    .nullable(),
  paidAt: z.string().optional().nullable(),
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

export const updatePaymentSchema = z.object({
  method: z.enum(["BANK_TRANSFER", "CASH", "CARD", "E_WALLET"]).optional(),
  reference: z
    .string()
    .trim()
    .max(255, "Reference must be 255 characters or less")
    .optional()
    .nullable(),
  note: z
    .string()
    .trim()
    .max(500, "Note must be 500 characters or less")
    .optional()
    .nullable(),
  paidAt: z.string().optional().nullable(),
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

export const paymentFormSchema = z.object({
  orderCode: z.string().min(1, "Order code is required"),
  method: z.enum(["BANK_TRANSFER", "CASH", "CARD", "E_WALLET"]),
  amount: z.coerce.number().min(0.01, "Amount must be at least 0.01"),
  reference: z
    .string()
    .trim()
    .max(255, "Reference must be 255 characters or less")
    .optional()
    .nullable(),
  note: z
    .string()
    .trim()
    .max(500, "Note must be 500 characters or less")
    .optional()
    .nullable(),
  paidAt: z.string().optional().nullable(),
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

export const paymentFilterFormSchema = z.object({
  search: z.string().optional(),
  status: z.enum(["PENDING", "SUCCESS", "FAILED", "VOIDED"]).optional(),
  method: z.enum(["BANK_TRANSFER", "CASH", "CARD", "E_WALLET"]).optional(),
});
