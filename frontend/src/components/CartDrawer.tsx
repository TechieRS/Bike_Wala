/**
 * CartDrawer Component
 * Slide-in cart panel from right side
 * Shows cart items with quantity controls and remove button
 */

import React from "react";
import {
  Box,
  Text,
  VStack,
  HStack,
  Button,
  Image,
  Flex,
} from "@chakra-ui/react";
import { useCartStore } from "../store/cartStore";
import CheckoutDialog from "./CheckoutDialog";

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
}

const cartLineKey = (item: { id: number; selected_color?: string | null; selected_size?: string | null }) =>
  `${item.id}-${item.selected_color || ""}-${item.selected_size || ""}`;

const CartDrawer: React.FC<CartDrawerProps> = ({ open, onClose }) => {
  const { items, totalAmount, totalItems, removeItem, updateQuantity } =
    useCartStore();

  if (!open) return null;

  return (
    <Box
      position="fixed"
      top={0}
      left={0}
      right={0}
      bottom={0}
      zIndex={1400}
      onClick={onClose}
    >
      {/* Backdrop */}
      <Box position="absolute" inset={0} bg="blackAlpha.600" />

      {/* Drawer panel */}
      <Box
        position="absolute"
        top={0}
        right={0}
        bottom={0}
        w={{ base: "100%", sm: "400px" }}
        bg="white"
        boxShadow="-8px 0 30px rgba(0,0,0,0.15)"
        display="flex"
        flexDirection="column"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <Flex
          bg="linear-gradient(135deg, #1a1a2e 0%, #0f3460 100%)"
          px={5}
          py={4}
          align="center"
          justify="space-between"
          flexShrink={0}
        >
          <Box>
            <Text fontSize="lg" fontWeight="700" color="white">
              Your Cart
            </Text>
            <Text fontSize="xs" color="whiteAlpha.600">
              {totalItems} {totalItems === 1 ? "item" : "items"}
            </Text>
          </Box>
          <Box
            cursor="pointer"
            onClick={onClose}
            color="whiteAlpha.700"
            _hover={{ color: "white" }}
            fontSize="xl"
            fontWeight="bold"
            px={2}
          >
            &#10005;
          </Box>
        </Flex>

        {/* Cart Items */}
        <Box flex={1} overflowY="auto" px={4} py={3}>
          {items.length === 0 ? (
            <VStack py={16} gap={3}>
              <Text fontSize="4xl">&#128722;</Text>
              <Text color="gray.500" fontSize="sm" fontWeight="500">
                Your cart is empty
              </Text>
              <Text color="gray.400" fontSize="xs">
                Add items to get started
              </Text>
            </VStack>
          ) : (
            <VStack gap={3} align="stretch">
              {items.map((item) => (
                <Box
                  key={cartLineKey(item)}
                  p={3}
                  borderRadius="lg"
                  border="1px solid"
                  borderColor="gray.100"
                  bg="gray.50"
                >
                  <HStack gap={3} align="start">
                    {/* Product image */}
                    {item.image_url ? (
                      <Image
                        src={item.image_url}
                        alt={item.name}
                        w="64px"
                        h="64px"
                        objectFit="cover"
                        borderRadius="md"
                        bg="white"
                        flexShrink={0}
                      />
                    ) : (
                      <Flex
                        w="64px"
                        h="64px"
                        bg="gray.200"
                        borderRadius="md"
                        align="center"
                        justify="center"
                        flexShrink={0}
                      >
                        <svg
                          width="32"
                          height="32"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          className="text-gray-400"
                        >
                          <rect
                            x="3"
                            y="3"
                            width="18"
                            height="18"
                            rx="2"
                            ry="2"
                          />
                          <circle cx="8.5" cy="8.5" r="1.5" />
                          <path d="M21 15l-5-5L5 21" />
                        </svg>
                      </Flex>
                    )}

                    {/* Product info */}
                    <Box flex={1} minW={0}>
                      <Text
                        fontSize="sm"
                        fontWeight="600"
                        color="gray.800"
                        lineClamp={2}
                      >
                        {item.name}
                      </Text>
                      <Text
                        fontSize="sm"
                        fontWeight="700"
                        color="gray.900"
                        mt={1}
                      >
                        ₹{item.price.toLocaleString("en-IN")}
                      </Text>

                      {/* Quantity controls */}
                      <HStack mt={2} gap={0}>
                        <Button
                          size="xs"
                          variant="outline"
                          borderRadius="md"
                          onClick={() =>
                            updateQuantity(item.id, item.quantity - 1, item.selected_color, item.selected_size)
                          }
                          px={2}
                          minW="28px"
                        >
                          &#8722;
                        </Button>
                        <Text
                          fontSize="sm"
                          fontWeight="600"
                          px={3}
                          minW="32px"
                          textAlign="center"
                        >
                          {item.quantity}
                        </Text>
                        <Button
                          size="xs"
                          variant="outline"
                          borderRadius="md"
                          onClick={() =>
                            updateQuantity(item.id, item.quantity + 1, item.selected_color, item.selected_size)
                          }
                          px={2}
                          minW="28px"
                        >
                          +
                        </Button>
                      </HStack>
                    </Box>

                    {/* Remove button */}
                    <Box
                      cursor="pointer"
                      onClick={() => removeItem(item.id, item.selected_color, item.selected_size)}
                      color="gray.400"
                      _hover={{ color: "red.500" }}
                      fontSize="sm"
                      mt={1}
                      flexShrink={0}
                    >
                      &#128465;
                    </Box>
                  </HStack>

                  {/* Line total */}
                  <Text fontSize="xs" color="gray.500" textAlign="right" mt={2}>
                    Subtotal: ₹
                    {(item.price * item.quantity).toLocaleString("en-IN")}
                  </Text>
                </Box>
              ))}
            </VStack>
          )}
        </Box>

        {/* Footer with total + checkout */}
        {items.length > 0 && (
          <Box
            px={4}
            py={4}
            borderTop="1px solid"
            borderColor="gray.200"
            bg="white"
            flexShrink={0}
          >
            <HStack justify="space-between" mb={3}>
              <Text fontSize="sm" color="gray.600" fontWeight="500">
                Total
              </Text>
              <Text fontSize="xl" fontWeight="800" color="gray.900">
                ₹{totalAmount.toLocaleString("en-IN")}
              </Text>
            </HStack>
            <CheckoutDialog />
          </Box>
        )}
      </Box>
    </Box>
  );
};

export default CartDrawer;
