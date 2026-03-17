/**
 * Footer Component
 * Multi-column dark footer with links, social, and copyright
 */

import React from "react";
import {
  Box,
  Container,
  SimpleGrid,
  Text,
  VStack,
  HStack,
  Separator,
} from "@chakra-ui/react";

const Footer: React.FC = () => {
  return (
    <Box bg="#121225" pt={12} pb={6}>
      <Container maxW="container.xl">
        <SimpleGrid columns={{ base: 1, sm: 2, md: 4 }} gap={8} mb={8}>
          {/* About */}
          <VStack align="start" gap={3}>
            <Text fontSize="xl" fontWeight="800" color="white">
              Bike
              <Text as="span" color="#f97316">
                wala
              </Text>
            </Text>
            <Text fontSize="sm" color="whiteAlpha.700" lineHeight="1.7">
              India's trusted destination for genuine motorcycle accessories.
              Quality parts for every ride, backed by expert support.
            </Text>
            <HStack gap={3} mt={2}>
              {["FB", "IG", "YT", "X"].map((social) => (
                <Box
                  key={social}
                  w="32px"
                  h="32px"
                  borderRadius="full"
                  bg="whiteAlpha.100"
                  display="flex"
                  alignItems="center"
                  justifyContent="center"
                  cursor="pointer"
                  _hover={{ bg: "#f97316" }}
                  transition="background 0.2s"
                >
                  <Text fontSize="xs" fontWeight="700" color="white">
                    {social}
                  </Text>
                </Box>
              ))}
            </HStack>
          </VStack>

          {/* Products */}
          <VStack align="start" gap={2}>
            <Text
              fontSize="sm"
              fontWeight="700"
              color="white"
              mb={1}
              textTransform="uppercase"
              letterSpacing="0.05em"
            >
              Our Products
            </Text>
            {[
              "Bikes",
              "Bike Accessories",
              "Luggage & Touring",
              "Crash Guards",
              "Fog Lights",
            ].map((item) => (
              <Text
                key={item}
                fontSize="sm"
                color="whiteAlpha.600"
                cursor="pointer"
                _hover={{ color: "#f97316" }}
                transition="color 0.2s"
              >
                {item}
              </Text>
            ))}
          </VStack>

          {/* Resources */}
          <VStack align="start" gap={2}>
            <Text
              fontSize="sm"
              fontWeight="700"
              color="white"
              mb={1}
              textTransform="uppercase"
              letterSpacing="0.05em"
            >
              Resources
            </Text>
            {["About Us", "Contact Us", "FAQs", "Blogs", "Dealer Locator"].map(
              (item) => (
                <Text
                  key={item}
                  fontSize="sm"
                  color="whiteAlpha.600"
                  cursor="pointer"
                  _hover={{ color: "#f97316" }}
                  transition="color 0.2s"
                >
                  {item}
                </Text>
              ),
            )}
          </VStack>

          {/* Policies */}
          <VStack align="start" gap={2}>
            <Text
              fontSize="sm"
              fontWeight="700"
              color="white"
              mb={1}
              textTransform="uppercase"
              letterSpacing="0.05em"
            >
              Policies
            </Text>
            {[
              "Privacy Policy",
              "Terms & Conditions",
              "Returns & Refunds",
              "Shipping Policy",
              "Cancellation Policy",
            ].map((item) => (
              <Text
                key={item}
                fontSize="sm"
                color="whiteAlpha.600"
                cursor="pointer"
                _hover={{ color: "#f97316" }}
                transition="color 0.2s"
              >
                {item}
              </Text>
            ))}
          </VStack>
        </SimpleGrid>

        <Separator borderColor="whiteAlpha.100" />

        <Text fontSize="xs" color="whiteAlpha.500" textAlign="center" mt={6}>
          &copy; 2026 Bikewala. All Rights Reserved. Made in India.
        </Text>
      </Container>
    </Box>
  );
};

export default Footer;
