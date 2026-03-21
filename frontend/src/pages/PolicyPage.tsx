/**
 * PolicyPage
 * Reusable policy page template driven by route param.
 */

import React from "react";
import { Box, Container, Text, VStack, Separator } from "@chakra-ui/react";
import { useLocation } from "react-router-dom";
import SEOHead from "../components/SEOHead";
import Breadcrumbs from "../components/Breadcrumbs";

interface PolicySection {
  heading: string;
  content: string[];
}

interface PolicyData {
  title: string;
  description: string;
  lastUpdated: string;
  sections: PolicySection[];
}

const POLICIES: Record<string, PolicyData> = {
  "shipping-policy": {
    title: "Shipping Policy",
    description: "Learn about our shipping methods, delivery timelines, and charges.",
    lastUpdated: "March 2026",
    sections: [
      {
        heading: "Delivery Coverage",
        content: [
          "We deliver across India to all serviceable pin codes via our logistics partners.",
          "Standard delivery takes 3-5 business days for metro cities and 5-7 business days for other locations.",
          "Express delivery (1-2 business days) is available for select pin codes at an additional charge.",
        ],
      },
      {
        heading: "Shipping Charges",
        content: [
          "Orders above ₹999 qualify for FREE standard shipping across India.",
          "For orders below ₹999, a flat shipping fee of ₹79 is applicable.",
          "Express shipping is available at ₹149 for eligible pin codes.",
        ],
      },
      {
        heading: "Order Tracking",
        content: [
          "Once your order is shipped, you'll receive a tracking number via email and SMS.",
          "You can track your order status anytime from your Account > My Orders section.",
          "If you haven't received tracking information within 24 hours of order confirmation, please contact our support team.",
        ],
      },
      {
        heading: "Delivery Instructions",
        content: [
          "Please ensure someone is available at the delivery address to receive the package.",
          "Our delivery partner will attempt delivery up to 3 times. After that, the order will be returned to our warehouse.",
          "For any delivery-related issues, contact us at support@bikewala.in.",
        ],
      },
    ],
  },
  "returns-policy": {
    title: "Returns & Refunds Policy",
    description: "Our hassle-free return and refund process for motorcycle accessories.",
    lastUpdated: "March 2026",
    sections: [
      {
        heading: "Return Eligibility",
        content: [
          "Products can be returned within 7 days of delivery if they are unused and in original packaging.",
          "Items must be in their original condition with all tags, labels, and accessories intact.",
          "Customized or made-to-order products are not eligible for return.",
        ],
      },
      {
        heading: "How to Initiate a Return",
        content: [
          "Log in to your account and go to My Orders.",
          "Select the order and click 'Request Return' for the item you want to return.",
          "Our team will review your request within 24 hours and arrange a pickup if approved.",
        ],
      },
      {
        heading: "Refund Process",
        content: [
          "Refunds are processed within 5-7 business days after we receive and inspect the returned item.",
          "The refund will be credited to your original payment method.",
          "For COD orders, refunds will be processed via bank transfer (NEFT/IMPS).",
        ],
      },
      {
        heading: "Damaged or Defective Products",
        content: [
          "If you receive a damaged or defective product, please contact us within 48 hours of delivery.",
          "Share photos of the damage along with your order ID for faster resolution.",
          "We offer free replacement or full refund for damaged/defective items.",
        ],
      },
    ],
  },
  "privacy-policy": {
    title: "Privacy Policy",
    description: "How Bikewala collects, uses, and protects your personal information.",
    lastUpdated: "March 2026",
    sections: [
      {
        heading: "Information We Collect",
        content: [
          "Personal information: Name, email, phone number, and shipping address provided during registration and checkout.",
          "Payment information: We do not store your payment details. All payments are processed securely through Razorpay.",
          "Usage data: Browser type, IP address, pages visited, and interaction patterns to improve our services.",
        ],
      },
      {
        heading: "How We Use Your Information",
        content: [
          "To process and deliver your orders.",
          "To communicate order updates, shipping notifications, and customer support.",
          "To personalize your shopping experience and recommend relevant products.",
          "To send promotional emails and offers (you can opt out anytime).",
        ],
      },
      {
        heading: "Data Security",
        content: [
          "We use industry-standard SSL encryption to protect all data transmission.",
          "Your passwords are hashed using bcrypt and never stored in plain text.",
          "We conduct regular security audits and vulnerability assessments.",
        ],
      },
      {
        heading: "Your Rights",
        content: [
          "You can access, update, or delete your personal data from your Account settings.",
          "You can opt out of marketing communications by clicking 'Unsubscribe' in any promotional email.",
          "For data deletion requests, contact us at privacy@bikewala.in.",
        ],
      },
    ],
  },
  terms: {
    title: "Terms & Conditions",
    description: "Terms governing your use of the Bikewala platform.",
    lastUpdated: "March 2026",
    sections: [
      {
        heading: "Acceptance of Terms",
        content: [
          "By accessing or using Bikewala (bikewala.in), you agree to be bound by these Terms & Conditions.",
          "If you do not agree to these terms, please do not use our services.",
          "We reserve the right to update these terms at any time. Continued use of the platform constitutes acceptance of the updated terms.",
        ],
      },
      {
        heading: "Account Responsibility",
        content: [
          "You are responsible for maintaining the confidentiality of your account credentials.",
          "You must provide accurate and complete information during registration.",
          "You must be at least 18 years of age to create an account and make purchases.",
        ],
      },
      {
        heading: "Product Information",
        content: [
          "We make every effort to display products accurately, including images, descriptions, and pricing.",
          "Prices are subject to change without prior notice.",
          "Product availability is subject to stock levels and may vary.",
        ],
      },
      {
        heading: "Limitation of Liability",
        content: [
          "Bikewala is not responsible for any fitment issues if product compatibility information is not verified before purchase.",
          "We are not liable for delays caused by logistics partners or force majeure events.",
          "Our total liability shall not exceed the amount paid for the specific product in question.",
        ],
      },
    ],
  },
};

