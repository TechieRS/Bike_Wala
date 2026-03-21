/**
 * ProductImage Component
 * Robust image with onError fallback — shows styled placeholder if URL is broken
 */

import React, { useState } from "react";
import { Image, Flex } from "@chakra-ui/react";

interface ProductImageProps {
  src: string | null | undefined;
  alt: string;
  height?: string;
}

const BACKEND_URL = import.meta.env.VITE_API_URL?.replace("/api", "") || "http://localhost:8000";
const FALLBACK_URL = `${BACKEND_URL}/static/products/fallback.svg`;

const ProductImage: React.FC<ProductImageProps> = ({
  src,
  alt,
  height = "200px",
}) => {
  const [hasError, setHasError] = useState(false);

  // Helper to ensure URL is absolute
  const getFullImageUrl = (path: string | null | undefined) => {
    if (!path) return FALLBACK_URL;
    if (path.startsWith("http")) return path;
    // Prepend backend URL for relative paths (e.g., /static/...)
    return `${BACKEND_URL}${path.startsWith("/") ? "" : "/"}${path}`;
  };

  const imageUrl = getFullImageUrl(src);

  if (!src || hasError) {
    return (
      <Flex
        align="center"
        justify="center"
        h={height}
        bg="linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)"
        overflow="hidden"
      >
        <Image
          src={FALLBACK_URL}
          alt={alt}
          w="100%"
          h="100%"
          objectFit="cover"
        />
      </Flex>
    );
  }

  return (
    <Image
      src={imageUrl}
      alt={alt}
      w="100%"
      h={height}
      objectFit="cover"
      loading="lazy"
      onError={() => {
        console.error(`Failed to load product image: ${imageUrl}`);
        setHasError(true);
      }}
    />
  );
};

export default ProductImage;
