// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api", () => ({
  default: {
    post: vi.fn(),
  },
}));

import api from "@/lib/api";
import { useCartStore } from "@/stores/cart.store";
import { fetchCartItems } from "./api";

const postMock = vi.mocked(api.post);

const createDeferred = <T>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
};

const seedCart = () => {
  localStorage.clear();
  useCartStore.setState({
    items: [
      { productVariantId: 1, quantity: 5 },
      { productVariantId: 2, quantity: 3 },
    ],
    itemsVersion: 0,
  });
};

beforeEach(() => {
  vi.clearAllMocks();
  seedCart();
});

describe("fetchCartItems race with local cart corrections", () => {
  it("does not overwrite a quantity correction made while the fetch was in flight", async () => {
    const deferred = createDeferred<never>();
    postMock.mockImplementation(() => deferred.promise);

    const fetchPromise = fetchCartItems();
    useCartStore.getState().updateQuantity({ id: 1, quantity: 2 });

    deferred.resolve({
      data: {
        data: [
          { id: 1, quantity: 5 },
          { id: 2, quantity: 3 },
        ],
      },
    } as never);
    await fetchPromise;

    expect(useCartStore.getState().items).toEqual([
      { productVariantId: 1, quantity: 2 },
      { productVariantId: 2, quantity: 3 },
    ]);
  });

  it("does not resurrect an item removed for zero stock while the fetch was in flight", async () => {
    const deferred = createDeferred<never>();
    postMock.mockImplementation(() => deferred.promise);

    const fetchPromise = fetchCartItems();
    useCartStore.getState().removeItem(2);

    deferred.resolve({
      data: {
        data: [
          { id: 1, quantity: 5 },
          { id: 2, quantity: 3 },
        ],
      },
    } as never);
    await fetchPromise;

    expect(useCartStore.getState().items).toEqual([
      { productVariantId: 1, quantity: 5 },
    ]);
  });

  it("applies the response normally when no local correction intervenes", async () => {
    postMock.mockResolvedValue({
      data: {
        data: [
          { id: 1, quantity: 4 },
          { id: 2, quantity: 3 },
        ],
      },
    } as never);

    await fetchCartItems();

    expect(useCartStore.getState().items).toEqual([
      { productVariantId: 1, quantity: 4 },
      { productVariantId: 2, quantity: 3 },
    ]);
  });

  it("still applies a legitimate later fetch after a correction", async () => {
    const deferred = createDeferred<never>();
    postMock.mockImplementationOnce(() => deferred.promise);

    const staleFetch = fetchCartItems();
    useCartStore.getState().updateQuantity({ id: 1, quantity: 2 });

    deferred.resolve({
      data: {
        data: [
          { id: 1, quantity: 5 },
          { id: 2, quantity: 3 },
        ],
      },
    } as never);
    await staleFetch;
    expect(useCartStore.getState().items[0].quantity).toBe(2);

    postMock.mockResolvedValue({
      data: {
        data: [
          { id: 1, quantity: 9 },
          { id: 2, quantity: 3 },
        ],
      },
    } as never);
    await fetchCartItems();

    expect(useCartStore.getState().items).toEqual([
      { productVariantId: 1, quantity: 9 },
      { productVariantId: 2, quantity: 3 },
    ]);
  });

  it("sends the cart snapshot at execution time, not one captured before a mutation", async () => {
    const deferred = createDeferred<never>();
    postMock.mockImplementation(() => deferred.promise);

    // Snapshot A: the cart as captured when the query (function) is created,
    // mirroring the previous render-time closure in useGetCartItems.
    const snapshotA = useCartStore.getState().items;
    const queryFn = () => fetchCartItems();

    // Mutate to snapshot B before the query function executes.
    useCartStore.getState().updateQuantity({ id: 1, quantity: 2 });
    const snapshotB = useCartStore.getState().items;
    expect(snapshotB).not.toEqual(snapshotA);

    const fetchPromise = queryFn();

    // The request must use snapshot B (with B's version), never stale A.
    expect(postMock).toHaveBeenCalledTimes(1);
    expect(postMock).toHaveBeenCalledWith("/cart/items", {
      items: [
        { productVariantId: 1, quantity: 2 },
        { productVariantId: 2, quantity: 3 },
      ],
    });

    // A subsequent local correction/removal after execution must not be
    // overwritten or resurrected by this response.
    useCartStore.getState().updateQuantity({ id: 1, quantity: 9 });
    useCartStore.getState().removeItem(2);

    deferred.resolve({
      data: {
        data: [
          { id: 1, quantity: 2 },
          { id: 2, quantity: 3 },
        ],
      },
    } as never);
    await fetchPromise;

    expect(useCartStore.getState().items).toEqual([
      { productVariantId: 1, quantity: 9 },
    ]);
  });

  it("applies the response using snapshot B's version after a pre-execution mutation", async () => {
    const deferred = createDeferred<never>();
    postMock.mockImplementation(() => deferred.promise);

    // Query created while the cart is snapshot A, executed after moving to B.
    const queryFn = () => fetchCartItems();
    useCartStore.getState().updateQuantity({ id: 1, quantity: 2 });

    const fetchPromise = queryFn();
    expect(postMock).toHaveBeenCalledWith("/cart/items", {
      items: [
        { productVariantId: 1, quantity: 2 },
        { productVariantId: 2, quantity: 3 },
      ],
    });

    // Server caps quantity at 1. This only applies if the version checked
    // against the response is B's version, not snapshot A's.
    deferred.resolve({
      data: {
        data: [
          { id: 1, quantity: 1 },
          { id: 2, quantity: 3 },
        ],
      },
    } as never);
    await fetchPromise;

    expect(useCartStore.getState().items).toEqual([
      { productVariantId: 1, quantity: 1 },
      { productVariantId: 2, quantity: 3 },
    ]);
  });

  it("does not call the API when the cart is emptied before execution", async () => {
    const queryFn = () => fetchCartItems();

    useCartStore.getState().clearCart();

    await expect(queryFn()).resolves.toEqual([]);
    expect(postMock).not.toHaveBeenCalled();
  });
});
