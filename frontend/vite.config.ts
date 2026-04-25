import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:8000",
        changeOrigin: true,
      },
    },
  },
  build: {
    // Production build optimizations
    target: "es2020",
    sourcemap: false,
    minify: "esbuild",
    rollupOptions: {
      output: {
        // Chunk splitting for better caching
        manualChunks: {
          "vendor-react": ["react", "react-dom", "react-router-dom"],
          "vendor-chakra": ["@chakra-ui/react"],
          "vendor-motion": ["framer-motion"],
          "vendor-zustand": ["zustand"],
        },
      },
    },
    // Increase chunk size warning limit (Chakra UI is large)
    chunkSizeWarningLimit: 600,
  },
});
