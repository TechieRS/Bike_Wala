/**
 * PaymentResultModal Component
 * Shows payment success, failure, or session expiry with animated overlay
 */

import React from "react";
import { Box, Text, VStack, Button } from "@chakra-ui/react";
import { useNavigate } from "react-router-dom";
import { useUserStore } from "../store/userStore";

interface PaymentResultModalProps {
  open: boolean;
  onClose: () => void;
  status: "success" | "failed" | "session_expired";
  orderId?: string;
  amount?: number;
  errorMessage?: string;
}

const PaymentResultModal: React.FC<PaymentResultModalProps> = ({
  open,
  onClose,
  status,
  orderId,
  amount,
  errorMessage,
}) => {
  const navigate = useNavigate();
  const logout = useUserStore((s) => s.logout);

  if (!open) return null;

  const isSuccess = status === "success";
  const isSessionExpired = status === "session_expired";

  // Determine visual config based on status
  const headerGradient = isSuccess
    ? "linear-gradient(135deg, #059669 0%, #10b981 100%)"
    : isSessionExpired
    ? "linear-gradient(135deg, #d97706 0%, #f59e0b 100%)"
    : "linear-gradient(135deg, #dc2626 0%, #ef4444 100%)";

  const headerIcon = isSuccess ? "\u2713" : isSessionExpired ? "\uD83D\uDD12" : "\u2717";
  const headerTitle = isSuccess
    ? "Payment Successful!"
    : isSessionExpired
    ? "Session Expired"
    : "Payment Failed";

  const defaultMessage = isSuccess
    ? "Your order has been placed successfully. You\u2019ll receive a confirmation shortly."
    : isSessionExpired
    ? "Your login session has expired. Please log in again to continue."
    : "Something went wrong with your payment. Please try again or contact support.";

  const buttonColor = isSuccess ? "green" : isSessionExpired ? "orange" : "red";
  const buttonLabel = isSuccess
    ? "Continue Shopping"
    : isSessionExpired
    ? "Log In Again"
    : "Try Again";

  const handleAction = () => {
    if (isSessionExpired) {
      logout();
      onClose();
      navigate("/auth");
    } else {
      onClose();
    }
  };

  return (
    <Box
      position="fixed"
      top={0}
      left={0}
      right={0}
      bottom={0}
      bg="blackAlpha.700"
      zIndex={2000}
      display="flex"
      alignItems="center"
      justifyContent="center"
      onClick={handleAction}
    >
      <Box
        bg="white"
        borderRadius="2xl"
        w="90%"
        maxW="400px"
        overflow="hidden"
        onClick={(e) => e.stopPropagation()}
        boxShadow="0 25px 60px rgba(0,0,0,0.3)"
      >
        {/* Status header */}
        <Box
          bg={headerGradient}
          py={10}
          textAlign="center"
        >
          <Box
            w="72px"
            h="72px"
            borderRadius="full"
            bg="whiteAlpha.200"
            mx="auto"
            display="flex"
            alignItems="center"
            justifyContent="center"
            mb={4}
          >
            <Text fontSize="3xl" color="white">
              {headerIcon}
            </Text>
          </Box>
          <Text fontSize="xl" fontWeight="800" color="white">
            {headerTitle}
          </Text>
        </Box>

        {/* Details */}
        <VStack gap={3} p={6} align="stretch">
          {isSuccess && amount !== undefined && (
            <Box
              bg="green.50"
              borderRadius="xl"
              p={4}
              textAlign="center"
              border="1px solid"
              borderColor="green.100"
            >
              <Text fontSize="xs" color="gray.500" fontWeight="500">
                Amount Paid
              </Text>
              <Text fontSize="2xl" fontWeight="800" color="green.700" mt={1}>
                {"\u20B9"}
                {(amount / 100).toLocaleString("en-IN")}
              </Text>
            </Box>
          )}

          {orderId && (
            <Box bg="gray.50" borderRadius="lg" p={3} textAlign="center">
              <Text fontSize="xs" color="gray.400">
                Order ID
              </Text>
              <Text
                fontSize="xs"
                color="gray.600"
                fontWeight="600"
                fontFamily="mono"
                mt={0.5}
              >
                {orderId}
              </Text>
            </Box>
          )}

          <Text
            fontSize="sm"
            color="gray.600"
            textAlign="center"
            lineHeight="tall"
          >
            {errorMessage || defaultMessage}
          </Text>

          <Button
            colorPalette={buttonColor}
            size="lg"
            w="full"
            onClick={handleAction}
            fontWeight="700"
            mt={2}
          >
            {buttonLabel}
          </Button>
        </VStack>
      </Box>
    </Box>
  );
};

export default PaymentResultModal;
