import { refundSchema } from "@/validations/refund.validation";
import { describe, expect, it } from "vitest";

const validBase = {
  orderCode: "AZUE-31",
  amount: 100,
  reason: "damaged item",
};

describe("refundSchema", () => {
  it("accepts a valid positive refund", () => {
    const result = refundSchema.safeParse(validBase);
    expect(result.success).toBe(true);
  });

  it("rejects a zero amount", () => {
    const result = refundSchema.safeParse({ ...validBase, amount: 0 });
    expect(result.success).toBe(false);
  });

  it("rejects a negative amount", () => {
    const result = refundSchema.safeParse({ ...validBase, amount: -50 });
    expect(result.success).toBe(false);
  });

  it("rejects a string that coerces to zero", () => {
    const result = refundSchema.safeParse({ ...validBase, amount: "0" });
    expect(result.success).toBe(false);
  });

  it("accepts a positive numeric string", () => {
    const result = refundSchema.safeParse({ ...validBase, amount: "250.50" });
    expect(result.success).toBe(true);
  });
});
