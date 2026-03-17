/**
 * Vehicle Store (Zustand)
 * Manages vehicle brand and model selection state
 * Handles API calls for fetching brands and models
 */

import { create } from "zustand";
import { devtools } from "zustand/middleware";

interface Brand {
  id: number;
  name: string;
  logo_url?: string;
}

interface VehicleModel {
  id: number;
  name: string;
  year: number;
  brand_id: number;
  brand: Brand;
}

interface VehicleStore {
  // State
  // BUG FIX #32: Change selectedBrand/selectedModel to number type for type consistency
  selectedBrand: number | null;
  selectedModel: number | null;
  brands: Brand[];
  vehicleModels: VehicleModel[];
  loading: boolean;
  error: string | null;

  // Actions
  setBrand: (brandId: number | null) => void;
  setModel: (modelId: number | null) => void;
  loadBrands: () => Promise<void>;
  loadVehicleModels: (brandId: number) => Promise<void>;
  reset: () => void;
}

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:8000/api";

export const useVehicleStore = create<VehicleStore>()(
  devtools(
    (set) => ({
      // Initial State
      selectedBrand: null,
      selectedModel: null,
      brands: [],
      vehicleModels: [],
      loading: false,
      error: null,

      // Actions
      setBrand: (brandId: number | null) =>
        set({ selectedBrand: brandId }, false, "vehicle/setBrand"),

      setModel: (modelId: number | null) =>
        set({ selectedModel: modelId }, false, "vehicle/setModel"),

      /**
       * Fetch all vehicle brands from API
       */
      loadBrands: async () => {
        set({ loading: true, error: null });
        try {
          const response = await fetch(`${API_BASE_URL}/vehicles/brands`, {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
            },
          });

          if (!response.ok) {
            throw new Error(`Failed to fetch brands: ${response.statusText}`);
          }

          const data = await response.json();
          set(
            { brands: data, loading: false },
            false,
            "vehicle/loadBrands/success",
          );
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : "Failed to load brands";
          set(
            { error: errorMessage, loading: false },
            false,
            "vehicle/loadBrands/failure",
          );
          throw error;
        }
      },

      /**
       * Fetch vehicle models for a specific brand
       */
      loadVehicleModels: async (brandId: number) => {
        set({ loading: true, error: null });
        try {
          const response = await fetch(
            `${API_BASE_URL}/vehicles/models?brand_id=${brandId}`,
            {
              method: "GET",
              headers: {
                "Content-Type": "application/json",
              },
            },
          );

          if (!response.ok) {
            throw new Error(
              `Failed to fetch vehicle models: ${response.statusText}`,
            );
          }

          const data = await response.json();
          set(
            { vehicleModels: data, loading: false },
            false,
            "vehicle/loadVehicleModels/success",
          );
        } catch (error) {
          const errorMessage =
            error instanceof Error
              ? error.message
              : "Failed to load vehicle models";
          set(
            { error: errorMessage, loading: false },
            false,
            "vehicle/loadVehicleModels/failure",
          );
          throw error;
        }
      },

      /**
       * Reset to initial state
       */
      reset: () =>
        set(
          {
            selectedBrand: null,
            selectedModel: null,
            brands: [],
            vehicleModels: [],
            loading: false,
            error: null,
          },
          false,
          "vehicle/reset",
        ),
    }),
    { name: "VehicleStore" },
  ),
);
