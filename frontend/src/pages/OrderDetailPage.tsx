/**
 * OrderDetailPage
 * Single order view with items, payment, shipping, and status.
 */

import React, { useEffect, useState } from "react";
import {
  Box, Container, Text, VStack, HStack,
  Badge, Spinner, SimpleGrid, Separator,
} from "@chakra-ui/react";
import { useParams, useNavigate } from "react-router-dom";
import { useUserStore } from "../store/userStore";
import SEOHead from "../components/SEOHead";
import Breadcrumbs from "../components/Breadcrumbs";
import ProductImage from "../components/ProductImage";
import { LinkButton } from "../components/LinkButton";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000/api";

interface OrderItemDetail {
  id: number;
  product_id: number;
  product_name: string;
  product_image: string | null;
  quantity: number;
  unit_price: number;
  total_price: number;
}

interface PaymentDetail {
  status: string;
  method: string | null;
  razorpay_payment_id: string | null;
  created_at: string;
}

interface OrderDetail {
  id: number;
  order_id: string;
  total_amount: number;
  tax_amount: number;
  shipping_amount: number;
  discount_amount: number;
  status: string;
  shipping_address: string;
  pincode: string;
  city: string;
  state: string;
  created_at: string;
  items: OrderItemDetail[];
  payment: PaymentDetail | null;
}

const STATUS_COLORS: Record<string, string> = {
  PENDING: "yellow",
  CONFIRMED: "blue",
  SHIPPED: "purple",
  DELIVERED: "green",
  CANCELLED: "red",
};

const TIMELINE_STEPS = ["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED"];

