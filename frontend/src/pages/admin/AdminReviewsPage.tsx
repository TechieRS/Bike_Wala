import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Badge,
  Box,
  Button,
  HStack,
  Input,
  SimpleGrid,
  Spinner,
  Text,
  Textarea,
  VStack,
} from "@chakra-ui/react";
import { useAdminStore, AdminReview } from "../../store/adminStore";
import { useUserStore } from "../../store/userStore";
import { toaster } from "../../components/ui/toaster";

const RATING_FILTERS = [
  { label: "All", value: null },
  { label: "5★", value: 5 },
  { label: "4★", value: 4 },
  { label: "3★", value: 3 },
  { label: "2★", value: 2 },
  { label: "1★", value: 1 },
];

const MODERATION_FILTERS = [
  { label: "All", value: "" },
  { label: "Pending", value: "pending" },
  { label: "Approved", value: "approved" },
  { label: "Hidden", value: "hidden" },
];

const AdminReviewsPage: React.FC = () => {
  const { token } = useUserStore();
  const { reviews, loading, fetchReviews, deleteReview, moderateReview } = useAdminStore();

  const [ratingFilter, setRatingFilter] = useState<number | null>(null);
  const [moderationFilter, setModerationFilter] = useState("");
  const [search, setSearch] = useState("");
  const [activeReply, setActiveReply] = useState<number | null>(null);
  const [replyText, setReplyText] = useState("");

  const loadReviews = useCallback(() => {
    if (!token) return;
    fetchReviews(token, {
      rating: ratingFilter || undefined,
      moderation_status: moderationFilter || undefined,
    });
  }, [token, fetchReviews, ratingFilter, moderationFilter]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const filteredReviews = useMemo(() => {
    if (!search.trim()) return reviews;
    const term = search.toLowerCase();
    return reviews.filter((review) => {
      const title = review.title || "";
      const body = review.text || review.comment || "";
      return (
        review.product_name.toLowerCase().includes(term)
        || review.user_name.toLowerCase().includes(term)
        || title.toLowerCase().includes(term)
        || body.toLowerCase().includes(term)
      );
    });
  }, [reviews, search]);

  const stats = useMemo(() => {
    const total = filteredReviews.length;
    const pending = filteredReviews.filter((r) => !r.is_approved && !r.is_hidden).length;
    const approved = filteredReviews.filter((r) => r.is_approved && !r.is_hidden).length;
    const hidden = filteredReviews.filter((r) => r.is_hidden).length;
    return { total, pending, approved, hidden };
  }, [filteredReviews]);

  const applyModeration = async (review: AdminReview, payload: { is_approved?: boolean; is_hidden?: boolean; admin_reply?: string }) => {
    if (!token) return;
    try {
      await moderateReview(token, review.id, payload);
      toaster.create({ title: "Review updated", type: "success", duration: 2200 });
      if (payload.admin_reply !== undefined) {
        setActiveReply(null);
        setReplyText("");
      }
      loadReviews();
    } catch (e) {
      toaster.create({ title: "Update failed", description: (e as Error).message, type: "error", duration: 3200 });
    }
  };

  const handleDelete = async (reviewId: number) => {
    if (!token) return;
    try {
      await deleteReview(token, reviewId);
      toaster.create({ title: "Review deleted", type: "success", duration: 2200 });
      loadReviews();
    } catch (e) {
      toaster.create({ title: "Delete failed", description: (e as Error).message, type: "error", duration: 3200 });
    }
  };

  return (
    <Box>
      <Box mb={6}>
        <Text fontSize="2xl" fontWeight="800" color="white">Review Moderation</Text>
        <Text fontSize="sm" color="whiteAlpha.500">Approve, hide, and reply to customer reviews.</Text>
      </Box>

      <SimpleGrid columns={{ base: 2, md: 4 }} gap={3} mb={5}>
        {[
          { label: "Total", value: stats.total, color: "white" },
          { label: "Pending", value: stats.pending, color: "#f59e0b" },
          { label: "Approved", value: stats.approved, color: "#10b981" },
          { label: "Hidden", value: stats.hidden, color: "#ef4444" },
        ].map((item) => (
          <Box key={item.label} bg="rgba(255,255,255,0.04)" border="1px solid rgba(255,255,255,0.08)" borderRadius="xl" p={4}>
            <Text fontSize="xs" color="whiteAlpha.400">{item.label}</Text>
            <Text fontSize="2xl" fontWeight="800" color={item.color}>{item.value}</Text>
          </Box>
        ))}
      </SimpleGrid>

      <Box bg="rgba(255,255,255,0.03)" border="1px solid rgba(255,255,255,0.06)" borderRadius="2xl" p={4} mb={5}>
        <SimpleGrid columns={{ base: 1, md: 3 }} gap={3}>
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by product, user, title, text..."
            bg="rgba(255,255,255,0.05)"
            border="1px solid rgba(255,255,255,0.1)"
            color="white"
            _placeholder={{ color: "whiteAlpha.400" }}
          />
          <HStack gap={2} flexWrap="wrap">
            {RATING_FILTERS.map((filter) => (
              <Button
                key={filter.label}
                size="xs"
                borderRadius="full"
                bg={ratingFilter === filter.value ? "#f97316" : "rgba(255,255,255,0.06)"}
                color={ratingFilter === filter.value ? "white" : "whiteAlpha.700"}
                onClick={() => setRatingFilter(filter.value)}
              >
                {filter.label}
              </Button>
            ))}
          </HStack>
          <HStack gap={2} flexWrap="wrap">
            {MODERATION_FILTERS.map((filter) => (
              <Button
                key={filter.label}
                size="xs"
                borderRadius="full"
                bg={moderationFilter === filter.value ? "#3b82f6" : "rgba(255,255,255,0.06)"}
                color={moderationFilter === filter.value ? "white" : "whiteAlpha.700"}
                onClick={() => setModerationFilter(filter.value)}
              >
                {filter.label}
              </Button>
            ))}
          </HStack>
        </SimpleGrid>
      </Box>

      {loading ? (
        <VStack py={14}>
          <Spinner size="xl" color="#f97316" />
          <Text fontSize="sm" color="whiteAlpha.500">Loading reviews...</Text>
        </VStack>
      ) : filteredReviews.length === 0 ? (
        <Box bg="rgba(255,255,255,0.03)" border="1px solid rgba(255,255,255,0.06)" borderRadius="xl" p={12} textAlign="center">
          <Text fontSize="lg" fontWeight="700" color="whiteAlpha.700">No reviews found</Text>
        </Box>
      ) : (
        <VStack align="stretch" gap={3}>
          {filteredReviews.map((review) => {
            const body = review.text || review.comment || "No content";
            const isPending = !review.is_approved && !review.is_hidden;
            return (
              <Box key={review.id} bg="rgba(255,255,255,0.03)" border="1px solid rgba(255,255,255,0.08)" borderRadius="xl" p={4}>
                <HStack justify="space-between" align="start" mb={2}>
                  <VStack align="start" gap={0}>
                    <HStack gap={2}>
                      <Text fontSize="sm" fontWeight="700" color="white">{review.title || "Review"}</Text>
                      <Badge bg="rgba(59,130,246,0.15)" color="#93c5fd" borderRadius="full">{review.product_name}</Badge>
                      {review.is_verified_purchase && (
                        <Badge bg="rgba(16,185,129,0.15)" color="#6ee7b7" borderRadius="full">Verified</Badge>
                      )}
                    </HStack>
                    <Text fontSize="xs" color="whiteAlpha.500">by {review.user_name} ({review.user_email})</Text>
                  </VStack>
                  <HStack gap={1}>
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Text key={s} fontSize="sm" color={s <= review.rating ? "#f59e0b" : "whiteAlpha.300"}>★</Text>
                    ))}
                  </HStack>
                </HStack>

                <Text fontSize="sm" color="whiteAlpha.800" lineHeight="1.7">{body}</Text>

                {review.admin_reply && (
                  <Box mt={3} p={3} borderRadius="lg" bg="rgba(59,130,246,0.1)" border="1px solid rgba(59,130,246,0.2)">
                    <Text fontSize="xs" color="#93c5fd" fontWeight="700" mb={1}>Admin reply</Text>
                    <Text fontSize="sm" color="white">{review.admin_reply}</Text>
                  </Box>
                )}

                {activeReply === review.id && (
                  <Box mt={3}>
                    <Textarea
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Write your reply..."
                      bg="rgba(255,255,255,0.05)"
                      border="1px solid rgba(255,255,255,0.1)"
                      color="white"
                      _placeholder={{ color: "whiteAlpha.500" }}
                    />
                    <HStack mt={2}>
                      <Button
                        size="sm"
                        bg="#3b82f6"
                        color="white"
                        onClick={() => applyModeration(review, { admin_reply: replyText.trim() || "" })}
                      >
                        Save Reply
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => { setActiveReply(null); setReplyText(""); }}>
                        Cancel
                      </Button>
                    </HStack>
                  </Box>
                )}

                <HStack mt={3} justify="space-between" flexWrap="wrap">
                  <HStack gap={2}>
                    <Badge
                      bg={isPending ? "rgba(245,158,11,0.2)" : review.is_hidden ? "rgba(239,68,68,0.2)" : "rgba(16,185,129,0.2)"}
                      color={isPending ? "#f59e0b" : review.is_hidden ? "#ef4444" : "#10b981"}
                      borderRadius="full"
                    >
                      {isPending ? "Pending" : review.is_hidden ? "Hidden" : "Approved"}
                    </Badge>
                    <Text fontSize="xs" color="whiteAlpha.500">
                      {review.created_at ? new Date(review.created_at).toLocaleDateString("en-IN") : ""}
                    </Text>
                  </HStack>

                  <HStack gap={2}>
                    <Button size="xs" bg="rgba(16,185,129,0.2)" color="#10b981" onClick={() => applyModeration(review, { is_approved: true, is_hidden: false })}>
                      Approve
                    </Button>
                    <Button size="xs" bg="rgba(239,68,68,0.2)" color="#ef4444" onClick={() => applyModeration(review, { is_hidden: true, is_approved: false })}>
                      Hide
                    </Button>
                    <Button size="xs" bg="rgba(59,130,246,0.2)" color="#60a5fa" onClick={() => { setActiveReply(review.id); setReplyText(review.admin_reply || ""); }}>
                      Reply
                    </Button>
                    <Button size="xs" variant="outline" color="#f87171" borderColor="rgba(248,113,113,0.3)" onClick={() => handleDelete(review.id)}>
                      Delete
                    </Button>
                  </HStack>
                </HStack>
              </Box>
            );
          })}
        </VStack>
      )}
    </Box>
  );
};

export default AdminReviewsPage;
