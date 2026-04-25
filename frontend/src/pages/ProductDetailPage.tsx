/**
 * ProductDetailPage (PDP)
 * Full product detail with images, pricing, color/size selectors, compatibility, and add-to-cart.
 */

import React, { useEffect, useState } from "react";
import {
  Box, Container, Text, VStack, HStack, Button, Badge,
  SimpleGrid, Spinner, Separator,
} from "@chakra-ui/react";
import { useParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useCartStore } from "../store/cartStore";
import { useUserStore } from "../store/userStore";
import SEOHead from "../components/SEOHead";
import Breadcrumbs from "../components/Breadcrumbs";
import ProductImage from "../components/ProductImage";
import { LinkButton } from "../components/LinkButton";

const MotionBox = motion.create(Box);

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000/api";

interface ReviewData {
  id: number;
  rating: number;
  title: string;
  comment: string | null;
  user_name: string;
  is_verified_purchase?: boolean;
  created_at: string;
}

interface ReviewStats {
  avg_rating: number;
  total_count: number;
  distribution: Record<number, number>;
}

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
  available_colors: string[];
  available_sizes: string[];
  color_images: Record<string, string>;
  compatible_vehicles: VehicleBrief[];
}

const DISCOUNT_PERCENT = 20;
const DISCOUNT_MULTIPLIER = 1.25;

/** Map color names to CSS values for swatches */
const COLOR_SWATCH_MAP: Record<string, string> = {
  "Black": "#1a1a1a",
  "Matte Black": "#2d2d2d",
  "Carbon Black": "#1c1c1c",
  "Gunmetal Grey": "#5a5a5a",
  "Silver": "#c0c0c0",
  "Chrome": "#d4d4d8",
  "Titanium Grey": "#8a8a8a",
  "Red": "#dc2626",
  "Gloss Red": "#ef4444",
  "Orange": "#f97316",
  "Gold": "#d4a017",
  "Blue": "#2563eb",
  "White": "#f5f5f5",
  "Gloss White": "#ffffff",
  "Gloss Black": "#0a0a0a",
  "Yellow": "#eab308",
  "Olive Green": "#556b2f",
  "Grey": "#9ca3af",
  "Smoked": "#4a4a4a",
  "Clear": "#e5e7eb",
  "Dark Tint": "#374151",
  "Iridium": "#6366f1",
};

const getSwatchColor = (name: string): string =>
  COLOR_SWATCH_MAP[name] || "#9ca3af";

