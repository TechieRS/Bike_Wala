/**
 * AdminCustomersPage
 * Customer management — list all users with order stats, search, and details.
 */

import React, { useEffect, useState } from "react";
import {
  Box, Text, VStack, HStack, SimpleGrid, Spinner, Badge, Input, Button,
} from "@chakra-ui/react";
import { useUserStore } from "../../store/userStore";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000/api";

interface Customer {
  id: number;
  user_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  order_count: number;
  total_spent: number;
  created_at: string | null;
}

const AdminCustomersPage: React.FC = () => {
  const { token } = useUserStore();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");

  const fetchCustomers = async (query?: string) => {
    if (!token) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: "50" });
      if (query) params.set("search", query);
      const res = await fetch(`${API_BASE_URL}/admin/customers?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setCustomers(data);
      }
    } catch { /* silent */ }
    setLoading(false);
  };

  useEffect(() => {
    fetchCustomers(search);
  }, [token, search]);

  const handleSearch = () => {
    setSearch(searchInput);
  };

  const totalCustomers = customers.length;
  const totalRevenue = customers.reduce((sum, c) => sum + c.total_spent, 0);
  const avgOrderValue = totalRevenue / Math.max(customers.reduce((sum, c) => sum + c.order_count, 0), 1);

  return (
    <Box>
      {/* Header */}
      <HStack justify="space-between" mb={8} flexWrap="wrap" gap={4}>
        <Box>
          <Text fontSize="2xl" fontWeight="800" color="white" mb={1}>
            Customers
          </Text>
          <Text fontSize="sm" color="whiteAlpha.500">
            {totalCustomers} registered users
          </Text>
        </Box>
      </HStack>

      {/* Stats Cards */}
      <SimpleGrid columns={{ base: 1, sm: 3 }} gap={4} mb={6}>
        <Box
          bg="rgba(255,255,255,0.04)"
          border="1px solid rgba(255,255,255,0.08)"
          borderRadius="xl"
          p={5}
        >
          <Text fontSize="xs" color="whiteAlpha.400" mb={1}>Total Customers</Text>
          <Text fontSize="2xl" fontWeight="800" color="#3b82f6">{totalCustomers}</Text>
        </Box>
        <Box
          bg="rgba(255,255,255,0.04)"
          border="1px solid rgba(255,255,255,0.08)"
          borderRadius="xl"
          p={5}
        >
          <Text fontSize="xs" color="whiteAlpha.400" mb={1}>Total Revenue</Text>
          <Text fontSize="2xl" fontWeight="800" color="#10b981">
            ₹{totalRevenue.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
          </Text>
        </Box>
        <Box
          bg="rgba(255,255,255,0.04)"
          border="1px solid rgba(255,255,255,0.08)"
          borderRadius="xl"
          p={5}
        >
          <Text fontSize="xs" color="whiteAlpha.400" mb={1}>Avg Order Value</Text>
          <Text fontSize="2xl" fontWeight="800" color="#f97316">
            ₹{avgOrderValue.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
          </Text>
        </Box>
      </SimpleGrid>

      {/* Search */}
      <HStack mb={6} gap={3}>
        <Input
          placeholder="Search by name or email..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSearch()}
          bg="rgba(255,255,255,0.04)"
          border="1px solid rgba(255,255,255,0.1)"
          color="white"
          borderRadius="xl"
          _placeholder={{ color: "whiteAlpha.300" }}
          size="md"
        />
        <Button
          bg="#f97316"
          color="white"
          borderRadius="xl"
          px={6}
          _hover={{ bg: "#ea580c" }}
          onClick={handleSearch}
        >
          Search
        </Button>
        {search && (
          <Button
            variant="outline"
            color="whiteAlpha.600"
            borderColor="whiteAlpha.200"
            borderRadius="xl"
            onClick={() => { setSearch(""); setSearchInput(""); }}
          >
            Clear
          </Button>
        )}
      </HStack>

      {/* Customer Table */}
      {loading ? (
        <VStack py={12}>
          <Spinner size="xl" color="#f97316" />
          <Text color="whiteAlpha.500" fontSize="sm">Loading customers...</Text>
        </VStack>
      ) : customers.length === 0 ? (
        <Box
          bg="rgba(255,255,255,0.03)"
          border="1px solid rgba(255,255,255,0.06)"
          borderRadius="xl"
          p={12}
          textAlign="center"
        >
          <Text fontSize="3xl" mb={2}>👥</Text>
          <Text fontWeight="600" color="whiteAlpha.700">No customers found</Text>
        </Box>
      ) : (
        <Box
          bg="rgba(255,255,255,0.02)"
          border="1px solid rgba(255,255,255,0.06)"
          borderRadius="2xl"
          overflow="hidden"
        >
          {/* Table Header */}
          <HStack
            px={6}
            py={3}
            bg="rgba(255,255,255,0.03)"
            borderBottom="1px solid rgba(255,255,255,0.06)"
            gap={0}
          >
            <Text flex={2} fontSize="xs" fontWeight="700" color="whiteAlpha.500" textTransform="uppercase">Customer</Text>
            <Text flex={1.5} fontSize="xs" fontWeight="700" color="whiteAlpha.500" textTransform="uppercase">Email</Text>
            <Text flex={1} fontSize="xs" fontWeight="700" color="whiteAlpha.500" textTransform="uppercase">Phone</Text>
            <Text flex={0.7} fontSize="xs" fontWeight="700" color="whiteAlpha.500" textTransform="uppercase" textAlign="center">Orders</Text>
            <Text flex={1} fontSize="xs" fontWeight="700" color="whiteAlpha.500" textTransform="uppercase" textAlign="right">Total Spent</Text>
            <Text flex={1} fontSize="xs" fontWeight="700" color="whiteAlpha.500" textTransform="uppercase" textAlign="right">Joined</Text>
          </HStack>

          {/* Rows */}
          {customers.map((customer) => (
            <HStack
              key={customer.id}
              px={6}
              py={4}
              borderBottom="1px solid rgba(255,255,255,0.04)"
              _hover={{ bg: "rgba(255,255,255,0.03)" }}
              transition="all 0.15s"
              gap={0}
            >
              <HStack flex={2} gap={3}>
                <Box
                  w="36px"
                  h="36px"
                  borderRadius="full"
                  bg="rgba(249,115,22,0.15)"
                  display="flex"
                  alignItems="center"
                  justifyContent="center"
                  flexShrink={0}
                >
                  <Text fontSize="sm" fontWeight="700" color="#f97316">
                    {customer.first_name.charAt(0)}
                  </Text>
                </Box>
                <Text fontSize="sm" fontWeight="600" color="white">
                  {customer.first_name} {customer.last_name}
                </Text>
              </HStack>
              <Text flex={1.5} fontSize="sm" color="whiteAlpha.600" truncate>
                {customer.email}
              </Text>
              <Text flex={1} fontSize="sm" color="whiteAlpha.600">
                {customer.phone}
              </Text>
              <Box flex={0.7} textAlign="center">
                <Badge
                  bg={customer.order_count > 0 ? "rgba(59,130,246,0.15)" : "rgba(255,255,255,0.05)"}
                  color={customer.order_count > 0 ? "#3b82f6" : "whiteAlpha.400"}
                  borderRadius="full"
                  px={3}
                  py={0.5}
                  fontSize="xs"
                  fontWeight="700"
                >
                  {customer.order_count}
                </Badge>
              </Box>
              <Text flex={1} fontSize="sm" fontWeight="600" color={customer.total_spent > 0 ? "#10b981" : "whiteAlpha.400"} textAlign="right">
                {customer.total_spent > 0
                  ? `₹${customer.total_spent.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`
                  : "—"}
              </Text>
              <Text flex={1} fontSize="xs" color="whiteAlpha.400" textAlign="right">
                {customer.created_at
                  ? new Date(customer.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
                  : "—"}
              </Text>
            </HStack>
          ))}
        </Box>
      )}
    </Box>
  );
};

export default AdminCustomersPage;
