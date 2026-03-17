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
  selectedBrand: string;
  selectedModel: string;
  brands: Brand[];
  vehicleModels: VehicleModel[];
  loading: boolean;
  error: string | null;

  // Actions
  setBrand: (brandId: string) => void;
  setModel: (modelId: string) => void;
  loadBrands: () => Promise<void>;
  loadVehicleModels: (brandId: string) => Promise<void>;
  reset: () => void;
}

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:8000/api";

export const useVehicleStore = create<VehicleStore>()(
  devtools(
    (set) => ({
      // Initial State
      selectedBrand: "",
      selectedModel: "",
      brands: [],
      vehicleModels: [],
      loading: false,
      error: null,

      // Actions
      setBrand: (brandId: string) =>
        set({ selectedBrand: brandId }, false, "vehicle/setBrand"),

      setModel: (modelId: string) =>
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
      loadVehicleModels: async (brandId: string) => {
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
            selectedBrand: "",
            selectedModel: "",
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
