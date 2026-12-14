import { describe, expect, it } from "vitest";
import {
  canManageCustomerPayment,
  isPaymentDeadlineActive,
  isPaymentDeadlineExpired,
  parsePaymentDeadline,
  type CustomerPaymentOrderFields,
} from "./payment-eligibility";

const now = new Date("2026-12-13T12:00:00.000Z");
const futureDeadline = "2026-12-14T12:00:00.000Z";
const pastDeadline = "2026-12-12T12:00:00.000Z";

const makeOrder = (
  overrides: Partial<CustomerPaymentOrderFields> = {},
): CustomerPaymentOrderFields => ({
  status: "PENDING",
  paymentStatus: "UNPAID",
  paymentSubmissionDeadline: futureDeadline,
  ...overrides,
});

describe("parsePaymentDeadline", () => {
  it("parses a valid ISO deadline", () => {
    expect(parsePaymentDeadline(futureDeadline)).toEqual(
      new Date(futureDeadline),
    );
  });

  it("returns null for null, undefined, and invalid values", () => {
    expect(parsePaymentDeadline(null)).toBeNull();
    expect(parsePaymentDeadline(undefined)).toBeNull();
    expect(parsePaymentDeadline("")).toBeNull();
    expect(parsePaymentDeadline("not-a-date")).toBeNull();
  });
});

describe("isPaymentDeadlineActive / isPaymentDeadlineExpired", () => {
  it("treats a future persisted deadline as active, not expired", () => {
    expect(isPaymentDeadlineActive(futureDeadline, now)).toBe(true);
    expect(isPaymentDeadlineExpired(futureDeadline, now)).toBe(false);
  });

  it("treats a past persisted deadline as expired, not active", () => {
    expect(isPaymentDeadlineActive(pastDeadline, now)).toBe(false);
    expect(isPaymentDeadlineExpired(pastDeadline, now)).toBe(true);
  });

  it("treats the exact deadline instant as expired", () => {
    expect(
      isPaymentDeadlineActive(futureDeadline, new Date(futureDeadline)),
    ).toBe(false);
    expect(
      isPaymentDeadlineExpired(futureDeadline, new Date(futureDeadline)),
    ).toBe(true);
  });

  it("treats missing or invalid deadlines as neither active nor expired", () => {
    expect(isPaymentDeadlineActive(null, now)).toBe(false);
    expect(isPaymentDeadlineExpired(null, now)).toBe(false);
    expect(isPaymentDeadlineActive("invalid", now)).toBe(false);
    expect(isPaymentDeadlineExpired("invalid", now)).toBe(false);
  });
});

describe("canManageCustomerPayment", () => {
  it("allows management for pending unpaid orders before the deadline", () => {
    expect(canManageCustomerPayment(makeOrder(), now)).toBe(true);
  });

  it("allows management for accepted partially-paid and failed-payment orders", () => {
    expect(
      canManageCustomerPayment(
        makeOrder({ status: "ACCEPTED", paymentStatus: "PARTIALLY_PAID" }),
        now,
      ),
    ).toBe(true);
    expect(
      canManageCustomerPayment(makeOrder({ paymentStatus: "FAILED" }), now),
    ).toBe(true);
  });

  it("disallows management after the deadline expires", () => {
    expect(
      canManageCustomerPayment(
        makeOrder({ paymentSubmissionDeadline: pastDeadline }),
        now,
      ),
    ).toBe(false);
  });

  it("disallows management when the deadline is null", () => {
    expect(
      canManageCustomerPayment(
        makeOrder({ paymentSubmissionDeadline: null }),
        now,
      ),
    ).toBe(false);
  });

  it("disallows management for non-actionable order statuses", () => {
    for (const status of [
      "SHIPPED",
      "DELIVERED",
      "DONE",
      "REJECTED",
      "CANCELLED",
    ] as const) {
      expect(canManageCustomerPayment(makeOrder({ status }), now)).toBe(false);
    }
  });

  it("disallows management when the order is already paid or refunded", () => {
    for (const paymentStatus of [
      "PAID",
      "REFUNDED",
      "PARTIALLY_REFUNDED",
    ] as const) {
      expect(canManageCustomerPayment(makeOrder({ paymentStatus }), now)).toBe(
        false,
      );
    }
  });
});
