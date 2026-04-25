/**
 * Admin Store (Zustand)
 * Manages admin dashboard stats, product CRUD, orders, reviews, and customers
 */

import { create } from "zustand";
import { devtools } from "zustand/middleware";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:8000/api";

export interface AdminProduct {
  id: number;
  product_id: string;
  title: string | null;
  name: string;
  description: string | null;
  price: number;
  cost_price: number;
  quantity_in_stock: number;
  reorder_threshold: number;
  stock_status: "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";
  category: string;
  image_url: string | null;
  thumbnail_url: string | null;
  image_urls: string[];
  sku: string;
  bike_model_compatibility: string[];
  is_active: boolean;
  available_colors: string[];
  available_sizes: string[];
  color_images: Record<string, string>;
  vehicle_model_ids: number[];
  avg_rating: number;
  review_count: number;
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

export interface AdminOrder {
  id: number;
  order_id: string;
  user_name: string;
  user_email: string;
  total_amount: number;
  status: string;
  item_count: number;
  shipping_address: string;
  city: string;
  state: string;
  pincode: string;
  payment_status: string;
  payment_method: string | null;
  created_at: string;
  items: {
    name: string;
    image_url: string | null;
    quantity: number;
    color: string | null;
    size: string | null;
    unit_price: number;
  }[];
}

export interface AdminReview {
  id: number;
  product_id: number;
  product_name: string;
  product_image: string | null;
  user_name: string;
  user_email: string;
  rating: number;
  title: string | null;
  text: string;
  comment: string | null;
  is_approved: boolean;
  is_hidden: boolean;
  admin_reply: string | null;
  created_at: string;
  updated_at?: string | null;
  moderated_at?: string | null;
  is_verified_purchase?: boolean;
}

export interface AdminCustomer {
  id: number;
  user_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  order_count: number;
  total_spent: number;
  created_at: string;
}

interface AdminStore {
  // State
  stats: DashboardStats | null;
  products: AdminProduct[];
  categories: { name: string; count: number }[];
  vehicleModels: VehicleModelOption[];
  orders: AdminOrder[];
  reviews: AdminReview[];
  customers: AdminCustomer[];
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
  fetchOrders: (token: string, params?: { status?: string; page?: number }) => Promise<void>;
  fetchReviews: (
    token: string,
    params?: { product_id?: number; rating?: number; page?: number; moderation_status?: string }
  ) => Promise<void>;
  fetchCustomers: (token: string, params?: { search?: string; page?: number }) => Promise<void>;
  createProduct: (token: string, data: Record<string, unknown>) => Promise<AdminProduct>;
  updateProduct: (token: string, id: number, data: Record<string, unknown>) => Promise<AdminProduct>;
  deleteProduct: (token: string, id: number) => Promise<void>;
  updateStock: (token: string, id: number, quantity: number) => Promise<void>;
  updateOrderStatus: (token: string, orderId: string, status: string) => Promise<void>;
  deleteReview: (token: string, reviewId: number) => Promise<void>;
  moderateReview: (
    token: string,
    reviewId: number,
    data: { is_approved?: boolean; is_hidden?: boolean; admin_reply?: string }
  ) => Promise<void>;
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
      orders: [],
      reviews: [],
      customers: [],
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

      fetchOrders: async (token, params = {}) => {
        try {
          const query = new URLSearchParams();
          if (params.status) query.set("status", params.status);
          if (params.page) query.set("page", String(params.page));
          query.set("limit", "50");

          const res = await fetch(
            `${API_BASE_URL}/admin/orders?${query.toString()}`,
            { headers: authHeaders(token) }
          );
          if (!res.ok) throw new Error("Failed to load orders");
          const data = await res.json();
          set({ orders: data }, false, "admin/fetchOrders");
        } catch (e) {
          set({ error: (e as Error).message });
        }
      },

      fetchReviews: async (token, params = {}) => {
        try {
          const query = new URLSearchParams();
          if (params.product_id) query.set("product_id", String(params.product_id));
          if (params.rating) query.set("rating", String(params.rating));
          if (params.page) query.set("page", String(params.page));
          if (params.moderation_status) query.set("moderation_status", params.moderation_status);
          query.set("limit", "50");

          const res = await fetch(
            `${API_BASE_URL}/admin/reviews?${query.toString()}`,
            { headers: authHeaders(token) }
          );
          if (!res.ok) throw new Error("Failed to load reviews");
          const data = await res.json();
          set({ reviews: data }, false, "admin/fetchReviews");
        } catch (e) {
          set({ error: (e as Error).message });
        }
      },

      fetchCustomers: async (token, params = {}) => {
        try {
          const query = new URLSearchParams();
          if (params.search) query.set("search", params.search);
          if (params.page) query.set("page", String(params.page));
          query.set("limit", "50");

          const res = await fetch(
            `${API_BASE_URL}/admin/customers?${query.toString()}`,
            { headers: authHeaders(token) }
          );
          if (!res.ok) throw new Error("Failed to load customers");
          const data = await res.json();
          set({ customers: data }, false, "admin/fetchCustomers");
        } catch (e) {
          set({ error: (e as Error).message });
        }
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
        const updated = await res.json();
        set(
          (state) => ({
            products: state.products.map((p) =>
              p.id === id
                ? {
                    ...p,
                    quantity_in_stock: updated.quantity_in_stock,
                    stock_status: updated.stock_status,
                    reorder_threshold: updated.reorder_threshold,
                  }
                : p
            ),
          }),
          false,
          "admin/updateStock"
        );
      },

      updateOrderStatus: async (token, orderId, status) => {
        const res = await fetch(`${API_BASE_URL}/admin/orders/${orderId}/status`, {
          method: "PATCH",
          headers: authHeaders(token),
          body: JSON.stringify({ status }),
        });
        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.detail || "Failed to update order status");
        }
        set(
          (state) => ({
            orders: state.orders.map((o) =>
              o.order_id === orderId ? { ...o, status } : o
            ),
          }),
          false,
          "admin/updateOrderStatus"
        );
      },

      deleteReview: async (token, reviewId) => {
        const res = await fetch(`${API_BASE_URL}/admin/reviews/${reviewId}`, {
          method: "DELETE",
          headers: authHeaders(token),
        });
        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.detail || "Failed to delete review");
        }
        set(
          (state) => ({
            reviews: state.reviews.filter((r) => r.id !== reviewId),
          }),
          false,
          "admin/deleteReview"
        );
      },

      moderateReview: async (token, reviewId, data) => {
        const res = await fetch(`${API_BASE_URL}/admin/reviews/${reviewId}/moderate`, {
          method: "PATCH",
          headers: authHeaders(token),
          body: JSON.stringify(data),
        });
        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.detail || "Failed to moderate review");
        }
        set(
          (state) => ({
            reviews: state.reviews.map((r) =>
              r.id === reviewId
                ? {
                    ...r,
                    is_approved: data.is_approved ?? r.is_approved,
                    is_hidden: data.is_hidden ?? r.is_hidden,
                    admin_reply: data.admin_reply ?? r.admin_reply,
                  }
                : r
            ),
          }),
          false,
          "admin/moderateReview"
        );
      },
    }),
    { name: "AdminStore", enabled: import.meta.env.DEV }
  )
);