const ProductDetailPage: React.FC = () => {
  const { productId } = useParams<{ productId: string }>();
  const addItem = useCartStore((state) => state.addItem);
  const { user, token } = useUserStore();
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [addedToCart, setAddedToCart] = useState(false);
  const [imageHovered, setImageHovered] = useState(false);

  // Color & Size selection state
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [showSelectionHint, setShowSelectionHint] = useState(false);

  // Reviews state
  const [reviews, setReviews] = useState<ReviewData[]>([]);
  const [reviewStats, setReviewStats] = useState<ReviewStats | null>(null);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: "", comment: "" });
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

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
        // Auto-select if only one option
        if (data.available_colors?.length === 1) setSelectedColor(data.available_colors[0]);
        if (data.available_sizes?.length === 1) setSelectedSize(data.available_sizes[0]);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, [productId]);

  // Fetch reviews
  useEffect(() => {
    if (!productId) return;
    fetch(`${API_BASE_URL}/reviews/${productId}`)
      .then((r) => r.json())
      .then((data) => {
        setReviews(data.reviews || []);
        setReviewStats(data.stats || null);
      })
      .catch(() => {});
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

  const hasColors = product.available_colors.length > 0;
  const hasSizes = product.available_sizes.length > 0;
  const needsColorSelection = hasColors && product.available_colors.length > 1 && !selectedColor;
  const needsSizeSelection = hasSizes && product.available_sizes.length > 1 && !selectedSize;
  const canAddToCart = !isOutOfStock && !needsColorSelection && !needsSizeSelection;

  const handleAddToCart = () => {
    if (!canAddToCart) {
      setShowSelectionHint(true);
      return;
    }
    addItem({
      id: product.id,
      product_id: product.product_id,
      name: product.name,
      price: product.price,
      image_url: product.thumbnail_url || product.image_url || "",
      selected_color: selectedColor,
      selected_size: selectedSize,
    });
    setAddedToCart(true);
    setShowSelectionHint(false);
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
                  src={(selectedColor && product.color_images[selectedColor]) || product.image_url}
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

              {/* ===== COLOR SELECTOR ===== */}
              {hasColors && (
                <Box>
                  <HStack mb={2} gap={2}>
                    <Text fontSize="sm" fontWeight="700" color="gray.700">
                      Color
                    </Text>
                    {selectedColor && (
                      <Text fontSize="sm" color="gray.500" fontWeight="500">
                        — {selectedColor}
                      </Text>
                    )}
                  </HStack>
                  <HStack gap={3} flexWrap="wrap">
                    {product.available_colors.map((color) => {
                      const isSelected = selectedColor === color;
                      const swatchColor = getSwatchColor(color);
                      const isLight = ["White", "Gloss White", "Clear", "Silver"].includes(color);
                      return (
                        <Box
                          key={color}
                          as="button"
                          aria-label={`Select color: ${color}`}
                          onClick={() => {
                            setSelectedColor(color);
                            setShowSelectionHint(false);
                          }}
                          w="40px"
                          h="40px"
                          borderRadius="full"
                          bg={swatchColor}
                          border={isSelected ? "3px solid" : "2px solid"}
                          borderColor={isSelected ? "#f97316" : isLight ? "gray.300" : "transparent"}
                          outline={isSelected ? "2px solid #f97316" : "none"}
                          outlineOffset="2px"
                          cursor="pointer"
                          transition="all 0.2s ease"
                          _hover={{
                            transform: "scale(1.15)",
                            boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
                          }}
                          title={color}
                          position="relative"
                        >
                          {isSelected && (
                            <Text
                              position="absolute"
                              top="50%"
                              left="50%"
                              transform="translate(-50%, -50%)"
                              fontSize="sm"
                              fontWeight="800"
                              color={isLight ? "gray.800" : "white"}
                              lineHeight="1"
                            >
                              ✓
                            </Text>
                          )}
                        </Box>
                      );
                    })}
                  </HStack>
                  {showSelectionHint && needsColorSelection && (
                    <Text fontSize="xs" color="red.500" mt={1} fontWeight="600">
                      Please select a color
                    </Text>
                  )}
                </Box>
              )}

              {/* ===== SIZE SELECTOR ===== */}
              {hasSizes && product.available_sizes.length > 1 && (
                <Box>
                  <Text fontSize="sm" fontWeight="700" color="gray.700" mb={2}>
                    Size
                  </Text>
                  <HStack gap={2} flexWrap="wrap">
                    {product.available_sizes.map((size) => {
                      const isSelected = selectedSize === size;
                      return (
                        <Button
                          key={size}
                          size="sm"
                          variant={isSelected ? "solid" : "outline"}
                          bg={isSelected ? "#f97316" : "transparent"}
                          color={isSelected ? "white" : "gray.700"}
                          borderColor={isSelected ? "#f97316" : "gray.300"}
                          borderRadius="lg"
                          fontWeight="600"
                          fontSize="sm"
                          px={5}
                          h="38px"
                          _hover={{
                            bg: isSelected ? "#ea580c" : "orange.50",
                            borderColor: "#f97316",
                          }}
                          transition="all 0.2s ease"
                          onClick={() => {
                            setSelectedSize(size);
                            setShowSelectionHint(false);
                          }}
                        >
                          {size}
                        </Button>
                      );
                    })}
                  </HStack>
                  {showSelectionHint && needsSizeSelection && (
                    <Text fontSize="xs" color="red.500" mt={1} fontWeight="600">
                      Please select a size
                    </Text>
                  )}
                </Box>
              )}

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
                      : (needsColorSelection || needsSizeSelection)
                      ? "Select Options & Add to Cart"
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

          {/* Reviews Section */}
          <Box mt={12} mb={8}>
            <HStack justify="space-between" mb={6} flexWrap="wrap" gap={2}>
              <Text fontSize="xl" fontWeight="700" color="gray.900">
                ⭐ Customer Reviews {reviewStats ? `(${reviewStats.total_count})` : ""}
              </Text>
              {user && token && (
                <Button
                  size="sm"
                  bg="#f97316"
                  color="white"
                  borderRadius="lg"
                  _hover={{ bg: "#ea580c" }}
                  onClick={() => setShowReviewForm(!showReviewForm)}
                >
                  {showReviewForm ? "Cancel" : "Write a Review"}
                </Button>
              )}
            </HStack>

            {/* Rating Summary */}
            {reviewStats && reviewStats.total_count > 0 && (
              <HStack gap={8} mb={6} flexWrap="wrap" align="start">
                <VStack gap={1} align="center" minW="100px">
                  <Text fontSize="4xl" fontWeight="800" color="gray.900">
                    {reviewStats.avg_rating}
                  </Text>
                  <HStack gap={0.5}>
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Text key={s} fontSize="lg" color={s <= Math.round(reviewStats.avg_rating) ? "#f59e0b" : "gray.300"}>
                        ★
                      </Text>
                    ))}
                  </HStack>
                  <Text fontSize="xs" color="gray.500">
                    {reviewStats.total_count} {reviewStats.total_count === 1 ? "review" : "reviews"}
                  </Text>
                </VStack>

                <VStack gap={1} flex={1} maxW="300px" align="stretch">
                  {[5, 4, 3, 2, 1].map((star) => {
                    const count = reviewStats.distribution[star] || 0;
                    const pct = reviewStats.total_count > 0 ? (count / reviewStats.total_count) * 100 : 0;
                    return (
                      <HStack key={star} gap={2}>
                        <Text fontSize="xs" color="gray.600" w="16px">{star}★</Text>
                        <Box flex={1} h="8px" bg="gray.100" borderRadius="full" overflow="hidden">
                          <Box h="100%" bg="#f59e0b" borderRadius="full" w={`${pct}%`} transition="width 0.3s" />
                        </Box>
                        <Text fontSize="xs" color="gray.500" w="24px" textAlign="right">{count}</Text>
                      </HStack>
                    );
                  })}
                </VStack>
              </HStack>
            )}

            {/* Write Review Form */}
            {showReviewForm && (
              <Box bg="gray.50" p={5} borderRadius="xl" border="1px solid" borderColor="gray.200" mb={6}>
                <VStack gap={3} align="stretch">
                  <Box>
                    <Text fontSize="sm" fontWeight="600" color="gray.700" mb={1}>Rating</Text>
                    <HStack gap={1}>
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Box
                          key={s}
                          as="button"
                          onClick={() => setReviewForm({ ...reviewForm, rating: s })}
                          cursor="pointer"
                          _hover={{ transform: "scale(1.2)" }}
                          transition="transform 0.15s"
                        >
                          <Text fontSize="2xl" color={s <= reviewForm.rating ? "#f59e0b" : "gray.300"}>
                            ★
                          </Text>
                        </Box>
                      ))}
                    </HStack>
                  </Box>
                  <Box>
                    <Text fontSize="sm" fontWeight="600" color="gray.700" mb={1}>Title</Text>
                    <input
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        borderRadius: "8px",
                        border: "1px solid #d1d5db",
                        fontSize: "14px",
                        outline: "none",
                      }}
                      placeholder="e.g. Excellent quality!"
                      value={reviewForm.title}
                      onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })}
                    />
                  </Box>
                  <Box>
                    <Text fontSize="sm" fontWeight="600" color="gray.700" mb={1}>Comment (optional)</Text>
                    <textarea
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        borderRadius: "8px",
                        border: "1px solid #d1d5db",
                        fontSize: "14px",
                        resize: "vertical",
                        outline: "none",
                      }}
                      placeholder="Share your experience..."
                      rows={3}
                      value={reviewForm.comment}
                      onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                    />
                  </Box>
                  {reviewError && <Text fontSize="xs" color="red.500">{reviewError}</Text>}
                  <Button
                    size="sm"
                    bg="#f97316"
                    color="white"
                    alignSelf="flex-start"
                    borderRadius="lg"
                    _hover={{ bg: "#ea580c" }}
                    disabled={submittingReview || !reviewForm.title.trim()}
                    onClick={async () => {
                      setSubmittingReview(true);
                      setReviewError(null);
                      try {
                        const res = await fetch(`${API_BASE_URL}/reviews/${productId}`, {
                          method: "POST",
                          headers: {
                            "Content-Type": "application/json",
                            Authorization: `Bearer ${token}`,
                          },
                          body: JSON.stringify(reviewForm),
                        });
                        if (!res.ok) {
                          const err = await res.json();
                          throw new Error(err.detail || "Failed to submit review");
                        }
                        const newReview = await res.json();
                        setReviews((prev) => [newReview, ...prev]);
                        setReviewStats((prev) => prev ? {
                          ...prev,
                          total_count: prev.total_count + 1,
                          avg_rating: Math.round(((prev.avg_rating * prev.total_count) + reviewForm.rating) / (prev.total_count + 1) * 10) / 10,
                          distribution: { ...prev.distribution, [reviewForm.rating]: (prev.distribution[reviewForm.rating] || 0) + 1 },
                        } : null);
                        setShowReviewForm(false);
                        setReviewForm({ rating: 5, title: "", comment: "" });
                      } catch (e: unknown) {
                        setReviewError(e instanceof Error ? e.message : "Failed to submit review");
                      }
                      setSubmittingReview(false);
                    }}
                  >
                    {submittingReview ? "Submitting..." : "Submit Review"}
                  </Button>
                </VStack>
              </Box>
            )}

            {/* Review Cards */}
            {reviews.length === 0 ? (
              <Box bg="gray.50" p={8} borderRadius="xl" textAlign="center" border="1px solid" borderColor="gray.200">
                <Text color="gray.500">No reviews yet. Be the first to review this product!</Text>
              </Box>
            ) : (
              <VStack gap={3} align="stretch">
                {reviews.map((rev) => (
                  <Box key={rev.id} bg="gray.50" p={4} borderRadius="xl" border="1px solid" borderColor="gray.200">
                    <HStack justify="space-between" mb={2}>
                      <HStack gap={3}>
                        {/* Avatar */}
                        <Box
                          w="36px"
                          h="36px"
                          borderRadius="full"
                          bg="linear-gradient(135deg, #f97316 0%, #ea580c 100%)"
                          display="flex"
                          alignItems="center"
                          justifyContent="center"
                          flexShrink={0}
                        >
                          <Text fontSize="sm" fontWeight="800" color="white">
                            {rev.user_name.charAt(0).toUpperCase()}
                          </Text>
                        </Box>
                        <VStack align="start" gap={0}>
                          <HStack gap={1}>
                            {[1, 2, 3, 4, 5].map((s) => (
                              <Text key={s} fontSize="sm" color={s <= rev.rating ? "#f59e0b" : "gray.300"}>★</Text>
                            ))}
                            <Text fontSize="sm" fontWeight="700" color="gray.800" ml={1}>{rev.title}</Text>
                          </HStack>
                          <HStack gap={2}>
                            <Text fontSize="xs" color="gray.500">
                              by {rev.user_name} · {new Date(rev.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                            </Text>
                            {rev.is_verified_purchase && (
                              <Text fontSize="xs" color="#10b981" fontWeight="600">
                                ✓ Verified Purchase
                              </Text>
                            )}
                          </HStack>
                        </VStack>
                      </HStack>
                    </HStack>
                    {rev.comment && <Text fontSize="sm" color="gray.600" lineHeight="1.7" ml="48px">{rev.comment}</Text>}
                  </Box>
                ))}
              </VStack>
            )}
          </Box>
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
