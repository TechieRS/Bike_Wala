/**
 * HomePage
 * Motocare-inspired layout:
 * HeroCarousel → CategoryStrip → VehicleSelector → PromoBanner →
 * BrandCarousel → Category Filter → ProductGrid → TrustBadges → Cart Summary
 */

import React, { useEffect } from "react";
import { Box, Text, VStack, HStack, Button, Container } from "@chakra-ui/react";
import { motion } from "framer-motion";
import HeroCarousel from "../components/HeroCarousel";
import CategoryStrip from "../components/CategoryStrip";
import VehicleSelector from "../components/VehicleSelector";
import PromoBanner from "../components/PromoBanner";
import BrandCarousel from "../components/BrandCarousel";
import ProductGrid from "../components/ProductGrid";
import TrustBadges from "../components/TrustBadges";
import CheckoutDialog from "../components/CheckoutDialog";
import { useProductStore } from "../store/productStore";
import { useCartStore } from "../store/cartStore";

const MotionBox = motion.create(Box);

const HomePage: React.FC = () => {
  const { products, selectedCategory, filterByCategory, fetchAllProducts } = useProductStore();
  const { totalItems, totalAmount } = useCartStore();

  // Load featured products on mount if none are loaded
  useEffect(() => {
    if (products.length === 0) {
      fetchAllProducts();
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const categories = ["All", ...new Set(products.map((p) => p.category))];

  return (
    <Box pb={{ base: totalItems > 0 ? "120px" : "0", md: "0" }}>
      {/* Hero Banner Carousel */}
      <HeroCarousel />

      {/* Category Tiles */}
      <CategoryStrip />

      {/* Vehicle Selector */}
      <Container maxW="container.xl" py={4} id="vehicle-selector">
        <VehicleSelector />
      </Container>

      {/* Promo Banners */}
      <PromoBanner />

      {/* Brand Logo Carousel */}
      <BrandCarousel />

      {/* Products Section */}
      <Container maxW="container.xl" py={8} id="products-section">
        <VStack gap={6} align="stretch">
          {/* Section Header */}
          <Box textAlign="center">
            <Text fontSize="2xl" fontWeight="700" color="gray.900">
              {products.length > 0 ? "Featured Accessories" : "Browse Our Catalog"}
            </Text>
            <Text fontSize="sm" color="gray.500" mt={1}>
              {products.length > 0
                ? "Top-quality accessories for your motorcycle"
                : "Select your bike above to find the perfect accessories"}
            </Text>
          </Box>

          {/* Category Filter */}
          {products.length > 0 && (
            <HStack gap={2} flexWrap="wrap" justify="center">
              {categories.map((cat) => (
                <Button
                  key={cat}
                  size="sm"
                  variant={selectedCategory === cat ? "solid" : "outline"}
                  colorPalette="orange"
                  borderRadius="full"
                  onClick={() => filterByCategory(cat)}
                >
                  {cat}
                </Button>
              ))}
            </HStack>
          )}

          {/* Product Grid */}
          <ProductGrid />
        </VStack>
      </Container>

      {/* Trust Badges */}
      <TrustBadges />

      {/* Sticky Cart Summary */}
      {totalItems > 0 && (
        <MotionBox
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          position="fixed"
          bottom={0}
          left={0}
          right={0}
          bg="white"
          px={4}
          py={3}
          boxShadow="0 -4px 24px rgba(0, 0, 0, 0.12)"
          borderTop="2px solid"
          borderColor="#f97316"
          zIndex={999}
        >
          <Container maxW="container.xl">
            <HStack
              justify="space-between"
              align="center"
              gap={4}
              flexWrap={{ base: "wrap", md: "nowrap" }}
            >
              <VStack align="start" gap={0}>
                <Text fontSize="xs" color="gray.500">
                  {totalItems} {totalItems === 1 ? "item" : "items"} in cart
                </Text>
                <Text fontSize="xl" fontWeight="700" color="gray.900">
                  ₹{totalAmount.toLocaleString("en-IN")}
                </Text>
              </VStack>
              <Box minW={{ base: "100%", md: "200px" }}>
                <CheckoutDialog />
              </Box>
            </HStack>
          </Container>
        </MotionBox>
      )}
    </Box>
  );
};

export default HomePage;
