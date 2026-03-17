/**
 * TrustBadges Component
 * Four trust indicators strip (shipping, support, returns, payment)
 */

import React from "react";
import { Box, SimpleGrid, Text, VStack, Container } from "@chakra-ui/react";

const BADGES = [
  {
    icon: "\u{1F69A}",
    title: "Free Shipping",
    desc: "Free shipping over \u20B93000",
  },
  {
    icon: "\u{1F4DE}",
    title: "10AM - 9PM Support",
    desc: "Call or WhatsApp us anytime",
  },
  {
    icon: "\u{1F4B0}",
    title: "7-Day Returns",
    desc: "100% money back guarantee",
  },
  {
    icon: "\u{1F512}",
    title: "Secure Payment",
    desc: "Razorpay encrypted checkout",
  },
];

const TrustBadges: React.FC = () => {
  return (
    <Box bg="#1a1a2e" py={8}>
      <Container maxW="container.xl">
        <SimpleGrid columns={{ base: 2, md: 4 }} gap={6}>
          {BADGES.map((badge) => (
            <VStack key={badge.title} gap={2} textAlign="center">
              <Text fontSize="2xl">{badge.icon}</Text>
              <Text fontSize="sm" fontWeight="700" color="white">
                {badge.title}
              </Text>
              <Text fontSize="xs" color="whiteAlpha.700">
                {badge.desc}
              </Text>
            </VStack>
          ))}
        </SimpleGrid>
      </Container>
    </Box>
  );
};

export default TrustBadges;
