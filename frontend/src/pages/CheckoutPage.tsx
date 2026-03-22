/**
 * CheckoutPage
 * Multi-step checkout: shipping address → review → payment.
 */

import React, { useState } from "react";
import {
  Box, Container, Text, VStack, HStack, Button,
  Input, Separator, SimpleGrid, Badge,
} from "@chakra-ui/react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useUserStore } from "../store/userStore";
import { useCartStore } from "../store/cartStore";
import { usePayment } from "../hooks/usePayment";
import SEOHead from "../components/SEOHead";
import AuthModal from "../components/AuthModal";
import ProductImage from "../components/ProductImage";
import DemoPaymentModal from "../components/DemoPaymentModal";
import { LinkButton } from "../components/LinkButton";

const MotionBox = motion.create(Box);

const STEPS = ["Shipping", "Review", "Payment"];

const CheckoutPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, token, updateShipping } = useUserStore();
  const { items, totalItems, totalAmount } = useCartStore();
  const { handlePayment, isProcessing, paymentResult, clearPaymentResult, demoOrderData, handleDemoSuccess, handleDemoCancel } = usePayment();
  const [step, setStep] = useState(0);
  const [showAuth, setShowAuth] = useState(false);

  const [form, setForm] = useState({
    address: user?.shipping_address || "",
    pincode: user?.pincode || "",
    city: user?.city || "",
    state: user?.state || "",
  });

  const updateField = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const isFormValid =
    form.address.trim() &&
    /^\d{6}$/.test(form.pincode.trim()) &&
    form.city.trim() &&
    form.state.trim();

  const SHIPPING_THRESHOLD = 999;
  const shippingFree = totalAmount >= SHIPPING_THRESHOLD;
  const shipping = shippingFree ? 0 : 79;
  const grandTotal = totalAmount + shipping;

  // Redirect if cart is empty
  if (items.length === 0 && !paymentResult) {
    return (
      <>
        <SEOHead title="Checkout" description="Complete your order" canonical="/checkout" />
        <Container maxW="container.md" py={16} textAlign="center">
          <Text fontSize="5xl" mb={4}>🛒</Text>
          <Text fontSize="xl" fontWeight="700" color="gray.700">Your cart is empty</Text>
          <LinkButton to="/category" colorPalette="orange" mt={6}>Browse Products</LinkButton>
        </Container>
      </>
    );
  }

  // Auth gate
  if (!user || !token) {
    return (
      <>
        <SEOHead title="Checkout" description="Login to checkout" canonical="/checkout" />
        <Container maxW="container.md" py={16} textAlign="center">
          <Text fontSize="5xl" mb={4}>🔐</Text>
          <Text fontSize="xl" fontWeight="700" color="gray.700" mb={2}>
            Login to Continue
          </Text>
          <Text color="gray.500" mb={6}>
            You need to be logged in to place an order.
          </Text>
          <Button colorPalette="orange" size="lg" onClick={() => setShowAuth(true)}>
            Login / Sign Up
          </Button>
          <AuthModal open={showAuth} onClose={() => setShowAuth(false)} />
        </Container>
      </>
    );
  }

  // If payment completed, redirect to status page
  if (paymentResult) {
    clearPaymentResult();
    navigate(`/payment/${paymentResult.status}`, { replace: true });
    return null;
  }

  const handleProceedToPayment = async () => {
    const shippingInfo = {
      shipping_address: form.address,
      pincode: form.pincode,
      city: form.city,
      state: form.state,
    };
    updateShipping(shippingInfo);
    try {
      await handlePayment(shippingInfo);
    } catch (error) {
      if (import.meta.env.DEV) console.error("Payment error:", error);
    }
  };

  return (
    <>
      <SEOHead title="Checkout" description="Complete your order at Bikewala" canonical="/checkout" />

      <Box bg="white" minH="80vh">
        <Container maxW="container.lg" py={8}>
          {/* Progress Steps */}
          <HStack justify="center" mb={8} gap={0}>
            {STEPS.map((s, idx) => (
              <React.Fragment key={s}>
                <HStack gap={2}>
                  <Box
                    w="32px"
                    h="32px"
                    borderRadius="full"
                    bg={idx <= step ? "#f97316" : "gray.200"}
                    color={idx <= step ? "white" : "gray.500"}
                    display="flex"
                    alignItems="center"
                    justifyContent="center"
                    fontSize="sm"
                    fontWeight="700"
                    transition="all 0.3s"
                  >
                    {idx < step ? "✓" : idx + 1}
                  </Box>
                  <Text
                    fontSize="sm"
                    fontWeight={idx === step ? "700" : "500"}
                    color={idx <= step ? "gray.900" : "gray.400"}
                    display={{ base: idx === step ? "block" : "none", md: "block" }}
                  >
                    {s}
                  </Text>
                </HStack>
                {idx < STEPS.length - 1 && (
                  <Box
                    w={{ base: "20px", md: "60px" }}
                    h="2px"
                    bg={idx < step ? "#f97316" : "gray.200"}
                    mx={2}
                    transition="background 0.3s"
                  />
                )}
              </React.Fragment>
            ))}
          </HStack>

          <SimpleGrid columns={{ base: 1, md: 3 }} gap={8}>
            {/* Main Content */}
            <Box gridColumn={{ md: "span 2" }}>
              {/* Step 1: Shipping */}
              {step === 0 && (
                <MotionBox
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  <Text fontSize="lg" fontWeight="700" color="gray.900" mb={4}>
                    Shipping Address
                  </Text>
                  <VStack gap={4} align="stretch">
                    <Box>
                      <Text fontSize="xs" color="gray.500" mb={1} fontWeight="600">Full Address *</Text>
                      <Input
                        placeholder="House no, Street, Locality"
                        value={form.address}
                        onChange={(e) => updateField("address", e.target.value)}
                        bg="gray.50"
                        _focus={{ borderColor: "#f97316", boxShadow: "0 0 0 1px #f97316" }}
                      />
                    </Box>
                    <SimpleGrid columns={{ base: 1, sm: 3 }} gap={4}>
                      <Box>
                        <Text fontSize="xs" color="gray.500" mb={1} fontWeight="600">Pincode *</Text>
                        <Input
                          placeholder="110001"
                          value={form.pincode}
                          onChange={(e) => updateField("pincode", e.target.value)}
                          bg="gray.50"
                          maxLength={6}
                          _focus={{ borderColor: "#f97316", boxShadow: "0 0 0 1px #f97316" }}
                        />
                      </Box>
                      <Box>
                        <Text fontSize="xs" color="gray.500" mb={1} fontWeight="600">City *</Text>
                        <Input
                          placeholder="New Delhi"
                          value={form.city}
                          onChange={(e) => updateField("city", e.target.value)}
                          bg="gray.50"
                          _focus={{ borderColor: "#f97316", boxShadow: "0 0 0 1px #f97316" }}
                        />
                      </Box>
                      <Box>
                        <Text fontSize="xs" color="gray.500" mb={1} fontWeight="600">State *</Text>
                        <Input
                          placeholder="Delhi"
                          value={form.state}
                          onChange={(e) => updateField("state", e.target.value)}
                          bg="gray.50"
                          _focus={{ borderColor: "#f97316", boxShadow: "0 0 0 1px #f97316" }}
                        />
                      </Box>
                    </SimpleGrid>
                    <Button
                      mt={2}
                      bg="#f97316"
                      color="white"
                      size="lg"
                      w="full"
                      fontWeight="700"
                      borderRadius="xl"
                      disabled={!isFormValid}
                      onClick={() => setStep(1)}
                      _hover={{ bg: "#ea580c" }}
                    >
                      Continue to Review →
                    </Button>
                  </VStack>
                </MotionBox>
              )}

              {/* Step 2: Review */}
              {step === 1 && (
                <MotionBox
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  <Text fontSize="lg" fontWeight="700" color="gray.900" mb={4}>
                    Review Your Order
                  </Text>

                  <Box bg="gray.50" p={4} borderRadius="lg" mb={4} border="1px solid" borderColor="gray.200">
                    <HStack justify="space-between" mb={2}>
                      <Text fontSize="sm" fontWeight="700" color="gray.700">Deliver To</Text>
                      <Button size="xs" variant="ghost" color="#f97316" onClick={() => setStep(0)}>
                        Change
                      </Button>
                    </HStack>
                    <Text fontSize="sm" color="gray.600">{form.address}</Text>
                    <Text fontSize="sm" color="gray.600">{form.city}, {form.state} - {form.pincode}</Text>
                  </Box>

                  <VStack gap={3} align="stretch" mb={4}>
                    {items.map((item) => (
                      <HStack key={item.id} gap={3} py={2}>
                        <Box w="50px" h="50px" borderRadius="md" overflow="hidden" bg="gray.50" flexShrink={0}>
                          <ProductImage src={item.image_url} alt={item.name} height="50px" />
                        </Box>
                        <VStack align="start" flex={1} gap={0}>
                          <Text fontSize="sm" fontWeight="600" color="gray.800">{item.name}</Text>
                          <Text fontSize="xs" color="gray.500">Qty: {item.quantity}</Text>
                        </VStack>
                        <Text fontSize="sm" fontWeight="700">
                          ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                        </Text>
                      </HStack>
                    ))}
                  </VStack>

                  <HStack gap={3}>
                    <Button variant="outline" flex={1} onClick={() => setStep(0)} borderRadius="xl">
                      ← Back
                    </Button>
                    <Button
                      bg="#f97316"
                      color="white"
                      flex={2}
                      size="lg"
                      fontWeight="700"
                      borderRadius="xl"
                      onClick={() => setStep(2)}
                      _hover={{ bg: "#ea580c" }}
                    >
                      Proceed to Payment →
                    </Button>
                  </HStack>
                </MotionBox>
              )}

              {/* Step 3: Payment */}
              {step === 2 && (
                <MotionBox
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  <Text fontSize="lg" fontWeight="700" color="gray.900" mb={4}>
                    Payment
                  </Text>

                  <Box bg="gray.50" p={6} borderRadius="xl" border="1px solid" borderColor="gray.200" textAlign="center">
                    <Text fontSize="sm" color="gray.600" mb={4}>
                      You'll be redirected to Razorpay's secure payment gateway.
                    </Text>
                    <Text fontSize="3xl" fontWeight="800" color="gray.900" mb={1}>
                      ₹{grandTotal.toLocaleString("en-IN")}
                    </Text>
                    <Text fontSize="xs" color="gray.500" mb={6}>
                      Includes shipping {shippingFree ? "(FREE)" : `₹${shipping}`}
                    </Text>

                    <HStack gap={3} justify="center" mb={6}>
                      {["💳 Cards", "📱 UPI", "🏦 Net Banking", "💰 EMI"].map((m) => (
                        <Badge key={m} variant="outline" colorPalette="gray" px={2} py={1} borderRadius="md">
                          <Text fontSize="2xs">{m}</Text>
                        </Badge>
                      ))}
                    </HStack>

                    <HStack gap={3}>
                      <Button variant="outline" flex={1} onClick={() => setStep(1)} borderRadius="xl">
                        ← Back
                      </Button>
                      <Button
                        bg="#16a34a"
                        color="white"
                        flex={2}
                        size="lg"
                        fontWeight="700"
                        borderRadius="xl"
                        loading={isProcessing}
                        loadingText="Processing..."
                        onClick={handleProceedToPayment}
                        _hover={{ bg: "#15803d" }}
                      >
                        🔒 Pay ₹{grandTotal.toLocaleString("en-IN")}
                      </Button>
                    </HStack>
                  </Box>
                </MotionBox>
              )}
            </Box>

            {/* Sidebar Summary */}
            <Box>
              <Box
                bg="gray.50"
                p={5}
                borderRadius="xl"
                border="1px solid"
                borderColor="gray.200"
                position="sticky"
                top="140px"
              >
                <Text fontSize="md" fontWeight="700" color="gray.900" mb={3}>
                  Order Summary
                </Text>
                <VStack gap={2} align="stretch">
                  <HStack justify="space-between">
                    <Text fontSize="sm" color="gray.600">Items ({totalItems})</Text>
                    <Text fontSize="sm" fontWeight="600">₹{totalAmount.toLocaleString("en-IN")}</Text>
                  </HStack>
                  <HStack justify="space-between">
                    <Text fontSize="sm" color="gray.600">Shipping</Text>
                    <Text fontSize="sm" fontWeight="600" color={shippingFree ? "green.600" : undefined}>
                      {shippingFree ? "FREE" : `₹${shipping}`}
                    </Text>
                  </HStack>
                  <Separator />
                  <HStack justify="space-between">
                    <Text fontSize="md" fontWeight="700">Total</Text>
                    <Text fontSize="lg" fontWeight="800" color="gray.900">
                      ₹{grandTotal.toLocaleString("en-IN")}
                    </Text>
                  </HStack>
                </VStack>
              </Box>
            </Box>
          </SimpleGrid>
        </Container>
      </Box>

      {/* Demo Payment Modal */}
      {demoOrderData && (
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
    </>
  );
};

export default CheckoutPage;
