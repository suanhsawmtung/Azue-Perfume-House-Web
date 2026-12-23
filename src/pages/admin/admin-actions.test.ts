// @vitest-environment jsdom
import { queryClient as singletonQueryClient } from "@/lib/query-client";
import { dashboardKeys } from "@/services/dashboard/key";
import { orderQueryKeys } from "@/services/order/key";
import { paymentQueryKeys } from "@/services/payment/key";
import { refundQueryKeys } from "@/services/refund/key";
import { AxiosError } from "axios";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const createPaymentMock = vi.fn();
const updatePaymentMock = vi.fn();
const getPaymentMock = vi.fn();
const createRefundMock = vi.fn();
const updateRefundMock = vi.fn();
const getRefundMock = vi.fn();
const redirectMock = vi.fn();

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("react-router", () => ({
  redirect: (...args: unknown[]) => redirectMock(...args),
}));

vi.mock("@/services/payment/api", () => ({
  createPayment: (...args: unknown[]) => createPaymentMock(...args),
  updatePayment: (...args: unknown[]) => updatePaymentMock(...args),
  getPayment: (...args: unknown[]) => getPaymentMock(...args),
}));

vi.mock("@/services/refund/api", () => ({
  createRefund: (...args: unknown[]) => createRefundMock(...args),
  updateRefund: (...args: unknown[]) => updateRefundMock(...args),
  getRefund: (...args: unknown[]) => getRefundMock(...args),
}));

import { action as paymentCreateAction } from "@/pages/admin/payments/create/action";
import { action as paymentUpdateAction } from "@/pages/admin/payments/update/action";
import { action as refundCreateAction } from "@/pages/admin/refunds/create/action";
import { action as refundUpdateAction } from "@/pages/admin/refunds/update/action";

const toastSuccessMock = vi.mocked(toast.success);
const toastErrorMock = vi.mocked(toast.error);

afterEach(() => {
  vi.restoreAllMocks();
});

const makeFormData = (entries: Record<string, string>) => {
  const fd = new FormData();
  for (const [key, value] of Object.entries(entries)) fd.append(key, value);
  return fd;
};

const makeRequest = (formData: FormData) =>
  ({ formData: async () => formData }) as never;

const formDataEntry = (fd: FormData, key: string) => fd.get(key);

const makeAxiosError = (message: string) =>
  new AxiosError(message, "ERR_BAD_REQUEST", undefined, {}, {
    data: { message },
  } as never);

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(singletonQueryClient, "invalidateQueries");
  toastSuccessMock.mockImplementation(() => undefined as never);
  toastErrorMock.mockImplementation(() => undefined as never);
  redirectMock.mockImplementation((url: string) => ({ redirected: url }));
  createPaymentMock.mockResolvedValue({ success: true, message: "created" });
  updatePaymentMock.mockResolvedValue({ success: true, message: "updated" });
  createRefundMock.mockResolvedValue({ success: true, message: "created" });
  updateRefundMock.mockResolvedValue({ success: true, message: "updated" });
});

describe("admin payment create action", () => {
  it("builds the create payload with image and omits voidReason, redirecting on success", async () => {
    const request = makeRequest(
      makeFormData({
        orderCode: "AZUE-31",
        method: "CASH",
        amount: "250",
        reference: "REF1",
        note: "note",
        paidAt: "2026-12-13",
        image: "payment-proof.jpg",
        imagePublicId: "payment-pid",
      }),
    );

    const result = await paymentCreateAction({
      request,
      params: {},
      context: {},
    } as never);

    expect(createPaymentMock).toHaveBeenCalledTimes(1);
    const fd = createPaymentMock.mock.calls[0][0] as FormData;
    expect(fd).toBeInstanceOf(FormData);
    expect(formDataEntry(fd, "orderCode")).toBe("AZUE-31");
    expect(formDataEntry(fd, "method")).toBe("CASH");
    expect(formDataEntry(fd, "amount")).toBe("250");
    expect(formDataEntry(fd, "image")).toBe("payment-proof.jpg");
    expect(formDataEntry(fd, "imagePublicId")).toBe("payment-pid");
    expect(fd.has("voidReason")).toBe(false);
    expect(toastSuccessMock).toHaveBeenCalledWith("created");
    expect(redirectMock).toHaveBeenCalledWith("/admin/payments");
    expect(result).toEqual({ redirected: "/admin/payments" });
    expect(singletonQueryClient.invalidateQueries).toHaveBeenCalledWith({
      queryKey: paymentQueryKeys.all,
    });
    expect(singletonQueryClient.invalidateQueries).toHaveBeenCalledWith({
      queryKey: orderQueryKeys.all,
    });
    expect(singletonQueryClient.invalidateQueries).toHaveBeenCalledWith({
      queryKey: dashboardKeys.all,
    });
    expect(singletonQueryClient.invalidateQueries).toHaveBeenCalledTimes(3);
  });

  it("returns an error and does not redirect when amount is missing/invalid", async () => {
    const request = makeRequest(
      makeFormData({ orderCode: "AZUE-31", method: "CASH" }),
    );

    const result = await paymentCreateAction({
      request,
      params: {},
      context: {},
    } as never);

    expect(createPaymentMock).not.toHaveBeenCalled();
    expect(toastErrorMock).toHaveBeenCalledWith("Valid amount is required");
    expect(redirectMock).not.toHaveBeenCalled();
    expect(result).toEqual({ error: "Valid amount is required" });
  });
});

