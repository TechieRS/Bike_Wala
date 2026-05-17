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
  Button,
} from "@chakra-ui/react";
import { useNavigate, useParams } from "react-router-dom";
import {
  useAdminStore,
  AdminProduct,
  VehicleModelOption,
} from "../../store/adminStore";
import { useUserStore } from "../../store/userStore";
import { toaster } from "../../components/ui/toaster";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:8000/api";

const CATEGORY_OPTIONS = [
  "Crash Guard",
  "Fog Lights",
  "Top Box",
  "Frame Slider",
  "Handlebar",
  "Radiator Guard",
  "Mounts",
  "Engine Guard",
  "Tail Tidy",
  "Visor",
  "Pannier Box",
  "Saddle Stay",
];

interface FormData {
  title: string;
  name: string;
  description: string;
  price: string;
  cost_price: string;
  category: string;
  sku: string;
  quantity_in_stock: string;
  reorder_threshold: string;
  image_url: string;
  thumbnail_url: string;
  image_urls: string;
  bike_model_compatibility: string;
  colors: string;
  sizes: string;
  vehicle_model_ids: number[];
  color_images: Record<string, string>;
}

const INITIAL_FORM: FormData = {
  title: "",
  name: "",
  description: "",
  price: "",
  cost_price: "",
  category: CATEGORY_OPTIONS[0],
  sku: "",
  quantity_in_stock: "0",
  reorder_threshold: "5",
  image_url: "",
  thumbnail_url: "",
  image_urls: "",
  bike_model_compatibility: "",
  colors: "",
  sizes: "",
  vehicle_model_ids: [],
  color_images: {},
};

interface AdminProductFormPageProps {
  returnPath?: string;
}

