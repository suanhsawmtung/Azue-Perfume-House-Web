import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api", () => ({
  default: {
    post: vi.fn(),
    get: vi.fn(),
  },
}));

import api from "@/lib/api";
import { fetchOrders, placeOrder } from "./api";

const postMock = vi.mocked(api.post);
const getMock = vi.mocked(api.get);

describe("placeOrder", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    postMock.mockResolvedValue({
      data: { success: true, message: "Order created successfully." },
    } as never);
  });

  it("sends the Idempotency-Key header with the provided UUID", async () => {
    const formData = new FormData();
    formData.append("customerName", "Aung Khant");
    const idempotencyKey = "00000000-0000-4000-8000-000000000001";

    const result = await placeOrder(formData, idempotencyKey);

    expect(postMock).toHaveBeenCalledTimes(1);
    expect(postMock).toHaveBeenCalledWith("/orders", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
        "Idempotency-Key": idempotencyKey,
      },
    });
    expect(result).toEqual({
      success: true,
      message: "Order created successfully.",
    });
  });

  it("passes through a different key for a new checkout attempt", async () => {
    const formData = new FormData();
    const firstKey = "00000000-0000-4000-8000-000000000001";
    const secondKey = "00000000-0000-4000-8000-000000000002";

    await placeOrder(formData, firstKey);
    await placeOrder(formData, secondKey);

    expect(postMock).toHaveBeenCalledTimes(2);
    expect(postMock.mock.calls[0][2]?.headers).toMatchObject({
      "Idempotency-Key": firstKey,
    });
    expect(postMock.mock.calls[1][2]?.headers).toMatchObject({
      "Idempotency-Key": secondKey,
    });
  });
});

describe("fetchOrders", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("preserves the paymentSubmissionDeadline returned by the customer order list", async () => {
    getMock.mockResolvedValue({
      data: {
        success: true,
        message: null,
        data: {
          items: [
            {
              id: 31,
              code: "AZUE31",
              paymentSubmissionDeadline: "2026-12-14T00:00:00.000Z",
            },
          ],
          nextCursor: null,
          totalCount: 1,
        },
      },
    } as never);

    const result = await fetchOrders({});

    expect(getMock).toHaveBeenCalledWith("/orders", {
      params: { cursor: undefined, limit: 5 },
    });
    expect(result.items[0].paymentSubmissionDeadline).toBe(
      "2026-12-14T00:00:00.000Z",
    );
    expect(result.nextCursor).toBeNull();
    expect(result.totalCount).toBe(1);
  });

  it("preserves a null paymentSubmissionDeadline", async () => {
    getMock.mockResolvedValue({
      data: {
        success: true,
        message: null,
        data: {
          items: [{ id: 32, code: "AZUE32", paymentSubmissionDeadline: null }],
          nextCursor: null,
          totalCount: 1,
        },
      },
    } as never);

    const result = await fetchOrders({});

    expect(result.items[0]).toHaveProperty("paymentSubmissionDeadline", null);
  });
});
