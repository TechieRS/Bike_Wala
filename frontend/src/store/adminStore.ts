/**
 * Admin Store (Zustand)
 * Manages admin dashboard stats and product CRUD operations
 */

import { create } from "zustand";
import { devtools } from "zustand/middleware";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:8000/api";

export interface AdminProduct {
  id: number;
  product_id: string;
  name: string;
  description: string | null;
  price: number;
  quantity_in_stock: number;
  category: string;
  image_url: string | null;
  thumbnail_url: string | null;
  sku: string;
  is_active: boolean;
  available_colors: string[];
  available_sizes: string[];
  color_images: Record<string, string>;
  created_at: string;
  updated_at: string;
}

export interface DashboardStats {
  total_products: number;
  active_products: number;
  low_stock_count: number;
  out_of_stock_count: number;
  total_orders: number;
  total_revenue: number;
  categories_count: number;
}

export interface VehicleModelOption {
  id: number;
  name: string;
  year: number;
  brand_name: string;
}

interface AdminStore {
  // State
  stats: DashboardStats | null;
  products: AdminProduct[];
  categories: { name: string; count: number }[];
  vehicleModels: VehicleModelOption[];
  loading: boolean;
  error: string | null;

  // Actions
  fetchDashboard: (token: string) => Promise<void>;
  fetchProducts: (
    token: string,
    params?: { search?: string; category?: string; status?: string; page?: number }
  ) => Promise<void>;
  fetchCategories: (token: string) => Promise<void>;
  fetchVehicleModels: (token: string) => Promise<void>;
  createProduct: (token: string, data: Record<string, unknown>) => Promise<AdminProduct>;
  updateProduct: (token: string, id: number, data: Record<string, unknown>) => Promise<AdminProduct>;
  deleteProduct: (token: string, id: number) => Promise<void>;
  updateStock: (token: string, id: number, quantity: number) => Promise<void>;
}

function authHeaders(token: string) {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
}

export const useAdminStore = create<AdminStore>()(
  devtools(
    (set, get) => ({
      stats: null,
      products: [],
      categories: [],
      vehicleModels: [],
      loading: false,
      error: null,

      fetchDashboard: async (token) => {
        set({ loading: true, error: null });
        try {
          const res = await fetch(`${API_BASE_URL}/admin/dashboard`, {
            headers: authHeaders(token),
          });
          if (!res.ok) throw new Error("Failed to load dashboard");
          const data = await res.json();
          set({ stats: data, loading: false }, false, "admin/fetchDashboard");
        } catch (e) {
          set({ error: (e as Error).message, loading: false });
        }
      },

      fetchProducts: async (token, params = {}) => {
        set({ loading: true, error: null });
        try {
          const query = new URLSearchParams();
          if (params.search) query.set("search", params.search);
          if (params.category) query.set("category", params.category);
          if (params.status) query.set("status", params.status);
          if (params.page) query.set("page", String(params.page));
          query.set("limit", "50");

          const res = await fetch(
            `${API_BASE_URL}/admin/products?${query.toString()}`,
            { headers: authHeaders(token) }
          );
          if (!res.ok) throw new Error("Failed to load products");
          const data = await res.json();
          set({ products: data, loading: false }, false, "admin/fetchProducts");
        } catch (e) {
          set({ error: (e as Error).message, loading: false });
        }
      },

      fetchCategories: async (token) => {
        try {
          const res = await fetch(`${API_BASE_URL}/admin/categories`, {
            headers: authHeaders(token),
          });
          if (!res.ok) return;
          const data = await res.json();
          set({ categories: data }, false, "admin/fetchCategories");
        } catch { /* silent */ }
      },

      fetchVehicleModels: async (token) => {
        try {
          const res = await fetch(`${API_BASE_URL}/admin/vehicle-models`, {
            headers: authHeaders(token),
          });
          if (!res.ok) return;
          const data = await res.json();
          set({ vehicleModels: data }, false, "admin/fetchVehicleModels");
        } catch { /* silent */ }
      },

      createProduct: async (token, data) => {
        const res = await fetch(`${API_BASE_URL}/admin/products`, {
          method: "POST",
          headers: authHeaders(token),
          body: JSON.stringify(data),
        });
        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.detail || "Failed to create product");
        }
        const product = await res.json();
        // Refresh products list
        get().fetchProducts(token);
        return product;
      },

      updateProduct: async (token, id, data) => {
        const res = await fetch(`${API_BASE_URL}/admin/products/${id}`, {
          method: "PUT",
          headers: authHeaders(token),
          body: JSON.stringify(data),
        });
        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.detail || "Failed to update product");
        }
        const product = await res.json();
        get().fetchProducts(token);
        return product;
      },

      deleteProduct: async (token, id) => {
        const res = await fetch(`${API_BASE_URL}/admin/products/${id}`, {
          method: "DELETE",
          headers: authHeaders(token),
        });
        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.detail || "Failed to delete product");
        }
        get().fetchProducts(token);
      },

      updateStock: async (token, id, quantity) => {
        const res = await fetch(`${API_BASE_URL}/admin/products/${id}/stock`, {
          method: "PATCH",
          headers: authHeaders(token),
          body: JSON.stringify({ quantity }),
        });
        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.detail || "Failed to update stock");
        }
        // Update the product in the local list
        const updated = await res.json();
        set(
          (state) => ({
            products: state.products.map((p) =>
              p.id === id ? { ...p, quantity_in_stock: updated.quantity_in_stock } : p
            ),
          }),
          false,
          "admin/updateStock"
        );
      },
    }),
    { name: "AdminStore", enabled: import.meta.env.DEV }
  )
);
