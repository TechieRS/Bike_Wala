/**
 * AdminOrdersPage
 * View and manage all customer orders with status updates.
 */

import React, { useEffect, useState, useCallback } from "react";
import {
  Box,
  Text,
  HStack,
  VStack,
  Badge,
  Spinner,
  Flex,
} from "@chakra-ui/react";
import { useUserStore } from "../../store/userStore";
import { toaster } from "../../components/ui/toaster";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:8000/api";

interface AdminOrder {
  id: number;
  order_id: string;
  user_name: string;
  user_email: string;
  total_amount: number;
  status: string;
  item_count: number;
  shipping_address: string;
  city: string;
  state: string;
  pincode: string;
  payment_status: string;
  payment_method: string | null;
  created_at: string | null;
  items: {
    name: string;
    image_url: string | null;
    quantity: number;
    color: string | null;
    size: string | null;
  }[];
}

const STATUS_OPTIONS = ["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"];

const STATUS_FILTERS = [
  { key: "", label: "All" },
  { key: "PENDING", label: "Pending" },
  { key: "CONFIRMED", label: "Confirmed" },
  { key: "SHIPPED", label: "Shipped" },
  { key: "DELIVERED", label: "Delivered" },
  { key: "CANCELLED", label: "Cancelled" },
];

function getStatusStyle(status: string) {
  switch (status.toUpperCase()) {
    case "PENDING":
      return { color: "#eab308", bg: "rgba(234,179,8,0.15)" };
    case "CONFIRMED":
      return { color: "#3b82f6", bg: "rgba(59,130,246,0.15)" };
    case "SHIPPED":
      return { color: "#8b5cf6", bg: "rgba(139,92,246,0.15)" };
    case "DELIVERED":
      return { color: "#10b981", bg: "rgba(16,185,129,0.15)" };
    case "CANCELLED":
      return { color: "#ef4444", bg: "rgba(239,68,68,0.15)" };
    default:
      return { color: "#6b7280", bg: "rgba(107,114,128,0.15)" };
  }
}

function getPaymentStyle(status: string) {
  if (status === "SUCCESS") return { color: "#10b981", bg: "rgba(16,185,129,0.15)" };
  if (status === "FAILED") return { color: "#ef4444", bg: "rgba(239,68,68,0.15)" };
  return { color: "#eab308", bg: "rgba(234,179,8,0.15)" };
}

