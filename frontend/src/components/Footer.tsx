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
import { Link } from "react-router-dom";

const PRODUCT_LINKS = [
  { label: "All Products", to: "/category" },
  { label: "Crash Guards", to: "/category/crash-guard" },
  { label: "Fog Lights", to: "/category/fog-lights" },
  { label: "Top Box", to: "/category/top-box" },
  { label: "Engine Guard", to: "/category/engine-guard" },
];

const RESOURCE_LINKS = [
  { label: "About Us", to: "/about" },
  { label: "Contact Us", to: "/contact" },
];

const POLICY_LINKS = [
  { label: "Privacy Policy", to: "/privacy-policy" },
  { label: "Terms & Conditions", to: "/terms" },
  { label: "Returns & Refunds", to: "/returns-policy" },
  { label: "Shipping Policy", to: "/shipping-policy" },
];

const FooterLinkColumn: React.FC<{
  title: string;
  links: { label: string; to: string }[];
}> = ({ title, links }) => (
  <VStack align="start" gap={2}>
    <Text
      fontSize="sm"
      fontWeight="700"
      color="white"
      mb={1}
      textTransform="uppercase"
      letterSpacing="0.05em"
    >
      {title}
    </Text>
    {links.map((link) => (
      <Link key={link.label} to={link.to} style={{ textDecoration: "none" }}>
        <Text
          fontSize="sm"
          color="whiteAlpha.600"
          cursor="pointer"
          _hover={{ color: "#f97316" }}
          transition="color 0.2s"
        >
          {link.label}
        </Text>
      </Link>
    ))}
  </VStack>
);

const Footer: React.FC = () => {
  return (
    <Box bg="#121225" pt={12} pb={6}>
      <Container maxW="container.xl">
        <SimpleGrid columns={{ base: 1, sm: 2, md: 4 }} gap={8} mb={8}>
          {/* About */}
          <VStack align="start" gap={3}>
            <Link to="/" style={{ textDecoration: "none" }}>
              <Text fontSize="xl" fontWeight="800" color="white">
                Bike
                <Text as="span" color="#f97316">
                  wala
                </Text>
              </Text>
            </Link>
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
          <FooterLinkColumn title="Our Products" links={PRODUCT_LINKS} />

          {/* Resources */}
          <FooterLinkColumn title="Resources" links={RESOURCE_LINKS} />

          {/* Policies */}
          <FooterLinkColumn title="Policies" links={POLICY_LINKS} />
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
