// @vitest-environment jsdom
import { queryClient as singletonQueryClient } from "@/lib/query-client";
import { dashboardKeys } from "@/services/dashboard/key";
import { orderQueryKeys } from "@/services/order/key";
import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const navigateMock = vi.fn();

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("@/services/refund/api", () => ({
  voidRefund: vi.fn(),
}));

vi.mock("react-router", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-router")>();
  return { ...actual, useNavigate: () => navigateMock };
});

import { voidRefund } from "@/services/refund/api";
import { useVoidRefundMutation } from "./useVoidRefund";

const voidRefundMock = vi.mocked(voidRefund);
const toastSuccessMock = vi.mocked(toast.success);
const toastErrorMock = vi.mocked(toast.error);

const createWrapper = () => {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={singletonQueryClient}>
        {children}
      </QueryClientProvider>
    );
  };
};

const makeHttpError = (message: string) =>
  Object.assign(new Error(message), {
    response: { data: { message } },
  });

beforeEach(() => {
  vi.clearAllMocks();
  singletonQueryClient.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useVoidRefundMutation", () => {
  it("sends voidReason, invalidates queries, and redirects to the refund list on success", async () => {
    voidRefundMock.mockResolvedValue({ success: true, message: "Refund voided" });
    const invalidateSpy = vi.spyOn(singletonQueryClient, "invalidateQueries");

    const { result } = renderHook(() => useVoidRefundMutation(), {
      wrapper: createWrapper(),
    });

    act(() => {
      result.current.mutate({ id: 22, voidReason: "duplicate refund" });
    });

    await waitFor(() =>
      expect(navigateMock).toHaveBeenCalledWith("/admin/refunds"),
    );
    expect(voidRefundMock).toHaveBeenCalledWith(22, { voidReason: "duplicate refund" });
    expect(toastSuccessMock).toHaveBeenCalledWith("Refund voided");
    expect(invalidateSpy).toHaveBeenCalledTimes(3);
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ["refunds"],
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: orderQueryKeys.all,
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: dashboardKeys.all,
    });
  });

  it("shows the backend error message and does not redirect on failure", async () => {
    voidRefundMock.mockRejectedValue(makeHttpError("Only SUCCESS refunds can be voided"));
    const invalidateSpy = vi.spyOn(singletonQueryClient, "invalidateQueries");

    const { result } = renderHook(() => useVoidRefundMutation(), {
      wrapper: createWrapper(),
    });

    act(() => {
      result.current.mutate({ id: 22, voidReason: "x" });
    });

    await waitFor(() =>
      expect(toastErrorMock).toHaveBeenCalledWith("Only SUCCESS refunds can be voided"),
    );
    expect(navigateMock).not.toHaveBeenCalled();
    expect(invalidateSpy).not.toHaveBeenCalled();
  });
});
