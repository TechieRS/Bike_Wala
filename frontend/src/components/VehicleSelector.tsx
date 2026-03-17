/**
 * VehicleSelector Component
 * Allows users to select Vehicle Brand and Model
 * Chakra UI v3 + Framer Motion + Zustand
 * Professional, premium design with subtle interactions
 */

import React, { useEffect, useState } from "react";
import {
  Box,
  Container,
  VStack,
  HStack,
  Button,
  Text,
  Spinner,
  Badge,
  Separator,
  Toaster,
  createToaster,
  Toast,
} from "@chakra-ui/react";
import { motion } from "framer-motion";
import { useVehicleStore } from "../store/vehicleStore";
import { useProductStore } from "../store/productStore";

const MotionBox = motion.create(Box);

const toaster = createToaster({
  placement: "bottom-end",
  pauseOnPageIdle: true,
});

const VehicleSelector: React.FC = () => {
  const {
    selectedBrand,
    selectedModel,
    setBrand,
    setModel,
    brands,
    vehicleModels,
    loadBrands,
    loadVehicleModels,
    loading,
  } = useVehicleStore();

  const { fetchProductsByVehicle } = useProductStore();

  const [isLoadingModels, setIsLoadingModels] = useState(false);

  // When vehicleModels updates in the store, sync to local filtered list
  useEffect(() => {
    if (vehicleModels.length > 0) {
      setIsLoadingModels(false);
    }
  }, [vehicleModels]);

  useEffect(() => {
    const initializeBrands = async () => {
      try {
        await loadBrands();
      } catch (error) {
        // BUG FIX #26: Reference error object in catch block
        const errorMsg = error instanceof Error ? error.message : "Failed to load brands";
        toaster.create({
          title: "Error loading brands",
          description: errorMsg,
          type: "error",
          duration: 4000,
        });
      }
    };

    initializeBrands();
  }, [loadBrands]);

  const handleBrandChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const brandId = e.target.value ? parseInt(e.target.value, 10) : null;
    setBrand(brandId);
    setModel(null);

    if (!brandId) {
      return;
    }

    setIsLoadingModels(true);
    try {
      await loadVehicleModels(brandId);
    } catch (error) {
      // BUG FIX #26: Reference error object in catch block
      const errorMsg = error instanceof Error ? error.message : "Failed to fetch models for this brand";
      toaster.create({
        title: "Error loading models",
        description: errorMsg,
        type: "error",
        duration: 4000,
      });
    }
  };

  const handleModelChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const modelId = e.target.value ? parseInt(e.target.value, 10) : null;
    setModel(modelId);

    if (modelId && selectedBrand) {
      try {
        await fetchProductsByVehicle(selectedBrand.toString(), modelId.toString());
      } catch (error) {
        // BUG FIX #26: Reference error object in catch block
        const errorMsg = error instanceof Error ? error.message : "Failed to fetch products for this vehicle";
        toaster.create({
          title: "Error loading products",
          description: errorMsg,
          type: "error",
          duration: 4000,
        });
      }
    }
  };

  const getSelectedBrandName = () =>
    brands.find((b) => b.id === selectedBrand)?.name ||
    "Select Brand";

  const getSelectedModelName = () =>
    vehicleModels.find((m) => m.id === selectedModel)?.name ||
    "Select Model";

  const selectStyles: React.CSSProperties = {
    width: "100%",
    height: "40px",
    padding: "0 12px",
    border: "1px solid #e2e8f0",
    borderRadius: "6px",
    fontSize: "14px",
    backgroundColor: "white",
    outline: "none",
    appearance: "auto" as const,
  };

  return (
    <MotionBox
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      width="100%"
      mb={8}
    >
      <Toaster toaster={toaster}>
        {(toast) => (
          <Toast.Root>
            <Toast.Indicator />
            <Box flex="1">
              <Toast.Title>{toast.title}</Toast.Title>
              <Toast.Description>{toast.description}</Toast.Description>
            </Box>
            <Toast.CloseTrigger />
          </Toast.Root>
        )}
      </Toaster>
      <Container maxW="container.lg" px={0}>
        <Box
          bg="white"
          borderRadius="lg"
          boxShadow="0 2px 8px rgba(0, 0, 0, 0.06)"
          border="1px solid"
          borderColor="gray.100"
          overflow="hidden"
          p={6}
        >
          <VStack align="stretch" gap={6}>
            {/* Header */}
            <Box>
              <Text fontSize="xl" fontWeight="600" color="gray.900" mb={2}>
                Find Parts for Your Vehicle
              </Text>
              <Text fontSize="sm" color="gray.600">
                Select your vehicle brand and model to view compatible products
              </Text>
            </Box>

            <Separator borderColor="gray.200" />

            {/* Selection Inputs */}
            <HStack
              gap={4}
              align="flex-end"
              flexWrap={{ base: "wrap", md: "nowrap" }}
            >
              {/* Brand Select */}
              <Box flex={1} minW={{ base: "100%", md: "auto" }}>
                <Text
                  as="label"
                  fontSize="sm"
                  fontWeight="600"
                  color="gray.700"
                  mb={2}
                  display="block"
                >
                  Vehicle Brand
                </Text>
                <select
                  value={selectedBrand?.toString() || ""}
                  onChange={handleBrandChange}
                  disabled={loading}
                  style={{
                    ...selectStyles,
                    opacity: loading ? 0.6 : 1,
                    cursor: loading ? "not-allowed" : "pointer",
                  }}
                >
                  <option value="">Select a brand...</option>
                  {loading ? (
                    <option>Loading brands...</option>
                  ) : (
                    brands.map((brand) => (
                      <option key={brand.id} value={brand.id.toString()}>
                        {brand.name}
                      </option>
                    ))
                  )}
                </select>
              </Box>

              {/* Model Select */}
              <Box flex={1} minW={{ base: "100%", md: "auto" }}>
                <Text
                  as="label"
                  fontSize="sm"
                  fontWeight="600"
                  color="gray.700"
                  mb={2}
                  display="block"
                >
                  Vehicle Model
                </Text>
                <select
                  value={selectedModel?.toString() || ""}
                  onChange={handleModelChange}
                  disabled={!selectedBrand || isLoadingModels}
                  style={{
                    ...selectStyles,
                    opacity: !selectedBrand || isLoadingModels ? 0.6 : 1,
                    cursor:
                      !selectedBrand || isLoadingModels
                        ? "not-allowed"
                        : "pointer",
                  }}
                >
                  <option value="">Select a model...</option>
                  {isLoadingModels ? (
                    <option>Loading models...</option>
                  ) : vehicleModels.length > 0 ? (
                    vehicleModels.map((model) => (
                      <option key={model.id} value={model.id.toString()}>
                        {model.name} ({model.year})
                      </option>
                    ))
                  ) : null}
                </select>
              </Box>

              {/* Loading Indicator */}
              {isLoadingModels && (
                <Box display="flex" alignItems="center" justifyContent="center">
                  <Spinner
                    borderWidth="3px"
                    animationDuration="0.65s"
                    color="blue.500"
                    size="sm"
                  />
                </Box>
              )}
            </HStack>

            {/* Selection Summary */}
            {selectedBrand && selectedModel && (
              <MotionBox
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                p={4}
                bg="blue.50"
                borderRadius="md"
                border="1px solid"
                borderColor="blue.200"
              >
                <HStack gap={3} justify="space-between">
                  <HStack gap={2}>
                    <Text fontSize="sm" fontWeight="600" color="gray.900">
                      Selected Vehicle:
                    </Text>
                    <Badge
                      colorPalette="blue"
                      px={3}
                      py={1}
                      borderRadius="full"
                      fontSize="xs"
                    >
                      {getSelectedBrandName()} {getSelectedModelName()}
                    </Badge>
                  </HStack>
                  <Button
                    size="sm"
                    variant="ghost"
                    colorPalette="blue"
                    onClick={() => {
                      setBrand(null);
                      setModel(null);
                    }}
                    _hover={{ bg: "blue.100" }}
                  >
                    Clear
                  </Button>
                </HStack>
              </MotionBox>
            )}
          </VStack>
        </Box>
      </Container>
    </MotionBox>
  );
};

export default VehicleSelector;
