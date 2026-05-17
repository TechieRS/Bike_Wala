/**
 * AdminLayout Component
 * Racing-console themed owner/admin shell with desktop sidebar and mobile drawer.
 */

import React, { useEffect, useState } from "react";
import {
  Box,
  Button,
  Circle,
  Container,
  Flex,
  HStack,
  SimpleGrid,
  Text,
  VStack,
} from "@chakra-ui/react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useUserStore } from "../store/userStore";
import { motion } from "framer-motion";

const NAV_ITEMS = [
  { icon: "📊", label: "Dashboard", to: "/admin" },
  { icon: "📦", label: "Products", to: "/admin/products" },
  { icon: "🛒", label: "Orders", to: "/admin/orders" },
  { icon: "👥", label: "Customers", to: "/admin/customers" },
  { icon: "⭐", label: "Reviews", to: "/admin/reviews" },
  { icon: "➕", label: "Add Product", to: "/admin/products/new" },
  { icon: "⚙️", label: "Settings", to: "/admin/settings" },
];

const AdminLayout: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, token, logout } = useUserStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!user || !token) {
      navigate("/auth", { replace: true });
    } else if (!user.is_admin) {
      navigate("/", { replace: true });
    }
  }, [user, token, navigate]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  if (!user || !token || !user.is_admin) return null;

  const renderNavItems = () =>
    NAV_ITEMS.map((item) => {
      const isActive =
        item.to === "/admin"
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
            border={
              isActive
                ? "1px solid rgba(249,115,22,0.25)"
                : "1px solid transparent"
            }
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
    });

  return (
    <Flex
      minH="100vh"
      bg="radial-gradient(900px circle at 4% 0%, rgba(249,115,22,0.2), transparent 42%), radial-gradient(950px circle at 95% 10%, rgba(6,182,212,0.18), transparent 44%), linear-gradient(180deg, #070b16 0%, #080f1f 45%, #060b16 100%)"
      color="white"
      position="relative"
      overflow="hidden"
    >
      <Box
        pointerEvents="none"
        position="fixed"
        inset={0}
        bg="linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)"
        backgroundSize="40px 40px"
        opacity={0.18}
        zIndex={0}
      />

      <Box
        w="280px"
        bg="linear-gradient(170deg, rgba(7,12,24,0.98) 0%, rgba(10,17,34,0.97) 46%, rgba(7,12,24,0.99) 100%)"
        borderRight="1px solid rgba(255,255,255,0.12)"
        py={5}
        display={{ base: "none", lg: "block" }}
        position="fixed"
        top={0}
        left={0}
        h="100vh"
        zIndex={1100}
        backdropFilter="blur(10px)"
      >
        <Box px={6} mb={8}>
          <Link to="/admin" style={{ textDecoration: "none" }}>
            <Text
              fontSize="2xl"
              fontWeight="900"
              color="white"
              letterSpacing="-0.035em"
            >
              Bike
              <Text as="span" color="#f97316">
                wala
              </Text>
            </Text>
            <HStack mt={1} gap={2}>
              <Circle size="7px" bg="#34d399" />
              <Text
                fontSize="2xs"
                color="#a7f3d0"
                letterSpacing="0.12em"
                textTransform="uppercase"
                fontWeight="700"
              >
                Track Control Active
              </Text>
            </HStack>
          </Link>
        </Box>

        <VStack align="stretch" gap={1} px={3}>
          {renderNavItems()}
        </VStack>

        <Box mx={6} my={6} borderBottom="1px solid rgba(255,255,255,0.16)" />

        <Box px={6} mb={6}>
          <Text
            fontSize="2xs"
            color="whiteAlpha.500"
            textTransform="uppercase"
            letterSpacing="0.12em"
            mb={2}
          >
            Pit Actions
          </Text>
          <SimpleGrid columns={1} gap={2}>
            <Link to="/admin/products/new" style={{ textDecoration: "none" }}>
              <Button
                size="sm"
                w="full"
                bg="#f97316"
                color="white"
                _hover={{ bg: "#ea580c" }}
                borderRadius="xl"
              >
                + Add Product
              </Button>
            </Link>
            <Link to="/admin/reviews" style={{ textDecoration: "none" }}>
              <Button
                size="sm"
                w="full"
                variant="outline"
                borderColor="rgba(34,211,238,0.55)"
                color="#67e8f9"
                _hover={{ bg: "rgba(34,211,238,0.13)" }}
                borderRadius="xl"
              >
                Moderate Reviews
              </Button>
            </Link>
          </SimpleGrid>
        </Box>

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

          <HStack
            as="button"
            onClick={logout}
            gap={3}
            px={4}
            py={3}
            borderRadius="xl"
            _hover={{ bg: "rgba(239,68,68,0.1)" }}
            transition="all 0.2s"
            cursor="pointer"
          >
            <Text fontSize="md">↩</Text>
            <Text fontSize="sm" fontWeight="500" color="#fca5a5">
              Logout
            </Text>
          </HStack>
        </VStack>

        <Box position="absolute" bottom={6} left={0} right={0} px={6}>
          <HStack
            bg="rgba(255,255,255,0.04)"
            borderRadius="xl"
            px={3}
            py={3}
            gap={3}
          >
            <Circle size="32px" bg="#f97316" flexShrink={0}>
              <Text fontSize="sm" fontWeight="800" color="white">
                {user.first_name.charAt(0)}
              </Text>
            </Circle>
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

      {mobileMenuOpen && (
        <Box
          position="fixed"
          top={0}
          left={0}
          right={0}
          bottom={0}
          bg="blackAlpha.700"
          zIndex={1999}
          onClick={() => setMobileMenuOpen(false)}
        >
          <Box
            position="absolute"
            top={0}
            left={0}
            w="300px"
            h="100vh"
            py={6}
            overflowY="auto"
            bg="linear-gradient(170deg, rgba(7,12,24,0.99) 0%, rgba(10,17,34,0.99) 100%)"
            borderRight="1px solid rgba(255,255,255,0.08)"
            onClick={(e) => e.stopPropagation()}
          >
            <HStack px={6} mb={6} justify="space-between">
              <Box>
                <Text
                  fontSize="xl"
                  fontWeight="800"
                  color="white"
                  letterSpacing="-0.03em"
                >
                  Bike
                  <Text as="span" color="#f97316">
                    wala
                  </Text>
                </Text>
                <HStack mt={1} gap={2}>
                  <Circle size="7px" bg="#34d399" />
                  <Text
                    fontSize="2xs"
                    color="#a7f3d0"
                    letterSpacing="0.1em"
                    textTransform="uppercase"
                    fontWeight="700"
                  >
                    Track Control Active
                  </Text>
                </HStack>
              </Box>
              <Box
                as="button"
                onClick={() => setMobileMenuOpen(false)}
                color="whiteAlpha.600"
                _hover={{ color: "white" }}
                fontSize="xl"
                p={1}
              >
                ✕
              </Box>
            </HStack>

            <VStack align="stretch" gap={1} px={3}>
              {renderNavItems()}
            </VStack>

            <Box
              mx={6}
              my={6}
              borderBottom="1px solid rgba(255,255,255,0.16)"
            />

            <VStack align="stretch" px={6} mb={5} gap={2}>
              <Link to="/admin/products/new" style={{ textDecoration: "none" }}>
                <Button
                  size="sm"
                  w="full"
                  bg="#f97316"
                  color="white"
                  _hover={{ bg: "#ea580c" }}
                >
                  + Add Product
                </Button>
              </Link>
              <Link to="/admin/reviews" style={{ textDecoration: "none" }}>
                <Button
                  size="sm"
                  w="full"
                  variant="outline"
                  borderColor="rgba(56,189,248,0.5)"
                  color="#7dd3fc"
                  _hover={{ bg: "rgba(56,189,248,0.14)" }}
                >
                  Moderate Reviews
                </Button>
              </Link>
            </VStack>

            <VStack align="stretch" gap={1} px={3}>
              <Link to="/" style={{ textDecoration: "none" }}>
                <HStack
                  gap={3}
                  px={4}
                  py={3}
                  borderRadius="xl"
                  _hover={{ bg: "rgba(255,255,255,0.04)" }}
                >
                  <Text fontSize="md">🏪</Text>
                  <Text fontSize="sm" fontWeight="500" color="whiteAlpha.500">
                    Back to Store
                  </Text>
                </HStack>
              </Link>
              <HStack
                as="button"
                onClick={logout}
                gap={3}
                px={4}
                py={3}
                borderRadius="xl"
                _hover={{ bg: "rgba(239,68,68,0.1)" }}
                transition="all 0.2s"
                cursor="pointer"
              >
                <Text fontSize="md">↩</Text>
                <Text fontSize="sm" fontWeight="500" color="#fca5a5">
                  Logout
                </Text>
              </HStack>
            </VStack>

            <Box px={6} mt={6}>
              <HStack
                bg="rgba(255,255,255,0.04)"
                borderRadius="xl"
                px={3}
                py={3}
                gap={3}
              >
                <Circle size="32px" bg="#f97316" flexShrink={0}>
                  <Text fontSize="sm" fontWeight="800" color="white">
                    {user.first_name.charAt(0)}
                  </Text>
                </Circle>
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
        </Box>
      )}

      <Box flex={1} ml={{ base: 0, lg: "280px" }}>
        <Box pointerEvents="none" position="fixed" inset={0} zIndex={0}>
          <Box
            position="absolute"
            top="-120px"
            right="-60px"
            w="340px"
            h="340px"
            borderRadius="full"
            bg="rgba(249,115,22,0.12)"
            filter="blur(70px)"
          />
          <Box
            position="absolute"
            bottom="-120px"
            left="35%"
            w="300px"
            h="300px"
            borderRadius="full"
            bg="rgba(56,189,248,0.14)"
            filter="blur(70px)"
          />
        </Box>

        <motion.div
          initial={{ y: -10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.35 }}
        >
          <Box
            bg="linear-gradient(90deg, rgba(6,11,23,0.82) 0%, rgba(9,16,33,0.78) 55%, rgba(7,12,25,0.82) 100%)"
            py={3}
            px={{ base: 4, md: 6 }}
            borderBottom="1px solid rgba(255,255,255,0.13)"
            position="sticky"
            top={0}
            zIndex={200}
            backdropFilter="blur(12px)"
          >
            <HStack justify="space-between">
              <HStack gap={3}>
                <Box
                  as="button"
                  onClick={() => setMobileMenuOpen(true)}
                  display={{ base: "inline-flex", lg: "none" }}
                  color="whiteAlpha.700"
                  _hover={{ color: "white" }}
                  fontSize="xl"
                  p={1}
                >
                  ☰
                </Box>
                <Text
                  fontSize={{ base: "md", md: "lg" }}
                  fontWeight="800"
                  color="white"
                >
                  Bike
                  <Text as="span" color="#f97316">
                    wala
                  </Text>
                </Text>
                <HStack
                  display={{ base: "none", md: "inline-flex" }}
                  px={2.5}
                  py={1}
                  borderRadius="full"
                  bg="rgba(6,182,212,0.15)"
                  border="1px solid rgba(6,182,212,0.38)"
                  gap={1.5}
                >
                  <Circle size="7px" bg="#22d3ee" />
                  <Text
                    fontSize="2xs"
                    color="#a5f3fc"
                    fontWeight="700"
                    letterSpacing="0.05em"
                  >
                    LIVE TELEMETRY
                  </Text>
                </HStack>
              </HStack>
              <Link to="/admin/products/new" style={{ textDecoration: "none" }}>
                <Button
                  size="sm"
                  bg="#f97316"
                  color="white"
                  _hover={{ bg: "#ea580c" }}
                >
                  Add Product
                </Button>
              </Link>
            </HStack>
          </Box>
        </motion.div>

        <Container
          maxW="container.xl"
          py={{ base: 4, md: 6 }}
          px={{ base: 4, md: 6 }}
          position="relative"
          zIndex={1}
        >
          <Outlet />
        </Container>
      </Box>
    </Flex>
  );
};

export default AdminLayout;
