/**
 * CheckoutDialog Component
 * Collects shipping details before triggering Razorpay payment.
 * Shows AuthModal if not logged in. Shows PaymentResultModal after payment.
 */

import React, { useState } from "react";
import { Box, Text, VStack, HStack, Input, Button } from "@chakra-ui/react";
import { useUserStore } from "../store/userStore";
import { usePayment } from "../hooks/usePayment";
import { useCartStore } from "../store/cartStore";
import AuthModal from "./AuthModal";
import PaymentResultModal from "./PaymentResultModal";
import DemoPaymentModal from "./DemoPaymentModal";

// BUG FIX #15: Extract validation logic to helper functions
const hasCompleteShipping = (shipping: {
  shipping_address?: string;
  pincode?: string;
  city?: string;
  state?: string;
}): boolean => {
  return Boolean(
    shipping?.shipping_address?.trim() &&
    shipping?.pincode?.trim() &&
    shipping?.city?.trim() &&
    shipping?.state?.trim()
  );
};

const isFormValid = (form: {
  address: string;
  pincode: string;
  city: string;
  state: string;
}): boolean => {
  const pincodeRegex = /^\d{6}$/;
  return Boolean(
    form.address.trim() &&
    form.pincode.trim() &&
    pincodeRegex.test(form.pincode.trim()) &&
    form.city.trim() &&
    form.state.trim()
  );
};

const CheckoutDialog: React.FC = () => {
  const { user, token, updateShipping } = useUserStore();
  const { handlePayment, isProcessing, paymentResult, clearPaymentResult,
    demoOrderData, handleDemoSuccess, handleDemoCancel } =
    usePayment();
  const { totalAmount, totalItems } = useCartStore();
  const [showForm, setShowForm] = useState(false);
  const [showAuth, setShowAuth] = useState(false);

  const [form, setForm] = useState({
    address: user?.shipping_address || "",
    pincode: user?.pincode || "",
    city: user?.city || "",
    state: user?.state || "",
  });

  if (totalItems === 0) return null;

  const updateField = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const hasShipping = hasCompleteShipping(user || {});
  const isFormValidated = isFormValid(form);

  const onPayClick = () => {
    if (!user || !token) {
      setShowAuth(true);
      return;
    }
    if (hasShipping) {
      handlePayment({
        shipping_address: user.shipping_address,
        pincode: user.pincode,
        city: user.city,
        state: user.state,
      });
    } else {
      clearPaymentResult();
      setShowForm(true);
    }
  };

  const onSubmit = async () => {
    if (!isFormValidated) return;
    const shippingInfo = {
      shipping_address: form.address,
      pincode: form.pincode,
      city: form.city,
      state: form.state,
    };
    updateShipping(shippingInfo);
    try {
      await handlePayment(shippingInfo);
      setShowForm(false); // Close only after payment flow initiates successfully
    } catch (error) {
      // Only log in development
      if (import.meta.env.DEV) {
        console.error("Payment error:", error);
      }
      // Keep form open so user can see error and retry
    }
  };

  return (
    <>
      {/* Pay Button */}
      {!showForm && (
        <Button
          colorPalette="green"
          size="lg"
          w="full"
          onClick={onPayClick}
          loading={isProcessing}
          loadingText="Processing Payment..."
          fontWeight="600"
          boxShadow="0 2px 8px rgba(0, 0, 0, 0.08)"
          _hover={{
            boxShadow: "0 4px 12px rgba(0, 0, 0, 0.12)",
          }}
        >
          Pay ₹{totalAmount.toLocaleString("en-IN")}
        </Button>
      )}

      {/* Shipping Form Overlay */}
      {showForm && (
        <Box
          position="fixed"
          top={0}
          left={0}
          right={0}
          bottom={0}
          bg="blackAlpha.600"
          zIndex={1500}
          display="flex"
          alignItems="center"
          justifyContent="center"
          onClick={() => setShowForm(false)}
        >
          <Box
            bg="white"
            borderRadius="2xl"
            overflow="hidden"
            w="92%"
            maxW="440px"
            maxH="90vh"
            overflowY="auto"
            onClick={(e) => e.stopPropagation()}
            boxShadow="0 25px 60px rgba(0,0,0,0.3)"
          >
            {/* Gradient header */}
            <Box
              bg="linear-gradient(135deg, #1a1a2e 0%, #0f3460 100%)"
              px={6}
              py={5}
            >
              <Text fontSize="lg" fontWeight="700" color="white">
                Shipping Details
              </Text>
              <Text fontSize="xs" color="whiteAlpha.600" mt={0.5}>
                Where should we deliver your order?
              </Text>
            </Box>

            <VStack gap={4} align="stretch" p={6}>
              <Input
                placeholder="Shipping Address"
                value={form.address}
                onChange={(e) => updateField("address", e.target.value)}
                bg="gray.50"
                _focus={{
                  borderColor: "#f97316",
                  boxShadow: "0 0 0 1px #f97316",
                }}
              />
              <HStack gap={3}>
                <Input
                  placeholder="Pincode"
                  value={form.pincode}
                  onChange={(e) => updateField("pincode", e.target.value)}
                  bg="gray.50"
                  _focus={{
                    borderColor: "#f97316",
                    boxShadow: "0 0 0 1px #f97316",
                  }}
                />
                <Input
                  placeholder="City"
                  value={form.city}
                  onChange={(e) => updateField("city", e.target.value)}
                  bg="gray.50"
                  _focus={{
                    borderColor: "#f97316",
                    boxShadow: "0 0 0 1px #f97316",
                  }}
                />
                <Input
                  placeholder="State"
                  value={form.state}
                  onChange={(e) => updateField("state", e.target.value)}
                  bg="gray.50"
                  _focus={{
                    borderColor: "#f97316",
                    boxShadow: "0 0 0 1px #f97316",
                  }}
                />
              </HStack>

              <HStack gap={3} pt={2}>
                <Button
                  variant="outline"
                  flex={1}
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </Button>
                <Button
                  colorPalette="orange"
                  flex={1}
                  disabled={!isFormValidated}
                  onClick={onSubmit}
                  loading={isProcessing}
                  loadingText="Processing..."
                  fontWeight="700"
                >
                  Pay ₹{totalAmount.toLocaleString("en-IN")}
                </Button>
              </HStack>
            </VStack>
          </Box>
        </Box>
      )}

      {/* Auth Modal (if not logged in) */}
      <AuthModal open={showAuth} onClose={() => setShowAuth(false)} />

      {/* Demo Payment Modal */}
      {demoOrderData && user && (
        <DemoPaymentModal
          open={!!demoOrderData}
          amount={demoOrderData.amountRupees}
          userName={`${user.first_name} ${user.last_name}`}
          userEmail={user.email}
          userPhone={user.phone}
          onSuccess={handleDemoSuccess}
          onCancel={handleDemoCancel}
        />
      )}

      {/* Payment Result Modal */}
      <PaymentResultModal
        open={!!paymentResult}
        onClose={clearPaymentResult}
        status={paymentResult?.status || "failed"}
        orderId={paymentResult?.orderId}
        amount={paymentResult?.amount}
        errorMessage={paymentResult?.errorMessage}
      />
    </>
  );
};

export default CheckoutDialog;
