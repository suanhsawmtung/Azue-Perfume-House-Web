import api from "@/lib/api";
import { useCartStore } from "@/stores/cart.store";
import type { CartItemType } from "@/types/cart.type";

export async function fetchCartItems(): Promise<CartItemType[]> {
    const {
        items,
        itemsVersion: versionAtFetchStart,
    } = useCartStore.getState();

    if (items.length === 0) return [];

    const snapshotItems = items.map((item) => ({ ...item }));

    const response = await api.post("/cart/items", { items: snapshotItems });

    const data = (response.data?.data || []) as CartItemType[];

    const cartItems = data.map((item) => {
        return {
            productVariantId: item.id,
            quantity: item.quantity,
        }
    });

    useCartStore.getState().setFetchedItems(cartItems, versionAtFetchStart);

    return data;
}