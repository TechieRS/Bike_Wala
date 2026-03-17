/**
 * Navbar Component
 * Motocare-inspired: Top utility bar + Main header with search + Category nav
 * Dark theme with orange accent
 */

import React, { useState } from "react";
import {
  Box,
  Flex,
  Text,
  Badge,
  HStack,
  Container,
  Input,
} from "@chakra-ui/react";
import { useCartStore } from "../store/cartStore";
import { useUserStore } from "../store/userStore";
import AuthModal from "./AuthModal";

const CATEGORIES = [
  { label: "BIKES", href: "#bikes" },
  { label: "BIKE ACCESSORIES", href: "#accessories" },
  { label: "LUGGAGE & TOURING", href: "#luggage" },
];

const Navbar: React.FC = () => {
  const totalItems = useCartStore((state) => state.totalItems);
  const { user, logout } = useUserStore();
  const [authOpen, setAuthOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  return (
    <Box as="header" position="sticky" top={0} zIndex={1000}>
      {/* Top Utility Bar */}
      <Box bg="#1a1a2e" py={2} borderBottom="1px solid rgba(255,255,255,0.05)">
        <Container maxW="container.xl">
          <Flex justify="space-between" align="center">
            <HStack gap={4}>
              <Text fontSize="xs" color="whiteAlpha.700">
                support@bikewala.in
              </Text>
              <Text
                fontSize="xs"
                color="whiteAlpha.700"
                display={{ base: "none", md: "block" }}
              >
                +91-9876543210
              </Text>
            </HStack>
            <HStack gap={4}>
              <Text
                fontSize="xs"
                color="whiteAlpha.700"
                cursor="pointer"
                _hover={{ color: "white" }}
              >
                Track Order
              </Text>
              <Text
                fontSize="xs"
                color="whiteAlpha.700"
                cursor="pointer"
                _hover={{ color: "white" }}
              >
                Wishlist
              </Text>
            </HStack>
          </Flex>
        </Container>
      </Box>

      {/* Main Header */}
      <Box bg="#121225" py={3}>
        <Container maxW="container.xl">
          <Flex align="center" justify="space-between" gap={6}>
            {/* Logo */}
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
                  <Text
                    fontSize="xs"
                    color="#f97316"
                    fontWeight="600"
                    cursor="pointer"
                  >
                    {user.first_name}
                  </Text>
                  <Text
                    fontSize="xs"
                    color="whiteAlpha.700"
                    cursor="pointer"
                    _hover={{ color: "white" }}
                    onClick={logout}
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
              <Box position="relative" cursor="pointer">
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
              <Box
                key={cat.label}
                px={5}
                py={3}
                cursor="pointer"
                onMouseEnter={() => setActiveCategory(cat.label)}
                onMouseLeave={() => setActiveCategory(null)}
                bg={activeCategory === cat.label ? "#f97316" : "transparent"}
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
            border="none"
            borderRadius={0}
            fontSize="sm"
            h="38px"
            _focus={{ boxShadow: "none" }}
          />
          <Flex as="button" bg="#f97316" px={4} align="center" cursor="pointer">
            <Text color="white" fontSize="xs" fontWeight="600">
              Go
            </Text>
          </Flex>
        </Flex>
      </Box>

      {/* Auth Modal */}
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </Box>
  );
};

export default Navbar;
