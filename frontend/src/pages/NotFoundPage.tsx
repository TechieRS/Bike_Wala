/**
 * NotFoundPage (404)
 * Branded 404 page with navigation back.
 */

import React from "react";
import { Container, Text, HStack } from "@chakra-ui/react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import SEOHead from "../components/SEOHead";

const MotionDiv = motion.create("div" as const);

const NotFoundPage: React.FC = () => {
  return (
    <>
      <SEOHead title="Page Not Found" description="The page you're looking for doesn't exist." />

      <Container maxW="container.md" py={20} textAlign="center">
        <MotionDiv
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <Text
            fontSize={{ base: "6xl", md: "8xl" }}
            fontWeight="900"
            color="gray.200"
            lineHeight="1"
          >
            404
          </Text>
          <Text fontSize="5xl" mb={4}>🏍️💨</Text>
          <Text fontSize="xl" fontWeight="700" color="gray.800" mb={2}>
            Oops! This Road Doesn't Exist
          </Text>
          <Text fontSize="md" color="gray.500" mb={8} maxW="400px" mx="auto" lineHeight="1.7">
            The page you're looking for might have been moved, deleted,
            or perhaps you took a wrong turn.
          </Text>

          <HStack justify="center" gap={4} flexWrap="wrap">
            <Link to="/">
              <button
                style={{
                  background: "#f97316",
                  color: "white",
                  padding: "12px 28px",
                  borderRadius: "12px",
                  fontWeight: 700,
                  fontSize: "16px",
                  border: "none",
                  cursor: "pointer",
                }}
              >
                Go to Home
              </button>
            </Link>
            <Link to="/category">
              <button
                style={{
                  background: "transparent",
                  color: "#374151",
                  padding: "12px 28px",
                  borderRadius: "12px",
                  fontWeight: 600,
                  fontSize: "16px",
                  border: "1px solid #d1d5db",
                  cursor: "pointer",
                }}
              >
                Browse Products
              </button>
            </Link>
          </HStack>
        </MotionDiv>
      </Container>
    </>
  );
};

export default NotFoundPage;
