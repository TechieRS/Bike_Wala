/**
 * ProductGrid Component
 * Responsive grid of ProductCards with staggered fade-in-up animation
 * Chakra UI v3 + Framer Motion
 */

import React from "react";
import { SimpleGrid, Box, Text, VStack, Spinner } from "@chakra-ui/react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom";
import { useProductStore } from "../store/productStore";
import ProductCard from "./ProductCard";

const MotionBox = motion.create(Box);

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: "easeOut" },
  },
};

const ProductGrid: React.FC = () => {
  const { filteredProducts, loading, error } = useProductStore();

  if (loading) {
    return (
      <VStack py={16} gap={4}>
        <Spinner size="lg" color="blue.500" />
        <Text color="gray.500" fontSize="sm">
          Loading products...
        </Text>
      </VStack>
    );
  }

  if (error) {
    return (
      <VStack py={16}>
        <Text color="red.500" fontSize="sm">
          {error}
        </Text>
      </VStack>
    );
  }

  if (filteredProducts.length === 0) {
    return (
      <VStack py={16}>
        <Text color="gray.500" fontSize="sm">
          No products found. Select a vehicle to browse parts.
        </Text>
      </VStack>
    );
  }

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible">
      <SimpleGrid columns={{ base: 1, sm: 2, md: 3, lg: 4 }} gap={6}>
        <AnimatePresence>
          {filteredProducts.map((product) => (
            <MotionBox key={product.id} variants={itemVariants}>
              <Link to={`/product/${product.id}`} style={{ textDecoration: "none" }}>
                <ProductCard
                  id={product.id}
                  product_id={product.product_id}
                  name={product.name}
                  description={product.description}
                  price={product.price}
                  image_url={product.image_url}
                  thumbnail_url={product.thumbnail_url}
                  category={product.category}
                  sku={product.sku}
                />
              </Link>
            </MotionBox>
          ))}
        </AnimatePresence>
      </SimpleGrid>
    </motion.div>
  );
};

export default ProductGrid;

