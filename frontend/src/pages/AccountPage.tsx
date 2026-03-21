/**
 * AccountPage
 * User account dashboard with profile summary, quick links, and recent orders.
 */

import React, { useEffect, useState } from "react";
import {
  Box, Container, Text, VStack, HStack, SimpleGrid,
  Button, Badge, Spinner,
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

const AccountPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, token, logout } = useUserStore();
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);

  // Auth guard
  useEffect(() => {
    if (!user || !token) {
      navigate("/auth", { replace: true });
    }
  }, [user, token, navigate]);

  // Fetch recent orders
  useEffect(() => {
    if (!token) return;
    fetch(`${API_BASE_URL}/orders`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        setOrders(Array.isArray(data) ? data.slice(0, 3) : []);
        setLoadingOrders(false);
      })
      .catch(() => setLoadingOrders(false));
  }, [token]);

  if (!user || !token) return null;

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <>
      <SEOHead title="My Account" description="Manage your Bikewala account" canonical="/account" />

      <Box bg="white" minH="80vh">
        <Container maxW="container.xl" py={6}>
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "My Account" }]} />

          {/* Profile Card */}
          <Box
            bg="linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)"
            borderRadius="2xl"
            p={8}
            mb={8}
            mt={4}
          >
            <HStack justify="space-between" align="start" flexWrap="wrap" gap={4}>
              <VStack align="start" gap={2}>
                <HStack gap={3}>
                  <Box
                    w="48px"
                    h="48px"
                    borderRadius="full"
                    bg="#f97316"
                    display="flex"
                    alignItems="center"
                    justifyContent="center"
                  >
                    <Text fontSize="xl" fontWeight="800" color="white">
                      {user.first_name.charAt(0)}
                    </Text>
                  </Box>
                  <VStack align="start" gap={0}>
                    <Text fontSize="xl" fontWeight="700" color="white">
                      {user.first_name} {user.last_name}
                    </Text>
                    <Text fontSize="sm" color="whiteAlpha.700">{user.email}</Text>
                  </VStack>
                </HStack>
                <Text fontSize="xs" color="whiteAlpha.500">
                  Phone: {user.phone}
                </Text>
              </VStack>
              <Button
                variant="outline"
                color="white"
                borderColor="whiteAlpha.300"
                size="sm"
                onClick={handleLogout}
                _hover={{ bg: "whiteAlpha.100" }}
              >
                Logout
              </Button>
            </HStack>
          </Box>

          {/* Quick Links */}
          <SimpleGrid columns={{ base: 2, md: 4 }} gap={4} mb={8}>
            {[
              { icon: "📦", label: "My Orders", href: "/account/orders" },
              { icon: "🛒", label: "Cart", href: "/cart" },
              { icon: "🏍️", label: "Browse Products", href: "/category" },
              { icon: "📞", label: "Contact Support", href: "/contact" },
            ].map((link) => (
              <Link key={link.label} to={link.href} style={{ textDecoration: "none" }}>
                <Box
                  bg="gray.50"
                  p={5}
                  borderRadius="xl"
                  border="1px solid"
                  borderColor="gray.200"
                  textAlign="center"
                  _hover={{ borderColor: "#f97316", bg: "orange.50", transform: "translateY(-2px)" }}
                  transition="all 0.2s"
                >
                  <Text fontSize="2xl" mb={2}>{link.icon}</Text>
                  <Text fontSize="sm" fontWeight="600" color="gray.700">{link.label}</Text>
                </Box>
              </Link>
            ))}
          </SimpleGrid>

          {/* Recent Orders */}
          <Box mb={8}>
            <HStack justify="space-between" mb={4}>
              <Text fontSize="lg" fontWeight="700" color="gray.900">Recent Orders</Text>
              <Link to="/account/orders">
                <Text fontSize="sm" color="#f97316" fontWeight="600" cursor="pointer">View All →</Text>
              </Link>
            </HStack>

            {loadingOrders ? (
              <Box textAlign="center" py={8}>
                <Spinner color="#f97316" />
              </Box>
            ) : orders.length === 0 ? (
              <Box
                bg="gray.50"
                p={8}
                borderRadius="xl"
                textAlign="center"
                border="1px solid"
                borderColor="gray.200"
              >
                <Text fontSize="3xl" mb={2}>📦</Text>
                <Text fontWeight="600" color="gray.700">No orders yet</Text>
                <Text fontSize="sm" color="gray.500" mt={1}>
                  Start shopping to see your orders here.
                </Text>
                <LinkButton to="/category" colorPalette="orange" mt={4} size="sm">
                  Browse Products
                </LinkButton>
              </Box>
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
                      p={4}
                      borderRadius="lg"
                      border="1px solid"
                      borderColor="gray.200"
                      _hover={{ borderColor: "#f97316", bg: "orange.50" }}
                      transition="all 0.2s"
                    >
                      <HStack justify="space-between" flexWrap="wrap" gap={2}>
                        <VStack align="start" gap={1}>
                          <Text fontSize="sm" fontWeight="700" color="gray.800">
                            Order #{order.order_id.slice(0, 8)}...
                          </Text>
                          <Text fontSize="xs" color="gray.500">
                            {new Date(order.created_at).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                            {" · "}
                            {order.item_count} {order.item_count === 1 ? "item" : "items"}
                          </Text>
                        </VStack>
                        <VStack align="end" gap={1}>
                          <Text fontSize="md" fontWeight="700">
                            ₹{order.total_amount.toLocaleString("en-IN")}
                          </Text>
                          <Badge
                            colorPalette={STATUS_COLORS[order.status] || "gray"}
                            fontSize="2xs"
                            borderRadius="full"
                            px={2}
                          >
                            {order.status}
                          </Badge>
                        </VStack>
                      </HStack>
                    </Box>
                  </Link>
                ))}
              </VStack>
            )}
          </Box>
        </Container>
      </Box>
    </>
  );
};

export default AccountPage;
