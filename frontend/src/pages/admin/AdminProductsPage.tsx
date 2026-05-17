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
  Button,
} from "@chakra-ui/react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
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

function getStockBadge(qty: number, isActive: boolean, stockStatus?: string) {
  if (!isActive)
    return {
      color: "#6b7280",
      bg: "rgba(107,114,128,0.15)",
      label: "Inactive",
    };
  if (stockStatus === "OUT_OF_STOCK" || qty === 0)
    return {
      color: "#ef4444",
      bg: "rgba(239,68,68,0.15)",
      label: "Out of Stock",
    };
  if (stockStatus === "LOW_STOCK")
    return {
      color: "#eab308",
      bg: "rgba(234,179,8,0.15)",
      label: `${qty} left`,
    };
  return {
    color: "#10b981",
    bg: "rgba(16,185,129,0.15)",
    label: `${qty} in stock`,
  };
}

type SortBy = "title" | "price" | "cost" | "stock" | "rating";

const AdminProductsPage: React.FC = () => {
  const { token } = useUserStore();
  const {
    products,
    categories,
    loading,
    fetchProducts,
    fetchCategories,
    deleteProduct,
    updateStock,
  } = useAdminStore();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [editingStock, setEditingStock] = useState<number | null>(null);
  const [stockValue, setStockValue] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);
  const [sortBy, setSortBy] = useState<SortBy>("title");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

  const loadProducts = useCallback(() => {
    if (!token) return;
    fetchProducts(token, {
      search: search || undefined,
      status: statusFilter || undefined,
      category: categoryFilter || undefined,
    });
  }, [token, search, statusFilter, categoryFilter, fetchProducts]);

  useEffect(() => {
    loadProducts();
    if (token) fetchCategories(token);
  }, [loadProducts, token, fetchCategories]);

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
      toaster.create({
        title: "Stock updated",
        description: `Quantity set to ${qty}`,
        type: "success",
        duration: 2500,
      });
    } catch (e) {
      toaster.create({
        title: "Failed to update stock",
        description: (e as Error).message,
        type: "error",
        duration: 4000,
      });
    }
  };

  const inventorySummary = {
    total: products.length,
    active: products.filter((p) => p.is_active).length,
    low: products.filter((p) => p.is_active && p.stock_status === "LOW_STOCK")
      .length,
    out: products.filter((p) => p.is_active && p.quantity_in_stock === 0)
      .length,
    units: products.reduce((sum, p) => sum + p.quantity_in_stock, 0),
    value: products.reduce((sum, p) => sum + p.price * p.quantity_in_stock, 0),
  };

  const handleDelete = async (productId: number) => {
    if (!token) return;
    try {
      await deleteProduct(token, productId);
      setDeleteConfirm(null);
      toaster.create({
        title: "Product deactivated",
        type: "success",
        duration: 2500,
      });
    } catch (e) {
      toaster.create({
        title: "Failed to delete",
        description: (e as Error).message,
        type: "error",
        duration: 4000,
      });
    }
  };

  const toggleSort = (field: SortBy) => {
    if (sortBy === field) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
      return;
    }
    setSortBy(field);
    setSortDir("asc");
  };

  const sortedProducts = [...products].sort((a, b) => {
    const modifier = sortDir === "asc" ? 1 : -1;
    if (sortBy === "title") {
      return (a.title || a.name).localeCompare(b.title || b.name) * modifier;
    }
    if (sortBy === "price") return (a.price - b.price) * modifier;
    if (sortBy === "cost") return (a.cost_price - b.cost_price) * modifier;
    if (sortBy === "stock")
      return (a.quantity_in_stock - b.quantity_in_stock) * modifier;
    return (a.avg_rating - b.avg_rating) * modifier;
  });

  return (
    <Box>
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42 }}
      >
        <Box
          mb={6}
          bg="linear-gradient(132deg, rgba(249,115,22,0.24), rgba(6,182,212,0.2) 50%, rgba(8,13,27,0.86))"
          border="1px solid rgba(255,255,255,0.16)"
          borderRadius="3xl"
          p={{ base: 4, md: 6 }}
          position="relative"
          overflow="hidden"
        >
          <Box
            position="absolute"
            left="-90px"
            bottom="-100px"
            w="270px"
            h="270px"
            borderRadius="full"
            bg="rgba(6,182,212,0.2)"
            filter="blur(40px)"
            pointerEvents="none"
          />
          <Box
            position="absolute"
            right="-40px"
            top="-50px"
            w="220px"
            h="220px"
            borderRadius="full"
            bg="rgba(255,255,255,0.14)"
            filter="blur(30px)"
            pointerEvents="none"
          />
          <HStack
            justify="space-between"
            mb={5}
            flexWrap="wrap"
            gap={3}
            position="relative"
          >
            <Box>
              <Text
                fontSize={{ base: "2xl", md: "3xl" }}
                fontWeight="900"
                color="white"
                letterSpacing="-0.02em"
              >
                Product Race Deck
              </Text>
              <Text fontSize="sm" color="whiteAlpha.800">
                Ultra-fast listing operations for catalog pressure, stock, and
                margin decisions
              </Text>
            </Box>
            <HStack gap={2} flexWrap="wrap">
              <Link to="/admin/reviews" style={{ textDecoration: "none" }}>
                <Button
                  size="sm"
                  variant="outline"
                  borderColor="rgba(34,211,238,0.75)"
                  color="#a5f3fc"
                  _hover={{ bg: "rgba(34,211,238,0.12)" }}
                >
                  Review Queue
                </Button>
              </Link>
              <Link to="/admin/products/new" style={{ textDecoration: "none" }}>
                <Button
                  size="sm"
                  bg="#f97316"
                  color="white"
                  _hover={{ bg: "#ea580c" }}
                >
                  + Add Product
                </Button>
              </Link>
            </HStack>
          </HStack>
          <HStack gap={2} flexWrap="wrap" position="relative">
            <Badge
              bg="rgba(255,255,255,0.18)"
              color="white"
              borderRadius="full"
              px={3}
              py={1}
            >
              {products.length} listings
            </Badge>
            <Badge
              bg="rgba(16,185,129,0.2)"
              color="#6ee7b7"
              borderRadius="full"
              px={3}
              py={1}
            >
              {inventorySummary.active} active
            </Badge>
            <Badge
              bg="rgba(234,179,8,0.2)"
              color="#fde68a"
              borderRadius="full"
              px={3}
              py={1}
            >
              {inventorySummary.low} low stock alerts
            </Badge>
            <Badge
              bg="rgba(239,68,68,0.2)"
              color="#fca5a5"
              borderRadius="full"
              px={3}
              py={1}
            >
              {inventorySummary.out} out of stock
            </Badge>
          </HStack>
        </Box>
      </motion.div>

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
          <Button bg="#f97316" color="white" _hover={{ bg: "#ea580c" }}>
            + Add Product
          </Button>
        </Link>
      </HStack>

      <SimpleGrid columns={{ base: 2, md: 6 }} gap={3} mb={6}>
        {[
          { label: "Products", value: inventorySummary.total, color: "white" },
          { label: "Active", value: inventorySummary.active, color: "#10b981" },
          { label: "Low Stock", value: inventorySummary.low, color: "#eab308" },
          { label: "Out", value: inventorySummary.out, color: "#ef4444" },
          { label: "Units", value: inventorySummary.units, color: "#a78bfa" },
          {
            label: "Stock Value",
            value: `₹${inventorySummary.value.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`,
            color: "#60a5fa",
          },
        ].map((item, idx) => (
          <motion.div
            key={item.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: idx * 0.03 }}
            whileHover={{ y: -4 }}
          >
            <Box
              bg="rgba(255,255,255,0.04)"
              border="1px solid rgba(255,255,255,0.08)"
              borderRadius="xl"
              p={4}
            >
              <Text fontSize="xs" color="whiteAlpha.400">
                {item.label}
              </Text>
              <Text fontSize="xl" fontWeight="800" color={item.color}>
                {item.value}
              </Text>
            </Box>
          </motion.div>
        ))}
      </SimpleGrid>

      {/* Search & Filters */}
      <Box
        bg="rgba(255,255,255,0.03)"
        border="1px solid rgba(255,255,255,0.06)"
        borderRadius="2xl"
        p={5}
        mb={6}
      >
        <SimpleGrid columns={{ base: 1, md: 3 }} gap={4}>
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
          <HStack
            gap={2}
            flexWrap="wrap"
            overflowX={{ base: "auto", md: "visible" }}
          >
            {STATUS_FILTERS.map((f) => (
              <Box
                key={f.key}
                px={4}
                py={2}
                borderRadius="full"
                cursor="pointer"
                bg={
                  statusFilter === f.key
                    ? "rgba(249,115,22,0.15)"
                    : "rgba(255,255,255,0.05)"
                }
                border={
                  statusFilter === f.key
                    ? "1px solid rgba(249,115,22,0.4)"
                    : "1px solid rgba(255,255,255,0.08)"
                }
                onClick={() => setStatusFilter(f.key)}
                _hover={{ bg: "rgba(249,115,22,0.1)" }}
                transition="all 0.2s"
                flexShrink={0}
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
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            style={{
              width: "100%",
              background: "rgba(255,255,255,0.05)",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: "12px",
              color: "white",
              fontSize: "14px",
              padding: "10px 16px",
              outline: "none",
            }}
          >
            <option value="" style={{ background: "#1a1a2e", color: "white" }}>
              All categories
            </option>
            {categories.map((cat) => (
              <option
                key={cat.name}
                value={cat.name}
                style={{ background: "#1a1a2e", color: "white" }}
              >
                {cat.name} ({cat.count})
              </option>
            ))}
          </select>
        </SimpleGrid>
        <HStack gap={2} mt={4} flexWrap="wrap">
          {[
            { key: "title", label: "Title" },
            { key: "price", label: "Price" },
            { key: "cost", label: "Cost" },
            { key: "stock", label: "Stock" },
            { key: "rating", label: "Rating" },
          ].map((item) => (
            <Box
              key={item.key}
              px={3}
              py={1.5}
              borderRadius="full"
              cursor="pointer"
              bg={
                sortBy === item.key
                  ? "rgba(59,130,246,0.15)"
                  : "rgba(255,255,255,0.05)"
              }
              border={
                sortBy === item.key
                  ? "1px solid rgba(59,130,246,0.4)"
                  : "1px solid rgba(255,255,255,0.08)"
              }
              onClick={() => toggleSort(item.key as SortBy)}
            >
              <Text
                fontSize="xs"
                color={sortBy === item.key ? "#93c5fd" : "whiteAlpha.600"}
                fontWeight="600"
              >
                {item.label}{" "}
                {sortBy === item.key ? (sortDir === "asc" ? "↑" : "↓") : ""}
              </Text>
            </Box>
          ))}
        </HStack>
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
            <Box flex={3}>
              <Text
                fontSize="xs"
                fontWeight="700"
                color="whiteAlpha.500"
                textTransform="uppercase"
              >
                Product
              </Text>
            </Box>
            <Box flex={1}>
              <Text
                fontSize="xs"
                fontWeight="700"
                color="whiteAlpha.500"
                textTransform="uppercase"
              >
                SKU
              </Text>
            </Box>
            <Box flex={1}>
              <Text
                fontSize="xs"
                fontWeight="700"
                color="whiteAlpha.500"
                textTransform="uppercase"
              >
                Category
              </Text>
            </Box>
            <Box flex={1}>
              <Text
                fontSize="xs"
                fontWeight="700"
                color="whiteAlpha.500"
                textTransform="uppercase"
              >
                Price
              </Text>
            </Box>
            <Box flex={1}>
              <Text
                fontSize="xs"
                fontWeight="700"
                color="whiteAlpha.500"
                textTransform="uppercase"
              >
                Cost
              </Text>
            </Box>
            <Box flex={1}>
              <Text
                fontSize="xs"
                fontWeight="700"
                color="whiteAlpha.500"
                textTransform="uppercase"
              >
                Stock
              </Text>
            </Box>
            <Box flex={1}>
              <Text
                fontSize="xs"
                fontWeight="700"
                color="whiteAlpha.500"
                textTransform="uppercase"
              >
                Rating
              </Text>
            </Box>
            <Box flex={1.5}>
              <Text
                fontSize="xs"
                fontWeight="700"
                color="whiteAlpha.500"
                textTransform="uppercase"
              >
                Actions
              </Text>
            </Box>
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
              <Text fontSize="3xl" mb={3}>
                📦
              </Text>
              <Text fontWeight="600" color="whiteAlpha.600">
                No products found
              </Text>
              <Text fontSize="sm" color="whiteAlpha.400">
                Try adjusting your search or filters
              </Text>
              <Link to="/admin/products/new" style={{ textDecoration: "none" }}>
                <Button
                  mt={5}
                  bg="#f97316"
                  color="white"
                  _hover={{ bg: "#ea580c" }}
                >
                  Create First Product
                </Button>
              </Link>
            </Box>
          ) : (
            sortedProducts.map((product) => (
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
                onStockCancel={() => {
                  setEditingStock(null);
                  setStockValue("");
                }}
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
  product,
  editingStock,
  stockValue,
  deleteConfirm,
  onEditStock,
  onStockChange,
  onStockSave,
  onStockCancel,
  onDeleteClick,
  onDeleteConfirm,
  onDeleteCancel,
}) => {
  const badge = getStockBadge(
    product.quantity_in_stock,
    product.is_active,
    product.stock_status,
  );
  const isDeleting = deleteConfirm === product.id;

  return (
    <Box
      bg="rgba(255,255,255,0.03)"
      border="1px solid rgba(255,255,255,0.06)"
      borderRadius="xl"
      overflow="hidden"
      _hover={{
        bg: "rgba(255,255,255,0.05)",
        borderColor: "rgba(255,255,255,0.1)",
      }}
      transition="all 0.2s"
    >
      {/* Desktop layout */}
      <Flex display={{ base: "none", lg: "flex" }} px={5} py={4} align="center">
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
            {product.title || product.name}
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

        {/* Cost */}
        <Box flex={1}>
          <Text fontSize="sm" fontWeight="600" color="whiteAlpha.800">
            ₹{product.cost_price.toLocaleString("en-IN")}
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

        <Box flex={1}>
          {product.review_count > 0 ? (
            <HStack gap={1}>
              <Text fontSize="xs" color="#f59e0b">
                ★
              </Text>
              <Text fontSize="xs" fontWeight="700" color="white">
                {product.avg_rating.toFixed(1)}
              </Text>
              <Text fontSize="2xs" color="whiteAlpha.400">
                ({product.review_count})
              </Text>
            </HStack>
          ) : (
            <Text fontSize="xs" color="whiteAlpha.300">
              No reviews
            </Text>
          )}
        </Box>

        {/* Actions */}
        <HStack flex={1.5} gap={2}>
          <Link
            to={`/admin/products/${product.id}/edit`}
            style={{ textDecoration: "none" }}
          >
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
              <Text fontSize="xs" fontWeight="600" color="#60a5fa">
                Edit
              </Text>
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
            <Text fontSize="xs" fontWeight="600" color="#fb923c">
              Stock
            </Text>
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
                <Text fontSize="xs" fontWeight="700" color="#ef4444">
                  Yes
                </Text>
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
                <Text fontSize="xs" fontWeight="600" color="whiteAlpha.500">
                  No
                </Text>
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
              <Text fontSize="xs" fontWeight="600" color="#f87171">
                Delete
              </Text>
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
                {product.title || product.name}
              </Text>
              <Text fontSize="2xs" color="whiteAlpha.400">
                {product.sku} · {product.category}
              </Text>
              <Text fontSize="2xs" color="whiteAlpha.400">
                {product.review_count > 0
                  ? `★ ${product.avg_rating.toFixed(1)} (${product.review_count})`
                  : "No reviews"}
              </Text>
            </VStack>
          </HStack>
          <Badge
            bg={badge.bg}
            color={badge.color}
            borderRadius="full"
            px={2}
            fontSize="2xs"
          >
            {badge.label}
          </Badge>
        </HStack>
        <HStack justify="space-between">
          <Text fontSize="sm" fontWeight="700" color="white">
            ₹{product.price.toLocaleString("en-IN")}
          </Text>
          <HStack gap={2}>
            <Link
              to={`/admin/products/${product.id}/edit`}
              style={{ textDecoration: "none" }}
            >
              <Text fontSize="xs" color="#60a5fa" fontWeight="600">
                Edit
              </Text>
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
