import { queryClient } from "@/lib/query-client";
import { cartQueryKeys } from "@/services/cart/key";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";

export interface CartStorageItem {
  productVariantId: number;
  quantity: number;
}

export type CheckoutStep = "cart" | "info" | "checkout" | "success";

export interface CartState {
  items: CartStorageItem[];
  itemsVersion: number;
  isOpen: boolean;
  step: CheckoutStep;
  addItem: ({ id, quantity }: { id: number; quantity?: number }) => void;
  removeItem: (id: number) => void;
  updateQuantity: ({ id, quantity }: { id: number; quantity: number }) => void;
  clearCart: () => void;
  setFetchedItems: (
    items: CartStorageItem[],
    versionAtFetchStart: number,
  ) => boolean;
  setIsOpen: (isOpen: boolean) => void;
  setStep: (step: CheckoutStep) => void;
  // setItems: (items: CartStorageItem[]) => void
  getItemCount: () => number;
}

export const useCartStore = create<CartState>()(
  persist(
    immer((set, get) => ({
      items: [],
      itemsVersion: 0,
      isOpen: false,
      step: "success",
      // setItems: (items: CartStorageItem[]) => {
      //     set((state) => {
      //         state.items = items
      //     });
      // },
      addItem: (item) => {
        set((state) => {
          state.itemsVersion += 1;
          const { id, quantity = 1 } = item;
          const existingItem = state.items.find(
            (i) => i.productVariantId === id,
          );

          if (state.step === "success") state.step = "cart";

          if (existingItem) {
            existingItem.quantity += quantity;
          } else {
            queryClient.removeQueries({ queryKey: cartQueryKeys.lists });
            state.items.push({ productVariantId: id, quantity });
          }
        });
      },
      removeItem: (id) => {
        set((state) => {
          state.itemsVersion += 1;
          state.items = state.items.filter((i) => i.productVariantId !== id);
        });
      },
      updateQuantity: (item) => {
        set((state) => {
          state.itemsVersion += 1;
          const { id, quantity } = item;
          if (quantity <= 0) {
            state.items = state.items.filter((i) => i.productVariantId !== id);
          } else {
            const item = state.items.find((i) => i.productVariantId === id);
            if (item) {
              item.quantity = quantity;
            }
          }
        });
      },
      clearCart: () =>
        set((state) => {
          state.itemsVersion += 1;
          state.items = [];
          state.step = "cart";
        }),
      setFetchedItems: (items, versionAtFetchStart) => {
        if (get().itemsVersion !== versionAtFetchStart) return false;
        set((state) => {
          state.items = items;
        });
        return true;
      },
      setIsOpen: (isOpen) =>
        set((state) => {
          if (state.step === "success") state.step = "cart";
          state.isOpen = isOpen;
        }),
      setStep: (step) =>
        set((state) => {
          state.step = step;
        }),
      getItemCount: () => {
        const state = get();
        return state.items.reduce((sum, item) => sum + item.quantity, 0);
      },
    })),
    {
      name: "cart-storage",
      partialize: (state) => ({ items: state.items }),
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
