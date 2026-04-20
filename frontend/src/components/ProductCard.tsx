/**
 * ProductCard Component
 * Motocare-inspired: discount badge, wishlist heart, hover overlay add-to-cart
 * Chakra UI v3 + Framer Motion
 */

import React, { useState, useEffect } from "react";
import { Box, Text, Badge, VStack, HStack } from "@chakra-ui/react";
import { motion } from "framer-motion";
import { useCartStore } from "../store/cartStore";
import ProductImage from "./ProductImage";

const MotionBox = motion.create(Box);
const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000/api";

// BUG FIX #12: Extract hardcoded discount logic to configuration
const DISCOUNT_PERCENT = 20;
const DISCOUNT_MULTIPLIER = 1.25; // 25% markup on cost to calculate original price

interface ProductCardProps {
  id: number;
  product_id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  thumbnail_url: string | null;
  category: string;
  sku: string;
  is_active?: boolean;
  quantity_in_stock?: number;
}

const ProductCard: React.FC<ProductCardProps> = (product) => {
  const addItem = useCartStore((state) => state.addItem);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [rating, setRating] = useState<{ avg: number; count: number } | null>(null);

  const originalPrice = Math.round(product.price * DISCOUNT_MULTIPLIER);
  const discountPercent = DISCOUNT_PERCENT;
  const isOutOfStock =
    !product.is_active ||
    (product.quantity_in_stock !== undefined && product.quantity_in_stock <= 0);

  // Fetch review stats
  useEffect(() => {
    fetch(`${API_BASE_URL}/reviews/${product.id}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.stats && data.stats.total_count > 0) {
          setRating({ avg: data.stats.avg_rating, count: data.stats.total_count });
        }
      })
      .catch((error) => {
        if (import.meta.env.DEV) console.warn("Failed to fetch review stats:", error);
      });
  }, [product.id]);

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    addItem({
      id: product.id,
      product_id: product.product_id,
      name: product.name,
      price: product.price,
      image_url: product.thumbnail_url || product.image_url || "",
    });
  };

  return (
    <MotionBox
      bg="white"
      borderRadius="lg"
      border="1px solid"
      borderColor="gray.200"
      overflow="hidden"
      position="relative"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      whileHover={{
        y: -4,
        boxShadow: "0 12px 32px rgba(0, 0, 0, 0.1)",
      }}
      transition={{ duration: 0.25 }}
    >
      {/* Discount Badge — hidden when out of stock to avoid overlap */}
      {!isOutOfStock && (
        <Badge
          position="absolute"
          top={3}
          left={3}
          zIndex={2}
          bg="#ef4444"
          color="white"
          fontSize="xs"
          fontWeight="700"
          px={2}
          py={0.5}
          borderRadius="sm"
        >
          -{discountPercent}%
        </Badge>
      )}

      {/* Out of Stock Badge */}
      {isOutOfStock && (
        <Badge
          position="absolute"
          top={3}
          left={3}
          zIndex={2}
          bg="gray.600"
          color="white"
          fontSize="xs"
          fontWeight="700"
          px={2}
          py={0.5}
          borderRadius="sm"
        >
          Out of Stock
        </Badge>
      )}

      {/* Wishlist Heart */}
      <Box
        position="absolute"
        top={3}
        right={3}
        zIndex={2}
        w="32px"
        h="32px"
        borderRadius="full"
        bg={isWishlisted ? "#ef4444" : "whiteAlpha.900"}
        display="flex"
        alignItems="center"
        justifyContent="center"
        cursor="pointer"
        boxShadow="0 2px 8px rgba(0,0,0,0.1)"
        onClick={() => setIsWishlisted(!isWishlisted)}
        _hover={{ transform: "scale(1.1)" }}
        style={{ transition: "all 0.2s" }}
      >
        <Text fontSize="sm" color={isWishlisted ? "white" : "gray.400"}>
          &#9829;
        </Text>
      </Box>

      {/* Product Image */}
      <Box h="200px" bg="gray.50" overflow="hidden" position="relative">
        <Box
          transform={isHovered ? "scale(1.05)" : "scale(1)"}
          transition="transform 0.4s ease"
          h="100%"
        >
          <ProductImage
            src={product.image_url}
            alt={product.name}
            height="200px"
          />
        </Box>

        {/* Quick Add overlay on hover */}
        <Box
          position="absolute"
          bottom={0}
          left={0}
          right={0}
          bg={isOutOfStock ? "blackAlpha.400" : "blackAlpha.700"}
          py={2.5}
          opacity={isHovered && !isOutOfStock ? 1 : 0}
          transform={
            isHovered && !isOutOfStock ? "translateY(0)" : "translateY(100%)"
          }
          transition="all 0.3s ease"
          textAlign="center"
          cursor={isOutOfStock ? "not-allowed" : "pointer"}
          onClick={handleAddToCart}
          _hover={!isOutOfStock ? { bg: "#f97316" } : {}}
        >
          <Text
            fontSize="xs"
            fontWeight="700"
            color="white"
            letterSpacing="0.05em"
          >
            {isOutOfStock ? "OUT OF STOCK" : "ADD TO CART"}
          </Text>
        </Box>
      </Box>

      {/* Product Details */}
      <VStack p={4} align="stretch" gap={2}>
        <Text
          fontSize="xs"
          color="gray.500"
          textTransform="uppercase"
          letterSpacing="0.03em"
        >
          {product.category}
        </Text>

        <Text
          fontSize="sm"
          fontWeight="600"
          color="gray.900"
          lineClamp={2}
          minH="40px"
          cursor="pointer"
          _hover={{ color: "#f97316" }}
          transition="color 0.2s"
        >
          {product.name}
        </Text>

        <HStack gap={2} align="baseline">
          <Text fontSize="lg" fontWeight="700" color="gray.900">
            ₹{product.price.toLocaleString("en-IN")}
          </Text>
          <Text fontSize="sm" color="gray.400" textDecoration="line-through">
            ₹{originalPrice.toLocaleString("en-IN")}
          </Text>
        </HStack>

        {/* Star Rating */}
        {rating && (
          <HStack gap={1} mt={-1}>
            <HStack gap={0.5}>
              {[1, 2, 3, 4, 5].map((s) => (
                <Text key={s} fontSize="xs" color={s <= Math.round(rating.avg) ? "#f59e0b" : "gray.300"}>
                  ★
                </Text>
              ))}
            </HStack>
            <Text fontSize="xs" color="gray.500">({rating.count})</Text>
          </HStack>
        )}
      </VStack>
    </MotionBox>
  );
};

export default ProductCard;
