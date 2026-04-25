/**
 * HeroCarousel Component
 * Full-width rotating banner showcasing featured bike brands
 * Auto-advances every 5 seconds with manual controls
 */

import React, { useState, useEffect, useCallback } from "react";
import { Box, Flex, Text, Container, HStack, VStack } from "@chakra-ui/react";
import { motion, AnimatePresence } from "framer-motion";

const MotionBox = motion.create(Box);

const SLIDES = [
  {
    brand: "Royal Enfield",
    model: "Himalayan 450",
    tagline: "Adventure Awaits",
    image: "/images/hero_re.png",
    bg: "linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)",
    accent: "#f97316",
  },
  {
    brand: "KTM",
    model: "Duke 390 Gen3",
    tagline: "Ready to Race",
    image: "/images/hero_ktm.png",
    bg: "linear-gradient(135deg, #0f0f0f 0%, #1a1a1a 50%, #2d2d2d 100%)",
    accent: "#fb923c",
  },
  {
    brand: "Yamaha",
    model: "MT-15 V2",
    tagline: "The Dark Side of Japan",
    image: "/images/hero_yamaha.png",
    bg: "linear-gradient(135deg, #0c1445 0%, #1a237e 50%, #283593 100%)",
    accent: "#60a5fa",
  },
  {
    brand: "Honda",
    model: "CB300F",
    tagline: "Born to Perform",
    image: "/images/hero_honda.png",
    bg: "linear-gradient(135deg, #7f1d1d 0%, #991b1b 50%, #b91c1c 100%)",
    accent: "#fca5a5",
  },
  {
    brand: "Bajaj",
    model: "Pulsar NS400Z",
    tagline: "Power Redefined",
    image: "/images/hero_bajaj.png",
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
          py={{ base: 12, md: 0 }}
          h={{ base: "auto", md: "500px" }}
          display="flex"
          alignItems="center"
          position="relative"
          overflow="hidden"
        >
          <Container maxW="container.xl" position="relative" zIndex={2}>
            <Flex
              direction={{ base: "column", md: "row" }}
              align="center"
              justify="space-between"
              gap={8}
            >
              <VStack
                align={{ base: "center", md: "flex-start" }}
                textAlign={{ base: "center", md: "left" }}
                gap={0}
                maxW={{ base: "100%", md: "500px" }}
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
                  px={8}
                  py={4}
                  borderRadius="full"
                  fontWeight="800"
                  fontSize="sm"
                  cursor="pointer"
                  _hover={{ opacity: 0.9, transform: "translateY(-2px)", boxShadow: "xl" }}
                  transition="all 0.2s"
                  onClick={() =>
                    document
                      .getElementById("vehicle-selector")
                      ?.scrollIntoView({ behavior: "smooth" })
                  }
                >
                  Shop Now
                </Flex>
              </VStack>

              {/* Decorative brand visual (no external images needed) */}
              <MotionBox
                initial={{ opacity: 0, x: 50, scale: 0.9 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                transition={{ duration: 0.6, delay: 0.2 }}
                w={{ base: "280px", md: "400px" }}
                h={{ base: "200px", md: "350px" }}
                position="relative"
                display="flex"
                alignItems="center"
                justifyContent="center"
              >
                {/* Large brand icon/text */}
                <Box
                  position="absolute"
                  w="100%"
                  h="100%"
                  borderRadius="3xl"
                  bg="whiteAlpha.50"
                  border="1px solid"
                  borderColor="whiteAlpha.100"
                  display="flex"
                  alignItems="center"
                  justifyContent="center"
                  flexDirection="column"
                  gap={3}
                  backdropFilter="blur(8px)"
                >
                  <Text fontSize={{ base: "6xl", md: "8xl" }} fontWeight="900" color={slide.accent} opacity={0.3} lineHeight={1}>
                    🏍️
                  </Text>
                  <Text fontSize={{ base: "2xl", md: "3xl" }} fontWeight="900" color="whiteAlpha.300" letterSpacing="-0.02em">
                    {slide.brand}
                  </Text>
                  <Box w="60px" h="3px" bg={slide.accent} borderRadius="full" opacity={0.5} />
                </Box>
              </MotionBox>
            </Flex>
          </Container>
          
          {/* Decorative background element */}
          <Box
            position="absolute"
            top="-10%"
            right="-5%"
            w="40%"
            h="120%"
            bg="whiteAlpha.05"
            transform="skewX(-15deg)"
            zIndex={1}
          />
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
