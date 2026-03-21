/**
 * ProductDetailPage (PDP)
 * Full product detail with images, pricing, compatibility, and add-to-cart.
 */

import React, { useEffect, useState } from "react";
import {
  Box, Container, Text, VStack, HStack, Button, Badge,
  SimpleGrid, Spinner, Separator,
} from "@chakra-ui/react";
import { useParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useCartStore } from "../store/cartStore";
import SEOHead from "../components/SEOHead";
import Breadcrumbs from "../components/Breadcrumbs";
import ProductImage from "../components/ProductImage";
import { LinkButton } from "../components/LinkButton";

const MotionBox = motion.create(Box);

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000/api";

interface VehicleBrief {
  id: number;
  name: string;
  year: number;
  brand_name: string;
}

interface ProductDetail {
  id: number;
  product_id: string;
  name: string;
  description: string | null;
  price: number;
  quantity_in_stock: number;
  category: string;
  image_url: string | null;
  thumbnail_url: string | null;
  sku: string;
  is_active: boolean;
  compatible_vehicles: VehicleBrief[];
}

const DISCOUNT_PERCENT = 20;
const DISCOUNT_MULTIPLIER = 1.25;

const ProductDetailPage: React.FC = () => {
  const { productId } = useParams<{ productId: string }>();
  const addItem = useCartStore((state) => state.addItem);
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [addedToCart, setAddedToCart] = useState(false);
  const [imageHovered, setImageHovered] = useState(false);

  useEffect(() => {
    if (!productId) return;
    setLoading(true);
    fetch(`${API_BASE_URL}/products/${productId}`)
      .then((res) => {
        if (!res.ok) throw new Error("Product not found");
        return res.json();
      })
      .then((data) => {
        setProduct(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, [productId]);

  if (loading) {
    return (
      <Container maxW="container.xl" py={16} textAlign="center">
        <Spinner size="xl" color="#f97316" />
        <Text mt={4} color="gray.500">Loading product...</Text>
      </Container>
    );
  }

  if (error || !product) {
    return (
      <Container maxW="container.xl" py={16} textAlign="center">
        <Text fontSize="2xl" fontWeight="700" color="gray.700">Product Not Found</Text>
        <Text color="gray.500" mt={2}>This product may no longer be available.</Text>
        <LinkButton to="/" mt={6} colorPalette="orange">Back to Home</LinkButton>
      </Container>
    );
  }

  const originalPrice = Math.round(product.price * DISCOUNT_MULTIPLIER);
  const isOutOfStock = product.quantity_in_stock <= 0;
  const categorySlug = product.category.toLowerCase().replace(/ /g, "-");

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    addItem({
      id: product.id,
      product_id: product.product_id,
      name: product.name,
      price: product.price,
      image_url: product.thumbnail_url || product.image_url || "",
    });
    setAddedToCart(true);
    setTimeout(() => setAddedToCart(false), 2000);
  };

  // JSON-LD Product schema
  const productSchema = {
    "@context": "https://schema.org",
    "@type": "Product",
    "name": product.name,
    "description": product.description || "",
    "image": product.image_url || "",
    "sku": product.sku,
    "category": product.category,
    "offers": {
      "@type": "Offer",
      "priceCurrency": "INR",
      "price": product.price,
      "availability": isOutOfStock
        ? "https://schema.org/OutOfStock"
        : "https://schema.org/InStock",
      "seller": {
        "@type": "Organization",
        "name": "Bikewala",
      },
    },
  };

  return (
    <>
      <SEOHead
        title={product.name}
        description={product.description || `Buy ${product.name} at Bikewala. Genuine motorcycle accessories.`}
        canonical={`/product/${product.id}`}
        ogImage={product.image_url || undefined}
        ogType="product"
        jsonLd={productSchema}
      />

      <Box bg="white" minH="80vh">
        <Container maxW="container.xl" py={4}>
          {/* Breadcrumbs */}
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: product.category, href: `/category/${categorySlug}` },
              { label: product.name },
            ]}
          />

          {/* Main Content */}
          <SimpleGrid columns={{ base: 1, md: 2 }} gap={8} mt={4}>
            {/* Product Image */}
            <Box
              position="relative"
              bg="gray.50"
              borderRadius="xl"
              overflow="hidden"
              border="1px solid"
              borderColor="gray.200"
              onMouseEnter={() => setImageHovered(true)}
              onMouseLeave={() => setImageHovered(false)}
            >
              <Box
                transform={imageHovered ? "scale(1.08)" : "scale(1)"}
                transition="transform 0.5s ease"
              >
                <ProductImage
                  src={product.image_url}
                  alt={product.name}
                  height="420px"
                />
              </Box>

              {/* Discount badge */}
              <Badge
                position="absolute"
                top={4}
                left={4}
                bg="#ef4444"
                color="white"
                fontSize="sm"
                fontWeight="700"
                px={3}
                py={1}
                borderRadius="md"
              >
                -{DISCOUNT_PERCENT}% OFF
              </Badge>

              {isOutOfStock && (
                <Badge
                  position="absolute"
                  top={4}
                  right={4}
                  bg="gray.700"
                  color="white"
                  fontSize="sm"
                  fontWeight="700"
                  px={3}
                  py={1}
                  borderRadius="md"
                >
                  OUT OF STOCK
                </Badge>
              )}
            </Box>

            {/* Product Info */}
            <VStack align="stretch" gap={5}>
              {/* Category */}
              <Link to={`/category/${categorySlug}`} style={{ alignSelf: "flex-start" }}>
                <Badge
                  colorPalette="orange"
                  variant="subtle"
                  fontSize="xs"
                  px={3}
                  py={1}
                  borderRadius="full"
                  cursor="pointer"
                  _hover={{ bg: "orange.100" }}
                >
                  {product.category}
                </Badge>
              </Link>

              {/* Title */}
              <Text fontSize={{ base: "xl", md: "2xl" }} fontWeight="800" color="gray.900" lineHeight="1.3">
                {product.name}
              </Text>

              {/* SKU */}
              <Text fontSize="xs" color="gray.400">
                SKU: {product.sku}
              </Text>

              {/* Price */}
              <HStack gap={3} align="baseline">
                <Text fontSize="3xl" fontWeight="800" color="gray.900">
                  ₹{product.price.toLocaleString("en-IN")}
                </Text>
                <Text fontSize="lg" color="gray.400" textDecoration="line-through">
                  ₹{originalPrice.toLocaleString("en-IN")}
                </Text>
                <Badge colorPalette="green" fontSize="sm" px={2} py={0.5} borderRadius="md">
                  Save ₹{(originalPrice - product.price).toLocaleString("en-IN")}
                </Badge>
              </HStack>

              {/* Stock Status */}
              <HStack gap={2}>
                <Box
                  w="8px"
                  h="8px"
                  borderRadius="full"
                  bg={isOutOfStock ? "red.500" : product.quantity_in_stock <= 5 ? "orange.500" : "green.500"}
                />
                <Text fontSize="sm" color={isOutOfStock ? "red.600" : "green.600"} fontWeight="600">
                  {isOutOfStock
                    ? "Out of Stock"
                    : product.quantity_in_stock <= 5
                    ? `Only ${product.quantity_in_stock} left!`
                    : "In Stock"}
                </Text>
              </HStack>

              {/* Description */}
              {product.description && (
                <Box>
                  <Text fontSize="sm" fontWeight="700" color="gray.700" mb={2}>
                    Description
                  </Text>
                  <Text fontSize="sm" color="gray.600" lineHeight="1.8">
                    {product.description}
                  </Text>
                </Box>
              )}

              <Separator />

              {/* Add to Cart */}
              <VStack gap={3} align="stretch">
                <MotionBox
                  whileTap={{ scale: 0.97 }}
                >
                  <Button
                    size="lg"
                    w="full"
                    bg={addedToCart ? "#16a34a" : "#f97316"}
                    color="white"
                    fontWeight="700"
                    fontSize="md"
                    h="56px"
                    borderRadius="xl"
                    disabled={isOutOfStock}
                    onClick={handleAddToCart}
                    _hover={{ bg: addedToCart ? "#15803d" : "#ea580c" }}
                    transition="all 0.3s"
                  >
                    {isOutOfStock
                      ? "Out of Stock"
                      : addedToCart
                      ? "✓ Added to Cart!"
                      : "Add to Cart"}
                  </Button>
                </MotionBox>

                <LinkButton
                  to="/cart"
                  variant="outline"
                  size="lg"
                  w="full"
                  borderColor="gray.300"
                  fontWeight="600"
                  h="48px"
                  borderRadius="xl"
                  _hover={{ borderColor: "#f97316", color: "#f97316" }}
                >
                  View Cart
                </LinkButton>
              </VStack>

              {/* Trust badges */}
              <SimpleGrid columns={3} gap={3} mt={2}>
                {[
                  { icon: "🔒", text: "Secure Payment" },
                  { icon: "🚚", text: "Free Shipping" },
                  { icon: "↩️", text: "Easy Returns" },
                ].map((badge) => (
                  <VStack
                    key={badge.text}
                    bg="gray.50"
                    p={3}
                    borderRadius="lg"
                    gap={1}
                    border="1px solid"
                    borderColor="gray.100"
                  >
                    <Text fontSize="lg">{badge.icon}</Text>
                    <Text fontSize="2xs" color="gray.600" fontWeight="600" textAlign="center">
                      {badge.text}
                    </Text>
                  </VStack>
                ))}
              </SimpleGrid>
            </VStack>
          </SimpleGrid>

          {/* Compatible Vehicles */}
          {product.compatible_vehicles.length > 0 && (
            <Box mt={12} mb={8}>
              <Text fontSize="xl" fontWeight="700" color="gray.900" mb={4}>
                ✅ Compatible with Your Bike
              </Text>
              <SimpleGrid columns={{ base: 2, sm: 3, md: 4, lg: 6 }} gap={3}>
                {product.compatible_vehicles.map((v) => (
                  <Box
                    key={v.id}
                    bg="gray.50"
                    p={3}
                    borderRadius="lg"
                    border="1px solid"
                    borderColor="gray.200"
                    textAlign="center"
                    _hover={{ borderColor: "#f97316", bg: "orange.50" }}
                    transition="all 0.2s"
                  >
                    <Text fontSize="xs" fontWeight="700" color="gray.800">
                      {v.brand_name}
                    </Text>
                    <Text fontSize="xs" color="gray.600">
                      {v.name} ({v.year})
                    </Text>
                  </Box>
                ))}
              </SimpleGrid>
            </Box>
          )}
        </Container>
      </Box>

      {/* Mobile Sticky Add-to-Cart */}
      <Box
        display={{ base: "block", md: "none" }}
        position="fixed"
        bottom={0}
        left={0}
        right={0}
        bg="white"
        px={4}
        py={3}
        boxShadow="0 -4px 20px rgba(0,0,0,0.1)"
        borderTop="1px solid"
        borderColor="gray.200"
        zIndex={998}
      >
        <HStack justify="space-between" align="center">
          <VStack align="start" gap={0}>
            <Text fontSize="lg" fontWeight="800" color="gray.900">
              ₹{product.price.toLocaleString("en-IN")}
            </Text>
            <Text fontSize="xs" color="gray.400" textDecoration="line-through">
              ₹{originalPrice.toLocaleString("en-IN")}
            </Text>
          </VStack>
          <Button
            bg={addedToCart ? "#16a34a" : "#f97316"}
            color="white"
            fontWeight="700"
            px={8}
            h="44px"
            borderRadius="xl"
            disabled={isOutOfStock}
            onClick={handleAddToCart}
            _hover={{ bg: addedToCart ? "#15803d" : "#ea580c" }}
          >
            {isOutOfStock ? "Out of Stock" : addedToCart ? "✓ Added!" : "Add to Cart"}
          </Button>
        </HStack>
      </Box>
    </>
  );
};

export default ProductDetailPage;
