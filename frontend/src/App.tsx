/**
 * App Component
 * Root component with React Router and all page routes.
 * Uses React.lazy for code splitting.
 */

import React, { Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Spinner, Text, VStack } from "@chakra-ui/react";
import MainLayout from "./components/MainLayout";
import ErrorBoundary from "./components/ErrorBoundary";

// Eager load: Homepage (critical path)
import HomePage from "./pages/HomePage";

// Lazy load: All other pages for code splitting
const ProductDetailPage = React.lazy(() => import("./pages/ProductDetailPage"));
const CategoryPage = React.lazy(() => import("./pages/CategoryPage"));
const CartPage = React.lazy(() => import("./pages/CartPage"));
const CheckoutPage = React.lazy(() => import("./pages/CheckoutPage"));
const PaymentStatusPage = React.lazy(() => import("./pages/PaymentStatusPage"));
const AccountPage = React.lazy(() => import("./pages/AccountPage"));
const OrdersPage = React.lazy(() => import("./pages/OrdersPage"));
const OrderDetailPage = React.lazy(() => import("./pages/OrderDetailPage"));
const PolicyPage = React.lazy(() => import("./pages/PolicyPage"));
const AboutPage = React.lazy(() => import("./pages/AboutPage"));
const ContactPage = React.lazy(() => import("./pages/ContactPage"));
const AuthPage = React.lazy(() => import("./pages/AuthPage"));
const NotFoundPage = React.lazy(() => import("./pages/NotFoundPage"));

/** Loading fallback for lazy-loaded routes */
const PageLoader: React.FC = () => (
  <VStack py={20} gap={4} align="center">
    <Spinner size="xl" color="#f97316" />
    <Text fontSize="sm" color="gray.500">Loading...</Text>
  </VStack>
);

const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <MainLayout>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              {/* Public pages */}
              <Route path="/" element={<HomePage />} />
              <Route path="/product/:productId" element={<ProductDetailPage />} />
              <Route path="/category" element={<CategoryPage />} />
              <Route path="/category/:slug" element={<CategoryPage />} />
              <Route path="/cart" element={<CartPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/payment/:status" element={<PaymentStatusPage />} />
              <Route path="/auth" element={<AuthPage />} />

              {/* Account (auth-guarded inside) */}
              <Route path="/account" element={<AccountPage />} />
              <Route path="/account/orders" element={<OrdersPage />} />
              <Route path="/account/orders/:orderId" element={<OrderDetailPage />} />

              {/* Informational pages */}
              <Route path="/about" element={<AboutPage />} />
              <Route path="/contact" element={<ContactPage />} />

              {/* Policy pages (dynamic slug) */}
              <Route path="/shipping-policy" element={<PolicyPage />} />
              <Route path="/returns-policy" element={<PolicyPage />} />
              <Route path="/privacy-policy" element={<PolicyPage />} />
              <Route path="/terms" element={<PolicyPage />} />

              {/* 404 catch-all */}
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </MainLayout>
      </BrowserRouter>
    </ErrorBoundary>
  );
};

export default App;
