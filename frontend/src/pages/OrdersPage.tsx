/**
 * OrdersPage
 * Order history listing for authenticated users.
 */

import React, { useEffect, useState } from "react";
import {
  Box, Container, Text, VStack, HStack,
  Badge, Spinner,
} from "@chakra-ui/react";
import { Link, useNavigate } from "react-router-dom";
import { useUserStore } from "../store/userStore";
import SEOHead from "../components/SEOHead";
import Breadcrumbs from "../components/Breadcrumbs";
import { LinkButton } from "../components/LinkButton";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000/api";

interface OrderSummary {
  id: number;
  order_id: string;
  total_amount: number;
  status: string;
  item_count: number;
  created_at: string;
}

const STATUS_COLORS: Record<string, string> = {
  PENDING: "yellow",
  CONFIRMED: "blue",
  SHIPPED: "purple",
  DELIVERED: "green",
  CANCELLED: "red",
};

const OrdersPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, token } = useUserStore();
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !token) {
      navigate("/auth", { replace: true });
      return;
    }

    fetch(`${API_BASE_URL}/orders`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        setOrders(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [user, token, navigate]);

  if (!user || !token) return null;

  return (
    <>
      <SEOHead title="My Orders" description="View your order history" canonical="/account/orders" />

      <Box bg="white" minH="80vh">
        <Container maxW="container.lg" py={6}>
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "My Account", href: "/account" },
              { label: "Orders" },
            ]}
          />

          <Text fontSize="2xl" fontWeight="800" color="gray.900" mt={2} mb={6}>
            My Orders
          </Text>

          {loading ? (
            <Box textAlign="center" py={16}>
              <Spinner size="xl" color="#f97316" />
            </Box>
          ) : orders.length === 0 ? (
            <VStack py={16} gap={4}>
              <Text fontSize="5xl">📦</Text>
              <Text fontSize="xl" fontWeight="700" color="gray.700">No orders yet</Text>
              <Text color="gray.500">Your order history will appear here.</Text>
              <LinkButton to="/category" colorPalette="orange" mt={2}>
                Start Shopping
              </LinkButton>
            </VStack>
          ) : (
            <VStack gap={3} align="stretch">
              {orders.map((order) => (
                <Link
                  key={order.id}
                  to={`/account/orders/${order.order_id}`}
                  style={{ textDecoration: "none" }}
                >
                  <Box
                    bg="gray.50"
                    p={5}
                    borderRadius="xl"
                    border="1px solid"
                    borderColor="gray.200"
                    _hover={{ borderColor: "#f97316", boxShadow: "0 2px 12px rgba(249,115,22,0.1)" }}
                    transition="all 0.2s"
                  >
                    <HStack justify="space-between" flexWrap="wrap" gap={3}>
                      <VStack align="start" gap={1}>
                        <HStack gap={2}>
                          <Text fontSize="sm" fontWeight="700" color="gray.800">
                            #{order.order_id.slice(0, 8)}
                          </Text>
                          <Badge
                            colorPalette={STATUS_COLORS[order.status] || "gray"}
                            fontSize="2xs"
                            borderRadius="full"
                            px={2}
                          >
                            {order.status}
                          </Badge>
                        </HStack>
                        <Text fontSize="xs" color="gray.500">
                          {new Date(order.created_at).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                          })}
                        </Text>
                      </VStack>
                      <VStack align="end" gap={1}>
                        <Text fontSize="lg" fontWeight="700" color="gray.900">
                          ₹{order.total_amount.toLocaleString("en-IN")}
                        </Text>
                        <Text fontSize="xs" color="gray.500">
                          {order.item_count} {order.item_count === 1 ? "item" : "items"}
                        </Text>
                      </VStack>
                    </HStack>
                  </Box>
                </Link>
              ))}
            </VStack>
          )}
        </Container>
      </Box>
    </>
  );
};

export default OrdersPage;
