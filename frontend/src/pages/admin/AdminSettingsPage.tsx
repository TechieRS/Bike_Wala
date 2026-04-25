/**
 * AdminSettingsPage
 * Store configuration, environment info, and admin account details.
 */

import React from "react";
import {
  Box,
  Text,
  VStack,
  HStack,
  SimpleGrid,
  Badge,
} from "@chakra-ui/react";
import { useUserStore } from "../../store/userStore";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000/api";

const AdminSettingsPage: React.FC = () => {
  const { user } = useUserStore();

  const isDemo = !import.meta.env.VITE_RAZORPAY_KEY_ID || import.meta.env.VITE_RAZORPAY_KEY_ID?.startsWith("rzp_test");
  const isDev = import.meta.env.DEV;

  return (
    <Box>
      {/* Header */}
      <Box mb={8}>
        <Text fontSize="2xl" fontWeight="800" color="white" mb={1}>
          Settings
        </Text>
        <Text fontSize="sm" color="whiteAlpha.500">
          Store configuration and system information
        </Text>
      </Box>

      <SimpleGrid columns={{ base: 1, lg: 2 }} gap={6}>
        {/* Store Information */}
        <Box
          bg="rgba(255,255,255,0.04)"
          border="1px solid rgba(255,255,255,0.08)"
          borderRadius="2xl"
          p={6}
        >
          <HStack gap={3} mb={5}>
            <Text fontSize="xl">🏪</Text>
            <Text fontSize="lg" fontWeight="700" color="white">Store Information</Text>
          </HStack>
          <VStack align="stretch" gap={4}>
            <Box>
              <Text fontSize="xs" color="whiteAlpha.400" mb={1}>Store Name</Text>
              <Text fontSize="md" fontWeight="600" color="white">Bikewala</Text>
            </Box>
            <Box>
              <Text fontSize="xs" color="whiteAlpha.400" mb={1}>Description</Text>
              <Text fontSize="sm" color="whiteAlpha.700">
                Premium motorcycle spare parts & accessories for Indian bikes
              </Text>
            </Box>
            <Box>
              <Text fontSize="xs" color="whiteAlpha.400" mb={1}>Support Email</Text>
              <Text fontSize="sm" color="#f97316" fontWeight="500">support@bikewala.in</Text>
            </Box>
            <Box>
              <Text fontSize="xs" color="whiteAlpha.400" mb={1}>Contact Phone</Text>
              <Text fontSize="sm" color="whiteAlpha.700">+91-9876543210</Text>
            </Box>
            <Box>
              <Text fontSize="xs" color="whiteAlpha.400" mb={1}>Currency</Text>
              <Text fontSize="sm" color="whiteAlpha.700">INR (₹)</Text>
            </Box>
          </VStack>
        </Box>

        {/* Admin Account */}
        <Box
          bg="rgba(255,255,255,0.04)"
          border="1px solid rgba(255,255,255,0.08)"
          borderRadius="2xl"
          p={6}
        >
          <HStack gap={3} mb={5}>
            <Text fontSize="xl">👤</Text>
            <Text fontSize="lg" fontWeight="700" color="white">Admin Account</Text>
          </HStack>
          <VStack align="stretch" gap={4}>
            <HStack gap={4}>
              <Box
                w="48px"
                h="48px"
                borderRadius="full"
                bg="linear-gradient(135deg, #f97316 0%, #ea580c 100%)"
                display="flex"
                alignItems="center"
                justifyContent="center"
                flexShrink={0}
              >
                <Text fontSize="lg" fontWeight="800" color="white">
                  {user?.first_name?.charAt(0) || "A"}
                </Text>
              </Box>
              <VStack align="start" gap={0}>
                <Text fontSize="md" fontWeight="600" color="white">
                  {user?.first_name} {user?.last_name}
                </Text>
                <Text fontSize="sm" color="whiteAlpha.500">{user?.email}</Text>
              </VStack>
            </HStack>
            <Box>
              <Text fontSize="xs" color="whiteAlpha.400" mb={1}>Phone</Text>
              <Text fontSize="sm" color="whiteAlpha.700">{user?.phone || "Not set"}</Text>
            </Box>
            <Box>
              <Text fontSize="xs" color="whiteAlpha.400" mb={1}>Role</Text>
              <Badge
                bg="rgba(249,115,22,0.15)"
                color="#f97316"
                borderRadius="full"
                px={3}
                py={1}
                fontSize="xs"
                fontWeight="700"
              >
                Administrator
              </Badge>
            </Box>
          </VStack>
        </Box>

        {/* Environment */}
        <Box
          bg="rgba(255,255,255,0.04)"
          border="1px solid rgba(255,255,255,0.08)"
          borderRadius="2xl"
          p={6}
        >
          <HStack gap={3} mb={5}>
            <Text fontSize="xl">⚙️</Text>
            <Text fontSize="lg" fontWeight="700" color="white">Environment</Text>
          </HStack>
          <VStack align="stretch" gap={4}>
            <HStack justify="space-between">
              <Text fontSize="sm" color="whiteAlpha.500">Mode</Text>
              <Badge
                bg={isDev ? "rgba(234,179,8,0.15)" : "rgba(16,185,129,0.15)"}
                color={isDev ? "#eab308" : "#10b981"}
                borderRadius="full"
                px={3}
                py={1}
                fontSize="xs"
                fontWeight="700"
              >
                {isDev ? "Development" : "Production"}
              </Badge>
            </HStack>
            <HStack justify="space-between">
              <Text fontSize="sm" color="whiteAlpha.500">API URL</Text>
              <Text fontSize="xs" color="whiteAlpha.600" fontFamily="mono">
                {API_BASE_URL}
              </Text>
            </HStack>
            <HStack justify="space-between">
              <Text fontSize="sm" color="whiteAlpha.500">Payments</Text>
              <Badge
                bg={isDemo ? "rgba(234,179,8,0.15)" : "rgba(16,185,129,0.15)"}
                color={isDemo ? "#eab308" : "#10b981"}
                borderRadius="full"
                px={3}
                py={1}
                fontSize="xs"
                fontWeight="700"
              >
                {isDemo ? "Demo Mode" : "Live (Razorpay)"}
              </Badge>
            </HStack>
            <HStack justify="space-between">
              <Text fontSize="sm" color="whiteAlpha.500">Database</Text>
              <Text fontSize="xs" color="whiteAlpha.600">SQLite (Development)</Text>
            </HStack>
          </VStack>
        </Box>

        {/* Security */}
        <Box
          bg="rgba(255,255,255,0.04)"
          border="1px solid rgba(255,255,255,0.08)"
          borderRadius="2xl"
          p={6}
        >
          <HStack gap={3} mb={5}>
            <Text fontSize="xl">🔒</Text>
            <Text fontSize="lg" fontWeight="700" color="white">Security</Text>
          </HStack>
          <VStack align="stretch" gap={4}>
            <HStack justify="space-between">
              <Text fontSize="sm" color="whiteAlpha.500">Authentication</Text>
              <Badge bg="rgba(16,185,129,0.15)" color="#10b981" borderRadius="full" px={3} py={1} fontSize="xs" fontWeight="700">
                JWT Active
              </Badge>
            </HStack>
            <HStack justify="space-between">
              <Text fontSize="sm" color="whiteAlpha.500">CORS</Text>
              <Badge bg="rgba(16,185,129,0.15)" color="#10b981" borderRadius="full" px={3} py={1} fontSize="xs" fontWeight="700">
                Restricted
              </Badge>
            </HStack>
            <HStack justify="space-between">
              <Text fontSize="sm" color="whiteAlpha.500">Rate Limiting</Text>
              <Badge bg="rgba(16,185,129,0.15)" color="#10b981" borderRadius="full" px={3} py={1} fontSize="xs" fontWeight="700">
                Enabled
              </Badge>
            </HStack>
            <HStack justify="space-between">
              <Text fontSize="sm" color="whiteAlpha.500">Input Validation</Text>
              <Badge bg="rgba(16,185,129,0.15)" color="#10b981" borderRadius="full" px={3} py={1} fontSize="xs" fontWeight="700">
                Active
              </Badge>
            </HStack>
          </VStack>
        </Box>
      </SimpleGrid>
    </Box>
  );
};

export default AdminSettingsPage;
