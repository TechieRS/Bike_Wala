/**
 * useToast Hook
 * Provides pre-configured toast functions for common app events.
 * Uses Chakra UI's toaster system.
 */

import { toaster } from "../components/ui/toaster";

export const useAppToast = () => {
  const addedToCart = (productName: string) => {
    toaster.create({
      title: "Added to Cart",
      description: `${productName} has been added to your cart.`,
      type: "success",
      duration: 2500,
    });
  };

  const removedFromCart = (productName: string) => {
    toaster.create({
      title: "Removed from Cart",
      description: `${productName} removed from your cart.`,
      type: "info",
      duration: 2000,
    });
  };

  const addedToWishlist = (productName: string) => {
    toaster.create({
      title: "Added to Wishlist ❤️",
      description: `${productName} saved for later.`,
      type: "success",
      duration: 2000,
    });
  };

  const removedFromWishlist = (productName: string) => {
    toaster.create({
      title: "Removed from Wishlist",
      description: `${productName} removed from your wishlist.`,
      type: "info",
      duration: 2000,
    });
  };

  const loginSuccess = (name: string) => {
    toaster.create({
      title: `Welcome, ${name}! 👋`,
      description: "You're now logged in.",
      type: "success",
      duration: 3000,
    });
  };

  const signupSuccess = (name: string) => {
    toaster.create({
      title: `Welcome aboard, ${name}! 🎉`,
      description: "Your account has been created.",
      type: "success",
      duration: 3000,
    });
  };

  const showError = (message: string) => {
    toaster.create({
      title: "Error",
      description: message,
      type: "error",
      duration: 4000,
    });
  };

  const orderPlaced = () => {
    toaster.create({
      title: "Order Placed! 🎉",
      description: "Your payment was successful. Check your orders for details.",
      type: "success",
      duration: 4000,
    });
  };

  return {
    addedToCart,
    removedFromCart,
    addedToWishlist,
    removedFromWishlist,
    loginSuccess,
    signupSuccess,
    showError,
    orderPlaced,
  };
};
