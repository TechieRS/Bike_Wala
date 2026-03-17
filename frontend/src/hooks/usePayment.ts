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
  status: "success" | "failed";
  orderId?: string;
  amount?: number; // in paise
}

// BUG FIX #8: Define proper RazorpayOptions type instead of using `as any`
interface RazorpayMethod {
  method: "upi" | "card" | "netbanking" | "wallet";
  flows?: string[];
}

interface RazorpayBlock {
  name: string;
  instruments: RazorpayMethod[];
}

interface RazorpayDisplay {
  blocks: Record<string, RazorpayBlock>;
  sequence: string[];
  preferences?: Record<string, boolean>;
}

interface RazorpayConfig {
  display: RazorpayDisplay;
}

interface RazorpayTheme {
  color: string;
}

interface RazorpayModal {
  ondismiss: () => void;
}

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
    method: string;
  };
  config: RazorpayConfig;
  theme: RazorpayTheme;
  modal: RazorpayModal;
  handler: (response: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }) => void;
}

export const usePayment = () => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [paymentResult, setPaymentResult] = useState<PaymentResult | null>(
    null,
  );
  const { Razorpay } = useRazorpay();
  const { items, clearCart } = useCartStore();
  const { user, token } = useUserStore();

  const clearPaymentResult = useCallback(() => setPaymentResult(null), []);

  const verifyPayment = async (
    razorpay_order_id: string,
    razorpay_payment_id: string,
    razorpay_signature: string,
  ) => {
    const res = await fetch(`${API_BASE_URL}/payments/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature,
      }),
    });
    return res.ok;
  };

  /** Sync local cart items to backend before checkout with AbortController for cleanup */
  const syncCartToServer = async (abortSignal?: AbortSignal) => {
    if (!token || items.length === 0) return;

    setIsSyncing(true);
    try {
      // Clear server cart first, then batch add all local items
      const clearResponse = await fetch(`${API_BASE_URL}/cart`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
        signal: abortSignal,
      });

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
      // BUG FIX #20: Add specific error handling with categorization
      if (error instanceof Error && error.name === "AbortError") {
        console.warn("Cart sync was cancelled");
      } else if (error instanceof Error) {
        // Log specific error types for debugging
        console.warn("Cart sync error:", error.message);
        // Continue with checkout even if sync fails - local cart is source of truth
      } else {
        console.warn("Cart sync failed with unknown error");
      }
    } finally {
      setIsSyncing(false);
    }
  };

  const handlePayment = useCallback(async () => {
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
          shipping_address: user.shipping_address || "",
          pincode: user.pincode || "",
          city: user.city || "",
          state: user.state || "",
        }),
      });

      if (!response.ok) {
        const err = await response.json().catch(() => null);
        throw new Error(err?.detail || "Failed to create payment order");
      }

      const orderData = await response.json();

      // Demo mode: verify on backend and show success
      if (orderData.demo) {
        await verifyPayment(
          orderData.razorpay_order_id,
          `pay_demo_${Date.now()}`,
          "demo_signature",
        );
        clearCart();
        setPaymentResult({
          status: "success",
          orderId: orderData.razorpay_order_id,
          amount: orderData.amount,
        });
        return;
      }

      // 3. Open Razorpay checkout with all payment methods
      const options: RazorpayOptions = {
        key: orderData.key_id,
        amount: orderData.amount,
        currency: orderData.currency,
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

      const razorpayInstance = new Razorpay(options);
      razorpayInstance.on("payment.failed", () => {
        setPaymentResult({ status: "failed" });
      });
      razorpayInstance.open();
    } catch (error) {
      console.error("Payment error:", error);
      setPaymentResult({ status: "failed" });
    } finally {
      setIsProcessing(false);
    }
  }, [Razorpay, items, user, token, clearCart]);

  return { handlePayment, isProcessing, paymentResult, clearPaymentResult };
};