const AdminProductFormPage: React.FC<AdminProductFormPageProps> = ({
  returnPath = "/admin/products",
}) => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const { token } = useUserStore();
  const {
    products,
    vehicleModels,
    loading,
    fetchProducts,
    fetchVehicleModels,
    createProduct,
    updateProduct,
  } = useAdminStore();

  const [form, setForm] = useState<FormData>(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingEdit, setLoadingEdit] = useState(isEditing);
  const [uploading, setUploading] = useState<
    "image_url" | "thumbnail_url" | "gallery" | null
  >(null);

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
      title: product.title || product.name,
      name: product.name,
      description: product.description || "",
      price: String(product.price),
      cost_price: String(product.cost_price || 0),
      category: product.category,
      sku: product.sku,
      quantity_in_stock: String(product.quantity_in_stock),
      reorder_threshold: String(product.reorder_threshold || 5),
      image_url: product.image_url || "",
      thumbnail_url: product.thumbnail_url || "",
      image_urls: (product.image_urls || []).join(", "),
      bike_model_compatibility: (product.bike_model_compatibility || []).join(
        ", ",
      ),
      colors: product.available_colors.join(", "),
      sizes: product.available_sizes.join(", "),
      vehicle_model_ids: product.vehicle_model_ids || [],
      color_images: product.color_images || {},
    });
  };

  const uploadImage = async (
    field: "image_url" | "thumbnail_url" | "gallery",
    file: File,
  ) => {
    if (!token) return;
    setUploading(field);
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch(`${API_BASE_URL}/admin/upload-image`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body,
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Image upload failed");
      }
      const data = await res.json();
      const url = data.url as string;
      if (field === "image_url") {
        setForm((prev) => ({ ...prev, image_url: url }));
      } else if (field === "thumbnail_url") {
        setForm((prev) => ({ ...prev, thumbnail_url: url }));
      } else {
        setForm((prev) => {
          const existing = prev.image_urls
            .split(",")
            .map((v) => v.trim())
            .filter(Boolean);
          return { ...prev, image_urls: [...existing, url].join(", ") };
        });
      }
      toaster.create({
        title: "Image uploaded",
        type: "success",
        duration: 2200,
      });
    } catch (e) {
      toaster.create({
        title: "Upload failed",
        description: (e as Error).message,
        type: "error",
        duration: 3200,
      });
    } finally {
      setUploading(null);
    }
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
    if (!form.name.trim()) {
      setError("Name is required");
      setSaving(false);
      return;
    }
    if (!form.title.trim()) {
      setError("Title is required");
      setSaving(false);
      return;
    }
    if (!form.sku.trim()) {
      setError("SKU is required");
      setSaving(false);
      return;
    }
    const price = parseFloat(form.price);
    if (isNaN(price) || price <= 0) {
      setError("Price must be a positive number");
      setSaving(false);
      return;
    }
    const costPrice = parseFloat(form.cost_price || "0");
    if (isNaN(costPrice) || costPrice < 0) {
      setError("Cost must be zero or greater");
      setSaving(false);
      return;
    }

    const payload: Record<string, unknown> = {
      title: form.title.trim(),
      name: form.name.trim(),
      description: form.description.trim() || null,
      price,
      cost_price: costPrice,
      category: form.category,
      sku: form.sku.trim(),
      quantity_in_stock: parseInt(form.quantity_in_stock, 10) || 0,
      reorder_threshold: parseInt(form.reorder_threshold, 10) || 5,
      image_url: form.image_url.trim() || null,
      thumbnail_url: form.thumbnail_url.trim() || null,
      image_urls: form.image_urls
        ? form.image_urls
            .split(",")
            .map((url) => url.trim())
            .filter(Boolean)
        : null,
      bike_model_compatibility: form.bike_model_compatibility
        ? form.bike_model_compatibility
            .split(",")
            .map((m) => m.trim())
            .filter(Boolean)
        : null,
      available_colors: form.colors
        ? form.colors
            .split(",")
            .map((c) => c.trim())
            .filter(Boolean)
        : null,
      available_sizes: form.sizes
        ? form.sizes
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        : null,
      color_images:
        Object.keys(form.color_images).length > 0 ? form.color_images : null,
    };

    if (form.vehicle_model_ids.length > 0) {
      payload.vehicle_model_ids = form.vehicle_model_ids;
    }

    try {
      if (isEditing) {
        await updateProduct(token, parseInt(id!, 10), payload);
        toaster.create({
          title: "Product updated",
          type: "success",
          duration: 2500,
        });
      } else {
        await createProduct(token, payload);
        toaster.create({
          title: "Product created",
          description: payload.name as string,
          type: "success",
          duration: 2500,
        });
      }
      navigate(returnPath);
    } catch (e) {
      setError((e as Error).message);
      toaster.create({
        title: "Error",
        description: (e as Error).message,
        type: "error",
        duration: 4000,
      });
    } finally {
      setSaving(false);
    }
  };

  if (loadingEdit) {
    return (
      <VStack py={20}>
        <Spinner size="xl" color="#f97316" />
        <Text color="whiteAlpha.500" fontSize="sm">
          Loading product...
        </Text>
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
    <Box maxW="980px" pb={{ base: 28, md: 8 }}>
      <Box
        mb={6}
        bg="linear-gradient(132deg, rgba(249,115,22,0.24) 0%, rgba(6,182,212,0.2) 46%, rgba(8,13,27,0.86) 100%)"
        border="1px solid rgba(255,255,255,0.17)"
        borderRadius="3xl"
        p={{ base: 4, md: 6 }}
        position="relative"
        overflow="hidden"
      >
        <Box
          position="absolute"
          right="-35px"
          top="-50px"
          w="180px"
          h="180px"
          borderRadius="full"
          bg="rgba(255,255,255,0.12)"
          filter="blur(24px)"
          pointerEvents="none"
        />
        <Box
          position="absolute"
          left="-70px"
          bottom="-85px"
          w="220px"
          h="220px"
          borderRadius="full"
          bg="rgba(6,182,212,0.2)"
          filter="blur(28px)"
          pointerEvents="none"
        />
        <HStack
          justify="space-between"
          gap={3}
          flexWrap="wrap"
          position="relative"
        >
          <Box>
            <Text
              fontSize={{ base: "2xl", md: "3xl" }}
              fontWeight="900"
              color="white"
              letterSpacing="-0.02em"
            >
              {isEditing ? "Edit Product" : "Add New Product"}
            </Text>
            <Text fontSize="sm" color="whiteAlpha.800">
              {isEditing
                ? "Tune listing details, stock pressure and compatibility in one place."
                : "Launch a new listing with race-ready pricing, stock and fitment mapping."}
            </Text>
          </Box>
          <LinkButton
            onClick={() => navigate(returnPath)}
            label="Back to Products"
          />
        </HStack>
      </Box>

      <HStack justify="space-between" mb={6} flexWrap="wrap" gap={3}>
        <Box>
          <Text fontSize="2xl" fontWeight="800" color="white">
            {isEditing ? "Edit Product" : "Add New Product"}
          </Text>
          <Text fontSize="sm" color="whiteAlpha.500">
            {isEditing
              ? "Update product details and inventory"
              : "Create a new product listing"}
          </Text>
        </Box>
        <LinkButton onClick={() => navigate(returnPath)} label="Cancel" />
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
          <Text fontSize="sm" color="#ef4444" fontWeight="600">
            {error}
          </Text>
        </Box>
      )}

      {/* Form */}
      <VStack align="stretch" gap={6}>
        {/* Basic Info */}
        <FormSection title="📋 Basic Information">
          <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
            <FormField
              label="Title *"
              value={form.title}
              onChange={(v) => handleChange("title", v)}
              placeholder="e.g. Crash Guard for Royal Enfield Classic"
            />
            <FormField
              label="Product Name *"
              value={form.name}
              onChange={(v) => handleChange("name", v)}
              placeholder="e.g. Premium Crash Guard"
            />
            <FormField
              label="SKU *"
              value={form.sku}
              onChange={(v) => handleChange("sku", v)}
              placeholder="e.g. CG-SS-001"
            />
            <FormField
              label="Compatible Bike Models"
              value={form.bike_model_compatibility}
              onChange={(v) => handleChange("bike_model_compatibility", v)}
              placeholder="e.g. RE Classic 350, Hunter 350"
            />
          </SimpleGrid>
          <FormField
            label="Description"
            value={form.description}
            onChange={(v) => handleChange("description", v)}
            placeholder="Product description..."
            isTextarea
          />
        </FormSection>

        {/* Pricing & Stock */}
        <FormSection title="💰 Pricing & Inventory">
          <SimpleGrid columns={{ base: 1, md: 4 }} gap={4}>
            <FormField
              label="Price (₹) *"
              value={form.price}
              onChange={(v) => handleChange("price", v)}
              placeholder="e.g. 3499"
              type="number"
            />
            <FormField
              label="Cost (₹)"
              value={form.cost_price}
              onChange={(v) => handleChange("cost_price", v)}
              placeholder="e.g. 2200"
              type="number"
            />
            <FormField
              label="Stock Quantity"
              value={form.quantity_in_stock}
              onChange={(v) => handleChange("quantity_in_stock", v)}
              placeholder="0"
              type="number"
            />
            <FormField
              label="Low Stock Threshold"
              value={form.reorder_threshold}
              onChange={(v) => handleChange("reorder_threshold", v)}
              placeholder="5"
              type="number"
            />
            <Box>
              <Text
                fontSize="xs"
                fontWeight="600"
                color="whiteAlpha.600"
                mb={1.5}
              >
                Category *
              </Text>
              <select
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
                value={form.category}
                onChange={(e) => handleChange("category", e.target.value)}
              >
                {CATEGORY_OPTIONS.map((cat) => (
                  <option
                    key={cat}
                    value={cat}
                    style={{ background: "#1a1a2e", color: "white" }}
                  >
                    {cat}
                  </option>
                ))}
              </select>
            </Box>
          </SimpleGrid>
        </FormSection>

        {/* Images */}
        <FormSection title="🖼️ Images">
          <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
            <FormField
              label="Image URL"
              value={form.image_url}
              onChange={(v) => handleChange("image_url", v)}
              placeholder="/static/products/image.png"
            />
            <FormField
              label="Thumbnail URL"
              value={form.thumbnail_url}
              onChange={(v) => handleChange("thumbnail_url", v)}
              placeholder="/static/products/thumb.png"
            />
          </SimpleGrid>
          <FormField
            label="Gallery Image URLs"
            value={form.image_urls}
            onChange={(v) => handleChange("image_urls", v)}
            placeholder="comma-separated urls"
          />
          <SimpleGrid columns={{ base: 1, md: 3 }} gap={3}>
            <Box>
              <Text fontSize="xs" color="whiteAlpha.500" mb={1}>
                Upload Main Image
              </Text>
              <Input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) uploadImage("image_url", file);
                }}
                bg="rgba(255,255,255,0.05)"
                border="1px solid rgba(255,255,255,0.1)"
                color="whiteAlpha.700"
                size="sm"
              />
            </Box>
            <Box>
              <Text fontSize="xs" color="whiteAlpha.500" mb={1}>
                Upload Thumbnail
              </Text>
              <Input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) uploadImage("thumbnail_url", file);
                }}
                bg="rgba(255,255,255,0.05)"
                border="1px solid rgba(255,255,255,0.1)"
                color="whiteAlpha.700"
                size="sm"
              />
            </Box>
            <Box>
              <Text fontSize="xs" color="whiteAlpha.500" mb={1}>
                Upload Gallery Image
              </Text>
              <Input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) uploadImage("gallery", file);
                }}
                bg="rgba(255,255,255,0.05)"
                border="1px solid rgba(255,255,255,0.1)"
                color="whiteAlpha.700"
                size="sm"
              />
            </Box>
          </SimpleGrid>
          {uploading && (
            <HStack>
              <Spinner size="sm" color="#f97316" />
              <Text fontSize="xs" color="whiteAlpha.500">
                Uploading image...
              </Text>
            </HStack>
          )}
          {(form.image_url || form.thumbnail_url) && (
            <HStack gap={4} mt={3}>
              {form.image_url && (
                <Box
                  w="80px"
                  h="80px"
                  borderRadius="xl"
                  overflow="hidden"
                  bg="rgba(255,255,255,0.05)"
                  border="1px solid rgba(255,255,255,0.1)"
                >
                  <img
                    src={form.image_url}
                    alt="Preview"
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                    }}
                  />
                </Box>
              )}
            </HStack>
          )}
        </FormSection>

        {/* Variants */}
        <FormSection title="🎨 Variants">
          <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
            <FormField
              label="Colors (comma-separated)"
              value={form.colors}
              onChange={(v) => handleChange("colors", v)}
              placeholder="e.g. Black, Silver, Red"
            />
            <FormField
              label="Sizes (comma-separated)"
              value={form.sizes}
              onChange={(v) => handleChange("sizes", v)}
              placeholder="e.g. S, M, L or Universal"
            />
          </SimpleGrid>
          {/* Color Tags Preview */}
          {form.colors && (
            <HStack gap={2} mt={2} flexWrap="wrap">
              {form.colors
                .split(",")
                .map((c) => c.trim())
                .filter(Boolean)
                .map((color) => (
                  <Box
                    key={color}
                    px={3}
                    py={1}
                    borderRadius="full"
                    bg="rgba(249,115,22,0.1)"
                    border="1px solid rgba(249,115,22,0.25)"
                  >
                    <Text fontSize="xs" color="#fb923c" fontWeight="600">
                      {color}
                    </Text>
                  </Box>
                ))}
            </HStack>
          )}

          {/* Color Image Mapping */}
          {form.colors && (
            <Box mt={4} pt={4} borderTop="1px solid rgba(255,255,255,0.06)">
              <Text
                fontSize="xs"
                fontWeight="700"
                color="whiteAlpha.600"
                mb={3}
                textTransform="uppercase"
              >
                Color-Specific Image URLs
              </Text>
              <VStack align="stretch" gap={3}>
                {form.colors
                  .split(",")
                  .map((c) => c.trim())
                  .filter(Boolean)
                  .map((color) => (
                    <HStack key={color} gap={3}>
                      <Box
                        w="100px"
                        px={2}
                        py={1.5}
                        bg="rgba(255,255,255,0.04)"
                        border="1px solid rgba(255,255,255,0.08)"
                        borderRadius="md"
                      >
                        <Text
                          fontSize="xs"
                          color="whiteAlpha.700"
                          fontWeight="600"
                          textAlign="center"
                          truncate
                        >
                          {color}
                        </Text>
                      </Box>
                      <Input
                        flex={1}
                        size="sm"
                        placeholder={`URL for ${color} version...`}
                        value={form.color_images[color] || ""}
                        onChange={(e) => {
                          const newMapping = {
                            ...form.color_images,
                            [color]: e.target.value,
                          };
                          setForm((prev) => ({
                            ...prev,
                            color_images: newMapping,
                          }));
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
                  <Text
                    fontSize="xs"
                    fontWeight="700"
                    color="whiteAlpha.500"
                    mb={2}
                    textTransform="uppercase"
                  >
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
                          bg={
                            selected
                              ? "rgba(249,115,22,0.15)"
                              : "rgba(255,255,255,0.04)"
                          }
                          border={
                            selected
                              ? "1px solid rgba(249,115,22,0.4)"
                              : "1px solid rgba(255,255,255,0.08)"
                          }
                          cursor="pointer"
                          onClick={() => toggleVehicleModel(vm.id)}
                          _hover={{
                            bg: selected
                              ? "rgba(249,115,22,0.2)"
                              : "rgba(255,255,255,0.08)",
                          }}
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
        <HStack
          gap={3}
          pt={4}
          position={{ base: "fixed", md: "static" }}
          left={{ base: 0, md: "auto" }}
          right={{ base: 0, md: "auto" }}
          bottom={{ base: 0, md: "auto" }}
          p={{ base: 4, md: 0 }}
          bg={{ base: "rgba(11,18,32,0.96)", md: "transparent" }}
          borderTop={{ base: "1px solid rgba(255,255,255,0.1)", md: "none" }}
          zIndex={210}
          backdropFilter={{ base: "blur(10px)", md: "none" }}
        >
          <Button
            onClick={handleSubmit}
            disabled={saving}
            bg="#f97316"
            color="white"
            _hover={{ bg: "#ea580c" }}
            px={8}
            minW={{ base: "58%", md: "220px" }}
          >
            {saving && <Spinner size="sm" color="white" mr={2} />}
            {saving
              ? "Saving..."
              : isEditing
                ? "Update Product"
                : "Create Product"}
          </Button>
          <Button
            onClick={() => navigate(returnPath)}
            variant="outline"
            borderColor="whiteAlpha.300"
            color="whiteAlpha.800"
            _hover={{ bg: "whiteAlpha.100" }}
            px={8}
            minW={{ base: "40%", md: "150px" }}
          >
            Cancel
          </Button>
        </HStack>
      </VStack>
    </Box>
  );
};

const LinkButton: React.FC<{ onClick: () => void; label: string }> = ({
  onClick,
  label,
}) => (
  <Button
    onClick={onClick}
    variant="outline"
    borderColor="whiteAlpha.300"
    color="whiteAlpha.800"
    _hover={{ bg: "whiteAlpha.100" }}
    size="sm"
  >
    {label}
  </Button>
);

/** Form Section Wrapper */
const FormSection: React.FC<{ title: string; children: React.ReactNode }> = ({
  title,
  children,
}) => (
  <Box
    bg="linear-gradient(180deg, rgba(255,255,255,0.05), rgba(255,255,255,0.02))"
    border="1px solid rgba(255,255,255,0.08)"
    borderRadius="2xl"
    p={{ base: 4, md: 6 }}
    _hover={{ borderColor: "rgba(249,115,22,0.25)" }}
    transition="all 0.25s ease"
  >
    <Text fontSize="md" fontWeight="700" color="white" mb={4}>
      {title}
    </Text>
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
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  isTextarea,
}) => (
  <Box>
    <Text fontSize="xs" fontWeight="600" color="whiteAlpha.600" mb={1.5}>
      {label}
    </Text>
    {isTextarea ? (
      <textarea
        style={{
          width: "100%",
          background: "rgba(255,255,255,0.05)",
          border: "1px solid rgba(255,255,255,0.1)",
          borderRadius: "12px",
          color: "white",
          fontSize: "14px",
          padding: "10px 16px",
          resize: "vertical",
          outline: "none",
        }}
        rows={3}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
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
