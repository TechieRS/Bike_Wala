/**
 * DemoPaymentModal
 * Simulates Razorpay's payment UI for demo mode.
 * Shows payment method selection, processing animation, and success state.
 */

import React, { useState, useEffect } from "react";
import {
  Box, Text, VStack, HStack, Button, Input, Spinner,
} from "@chakra-ui/react";
import { motion, AnimatePresence } from "framer-motion";

const MotionBox = motion.create(Box);

interface DemoPaymentModalProps {
  open: boolean;
  amount: number; // in rupees
  userName: string;
  userEmail: string;
  userPhone: string;
  onSuccess: () => void;
  onCancel: () => void;
}

type PaymentMethod = "upi" | "card" | "netbanking" | "wallet";
type ModalStep = "select" | "processing" | "success";

const METHODS: { id: PaymentMethod; icon: string; label: string; desc: string }[] = [
  { id: "upi", icon: "📱", label: "UPI", desc: "GPay, PhonePe, Paytm" },
  { id: "card", icon: "💳", label: "Card", desc: "Debit / Credit Card" },
  { id: "netbanking", icon: "🏦", label: "Net Banking", desc: "All Indian Banks" },
  { id: "wallet", icon: "💰", label: "Wallet", desc: "Paytm, Mobikwik" },
];

