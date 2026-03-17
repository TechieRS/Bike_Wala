/**
 * BrandCarousel Component
 * Horizontally scrollable brand logo grid — "Shop By Bikes"
 */

import React from "react";
import { Box, Text, Container, Flex } from "@chakra-ui/react";
import { useVehicleStore } from "../store/vehicleStore";

const BRANDS = [
  "Royal Enfield",
  "KTM",
  "Yamaha",
  "Honda",
  "Bajaj",
  "TVS",
  "Hero",
  "Suzuki",
  "BMW",
  "Kawasaki",
  "Triumph",
  "Harley Davidson",
  "Jawa",
  "Benelli",
  "Husqvarna",
  "Aprilia",
];

const BrandCarousel: React.FC = () => {
  const { brands, setBrand, loadVehicleModels } = useVehicleStore();

  const handleBrandClick = async (brandName: string) => {
    const brand = brands.find(
      (b) => b.name.toLowerCase() === brandName.toLowerCase(),
    );
    if (brand) {
      setBrand(String(brand.id));
      await loadVehicleModels(String(brand.id));
      document
        .getElementById("vehicle-selector")
        ?.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <Container maxW="container.xl" py={8}>
      <Text
        fontSize="xl"
        fontWeight="700"
        color="gray.900"
        mb={6}
        textAlign="center"
      >
        Shop By Bikes
      </Text>
      <Flex
        gap={4}
        overflowX="auto"
        pb={3}
        css={{
          "&::-webkit-scrollbar": { height: "4px" },
          "&::-webkit-scrollbar-thumb": {
            background: "#d1d5db",
            borderRadius: "4px",
          },
        }}
      >
        {BRANDS.map((brand) => (
          <Box
            key={brand}
            minW="120px"
            h="80px"
            bg="white"
            border="1px solid"
            borderColor="gray.200"
            borderRadius="lg"
            display="flex"
            alignItems="center"
            justifyContent="center"
            cursor="pointer"
            flexShrink={0}
            onClick={() => handleBrandClick(brand)}
            _hover={{
              borderColor: "#f97316",
              boxShadow: "0 4px 12px rgba(249, 115, 22, 0.15)",
            }}
            transition="all 0.2s"
          >
            <Text
              fontSize="xs"
              fontWeight="700"
              color="gray.700"
              textAlign="center"
              px={2}
            >
              {brand}
            </Text>
          </Box>
        ))}
      </Flex>
    </Container>
  );
};

export default BrandCarousel;
