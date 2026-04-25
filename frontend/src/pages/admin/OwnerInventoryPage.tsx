/**
 * OwnerInventoryPage
 * Dedicated owner/admin inventory workspace for stock availability and product control.
 */

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Badge,
  Box,
  Button,
  Container,
  Flex,
  HStack,
  Input,
  SimpleGrid,
  Spinner,
  Text,
  VStack,
} from "@chakra-ui/react";
import { Link, useNavigate } from "react-router-dom";
import { AdminProduct, useAdminStore } from "../../store/adminStore";
import { useUserStore } from "../../store/userStore";
import { toaster } from "../../components/ui/toaster";

const STOCK_FILTERS = [
  { key: "", label: "All Stock" },
  { key: "active", label: "Active" },
  { key: "low_stock", label: "Low Stock" },
  { key: "out_of_stock", label: "Out of Stock" },
  { key: "inactive", label: "Inactive" },
];

function stockState(product: AdminProduct) {
  if (!product.is_active) return { label: "Inactive", color: "#9ca3af", bg: "rgba(156,163,175,0.12)" };
  if (product.quantity_in_stock === 0) return { label: "Out of stock", color: "#f87171", bg: "rgba(248,113,113,0.14)" };
  if (product.quantity_in_stock <= 10) return { label: "Low stock", color: "#fbbf24", bg: "rgba(251,191,36,0.14)" };
  return { label: "Available", color: "#34d399", bg: "rgba(52,211,153,0.14)" };
}

const OwnerInventoryPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, token } = useUserStore();
  const {
    products,
    categories,
    loading,
    fetchProducts,
    fetchCategories,
    updateStock,
  } = useAdminStore();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [stockValue, setStockValue] = useState("");

  useEffect(() => {
    if (!user || !token) {
      navigate("/auth", { replace: true });
    }
  }, [user, token, navigate]);

  const loadInventory = useCallback(() => {
    if (!token) return;
    fetchProducts(token, {
      search: search || undefined,
      status: status || undefined,
      category: category || undefined,
    });
  }, [token, fetchProducts, search, status, category]);

  useEffect(() => {
    loadInventory();
    if (token) fetchCategories(token);
  }, [loadInventory, token, fetchCategories]);

  const summary = useMemo(() => {
    const active = products.filter((p) => p.is_active);
    return {
      products: products.length,
      active: active.length,
      units: products.reduce((sum, p) => sum + p.quantity_in_stock, 0),
      low: active.filter((p) => p.quantity_in_stock > 0 && p.quantity_in_stock <= 10).length,
      out: active.filter((p) => p.quantity_in_stock === 0).length,
      value: products.reduce((sum, p) => sum + p.price * p.quantity_in_stock, 0),
    };
  }, [products]);

  const startStockEdit = (product: AdminProduct) => {
    setEditingId(product.id);
    setStockValue(String(product.quantity_in_stock));
  };

  const saveStock = async (productId: number) => {
    if (!token) return;
    const quantity = Number.parseInt(stockValue, 10);
    if (!Number.isInteger(quantity) || quantity < 0) {
      toaster.create({ title: "Enter a valid stock quantity", type: "error", duration: 2500 });
      return;
    }
    try {
      await updateStock(token, productId, quantity);
      setEditingId(null);
      setStockValue("");
      toaster.create({ title: "Stock updated", description: `${quantity} units available`, type: "success", duration: 2500 });
    } catch (error) {
      toaster.create({ title: "Stock update failed", description: (error as Error).message, type: "error", duration: 4000 });
    }
  };

  if (!user || !token) return null;

  if (!user.is_admin) {
    return (
      <Box minH="100vh" bg="#0f172a" color="white">
        <Container maxW="container.md" py={20} textAlign="center">
          <Text fontSize="3xl" fontWeight="800" mb={3}>Inventory Access Required</Text>
          <Text color="whiteAlpha.700" mb={6}>
            This stock and product workspace is only available to owner/admin accounts.
          </Text>
          <HStack justify="center" gap={3}>
            <Link to="/auth" style={{ textDecoration: "none" }}>
              <Button bg="#f97316" color="white" _hover={{ bg: "#ea580c" }}>Login as Admin</Button>
            </Link>
            <Link to="/" style={{ textDecoration: "none" }}>
              <Button variant="outline" borderColor="whiteAlpha.300" color="white" _hover={{ bg: "whiteAlpha.100" }}>
                Back to Store
              </Button>
            </Link>
          </HStack>
        </Container>
      </Box>
    );
  }

  return (
    <Box minH="100vh" bg="#0f172a" color="white">
      <Box borderBottom="1px solid rgba(255,255,255,0.08)" bg="#111827">
        <Container maxW="container.xl" py={4}>
          <Flex justify="space-between" align="center" gap={4} flexWrap="wrap">
            <Box>
              <Text fontSize="2xl" fontWeight="800">Inventory Control</Text>
              <Text fontSize="sm" color="whiteAlpha.600">Owner workspace for products, availability, and stock value</Text>
            </Box>
            <HStack gap={3}>
              <Link to="/" style={{ textDecoration: "none" }}>
                <Button variant="outline" borderColor="whiteAlpha.300" color="white" _hover={{ bg: "whiteAlpha.100" }}>
                  Store
                </Button>
              </Link>
              <Link to="/admin" style={{ textDecoration: "none" }}>
                <Button variant="outline" borderColor="whiteAlpha.300" color="white" _hover={{ bg: "whiteAlpha.100" }}>
                  Admin
                </Button>
              </Link>
              <Link to="/inventory/products/new" style={{ textDecoration: "none" }}>
                <Button bg="#f97316" color="white" _hover={{ bg: "#ea580c" }}>
                  Add Product
                </Button>
              </Link>
            </HStack>
          </Flex>
        </Container>
      </Box>

      <Container maxW="container.xl" py={6}>
        <SimpleGrid columns={{ base: 2, md: 6 }} gap={3} mb={5}>
          {[
            { label: "Products", value: summary.products, color: "white" },
            { label: "Active", value: summary.active, color: "#34d399" },
            { label: "Units", value: summary.units, color: "#93c5fd" },
            { label: "Low", value: summary.low, color: "#fbbf24" },
            { label: "Out", value: summary.out, color: "#f87171" },
            { label: "Stock Value", value: `₹${summary.value.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`, color: "#c4b5fd" },
          ].map((item) => (
            <Box key={item.label} bg="rgba(255,255,255,0.04)" border="1px solid rgba(255,255,255,0.08)" borderRadius="lg" p={4}>
              <Text fontSize="xs" color="whiteAlpha.500">{item.label}</Text>
              <Text fontSize="xl" fontWeight="800" color={item.color}>{item.value}</Text>
            </Box>
          ))}
        </SimpleGrid>

        <Box bg="rgba(255,255,255,0.04)" border="1px solid rgba(255,255,255,0.08)" borderRadius="lg" p={4} mb={5}>
          <SimpleGrid columns={{ base: 1, md: 3 }} gap={3}>
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search product or SKU"
              bg="rgba(255,255,255,0.06)"
              borderColor="whiteAlpha.200"
              color="white"
              _placeholder={{ color: "whiteAlpha.400" }}
            />
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              style={{
                background: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(255,255,255,0.2)",
                borderRadius: "8px",
                color: "white",
                padding: "10px 12px",
              }}
            >
              {STOCK_FILTERS.map((filter) => (
                <option key={filter.key} value={filter.key} style={{ background: "#111827", color: "white" }}>{filter.label}</option>
              ))}
            </select>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              style={{
                background: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(255,255,255,0.2)",
                borderRadius: "8px",
                color: "white",
                padding: "10px 12px",
              }}
            >
              <option value="" style={{ background: "#111827", color: "white" }}>All categories</option>
              {categories.map((cat) => (
                <option key={cat.name} value={cat.name} style={{ background: "#111827", color: "white" }}>
                  {cat.name} ({cat.count})
                </option>
              ))}
            </select>
          </SimpleGrid>
        </Box>

        {loading ? (
          <VStack py={16}>
            <Spinner size="xl" color="#f97316" />
            <Text color="whiteAlpha.500">Loading inventory...</Text>
          </VStack>
        ) : (
          <VStack align="stretch" gap={2}>
            <Flex display={{ base: "none", lg: "flex" }} px={4} py={3} color="whiteAlpha.500" fontSize="xs" fontWeight="700" textTransform="uppercase">
              <Box flex={3}>Product</Box>
              <Box flex={1}>SKU</Box>
              <Box flex={1}>Category</Box>
              <Box flex={1}>Price</Box>
              <Box flex={1}>Stock</Box>
              <Box flex={1}>Status</Box>
              <Box flex={1.2}>Actions</Box>
            </Flex>

            {products.map((product) => {
              const state = stockState(product);
              const isEditing = editingId === product.id;
              return (
                <Box key={product.id} bg="rgba(255,255,255,0.04)" border="1px solid rgba(255,255,255,0.08)" borderRadius="lg" overflow="hidden">
                  <Flex display={{ base: "none", lg: "flex" }} px={4} py={3} align="center">
                    <HStack flex={3} gap={3} minW={0}>
                      <Box w="42px" h="42px" bg="whiteAlpha.100" borderRadius="md" overflow="hidden" flexShrink={0}>
                        {product.thumbnail_url || product.image_url ? (
                          <img src={product.thumbnail_url || product.image_url || ""} alt={product.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                        ) : null}
                      </Box>
                      <Box minW={0}>
                        <Text fontSize="sm" fontWeight="700" lineClamp={1}>{product.name}</Text>
                        <Text fontSize="xs" color="whiteAlpha.400">
                          {product.review_count > 0 ? `Rating ${product.avg_rating.toFixed(1)} (${product.review_count})` : "No reviews"}
                        </Text>
                      </Box>
                    </HStack>
                    <Box flex={1}><Text fontSize="xs" fontFamily="mono" color="whiteAlpha.600">{product.sku}</Text></Box>
                    <Box flex={1}><Text fontSize="xs" color="whiteAlpha.700">{product.category}</Text></Box>
                    <Box flex={1}><Text fontSize="sm" fontWeight="700">₹{product.price.toLocaleString("en-IN")}</Text></Box>
                    <Box flex={1}>
                      {isEditing ? (
                        <Input
                          value={stockValue}
                          onChange={(e) => setStockValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") saveStock(product.id);
                            if (e.key === "Escape") setEditingId(null);
                          }}
                          autoFocus
                          size="sm"
                          w="78px"
                          bg="rgba(255,255,255,0.08)"
                          borderColor="#f97316"
                          color="white"
                        />
                      ) : (
                        <Text fontSize="sm" fontWeight="800">{product.quantity_in_stock}</Text>
                      )}
                    </Box>
                    <Box flex={1}>
                      <Badge bg={state.bg} color={state.color} borderRadius="full" px={2}>{state.label}</Badge>
                    </Box>
                    <HStack flex={1.2} gap={2}>
                      {isEditing ? (
                        <>
                          <Button size="xs" bg="#16a34a" color="white" onClick={() => saveStock(product.id)}>Save</Button>
                          <Button size="xs" variant="outline" color="white" borderColor="whiteAlpha.300" onClick={() => setEditingId(null)}>Cancel</Button>
                        </>
                      ) : (
                        <>
                          <Button size="xs" bg="#f97316" color="white" onClick={() => startStockEdit(product)}>Stock</Button>
                          <Link to={`/inventory/products/${product.id}/edit`} style={{ textDecoration: "none" }}>
                            <Button size="xs" variant="outline" color="white" borderColor="whiteAlpha.300">Edit</Button>
                          </Link>
                        </>
                      )}
                    </HStack>
                  </Flex>

                  <Box display={{ base: "block", lg: "none" }} p={4}>
                    <HStack justify="space-between" align="start" gap={3}>
                      <Box minW={0}>
                        <Text fontSize="sm" fontWeight="700" lineClamp={2}>{product.name}</Text>
                        <Text fontSize="xs" color="whiteAlpha.500">{product.sku} · {product.category}</Text>
                        <Text fontSize="xs" color="whiteAlpha.500">₹{product.price.toLocaleString("en-IN")}</Text>
                      </Box>
                      <Badge bg={state.bg} color={state.color} borderRadius="full">{state.label}</Badge>
                    </HStack>
                    <HStack mt={3} justify="space-between">
                      <Text fontSize="sm" fontWeight="800">Stock: {product.quantity_in_stock}</Text>
                      <HStack>
                        <Button size="xs" bg="#f97316" color="white" onClick={() => startStockEdit(product)}>Stock</Button>
                        <Link to={`/inventory/products/${product.id}/edit`} style={{ textDecoration: "none" }}>
                          <Button size="xs" variant="outline" color="white" borderColor="whiteAlpha.300">Edit</Button>
                        </Link>
                      </HStack>
                    </HStack>
                  </Box>
                </Box>
              );
            })}
          </VStack>
        )}
      </Container>
    </Box>
  );
};

export default OwnerInventoryPage;
