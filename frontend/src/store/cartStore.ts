/**
 * Cart Store (Zustand)
 * Local-first cart with optional backend sync for logged-in users
 */

import { create } from "zustand";
import { devtools, persist } from "zustand/middleware";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:8000/api";

interface CartItem {
  id: number;
  product_id: string;  // UUID - matches Product.product_id
  name: string;
  price: number;
  image_url: string;
  quantity: number;
}

interface CartStore {
  items: CartItem[];
  totalItems: number;
  totalAmount: number;

  addItem: (product: Omit<CartItem, "quantity">) => void;
  removeItem: (productId: number) => void;
  updateQuantity: (productId: number, quantity: number) => void;
  clearCart: () => void;
  syncFromServer: (token: string) => Promise<void>;
}

const recalcTotals = (items: CartItem[]) => ({
  totalItems: items.reduce((sum, i) => sum + i.quantity, 0),
  totalAmount: items.reduce((sum, i) => sum + i.price * i.quantity, 0),
});

/** Fire-and-forget sync to backend */
// BUG FIX #23: Update comment to reflect actual design
// This function attempts to sync cart to server but silently fails if sync is unsuccessful
// Local cart (localStorage) is the source of truth; sync is for convenience only
const syncToServer = (method: string, path: string, body?: object) => {
  try {
    // BUG FIX #5: Wrap JSON.parse in try-catch for safe localStorage access
    const storedUser = localStorage.getItem("bikewala-user");
    if (!storedUser) return;

    const parsedUser = JSON.parse(storedUser);
    const token = parsedUser?.state?.token;
    if (!token) return;

    fetch(`${API_BASE_URL}/cart${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: body ? JSON.stringify(body) : undefined,
    }).catch(() => {
      // Silently fail — local cart is source of truth
    });
  } catch {
    // Silently handle JSON parsing errors — local cart is source of truth
  }
};

export const useCartStore = create<CartStore>()(
  devtools(
    persist(
      (set, get) => ({
        items: [],
        totalItems: 0,
        totalAmount: 0,

        addItem: (product) => {
          const { items } = get();
          const existingIndex = items.findIndex((i) => i.id === product.id);

          let newItems: CartItem[];
          if (existingIndex >= 0) {
            newItems = items.map((item, idx) =>
              idx === existingIndex
                ? { ...item, quantity: item.quantity + 1 }
                : item,
            );
          } else {
            newItems = [...items, { ...product, quantity: 1 }];
          }

          set(
            { items: newItems, ...recalcTotals(newItems) },
            false,
            "cart/addItem",
          );

          // Sync to server
          syncToServer("POST", "", {
            product_id: product.id,
            quantity: 1,
          });
        },

        removeItem: (productId) => {
          const { items } = get();
          const newItems = items.filter((i) => i.id !== productId);
          set(
            { items: newItems, ...recalcTotals(newItems) },
            false,
            "cart/removeItem",
          );

          syncToServer("DELETE", `/${productId}`);
        },

        updateQuantity: (productId, quantity) => {
          const { items } = get();
          // SECURITY: Enforce quantity limits
          const MAX_QUANTITY = 100;
          if (quantity <= 0) {
            const newItems = items.filter((i) => i.id !== productId);
            set(
              { items: newItems, ...recalcTotals(newItems) },
              false,
              "cart/updateQuantity",
            );
            syncToServer("DELETE", `/${productId}`);
            return;
          }
          // Cap quantity at maximum allowed
          const safeQuantity = Math.min(quantity, MAX_QUANTITY);
          const newItems = items.map((item) =>
            item.id === productId ? { ...item, quantity: safeQuantity } : item,
          );
          set(
            { items: newItems, ...recalcTotals(newItems) },
            false,
            "cart/updateQuantity",
          );

          syncToServer("PUT", `/${productId}`, {
            product_id: productId,
            quantity: safeQuantity,
          });
        },

        clearCart: () => {
          set(
            { items: [], totalItems: 0, totalAmount: 0 },
            false,
            "cart/clearCart",
          );
          syncToServer("DELETE", "");
        },

        syncFromServer: async (token) => {
          try {
            const res = await fetch(`${API_BASE_URL}/cart`, {
              headers: { Authorization: `Bearer ${token}` },
            });
            if (!res.ok) return;
            const data = await res.json();
            if (!data.items || data.items.length === 0) return;

            // BUG FIX #16: Fix id/product_id mapping - use product_id as id for consistency
            const items: CartItem[] = data.items.map(
              (i: {
                id: number;
                product_id: number;
                product_name: string;
                product_price: number;
                product_image: string | null;
                quantity: number;
              }) => ({
                id: i.product_id,  // Use product_id as the CartItem id
                product_id: i.product_id,
                name: i.product_name,
                price: i.product_price,
                image_url: i.product_image || "",
                quantity: i.quantity,
              }),
            );
            set(
              { items, ...recalcTotals(items) },
              false,
              "cart/syncFromServer",
            );
          } catch {
            // Silently fail
          }
        },
      }),
      { name: "bikewala-cart" },
    ),
    // Devtools config (only visible in browser devtools extension when enabled)
    { name: "CartStore", enabled: import.meta.env.DEV },
  ),
);
