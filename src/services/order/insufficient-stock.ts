export interface InsufficientStockItem {
  productVariantId: number;
  requestedQuantity: number;
  availableQuantity: number;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isValidStockItem = (value: unknown): value is InsufficientStockItem => {
  if (!isRecord(value)) return false;
  return (
    typeof value.productVariantId === "number" &&
    Number.isFinite(value.productVariantId) &&
    typeof value.requestedQuantity === "number" &&
    Number.isFinite(value.requestedQuantity) &&
    typeof value.availableQuantity === "number" &&
    Number.isFinite(value.availableQuantity)
  );
};

export function parseInsufficientStockError(
  error: unknown,
): InsufficientStockItem[] | null {
  if (!isRecord(error)) return null;
  const response = error.response;
  if (!isRecord(response) || response.status !== 409) return null;
  const data = response.data;
  if (!isRecord(data)) return null;

  const details = isRecord(data.details) ? data.details : null;
  const code = details?.code ?? data.code;
  if (code !== "INSUFFICIENT_STOCK") return null;

  const items = details?.items ?? data.items;
  if (!Array.isArray(items)) return null;
  const stockItems = items.filter(isValidStockItem);
  return stockItems.length > 0 ? stockItems : null;
}

export function formatInsufficientStockItems(
  items: InsufficientStockItem[],
  resolveLabel: (item: InsufficientStockItem) => string = (item) =>
    `Product variant #${item.productVariantId}`,
): string[] {
  return items.map(
    (item) =>
      `${resolveLabel(item)}: requested ${item.requestedQuantity}, available ${item.availableQuantity}`,
  );
}
