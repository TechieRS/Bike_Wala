/**
 * AdminProductFormPage
 * Create / Edit product form with all fields, validation, and vehicle compatibility.
 */

import React, { useEffect, useState } from "react";
import {
  Box,
  Text,
  VStack,
  HStack,
  Input,
  Spinner,
  SimpleGrid,
  Flex,
} from "@chakra-ui/react";
import { useNavigate, useParams } from "react-router-dom";
import { useAdminStore, AdminProduct, VehicleModelOption } from "../../store/adminStore";
import { useUserStore } from "../../store/userStore";
import { toaster } from "../../components/ui/toaster";

const CATEGORY_OPTIONS = [
  "Crash Guard", "Fog Lights", "Top Box", "Frame Slider", "Handlebar",
  "Radiator Guard", "Mounts", "Engine Guard", "Tail Tidy", "Visor",
  "Pannier Box", "Saddle Stay",
];

interface FormData {
  name: string;
  description: string;
  price: string;
  category: string;
  sku: string;
  quantity_in_stock: string;
  image_url: string;
  thumbnail_url: string;
  colors: string;
  sizes: string;
  vehicle_model_ids: number[];
  color_images: Record<string, string>;
}

const INITIAL_FORM: FormData = {
  name: "",
  description: "",
  price: "",
  category: CATEGORY_OPTIONS[0],
  sku: "",
  quantity_in_stock: "0",
  image_url: "",
  thumbnail_url: "",
  colors: "",
  sizes: "",
  vehicle_model_ids: [],
  color_images: {},
};