const OrderDetailPage: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const { user, token } = useUserStore();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !token) {
      navigate("/auth", { replace: true });
      return;
    }

    if (!orderId) return;

    fetch(`${API_BASE_URL}/orders/${orderId}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => {
        if (!res.ok) throw new Error("Order not found");
        return res.json();
      })
      .then((data) => {
        setOrder(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [orderId, user, token, navigate]);

  if (!user || !token) return null;

  if (loading) {
    return (
      <Container maxW="container.lg" py={16} textAlign="center">
        <Spinner size="xl" color="#f97316" />
      </Container>
    );
  }

  if (!order) {
    return (
      <Container maxW="container.lg" py={16} textAlign="center">
        <Text fontSize="xl" fontWeight="700" color="gray.700">Order not found</Text>
        <LinkButton to="/account/orders" colorPalette="orange" mt={4}>
          Back to Orders
        </LinkButton>
      </Container>
    );
  }

  const currentStepIdx = TIMELINE_STEPS.indexOf(order.status);

  return (
    <>
      <SEOHead
        title={`Order #${order.order_id.slice(0, 8)}`}
        description="View your order details"
        canonical={`/account/orders/${order.order_id}`}
      />

      <Box bg="white" minH="80vh">
        <Container maxW="container.lg" py={6}>
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "My Account", href: "/account" },
              { label: "Orders", href: "/account/orders" },
              { label: `#${order.order_id.slice(0, 8)}` },
            ]}
          />

          {/* Header */}
          <HStack justify="space-between" mt={4} mb={6} flexWrap="wrap" gap={2}>
            <VStack align="start" gap={1}>
              <Text fontSize="xl" fontWeight="800" color="gray.900">
                Order #{order.order_id.slice(0, 8)}
              </Text>
              <Text fontSize="sm" color="gray.500">
                Placed on{" "}
                {new Date(order.created_at).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </Text>
            </VStack>
            <Badge
              colorPalette={STATUS_COLORS[order.status] || "gray"}
              fontSize="sm"
              px={3}
              py={1}
              borderRadius="full"
            >
              {order.status}
            </Badge>
          </HStack>

          {/* Status Timeline */}
          {order.status !== "CANCELLED" && (
            <Box mb={8}>
              <HStack justify="space-between" position="relative">
                <Box
                  position="absolute"
                  top="14px"
                  left="14px"
                  right="14px"
                  h="3px"
                  bg="gray.200"
                  zIndex={0}
                >
                  <Box
                    h="100%"
                    bg="#f97316"
                    w={`${Math.max(0, (currentStepIdx / (TIMELINE_STEPS.length - 1)) * 100)}%`}
                    transition="width 0.5s"
                    borderRadius="full"
                  />
                </Box>

                {TIMELINE_STEPS.map((step, idx) => (
                  <VStack key={step} gap={1} zIndex={1} align="center">
                    <Box
                      w="28px"
                      h="28px"
                      borderRadius="full"
                      bg={idx <= currentStepIdx ? "#f97316" : "gray.200"}
                      color={idx <= currentStepIdx ? "white" : "gray.500"}
                      display="flex"
                      alignItems="center"
                      justifyContent="center"
                      fontSize="xs"
                      fontWeight="700"
                      transition="all 0.3s"
                    >
                      {idx < currentStepIdx ? "✓" : idx + 1}
                    </Box>
                    <Text
                      fontSize="2xs"
                      color={idx <= currentStepIdx ? "gray.800" : "gray.400"}
                      fontWeight={idx === currentStepIdx ? "700" : "500"}
                    >
                      {step.charAt(0) + step.slice(1).toLowerCase()}
                    </Text>
                  </VStack>
                ))}
              </HStack>
            </Box>
          )}

          <SimpleGrid columns={{ base: 1, md: 2 }} gap={6}>
            {/* Items */}
            <Box>
              <Text fontSize="md" fontWeight="700" color="gray.900" mb={3}>
                Items ({order.items.length})
              </Text>
              <VStack gap={2} align="stretch">
                {order.items.map((item) => (
                  <HStack
                    key={item.id}
                    bg="gray.50"
                    p={3}
                    borderRadius="lg"
                    gap={3}
                    border="1px solid"
                    borderColor="gray.200"
                  >
                    <Box w="50px" h="50px" borderRadius="md" overflow="hidden" bg="white" flexShrink={0}>
                      <ProductImage src={item.product_image} alt={item.product_name} height="50px" />
                    </Box>
                    <VStack align="start" flex={1} gap={0}>
                      <Text fontSize="sm" fontWeight="600" color="gray.800">{item.product_name}</Text>
                      <Text fontSize="xs" color="gray.500">
                        Qty: {item.quantity} × ₹{item.unit_price.toLocaleString("en-IN")}
                      </Text>
                    </VStack>
                    <Text fontSize="sm" fontWeight="700">
                      ₹{item.total_price.toLocaleString("en-IN")}
                    </Text>
                  </HStack>
                ))}
              </VStack>
            </Box>

            {/* Summary + Shipping */}
            <VStack gap={4} align="stretch">
              <Box bg="gray.50" p={4} borderRadius="lg" border="1px solid" borderColor="gray.200">
                <Text fontSize="md" fontWeight="700" color="gray.900" mb={3}>Price Details</Text>
                <VStack gap={2} align="stretch">
                  <HStack justify="space-between">
                    <Text fontSize="sm" color="gray.600">Subtotal</Text>
                    <Text fontSize="sm" fontWeight="600">
                      ₹{(order.total_amount - order.tax_amount - order.shipping_amount + order.discount_amount).toLocaleString("en-IN")}
                    </Text>
                  </HStack>
                  {order.shipping_amount > 0 && (
                    <HStack justify="space-between">
                      <Text fontSize="sm" color="gray.600">Shipping</Text>
                      <Text fontSize="sm" fontWeight="600">₹{order.shipping_amount.toLocaleString("en-IN")}</Text>
                    </HStack>
                  )}
                  {order.discount_amount > 0 && (
                    <HStack justify="space-between">
                      <Text fontSize="sm" color="green.600">Discount</Text>
                      <Text fontSize="sm" fontWeight="600" color="green.600">
                        -₹{order.discount_amount.toLocaleString("en-IN")}
                      </Text>
                    </HStack>
                  )}
                  <Separator />
                  <HStack justify="space-between">
                    <Text fontWeight="700">Total</Text>
                    <Text fontSize="lg" fontWeight="800">₹{order.total_amount.toLocaleString("en-IN")}</Text>
                  </HStack>
                </VStack>
              </Box>

              <Box bg="gray.50" p={4} borderRadius="lg" border="1px solid" borderColor="gray.200">
                <Text fontSize="md" fontWeight="700" color="gray.900" mb={2}>Shipping Address</Text>
                <Text fontSize="sm" color="gray.600">{order.shipping_address}</Text>
                <Text fontSize="sm" color="gray.600">
                  {order.city}, {order.state} - {order.pincode}
                </Text>
              </Box>

              {order.payment && (
                <Box bg="gray.50" p={4} borderRadius="lg" border="1px solid" borderColor="gray.200">
                  <Text fontSize="md" fontWeight="700" color="gray.900" mb={2}>Payment</Text>
                  <HStack gap={2}>
                    <Badge
                      colorPalette={order.payment.status === "SUCCESS" ? "green" : "yellow"}
                      fontSize="2xs"
                      borderRadius="full"
                      px={2}
                    >
                      {order.payment.status}
                    </Badge>
                    {order.payment.method && (
                      <Text fontSize="sm" color="gray.600">via {order.payment.method}</Text>
                    )}
                  </HStack>
                </Box>
              )}
            </VStack>
          </SimpleGrid>
        </Container>
      </Box>
    </>
  );
};

export default OrderDetailPage;
