/**
 * AuthModal Component
 * Premium login/signup overlay with gradient header
 * Uses fixed overlay approach (Chakra v3 compatible)
 */

import React, { useState } from "react";
import { Box, Text, VStack, HStack, Input, Button } from "@chakra-ui/react";
import { useUserStore } from "../store/userStore";

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
}

const AuthModal: React.FC<AuthModalProps> = ({ open, onClose }) => {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login, signup } = useUserStore();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");

  if (!open) return null;

  const resetForm = () => {
    setEmail("");
    setPassword("");
    setFirstName("");
    setLastName("");
    setPhone("");
    setError("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleSubmit = async () => {
    setError("");
    setLoading(true);
    try {
      if (mode === "login") {
        await login(email, password);
      } else {
        await signup({
          email,
          phone,
          first_name: firstName,
          last_name: lastName,
          password,
        });
      }
      resetForm();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      position="fixed"
      top={0}
      left={0}
      right={0}
      bottom={0}
      bg="blackAlpha.700"
      zIndex={2000}
      display="flex"
      alignItems="center"
      justifyContent="center"
      onClick={onClose}
    >
      <Box
        bg="white"
        borderRadius="2xl"
        w="92%"
        maxW="420px"
        overflow="hidden"
        boxShadow="0 25px 60px rgba(0,0,0,0.4)"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Gradient header */}
        <Box
          bg="linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)"
          px={6}
          pt={6}
          pb={10}
          position="relative"
        >
          {/* Close button */}
          <Box
            position="absolute"
            top={3}
            right={4}
            cursor="pointer"
            onClick={onClose}
            color="whiteAlpha.600"
            _hover={{ color: "white" }}
            fontSize="lg"
            fontWeight="bold"
          >
            &#10005;
          </Box>
          <Text
            fontSize="2xl"
            fontWeight="800"
            color="white"
            textAlign="center"
          >
            {mode === "login" ? "Welcome Back" : "Join Bikewala"}
          </Text>
          <Text fontSize="sm" color="whiteAlpha.700" textAlign="center" mt={1}>
            {mode === "login"
              ? "Login to your account"
              : "Create your account to start shopping"}
          </Text>
        </Box>

        {/* Form card overlapping the header */}
        <Box px={6} pb={6} mt={-5}>
          <Box
            bg="white"
            borderRadius="xl"
            p={5}
            boxShadow="0 -4px 24px rgba(0,0,0,0.08)"
          >
            <VStack gap={4} align="stretch" onKeyDown={handleKeyDown}>
              {/* Login / Signup toggle */}
              <HStack bg="gray.100" borderRadius="lg" p={1} gap={0}>
                <Button
                  flex={1}
                  size="sm"
                  variant={mode === "login" ? "solid" : "ghost"}
                  colorPalette={mode === "login" ? "orange" : undefined}
                  onClick={() => {
                    setMode("login");
                    setError("");
                  }}
                  borderRadius="md"
                >
                  Login
                </Button>
                <Button
                  flex={1}
                  size="sm"
                  variant={mode === "signup" ? "solid" : "ghost"}
                  colorPalette={mode === "signup" ? "orange" : undefined}
                  onClick={() => {
                    setMode("signup");
                    setError("");
                  }}
                  borderRadius="md"
                >
                  Sign Up
                </Button>
              </HStack>

              {/* Error message */}
              {error && (
                <Box
                  bg="red.50"
                  border="1px solid"
                  borderColor="red.200"
                  borderRadius="md"
                  p={3}
                >
                  <Text fontSize="sm" color="red.600">
                    {error}
                  </Text>
                </Box>
              )}

              {/* Signup-only fields */}
              {mode === "signup" && (
                <>
                  <HStack gap={3}>
                    <Input
                      placeholder="First Name"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      bg="gray.50"
                      borderColor="gray.200"
                      _focus={{
                        borderColor: "#f97316",
                        boxShadow: "0 0 0 1px #f97316",
                      }}
                    />
                    <Input
                      placeholder="Last Name"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      bg="gray.50"
                      borderColor="gray.200"
                      _focus={{
                        borderColor: "#f97316",
                        boxShadow: "0 0 0 1px #f97316",
                      }}
                    />
                  </HStack>
                  <Input
                    placeholder="Phone Number"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    bg="gray.50"
                    borderColor="gray.200"
                    _focus={{
                      borderColor: "#f97316",
                      boxShadow: "0 0 0 1px #f97316",
                    }}
                  />
                </>
              )}

              {/* Common fields */}
              <Input
                placeholder="Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                bg="gray.50"
                borderColor="gray.200"
                _focus={{
                  borderColor: "#f97316",
                  boxShadow: "0 0 0 1px #f97316",
                }}
              />
              <Input
                placeholder="Password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                bg="gray.50"
                borderColor="gray.200"
                _focus={{
                  borderColor: "#f97316",
                  boxShadow: "0 0 0 1px #f97316",
                }}
              />

              {/* Submit */}
              <Button
                colorPalette="orange"
                size="lg"
                w="full"
                onClick={handleSubmit}
                loading={loading}
                disabled={
                  !email ||
                  !password ||
                  (mode === "signup" && (!firstName || !lastName || !phone))
                }
                fontWeight="700"
                fontSize="md"
              >
                {mode === "login" ? "Login" : "Create Account"}
              </Button>

              {/* Footer text */}
              <Text fontSize="xs" color="gray.400" textAlign="center">
                {mode === "login"
                  ? "Don't have an account? Click Sign Up above"
                  : "Already have an account? Click Login above"}
              </Text>
            </VStack>
          </Box>
        </Box>
      </Box>
    </Box>
  );
};

export default AuthModal;
