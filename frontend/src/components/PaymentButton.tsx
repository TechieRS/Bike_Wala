/**
 * PaymentButton Component
 * Checkout CTA that triggers Razorpay payment flow
 * Chakra UI v3
 */

import React from "react";
import { Button } from "@chakra-ui/react";
import { usePayment } from "../hooks/usePayment";
import { useCartStore } from "../store/cartStore";

const PaymentButton: React.FC = () => {
  const { handlePayment, isProcessing } = usePayment();
  const { totalAmount, totalItems } = useCartStore();

  if (totalItems === 0) return null;

  return (
    <Button
      colorPalette="green"
      size="lg"
      w="full"
      onClick={handlePayment}
      loading={isProcessing}
      loadingText="Processing Payment..."
      fontWeight="600"
      boxShadow="0 2px 8px rgba(0, 0, 0, 0.08)"
      _hover={{
        boxShadow: "0 4px 12px rgba(0, 0, 0, 0.12)",
      }}
    >
      Pay &#8377;{totalAmount.toLocaleString("en-IN")}
    </Button>
  );
};

export default PaymentButton;
