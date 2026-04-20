/**
 * AccountPage
 * User account dashboard with editable profile, address, and recent orders.
 */

import React, { useEffect, useState } from "react";
import {
  Box, Container, Text, VStack, HStack, SimpleGrid,
  Button, Badge, Spinner, Input,
} from "@chakra-ui/react";
import { Link, useNavigate } from "react-router-dom";
import { useUserStore } from "../store/userStore";
import SEOHead from "../components/SEOHead";
import Breadcrumbs from "../components/Breadcrumbs";
import { LinkButton } from "../components/LinkButton";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000/api";

interface OrderSummary {
  id: number;
  order_id: string;
  total_amount: number;
  status: string;
  item_count: number;
  created_at: string;
}

const STATUS_COLORS: Record<string, string> = {
  PENDING: "yellow",
  CONFIRMED: "blue",
  SHIPPED: "purple",
  DELIVERED: "green",
  CANCELLED: "red",
};

const AccountPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, token, logout, updateProfile, updateAddress } = useUserStore();
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);

  // Profile edit state
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({ first_name: "", last_name: "", phone: "" });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Address edit state
  const [editingAddress, setEditingAddress] = useState(false);
  const [addressForm, setAddressForm] = useState({ address: "", pincode: "", city: "", state: "" });
  const [addressSaving, setAddressSaving] = useState(false);
  const [addressMsg, setAddressMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Auth guard
  useEffect(() => {
    if (!user || !token) {
      navigate("/auth", { replace: true });
    }
  }, [user, token, navigate]);

  // Fetch recent orders
  useEffect(() => {
    if (!token) return;
    fetch(`${API_BASE_URL}/orders`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        setOrders(Array.isArray(data) ? data.slice(0, 3) : []);
        setLoadingOrders(false);
      })
      .catch(() => setLoadingOrders(false));
  }, [token]);

  // Initialize forms when user data loads
  useEffect(() => {
    if (user) {
      setProfileForm({
        first_name: user.first_name,
        last_name: user.last_name,
        phone: user.phone,
      });
      setAddressForm({
        address: user.shipping_address || "",
        pincode: user.pincode || "",
        city: user.city || "",
        state: user.state || "",
      });
    }
  }, [user]);

  if (!user || !token) return null;

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const handleSaveProfile = async () => {
    setProfileSaving(true);
    setProfileMsg(null);
    try {
      await updateProfile(profileForm);
      setProfileMsg({ type: "success", text: "Profile updated!" });
      setEditingProfile(false);
    } catch {
      setProfileMsg({ type: "error", text: "Failed to update profile" });
    }
    setProfileSaving(false);
    setTimeout(() => setProfileMsg(null), 3000);
  };

  const handleSaveAddress = async () => {
    setAddressSaving(true);
    setAddressMsg(null);
    try {
      await updateAddress(addressForm);
      setAddressMsg({ type: "success", text: "Address saved!" });
      setEditingAddress(false);
    } catch {
      setAddressMsg({ type: "error", text: "Failed to save address" });
    }
    setAddressSaving(false);
    setTimeout(() => setAddressMsg(null), 3000);
  };

  const hasAddress = user.shipping_address && user.pincode && user.city && user.state;

  return (
    <>
      <SEOHead title="My Account" description="Manage your Bikewala account" canonical="/account" />

      <Box bg="white" minH="80vh">
        <Container maxW="container.xl" py={6}>
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "My Account" }]} />

          {/* Profile Card */}
          <Box
            bg="linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)"
            borderRadius="2xl"
            p={8}
            mb={8}
            mt={4}
          >
            <HStack justify="space-between" align="start" flexWrap="wrap" gap={4}>
              <VStack align="start" gap={2}>
                <HStack gap={3}>
                  <Box
                    w="48px"
                    h="48px"
                    borderRadius="full"
                    bg="#f97316"
                    display="flex"
                    alignItems="center"
                    justifyContent="center"
                  >
                    <Text fontSize="xl" fontWeight="800" color="white">
                      {user.first_name.charAt(0)}
                    </Text>
                  </Box>
                  <VStack align="start" gap={0}>
                    <Text fontSize="xl" fontWeight="700" color="white">
                      {user.first_name} {user.last_name}
                    </Text>
                    <Text fontSize="sm" color="whiteAlpha.700">{user.email}</Text>
                  </VStack>
                </HStack>
                <Text fontSize="xs" color="whiteAlpha.500">
                  Phone: {user.phone}
                </Text>
              </VStack>
              <HStack gap={2}>
                <Button
                  variant="outline"
                  color="white"
                  borderColor="whiteAlpha.300"
                  size="sm"
                  onClick={() => setEditingProfile(!editingProfile)}
                  _hover={{ bg: "whiteAlpha.100" }}
                >
                  {editingProfile ? "Cancel" : "✏️ Edit Profile"}
                </Button>
                <Button
                  variant="outline"
                  color="white"
                  borderColor="whiteAlpha.300"
                  size="sm"
                  onClick={handleLogout}
                  _hover={{ bg: "whiteAlpha.100" }}
                >
                  Logout
                </Button>
              </HStack>
            </HStack>

            {/* Inline Profile Edit Form */}
            {editingProfile && (
              <Box mt={5} pt={5} borderTop="1px solid" borderColor="whiteAlpha.200">
                <SimpleGrid columns={{ base: 1, md: 3 }} gap={3}>
                  <Box>
                    <Text fontSize="xs" color="whiteAlpha.600" mb={1}>First Name</Text>
                    <Input
                      value={profileForm.first_name}
                      onChange={(e) => setProfileForm({ ...profileForm, first_name: e.target.value })}
                      bg="whiteAlpha.100"
                      color="white"
                      border="1px solid"
                      borderColor="whiteAlpha.300"
                      size="sm"
                      borderRadius="lg"
                    />
                  </Box>
                  <Box>
                    <Text fontSize="xs" color="whiteAlpha.600" mb={1}>Last Name</Text>
                    <Input
                      value={profileForm.last_name}
                      onChange={(e) => setProfileForm({ ...profileForm, last_name: e.target.value })}
                      bg="whiteAlpha.100"
                      color="white"
                      border="1px solid"
                      borderColor="whiteAlpha.300"
                      size="sm"
                      borderRadius="lg"
                    />
                  </Box>
                  <Box>
                    <Text fontSize="xs" color="whiteAlpha.600" mb={1}>Phone</Text>
                    <Input
                      value={profileForm.phone}
                      onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                      bg="whiteAlpha.100"
                      color="white"
                      border="1px solid"
                      borderColor="whiteAlpha.300"
                      size="sm"
                      borderRadius="lg"
                    />
                  </Box>
                </SimpleGrid>
                <HStack mt={3} gap={2}>
                  <Button
                    size="sm"
                    bg="#f97316"
                    color="white"
                    _hover={{ bg: "#ea580c" }}
                    onClick={handleSaveProfile}
                    disabled={profileSaving}
                    borderRadius="lg"
                  >
                    {profileSaving ? "Saving..." : "Save Profile"}
                  </Button>
                  {profileMsg && (
                    <Text fontSize="xs" color={profileMsg.type === "success" ? "green.300" : "red.300"}>
                      {profileMsg.text}
                    </Text>
                  )}
                </HStack>
              </Box>
            )}
          </Box>

          {/* Quick Links */}
          <SimpleGrid columns={{ base: 2, md: 4 }} gap={4} mb={8}>
            {[
              { icon: "📦", label: "My Orders", href: "/account/orders" },
              { icon: "🛒", label: "Cart", href: "/cart" },
              { icon: "🏍️", label: "Browse Products", href: "/category" },
              { icon: "📞", label: "Contact Support", href: "/contact" },
            ].map((link) => (
              <Link key={link.label} to={link.href} style={{ textDecoration: "none" }}>
                <Box
                  bg="gray.50"
                  p={5}
                  borderRadius="xl"
                  border="1px solid"
                  borderColor="gray.200"
                  textAlign="center"
                  _hover={{ borderColor: "#f97316", bg: "orange.50", transform: "translateY(-2px)" }}
                  transition="all 0.2s"
                >
                  <Text fontSize="2xl" mb={2}>{link.icon}</Text>
                  <Text fontSize="sm" fontWeight="600" color="gray.700">{link.label}</Text>
                </Box>
              </Link>
            ))}
          </SimpleGrid>

          {/* Saved Address Section */}
          <Box mb={8}>
            <HStack justify="space-between" mb={4}>
              <Text fontSize="lg" fontWeight="700" color="gray.900">📍 Saved Address</Text>
              <Button
                size="xs"
                variant="outline"
                colorPalette="orange"
                borderRadius="full"
                onClick={() => setEditingAddress(!editingAddress)}
              >
                {editingAddress ? "Cancel" : hasAddress ? "Edit Address" : "Add Address"}
              </Button>
            </HStack>

            {editingAddress ? (
              <Box bg="gray.50" p={5} borderRadius="xl" border="1px solid" borderColor="gray.200">
                <VStack gap={3} align="stretch">
                  <Box>
                    <Text fontSize="xs" fontWeight="600" color="gray.600" mb={1}>Full Address</Text>
                    <Input
                      value={addressForm.address}
                      onChange={(e) => setAddressForm({ ...addressForm, address: e.target.value })}
                      placeholder="123 Street, Area, Landmark"
                      size="sm"
                      borderRadius="lg"
                    />
                  </Box>
                  <SimpleGrid columns={{ base: 1, md: 3 }} gap={3}>
                    <Box>
                      <Text fontSize="xs" fontWeight="600" color="gray.600" mb={1}>Pincode</Text>
                      <Input
                        value={addressForm.pincode}
                        onChange={(e) => setAddressForm({ ...addressForm, pincode: e.target.value })}
                        placeholder="110001"
                        size="sm"
                        borderRadius="lg"
                      />
                    </Box>
                    <Box>
                      <Text fontSize="xs" fontWeight="600" color="gray.600" mb={1}>City</Text>
                      <Input
                        value={addressForm.city}
                        onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })}
                        placeholder="New Delhi"
                        size="sm"
                        borderRadius="lg"
                      />
                    </Box>
                    <Box>
                      <Text fontSize="xs" fontWeight="600" color="gray.600" mb={1}>State</Text>
                      <Input
                        value={addressForm.state}
                        onChange={(e) => setAddressForm({ ...addressForm, state: e.target.value })}
                        placeholder="Delhi"
                        size="sm"
                        borderRadius="lg"
                      />
                    </Box>
                  </SimpleGrid>
                  <HStack gap={2}>
                    <Button
                      size="sm"
                      bg="#f97316"
                      color="white"
                      _hover={{ bg: "#ea580c" }}
                      onClick={handleSaveAddress}
                      disabled={addressSaving}
                      borderRadius="lg"
                    >
                      {addressSaving ? "Saving..." : "Save Address"}
                    </Button>
                    {addressMsg && (
                      <Text fontSize="xs" color={addressMsg.type === "success" ? "green.600" : "red.600"}>
                        {addressMsg.text}
                      </Text>
                    )}
                  </HStack>
                </VStack>
              </Box>
            ) : hasAddress ? (
              <Box bg="gray.50" p={5} borderRadius="xl" border="1px solid" borderColor="gray.200">
                <Text fontSize="sm" color="gray.700">{user.shipping_address}</Text>
                <Text fontSize="sm" color="gray.500">{user.city}, {user.state} — {user.pincode}</Text>
              </Box>
            ) : (
              <Box bg="gray.50" p={5} borderRadius="xl" border="1px solid" borderColor="gray.200" textAlign="center">
                <Text fontSize="sm" color="gray.500">No saved address. Add one for faster checkout.</Text>
              </Box>
            )}
          </Box>

          {/* Recent Orders */}
          <Box mb={8}>
            <HStack justify="space-between" mb={4}>
              <Text fontSize="lg" fontWeight="700" color="gray.900">Recent Orders</Text>
              <Link to="/account/orders">
                <Text fontSize="sm" color="#f97316" fontWeight="600" cursor="pointer">View All →</Text>
              </Link>
            </HStack>

            {loadingOrders ? (
              <Box textAlign="center" py={8}>
                <Spinner color="#f97316" />
              </Box>
            ) : orders.length === 0 ? (
              <Box
                bg="gray.50"
                p={8}
                borderRadius="xl"
                textAlign="center"
                border="1px solid"
                borderColor="gray.200"
              >
                <Text fontSize="3xl" mb={2}>📦</Text>
                <Text fontWeight="600" color="gray.700">No orders yet</Text>
                <Text fontSize="sm" color="gray.500" mt={1}>
                  Start shopping to see your orders here.
                </Text>
                <LinkButton to="/category" colorPalette="orange" mt={4} size="sm">
                  Browse Products
                </LinkButton>
              </Box>
            ) : (
              <VStack gap={3} align="stretch">
                {orders.map((order) => (
                  <Link
                    key={order.id}
                    to={`/account/orders/${order.order_id}`}
                    style={{ textDecoration: "none" }}
                  >
                    <Box
                      bg="gray.50"
                      p={4}
                      borderRadius="lg"
                      border="1px solid"
                      borderColor="gray.200"
                      _hover={{ borderColor: "#f97316", bg: "orange.50" }}
                      transition="all 0.2s"
                    >
                      <HStack justify="space-between" flexWrap="wrap" gap={2}>
                        <VStack align="start" gap={1}>
                          <Text fontSize="sm" fontWeight="700" color="gray.800">
                            Order #{order.order_id.slice(0, 8)}...
                          </Text>
                          <Text fontSize="xs" color="gray.500">
                            {new Date(order.created_at).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                            {" · "}
                            {order.item_count} {order.item_count === 1 ? "item" : "items"}
                          </Text>
                        </VStack>
                        <VStack align="end" gap={1}>
                          <Text fontSize="md" fontWeight="700">
                            ₹{order.total_amount.toLocaleString("en-IN")}
                          </Text>
                          <Badge
                            colorPalette={STATUS_COLORS[order.status] || "gray"}
                            fontSize="2xs"
                            borderRadius="full"
                            px={2}
                          >
                            {order.status}
                          </Badge>
                        </VStack>
                      </HStack>
                    </Box>
                  </Link>
                ))}
              </VStack>
            )}
          </Box>
        </Container>
      </Box>
    </>
  );
};

export default AccountPage;
