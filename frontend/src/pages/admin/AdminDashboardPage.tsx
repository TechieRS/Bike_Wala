/**
 * AdminDashboardPage
 * Premium dark-themed dashboard with stats cards, recent orders, recent reviews, and low-stock alerts.
 */

import React, { useEffect } from "react";
import {
  Box,
  Text,
  SimpleGrid,
  VStack,
  HStack,
  Spinner,
  Badge,
  Button,
} from "@chakra-ui/react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useAdminStore } from "../../store/adminStore";
import { useUserStore } from "../../store/userStore";

const STAT_CARDS = [
  {
    key: "total_products" as const,
    label: "Total Products",
    icon: "📦",
    gradient: "linear-gradient(135deg, #f97316 0%, #ea580c 100%)",
    glow: "rgba(249,115,22,0.3)",
  },
  {
    key: "total_orders" as const,
    label: "Total Orders",
    icon: "🛒",
    gradient: "linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)",
    glow: "rgba(59,130,246,0.3)",
  },
  {
    key: "total_revenue" as const,
    label: "Revenue",
    icon: "💰",
    gradient: "linear-gradient(135deg, #10b981 0%, #059669 100%)",
    glow: "rgba(16,185,129,0.3)",
  },
  {
    key: "low_stock_count" as const,
    label: "Low Stock",
    icon: "⚠️",
    gradient: "linear-gradient(135deg, #eab308 0%, #ca8a04 100%)",
    glow: "rgba(234,179,8,0.3)",
  },
];

const STATUS_COLORS: Record<string, string> = {
  PENDING: "#eab308",
  CONFIRMED: "#3b82f6",
  SHIPPED: "#8b5cf6",
  DELIVERED: "#10b981",
  CANCELLED: "#ef4444",
};

