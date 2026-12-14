import { describe, expect, it } from "vitest";
import {
  getApiErrorMessage,
  getApiErrorResponse,
  getApiErrorStatus,
} from "./payment-error";

describe("payment error helpers", () => {
  it("extracts status and message from an axios-like error", () => {
    const error = {
      response: { status: 409, data: { message: "Conflict happened." } },
    };

    expect(getApiErrorResponse(error)).toEqual({
      status: 409,
      data: { message: "Conflict happened." },
    });
    expect(getApiErrorStatus(error)).toBe(409);
    expect(getApiErrorMessage(error, "Fallback")).toBe("Conflict happened.");
  });

  it("falls back to Error message and then the fallback text", () => {
    expect(getApiErrorMessage(new Error("Boom"), "Fallback")).toBe("Boom");
    expect(getApiErrorMessage(null, "Fallback")).toBe("Fallback");
    expect(getApiErrorMessage("string error", "Fallback")).toBe("Fallback");
  });

  it("returns null response for non-axios errors", () => {
    expect(getApiErrorResponse(new Error("Boom"))).toBeNull();
    expect(getApiErrorResponse(undefined)).toBeNull();
    expect(getApiErrorStatus(undefined)).toBeUndefined();
  });
});
