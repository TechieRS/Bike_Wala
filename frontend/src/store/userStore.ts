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
}

export const useUserStore = create<UserStore>()(
  devtools(
    persist(
      (set) => ({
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
      }),
      { name: "bikewala-user" },
    ),
    // Devtools config (only visible in browser devtools extension when enabled)
    { name: "UserStore", enabled: import.meta.env.DEV },
  ),
);
