/**
 * AdminProductsPage
 * Full inventory management table with search, filters, inline stock editing, and delete.
 */

import React, { useEffect, useState, useCallback } from "react";
import {
  Box,
  Text,
  HStack,
  VStack,
  Input,
  Badge,
  Spinner,
  SimpleGrid,
  Flex,
} from "@chakra-ui/react";
import { Link } from "react-router-dom";
import { useAdminStore, AdminProduct } from "../../store/adminStore";
import { useUserStore } from "../../store/userStore";
import { toaster } from "../../components/ui/toaster";

const STATUS_FILTERS = [
  { key: "", label: "All" },
  { key: "active", label: "Active" },
  { key: "inactive", label: "Inactive" },
  { key: "low_stock", label: "Low Stock" },
  { key: "out_of_stock", label: "Out of Stock" },
];

function getStockBadge(qty: number, isActive: boolean) {
  if (!isActive) return { color: "#6b7280", bg: "rgba(107,114,128,0.15)", label: "Inactive" };
  if (qty === 0) return { color: "#ef4444", bg: "rgba(239,68,68,0.15)", label: "Out of Stock" };
  if (qty <= 10) return { color: "#eab308", bg: "rgba(234,179,8,0.15)", label: `${qty} left` };
  return { color: "#10b981", bg: "rgba(16,185,129,0.15)", label: `${qty} in stock` };
}

