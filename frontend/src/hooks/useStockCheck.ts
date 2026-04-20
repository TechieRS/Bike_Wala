/**
 * useStockCheck Hook
 * Validates cart items against current stock levels.
 * Fetches product details for each cart item and reports warnings.
 */

import { useState, useEffect, useCallback } from "react";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000/api";

interface CartItem {
  id: number;
  quantity: number;
}

export interface StockStatus {
  available: number;
  warning: string | null;
  isOutOfStock: boolean;
  exceeds: boolean;
}

export function useStockCheck(cartItems: CartItem[]) {
  const [stockMap, setStockMap] = useState<Record<number, StockStatus>>({});
  const [checking, setChecking] = useState(false);

  const checkStock = useCallback(async () => {
    if (cartItems.length === 0) {
      setStockMap({});
      return;
    }

    setChecking(true);
    const newMap: Record<number, StockStatus> = {};

    // Fetch stock for each product in parallel
    await Promise.all(
      cartItems.map(async (item) => {
        try {
          const res = await fetch(`${API_BASE_URL}/products/${item.id}`);
          if (!res.ok) {
            newMap[item.id] = {
              available: 0,
              warning: "Product not found",
              isOutOfStock: true,
              exceeds: false,
            };
            return;
          }
          const product = await res.json();
          const available = product.quantity_in_stock ?? 0;
          const isOutOfStock = available <= 0;
          const exceeds = item.quantity > available && !isOutOfStock;

          let warning: string | null = null;
          if (isOutOfStock) {
            warning = "Out of stock";
          } else if (exceeds) {
            warning = `Only ${available} available`;
          } else if (available <= 5) {
            warning = `Only ${available} left`;
          }

          newMap[item.id] = { available, warning, isOutOfStock, exceeds };
        } catch (error) {
          // Log network errors in dev for debugging
          if (import.meta.env.DEV) console.warn(`Stock check failed for product ${item.id}:`, error);
        }
      }),
    );

    setStockMap(newMap);
    setChecking(false);
  }, [cartItems]);

  useEffect(() => {
    checkStock();
  }, [checkStock]);

  const hasStockIssues = Object.values(stockMap).some(
    (s) => s.isOutOfStock || s.exceeds,
  );

  return { stockMap, checking, hasStockIssues, recheckStock: checkStock };
}
