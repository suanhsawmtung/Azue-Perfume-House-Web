import { describe, expect, it } from "vitest";
import {
  formatInsufficientStockItems,
  parseInsufficientStockError,
} from "./insufficient-stock";

const backendStockError = {
  response: {
    status: 409,
    data: {
      message: "Some items no longer have enough available stock.",
      error: "Error_Invalid",
      details: {
        code: "INSUFFICIENT_STOCK",
        items: [
          {
            productVariantId: 12,
            requestedQuantity: 4,
            availableQuantity: 2,
          },
          {
            productVariantId: 18,
            requestedQuantity: 1,
            availableQuantity: 0,
          },
        ],
      },
    },
  },
};

describe("parseInsufficientStockError", () => {
  it("parses the backend 409 INSUFFICIENT_STOCK response", () => {
    expect(parseInsufficientStockError(backendStockError)).toEqual([
      { productVariantId: 12, requestedQuantity: 4, availableQuantity: 2 },
      { productVariantId: 18, requestedQuantity: 1, availableQuantity: 0 },
    ]);
  });

  it("returns null for non-409 responses", () => {
    const error = {
      response: { status: 400, data: backendStockError.response.data },
    };
    expect(parseInsufficientStockError(error)).toBeNull();
  });

  it("returns null for 409 responses with a different details code", () => {
    const error = {
      response: {
        status: 409,
        data: {
          message: "Idempotency-Key was already used with a different request.",
          error: "Error_Invalid",
        },
      },
    };
    expect(parseInsufficientStockError(error)).toBeNull();
  });

  it("returns null when the stock items are malformed", () => {
    const error = {
      response: {
        status: 409,
        data: {
          message: "Some items no longer have enough available stock.",
          error: "Error_Invalid",
          details: { code: "INSUFFICIENT_STOCK", items: [{ id: 12 }] },
        },
      },
    };
    expect(parseInsufficientStockError(error)).toBeNull();
  });

  it("returns null for generic errors without a response", () => {
    expect(parseInsufficientStockError(new Error("Network error"))).toBeNull();
    expect(parseInsufficientStockError(null)).toBeNull();
    expect(parseInsufficientStockError(undefined)).toBeNull();
  });
});

describe("formatInsufficientStockItems", () => {
  const items = [
    { productVariantId: 12, requestedQuantity: 4, availableQuantity: 2 },
  ];

  it("formats items with the variant id by default", () => {
    expect(formatInsufficientStockItems(items)).toEqual([
      "Product variant #12: requested 4, available 2",
    ]);
  });

  it("formats items with a custom label resolver", () => {
    expect(
      formatInsufficientStockItems(items, () => "AZUE No. 9 - Citrus (50 ml)"),
    ).toEqual(["AZUE No. 9 - Citrus (50 ml): requested 4, available 2"]);
  });
});
