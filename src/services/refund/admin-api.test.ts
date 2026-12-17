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
  createRefund,
  updateRefund,
  voidRefund,
} from "./api";

const postMock = vi.mocked(api.post);
const patchMock = vi.mocked(api.patch);

const makeResponse = (data: unknown) => ({ data });

beforeEach(() => {
  vi.clearAllMocks();
  postMock.mockResolvedValue(makeResponse({ success: true }));
  patchMock.mockResolvedValue(makeResponse({ success: true }));
});

describe("admin refund API", () => {
  describe("createRefund", () => {
    it("posts orderCode, numeric amount, and reason", async () => {
      await createRefund({
        orderCode: "AZUE-31",
        amount: 150,
        reason: "damaged item",
      });

      expect(postMock).toHaveBeenCalledWith("/admin/refunds", {
        orderCode: "AZUE-31",
        amount: 150,
        reason: "damaged item",
      });
    });
  });

  describe("updateRefund", () => {
    it("sends only the reason (amount/orderCode not editable)", async () => {
      await updateRefund(22, { reason: "updated reason" });

      expect(patchMock).toHaveBeenCalledWith("/admin/refunds/22", {
        reason: "updated reason",
      });
      const payload = patchMock.mock.calls[0][1] as Record<string, unknown>;
      expect("amount" in payload).toBe(false);
      expect("orderCode" in payload).toBe(false);
    });
  });

  describe("voidRefund", () => {
    it("sends the required voidReason", async () => {
      await voidRefund(22, { voidReason: "duplicate refund" });

      expect(patchMock).toHaveBeenCalledWith("/admin/refunds/22/void", {
        voidReason: "duplicate refund",
      });
    });
  });
});