const AdminProductsPage: React.FC = () => {
  const { token } = useUserStore();
  const {
    products, loading, fetchProducts, deleteProduct, updateStock,
  } = useAdminStore();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [editingStock, setEditingStock] = useState<number | null>(null);
  const [stockValue, setStockValue] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);

  const loadProducts = useCallback(() => {
    if (!token) return;
    fetchProducts(token, {
      search: search || undefined,
      status: statusFilter || undefined,
    });
  }, [token, search, statusFilter, fetchProducts]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      loadProducts();
    }, 400);
    return () => clearTimeout(timer);
  }, [search]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleStockSave = async (productId: number) => {
    if (!token) return;
    const qty = parseInt(stockValue, 10);
    if (isNaN(qty) || qty < 0) return;
    try {
      await updateStock(token, productId, qty);
      setEditingStock(null);
      setStockValue("");
      toaster.create({ title: "Stock updated", description: `Quantity set to ${qty}`, type: "success", duration: 2500 });
    } catch (e) {
      toaster.create({ title: "Failed to update stock", description: (e as Error).message, type: "error", duration: 4000 });
    }
  };

  const handleDelete = async (productId: number) => {
    if (!token) return;
    try {
      await deleteProduct(token, productId);
      setDeleteConfirm(null);
      toaster.create({ title: "Product deactivated", type: "success", duration: 2500 });
    } catch (e) {
      toaster.create({ title: "Failed to delete", description: (e as Error).message, type: "error", duration: 4000 });
    }
  };

  return (
    <Box>
      {/* Header */}
      <HStack justify="space-between" mb={6} flexWrap="wrap" gap={3}>
        <Box>
          <Text fontSize="2xl" fontWeight="800" color="white">
            Products
          </Text>
          <Text fontSize="sm" color="whiteAlpha.500">
            {products.length} products found
          </Text>
        </Box>
        <Link to="/admin/products/new" style={{ textDecoration: "none" }}>
          <Box
            bg="#f97316"
            px={5}
            py={2.5}
            borderRadius="xl"
            cursor="pointer"
            _hover={{ bg: "#ea580c" }}
            transition="all 0.2s"
          >
            <Text fontSize="sm" fontWeight="700" color="white">
              + Add Product
            </Text>
          </Box>
        </Link>
      </HStack>

      {/* Search & Filters */}
      <Box
        bg="rgba(255,255,255,0.03)"
        border="1px solid rgba(255,255,255,0.06)"
        borderRadius="2xl"
        p={5}
        mb={6}
      >
        <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
          <Input
            placeholder="Search by name or SKU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            bg="rgba(255,255,255,0.05)"
            border="1px solid rgba(255,255,255,0.1)"
            borderRadius="xl"
            color="white"
            fontSize="sm"
            _placeholder={{ color: "whiteAlpha.400" }}
            _focus={{ borderColor: "#f97316", boxShadow: "0 0 0 1px #f97316" }}
          />
          <HStack gap={2} flexWrap="wrap">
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
        </SimpleGrid>
      </Box>

      {/* Loading */}
      {loading && (
        <VStack py={12}>
          <Spinner size="lg" color="#f97316" />
        </VStack>
      )}

      {/* Product Table */}
      {!loading && (
        <VStack align="stretch" gap={2}>
          {/* Table Header */}
          <Flex
            display={{ base: "none", lg: "flex" }}
            px={5}
            py={3}
            borderRadius="xl"
            bg="rgba(255,255,255,0.03)"
            border="1px solid rgba(255,255,255,0.04)"
          >
            <Box flex={3}><Text fontSize="xs" fontWeight="700" color="whiteAlpha.500" textTransform="uppercase">Product</Text></Box>
            <Box flex={1}><Text fontSize="xs" fontWeight="700" color="whiteAlpha.500" textTransform="uppercase">SKU</Text></Box>
            <Box flex={1}><Text fontSize="xs" fontWeight="700" color="whiteAlpha.500" textTransform="uppercase">Category</Text></Box>
            <Box flex={1}><Text fontSize="xs" fontWeight="700" color="whiteAlpha.500" textTransform="uppercase">Price</Text></Box>
            <Box flex={1}><Text fontSize="xs" fontWeight="700" color="whiteAlpha.500" textTransform="uppercase">Stock</Text></Box>
            <Box flex={1.5}><Text fontSize="xs" fontWeight="700" color="whiteAlpha.500" textTransform="uppercase">Actions</Text></Box>
          </Flex>

          {/* Product Rows */}
          {products.length === 0 ? (
            <Box
              bg="rgba(255,255,255,0.03)"
              border="1px solid rgba(255,255,255,0.06)"
              borderRadius="xl"
              p={12}
              textAlign="center"
            >
              <Text fontSize="3xl" mb={3}>📦</Text>
              <Text fontWeight="600" color="whiteAlpha.600">No products found</Text>
              <Text fontSize="sm" color="whiteAlpha.400">Try adjusting your search or filters</Text>
            </Box>
          ) : (
            products.map((product) => (
              <ProductRow
                key={product.id}
                product={product}
                editingStock={editingStock}
                stockValue={stockValue}
                deleteConfirm={deleteConfirm}
                onEditStock={(id) => {
                  setEditingStock(id);
                  setStockValue(String(product.quantity_in_stock));
                }}
                onStockChange={setStockValue}
                onStockSave={handleStockSave}
                onStockCancel={() => { setEditingStock(null); setStockValue(""); }}
                onDeleteClick={(id) => setDeleteConfirm(id)}
                onDeleteConfirm={handleDelete}
                onDeleteCancel={() => setDeleteConfirm(null)}
              />
            ))
          )}
        </VStack>
      )}
    </Box>
  );
};

/** Single product row */
interface ProductRowProps {
  product: AdminProduct;
  editingStock: number | null;
  stockValue: string;
  deleteConfirm: number | null;
  onEditStock: (id: number) => void;
  onStockChange: (v: string) => void;
  onStockSave: (id: number) => void;
  onStockCancel: () => void;
  onDeleteClick: (id: number) => void;
  onDeleteConfirm: (id: number) => void;
  onDeleteCancel: () => void;
}

