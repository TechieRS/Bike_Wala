/**
 * MainLayout Component
 * Full-page layout: Navbar at top, content area, Footer at bottom
 */

import React from "react";
import { Box } from "@chakra-ui/react";
import Navbar from "./Navbar";
import Footer from "./Footer";

interface MainLayoutProps {
  children: React.ReactNode;
}

const MainLayout: React.FC<MainLayoutProps> = ({ children }) => {
  return (
    <Box minH="100vh" bg="#f8f9fa" display="flex" flexDirection="column">
      <Navbar />
      <Box flex={1}>{children}</Box>
      <Footer />
    </Box>
  );
};

export default MainLayout;
