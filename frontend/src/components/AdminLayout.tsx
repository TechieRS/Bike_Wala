/**
 * AdminLayout Component
 * Dark sidebar layout for admin panel with navigation and auth guard.
 */

import React, { useEffect } from "react";
import {
  Box,
  Flex,
  VStack,
  Text,
  HStack,
  Container,
} from "@chakra-ui/react";
import { Link, Outlet, useNavigate, useLocation } from "react-router-dom";
import { useUserStore } from "../store/userStore";

const NAV_ITEMS = [
  { icon: "📊", label: "Dashboard", to: "/admin" },
  { icon: "📦", label: "Products", to: "/admin/products" },
  { icon: "🛒", label: "Orders", to: "/admin/orders" },
  { icon: "👥", label: "Customers", to: "/admin/customers" },
  { icon: "⭐", label: "Reviews", to: "/admin/reviews" },
  { icon: "➕", label: "Add Product", to: "/admin/products/new" },
];

const AdminLayout: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, token } = useUserStore();

  // Auth guard — redirect if not admin
  useEffect(() => {
    if (!user || !token) {
      navigate("/auth", { replace: true });
    } else if (!user.is_admin) {
      navigate("/", { replace: true });
    }
  }, [user, token, navigate]);

  if (!user || !token || !user.is_admin) return null;

  return (
    <Flex minH="100vh" bg="#0f0f1a">
      {/* Sidebar */}
      <Box
        w="260px"
        bg="linear-gradient(180deg, #1a1a2e 0%, #0f0f1a 100%)"
        borderRight="1px solid rgba(255,255,255,0.06)"
        py={6}
        display={{ base: "none", md: "block" }}
        position="fixed"
        top={0}
        left={0}
        h="100vh"
        zIndex={100}
      >
        {/* Logo */}
        <Box px={6} mb={8}>
          <Link to="/admin" style={{ textDecoration: "none" }}>
            <Text fontSize="xl" fontWeight="800" color="white" letterSpacing="-0.03em">
              Bike
              <Text as="span" color="#f97316">wala</Text>
            </Text>
            <Text fontSize="2xs" color="whiteAlpha.500" mt={-1} letterSpacing="0.1em" textTransform="uppercase">
              Admin Panel
            </Text>
          </Link>
        </Box>

        {/* Nav Items */}
        <VStack align="stretch" gap={1} px={3}>
          {NAV_ITEMS.map((item) => {
            const isActive = item.to === "/admin"
              ? location.pathname === "/admin"
              : location.pathname.startsWith(item.to);
            return (
              <Link key={item.to} to={item.to} style={{ textDecoration: "none" }}>
                <HStack
                  gap={3}
                  px={4}
                  py={3}
                  borderRadius="xl"
                  bg={isActive ? "rgba(249,115,22,0.12)" : "transparent"}
                  border={isActive ? "1px solid rgba(249,115,22,0.25)" : "1px solid transparent"}
                  _hover={{
                    bg: isActive ? "rgba(249,115,22,0.15)" : "rgba(255,255,255,0.04)",
                  }}
                  transition="all 0.2s"
                  cursor="pointer"
                >
                  <Text fontSize="md">{item.icon}</Text>
                  <Text
                    fontSize="sm"
                    fontWeight={isActive ? "700" : "500"}
                    color={isActive ? "#f97316" : "whiteAlpha.700"}
                  >
                    {item.label}
                  </Text>
                </HStack>
              </Link>
            );
          })}
        </VStack>

        {/* Divider */}
        <Box mx={6} my={6} borderBottom="1px solid rgba(255,255,255,0.06)" />

        {/* Back to Store */}
        <VStack align="stretch" gap={1} px={3}>
          <Link to="/" style={{ textDecoration: "none" }}>
            <HStack
              gap={3}
              px={4}
              py={3}
              borderRadius="xl"
              _hover={{ bg: "rgba(255,255,255,0.04)" }}
              transition="all 0.2s"
              cursor="pointer"
            >
              <Text fontSize="md">🏪</Text>
              <Text fontSize="sm" fontWeight="500" color="whiteAlpha.500">
                Back to Store
              </Text>
            </HStack>
          </Link>
        </VStack>

        {/* User info at bottom */}
        <Box position="absolute" bottom={6} left={0} right={0} px={6}>
          <HStack
            bg="rgba(255,255,255,0.04)"
            borderRadius="xl"
            px={3}
            py={3}
            gap={3}
          >
            <Box
              w="32px"
              h="32px"
              borderRadius="full"
              bg="#f97316"
              display="flex"
              alignItems="center"
              justifyContent="center"
              flexShrink={0}
            >
              <Text fontSize="sm" fontWeight="800" color="white">
                {user.first_name.charAt(0)}
              </Text>
            </Box>
            <VStack align="start" gap={0} overflow="hidden">
              <Text fontSize="xs" fontWeight="600" color="white" truncate>
                {user.first_name}
              </Text>
              <Text fontSize="2xs" color="whiteAlpha.500" truncate>
                {user.email}
              </Text>
            </VStack>
          </HStack>
        </Box>
      </Box>

      {/* Main Content */}
      <Box flex={1} ml={{ base: 0, md: "260px" }}>
        {/* Top bar (mobile) */}
        <Box
          display={{ base: "block", md: "none" }}
          bg="#1a1a2e"
          py={3}
          px={4}
          borderBottom="1px solid rgba(255,255,255,0.06)"
        >
          <HStack justify="space-between">
            <Text fontSize="lg" fontWeight="800" color="white">
              Bike<Text as="span" color="#f97316">wala</Text> Admin
            </Text>
            <HStack gap={3}>
              {NAV_ITEMS.map((item) => (
                <Link key={item.to} to={item.to} style={{ textDecoration: "none" }}>
                  <Text fontSize="lg">{item.icon}</Text>
                </Link>
              ))}
            </HStack>
          </HStack>
        </Box>

        <Container maxW="container.xl" py={6} px={{ base: 4, md: 8 }}>
          <Outlet />
        </Container>
      </Box>
    </Flex>
  );
};

export default AdminLayout;
