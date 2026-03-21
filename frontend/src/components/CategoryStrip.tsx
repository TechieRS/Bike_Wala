/**
 * CategoryStrip Component
 * Three main category tiles with icons
 */

import React from "react";
import { Box, SimpleGrid, Text, VStack, Container, Image } from "@chakra-ui/react";
import { motion } from "framer-motion";

const MotionBox = motion.create(Box);

const CATEGORIES = [
  {
    title: "Bikes",
    description: "Browse by your motorcycle brand",
    image: "/images/cat_bikes.png",
    color: "#3b82f6",
    bg: "linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)",
    scrollTo: "vehicle-selector",
  },
  {
    title: "Bike Accessories",
    description: "Guards, lights, handlebars & more",
    image: "/images/cat_acc.png",
    color: "#f97316",
    bg: "linear-gradient(135deg, #fff7ed 0%, #ffedd5 100%)",
    scrollTo: "products-section",
  },
  {
    title: "Luggage & Touring",
    description: "Top boxes, panniers & carriers",
    image: "/images/cat_tour.png",
    color: "#22c55e",
    bg: "linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)",
    scrollTo: "products-section",
  },
];

const CategoryStrip: React.FC = () => {
  return (
    <Container maxW="container.xl" py={8}>
      <SimpleGrid columns={{ base: 1, md: 3 }} gap={5}>
        {CATEGORIES.map((cat, idx) => (
          <MotionBox
            key={cat.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: idx * 0.1 }}
            bg={cat.bg}
            borderRadius="xl"
            p={6}
            cursor="pointer"
            border="1px solid"
            borderColor="transparent"
            _hover={{
              borderColor: cat.color,
              transform: "translateY(-2px)",
              boxShadow: `0 8px 24px ${cat.color}20`,
            }}
            style={{ transition: "all 0.3s ease" }}
            onClick={() =>
              document
                .getElementById(cat.scrollTo)
                ?.scrollIntoView({ behavior: "smooth" })
            }
          >
            <VStack align="start" gap={4}>
              <Box
                w="full"
                h="120px"
                borderRadius="lg"
                overflow="hidden"
                position="relative"
              >
                <Image
                  src={cat.image}
                  alt={cat.title}
                  w="100%"
                  h="100%"
                  objectFit="cover"
                  transition="transform 0.5s ease"
                  _groupHover={{ transform: "scale(1.1)" }}
                />
                <Box
                  position="absolute"
                  inset={0}
                  bg="transparent"
                  _groupHover={{ bg: "blackAlpha.200" }}
                  transition="background 0.3s ease"
                />
              </Box>
              <Box>
                <Text fontSize="lg" fontWeight="700" color="gray.900" mb={1}>
                  {cat.title}
                </Text>
                <Text fontSize="sm" color="gray.600">
                  {cat.description}
                </Text>
              </Box>
            </VStack>
          </MotionBox>
        ))}
      </SimpleGrid>
    </Container>
  );
};

export default CategoryStrip;
