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

// Admin pages (lazy loaded)
const AdminLayout = React.lazy(() => import("./components/AdminLayout"));
const AdminDashboardPage = React.lazy(() => import("./pages/admin/AdminDashboardPage"));
const AdminProductsPage = React.lazy(() => import("./pages/admin/AdminProductsPage"));
const AdminProductFormPage = React.lazy(() => import("./pages/admin/AdminProductFormPage"));
const AdminOrdersPage = React.lazy(() => import("./pages/admin/AdminOrdersPage"));
const AdminCustomersPage = React.lazy(() => import("./pages/admin/AdminCustomersPage"));
const AdminReviewsPage = React.lazy(() => import("./pages/admin/AdminReviewsPage"));
const AdminSettingsPage = React.lazy(() => import("./pages/admin/AdminSettingsPage"));
const OwnerInventoryPage = React.lazy(() => import("./pages/admin/OwnerInventoryPage"));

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
        <Suspense fallback={<PageLoader />}>
          <Routes>
            {/* Admin routes — separate layout, no Navbar/Footer */}
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminDashboardPage />} />
              <Route path="products" element={<AdminProductsPage />} />
              <Route path="products/new" element={<AdminProductFormPage />} />
              <Route path="products/:id/edit" element={<AdminProductFormPage />} />
              <Route path="orders" element={<AdminOrdersPage />} />
              <Route path="customers" element={<AdminCustomersPage />} />
              <Route path="reviews" element={<AdminReviewsPage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
            </Route>

            {/* Owner inventory workspace — separate from the admin dashboard */}
            <Route path="/inventory" element={<OwnerInventoryPage />} />
            <Route path="/inventory/products/new" element={<AdminProductFormPage returnPath="/inventory" />} />
            <Route path="/inventory/products/:id/edit" element={<AdminProductFormPage returnPath="/inventory" />} />

            {/* Public store routes — with Navbar/Footer */}
            <Route path="/*" element={
              <MainLayout>
                <Routes>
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
              </MainLayout>
            } />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </ErrorBoundary>
  );
};

export default App;
