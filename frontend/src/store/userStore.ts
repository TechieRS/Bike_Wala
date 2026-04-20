/**
 * User Store (Zustand)
 * Auth state + user info for Razorpay prefill and order creation
 */

import { create } from "zustand";
import { devtools, persist } from "zustand/middleware";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:8000/api";

export interface AuthUser {
  id: number;
  user_id: string;
  email: string;
  phone: string;
  first_name: string;
  last_name: string;
  is_admin?: boolean;
}

export interface ShippingInfo {
  shipping_address: string;
  pincode: string;
  city: string;
  state: string;
}

interface UserStore {
  // Auth
  token: string | null;
  user: (AuthUser & ShippingInfo) | null;

  // Actions
  signup: (data: {
    email: string;
    phone: string;
    first_name: string;
    last_name: string;
    password: string;
  }) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  updateShipping: (info: ShippingInfo) => void;
  updateProfile: (data: { first_name?: string; last_name?: string; phone?: string }) => Promise<void>;
  updateAddress: (data: { address: string; pincode: string; city: string; state: string }) => Promise<void>;
}

export const useUserStore = create<UserStore>()(
  devtools(
    persist(
      (set, get) => ({
        token: null,
        user: null,

        signup: async (data) => {
          const res = await fetch(`${API_BASE_URL}/auth/signup`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
          });

          if (!res.ok) {
            const err = await res.json();
            let message = "Signup failed";
            if (typeof err.detail === "string") {
              message = err.detail;
            } else if (Array.isArray(err.detail)) {
              message = err.detail.map((d: any) => d.msg).join(". ");
            }
            throw new Error(message);
          }

          const { token, user } = await res.json();
          set(
            {
              token,
              user: { ...user, shipping_address: "", pincode: "", city: "", state: "" },
            },
            false,
            "user/signup",
          );
        },

        login: async (email, password) => {
          const res = await fetch(`${API_BASE_URL}/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password }),
          });

          if (!res.ok) {
            const err = await res.json();
            let message = "Login failed";
            if (typeof err.detail === "string") {
              message = err.detail;
            } else if (Array.isArray(err.detail)) {
              message = err.detail.map((d: any) => d.msg).join(". ");
            }
            throw new Error(message);
          }

          const { token, user } = await res.json();
          set(
            {
              token,
              user: { ...user, shipping_address: "", pincode: "", city: "", state: "" },
            },
            false,
            "user/login",
          );
        },

        logout: () => set({ token: null, user: null }, false, "user/logout"),

        updateShipping: (info) =>
          set(
            (state) => ({
              user: state.user ? { ...state.user, ...info } : null,
            }),
            false,
            "user/updateShipping",
          ),

        updateProfile: async (data) => {
          const { token, user } = get();
          if (!token || !user) throw new Error("Not authenticated");
          const res = await fetch(`${API_BASE_URL}/profile`, {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(data),
          });
          if (!res.ok) throw new Error("Failed to update profile");
          set(
            { user: { ...user, ...data } },
            false,
            "user/updateProfile",
          );
        },

        updateAddress: async (data) => {
          const { token, user } = get();
          if (!token || !user) throw new Error("Not authenticated");
          const res = await fetch(`${API_BASE_URL}/profile/address`, {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(data),
          });
          if (!res.ok) throw new Error("Failed to update address");
          set(
            {
              user: {
                ...user,
                shipping_address: data.address,
                pincode: data.pincode,
                city: data.city,
                state: data.state,
              },
            },
            false,
            "user/updateAddress",
          );
        },
      }),
      { name: "bikewala-user" },
    ),
    // Devtools config (only visible in browser devtools extension when enabled)
    { name: "UserStore", enabled: import.meta.env.DEV },
  ),
);
