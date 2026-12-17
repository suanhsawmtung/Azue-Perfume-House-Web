import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

import api from "@/lib/api";
import {
  updatePayment,
  verifyPayment,
  voidPayment,
} from "./api";

const patchMock = vi.mocked(api.patch);

const makeResponse = (data: unknown) => ({ data });

beforeEach(() => {
  vi.clearAllMocks();
  patchMock.mockResolvedValue(makeResponse({ success: true, message: "ok" }));
});

describe("admin payment API", () => {
  describe("verifyPayment", () => {
    it("sends status and verified amount on approval", async () => {
      patchMock.mockResolvedValue(
        makeResponse({ success: true, data: { id: 7, status: "SUCCESS" } }),
      );

      await verifyPayment(7, { status: "SUCCESS", amount: 1250.5 });

      expect(patchMock).toHaveBeenCalledWith("/admin/payments/7/verify", {
        status: "SUCCESS",
        amount: 1250.5,
      });
    });

    it("sends only status when rejecting (no amount)", async () => {
      patchMock.mockResolvedValue(
        makeResponse({ success: true, data: { id: 7, status: "FAILED" } }),
      );

      await verifyPayment(7, { status: "FAILED" });

      expect(patchMock).toHaveBeenCalledWith("/admin/payments/7/verify", {
        status: "FAILED",
      });
      const payload = patchMock.mock.calls[0][1] as Record<string, unknown>;
      expect("amount" in payload).toBe(false);
    });
  });

  describe("voidPayment", () => {
    it("sends the required voidReason", async () => {
      patchMock.mockResolvedValue(makeResponse({ success: true }));

      await voidPayment(7, { voidReason: "duplicate charge" });

      expect(patchMock).toHaveBeenCalledWith("/admin/payments/7/void", {
        voidReason: "duplicate charge",
      });
    });
  });

  describe("updatePayment", () => {
    it("does not send amount (immutable after creation)", async () => {
      patchMock.mockResolvedValue(makeResponse({ success: true }));

      await updatePayment(7, {
        method: "CASH",
        reference: null,
        note: null,
        paidAt: null,
      });

      const payload = patchMock.mock.calls[0][1] as Record<string, unknown>;
      expect("amount" in payload).toBe(false);
      expect(payload.method).toBe("CASH");
    });
  });
});