describe("admin payment update action", () => {
  it("excludes amount, sends image, and redirects on success", async () => {
    getPaymentMock.mockResolvedValue({ id: 7, status: "SUCCESS" });
    updatePaymentMock.mockResolvedValue({ success: true, message: "updated" });

    const request = makeRequest(
      makeFormData({
        method: "CARD",
        reference: "",
        note: "",
        paidAt: "",
        image: "payment-proof.jpg",
        imagePublicId: "payment-pid",
      }),
    );

    const result = await paymentUpdateAction({
      request,
      params: { id: "7" },
      context: {},
    } as never);

    const fd = updatePaymentMock.mock.calls[0][1] as FormData;
    expect(fd).toBeInstanceOf(FormData);
    expect(formDataEntry(fd, "method")).toBe("CARD");
    expect(formDataEntry(fd, "image")).toBe("payment-proof.jpg");
    expect(fd.has("voidReason")).toBe(false);
    expect(toastSuccessMock).toHaveBeenCalledWith("updated");
    expect(redirectMock).toHaveBeenCalledWith("/admin/payments/7");
    expect(result).toEqual({ redirected: "/admin/payments/7" });
    expect(singletonQueryClient.invalidateQueries).toHaveBeenCalledWith({
      queryKey: paymentQueryKeys.detail(7),
    });
    expect(singletonQueryClient.invalidateQueries).toHaveBeenCalledWith({
      queryKey: paymentQueryKeys.lists(),
    });
    expect(singletonQueryClient.invalidateQueries).toHaveBeenCalledWith({
      queryKey: orderQueryKeys.all,
    });
    expect(singletonQueryClient.invalidateQueries).toHaveBeenCalledWith({
      queryKey: dashboardKeys.all,
    });
    expect(singletonQueryClient.invalidateQueries).toHaveBeenCalledTimes(4);
  });

  it("sends voidReason when the payment is VOIDED", async () => {
    getPaymentMock.mockResolvedValue({ id: 7, status: "VOIDED" });
    updatePaymentMock.mockResolvedValue({ success: true, message: "updated" });

    const request = makeRequest(
      makeFormData({
        method: "CARD",
        reference: "",
        note: "",
        paidAt: "",
        voidReason: "wrong amount",
      }),
    );

    await paymentUpdateAction({
      request,
      params: { id: "7" },
      context: {},
    } as never);

    expect(updatePaymentMock).toHaveBeenCalledWith(7, expect.any(FormData));
    const fd = updatePaymentMock.mock.calls[0][1] as FormData;
    expect(formDataEntry(fd, "voidReason")).toBe("wrong amount");
  });

  it("shows the backend error and does not redirect on failure", async () => {
    updatePaymentMock.mockRejectedValue(
      makeAxiosError("Cannot edit a voided payment"),
    );
    const request = makeRequest(makeFormData({ method: "CARD" }));

    const result = await paymentUpdateAction({
      request,
      params: { id: "7" },
      context: {},
    } as never);

    expect(toastErrorMock).toHaveBeenCalledWith("Cannot edit a voided payment");
    expect(redirectMock).not.toHaveBeenCalled();
    expect(result).toEqual({ error: "Cannot edit a voided payment" });
  });
});

