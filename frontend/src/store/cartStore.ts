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
  product_id: string;
  name: string;
  price: number;
  image_url: string;
  quantity: number;
  selected_color?: string | null;
  selected_size?: string | null;
}

/** Generate a composite key for cart uniqueness (product + color + size) */
const cartItemKey = (id: number, color?: string | null, size?: string | null) =>
  `${id}__${color || ""}__${size || ""}`;

const variantQuery = (color?: string | null, size?: string | null) => {
  const params = new URLSearchParams();
  if (color) params.set("selected_color", color);
  if (size) params.set("selected_size", size);
  const query = params.toString();
  return query ? `?${query}` : "";
};

interface CartStore {
  items: CartItem[];
  totalItems: number;
  totalAmount: number;

  addItem: (product: Omit<CartItem, "quantity">) => void;
  removeItem: (productId: number, color?: string | null, size?: string | null) => void;
  updateQuantity: (productId: number, quantity: number, color?: string | null, size?: string | null) => void;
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
          const key = cartItemKey(product.id, product.selected_color, product.selected_size);
          const existingIndex = items.findIndex(
            (i) => cartItemKey(i.id, i.selected_color, i.selected_size) === key,
          );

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
            selected_color: product.selected_color || null,
            selected_size: product.selected_size || null,
          });
        },

        removeItem: (productId, color, size) => {
          const { items } = get();
          const key = cartItemKey(productId, color, size);
          const newItems = items.filter(
            (i) => cartItemKey(i.id, i.selected_color, i.selected_size) !== key,
          );
          set(
            { items: newItems, ...recalcTotals(newItems) },
            false,
            "cart/removeItem",
          );

          syncToServer("DELETE", `/${productId}${variantQuery(color, size)}`);
        },

        updateQuantity: (productId, quantity, color, size) => {
          const { items } = get();
          const key = cartItemKey(productId, color, size);
          // SECURITY: Enforce quantity limits
          const MAX_QUANTITY = 100;
          if (quantity <= 0) {
            const newItems = items.filter(
              (i) => cartItemKey(i.id, i.selected_color, i.selected_size) !== key,
            );
            set(
              { items: newItems, ...recalcTotals(newItems) },
              false,
              "cart/updateQuantity",
            );
            syncToServer("DELETE", `/${productId}${variantQuery(color, size)}`);
            return;
          }
          // Cap quantity at maximum allowed
          const safeQuantity = Math.min(quantity, MAX_QUANTITY);
          const newItems = items.map((item) =>
            cartItemKey(item.id, item.selected_color, item.selected_size) === key
              ? { ...item, quantity: safeQuantity }
              : item,
          );
          set(
            { items: newItems, ...recalcTotals(newItems) },
            false,
            "cart/updateQuantity",
          );

          syncToServer("PUT", `/${productId}`, {
            product_id: productId,
            quantity: safeQuantity,
            selected_color: color || null,
            selected_size: size || null,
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
                selected_color?: string | null;
                selected_size?: string | null;
              }) => ({
                id: i.product_id,  // Use product_id as the CartItem id
                product_id: String(i.product_id),
                name: i.product_name,
                price: i.product_price,
                image_url: i.product_image || "",
                quantity: i.quantity,
                selected_color: i.selected_color || null,
                selected_size: i.selected_size || null,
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
