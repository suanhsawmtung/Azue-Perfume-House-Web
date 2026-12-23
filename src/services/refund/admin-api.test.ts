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
import { createRefund, updateRefund, voidRefund } from "./api";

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
    it("posts form data with orderCode, amount, reason, and image", async () => {
      const fd = new FormData();
      fd.append("orderCode", "AZUE-31");
      fd.append("amount", "150");
      fd.append("reason", "damaged item");
      fd.append("image", "refund-evidence.jpg");

      await createRefund(fd);

      expect(postMock).toHaveBeenCalledTimes(1);
      const [url, payload] = postMock.mock.calls[0] as [string, FormData];
      expect(url).toBe("/admin/refunds");
      expect(payload).toBeInstanceOf(FormData);
      expect(payload.get("orderCode")).toBe("AZUE-31");
      expect(payload.get("amount")).toBe("150");
      expect(payload.get("reason")).toBe("damaged item");
      expect(payload.get("image")).toBe("refund-evidence.jpg");
    });
  });

  describe("updateRefund", () => {
    it("sends form data without amount/orderCode (immutable) and with image", async () => {
      const fd = new FormData();
      fd.append("reason", "updated reason");
      fd.append("image", "refund-evidence.jpg");

      await updateRefund(22, fd);

      expect(patchMock).toHaveBeenCalledWith(
        "/admin/refunds/22",
        fd,
        expect.objectContaining({
          headers: expect.objectContaining({
            "Content-Type": "multipart/form-data",
          }),
        }),
      );
      expect(patchMock.mock.calls[0][1]).toBeInstanceOf(FormData);
      expect((patchMock.mock.calls[0][1] as FormData).has("amount")).toBe(
        false,
      );
      expect((patchMock.mock.calls[0][1] as FormData).has("orderCode")).toBe(
        false,
      );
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
