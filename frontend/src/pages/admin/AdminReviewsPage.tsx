/**
 * AdminReviewsPage
 * Review management — list all reviews, filter by rating, delete inappropriate reviews.
 */

import React, { useEffect, useState, useCallback } from "react";
import {
  Box, Text, VStack, HStack, SimpleGrid, Spinner, Badge, Button,
} from "@chakra-ui/react";
import { useUserStore } from "../../store/userStore";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000/api";

interface AdminReview {
  id: number;
  product_id: number;
  product_name: string;
  product_image: string | null;
  user_name: string;
  user_email: string;
  rating: number;
  title: string;
  comment: string | null;
  created_at: string | null;
}

const RATING_FILTERS = [
  { label: "All", value: null },
  { label: "★★★★★", value: 5 },
  { label: "★★★★", value: 4 },
  { label: "★★★", value: 3 },
  { label: "★★", value: 2 },
  { label: "★", value: 1 },
];

const AdminReviewsPage: React.FC = () => {
  const { token } = useUserStore();
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [ratingFilter, setRatingFilter] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const fetchReviews = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: "100" });
      if (ratingFilter) params.set("rating", String(ratingFilter));
      const res = await fetch(`${API_BASE_URL}/admin/reviews?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setReviews(data);
      }
    } catch (error) {
      if (import.meta.env.DEV) console.warn("Failed to fetch reviews:", error);
    }
    setLoading(false);
  }, [token, ratingFilter]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  const handleDelete = async (reviewId: number) => {
    if (!token) return;
    setDeletingId(reviewId);
    try {
      const res = await fetch(`${API_BASE_URL}/admin/reviews/${reviewId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setReviews((prev) => prev.filter((r) => r.id !== reviewId));
      }
    } catch (error) {
      if (import.meta.env.DEV) console.warn("Failed to delete review:", error);
    }
    setDeletingId(null);
  };

  const totalReviews = reviews.length;
  const avgRating = totalReviews > 0
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews).toFixed(1)
    : "0.0";
  const distribution: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  reviews.forEach((r) => { distribution[r.rating] = (distribution[r.rating] || 0) + 1; });

  return (
    <Box>
      {/* Header */}
      <Box mb={8}>
        <Text fontSize="2xl" fontWeight="800" color="white" mb={1}>
          Reviews Management
        </Text>
        <Text fontSize="sm" color="whiteAlpha.500">
          {totalReviews} reviews · Avg rating: {avgRating} ⭐
        </Text>
      </Box>

      {/* Stats */}
      <SimpleGrid columns={{ base: 2, sm: 3, md: 6 }} gap={3} mb={6}>
        <Box
          bg="rgba(255,255,255,0.04)"
          border="1px solid rgba(255,255,255,0.08)"
          borderRadius="xl"
          p={4}
          textAlign="center"
        >
          <Text fontSize="2xl" fontWeight="800" color="white">{totalReviews}</Text>
          <Text fontSize="2xs" color="whiteAlpha.400">Total</Text>
        </Box>
        {[5, 4, 3, 2, 1].map((star) => (
          <Box
            key={star}
            bg="rgba(255,255,255,0.04)"
            border="1px solid rgba(255,255,255,0.08)"
            borderRadius="xl"
            p={4}
            textAlign="center"
            cursor="pointer"
            onClick={() => setRatingFilter(ratingFilter === star ? null : star)}
            _hover={{ border: "1px solid rgba(249,115,22,0.3)" }}
            transition="all 0.2s"
            opacity={ratingFilter && ratingFilter !== star ? 0.4 : 1}
          >
            <Text fontSize="xl" fontWeight="800" color="#f59e0b">{distribution[star]}</Text>
            <Text fontSize="2xs" color="whiteAlpha.400">
              {star} {"★".repeat(star)}
            </Text>
          </Box>
        ))}
      </SimpleGrid>

      {/* Rating Filter Tabs */}
      <HStack gap={2} mb={6} flexWrap="wrap">
        {RATING_FILTERS.map((filter) => (
          <Button
            key={filter.label}
            size="sm"
            borderRadius="full"
            bg={ratingFilter === filter.value ? "#f97316" : "rgba(255,255,255,0.06)"}
            color={ratingFilter === filter.value ? "white" : "whiteAlpha.600"}
            border="1px solid"
            borderColor={ratingFilter === filter.value ? "#f97316" : "rgba(255,255,255,0.1)"}
            _hover={{
              bg: ratingFilter === filter.value ? "#ea580c" : "rgba(255,255,255,0.1)",
            }}
            onClick={() => setRatingFilter(filter.value)}
          >
            {filter.label}
          </Button>
        ))}
      </HStack>

      {/* Reviews List */}
      {loading ? (
        <VStack py={12}>
          <Spinner size="xl" color="#f97316" />
          <Text color="whiteAlpha.500" fontSize="sm">Loading reviews...</Text>
        </VStack>
      ) : reviews.length === 0 ? (
        <Box
          bg="rgba(255,255,255,0.03)"
          border="1px solid rgba(255,255,255,0.06)"
          borderRadius="xl"
          p={12}
          textAlign="center"
        >
          <Text fontSize="3xl" mb={2}>⭐</Text>
          <Text fontWeight="600" color="whiteAlpha.700">No reviews found</Text>
        </Box>
      ) : (
        <VStack gap={3} align="stretch">
          {reviews.map((review) => (
            <Box
              key={review.id}
              bg="rgba(255,255,255,0.03)"
              border="1px solid rgba(255,255,255,0.06)"
              borderRadius="xl"
              p={5}
            >
              <HStack align="start" gap={4}>
                {/* Product Thumbnail */}
                <Box
                  w="48px"
                  h="48px"
                  borderRadius="lg"
                  bg="rgba(255,255,255,0.06)"
                  flexShrink={0}
                  overflow="hidden"
                >
                  {review.product_image && (
                    <img
                      src={review.product_image}
                      alt={review.product_name}
                      style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    />
                  )}
                </Box>

                <VStack align="stretch" flex={1} gap={3}>
                  <HStack justify="space-between" flexWrap="wrap" gap={2}>
                    <VStack align="start" gap={1}>
                      <HStack gap={2}>
                        <HStack gap={0.5}>
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Text key={s} fontSize="sm" color={s <= review.rating ? "#f59e0b" : "whiteAlpha.200"}>
                              ★
                            </Text>
                          ))}
                        </HStack>
                        <Text fontSize="sm" fontWeight="700" color="white">{review.title}</Text>
                      </HStack>
                      <HStack gap={2} flexWrap="wrap">
                        <Badge
                          bg="rgba(59,130,246,0.15)"
                          color="#93c5fd"
                          borderRadius="full"
                          px={2}
                          fontSize="2xs"
                        >
                          {review.product_name}
                        </Badge>
                        <Text fontSize="xs" color="whiteAlpha.400">
                          by {review.user_name} ({review.user_email})
                        </Text>
                      </HStack>
                    </VStack>
                  </HStack>

                  <HStack gap={2}>
                    <Text fontSize="xs" color="whiteAlpha.300">
                      {review.created_at
                        ? new Date(review.created_at).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })
                        : "—"}
                    </Text>
                    <Button
                      size="xs"
                      variant="outline"
                      color="#ef4444"
                      borderColor="rgba(239,68,68,0.3)"
                      borderRadius="lg"
                      _hover={{ bg: "rgba(239,68,68,0.1)" }}
                      onClick={() => handleDelete(review.id)}
                      disabled={deletingId === review.id}
                    >
                      {deletingId === review.id ? "..." : "Delete"}
                    </Button>
                  </HStack>

                  {review.comment && (
                    <Box mt={1} pt={2} borderTop="1px solid rgba(255,255,255,0.04)">
                      <Text fontSize="sm" color="whiteAlpha.600" lineHeight="1.7">
                        {review.comment}
                      </Text>
                    </Box>
                  )}
                </VStack>
              </HStack>
            </Box>
          ))}
        </VStack>
      )}
    </Box>
  );
};

export default AdminReviewsPage;
