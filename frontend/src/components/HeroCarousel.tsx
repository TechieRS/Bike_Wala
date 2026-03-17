/**
 * HeroCarousel Component
 * Full-width rotating banner showcasing featured bike brands
 * Auto-advances every 5 seconds with manual controls
 */

import React, { useState, useEffect, useCallback } from "react";
import { Box, Flex, Text, Container, HStack } from "@chakra-ui/react";
import { motion, AnimatePresence } from "framer-motion";

const MotionBox = motion.create(Box);

const SLIDES = [
  {
    brand: "Royal Enfield",
    model: "Himalayan 450",
    tagline: "Adventure Awaits",
    bg: "linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)",
    accent: "#f97316",
  },
  {
    brand: "KTM",
    model: "Duke 390 Gen3",
    tagline: "Ready to Race",
    bg: "linear-gradient(135deg, #0f0f0f 0%, #1a1a1a 50%, #2d2d2d 100%)",
    accent: "#fb923c",
  },
  {
    brand: "Yamaha",
    model: "MT-15 V2",
    tagline: "The Dark Side of Japan",
    bg: "linear-gradient(135deg, #0c1445 0%, #1a237e 50%, #283593 100%)",
    accent: "#60a5fa",
  },
  {
    brand: "Honda",
    model: "CB300F",
    tagline: "Born to Perform",
    bg: "linear-gradient(135deg, #7f1d1d 0%, #991b1b 50%, #b91c1c 100%)",
    accent: "#fca5a5",
  },
  {
    brand: "Bajaj",
    model: "Pulsar NS400Z",
    tagline: "Power Redefined",
    bg: "linear-gradient(135deg, #14532d 0%, #166534 50%, #15803d 100%)",
    accent: "#86efac",
  },
];

const HeroCarousel: React.FC = () => {
  const [current, setCurrent] = useState(0);

  const nextSlide = useCallback(() => {
    setCurrent((prev) => (prev + 1) % SLIDES.length);
  }, []);

  const prevSlide = useCallback(() => {
    setCurrent((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
  }, []);

  useEffect(() => {
    const timer = setInterval(nextSlide, 5000);
    return () => clearInterval(timer);
  }, [nextSlide]);

  const slide = SLIDES[current];

  return (
    <Box position="relative" overflow="hidden">
      <AnimatePresence mode="wait">
        <MotionBox
          key={current}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
          bg={slide.bg}
          py={{ base: 12, md: 20 }}
        >
          <Container maxW="container.xl">
            <Flex
              direction="column"
              align={{ base: "center", md: "flex-start" }}
              textAlign={{ base: "center", md: "left" }}
            >
              <Text
                fontSize="xs"
                fontWeight="700"
                color={slide.accent}
                textTransform="uppercase"
                letterSpacing="0.15em"
                mb={2}
              >
                {slide.brand}
              </Text>
              <Text
                fontSize={{ base: "3xl", md: "5xl" }}
                fontWeight="800"
                color="white"
                lineHeight={1.1}
                mb={3}
              >
                {slide.model}
              </Text>
              <Text
                fontSize={{ base: "md", md: "lg" }}
                color="whiteAlpha.800"
                mb={6}
              >
                {slide.tagline}
              </Text>
              <Flex
                as="button"
                bg={slide.accent}
                color={
                  slide.accent === "#fca5a5" || slide.accent === "#86efac"
                    ? "#1a1a2e"
                    : "white"
                }
                px={6}
                py={3}
                borderRadius="md"
                fontWeight="700"
                fontSize="sm"
                cursor="pointer"
                _hover={{ opacity: 0.9, transform: "translateY(-1px)" }}
                transition="all 0.2s"
                onClick={() =>
                  document
                    .getElementById("vehicle-selector")
                    ?.scrollIntoView({ behavior: "smooth" })
                }
              >
                Shop Now
              </Flex>
            </Flex>
          </Container>
        </MotionBox>
      </AnimatePresence>

      {/* Navigation Arrows */}
      <Flex
        position="absolute"
        top="50%"
        left={0}
        right={0}
        transform="translateY(-50%)"
        justify="space-between"
        px={4}
        pointerEvents="none"
      >
        <Box
          as="button"
          onClick={prevSlide}
          bg="blackAlpha.500"
          color="white"
          w="40px"
          h="40px"
          borderRadius="full"
          display="flex"
          alignItems="center"
          justifyContent="center"
          cursor="pointer"
          pointerEvents="auto"
          _hover={{ bg: "blackAlpha.700" }}
          transition="background 0.2s"
          fontSize="lg"
          fontWeight="bold"
        >
          &#8249;
        </Box>
        <Box
          as="button"
          onClick={nextSlide}
          bg="blackAlpha.500"
          color="white"
          w="40px"
          h="40px"
          borderRadius="full"
          display="flex"
          alignItems="center"
          justifyContent="center"
          cursor="pointer"
          pointerEvents="auto"
          _hover={{ bg: "blackAlpha.700" }}
          transition="background 0.2s"
          fontSize="lg"
          fontWeight="bold"
        >
          &#8250;
        </Box>
      </Flex>

      {/* Dots */}
      <HStack
        position="absolute"
        bottom={4}
        left="50%"
        transform="translateX(-50%)"
        gap={2}
      >
        {SLIDES.map((_, idx) => (
          <Box
            key={idx}
            as="button"
            w={current === idx ? "24px" : "8px"}
            h="8px"
            borderRadius="full"
            bg={current === idx ? "#f97316" : "whiteAlpha.500"}
            cursor="pointer"
            onClick={() => setCurrent(idx)}
            transition="all 0.3s"
          />
        ))}
      </HStack>
    </Box>
  );
};

export default HeroCarousel;
