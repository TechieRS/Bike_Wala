/**
 * CategoryPage (PLP)
 * Browsable product listing filtered by category with sorting.
 */

import React, { useEffect, useState } from "react";
import {
  Box, Container, Text, VStack, SimpleGrid,
  Spinner, Button, Badge, HStack,
} from "@chakra-ui/react";
import { useParams, Link, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import SEOHead from "../components/SEOHead";
import Breadcrumbs from "../components/Breadcrumbs";
import ProductCard from "../components/ProductCard";
import { LinkButton } from "../components/LinkButton";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000/api";
const MotionBox = motion.create(Box);

interface Product {
  id: number;
  product_id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  thumbnail_url: string | null;
  category: string;
  sku: string;
  is_active: boolean;
}

interface CategoryMeta {
  name: string;
  slug: string;
  product_count: number;
}

const SORT_OPTIONS = [
  { value: "name", label: "Name (A-Z)" },
  { value: "price_asc", label: "Price: Low → High" },
  { value: "price_desc", label: "Price: High → Low" },
  { value: "newest", label: "Newest First" },
];

const CategoryPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const searchQuery = searchParams.get("q") || "";
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CategoryMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [sort, setSort] = useState("name");

  const categoryName = slug
    ? slug.split("-").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ")
    : searchQuery
    ? `Search: "${searchQuery}"`
    : "All Products";

  // Fetch categories on mount
  useEffect(() => {
    fetch(`${API_BASE_URL}/products/categories`)
      .then(res => res.json())
      .then(data => setCategories(data))
      .catch((error) => {
        if (import.meta.env.DEV) console.warn("Failed to fetch categories:", error);
      });
  }, []);

  // Fetch products when slug, sort, or search changes
  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ sort, limit: "100" });
    if (slug) params.set("category", slug);
    if (searchQuery) params.set("q", searchQuery);

    fetch(`${API_BASE_URL}/products/all?${params}`)
      .then(res => res.json())
      .then(data => {
        setProducts(data);
        setLoading(false);
      })
      .catch(() => {
        setProducts([]);
        setLoading(false);
      });
  }, [slug, sort, searchQuery]);

  return (
    <>
      <SEOHead
        title={slug ? `${categoryName} - Bike Accessories` : "All Products"}
        description={`Shop ${categoryName} for your motorcycle at Bikewala. Genuine accessories, great prices, free shipping.`}
        canonical={slug ? `/category/${slug}` : "/category"}
      />

      <Box bg="white" minH="80vh">
        {/* Category Header */}
        <Box
          bg="linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)"
          py={10}
        >
          <Container maxW="container.xl">
            <Text
              fontSize={{ base: "2xl", md: "3xl" }}
              fontWeight="800"
              color="white"
            >
              {categoryName}
            </Text>
            <Text fontSize="sm" color="whiteAlpha.700" mt={1}>
              {loading ? "Loading..." : `${products.length} products found`}
            </Text>
            {searchQuery && (
              <Button
                size="xs"
                variant="outline"
                color="white"
                borderColor="whiteAlpha.400"
                mt={2}
                onClick={() => setSearchParams({})}
                _hover={{ bg: "whiteAlpha.100" }}
              >
                ✕ Clear Search
              </Button>
            )}
          </Container>
        </Box>

        <Container maxW="container.xl" py={6}>
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              ...(slug ? [{ label: categoryName }] : [{ label: "All Products" }]),
            ]}
          />

          {/* Category chips + Sort */}
          <HStack
            justify="space-between"
            align="center"
            flexWrap="wrap"
            gap={3}
            mt={4}
            mb={6}
          >
            <HStack gap={2} flexWrap="wrap">
              <Link to="/category">
                <Badge
                  variant={!slug ? "solid" : "outline"}
                  colorPalette="orange"
                  px={3}
                  py={1.5}
                  borderRadius="full"
                  cursor="pointer"
                  fontSize="xs"
                  fontWeight="600"
                >
                  All
                </Badge>
              </Link>
              {categories.map((cat) => (
                <Link key={cat.slug} to={`/category/${cat.slug}`}>
                  <Badge
                    variant={slug === cat.slug ? "solid" : "outline"}
                    colorPalette="orange"
                    px={3}
                    py={1.5}
                    borderRadius="full"
                    cursor="pointer"
                    fontSize="xs"
                    fontWeight="600"
                  >
                    {cat.name} ({cat.product_count})
                  </Badge>
                </Link>
              ))}
            </HStack>

            {/* Sort buttons */}
            <HStack gap={2}>
              <Text fontSize="xs" color="gray.500" fontWeight="600">Sort:</Text>
              {SORT_OPTIONS.map((opt) => (
                <Button
                  key={opt.value}
                  size="xs"
                  variant={sort === opt.value ? "solid" : "ghost"}
                  colorPalette={sort === opt.value ? "orange" : "gray"}
                  onClick={() => setSort(opt.value)}
                  borderRadius="full"
                  fontSize="xs"
                >
                  {opt.label}
                </Button>
              ))}
            </HStack>
          </HStack>

          {/* Product Grid */}
          {loading ? (
            <Box textAlign="center" py={16}>
              <Spinner size="xl" color="#f97316" />
              <Text mt={4} color="gray.500">Loading products...</Text>
            </Box>
          ) : products.length === 0 ? (
            <VStack py={16} gap={4}>
              <Text fontSize="5xl">🏍️</Text>
              <Text fontSize="xl" fontWeight="700" color="gray.700">
                No products found
              </Text>
              <Text color="gray.500">
                Try a different category or check back later.
              </Text>
              <LinkButton to="/" colorPalette="orange" mt={2}>
                Back to Home
              </LinkButton>
            </VStack>
          ) : (
            <MotionBox
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              <SimpleGrid columns={{ base: 2, md: 3, lg: 4 }} gap={5}>
                {products.map((p) => (
                  <Link
                    key={p.id}
                    to={`/product/${p.id}`}
                    style={{ textDecoration: "none" }}
                  >
                    <ProductCard {...p} />
                  </Link>
                ))}
              </SimpleGrid>
            </MotionBox>
          )}
        </Container>
      </Box>
    </>
  );
};

export default CategoryPage;
