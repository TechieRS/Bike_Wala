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

const FALLBACK_URL = `${import.meta.env.VITE_API_URL?.replace("/api", "") || "http://localhost:8000"}/static/products/fallback.svg`;

const ProductImage: React.FC<ProductImageProps> = ({
  src,
  alt,
  height = "200px",
}) => {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <Flex
        align="center"
        justify="center"
        h={height}
        bg="linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)"
        direction="column"
        gap={2}
      >
        <Image
          src={FALLBACK_URL}
          alt={alt}
          w="100%"
          h="100%"
          objectFit="cover"
          onError={() => {
            // If even fallback fails, show text
          }}
        />
      </Flex>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      w="100%"
      h={height}
      objectFit="cover"
      loading="lazy"
      onError={() => setHasError(true)}
    />
  );
};

export default ProductImage;
