/**
 * ContactPage
 * Contact information and simple contact form.
 */

import React, { useState } from "react";
import { Box, Container, Text, VStack, HStack, Input, Button, SimpleGrid, Image, Flex } from "@chakra-ui/react";
import SEOHead from "../components/SEOHead";
import Breadcrumbs from "../components/Breadcrumbs";

const CONTACT_INFO = [
  { icon: "📧", label: "Email", value: "support@bikewala.in", href: "mailto:support@bikewala.in" },
  { icon: "📞", label: "Phone", value: "+91-9876543210", href: "tel:+919876543210" },
  { icon: "📍", label: "Address", value: "Bikewala HQ, Sector 18, Gurugram, Haryana 122015", href: undefined },
  { icon: "⏰", label: "Hours", value: "Mon-Sat: 9 AM - 7 PM IST", href: undefined },
];

const ContactPage: React.FC = () => {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (form.name && form.email && form.message) {
      setSubmitted(true);
    }
  };

  return (
    <>
      <SEOHead
        title="Contact Us"
        description="Get in touch with Bikewala for support, queries, or feedback. We're here to help."
        canonical="/contact"
      />

      <Box bg="white" minH="80vh">
        <Box bg="#1a1a2e" position="relative" overflow="hidden">
          <Container maxW="container.md" py={12} position="relative" zIndex={2}>
            <Flex direction={{ base: "column", md: "row" }} align="center" gap={8}>
              <Box flex={1}>
                <Text fontSize={{ base: "3xl", md: "4xl" }} fontWeight="800" color="white">
                  Contact Us
                </Text>
                <Text fontSize="md" color="whiteAlpha.700" mt={2}>
                  Have questions about our products or your order? We're here to help you get back on the road.
                </Text>
              </Box>
              <Box w={{ base: "full", md: "300px" }} h="200px" borderRadius="xl" overflow="hidden" boxShadow="2xl">
                <Image 
                  src="/images/contact_hero.png" 
                  alt="Contact Us" 
                  w="100%" 
                  h="100%" 
                  objectFit="cover" 
                />
              </Box>
            </Flex>
          </Container>
          {/* Background Decorative Element */}
          <Box 
            position="absolute" 
            top="0" 
            right="0" 
            w="40%" 
            h="100%" 
            bg="linear-gradient(270deg, rgba(249, 115, 22, 0.1) 0%, transparent 100%)" 
            zIndex={1} 
          />
        </Box>

        <Container maxW="container.lg" py={8}>
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Contact Us" }]} />

          <SimpleGrid columns={{ base: 1, md: 2 }} gap={10} mt={6}>
            {/* Contact Info */}
            <VStack gap={5} align="stretch">
              <Text fontSize="lg" fontWeight="700" color="gray.900" mb={2}>
                Get in Touch
              </Text>
              {CONTACT_INFO.map((info) => (
                <HStack
                  key={info.label}
                  bg="gray.50"
                  p={4}
                  borderRadius="lg"
                  border="1px solid"
                  borderColor="gray.200"
                  gap={4}
                >
                  <Text fontSize="2xl">{info.icon}</Text>
                  <VStack align="start" gap={0}>
                    <Text fontSize="xs" color="gray.500" fontWeight="600">{info.label}</Text>
                    {info.href ? (
                      <a
                        href={info.href}
                        style={{
                          fontSize: "14px",
                          fontWeight: 600,
                          color: "#1f2937",
                          textDecoration: "none",
                        }}
                      >
                        {info.value}
                      </a>
                    ) : (
                      <Text fontSize="sm" fontWeight="600" color="gray.800">
                        {info.value}
                      </Text>
                    )}
                  </VStack>
                </HStack>
              ))}
            </VStack>

            {/* Contact Form */}
            <Box>
              <Text fontSize="lg" fontWeight="700" color="gray.900" mb={4}>
                Send Us a Message
              </Text>

              {submitted ? (
                <Box
                  bg="green.50"
                  p={8}
                  borderRadius="xl"
                  border="1px solid"
                  borderColor="green.200"
                  textAlign="center"
                >
                  <Text fontSize="3xl" mb={2}>✅</Text>
                  <Text fontWeight="700" color="green.700">Message Sent!</Text>
                  <Text fontSize="sm" color="green.600" mt={1}>
                    We'll get back to you within 24 hours.
                  </Text>
                  <Button
                    mt={4}
                    size="sm"
                    variant="outline"
                    colorPalette="green"
                    onClick={() => {
                      setSubmitted(false);
                      setForm({ name: "", email: "", message: "" });
                    }}
                  >
                    Send Another
                  </Button>
                </Box>
              ) : (
                <VStack as="form" onSubmit={handleSubmit} gap={4} align="stretch">
                  <Box>
                    <Text fontSize="xs" color="gray.500" mb={1} fontWeight="600">Your Name *</Text>
                    <Input
                      placeholder="John Doe"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      bg="gray.50"
                      required
                      _focus={{ borderColor: "#f97316", boxShadow: "0 0 0 1px #f97316" }}
                    />
                  </Box>
                  <Box>
                    <Text fontSize="xs" color="gray.500" mb={1} fontWeight="600">Email *</Text>
                    <Input
                      type="email"
                      placeholder="john@example.com"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      bg="gray.50"
                      required
                      _focus={{ borderColor: "#f97316", boxShadow: "0 0 0 1px #f97316" }}
                    />
                  </Box>
                  <Box>
                    <Text fontSize="xs" color="gray.500" mb={1} fontWeight="600">Message *</Text>
                    <Input
                      as="textarea"
                      placeholder="How can we help you?"
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      bg="gray.50"
                      required
                      minH="120px"
                      py={3}
                      _focus={{ borderColor: "#f97316", boxShadow: "0 0 0 1px #f97316" }}
                    />
                  </Box>
                  <Button
                    type="submit"
                    bg="#f97316"
                    color="white"
                    size="lg"
                    fontWeight="700"
                    borderRadius="xl"
                    _hover={{ bg: "#ea580c" }}
                  >
                    Send Message
                  </Button>
                </VStack>
              )}
            </Box>
          </SimpleGrid>
        </Container>
      </Box>
    </>
  );
};

export default ContactPage;