const DemoPaymentModal: React.FC<DemoPaymentModalProps> = ({
  open,
  amount,
  userName,
  userEmail,
  userPhone: _userPhone,
  onSuccess,
  onCancel,
}) => {
  const [step, setStep] = useState<ModalStep>("select");
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>("upi");
  const [upiId, setUpiId] = useState("");
  const [progress, setProgress] = useState(0);

  // Reset state when modal opens
  useEffect(() => {
    if (open) {
      setStep("select");
      setSelectedMethod("upi");
      setUpiId("");
      setProgress(0);
    }
  }, [open]);

  // Simulate payment processing
  useEffect(() => {
    if (step !== "processing") return;
    setProgress(0);
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setStep("success");
          return 100;
        }
        return prev + 4;
      });
    }, 80);
    return () => clearInterval(interval);
  }, [step]);

  // Auto-close on success after a delay
  useEffect(() => {
    if (step === "success") {
      const timer = setTimeout(onSuccess, 1500);
      return () => clearTimeout(timer);
    }
  }, [step, onSuccess]);

  if (!open) return null;

  const handlePay = () => {
    setStep("processing");
  };

  return (
    <Box
      position="fixed"
      top={0}
      left={0}
      right={0}
      bottom={0}
      bg="blackAlpha.700"
      zIndex={3000}
      display="flex"
      alignItems="center"
      justifyContent="center"
      onClick={step === "select" ? onCancel : undefined}
    >
      <AnimatePresence mode="wait">
        <MotionBox
          key={step}
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: -10 }}
          transition={{ duration: 0.25 }}
          bg="white"
          borderRadius="2xl"
          w="95%"
          maxW="440px"
          overflow="hidden"
          boxShadow="0 25px 60px rgba(0,0,0,0.4)"
          onClick={(e: React.MouseEvent) => e.stopPropagation()}
        >
          {/* Header */}
          <Box
            bg="linear-gradient(135deg, #0b2545 0%, #134074 50%, #13315c 100%)"
            px={6}
            py={4}
          >
            <HStack justify="space-between" align="center">
              <VStack align="start" gap={0}>
                <Text fontSize="xs" color="whiteAlpha.600" fontWeight="500">
                  {step === "success" ? "Payment Complete" : "Bikewala"}
                </Text>
                <Text fontSize="xl" fontWeight="800" color="white">
                  ₹{amount.toLocaleString("en-IN")}
                </Text>
              </VStack>
              {step === "select" && (
                <Box
                  cursor="pointer"
                  onClick={onCancel}
                  color="whiteAlpha.600"
                  _hover={{ color: "white" }}
                  fontSize="lg"
                  fontWeight="bold"
                >
                  &#10005;
                </Box>
              )}
              {step === "success" && (
                <Box
                  w="40px"
                  h="40px"
                  borderRadius="full"
                  bg="#22c55e"
                  display="flex"
                  alignItems="center"
                  justifyContent="center"
                >
                  <Text fontSize="xl" color="white">✓</Text>
                </Box>
              )}
            </HStack>
            <Text fontSize="2xs" color="whiteAlpha.500" mt={1}>
              {userName} · {userEmail}
            </Text>
          </Box>

          {/* Body */}
          <Box px={6} py={5}>
            {/* Step 1: Select Payment Method */}
            {step === "select" && (
              <VStack gap={4} align="stretch">
                <Text fontSize="sm" fontWeight="700" color="gray.700">
                  Choose Payment Method
                </Text>

                <VStack gap={2} align="stretch">
                  {METHODS.map((m) => (
                    <Box
                      key={m.id}
                      p={3}
                      borderRadius="lg"
                      border="2px solid"
                      borderColor={selectedMethod === m.id ? "#3b82f6" : "gray.200"}
                      bg={selectedMethod === m.id ? "blue.50" : "white"}
                      cursor="pointer"
                      onClick={() => setSelectedMethod(m.id)}
                      _hover={{ borderColor: selectedMethod === m.id ? "#3b82f6" : "gray.300" }}
                      transition="all 0.15s"
                    >
                      <HStack gap={3}>
                        <Text fontSize="xl">{m.icon}</Text>
                        <VStack align="start" gap={0} flex={1}>
                          <Text fontSize="sm" fontWeight="600" color="gray.800">
                            {m.label}
                          </Text>
                          <Text fontSize="2xs" color="gray.500">{m.desc}</Text>
                        </VStack>
                        <Box
                          w="18px"
                          h="18px"
                          borderRadius="full"
                          border="2px solid"
                          borderColor={selectedMethod === m.id ? "#3b82f6" : "gray.300"}
                          display="flex"
                          alignItems="center"
                          justifyContent="center"
                        >
                          {selectedMethod === m.id && (
                            <Box w="10px" h="10px" borderRadius="full" bg="#3b82f6" />
                          )}
                        </Box>
                      </HStack>
                    </Box>
                  ))}
                </VStack>

                {/* UPI ID input */}
                {selectedMethod === "upi" && (
                  <Box>
                    <Text fontSize="xs" color="gray.500" mb={1} fontWeight="600">
                      UPI ID (demo — any value works)
                    </Text>
                    <Input
                      placeholder="yourname@upi"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      size="sm"
                      borderColor="gray.200"
                      _focus={{ borderColor: "#3b82f6", boxShadow: "0 0 0 1px #3b82f6" }}
                    />
                  </Box>
                )}

                {/* Card fields (demo) */}
                {selectedMethod === "card" && (
                  <VStack gap={2} align="stretch">
                    <Input placeholder="Card Number" size="sm" borderColor="gray.200" defaultValue="4111 1111 1111 1111" />
                    <HStack gap={2}>
                      <Input placeholder="MM/YY" size="sm" borderColor="gray.200" defaultValue="12/28" />
                      <Input placeholder="CVV" size="sm" borderColor="gray.200" type="password" defaultValue="123" />
                    </HStack>
                    <Text fontSize="2xs" color="gray.400">Demo mode — no real charge</Text>
                  </VStack>
                )}

                <Button
                  bg="#3b82f6"
                  color="white"
                  size="lg"
                  w="full"
                  fontWeight="700"
                  borderRadius="xl"
                  onClick={handlePay}
                  _hover={{ bg: "#2563eb" }}
                  mt={1}
                >
                  Pay ₹{amount.toLocaleString("en-IN")}
                </Button>

                <HStack justify="center" gap={2} mt={-1}>
                  <Text fontSize="2xs" color="gray.400">🔒 Secured by</Text>
                  <Text fontSize="2xs" fontWeight="700" color="gray.500">Razorpay</Text>
                  <Text fontSize="2xs" color="gray.400">(Demo Mode)</Text>
                </HStack>
              </VStack>
            )}

            {/* Step 2: Processing */}
            {step === "processing" && (
              <VStack gap={5} py={6} textAlign="center">
                <Spinner size="xl" color="#3b82f6" borderWidth="3px" />
                <VStack gap={1}>
                  <Text fontSize="md" fontWeight="700" color="gray.800">
                    Processing Payment...
                  </Text>
                  <Text fontSize="sm" color="gray.500">
                    Do not close this window
                  </Text>
                </VStack>
                <Box w="full" bg="gray.100" borderRadius="full" h="6px" overflow="hidden">
                  <Box
                    h="100%"
                    bg="linear-gradient(90deg, #3b82f6, #8b5cf6)"
                    borderRadius="full"
                    w={`${progress}%`}
                    transition="width 0.1s linear"
                  />
                </Box>
                <Text fontSize="2xs" color="gray.400">
                  {selectedMethod === "upi" ? `Verifying UPI payment...` : "Authorizing transaction..."}
                </Text>
              </VStack>
            )}

            {/* Step 3: Success */}
            {step === "success" && (
              <VStack gap={4} py={4} textAlign="center">
                <MotionBox
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 300, damping: 15 }}
                >
                  <Box
                    w="72px"
                    h="72px"
                    borderRadius="full"
                    bg="#22c55e"
                    display="flex"
                    alignItems="center"
                    justifyContent="center"
                    mx="auto"
                  >
                    <Text fontSize="3xl" color="white">✓</Text>
                  </Box>
                </MotionBox>
                <VStack gap={1}>
                  <Text fontSize="lg" fontWeight="800" color="gray.900">
                    Payment Successful!
                  </Text>
                  <Text fontSize="sm" color="gray.500">
                    ₹{amount.toLocaleString("en-IN")} paid via {METHODS.find(m => m.id === selectedMethod)?.label}
                  </Text>
                </VStack>
                <Text fontSize="2xs" color="gray.400">
                  Redirecting to confirmation...
                </Text>
              </VStack>
            )}
          </Box>
        </MotionBox>
      </AnimatePresence>
    </Box>
  );
};

export default DemoPaymentModal;
