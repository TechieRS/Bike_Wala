/**
 * usePayment Hook
 * Handles Razorpay checkout flow:
 * 1. Sync cart to backend (auth required)
 * 2. POST shipping info to create order (backend calculates total from cart)
 * 3. Open Razorpay checkout with UPI/GPay/Cards/Wallets
 * 4. Verify signature on backend
 * 5. Show success/failure via paymentResult state
 */

import { useState, useCallback } from "react";
import { useRazorpay } from "react-razorpay";
import { useCartStore } from "../store/cartStore";
import { useUserStore } from "../store/userStore";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:8000/api";

export interface PaymentResult {
  status: "success" | "failed" | "session_expired";
  orderId?: string;
  amount?: number; // in paise
  errorMessage?: string; // user-facing error description
}

export interface DemoOrderData {
  razorpay_order_id: string;
  amount: number; // in paise
  amountRupees: number;
}

/** Razorpay checkout options — typed instead of using `any` (Bug #8 fix) */
interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill: {
    name: string;
    email: string;
    contact: string;
    method?: string;
  };
  config?: {
    display?: {
      blocks?: Record<string, {
        name: string;
        instruments: Array<{ method: string; flows?: string[] }>;
      }>;
      sequence?: string[];
      preferences?: { show_default_blocks: boolean };
    };
  };
  theme?: { color: string };
  modal?: { ondismiss?: () => void };
  handler: (response: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }) => void;
}

