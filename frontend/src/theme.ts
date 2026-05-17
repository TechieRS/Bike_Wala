/**
 * Chakra UI v3 Theme System
 * Dark header + orange accent — motorcycle accessories aesthetic
 */

import { createSystem, defaultConfig, defineConfig } from "@chakra-ui/react";

const config = defineConfig({
  theme: {
    tokens: {
      colors: {
        brand: {
          50: { value: "#fff7ed" },
          100: { value: "#ffedd5" },
          200: { value: "#fed7aa" },
          300: { value: "#fdba74" },
          400: { value: "#fb923c" },
          500: { value: "#f97316" },
          600: { value: "#ea580c" },
          700: { value: "#c2410c" },
          800: { value: "#9a3412" },
          900: { value: "#7c2d12" },
        },
      },
      fonts: {
        heading: { value: '"Sora", "Space Grotesk", system-ui, sans-serif' },
        body: {
          value: '"Plus Jakarta Sans", "Manrope", system-ui, sans-serif',
        },
      },
    },
    semanticTokens: {
      colors: {
        "bg.surface": { value: "#FFFFFF" },
        "bg.muted": { value: "#f8f9fa" },
        "border.subtle": { value: "{colors.gray.200}" },
      },
    },
  },
});

export const system = createSystem(defaultConfig, config);
