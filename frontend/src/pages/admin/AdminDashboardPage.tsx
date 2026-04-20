/**
 * AdminDashboardPage
 * Premium dark-themed dashboard with stats cards, quick actions, and low-stock alerts.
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
} from "@chakra-ui/react";
import { Link } from "react-router-dom";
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
    key: "low_stock_count" as const,
    label: "Low Stock",
    icon: "⚠️",
    gradient: "linear-gradient(135deg, #eab308 0%, #ca8a04 100%)",
    glow: "rgba(234,179,8,0.3)",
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
];

const AdminDashboardPage: React.FC = () => {
  const { token } = useUserStore();
  const { stats, products, loading, fetchDashboard, fetchProducts } = useAdminStore();

  useEffect(() => {
    if (token) {
      fetchDashboard(token);
      fetchProducts(token, { status: "low_stock" });
    }
  }, [token, fetchDashboard, fetchProducts]);

  if (loading && !stats) {
    return (
      <VStack py={20} gap={4}>
        <Spinner size="xl" color="#f97316" />
        <Text color="whiteAlpha.500" fontSize="sm">Loading dashboard...</Text>
      </VStack>
    );
  }

  const formatCurrency = (amount: number) =>
    `₹${amount.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

  return (
    <Box>
      {/* Header */}
      <Box mb={8}>
        <Text fontSize="2xl" fontWeight="800" color="white" mb={1}>
          Dashboard
        </Text>
        <Text fontSize="sm" color="whiteAlpha.500">
          Overview of your store performance and inventory
        </Text>
      </Box>

      {/* Stat Cards */}
      <SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} gap={5} mb={8}>
        {STAT_CARDS.map((card) => {
          const value = stats ? stats[card.key] : 0;
          const displayValue = card.key === "total_revenue" ? formatCurrency(value as number) : value;

          return (
            <Box
              key={card.key}
              bg="rgba(255,255,255,0.04)"
              border="1px solid rgba(255,255,255,0.08)"
              borderRadius="2xl"
              p={6}
              position="relative"
              overflow="hidden"
              _hover={{ border: "1px solid rgba(255,255,255,0.15)", transform: "translateY(-2px)" }}
              transition="all 0.3s ease"
            >
              {/* Glow effect */}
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
                    {card.key === "low_stock_count" && (stats?.low_stock_count ?? 0) > 0
                      ? "ALERT"
                      : "LIVE"}
                  </Text>
                </Box>
              </HStack>
              <Text fontSize="3xl" fontWeight="800" color="white" lineHeight={1}>
                {displayValue}
              </Text>
              <Text fontSize="xs" color="whiteAlpha.500" mt={1}>
                {card.label}
              </Text>
            </Box>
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
          <Text fontSize="xs" color="whiteAlpha.400" mb={1}>Active Products</Text>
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
          <Text fontSize="xs" color="whiteAlpha.400" mb={1}>Out of Stock</Text>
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
          <Text fontSize="xs" color="whiteAlpha.400" mb={1}>Categories</Text>
          <Text fontSize="xl" fontWeight="700" color="#3b82f6">
            {stats?.categories_count ?? 0}
          </Text>
        </Box>
      </SimpleGrid>

      {/* Quick Actions */}
      <SimpleGrid columns={{ base: 1, md: 2 }} gap={5} mb={8}>
        <Link to="/admin/products/new" style={{ textDecoration: "none" }}>
          <Box
            bg="linear-gradient(135deg, rgba(249,115,22,0.1) 0%, rgba(249,115,22,0.05) 100%)"
            border="1px solid rgba(249,115,22,0.2)"
            borderRadius="2xl"
            p={6}
            _hover={{ border: "1px solid rgba(249,115,22,0.4)", transform: "translateY(-2px)" }}
            transition="all 0.3s ease"
            cursor="pointer"
          >
            <HStack gap={4}>
              <Text fontSize="2xl">➕</Text>
              <VStack align="start" gap={0}>
                <Text fontSize="md" fontWeight="700" color="white">Add New Product</Text>
                <Text fontSize="xs" color="whiteAlpha.500">Create a new product listing</Text>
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
            _hover={{ border: "1px solid rgba(59,130,246,0.4)", transform: "translateY(-2px)" }}
            transition="all 0.3s ease"
            cursor="pointer"
          >
            <HStack gap={4}>
              <Text fontSize="2xl">📋</Text>
              <VStack align="start" gap={0}>
                <Text fontSize="md" fontWeight="700" color="white">View Inventory</Text>
                <Text fontSize="xs" color="whiteAlpha.500">Manage all products and stock</Text>
              </VStack>
            </HStack>
          </Box>
        </Link>
      </SimpleGrid>

      {/* Low Stock Alerts */}
      <Box>
        <HStack justify="space-between" mb={4}>
          <Text fontSize="lg" fontWeight="700" color="white">
            ⚠️ Low Stock Alerts
          </Text>
          <Link to="/admin/products" style={{ textDecoration: "none" }}>
            <Text fontSize="sm" color="#f97316" fontWeight="600" _hover={{ textDecoration: "underline" }}>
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
            <Text fontSize="3xl" mb={2}>✅</Text>
            <Text fontWeight="600" color="whiteAlpha.700">No low stock items</Text>
            <Text fontSize="sm" color="whiteAlpha.400">All products are well stocked</Text>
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
                  _hover={{ bg: "rgba(255,255,255,0.06)", borderColor: "rgba(249,115,22,0.3)" }}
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
                          style={{ width: "100%", height: "100%", objectFit: "cover" }}
                        />
                      ) : (
                        <Box w="100%" h="100%" display="flex" alignItems="center" justifyContent="center" color="#f97316" fontWeight="800" fontSize="xs">
                          {product.name[0]}
                        </Box>
                      )}
                    </Box>
                    <VStack align="start" gap={0}>
                      <Text fontSize="sm" fontWeight="600" color="white" lineClamp={1}>
                        {product.name}
                      </Text>
                      <Text fontSize="xs" color="whiteAlpha.400">
                        SKU: {product.sku} · {product.category}
                      </Text>
                    </VStack>
                  </HStack>
                  <Badge
                    bg={product.quantity_in_stock <= 5 ? "rgba(239,68,68,0.15)" : "rgba(234,179,8,0.15)"}
                    color={product.quantity_in_stock <= 5 ? "#ef4444" : "#eab308"}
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
