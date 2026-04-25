/**
 * CartPage
 * Dedicated full-page cart with item list, order summary, and CTAs.
 */

import React from "react";
import {
  Box, Container, Text, VStack, HStack, Button, Badge,
  SimpleGrid, Separator,
} from "@chakra-ui/react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useCartStore } from "../store/cartStore";
import SEOHead from "../components/SEOHead";
import Breadcrumbs from "../components/Breadcrumbs";
import ProductImage from "../components/ProductImage";
import { LinkButton } from "../components/LinkButton";
import { useStockCheck } from "../hooks/useStockCheck";

const MotionBox = motion.create(Box);
const cartLineKey = (item: { id: number; selected_color?: string | null; selected_size?: string | null }) =>
  `${item.id}-${item.selected_color || ""}-${item.selected_size || ""}`;

const CartPage: React.FC = () => {
  const { items, totalItems, totalAmount, removeItem, updateQuantity, clearCart } =
    useCartStore();
  const { stockMap, hasStockIssues } = useStockCheck(items);

  if (items.length === 0) {
    return (
      <>
        <SEOHead title="Cart" description="Your shopping cart is empty." canonical="/cart" />
        <Container maxW="container.xl" py={16} textAlign="center">
          <MotionBox
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4 }}
          >
            <Text fontSize="6xl" mb={4}>🛒</Text>
            <Text fontSize="2xl" fontWeight="800" color="gray.800">
              Your Cart is Empty
            </Text>
            <Text color="gray.500" mt={2} mb={6}>
              Looks like you haven't added any accessories yet.
            </Text>
            <LinkButton to="/category" colorPalette="orange" size="lg" fontWeight="700" borderRadius="xl">
              Browse Products
            </LinkButton>
          </MotionBox>
        </Container>
      </>
    );
  }

  const SHIPPING_THRESHOLD = 999;
  const shippingFree = totalAmount >= SHIPPING_THRESHOLD;
  const estimatedShipping = shippingFree ? 0 : 79;

  return (
    <>
      <SEOHead title="Cart" description="Review items in your cart." canonical="/cart" />

      <Box bg="white" minH="80vh">
        <Container maxW="container.xl" py={6}>
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Cart" }]} />

          <Text fontSize="2xl" fontWeight="800" color="gray.900" mb={6}>
            Shopping Cart ({totalItems} {totalItems === 1 ? "item" : "items"})
          </Text>

          <SimpleGrid columns={{ base: 1, lg: 3 }} gap={8}>
            {/* Cart Items */}
            <Box gridColumn={{ lg: "span 2" }}>
              <VStack gap={0} align="stretch">
                {items.map((item, idx) => (
                  <React.Fragment key={cartLineKey(item)}>
                    <MotionBox
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.2, delay: idx * 0.05 }}
                    >
                      <HStack gap={4} py={4} align="start">
                        {/* Image */}
                        <Box
                          w="100px"
                          h="100px"
                          borderRadius="lg"
                          overflow="hidden"
                          bg="gray.50"
                          flexShrink={0}
                          border="1px solid"
                          borderColor="gray.200"
                        >
                          <ProductImage
                            src={item.image_url}
                            alt={item.name}
                            height="100px"
                          />
                        </Box>

                        {/* Info */}
                        <VStack align="start" flex={1} gap={1}>
                          <Link to={`/product/${item.id}`}>
                            <Text
                              fontSize="sm"
                              fontWeight="600"
                              color="gray.800"
                              _hover={{ color: "#f97316" }}
                              transition="color 0.2s"
                            >
                              {item.name}
                            </Text>
                          </Link>

                          {/* Variant badges */}
                          {(item.selected_color || item.selected_size) && (
                            <HStack gap={2} flexWrap="wrap">
                              {item.selected_color && (
                                <Badge
                                  fontSize="2xs"
                                  px={2}
                                  py={0.5}
                                  borderRadius="full"
                                  colorPalette="gray"
                                  variant="subtle"
                                >
                                  {item.selected_color}
                                </Badge>
                              )}
                              {item.selected_size && (
                                <Badge
                                  fontSize="2xs"
                                  px={2}
                                  py={0.5}
                                  borderRadius="full"
                                  colorPalette="orange"
                                  variant="subtle"
                                >
                                  {item.selected_size}
                                </Badge>
                              )}
                            </HStack>
                          )}
                          <Text fontSize="md" fontWeight="700" color="gray.900">
                            ₹{item.price.toLocaleString("en-IN")}
                          </Text>

                          {/* Quantity controls */}
                          <HStack gap={2} mt={1}>
                            <Button
                              size="xs"
                              variant="outline"
                              onClick={() => updateQuantity(item.id, item.quantity - 1, item.selected_color, item.selected_size)}
                              borderRadius="full"
                              w="28px"
                              h="28px"
                              minW="28px"
                            >
                              −
                            </Button>
                            <Text fontSize="sm" fontWeight="700" minW="24px" textAlign="center">
                              {item.quantity}
                            </Text>
                            <Button
                              size="xs"
                              variant="outline"
                              onClick={() => updateQuantity(item.id, item.quantity + 1, item.selected_color, item.selected_size)}
                              borderRadius="full"
                              w="28px"
                              h="28px"
                              minW="28px"
                            >
                              +
                            </Button>
                            <Button
                              size="xs"
                              variant="ghost"
                              color="red.500"
                              onClick={() => removeItem(item.id, item.selected_color, item.selected_size)}
                              fontSize="xs"
                              ml={2}
                            >
                              Remove
                            </Button>
                          </HStack>

                          {/* Stock warning */}
                          {stockMap[item.id]?.warning && (
                            <Badge
                              colorPalette={stockMap[item.id].isOutOfStock ? "red" : stockMap[item.id].exceeds ? "red" : "orange"}
                              fontSize="2xs"
                              px={2}
                              py={0.5}
                              borderRadius="full"
                            >
                              ⚠ {stockMap[item.id].warning}
                            </Badge>
                          )}
                        </VStack>

                        {/* Line total */}
                        <Text fontSize="md" fontWeight="700" color="gray.900" flexShrink={0}>
                          ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                        </Text>
                      </HStack>
                    </MotionBox>
                    {idx < items.length - 1 && <Separator />}
                  </React.Fragment>
                ))}
              </VStack>

              <HStack justify="space-between" mt={6}>
                <LinkButton to="/category" variant="outline" size="sm" borderRadius="full">
                  ← Continue Shopping
                </LinkButton>
                <Button
                  variant="ghost"
                  size="sm"
                  color="red.500"
                  onClick={clearCart}
                  borderRadius="full"
                >
                  Clear Cart
                </Button>
              </HStack>
            </Box>

            {/* Order Summary */}
            <Box>
              <Box
                bg="gray.50"
                p={6}
                borderRadius="xl"
                border="1px solid"
                borderColor="gray.200"
                position="sticky"
                top="140px"
              >
                <Text fontSize="lg" fontWeight="700" color="gray.900" mb={4}>
                  Order Summary
                </Text>

                <VStack gap={3} align="stretch">
                  <HStack justify="space-between">
                    <Text fontSize="sm" color="gray.600">Subtotal ({totalItems} items)</Text>
                    <Text fontSize="sm" fontWeight="600">₹{totalAmount.toLocaleString("en-IN")}</Text>
                  </HStack>

                  <HStack justify="space-between">
                    <Text fontSize="sm" color="gray.600">Shipping</Text>
                    <Text fontSize="sm" fontWeight="600" color={shippingFree ? "green.600" : "gray.800"}>
                      {shippingFree ? "FREE" : `₹${estimatedShipping}`}
                    </Text>
                  </HStack>

                  {!shippingFree && (
                    <Text fontSize="xs" color="orange.600" fontWeight="500">
                      Add ₹{(SHIPPING_THRESHOLD - totalAmount).toLocaleString("en-IN")} more for free shipping!
                    </Text>
                  )}

                  <Separator />

                  <HStack justify="space-between">
                    <Text fontSize="md" fontWeight="700" color="gray.900">Total</Text>
                    <Text fontSize="xl" fontWeight="800" color="gray.900">
                      ₹{(totalAmount + estimatedShipping).toLocaleString("en-IN")}
                    </Text>
                  </HStack>
                </VStack>

                <LinkButton
                  to="/checkout"
                  w="full"
                  mt={6}
                  bg={hasStockIssues ? "gray.400" : "#f97316"}
                  color="white"
                  size="lg"
                  fontWeight="700"
                  borderRadius="xl"
                  h="52px"
                  _hover={{ bg: hasStockIssues ? "gray.400" : "#ea580c" }}
                  pointerEvents={hasStockIssues ? "none" : "auto"}
                  opacity={hasStockIssues ? 0.7 : 1}
                >
                  {hasStockIssues ? "Fix Stock Issues" : "Proceed to Checkout"}
                </LinkButton>

                {/* Trust */}
                <HStack justify="center" mt={4} gap={4}>
                  {["🔒 Secure", "🚚 Fast", "↩️ Returns"].map((t) => (
                    <Text key={t} fontSize="2xs" color="gray.500">{t}</Text>
                  ))}
                </HStack>
              </Box>
            </Box>
          </SimpleGrid>
        </Container>
      </Box>
    </>
  );
};

export default CartPage;
