// @vitest-environment jsdom
import { dashboardKeys } from "@/services/dashboard/key";
import { orderQueryKeys } from "@/services/order/key";
import { paymentQueryKeys } from "@/services/payment/key";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("@/services/payment/api", () => ({
  verifyPayment: vi.fn(),
  voidPayment: vi.fn(),
}));

import { verifyPayment, voidPayment } from "@/services/payment/api";
import { useVerifyPayment } from "./useVerifyPayment";
import { useVoidPayment } from "./useVoidPayment";

const verifyMock = vi.mocked(verifyPayment);
const voidMock = vi.mocked(voidPayment);
const toastSuccessMock = vi.mocked(toast.success);
const toastErrorMock = vi.mocked(toast.error);

const createWrapper = (queryClient: QueryClient) => {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  };
};

const makeResponse = (message: string) =>
  ({
    success: true,
    message,
    data: { id: 7, status: "SUCCESS" },
  }) as unknown as Awaited<ReturnType<typeof verifyPayment>>;

const makeHttpError = (message: string) =>
  Object.assign(new Error(message), {
    response: { data: { message } },
  });

beforeEach(() => {
  vi.clearAllMocks();
});

describe("useVerifyPayment", () => {
  it("invalidates payment/order/dashboard queries and toasts on approval with amount", async () => {
    verifyMock.mockResolvedValue(makeResponse("Payment verified"));
    const queryClient = new QueryClient();
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    const { result } = renderHook(() => useVerifyPayment(), {
      wrapper: createWrapper(queryClient),
    });

    await act(async () => {
      await result.current.mutateAsync({
        id: 7,
        data: { status: "SUCCESS", amount: 1000 },
      });
    });

    expect(verifyMock).toHaveBeenCalledWith(7, {
      status: "SUCCESS",
      amount: 1000,
    });
    expect(toastSuccessMock).toHaveBeenCalledWith("Payment status updated successfully");
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: paymentQueryKeys.all,
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: orderQueryKeys.all,
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: dashboardKeys.all,
    });
  });

  it("sends only status when rejecting", async () => {
    verifyMock.mockResolvedValue(makeResponse("Payment failed"));
    const queryClient = new QueryClient();

    const { result } = renderHook(() => useVerifyPayment(), {
      wrapper: createWrapper(queryClient),
    });

    await act(async () => {
      await result.current.mutateAsync({ id: 7, data: { status: "FAILED" } });
    });

    expect(verifyMock).toHaveBeenCalledWith(7, { status: "FAILED" });
  });

  it("shows the backend error message on failure", async () => {
    verifyMock.mockRejectedValue(makeHttpError("Amount exceeds remaining balance"));
    const queryClient = new QueryClient();

    const { result } = renderHook(() => useVerifyPayment(), {
      wrapper: createWrapper(queryClient),
    });

    act(() => {
      result.current.mutate({ id: 7, data: { status: "SUCCESS", amount: 999999 } });
    });

    await waitFor(() =>
      expect(toastErrorMock).toHaveBeenCalledWith("Amount exceeds remaining balance"),
    );
  });
});

describe("useVoidPayment", () => {
  it("sends voidReason and invalidates queries on success", async () => {
    voidMock.mockResolvedValue({ success: true, message: "Payment voided" });
    const queryClient = new QueryClient();
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    const { result } = renderHook(() => useVoidPayment(), {
      wrapper: createWrapper(queryClient),
    });

    await act(async () => {
      await result.current.mutateAsync({ id: 7, voidReason: "duplicate charge" });
    });

    expect(voidMock).toHaveBeenCalledWith(7, { voidReason: "duplicate charge" });
    expect(toastSuccessMock).toHaveBeenCalledWith("Payment voided");
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: paymentQueryKeys.all,
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: orderQueryKeys.all,
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: dashboardKeys.all,
    });
  });

  it("shows the backend error message on failure", async () => {
    voidMock.mockRejectedValue(makeHttpError("Only SUCCESS payments can be voided"));
    const queryClient = new QueryClient();

    const { result } = renderHook(() => useVoidPayment(), {
      wrapper: createWrapper(queryClient),
    });

    act(() => {
      result.current.mutate({ id: 7, voidReason: "x" });
    });

    await waitFor(() =>
      expect(toastErrorMock).toHaveBeenCalledWith("Only SUCCESS payments can be voided"),
    );
  });
});