const AdminDashboardPage: React.FC = () => {
  const { token } = useUserStore();
  const {
    stats,
    products,
    orders,
    reviews,
    loading,
    fetchDashboard,
    fetchProducts,
    fetchOrders,
    fetchReviews,
  } = useAdminStore();
  const pendingReviews = reviews.filter(
    (review) => !review.is_approved && !review.is_hidden,
  ).length;
  const activeProducts = stats?.active_products ?? 0;
  const outOfStock = stats?.out_of_stock_count ?? 0;
  const stockHealth =
    activeProducts > 0
      ? Math.max(
          0,
          Math.min(
            100,
            Math.round(((activeProducts - outOfStock) / activeProducts) * 100),
          ),
        )
      : 100;

  useEffect(() => {
    if (token) {
      fetchDashboard(token);
      fetchProducts(token, { status: "low_stock" });
      fetchOrders(token);
      fetchReviews(token);
    }
  }, [token, fetchDashboard, fetchProducts, fetchOrders, fetchReviews]);

  if (loading && !stats) {
    return (
      <VStack py={20} gap={4}>
        <Spinner size="xl" color="#f97316" />
        <Text color="whiteAlpha.500" fontSize="sm">
          Loading dashboard...
        </Text>
      </VStack>
    );
  }

  const formatCurrency = (amount: number) =>
    `₹${amount.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <Box>
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
      >
        <Box
          mb={8}
          bg="linear-gradient(128deg, rgba(249,115,22,0.22) 0%, rgba(6,182,212,0.2) 45%, rgba(7,12,25,0.86) 100%)"
          border="1px solid rgba(255,255,255,0.18)"
          borderRadius="3xl"
          p={{ base: 5, md: 7 }}
          position="relative"
          overflow="hidden"
        >
          <Box
            position="absolute"
            right="-50px"
            top="-55px"
            w="190px"
            h="190px"
            borderRadius="full"
            bg="rgba(255,255,255,0.15)"
            filter="blur(30px)"
            pointerEvents="none"
          />
          <Box
            position="absolute"
            left="-80px"
            bottom="-90px"
            w="260px"
            h="260px"
            borderRadius="full"
            bg="rgba(6,182,212,0.22)"
            filter="blur(34px)"
            pointerEvents="none"
          />

          <SimpleGrid columns={{ base: 1, lg: 2 }} gap={5} position="relative">
            <VStack align="start" gap={3}>
              <Badge
                bg="rgba(255,255,255,0.2)"
                color="white"
                borderRadius="full"
                px={3}
                py={1}
              >
                Racing Control Deck
              </Badge>
              <Text
                fontSize={{ base: "3xl", md: "4xl" }}
                lineHeight={1.02}
                fontWeight="900"
                color="white"
                letterSpacing="-0.02em"
              >
                Instant owner control for products, stock velocity, and order
                flow
              </Text>
              <Text fontSize="sm" color="whiteAlpha.800" maxW="560px">
                Monitor alerts, react to stock pressure, and run catalog
                operations with a cockpit-level overview.
              </Text>
              <HStack gap={3} flexWrap="wrap">
                <Link
                  to="/admin/products/new"
                  style={{ textDecoration: "none" }}
                >
                  <Button
                    bg="#f97316"
                    color="white"
                    _hover={{ bg: "#ea580c" }}
                    size="sm"
                  >
                    + New Product
                  </Button>
                </Link>
                <Link to="/admin/reviews" style={{ textDecoration: "none" }}>
                  <Button
                    variant="outline"
                    borderColor="rgba(34,211,238,0.75)"
                    color="#a5f3fc"
                    _hover={{ bg: "rgba(34,211,238,0.12)" }}
                    size="sm"
                  >
                    Review Center
                  </Button>
                </Link>
              </HStack>
            </VStack>

            <VStack
              align="stretch"
              gap={3}
              bg="linear-gradient(170deg, rgba(6,12,24,0.62) 0%, rgba(7,12,24,0.8) 100%)"
              border="1px solid rgba(255,255,255,0.18)"
              borderRadius="2xl"
              p={4}
            >
              <HStack justify="space-between">
                <Text
                  fontSize="xs"
                  color="whiteAlpha.700"
                  textTransform="uppercase"
                  letterSpacing="0.08em"
                >
                  Track Readiness
                </Text>
                <Text
                  fontSize="sm"
                  fontWeight="800"
                  color={
                    stockHealth >= 90
                      ? "#6ee7b7"
                      : stockHealth >= 70
                        ? "#fde68a"
                        : "#fca5a5"
                  }
                >
                  {stockHealth}%
                </Text>
              </HStack>
              <Box
                bg="rgba(255,255,255,0.15)"
                borderRadius="full"
                h="8px"
                overflow="hidden"
              >
                <Box
                  h="100%"
                  w={`${stockHealth}%`}
                  borderRadius="full"
                  bg={
                    stockHealth >= 90
                      ? "#10b981"
                      : stockHealth >= 70
                        ? "#f59e0b"
                        : "#ef4444"
                  }
                  transition="width 0.4s ease"
                />
              </Box>
              <SimpleGrid columns={2} gap={3}>
                <Box bg="rgba(255,255,255,0.06)" borderRadius="xl" p={3}>
                  <Text
                    fontSize="2xs"
                    color="whiteAlpha.500"
                    textTransform="uppercase"
                  >
                    Low stock alerts
                  </Text>
                  <Text fontSize="xl" fontWeight="800" color="#fde68a">
                    {stats?.low_stock_count ?? 0}
                  </Text>
                </Box>
                <Box bg="rgba(255,255,255,0.06)" borderRadius="xl" p={3}>
                  <Text
                    fontSize="2xs"
                    color="whiteAlpha.500"
                    textTransform="uppercase"
                  >
                    Pending reviews
                  </Text>
                  <Text fontSize="xl" fontWeight="800" color="#fcd34d">
                    {pendingReviews}
                  </Text>
                </Box>
              </SimpleGrid>
              <HStack justify="space-between" pt={1}>
                <Text fontSize="xs" color="whiteAlpha.600">
                  Telemetry refresh
                </Text>
                <Text fontSize="xs" color="#a5f3fc" fontWeight="700">
                  Live
                </Text>
              </HStack>
            </VStack>
          </SimpleGrid>
        </Box>
      </motion.div>

      {/* Stat Cards */}
      <SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} gap={5} mb={8}>
        {STAT_CARDS.map((card) => {
          const value = stats ? stats[card.key] : 0;
          const displayValue =
            card.key === "total_revenue"
              ? formatCurrency(value as number)
              : value;

          return (
            <motion.div
              key={card.key}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.36, delay: 0.05 }}
              whileHover={{ y: -5 }}
            >
              <Box
                bg="rgba(255,255,255,0.04)"
                border="1px solid rgba(255,255,255,0.08)"
                borderRadius="2xl"
                p={6}
                position="relative"
                overflow="hidden"
                _hover={{ border: "1px solid rgba(255,255,255,0.15)" }}
                transition="all 0.3s ease"
              >
                <Box
                  position="absolute"
                  top="-20px"
                  right="-20px"
                  w="80px"
                  h="80px"
                  borderRadius="full"
                  bg={card.glow}
                  filter="blur(30px)"
                />
                <HStack justify="space-between" mb={3}>
                  <Text fontSize="2xl">{card.icon}</Text>
                  <Box
                    px={2}
                    py={0.5}
                    borderRadius="full"
                    bg={card.gradient}
                    opacity={0.9}
                  >
                    <Text fontSize="2xs" fontWeight="700" color="white">
                      {card.key === "low_stock_count" &&
                      (stats?.low_stock_count ?? 0) > 0
                        ? "ALERT"
                        : "LIVE"}
                    </Text>
                  </Box>
                </HStack>
                <Text
                  fontSize="3xl"
                  fontWeight="800"
                  color="white"
                  lineHeight={1}
                >
                  {displayValue}
                </Text>
                <Text fontSize="xs" color="whiteAlpha.500" mt={1}>
                  {card.label}
                </Text>
              </Box>
            </motion.div>
          );
        })}
      </SimpleGrid>

      {/* Secondary stats */}
      <SimpleGrid columns={{ base: 1, sm: 3 }} gap={5} mb={8}>
        <Box
          bg="rgba(255,255,255,0.03)"
          border="1px solid rgba(255,255,255,0.06)"
          borderRadius="xl"
          p={5}
        >
          <Text fontSize="xs" color="whiteAlpha.400" mb={1}>
            Active Products
          </Text>
          <Text fontSize="xl" fontWeight="700" color="#10b981">
            {stats?.active_products ?? 0}
          </Text>
        </Box>
        <Box
          bg="rgba(255,255,255,0.03)"
          border="1px solid rgba(255,255,255,0.06)"
          borderRadius="xl"
          p={5}
        >
          <Text fontSize="xs" color="whiteAlpha.400" mb={1}>
            Out of Stock
          </Text>
          <Text fontSize="xl" fontWeight="700" color="#ef4444">
            {stats?.out_of_stock_count ?? 0}
          </Text>
        </Box>
        <Box
          bg="rgba(255,255,255,0.03)"
          border="1px solid rgba(255,255,255,0.06)"
          borderRadius="xl"
          p={5}
        >
          <Text fontSize="xs" color="whiteAlpha.400" mb={1}>
            Categories
          </Text>
          <Text fontSize="xl" fontWeight="700" color="#3b82f6">
            {stats?.categories_count ?? 0}
          </Text>
        </Box>
      </SimpleGrid>

      <Box
        mb={8}
        bg="rgba(245,158,11,0.1)"
        border="1px solid rgba(245,158,11,0.25)"
        borderRadius="xl"
        p={4}
      >
        <HStack justify="space-between" flexWrap="wrap" gap={2}>
          <Text fontSize="sm" color="#fcd34d" fontWeight="700">
            Pending Reviews: {pendingReviews}
          </Text>
          <Link to="/admin/reviews" style={{ textDecoration: "none" }}>
            <Text
              fontSize="sm"
              color="#fbbf24"
              fontWeight="700"
              _hover={{ textDecoration: "underline" }}
            >
              Moderate now →
            </Text>
          </Link>
        </HStack>
      </Box>

      {/* Quick Actions */}
      <SimpleGrid columns={{ base: 1, md: 2 }} gap={5} mb={8}>
        <Link to="/admin/products/new" style={{ textDecoration: "none" }}>
          <Box
            bg="linear-gradient(135deg, rgba(249,115,22,0.1) 0%, rgba(249,115,22,0.05) 100%)"
            border="1px solid rgba(249,115,22,0.2)"
            borderRadius="2xl"
            p={6}
            _hover={{
              border: "1px solid rgba(249,115,22,0.4)",
              transform: "translateY(-2px)",
            }}
            transition="all 0.3s ease"
            cursor="pointer"
          >
            <HStack gap={4}>
              <Text fontSize="2xl">➕</Text>
              <VStack align="start" gap={0}>
                <Text fontSize="md" fontWeight="700" color="white">
                  Add New Product
                </Text>
                <Text fontSize="xs" color="whiteAlpha.500">
                  Create a new product listing
                </Text>
              </VStack>
            </HStack>
          </Box>
        </Link>
        <Link to="/admin/products" style={{ textDecoration: "none" }}>
          <Box
            bg="linear-gradient(135deg, rgba(59,130,246,0.1) 0%, rgba(59,130,246,0.05) 100%)"
            border="1px solid rgba(59,130,246,0.2)"
            borderRadius="2xl"
            p={6}
            _hover={{
              border: "1px solid rgba(59,130,246,0.4)",
              transform: "translateY(-2px)",
            }}
            transition="all 0.3s ease"
            cursor="pointer"
          >
            <HStack gap={4}>
              <Text fontSize="2xl">📋</Text>
              <VStack align="start" gap={0}>
                <Text fontSize="md" fontWeight="700" color="white">
                  View Products
                </Text>
                <Text fontSize="xs" color="whiteAlpha.500">
                  Manage catalog, price, and stock
                </Text>
              </VStack>
            </HStack>
          </Box>
        </Link>
      </SimpleGrid>

      {/* Recent Orders + Recent Reviews side by side */}
      <SimpleGrid columns={{ base: 1, lg: 2 }} gap={5} mb={8}>
        {/* Recent Orders */}
        <Box>
          <HStack justify="space-between" mb={4}>
            <Text fontSize="lg" fontWeight="700" color="white">
              🛒 Recent Orders
            </Text>
            <Link to="/admin/orders" style={{ textDecoration: "none" }}>
              <Text
                fontSize="sm"
                color="#f97316"
                fontWeight="600"
                _hover={{ textDecoration: "underline" }}
              >
                View All →
              </Text>
            </Link>
          </HStack>

          {orders.length === 0 ? (
            <Box
              bg="rgba(255,255,255,0.03)"
              border="1px solid rgba(255,255,255,0.06)"
              borderRadius="xl"
              p={8}
              textAlign="center"
            >
              <Text fontSize="3xl" mb={2}>
                📭
              </Text>
              <Text fontWeight="600" color="whiteAlpha.700">
                No orders yet
              </Text>
            </Box>
          ) : (
            <VStack align="stretch" gap={2}>
              {orders.slice(0, 5).map((order) => (
                <HStack
                  key={order.id}
                  bg="rgba(255,255,255,0.03)"
                  border="1px solid rgba(255,255,255,0.06)"
                  borderRadius="xl"
                  px={5}
                  py={3}
                  justify="space-between"
                  _hover={{
                    bg: "rgba(255,255,255,0.06)",
                    borderColor: "rgba(249,115,22,0.3)",
                  }}
                  transition="all 0.2s"
                >
                  <VStack align="start" gap={0}>
                    <Text fontSize="sm" fontWeight="600" color="white">
                      {order.user_name}
                    </Text>
                    <Text fontSize="xs" color="whiteAlpha.400">
                      {order.item_count} items ·{" "}
                      {order.created_at ? formatDate(order.created_at) : ""}
                    </Text>
                  </VStack>
                  <VStack align="end" gap={1}>
                    <Text fontSize="sm" fontWeight="700" color="white">
                      {formatCurrency(order.total_amount)}
                    </Text>
                    <Badge
                      bg={`${STATUS_COLORS[order.status] || "#6b7280"}20`}
                      color={STATUS_COLORS[order.status] || "#6b7280"}
                      borderRadius="full"
                      px={2}
                      py={0.5}
                      fontSize="2xs"
                      fontWeight="700"
                    >
                      {order.status}
                    </Badge>
                  </VStack>
                </HStack>
              ))}
            </VStack>
          )}
        </Box>

        {/* Recent Reviews */}
        <Box>
          <HStack justify="space-between" mb={4}>
            <Text fontSize="lg" fontWeight="700" color="white">
              ⭐ Recent Reviews
            </Text>
            <Link to="/admin/reviews" style={{ textDecoration: "none" }}>
              <Text
                fontSize="sm"
                color="#f97316"
                fontWeight="600"
                _hover={{ textDecoration: "underline" }}
              >
                View All →
              </Text>
            </Link>
          </HStack>

          {reviews.length === 0 ? (
            <Box
              bg="rgba(255,255,255,0.03)"
              border="1px solid rgba(255,255,255,0.06)"
              borderRadius="xl"
              p={8}
              textAlign="center"
            >
              <Text fontSize="3xl" mb={2}>
                💬
              </Text>
              <Text fontWeight="600" color="whiteAlpha.700">
                No reviews yet
              </Text>
            </Box>
          ) : (
            <VStack align="stretch" gap={2}>
              {reviews.slice(0, 5).map((review) => (
                <HStack
                  key={review.id}
                  bg="rgba(255,255,255,0.03)"
                  border="1px solid rgba(255,255,255,0.06)"
                  borderRadius="xl"
                  px={5}
                  py={3}
                  justify="space-between"
                  _hover={{ bg: "rgba(255,255,255,0.06)" }}
                  transition="all 0.2s"
                >
                  <VStack align="start" gap={0} flex={1}>
                    <HStack gap={1}>
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Text
                          key={s}
                          fontSize="xs"
                          color={
                            s <= review.rating ? "#f59e0b" : "whiteAlpha.300"
                          }
                        >
                          ★
                        </Text>
                      ))}
                      <Text fontSize="xs" fontWeight="600" color="white" ml={1}>
                        {review.title}
                      </Text>
                    </HStack>
                    <Text fontSize="xs" color="whiteAlpha.400">
                      {review.user_name} on {review.product_name}
                    </Text>
                  </VStack>
                  <Text fontSize="2xs" color="whiteAlpha.300" flexShrink={0}>
                    {review.created_at ? formatDate(review.created_at) : ""}
                  </Text>
                </HStack>
              ))}
            </VStack>
          )}
        </Box>
      </SimpleGrid>

      {/* Low Stock Alerts */}
      <Box>
        <HStack justify="space-between" mb={4}>
          <Text fontSize="lg" fontWeight="700" color="white">
            ⚠️ Low Stock Alerts
          </Text>
          <Link to="/admin/products" style={{ textDecoration: "none" }}>
            <Text
              fontSize="sm"
              color="#f97316"
              fontWeight="600"
              _hover={{ textDecoration: "underline" }}
            >
              View All →
            </Text>
          </Link>
        </HStack>

        {products.length === 0 ? (
          <Box
            bg="rgba(255,255,255,0.03)"
            border="1px solid rgba(255,255,255,0.06)"
            borderRadius="xl"
            p={8}
            textAlign="center"
          >
            <Text fontSize="3xl" mb={2}>
              ✅
            </Text>
            <Text fontWeight="600" color="whiteAlpha.700">
              No low stock items
            </Text>
            <Text fontSize="sm" color="whiteAlpha.400">
              All products are well stocked
            </Text>
          </Box>
        ) : (
          <VStack align="stretch" gap={2}>
            {products.slice(0, 8).map((product) => (
              <Link
                key={product.id}
                to={`/admin/products/${product.id}/edit`}
                style={{ textDecoration: "none" }}
              >
                <HStack
                  bg="rgba(255,255,255,0.03)"
                  border="1px solid rgba(255,255,255,0.06)"
                  borderRadius="xl"
                  px={5}
                  py={3}
                  justify="space-between"
                  _hover={{
                    bg: "rgba(255,255,255,0.06)",
                    borderColor: "rgba(249,115,22,0.3)",
                  }}
                  transition="all 0.2s"
                >
                  <HStack gap={4} width="100%">
                    <Box
                      w="32px"
                      h="32px"
                      borderRadius="md"
                      bg="rgba(255,255,255,0.06)"
                      flexShrink={0}
                      overflow="hidden"
                    >
                      {product.image_url ? (
                        <img
                          src={product.image_url}
                          alt={product.name}
                          style={{
                            width: "100%",
                            height: "100%",
                            objectFit: "cover",
                          }}
                        />
                      ) : (
                        <Box
                          w="100%"
                          h="100%"
                          display="flex"
                          alignItems="center"
                          justifyContent="center"
                          color="#f97316"
                          fontWeight="800"
                          fontSize="xs"
                        >
                          {product.name[0]}
                        </Box>
                      )}
                    </Box>
                    <VStack align="start" gap={0}>
                      <Text
                        fontSize="sm"
                        fontWeight="600"
                        color="white"
                        lineClamp={1}
                      >
                        {product.name}
                      </Text>
                      <Text fontSize="xs" color="whiteAlpha.400">
                        SKU: {product.sku} · {product.category}
                      </Text>
                    </VStack>
                  </HStack>
                  <Badge
                    bg={
                      product.quantity_in_stock <= 5
                        ? "rgba(239,68,68,0.15)"
                        : "rgba(234,179,8,0.15)"
                    }
                    color={
                      product.quantity_in_stock <= 5 ? "#ef4444" : "#eab308"
                    }
                    borderRadius="full"
                    px={3}
                    py={1}
                    fontSize="xs"
                    fontWeight="700"
                  >
                    {product.quantity_in_stock} left
                  </Badge>
                </HStack>
              </Link>
            ))}
          </VStack>
        )}
      </Box>
    </Box>
  );
};

export default AdminDashboardPage;