export const usePayment = () => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [_isSyncing, setIsSyncing] = useState(false); // Internal state for cart sync
  const [paymentResult, setPaymentResult] = useState<PaymentResult | null>(
    null,
  );
  const [demoOrderData, setDemoOrderData] = useState<DemoOrderData | null>(null);
  const { Razorpay } = useRazorpay();
  const { items, clearCart } = useCartStore();
  const { user, token, logout } = useUserStore();

  const clearPaymentResult = useCallback(() => setPaymentResult(null), []);

  // SECURITY FIX: Add authentication token to payment verification
  const verifyPayment = useCallback(
    async (
      razorpay_order_id: string,
      razorpay_payment_id: string,
      razorpay_signature: string,
    ) => {
      if (!token) {
        throw new Error("Authentication required for payment verification");
      }
      const res = await fetch(`${API_BASE_URL}/payments/verify`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,  // SECURITY: Include auth token
        },
        body: JSON.stringify({
          razorpay_order_id,
          razorpay_payment_id,
          razorpay_signature,
        }),
      });
      return res.ok;
    },
    [token],
  );

  /** Sync local cart items to backend before checkout with AbortController for cleanup */
  const syncCartToServer = useCallback(
    async (abortSignal?: AbortSignal) => {
      if (!token || items.length === 0) return;

      setIsSyncing(true);
      try {
        // Clear server cart first, then batch add all local items
        const clearResponse = await fetch(`${API_BASE_URL}/cart`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
          signal: abortSignal,
        });

        // If token is expired, throw immediately to prevent cascading failures
        if (clearResponse.status === 401) {
          throw new Error("SESSION_EXPIRED");
        }

        if (!clearResponse.ok) {
          throw new Error(`Failed to clear server cart: ${clearResponse.statusText}`);
        }

        // Batch operations: use Promise.all for parallel requests
        const syncResults = await Promise.all(
          items.map((item) =>
            fetch(`${API_BASE_URL}/cart`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({
                product_id: item.id,
                quantity: item.quantity,
                selected_color: item.selected_color || null,
                selected_size: item.selected_size || null,
              }),
              signal: abortSignal,
            }).then((res) => {
              if (!res.ok) {
                throw new Error(
                  `Failed to sync cart item ${item.id}: ${res.statusText}`
                );
              }
              return res;
            }),
          ),
        );

        // Verify all syncs succeeded
        if (!syncResults.every((res) => res.ok)) {
          throw new Error("Some cart items failed to sync");
        }
      } catch (error) {
        // Re-throw auth errors so the payment handler can detect them
        if (error instanceof Error && error.message === "SESSION_EXPIRED") {
          throw error;
        }
        // Only log in development to avoid leaking info in production
        if (import.meta.env.DEV) {
          if (error instanceof Error && error.name === "AbortError") {
            console.warn("Cart sync was cancelled");
          } else if (error instanceof Error) {
            console.warn("Cart sync error:", error.message);
          } else {
            console.warn("Cart sync failed with unknown error");
          }
        }
        // Continue with checkout even if sync fails - local cart is source of truth
      } finally {
        setIsSyncing(false);
      }
    },
    [token, items],
  );

  const handlePayment = useCallback(async (shippingOverride?: {
    shipping_address: string; pincode: string; city: string; state: string;
  }) => {
    if (!user || !token) {
      return;
    }

    if (items.length === 0) {
      return;
    }

    const fullName = `${user.first_name} ${user.last_name}`.trim();

    setIsProcessing(true);
    try {
      // 1. Sync cart to backend first
      await syncCartToServer();

      // 2. Create order on backend (backend calculates total from cart)
      const response = await fetch(`${API_BASE_URL}/payments/create-order`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          shipping_address: shippingOverride?.shipping_address || user.shipping_address || "",
          pincode: shippingOverride?.pincode || user.pincode || "",
          city: shippingOverride?.city || user.city || "",
          state: shippingOverride?.state || user.state || "",
        }),
      });

      if (!response.ok) {
        // Handle expired/invalid token
        if (response.status === 401) {
          logout();
          throw new Error("SESSION_EXPIRED");
        }
        const err = await response.json().catch(() => null);
        throw new Error(err?.detail || "Failed to create payment order");
      }

      const orderData = await response.json();

      // Demo mode: show the simulated payment modal instead of instantly verifying
      if (orderData.demo) {
        setDemoOrderData({
          razorpay_order_id: orderData.razorpay_order_id,
          amount: orderData.amount,
          amountRupees: Math.round(orderData.amount / 100),
        });
        setIsProcessing(false);
        return;
      }

      // 3. Open Razorpay checkout with all payment methods
      const options: RazorpayOptions = {
        key: orderData.key_id,
        amount: orderData.amount,
        currency: orderData.currency as "INR",
        name: "Bikewala",
        description: "Motorcycle Spare Parts",
        order_id: orderData.razorpay_order_id,
        prefill: {
          name: fullName,
          email: user.email,
          contact: user.phone,
          method: "upi",
        },
        config: {
          display: {
            blocks: {
              utib: {
                name: "Pay using UPI",
                instruments: [
                  { method: "upi", flows: ["qr", "collect", "intent"] },
                ],
              },
              other: {
                name: "Other Payment Methods",
                instruments: [
                  { method: "card" },
                  { method: "netbanking" },
                  { method: "wallet" },
                ],
              },
            },
            sequence: ["block.utib", "block.other"],
            preferences: { show_default_blocks: true },
          },
        },
        theme: {
          color: "#f97316",
        },
        modal: {
          ondismiss: () => {
            setIsProcessing(false);
          },
        },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          // 4. Verify signature on backend
          const verified = await verifyPayment(
            response.razorpay_order_id,
            response.razorpay_payment_id,
            response.razorpay_signature,
          );
          if (verified) {
            clearCart();
            setPaymentResult({
              status: "success",
              orderId: orderData.razorpay_order_id,
              amount: orderData.amount,
            });
          } else {
            setPaymentResult({ status: "failed" });
          }
        },
      };

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const razorpayInstance = new Razorpay(options as any);
      razorpayInstance.on("payment.failed", () => {
        setPaymentResult({ status: "failed" });
      });
      razorpayInstance.open();
    } catch (error) {
      // Only log errors in development mode
      if (import.meta.env.DEV) {
        console.error("Payment error:", error);
      }
      setPaymentResult({
        status: error instanceof Error && error.message === "SESSION_EXPIRED"
          ? "session_expired"
          : "failed",
        errorMessage:
          error instanceof Error && error.message === "SESSION_EXPIRED"
            ? "Your login session has expired. Please log in again to continue."
            : error instanceof Error
              ? error.message
              : "Something went wrong. Please try again.",
      });
    } finally {
      setIsProcessing(false);
    }
  }, [Razorpay, items, user, token, clearCart, syncCartToServer, verifyPayment, logout]);

  /** Called when the DemoPaymentModal's animation completes */
  const handleDemoSuccess = useCallback(async () => {
    if (!demoOrderData) return;
    try {
      await verifyPayment(
        demoOrderData.razorpay_order_id,
        `pay_demo_${Date.now()}`,
        "demo_signature",
      );
      clearCart();
      setPaymentResult({
        status: "success",
        orderId: demoOrderData.razorpay_order_id,
        amount: demoOrderData.amount,
      });
    } catch (error) {
      if (import.meta.env.DEV) console.warn("Demo payment verification failed:", error);
      setPaymentResult({ status: "failed" });
    } finally {
      setDemoOrderData(null);
    }
  }, [demoOrderData, verifyPayment, clearCart]);

  const handleDemoCancel = useCallback(() => {
    setDemoOrderData(null);
  }, []);

  return {
    handlePayment, isProcessing, paymentResult, clearPaymentResult,
    demoOrderData, handleDemoSuccess, handleDemoCancel,
  };
};