const AdminOrdersPage: React.FC = () => {
  const { token } = useUserStore();
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [updatingOrder, setUpdatingOrder] = useState<string | null>(null);

  const fetchOrders = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set("status", statusFilter);
      params.set("limit", "50");

      const res = await fetch(`${API_BASE_URL}/admin/orders?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to fetch orders");
      const data = await res.json();
      setOrders(data);
    } catch {
      toaster.create({ title: "Failed to load orders", type: "error", duration: 3000 });
    } finally {
      setLoading(false);
    }
  }, [token, statusFilter]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const handleStatusChange = async (orderId: string, newStatus: string) => {
    if (!token) return;
    setUpdatingOrder(orderId);
    try {
      const res = await fetch(`${API_BASE_URL}/admin/orders/${orderId}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Failed to update status");
      }
      toaster.create({
        title: "Order updated",
        description: `Status changed to ${newStatus}`,
        type: "success",
        duration: 2500,
      });
      fetchOrders();
    } catch (e) {
      toaster.create({
        title: "Update failed",
        description: (e as Error).message,
        type: "error",
        duration: 4000,
      });
    } finally {
      setUpdatingOrder(null);
    }
  };

  const formatDate = (iso: string | null) => {
    if (!iso) return "—";
    const d = new Date(iso);
    return d.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <Box>
      {/* Header */}
      <Box mb={6}>
        <Text fontSize="2xl" fontWeight="800" color="white">
          Orders
        </Text>
        <Text fontSize="sm" color="whiteAlpha.500">
          {loading ? "Loading..." : `${orders.length} orders found`}
        </Text>
      </Box>

      {/* Status Filters */}
      <HStack gap={2} mb={6} flexWrap="wrap">
        {STATUS_FILTERS.map((f) => (
          <Box
            key={f.key}
            px={4}
            py={2}
            borderRadius="full"
            cursor="pointer"
            bg={statusFilter === f.key ? "rgba(249,115,22,0.15)" : "rgba(255,255,255,0.05)"}
            border={statusFilter === f.key ? "1px solid rgba(249,115,22,0.4)" : "1px solid rgba(255,255,255,0.08)"}
            onClick={() => setStatusFilter(f.key)}
            _hover={{ bg: "rgba(249,115,22,0.1)" }}
            transition="all 0.2s"
          >
            <Text
              fontSize="xs"
              fontWeight="600"
              color={statusFilter === f.key ? "#f97316" : "whiteAlpha.600"}
            >
              {f.label}
            </Text>
          </Box>
        ))}
      </HStack>

      {/* Loading */}
      {loading && (
        <VStack py={12}>
          <Spinner size="lg" color="#f97316" />
        </VStack>
      )}

      {/* Orders List */}
      {!loading && (
        <VStack align="stretch" gap={3}>
          {orders.length === 0 ? (
            <Box
              bg="rgba(255,255,255,0.03)"
              border="1px solid rgba(255,255,255,0.06)"
              borderRadius="xl"
              p={12}
              textAlign="center"
            >
              <Text fontSize="3xl" mb={3}>📋</Text>
              <Text fontWeight="600" color="whiteAlpha.600">No orders found</Text>
              <Text fontSize="sm" color="whiteAlpha.400">
                {statusFilter ? "Try a different filter" : "No orders have been placed yet"}
              </Text>
            </Box>
          ) : (
            orders.map((order) => {
              const statusStyle = getStatusStyle(order.status);
              const paymentStyle = getPaymentStyle(order.payment_status);
              const isUpdating = updatingOrder === order.order_id;

              return (
                <Box
                  key={order.id}
                  bg="rgba(255,255,255,0.03)"
                  border="1px solid rgba(255,255,255,0.06)"
                  borderRadius="xl"
                  p={5}
                  _hover={{ bg: "rgba(255,255,255,0.05)", borderColor: "rgba(255,255,255,0.1)" }}
                  transition="all 0.2s"
                >
                  {/* Top row: order ID, date, amount */}
                  <Flex justify="space-between" align="start" mb={3} flexWrap="wrap" gap={2}>
                    <VStack align="start" gap={0}>
                      <HStack gap={2}>
                        <Text fontSize="sm" fontWeight="700" color="white" fontFamily="mono">
                          #{order.order_id.slice(0, 8)}
                        </Text>
                        <Badge
                          bg={statusStyle.bg}
                          color={statusStyle.color}
                          borderRadius="full"
                          px={2.5}
                          py={0.5}
                          fontSize="2xs"
                          fontWeight="700"
                        >
                          {order.status}
                        </Badge>
                        <Badge
                          bg={paymentStyle.bg}
                          color={paymentStyle.color}
                          borderRadius="full"
                          px={2}
                          py={0.5}
                          fontSize="2xs"
                        >
                          💳 {order.payment_status}
                        </Badge>
                      </HStack>
                      <Text fontSize="xs" color="whiteAlpha.400" mt={1}>
                        {formatDate(order.created_at)}
                      </Text>
                    </VStack>
                    <Text fontSize="lg" fontWeight="700" color="white">
                      ₹{order.total_amount.toLocaleString("en-IN")}
                    </Text>
                  </Flex>

                  {/* Middle row: customer info */}
                  <Flex gap={6} mb={3} flexWrap="wrap">
                    <VStack align="start" gap={0}>
                      <Text fontSize="2xs" color="whiteAlpha.400" textTransform="uppercase">Customer</Text>
                      <Text fontSize="sm" color="white" fontWeight="600">{order.user_name}</Text>
                      <Text fontSize="xs" color="whiteAlpha.500">{order.user_email}</Text>
                    </VStack>
                    <VStack align="start" gap={0}>
                      <Text fontSize="2xs" color="whiteAlpha.400" textTransform="uppercase">Shipping</Text>
                      <Text fontSize="xs" color="whiteAlpha.700">{order.shipping_address}</Text>
                      <Text fontSize="xs" color="whiteAlpha.500">
                        {order.city}, {order.state} — {order.pincode}
                      </Text>
                    </VStack>
                    <VStack align="start" gap={0}>
                      <Text fontSize="2xs" color="whiteAlpha.400" textTransform="uppercase">Items</Text>
                      <Text fontSize="sm" color="white" fontWeight="600">{order.item_count} items</Text>
                      {order.payment_method && (
                        <Text fontSize="xs" color="whiteAlpha.500">via {order.payment_method}</Text>
                      )}
                    </VStack>
                  </Flex>

                  {/* New: Order items gallery */}
                  <HStack gap={3} mb={5} flexWrap="wrap">
                    {order.items.map((item, idx) => (
                      <HStack
                        key={idx}
                        p={2}
                        bg="rgba(255,255,255,0.02)"
                        borderRadius="lg"
                        border="1px solid rgba(255,255,255,0.05)"
                        gap={3}
                      >
                        <Box w="36px" h="36px" borderRadius="md" bg="rgba(255,255,255,0.06)" overflow="hidden">
                          {item.image_url && (
                            <img
                              src={item.image_url}
                              alt={item.name}
                              style={{ width: "100%", height: "100%", objectFit: "cover" }}
                            />
                          )}
                        </Box>
                        <VStack align="start" gap={0} maxW="150px">
                          <Text fontSize="xs" color="white" fontWeight="600" truncate w="100%">
                            {item.name}
                          </Text>
                          <Text fontSize="2xs" color="whiteAlpha.400">
                            Qty: {item.quantity} {item.color ? `· ${item.color}` : ""}
                          </Text>
                        </VStack>
                      </HStack>
                    ))}
                  </HStack>

                  {/* Bottom row: status update */}
                  <HStack gap={2} flexWrap="wrap">
                    <Text fontSize="xs" color="whiteAlpha.400" mr={1}>Update status:</Text>
                    {STATUS_OPTIONS.map((s) => {
                      const isActive = order.status === s;
                      const style = getStatusStyle(s);
                      return (
                        <Box
                          key={s}
                          px={3}
                          py={1}
                          borderRadius="full"
                          bg={isActive ? style.bg : "rgba(255,255,255,0.04)"}
                          border={isActive ? `1px solid ${style.color}40` : "1px solid rgba(255,255,255,0.06)"}
                          cursor={isActive || isUpdating ? "default" : "pointer"}
                          opacity={isActive ? 1 : isUpdating ? 0.5 : 0.7}
                          _hover={!isActive && !isUpdating ? { opacity: 1, bg: style.bg } : {}}
                          transition="all 0.2s"
                          onClick={() => {
                            if (!isActive && !isUpdating) {
                              handleStatusChange(order.order_id, s);
                            }
                          }}
                        >
                          <Text
                            fontSize="2xs"
                            fontWeight={isActive ? "700" : "500"}
                            color={isActive ? style.color : "whiteAlpha.500"}
                          >
                            {s}
                          </Text>
                        </Box>
                      );
                    })}
                    {isUpdating && <Spinner size="xs" color="#f97316" ml={1} />}
                  </HStack>
                </Box>
              );
            })
          )}
        </VStack>
      )}
    </Box>
  );
};

export default AdminOrdersPage;
