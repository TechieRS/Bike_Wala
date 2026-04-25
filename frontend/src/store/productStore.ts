/**
 * Product Store (Zustand)
 * Manages products and filtering by vehicle selection
 */

import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

interface Product {
  id: number;
  product_id: string;
  name: string;
  description: string;
  price: number;
  quantity_in_stock: number;
  image_url: string;
  thumbnail_url: string;
  category: string;
  sku: string;
  is_active: boolean;
  created_at: string;
  avg_rating?: number;
  review_count?: number;
}

interface ProductStore {
  // State
  products: Product[];
  filteredProducts: Product[];
  loading: boolean;
  error: string | null;
  selectedCategory: string;

  // Actions
  setProducts: (products: Product[]) => void;
  setFilteredProducts: (products: Product[]) => void;
  setSelectedCategory: (category: string) => void;
  fetchAllProducts: () => Promise<void>;
  fetchProductsByVehicle: (brandId: string, modelId: string) => Promise<void>;
  filterByCategory: (category: string) => void;
  reset: () => void;
}

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

export const useProductStore = create<ProductStore>()(
  devtools(
    (set, get) => ({
      // Initial State
      products: [],
      filteredProducts: [],
      loading: false,
      error: null,
      selectedCategory: 'All',

      // Actions
      setProducts: (products: Product[]) =>
        set({ products, filteredProducts: products }, false, 'product/setProducts'),

      setFilteredProducts: (products: Product[]) =>
        set({ filteredProducts: products }, false, 'product/setFilteredProducts'),

      setSelectedCategory: (category: string) =>
        set({ selectedCategory: category }, false, 'product/setSelectedCategory'),

      /**
       * Fetch all active products (for homepage default view)
       */
      fetchAllProducts: async () => {
        set({ loading: true, error: null });
        try {
          const response = await fetch(
            `${API_BASE_URL}/products/all?sort=newest&limit=20`,
            {
              method: 'GET',
              headers: { 'Content-Type': 'application/json' },
            }
          );

          if (!response.ok) {
            throw new Error(`Failed to fetch products: ${response.statusText}`);
          }

          const data = await response.json();
          set(
            {
              products: data,
              filteredProducts: data,
              loading: false,
              selectedCategory: 'All',
            },
            false,
            'product/fetchAllProducts/success'
          );
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : 'Failed to load products';
          set(
            { error: errorMessage, loading: false },
            false,
            'product/fetchAllProducts/failure'
          );
        }
      },

      /**
       * Fetch products compatible with selected vehicle
       */
      fetchProductsByVehicle: async (brandId: string, modelId: string) => {
        set({ loading: true, error: null });
        try {
          // BUG FIX #4: Validate URL parameters are valid integers
          const brandNum = parseInt(brandId, 10);
          const modelNum = parseInt(modelId, 10);

          if (!Number.isInteger(brandNum) || !Number.isInteger(modelNum)) {
            throw new Error("Invalid brand or model ID");
          }

          const response = await fetch(
            `${API_BASE_URL}/products?brand_id=${brandNum}&model_id=${modelNum}`,
            {
              method: 'GET',
              headers: {
                'Content-Type': 'application/json',
              },
            }
          );

          if (!response.ok) {
            throw new Error(
              `Failed to fetch products: ${response.statusText}`
            );
          }

          const data = await response.json();
          set(
            {
              products: data,
              filteredProducts: data,
              loading: false,
              selectedCategory: 'All', // Reset category filter
            },
            false,
            'product/fetchProductsByVehicle/success'
          );
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : 'Failed to load products';
          set(
            { error: errorMessage, loading: false },
            false,
            'product/fetchProductsByVehicle/failure'
          );
          throw error;
        }
      },

      /**
       * Filter products by category
       */
      filterByCategory: (category: string) => {
        const { products } = get();
        const filtered =
          category === 'All'
            ? products
            : products.filter(
                (p) => p.category.toLowerCase() === category.toLowerCase()
              );

        set(
          { filteredProducts: filtered, selectedCategory: category },
          false,
          'product/filterByCategory'
        );
      },

      /**
       * Reset to initial state
       */
      reset: () =>
        set(
          {
            products: [],
            filteredProducts: [],
            loading: false,
            error: null,
            selectedCategory: 'All',
          },
          false,
          'product/reset'
        ),
    }),
    { name: 'ProductStore' }
  )
);