const AdminProductFormPage: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const { token } = useUserStore();
  const {
    products, vehicleModels, loading,
    fetchProducts, fetchVehicleModels,
    createProduct, updateProduct,
  } = useAdminStore();

  const [form, setForm] = useState<FormData>(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingEdit, setLoadingEdit] = useState(isEditing);

  // Load vehicle models
  useEffect(() => {
    if (token) {
      fetchVehicleModels(token);
    }
  }, [token, fetchVehicleModels]);

  // Load existing product for editing
  useEffect(() => {
    if (!isEditing || !token) return;

    const productId = parseInt(id!, 10);
    const existing = products.find((p) => p.id === productId);

    if (existing) {
      populateForm(existing);
      setLoadingEdit(false);
    } else {
      // Fetch products if not already loaded
      fetchProducts(token).then(() => {
        setLoadingEdit(false);
      });
    }
  }, [isEditing, id, token]); // eslint-disable-line react-hooks/exhaustive-deps

  // Populate form when products load
  useEffect(() => {
    if (!isEditing || loadingEdit) return;
    const productId = parseInt(id!, 10);
    const existing = products.find((p) => p.id === productId);
    if (existing) {
      populateForm(existing);
    }
  }, [products, isEditing, id, loadingEdit]);

  const populateForm = (product: AdminProduct) => {
    setForm({
      name: product.name,
      description: product.description || "",
      price: String(product.price),
      category: product.category,
      sku: product.sku,
      quantity_in_stock: String(product.quantity_in_stock),
      image_url: product.image_url || "",
      thumbnail_url: product.thumbnail_url || "",
      colors: product.available_colors.join(", "),
      sizes: product.available_sizes.join(", "),
      vehicle_model_ids: [],
      color_images: product.color_images || {},
    });
  };

  const handleChange = (field: keyof FormData, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const toggleVehicleModel = (vmId: number) => {
    setForm((prev) => ({
      ...prev,
      vehicle_model_ids: prev.vehicle_model_ids.includes(vmId)
        ? prev.vehicle_model_ids.filter((id) => id !== vmId)
        : [...prev.vehicle_model_ids, vmId],
    }));
  };

  const handleSubmit = async () => {
    if (!token) return;
    setError(null);
    setSaving(true);

    // Validate
    if (!form.name.trim()) { setError("Name is required"); setSaving(false); return; }
    if (!form.sku.trim()) { setError("SKU is required"); setSaving(false); return; }
    const price = parseFloat(form.price);
    if (isNaN(price) || price <= 0) { setError("Price must be a positive number"); setSaving(false); return; }

    const payload: Record<string, unknown> = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      price,
      category: form.category,
      sku: form.sku.trim(),
      quantity_in_stock: parseInt(form.quantity_in_stock, 10) || 0,
      image_url: form.image_url.trim() || null,
      thumbnail_url: form.thumbnail_url.trim() || null,
      available_colors: form.colors
        ? form.colors.split(",").map((c) => c.trim()).filter(Boolean)
        : null,
      available_sizes: form.sizes
        ? form.sizes.split(",").map((s) => s.trim()).filter(Boolean)
        : null,
      color_images: Object.keys(form.color_images).length > 0 ? form.color_images : null,
    };

    if (form.vehicle_model_ids.length > 0) {
      payload.vehicle_model_ids = form.vehicle_model_ids;
    }

    try {
      if (isEditing) {
        await updateProduct(token, parseInt(id!, 10), payload);
        toaster.create({ title: "Product updated", type: "success", duration: 2500 });
      } else {
        await createProduct(token, payload);
        toaster.create({ title: "Product created", description: payload.name as string, type: "success", duration: 2500 });
      }
      navigate("/admin/products");
    } catch (e) {
      setError((e as Error).message);
      toaster.create({ title: "Error", description: (e as Error).message, type: "error", duration: 4000 });
    } finally {
      setSaving(false);
    }
  };

  if (loadingEdit) {
    return (
      <VStack py={20}>
        <Spinner size="xl" color="#f97316" />
        <Text color="whiteAlpha.500" fontSize="sm">Loading product...</Text>
      </VStack>
    );
  }

  // Group vehicle models by brand
  const vmByBrand: Record<string, VehicleModelOption[]> = {};
  vehicleModels.forEach((vm) => {
    if (!vmByBrand[vm.brand_name]) vmByBrand[vm.brand_name] = [];
    vmByBrand[vm.brand_name].push(vm);
  });

  return (
    <Box maxW="900px">
      {/* Header */}
      <HStack justify="space-between" mb={6}>
        <Box>
          <Text fontSize="2xl" fontWeight="800" color="white">
            {isEditing ? "Edit Product" : "Add New Product"}
          </Text>
          <Text fontSize="sm" color="whiteAlpha.500">
            {isEditing ? "Update product details and inventory" : "Create a new product listing"}
          </Text>
        </Box>
        <Box
          as="button"
          onClick={() => navigate("/admin/products")}
          px={4}
          py={2}
          borderRadius="xl"
          bg="rgba(255,255,255,0.05)"
          border="1px solid rgba(255,255,255,0.1)"
          cursor="pointer"
          _hover={{ bg: "rgba(255,255,255,0.08)" }}
          transition="all 0.2s"
        >
          <Text fontSize="sm" color="whiteAlpha.600">Cancel</Text>
        </Box>
      </HStack>

      {/* Error */}
      {error && (
        <Box
          bg="rgba(239,68,68,0.1)"
          border="1px solid rgba(239,68,68,0.3)"
          borderRadius="xl"
          px={5}
          py={3}
          mb={6}
        >
          <Text fontSize="sm" color="#ef4444" fontWeight="600">{error}</Text>
        </Box>
      )}

      {/* Form */}
      <VStack align="stretch" gap={6}>
        {/* Basic Info */}
        <FormSection title="📋 Basic Information">
          <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
            <FormField label="Product Name *" value={form.name} onChange={(v) => handleChange("name", v)} placeholder="e.g. Premium Crash Guard" />
            <FormField label="SKU *" value={form.sku} onChange={(v) => handleChange("sku", v)} placeholder="e.g. CG-SS-001" />
          </SimpleGrid>
          <FormField label="Description" value={form.description} onChange={(v) => handleChange("description", v)} placeholder="Product description..." isTextarea />
        </FormSection>

        {/* Pricing & Stock */}
        <FormSection title="💰 Pricing & Inventory">
          <SimpleGrid columns={{ base: 1, md: 3 }} gap={4}>
            <FormField label="Price (₹) *" value={form.price} onChange={(v) => handleChange("price", v)} placeholder="e.g. 3499" type="number" />
            <FormField label="Stock Quantity" value={form.quantity_in_stock} onChange={(v) => handleChange("quantity_in_stock", v)} placeholder="0" type="number" />
            <Box>
              <Text fontSize="xs" fontWeight="600" color="whiteAlpha.600" mb={1.5}>Category *</Text>
              <Box
                as="select"
                w="100%"
                bg="rgba(255,255,255,0.05)"
                border="1px solid rgba(255,255,255,0.1)"
                borderRadius="xl"
                color="white"
                fontSize="sm"
                px={4}
                py={2.5}
                value={form.category}
                onChange={(e: React.ChangeEvent<HTMLSelectElement>) => handleChange("category", e.target.value)}
                css={{
                  "& option": {
                    background: "#1a1a2e",
                    color: "white",
                  },
                }}
              >
                {CATEGORY_OPTIONS.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </Box>
            </Box>
          </SimpleGrid>
        </FormSection>

        {/* Images */}
        <FormSection title="🖼️ Images">
          <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
            <FormField label="Image URL" value={form.image_url} onChange={(v) => handleChange("image_url", v)} placeholder="/static/products/image.png" />
            <FormField label="Thumbnail URL" value={form.thumbnail_url} onChange={(v) => handleChange("thumbnail_url", v)} placeholder="/static/products/thumb.png" />
          </SimpleGrid>
          {(form.image_url || form.thumbnail_url) && (
            <HStack gap={4} mt={3}>
              {form.image_url && (
                <Box w="80px" h="80px" borderRadius="xl" overflow="hidden" bg="rgba(255,255,255,0.05)" border="1px solid rgba(255,255,255,0.1)">
                  <img src={form.image_url} alt="Preview" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                </Box>
              )}
            </HStack>
          )}
        </FormSection>

        {/* Variants */}
        <FormSection title="🎨 Variants">
          <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
            <FormField label="Colors (comma-separated)" value={form.colors} onChange={(v) => handleChange("colors", v)} placeholder="e.g. Black, Silver, Red" />
            <FormField label="Sizes (comma-separated)" value={form.sizes} onChange={(v) => handleChange("sizes", v)} placeholder="e.g. S, M, L or Universal" />
          </SimpleGrid>
          {/* Color Tags Preview */}
          {form.colors && (
            <HStack gap={2} mt={2} flexWrap="wrap">
              {form.colors.split(",").map((c) => c.trim()).filter(Boolean).map((color) => (
                <Box
                  key={color}
                  px={3}
                  py={1}
                  borderRadius="full"
                  bg="rgba(249,115,22,0.1)"
                  border="1px solid rgba(249,115,22,0.25)"
                >
                  <Text fontSize="xs" color="#fb923c" fontWeight="600">{color}</Text>
                </Box>
              ))}
            </HStack>
          )}

          {/* Color Image Mapping */}
          {form.colors && (
            <Box mt={4} pt={4} borderTop="1px solid rgba(255,255,255,0.06)">
              <Text fontSize="xs" fontWeight="700" color="whiteAlpha.600" mb={3} textTransform="uppercase">
                Color-Specific Image URLs
              </Text>
              <VStack align="stretch" gap={3}>
                {form.colors.split(",").map((c) => c.trim()).filter(Boolean).map((color) => (
                  <HStack key={color} gap={3}>
                    <Box
                      w="100px"
                      px={2}
                      py={1.5}
                      bg="rgba(255,255,255,0.04)"
                      border="1px solid rgba(255,255,255,0.08)"
                      borderRadius="md"
                    >
                      <Text fontSize="xs" color="whiteAlpha.700" fontWeight="600" textAlign="center" truncate>
                        {color}
                      </Text>
                    </Box>
                    <Input
                      flex={1}
                      size="sm"
                      placeholder={`URL for ${color} version...`}
                      value={form.color_images[color] || ""}
                      onChange={(e) => {
                        const newMapping = { ...form.color_images, [color]: e.target.value };
                        setForm(prev => ({ ...prev, color_images: newMapping }));
                      }}
                      bg="rgba(255,255,255,0.05)"
                      border="1px solid rgba(255,255,255,0.1)"
                      borderRadius="lg"
                      color="white"
                      fontSize="xs"
                    />
                  </HStack>
                ))}
              </VStack>
            </Box>
          )}
        </FormSection>

        {/* Vehicle Compatibility */}
        <FormSection title="🏍️ Vehicle Compatibility">
          <Text fontSize="xs" color="whiteAlpha.400" mb={3}>
            Select which vehicles this product is compatible with (optional)
          </Text>
          {loading ? (
            <Spinner size="sm" color="#f97316" />
          ) : (
            <VStack align="stretch" gap={4}>
              {Object.entries(vmByBrand).map(([brand, models]) => (
                <Box key={brand}>
                  <Text fontSize="xs" fontWeight="700" color="whiteAlpha.500" mb={2} textTransform="uppercase">
                    {brand}
                  </Text>
                  <Flex gap={2} flexWrap="wrap">
                    {models.map((vm) => {
                      const selected = form.vehicle_model_ids.includes(vm.id);
                      return (
                        <Box
                          key={vm.id}
                          px={3}
                          py={1.5}
                          borderRadius="full"
                          bg={selected ? "rgba(249,115,22,0.15)" : "rgba(255,255,255,0.04)"}
                          border={selected ? "1px solid rgba(249,115,22,0.4)" : "1px solid rgba(255,255,255,0.08)"}
                          cursor="pointer"
                          onClick={() => toggleVehicleModel(vm.id)}
                          _hover={{ bg: selected ? "rgba(249,115,22,0.2)" : "rgba(255,255,255,0.08)" }}
                          transition="all 0.2s"
                        >
                          <Text
                            fontSize="xs"
                            fontWeight={selected ? "700" : "500"}
                            color={selected ? "#f97316" : "whiteAlpha.600"}
                          >
                            {vm.name} ({vm.year})
                          </Text>
                        </Box>
                      );
                    })}
                  </Flex>
                </Box>
              ))}
            </VStack>
          )}
        </FormSection>

        {/* Submit */}
        <HStack gap={3} pt={4}>
          <Box
            as="button"
            onClick={handleSubmit}
            bg="#f97316"
            px={8}
            py={3}
            borderRadius="xl"
            cursor={saving ? "not-allowed" : "pointer"}
            opacity={saving ? 0.7 : 1}
            _hover={{ bg: "#ea580c" }}
            transition="all 0.2s"
            disabled={saving}
          >
            <HStack gap={2}>
              {saving && <Spinner size="sm" color="white" />}
              <Text fontSize="sm" fontWeight="700" color="white">
                {saving ? "Saving..." : isEditing ? "Update Product" : "Create Product"}
              </Text>
            </HStack>
          </Box>
          <Box
            as="button"
            onClick={() => navigate("/admin/products")}
            px={8}
            py={3}
            borderRadius="xl"
            bg="rgba(255,255,255,0.05)"
            border="1px solid rgba(255,255,255,0.1)"
            cursor="pointer"
            _hover={{ bg: "rgba(255,255,255,0.08)" }}
            transition="all 0.2s"
          >
            <Text fontSize="sm" color="whiteAlpha.600">Cancel</Text>
          </Box>
        </HStack>
      </VStack>
    </Box>
  );
};

