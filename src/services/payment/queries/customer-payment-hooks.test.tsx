// @vitest-environment jsdom
import { orderQueryKeys } from "@/services/order/key";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock("@/services/payment/api", () => ({
  submitOrderPayment: vi.fn(),
  editOrderPayment: vi.fn(),
  deleteOrderPayment: vi.fn(),
}));

vi.mock("@/services/payment/customer-payment", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/services/payment/customer-payment")>();
  return {
    ...actual,
    submitCustomerPayment: vi.fn(),
  };
});

import { submitCustomerPayment } from "@/services/payment/customer-payment";
import { deleteOrderPayment, editOrderPayment } from "@/services/payment/api";
import { paymentQueryKeys } from "@/services/payment/key";
import { useDeleteOrderPayment } from "./useDeleteOrderPayment";
import { useEditOrderPayment } from "./useEditOrderPayment";
import { useSubmitOrderPayment } from "./useSubmitOrderPayment";

const submitMock = vi.mocked(submitCustomerPayment);
const editMock = vi.mocked(editOrderPayment);
const deleteMock = vi.mocked(deleteOrderPayment);
const toastSuccessMock = vi.mocked(toast.success);
const toastErrorMock = vi.mocked(toast.error);

const makeImage = (type = "image/png") =>
  new File(["1234"], "screenshot.png", { type });

const createWrapper = (queryClient: QueryClient) => {
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  };
};

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

const spyOnInvalidateQueries = (queryClient: QueryClient) =>
  vi.spyOn(queryClient, "invalidateQueries");

describe("customer payment hooks", () => {
  let queryClient: QueryClient;
  let invalidateSpy: ReturnType<typeof spyOnInvalidateQueries>;

  beforeEach(() => {
    vi.clearAllMocks();
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });
    invalidateSpy = spyOnInvalidateQueries(queryClient);
  });

  it("submit success invalidates order and payment queries and reports pending verification", async () => {
    submitMock.mockResolvedValue({
      success: true,
      message: "Payment submitted successfully.",
      data: { id: 7, status: "PENDING" },
    } as never);
    const { result } = renderHook(() => useSubmitOrderPayment(), {
      wrapper: createWrapper(queryClient),
    });

    await act(async () => {
      await result.current.mutateAsync({
        orderCode: "AZ-2026-001",
        image: makeImage(),
      });
    });

    expect(submitMock).toHaveBeenCalledTimes(1);
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: paymentQueryKeys.all,
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: orderQueryKeys.all,
    });
    expect(toastSuccessMock).toHaveBeenCalledWith(
      "Payment submitted successfully",
      { description: "Your payment is pending verification." },
    );
  });

  it("submit conflict (409) explains a payment is already awaiting verification and refreshes orders", async () => {
    submitMock.mockRejectedValue({
      response: {
        status: 409,
        data: { message: "A pending payment already exists for this order." },
      },
    } as never);
    const { result } = renderHook(() => useSubmitOrderPayment(), {
      wrapper: createWrapper(queryClient),
    });

    await act(async () => {
      await expect(
        result.current.mutateAsync({
          orderCode: "AZ-2026-001",
          image: makeImage(),
        }),
      ).rejects.toBeTruthy();
    });

    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: orderQueryKeys.all,
    });
    expect(toastErrorMock).toHaveBeenCalledWith(
      "A payment is already awaiting verification for this order.",
      { description: "A pending payment already exists for this order." },
    );
  });

  it("edit validates the image before calling the API", async () => {
    const { result } = renderHook(() => useEditOrderPayment(), {
      wrapper: createWrapper(queryClient),
    });

    await act(async () => {
      await expect(
        result.current.mutateAsync({
          orderCode: "AZ-2026-001",
          image: makeImage("image/gif"),
        }),
      ).rejects.toThrow("Only .jpg, .jpeg and .png files are allowed.");
    });

    expect(editMock).not.toHaveBeenCalled();
    expect(toastErrorMock).toHaveBeenCalledWith(
      "Only .jpg, .jpeg and .png files are allowed.",
    );
  });

  it("edit success invalidates queries and reports pending verification", async () => {
    editMock.mockResolvedValue({
      success: true,
      message: "Payment updated successfully.",
      data: { id: 7, status: "PENDING" },
    } as never);
    const { result } = renderHook(() => useEditOrderPayment(), {
      wrapper: createWrapper(queryClient),
    });

    await act(async () => {
      await result.current.mutateAsync({
        orderCode: "AZ-2026-001",
        image: makeImage(),
      });
    });

    expect(editMock).toHaveBeenCalledTimes(1);
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: paymentQueryKeys.all,
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: orderQueryKeys.all,
    });
    expect(toastSuccessMock).toHaveBeenCalledWith(
      "Payment proof updated successfully",
      { description: "Your payment is pending verification." },
    );
  });

  it("edit not-found (404) guides the customer to submit a screenshot first", async () => {
    editMock.mockRejectedValue({
      response: {
        status: 404,
        data: { message: "Payment not found." },
      },
    } as never);
    const { result } = renderHook(() => useEditOrderPayment(), {
      wrapper: createWrapper(queryClient),
    });

    await act(async () => {
      await expect(
        result.current.mutateAsync({
          orderCode: "AZ-2026-001",
          image: makeImage(),
        }),
      ).rejects.toBeTruthy();
    });

    expect(toastErrorMock).toHaveBeenCalledWith(
      "No payment proof found for this order.",
      { description: "Payment not found." },
    );
  });

  it("delete success invalidates queries and confirms deletion", async () => {
    deleteMock.mockResolvedValue({
      success: true,
      message: "Payment deleted successfully.",
      data: null,
    } as never);
    const { result } = renderHook(() => useDeleteOrderPayment(), {
      wrapper: createWrapper(queryClient),
    });

    await act(async () => {
      await result.current.mutateAsync("AZ-2026-001");
    });

    expect(deleteMock).toHaveBeenCalledWith("AZ-2026-001");
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: paymentQueryKeys.all,
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: orderQueryKeys.all,
    });
    expect(toastSuccessMock).toHaveBeenCalledWith("Payment proof deleted", {
      description:
        "You can submit a new payment screenshot before the payment deadline.",
    });
  });

  it("delete exposes a pending state while the request is in flight", async () => {
    const deferred = createDeferred<never>();
    deleteMock.mockReturnValue(deferred.promise);
    const { result } = renderHook(() => useDeleteOrderPayment(), {
      wrapper: createWrapper(queryClient),
    });

    const promise = result.current.mutateAsync("AZ-2026-001");
    await waitFor(() => expect(result.current.isPending).toBe(true));

    deferred.resolve({
      success: true,
      message: "Payment deleted successfully.",
      data: null,
    } as never);
    await act(async () => {
      await promise;
    });
    await waitFor(() => expect(result.current.isPending).toBe(false));
  });
});
