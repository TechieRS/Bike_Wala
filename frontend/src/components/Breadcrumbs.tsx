/**
 * Breadcrumbs Component
 * Renders breadcrumb navigation with schema.org BreadcrumbList JSON-LD.
 */

import React from "react";
import { HStack, Text } from "@chakra-ui/react";
import { Link } from "react-router-dom";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface BreadcrumbsProps {
  items: BreadcrumbItem[];
}

const Breadcrumbs: React.FC<BreadcrumbsProps> = ({ items }) => {
  // Build BreadcrumbList JSON-LD
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": items.map((item, idx) => ({
      "@type": "ListItem",
      "position": idx + 1,
      "name": item.label,
      ...(item.href ? { "item": `https://bikewala.in${item.href}` } : {}),
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <HStack
        gap={1}
        fontSize="xs"
        color="gray.500"
        flexWrap="wrap"
        py={3}
      >
        {items.map((item, idx) => (
          <React.Fragment key={idx}>
            {idx > 0 && (
              <Text color="gray.400" mx={1}>
                /
              </Text>
            )}
            {item.href && idx < items.length - 1 ? (
              <Link
                to={item.href}
                style={{ textDecoration: "none" }}
              >
                <Text
                  color="gray.600"
                  _hover={{ color: "#f97316", textDecoration: "underline" }}
                  transition="color 0.2s"
                  fontSize="xs"
                >
                  {item.label}
                </Text>
              </Link>
            ) : (
              <Text color="gray.800" fontWeight="600">
                {item.label}
              </Text>
            )}
          </React.Fragment>
        ))}
      </HStack>
    </>
  );
};

export default Breadcrumbs;
