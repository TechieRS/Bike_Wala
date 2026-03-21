/**
 * PaymentStatusPage
 * Post-payment success/failure/pending page.
 */

import React from "react";
import { Box, Container, Text, VStack, HStack } from "@chakra-ui/react";
import { useParams } from "react-router-dom";
import { motion } from "framer-motion";
import SEOHead from "../components/SEOHead";
import { LinkButton } from "../components/LinkButton";

const MotionBox = motion.create(Box);

const STATUS_CONFIG: Record<string, { icon: string; title: string; desc: string; color: string }> = {
  success: {
    icon: "✅",
    title: "Payment Successful!",
    desc: "Your order has been confirmed. You'll receive a confirmation email shortly.",
    color: "green.600",
  },
  failed: {
    icon: "❌",
    title: "Payment Failed",
    desc: "Something went wrong with your payment. Please try again or use a different payment method.",
    color: "red.600",
  },
  pending: {
    icon: "⏳",
    title: "Payment Pending",
    desc: "Your payment is being processed. This may take a few minutes.",
    color: "orange.600",
  },
};

const PaymentStatusPage: React.FC = () => {
  const { status } = useParams<{ status: string }>();
  const config = STATUS_CONFIG[status || "failed"] || STATUS_CONFIG.failed;

  return (
    <>
      <SEOHead
        title={config.title}
        description={config.desc}
        canonical={`/payment/${status}`}
      />

      <Container maxW="container.md" py={16}>
        <MotionBox
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          textAlign="center"
        >
          <Text fontSize="7xl" mb={4}>{config.icon}</Text>

          <Text fontSize="2xl" fontWeight="800" color={config.color} mb={2}>
            {config.title}
          </Text>

          <Text fontSize="md" color="gray.600" maxW="400px" mx="auto" mb={8} lineHeight="1.7">
            {config.desc}
          </Text>

          {status === "success" && (
            <VStack gap={4} mb={8}>
              <Box
                bg="green.50"
                px={6}
                py={4}
                borderRadius="xl"
                border="1px solid"
                borderColor="green.200"
                w="full"
                maxW="400px"
              >
                <Text fontSize="sm" color="gray.600" mb={1}>Estimated Delivery</Text>
                <Text fontSize="md" fontWeight="700" color="gray.900">
                  3-5 Business Days
                </Text>
              </Box>
            </VStack>
          )}

          <HStack justify="center" gap={4} flexWrap="wrap">
            {status === "success" ? (
              <>
                <LinkButton
                  to="/account/orders"
                  colorPalette="orange"
                  size="lg"
                  fontWeight="700"
                  borderRadius="xl"
                >
                  View My Orders
                </LinkButton>
                <LinkButton
                  to="/category"
                  variant="outline"
                  size="lg"
                  borderRadius="xl"
                >
                  Continue Shopping
                </LinkButton>
              </>
            ) : status === "failed" ? (
              <>
                <LinkButton
                  to="/checkout"
                  colorPalette="orange"
                  size="lg"
                  fontWeight="700"
                  borderRadius="xl"
                >
                  Retry Payment
                </LinkButton>
                <LinkButton
                  to="/contact"
                  variant="outline"
                  size="lg"
                  borderRadius="xl"
                >
                  Contact Support
                </LinkButton>
              </>
            ) : (
              <LinkButton
                to="/account/orders"
                colorPalette="orange"
                size="lg"
                fontWeight="700"
                borderRadius="xl"
              >
                Check Order Status
              </LinkButton>
            )}
          </HStack>
        </MotionBox>
      </Container>
    </>
  );
};

export default PaymentStatusPage;