const PolicyPage: React.FC = () => {
  const location = useLocation();
  // Extract slug from pathname: /shipping-policy → shipping-policy
  const slug = location.pathname.replace(/^\//, "");
  const policy = POLICIES[slug] || null;

  if (!policy) {
    return (
      <Container maxW="container.md" py={16} textAlign="center">
        <Text fontSize="2xl" fontWeight="700" color="gray.700">Policy not found</Text>
      </Container>
    );
  }

  return (
    <>
      <SEOHead
        title={policy.title}
        description={policy.description}
        canonical={`/${slug}`}
      />

      <Box bg="white" minH="80vh">
        <Box bg="linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)" py={10}>
          <Container maxW="container.md">
            <Text fontSize={{ base: "2xl", md: "3xl" }} fontWeight="800" color="white">
              {policy.title}
            </Text>
            <Text fontSize="sm" color="whiteAlpha.600" mt={1}>
              Last updated: {policy.lastUpdated}
            </Text>
          </Container>
        </Box>

        <Container maxW="container.md" py={8}>
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: policy.title },
            ]}
          />

          <VStack gap={8} align="stretch" mt={4}>
            {policy.sections.map((section, idx) => (
              <Box key={idx}>
                <Text fontSize="lg" fontWeight="700" color="gray.900" mb={3}>
                  {section.heading}
                </Text>
                <VStack gap={2} align="stretch">
                  {section.content.map((line, lineIdx) => (
                    <Text
                      key={lineIdx}
                      fontSize="sm"
                      color="gray.600"
                      lineHeight="1.8"
                      pl={4}
                      borderLeft="2px solid"
                      borderColor="orange.200"
                    >
                      {line}
                    </Text>
                  ))}
                </VStack>
              </Box>
            ))}
          </VStack>

          <Separator mt={8} />
          <Text fontSize="xs" color="gray.400" mt={4} textAlign="center">
            If you have questions about this policy, contact us at support@bikewala.in
          </Text>
        </Container>
      </Box>
    </>
  );
};

export default PolicyPage;
