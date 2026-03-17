/**
 * usePayment Hook
 * Handles Razorpay checkout flow:
 * 1. POST to backend to create Razorpay order
 * 2. Open Razorpay checkout (or demo mode)
 * 3. Verify signature on backend
 * 4. Show success/failure via paymentResult state
 */

import { useState, useCallback } from "react";
import { useRazorpay, type RazorpayOrderOptions } from "react-razorpay";
import { useCartStore } from "../store/cartStore";
import { useUserStore } from "../store/userStore";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:8000/api";

export interface PaymentResult {
  status: "success" | "failed";
  orderId?: string;
  amount?: number;
}

export const usePayment = () => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentResult, setPaymentResult] = useState<PaymentResult | null>(
    null,
  );
  const { Razorpay } = useRazorpay();
  const { items, totalAmount, clearCart } = useCartStore();
  const { user } = useUserStore();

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

  const handlePayment = useCallback(async () => {
    if (!user) {
      return;
    }

    if (items.length === 0) {
      return;
    }

    const fullName = `${user.first_name} ${user.last_name}`.trim();

    setIsProcessing(true);
    try {
      // 1. Create order on backend
      const response = await fetch(`${API_BASE_URL}/payments/create-order`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: user.email,
          phone: user.phone,
          name: fullName,
          shipping_address: user.address,
          pincode: user.pincode,
          city: user.city,
          state: user.state,
          amount: totalAmount * 100,
          currency: "INR",
          notes: {
            items_count: items.length,
            source: "bikewala-web",
          },
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to create payment order");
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

      // 2. Open Razorpay checkout
      const options: RazorpayOrderOptions = {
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
        },
        theme: {
          color: "#f97316",
        },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          // 3. Verify signature on backend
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
  }, [Razorpay, items, totalAmount, user, clearCart]);

  return { handlePayment, isProcessing, paymentResult, clearPaymentResult };
};
