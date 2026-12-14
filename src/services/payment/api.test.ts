import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api", () => ({
  default: {
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

import api from "@/lib/api";
import {
  deleteOrderPayment,
  editOrderPayment,
  submitOrderPayment,
} from "./api";

const postMock = vi.mocked(api.post);
const patchMock = vi.mocked(api.patch);
const deleteMock = vi.mocked(api.delete);

describe("submitOrderPayment", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    postMock.mockResolvedValue({
      data: {
        success: true,
        message: "Payment submitted successfully.",
        data: { id: 7, status: "PENDING" },
      },
    } as never);
  });

  it("posts multipart form data to the customer payment endpoint with the Idempotency-Key header", async () => {
    const formData = new FormData();
    formData.append(
      "image",
      new File(["proof"], "screenshot.png", { type: "image/png" }),
    );
    const idempotencyKey = "00000000-0000-4000-8000-000000000001";

    const result = await submitOrderPayment(
      "AZ-2026-001",
      formData,
      idempotencyKey,
    );

    expect(postMock).toHaveBeenCalledTimes(1);
    expect(postMock).toHaveBeenCalledWith(
      "/orders/AZ-2026-001/payments",
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
          "Idempotency-Key": idempotencyKey,
        },
      },
    );
    expect(result).toEqual({
      success: true,
      message: "Payment submitted successfully.",
      data: { id: 7, status: "PENDING" },
    });
  });

  it("does not send amount or method fields, which the backend sets itself", async () => {
    const formData = new FormData();
    formData.append(
      "image",
      new File(["proof"], "screenshot.png", { type: "image/png" }),
    );

    await submitOrderPayment(
      "AZ-2026-001",
      formData,
      "00000000-0000-4000-8000-000000000002",
    );

    const sentFormData = postMock.mock.calls[0][1] as FormData;
    expect(sentFormData.get("amount")).toBeNull();
    expect(sentFormData.get("method")).toBeNull();
    expect(sentFormData.get("status")).toBeNull();
  });
});

describe("editOrderPayment", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    patchMock.mockResolvedValue({
      data: {
        success: true,
        message: "Payment updated successfully.",
        data: { id: 7, status: "PENDING" },
      },
    } as never);
  });

  it("patches multipart form data to the customer payment endpoint without an idempotency key", async () => {
    const formData = new FormData();
    formData.append(
      "image",
      new File(["proof"], "screenshot.png", { type: "image/png" }),
    );

    const result = await editOrderPayment("AZ-2026-001", formData);

    expect(patchMock).toHaveBeenCalledTimes(1);
    expect(patchMock).toHaveBeenCalledWith(
      "/orders/AZ-2026-001/payments",
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      },
    );
    expect(result).toEqual({
      success: true,
      message: "Payment updated successfully.",
      data: { id: 7, status: "PENDING" },
    });
  });
});

describe("deleteOrderPayment", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    deleteMock.mockResolvedValue({
      data: {
        success: true,
        message: "Payment deleted successfully.",
        data: null,
      },
    } as never);
  });

  it("deletes the customer payment for the order", async () => {
    const result = await deleteOrderPayment("AZ-2026-001");

    expect(deleteMock).toHaveBeenCalledTimes(1);
    expect(deleteMock).toHaveBeenCalledWith("/orders/AZ-2026-001/payments");
    expect(result).toEqual({
      success: true,
      message: "Payment deleted successfully.",
      data: null,
    });
  });
});
