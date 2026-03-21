/**
 * PromoBanner Component
 * Dual side-by-side promotional banners
 */

import React from "react";
import { Box, SimpleGrid, Text, Flex, Container, Image } from "@chakra-ui/react";
import { motion } from "framer-motion";

const MotionBox = motion.create(Box);

interface BannerProps {
  title: string;
  subtitle: string;
  cta: string;
  bg: string;
  accent: string;
}

const BANNERS: (BannerProps & { image: string })[] = [
  {
    title: "Bike Accessories",
    subtitle: "Guards, sliders, lights & more for every ride",
    cta: "Explore Collection",
    image: "/images/promo_acc.png",
    bg: "linear-gradient(135deg, #1e3a5f 0%, #2d5a87 100%)",
    accent: "#60a5fa",
  },
  {
    title: "Luggage & Touring",
    subtitle: "Top boxes, panniers & saddle bags for long rides",
    cta: "Shop Luggage",
    image: "/images/promo_tour.png",
    bg: "linear-gradient(135deg, #3c1810 0%, #6b2f1a 100%)",
    accent: "#f97316",
  },
];

const PromoBanner: React.FC = () => {
  return (
    <Container maxW="container.xl" py={4}>
      <SimpleGrid columns={{ base: 1, md: 2 }} gap={5}>
        {BANNERS.map((banner, idx) => (
          <MotionBox
            key={banner.title}
            initial={{ opacity: 0, x: idx === 0 ? -20 : 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: idx * 0.15 }}
            bg={banner.bg}
            borderRadius="xl"
            p={{ base: 6, md: 8 }}
            cursor="pointer"
            overflow="hidden"
            position="relative"
            _hover={{ transform: "scale(1.01)" }}
            style={{ transition: "transform 0.3s ease" }}
          >
            <Flex direction="column" gap={3} position="relative" zIndex={2}>
              <Text
                fontSize={{ base: "xl", md: "2xl" }}
                fontWeight="800"
                color="white"
                lineHeight={1.2}
              >
                {banner.title}
              </Text>
              <Text fontSize="sm" color="whiteAlpha.800" maxW="280px">
                {banner.subtitle}
              </Text>
              <Text
                as="span"
                fontSize="sm"
                fontWeight="700"
                color={banner.accent}
                mt={2}
                _hover={{ textDecoration: "underline" }}
              >
                {banner.cta} &rarr;
              </Text>
            </Flex>
            {/* Promo Image */}
            <Box
              position="absolute"
              right="-20px"
              bottom="-20px"
              w="180px"
              h="180px"
              opacity={0.8}
              zIndex={1}
            >
              <Image
                src={banner.image}
                alt={banner.title}
                w="100%"
                h="100%"
                objectFit="contain"
                filter="drop-shadow(0 10px 20px rgba(0,0,0,0.3))"
              />
            </Box>
            {/* Decorative circle */}
            <Box
              position="absolute"
              right="-40px"
              bottom="-40px"
              w="220px"
              h="220px"
              borderRadius="full"
              bg="whiteAlpha.100"
              zIndex={0}
            />
          </MotionBox>
        ))}
      </SimpleGrid>
    </Container>
  );
};

export default PromoBanner;