const ProductRow: React.FC<ProductRowProps> = ({
  product, editingStock, stockValue, deleteConfirm,
  onEditStock, onStockChange, onStockSave, onStockCancel,
  onDeleteClick, onDeleteConfirm, onDeleteCancel,
}) => {
  const badge = getStockBadge(product.quantity_in_stock, product.is_active);
  const isDeleting = deleteConfirm === product.id;

  return (
    <Box
      bg="rgba(255,255,255,0.03)"
      border="1px solid rgba(255,255,255,0.06)"
      borderRadius="xl"
      overflow="hidden"
      _hover={{ bg: "rgba(255,255,255,0.05)", borderColor: "rgba(255,255,255,0.1)" }}
      transition="all 0.2s"
    >
      {/* Desktop layout */}
      <Flex
        display={{ base: "none", lg: "flex" }}
        px={5}
        py={4}
        align="center"
      >
        {/* Product Name + Image */}
        <HStack flex={3} gap={3} overflow="hidden">
          <Box
            w="40px"
            h="40px"
            borderRadius="lg"
            bg="rgba(255,255,255,0.06)"
            flexShrink={0}
            overflow="hidden"
          >
            {product.image_url && (
              <img
                src={product.image_url}
                alt={product.name}
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            )}
          </Box>
          <Text fontSize="sm" fontWeight="600" color="white" lineClamp={1}>
            {product.name}
          </Text>
        </HStack>

        {/* SKU */}
        <Box flex={1}>
          <Text fontSize="xs" color="whiteAlpha.500" fontFamily="mono">
            {product.sku}
          </Text>
        </Box>

        {/* Category */}
        <Box flex={1}>
          <Badge
            bg="rgba(59,130,246,0.1)"
            color="#60a5fa"
            borderRadius="full"
            px={2}
            py={0.5}
            fontSize="2xs"
          >
            {product.category}
          </Badge>
        </Box>

        {/* Price */}
        <Box flex={1}>
          <Text fontSize="sm" fontWeight="600" color="white">
            ₹{product.price.toLocaleString("en-IN")}
          </Text>
        </Box>

        {/* Stock */}
        <Box flex={1}>
          {editingStock === product.id ? (
            <HStack gap={1}>
              <Input
                value={stockValue}
                onChange={(e) => onStockChange(e.target.value)}
                size="sm"
                w="60px"
                bg="rgba(255,255,255,0.1)"
                border="1px solid rgba(249,115,22,0.4)"
                borderRadius="md"
                color="white"
                fontSize="xs"
                textAlign="center"
                onKeyDown={(e) => {
                  if (e.key === "Enter") onStockSave(product.id);
                  if (e.key === "Escape") onStockCancel();
                }}
                autoFocus
              />
              <Box
                as="button"
                onClick={() => onStockSave(product.id)}
                px={2}
                py={1}
                borderRadius="md"
                bg="rgba(16,185,129,0.2)"
                color="#10b981"
                fontSize="xs"
                cursor="pointer"
                _hover={{ bg: "rgba(16,185,129,0.3)" }}
              >
                ✓
              </Box>
              <Box
                as="button"
                onClick={onStockCancel}
                px={2}
                py={1}
                borderRadius="md"
                bg="rgba(239,68,68,0.2)"
                color="#ef4444"
                fontSize="xs"
                cursor="pointer"
                _hover={{ bg: "rgba(239,68,68,0.3)" }}
              >
                ✕
              </Box>
            </HStack>
          ) : (
            <Badge
              bg={badge.bg}
              color={badge.color}
              borderRadius="full"
              px={2.5}
              py={0.5}
              fontSize="2xs"
              fontWeight="700"
              cursor="pointer"
              onClick={() => onEditStock(product.id)}
              _hover={{ opacity: 0.8 }}
            >
              {badge.label}
            </Badge>
          )}
        </Box>

        {/* Actions */}
        <HStack flex={1.5} gap={2}>
          <Link to={`/admin/products/${product.id}/edit`} style={{ textDecoration: "none" }}>
            <Box
              px={3}
              py={1.5}
              borderRadius="lg"
              bg="rgba(59,130,246,0.1)"
              border="1px solid rgba(59,130,246,0.2)"
              cursor="pointer"
              _hover={{ bg: "rgba(59,130,246,0.2)" }}
              transition="all 0.2s"
            >
              <Text fontSize="xs" fontWeight="600" color="#60a5fa">Edit</Text>
            </Box>
          </Link>
          <Box
            px={3}
            py={1.5}
            borderRadius="lg"
            bg="rgba(249,115,22,0.1)"
            border="1px solid rgba(249,115,22,0.2)"
            cursor="pointer"
            _hover={{ bg: "rgba(249,115,22,0.2)" }}
            transition="all 0.2s"
            onClick={() => onEditStock(product.id)}
          >
            <Text fontSize="xs" fontWeight="600" color="#fb923c">Stock</Text>
          </Box>
          {isDeleting ? (
            <HStack gap={1}>
              <Box
                as="button"
                px={2}
                py={1.5}
                borderRadius="lg"
                bg="rgba(239,68,68,0.2)"
                cursor="pointer"
                onClick={() => onDeleteConfirm(product.id)}
                _hover={{ bg: "rgba(239,68,68,0.3)" }}
              >
                <Text fontSize="xs" fontWeight="700" color="#ef4444">Yes</Text>
              </Box>
              <Box
                as="button"
                px={2}
                py={1.5}
                borderRadius="lg"
                bg="rgba(255,255,255,0.05)"
                cursor="pointer"
                onClick={onDeleteCancel}
              >
                <Text fontSize="xs" fontWeight="600" color="whiteAlpha.500">No</Text>
              </Box>
            </HStack>
          ) : (
            <Box
              px={3}
              py={1.5}
              borderRadius="lg"
              bg="rgba(239,68,68,0.08)"
              border="1px solid rgba(239,68,68,0.15)"
              cursor="pointer"
              _hover={{ bg: "rgba(239,68,68,0.15)" }}
              transition="all 0.2s"
              onClick={() => onDeleteClick(product.id)}
            >
              <Text fontSize="xs" fontWeight="600" color="#f87171">Delete</Text>
            </Box>
          )}
        </HStack>
      </Flex>

      {/* Mobile layout */}
      <Box display={{ base: "block", lg: "none" }} p={4}>
        <HStack justify="space-between" mb={3}>
          <HStack gap={3} overflow="hidden" flex={1}>
            <Box
              w="36px"
              h="36px"
              borderRadius="lg"
              bg="rgba(255,255,255,0.06)"
              flexShrink={0}
              overflow="hidden"
            >
              {product.image_url && (
                <img
                  src={product.image_url}
                  alt={product.name}
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              )}
            </Box>
            <VStack align="start" gap={0} overflow="hidden">
              <Text fontSize="sm" fontWeight="600" color="white" lineClamp={1}>
                {product.name}
              </Text>
              <Text fontSize="2xs" color="whiteAlpha.400">
                {product.sku} · {product.category}
              </Text>
            </VStack>
          </HStack>
          <Badge bg={badge.bg} color={badge.color} borderRadius="full" px={2} fontSize="2xs">
            {badge.label}
          </Badge>
        </HStack>
        <HStack justify="space-between">
          <Text fontSize="sm" fontWeight="700" color="white">
            ₹{product.price.toLocaleString("en-IN")}
          </Text>
          <HStack gap={2}>
            <Link to={`/admin/products/${product.id}/edit`} style={{ textDecoration: "none" }}>
              <Text fontSize="xs" color="#60a5fa" fontWeight="600">Edit</Text>
            </Link>
            {isDeleting ? (
              <HStack gap={1}>
                <Text
                  fontSize="xs"
                  color="#ef4444"
                  fontWeight="700"
                  cursor="pointer"
                  onClick={() => onDeleteConfirm(product.id)}
                >
                  Confirm
                </Text>
                <Text
                  fontSize="xs"
                  color="whiteAlpha.500"
                  cursor="pointer"
                  onClick={onDeleteCancel}
                >
                  Cancel
                </Text>
              </HStack>
            ) : (
              <Text
                fontSize="xs"
                color="#f87171"
                fontWeight="600"
                cursor="pointer"
                onClick={() => onDeleteClick(product.id)}
              >
                Delete
              </Text>
            )}
          </HStack>
        </HStack>
      </Box>
    </Box>
  );
};

export default AdminProductsPage;