/** Form Section Wrapper */
const FormSection: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <Box
    bg="rgba(255,255,255,0.03)"
    border="1px solid rgba(255,255,255,0.06)"
    borderRadius="2xl"
    p={6}
  >
    <Text fontSize="md" fontWeight="700" color="white" mb={4}>{title}</Text>
    <VStack align="stretch" gap={4}>
      {children}
    </VStack>
  </Box>
);

/** Form Field */
interface FormFieldProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  isTextarea?: boolean;
}

const FormField: React.FC<FormFieldProps> = ({
  label, value, onChange, placeholder, type = "text", isTextarea,
}) => (
  <Box>
    <Text fontSize="xs" fontWeight="600" color="whiteAlpha.600" mb={1.5}>{label}</Text>
    {isTextarea ? (
      <Box
        as="textarea"
        w="100%"
        bg="rgba(255,255,255,0.05)"
        border="1px solid rgba(255,255,255,0.1)"
        borderRadius="xl"
        color="white"
        fontSize="sm"
        px={4}
        py={2.5}
        rows={3}
        value={value}
        onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => onChange(e.target.value)}
        placeholder={placeholder}
        _placeholder={{ color: "whiteAlpha.300" }}
        _focus={{ borderColor: "#f97316", outline: "none", boxShadow: "0 0 0 1px #f97316" }}
        css={{ resize: "vertical" }}
      />
    ) : (
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        type={type}
        bg="rgba(255,255,255,0.05)"
        border="1px solid rgba(255,255,255,0.1)"
        borderRadius="xl"
        color="white"
        fontSize="sm"
        _placeholder={{ color: "whiteAlpha.300" }}
        _focus={{ borderColor: "#f97316", boxShadow: "0 0 0 1px #f97316" }}
      />
    )}
  </Box>
);

export default AdminProductFormPage;
