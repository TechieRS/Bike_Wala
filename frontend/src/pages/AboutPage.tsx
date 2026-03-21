/**
 * AboutPage
 * Brand story, mission, and trust signals.
 */

import React from "react";
import { Box, Container, Text, SimpleGrid } from "@chakra-ui/react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import SEOHead from "../components/SEOHead";
import Breadcrumbs from "../components/Breadcrumbs";

const MotionBox = motion.create(Box);

const STATS = [
  { number: "50,000+", label: "Happy Riders" },
  { number: "1,200+", label: "Products" },
  { number: "300+", label: "Bike Models" },
  { number: "4.8★", label: "Customer Rating" },
];

const VALUES = [
  {
    icon: "🔧",
    title: "Genuine Parts Only",
    desc: "Every product is sourced directly from authorized manufacturers and verified for quality.",
  },
  {
    icon: "🏍️",
    title: "Fitment Guaranteed",
    desc: "Our compatibility engine ensures you get parts that fit your exact bike model and year.",
  },
  {
    icon: "🚚",
    title: "Fast & Free Shipping",
    desc: "Free shipping on orders above ₹999. Most orders delivered within 3-5 business days.",
  },
  {
    icon: "↩️",
    title: "Easy Returns",
    desc: "Not satisfied? Return within 7 days for a full refund. No questions asked.",
  },
  {
    icon: "🛡️",
    title: "Secure Payments",
    desc: "All payments are processed through Razorpay's bank-grade security infrastructure.",
  },
  {
    icon: "📞",
    title: "Expert Support",
    desc: "Our team of bike enthusiasts is available to help you choose the right accessories.",
  },
];

const AboutPage: React.FC = () => {
  return (
    <>
      <SEOHead
        title="About Us"
        description="Bikewala — India's trusted destination for genuine motorcycle accessories. Quality parts for every ride."
        canonical="/about"
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "Organization",
          "name": "Bikewala",
          "url": "https://bikewala.in",
          "description": "India's trusted destination for genuine motorcycle accessories.",
          "contactPoint": {
            "@type": "ContactPoint",
            "telephone": "+91-9876543210",
            "contactType": "customer service",
            "areaServed": "IN",
          },
        }}
      />

      <Box bg="white" minH="80vh">
        {/* Hero */}
        <Box
          bg="linear-gradient(135deg, #1a1a2e 0%, #0f3460 100%)"
          py={{ base: 14, md: 20 }}
          textAlign="center"
        >
          <Container maxW="container.md">
            <Text fontSize={{ base: "3xl", md: "4xl" }} fontWeight="800" color="white" mb={4}>
              India's Trusted Motorcycle{" "}
              <Text as="span" color="#f97316">Accessories</Text> Store
            </Text>
            <Text fontSize="md" color="whiteAlpha.700" lineHeight="1.8" maxW="500px" mx="auto">
              We're on a mission to make every ride safer, more comfortable, and more stylish.
              Genuine parts, perfect fitment, delivered to your doorstep.
            </Text>
          </Container>
        </Box>

        {/* Stats */}
        <Container maxW="container.xl" py={10}>
          <SimpleGrid columns={{ base: 2, md: 4 }} gap={6}>
            {STATS.map((stat, idx) => (
              <MotionBox
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: idx * 0.1 }}
                textAlign="center"
                py={6}
              >
                <Text fontSize="3xl" fontWeight="800" color="#f97316">
                  {stat.number}
                </Text>
                <Text fontSize="sm" color="gray.500" fontWeight="600">
                  {stat.label}
                </Text>
              </MotionBox>
            ))}
          </SimpleGrid>
        </Container>

        {/* Why Bikewala */}
        <Box bg="gray.50" py={12}>
          <Container maxW="container.xl">
            <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "About Us" }]} />

            <Text fontSize="2xl" fontWeight="800" color="gray.900" textAlign="center" mb={8} mt={4}>
              Why Riders Choose Bikewala
            </Text>

            <SimpleGrid columns={{ base: 1, sm: 2, lg: 3 }} gap={6}>
              {VALUES.map((value, idx) => (
                <MotionBox
                  key={value.title}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: idx * 0.08 }}
                  bg="white"
                  p={6}
                  borderRadius="xl"
                  border="1px solid"
                  borderColor="gray.200"
                  _hover={{ borderColor: "#f97316", boxShadow: "0 4px 20px rgba(249,115,22,0.1)" }}
                >
                  <Text fontSize="2xl" mb={3}>{value.icon}</Text>
                  <Text fontSize="md" fontWeight="700" color="gray.900" mb={2}>
                    {value.title}
                  </Text>
                  <Text fontSize="sm" color="gray.600" lineHeight="1.7">
                    {value.desc}
                  </Text>
                </MotionBox>
              ))}
            </SimpleGrid>
          </Container>
        </Box>

        {/* CTA */}
        <Container maxW="container.md" py={12} textAlign="center">
          <Text fontSize="xl" fontWeight="700" color="gray.800" mb={4}>
            Ready to gear up your ride?
          </Text>
          <Link to="/category" style={{ textDecoration: "none" }}>
            <Box
              display="inline-block"
              bg="#f97316"
              color="white"
              px={8}
              py={3}
              borderRadius="xl"
              fontWeight="700"
              _hover={{ bg: "#ea580c" }}
              cursor="pointer"
            >
              Browse Products →
            </Box>
          </Link>
        </Container>
      </Box>
    </>
  );
};

export default AboutPage;
