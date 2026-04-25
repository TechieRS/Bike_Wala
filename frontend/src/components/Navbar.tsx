/**
 * Navbar Component
 * Motocare-inspired: Top utility bar + Main header with search + Category nav
 * Dark theme with orange accent
 */

import React, { useState, useCallback } from "react";
import {
  Box,
  Flex,
  Text,
  Badge,
  HStack,
  Container,
  Input,
} from "@chakra-ui/react";
import { Link, useNavigate } from "react-router-dom";
import { useCartStore } from "../store/cartStore";
import { useUserStore } from "../store/userStore";
import AuthModal from "./AuthModal";
import CartDrawer from "./CartDrawer";

const CATEGORIES = [
  { label: "ALL PRODUCTS", to: "/category" },
  { label: "CRASH GUARDS", to: "/category/crash-guard" },
  { label: "FOG LIGHTS", to: "/category/fog-lights" },
  { label: "TOP BOX", to: "/category/top-box" },
  { label: "ENGINE GUARD", to: "/category/engine-guard" },
];

const Navbar: React.FC = () => {
  const navigate = useNavigate();
  const totalItems = useCartStore((state) => state.totalItems);
  const { clearCart } = useCartStore();
  const { user, logout: storeLogout } = useUserStore();
  const [authOpen, setAuthOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const handleLogout = () => {
    storeLogout();
    clearCart();
    navigate("/");
  };

  const handleSearch = useCallback(() => {
    if (!searchQuery.trim()) return;
    // Navigate to category page with search query
    navigate(`/category?q=${encodeURIComponent(searchQuery.trim())}`);
    setSearchQuery("");
  }, [searchQuery, navigate]);

  const handleSearchKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleSearch();
  }, [handleSearch]);

  return (
    <Box as="header" position="sticky" top={0} zIndex={1000}>
      {/* Top Utility Bar */}
      <Box bg="#1a1a2e" py={2} borderBottom="1px solid rgba(255,255,255,0.05)">
        <Container maxW="container.xl">
          <Flex justify="space-between" align="center">
            <HStack gap={4}>
              <Link to="/contact" style={{ textDecoration: "none" }}>
                <Text fontSize="xs" color="whiteAlpha.700" _hover={{ color: "white" }}>
                  support@bikewala.in
                </Text>
              </Link>
              <Text
                fontSize="xs"
                color="whiteAlpha.700"
                display={{ base: "none", md: "block" }}
              >
                +91-9876543210
              </Text>
            </HStack>
            <HStack gap={4}>
              <Link to="/account/orders" style={{ textDecoration: "none" }}>
                <Text
                  fontSize="xs"
                  color="whiteAlpha.700"
                  cursor="pointer"
                  _hover={{ color: "white" }}
                >
                  Track Order
                </Text>
              </Link>
              <Link to="/about" style={{ textDecoration: "none" }}>
                <Text
                  fontSize="xs"
                  color="whiteAlpha.700"
                  cursor="pointer"
                  _hover={{ color: "white" }}
                >
                  About Us
                </Text>
              </Link>
            </HStack>
          </Flex>
        </Container>
      </Box>

      {/* Main Header */}
      <Box bg="#121225" py={3}>
        <Container maxW="container.xl">
          <Flex align="center" justify="space-between" gap={6}>
            {/* Logo */}
            <Link to="/" style={{ textDecoration: "none" }}>
              <Text
                fontSize="2xl"
                fontWeight="800"
                color="white"
                letterSpacing="-0.03em"
                flexShrink={0}
                cursor="pointer"
              >
                Bike
                <Text as="span" color="#f97316">
                  wala
                </Text>
              </Text>
            </Link>

            {/* Search Bar */}
            <Box flex={1} maxW="520px" display={{ base: "none", md: "block" }}>
              <Flex
                bg="white"
                borderRadius="md"
                overflow="hidden"
                border="2px solid"
                borderColor="#f97316"
              >
                <Input
                  placeholder="Search for bike accessories..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={handleSearchKeyDown}
                  border="none"
                  borderRadius={0}
                  fontSize="sm"
                  h="42px"
                  _focus={{ boxShadow: "none" }}
                />
                <Flex
                  as="button"
                  bg="#f97316"
                  px={5}
                  align="center"
                  justify="center"
                  cursor="pointer"
                  _hover={{ bg: "#ea580c" }}
                  transition="background 0.2s"
                  onClick={handleSearch}
                >
                  <Text color="white" fontSize="sm" fontWeight="600">
                    Search
                  </Text>
                </Flex>
              </Flex>
            </Box>

            {/* Right Icons */}
            <HStack gap={5} flexShrink={0}>
              {user ? (
                <HStack gap={3}>
                  {user.is_admin && (
                    <>
                      <Link to="/inventory" style={{ textDecoration: "none" }}>
                        <Text
                          fontSize="xs"
                          color="#10b981"
                          fontWeight="700"
                          cursor="pointer"
                          _hover={{ textDecoration: "underline" }}
                        >
                          Inventory
                        </Text>
                      </Link>
                      <Link to="/admin" style={{ textDecoration: "none" }}>
                        <Text
                          fontSize="xs"
                          color="#60a5fa"
                          fontWeight="700"
                          cursor="pointer"
                          _hover={{ textDecoration: "underline" }}
                        >
                          Admin
                        </Text>
                      </Link>
                    </>
                  )}
                  <Link to="/account" style={{ textDecoration: "none" }}>
                    <Text
                      fontSize="xs"
                      color="#f97316"
                      fontWeight="600"
                      cursor="pointer"
                      _hover={{ textDecoration: "underline" }}
                    >
                      My Account
                    </Text>
                  </Link>
                  <Text
                    fontSize="xs"
                    color="whiteAlpha.700"
                    cursor="pointer"
                    _hover={{ color: "white" }}
                    onClick={handleLogout}
                  >
                    Logout
                  </Text>
                </HStack>
              ) : (
                <Box cursor="pointer" onClick={() => setAuthOpen(true)}>
                  <Text
                    fontSize="xs"
                    color="whiteAlpha.700"
                    _hover={{ color: "#f97316" }}
                    fontWeight="600"
                  >
                    Login / Signup
                  </Text>
                </Box>
              )}
              <Box
                position="relative"
                cursor="pointer"
                onClick={() => setCartOpen(true)}
              >
                <Text fontSize="xs" color="whiteAlpha.700" textAlign="center">
                  Cart
                </Text>
                {totalItems > 0 && (
                  <Badge
                    position="absolute"
                    top="-8px"
                    right="-10px"
                    bg="#f97316"
                    color="white"
                    borderRadius="full"
                    fontSize="2xs"
                    px={1.5}
                    minW="18px"
                    textAlign="center"
                  >
                    {totalItems}
                  </Badge>
                )}
              </Box>
            </HStack>
          </Flex>
        </Container>
      </Box>

      {/* Category Navigation */}
      <Box bg="#16213e" borderBottom="2px solid #f97316">
        <Container maxW="container.xl">
          <Flex gap={0}>
            {CATEGORIES.map((cat) => (
              <Link key={cat.label} to={cat.to} style={{ textDecoration: "none" }}>
                <Box
                  px={5}
                  py={3}
                  cursor="pointer"
                  _hover={{ bg: "#f97316" }}
                  transition="background 0.2s"
                >
                  <Text
                    fontSize="xs"
                    fontWeight="700"
                    color="white"
                    letterSpacing="0.05em"
                  >
                    {cat.label}
                  </Text>
                </Box>
              </Link>
            ))}
          </Flex>
        </Container>
      </Box>

      {/* Mobile Search */}
      <Box bg="#121225" py={2} px={4} display={{ base: "block", md: "none" }}>
        <Flex
          bg="white"
          borderRadius="md"
          overflow="hidden"
          border="2px solid"
          borderColor="#f97316"
        >
          <Input
            placeholder="Search accessories..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={handleSearchKeyDown}
            border="none"
            borderRadius={0}
            fontSize="sm"
            h="38px"
            _focus={{ boxShadow: "none" }}
          />
          <Flex
            as="button"
            bg="#f97316"
            px={4}
            align="center"
            cursor="pointer"
            onClick={handleSearch}
          >
            <Text color="white" fontSize="xs" fontWeight="600">
              Go
            </Text>
          </Flex>
        </Flex>
      </Box>

      {/* Auth Modal */}
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />

      {/* Cart Drawer */}
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </Box>
  );
};

export default Navbar;