describe("admin refund create action", () => {
  it("builds the create payload with image and omits voidReason, redirecting on success", async () => {
    const request = makeRequest(
      makeFormData({
        orderCode: "AZUE-31",
        amount: "150",
        reason: "damaged item",
        image: "refund-evidence.jpg",
        imagePublicId: "refund-pid",
      }),
    );

    const result = await refundCreateAction({
      request,
      params: {},
      context: {},
    } as never);

    expect(createRefundMock).toHaveBeenCalledTimes(1);
    const fd = createRefundMock.mock.calls[0][0] as FormData;
    expect(fd).toBeInstanceOf(FormData);
    expect(formDataEntry(fd, "orderCode")).toBe("AZUE-31");
    expect(formDataEntry(fd, "amount")).toBe("150");
    expect(formDataEntry(fd, "reason")).toBe("damaged item");
    expect(formDataEntry(fd, "image")).toBe("refund-evidence.jpg");
    expect(formDataEntry(fd, "imagePublicId")).toBe("refund-pid");
    expect(fd.has("voidReason")).toBe(false);
    expect(toastSuccessMock).toHaveBeenCalledWith("created");
    expect(redirectMock).toHaveBeenCalledWith("/admin/refunds");
    expect(result).toEqual({ redirected: "/admin/refunds" });
    expect(singletonQueryClient.invalidateQueries).toHaveBeenCalledWith({
      queryKey: refundQueryKeys.all,
    });
    expect(singletonQueryClient.invalidateQueries).toHaveBeenCalledWith({
      queryKey: orderQueryKeys.all,
    });
    expect(singletonQueryClient.invalidateQueries).toHaveBeenCalledWith({
      queryKey: dashboardKeys.all,
    });
    expect(singletonQueryClient.invalidateQueries).toHaveBeenCalledTimes(3);
  });

  it("returns an error and does not call the API when reason is empty", async () => {
    const request = makeRequest(
      makeFormData({ orderCode: "AZUE-31", amount: "150", reason: "   " }),
    );

    const result = await refundCreateAction({
      request,
      params: {},
      context: {},
    } as never);

    expect(createRefundMock).not.toHaveBeenCalled();
    expect(toastErrorMock).toHaveBeenCalledWith("Reason is required");
    expect(redirectMock).not.toHaveBeenCalled();
    expect(result).toEqual({ error: "Reason is required" });
  });
});

describe("admin refund update action", () => {
  it("sends reason and image, omits voidReason for non-voided, and redirects", async () => {
    getRefundMock.mockResolvedValue({ id: 22, status: "SUCCESS" });
    updateRefundMock.mockResolvedValue({ success: true, message: "updated" });

    const request = makeRequest(
      makeFormData({
        reason: "updated reason",
        image: "refund-evidence.jpg",
        imagePublicId: "refund-pid",
      }),
    );

    const result = await refundUpdateAction({
      request,
      params: { id: "22" },
      context: {},
    } as never);

    const fd = updateRefundMock.mock.calls[0][1] as FormData;
    expect(fd).toBeInstanceOf(FormData);
    expect(formDataEntry(fd, "reason")).toBe("updated reason");
    expect(formDataEntry(fd, "image")).toBe("refund-evidence.jpg");
    expect(fd.has("voidReason")).toBe(false);
    expect(toastSuccessMock).toHaveBeenCalledWith("updated");
    expect(redirectMock).toHaveBeenCalledWith("/admin/refunds/22");
    expect(result).toEqual({ redirected: "/admin/refunds/22" });
    expect(singletonQueryClient.invalidateQueries).toHaveBeenCalledWith({
      queryKey: refundQueryKeys.all,
    });
    expect(singletonQueryClient.invalidateQueries).toHaveBeenCalledWith({
      queryKey: orderQueryKeys.all,
    });
    expect(singletonQueryClient.invalidateQueries).toHaveBeenCalledWith({
      queryKey: dashboardKeys.all,
    });
    expect(singletonQueryClient.invalidateQueries).toHaveBeenCalledTimes(3);
  });

  it("sends voidReason when the refund is VOIDED", async () => {
    getRefundMock.mockResolvedValue({ id: 22, status: "VOIDED" });
    updateRefundMock.mockResolvedValue({ success: true, message: "updated" });

    const request = makeRequest(
      makeFormData({
        reason: "updated reason",
        voidReason: "duplicate refund",
      }),
    );

    await refundUpdateAction({
      request,
      params: { id: "22" },
      context: {},
    } as never);

    expect(updateRefundMock).toHaveBeenCalledWith(22, expect.any(FormData));
    const fd = updateRefundMock.mock.calls[0][1] as FormData;
    expect(formDataEntry(fd, "voidReason")).toBe("duplicate refund");
  });

  it("returns an error when reason is blank", async () => {
    const request = makeRequest(makeFormData({ reason: "" }));

    const result = await refundUpdateAction({
      request,
      params: { id: "22" },
      context: {},
    } as never);

    expect(updateRefundMock).not.toHaveBeenCalled();
    expect(toastErrorMock).toHaveBeenCalledWith("Reason is required");
    expect(redirectMock).not.toHaveBeenCalled();
    expect(result).toEqual({ error: "Reason is required" });
  });
});
