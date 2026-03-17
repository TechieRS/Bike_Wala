/**
 * AuthPage
 * Login / Signup toggle form
 */

import React, { useState } from "react";
import {
  Box,
  Text,
  VStack,
  HStack,
  Input,
  Button,
  Container,
} from "@chakra-ui/react";
import { useNavigate } from "react-router-dom";
import { useUserStore } from "../store/userStore";

const AuthPage: React.FC = () => {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login, signup } = useUserStore();

  // Login fields
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Signup extra fields
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");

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
      navigate("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box bg="gray.50" minH="calc(100vh - 160px)" py={12}>
      <Container maxW="420px">
        <Box bg="white" borderRadius="xl" p={8} boxShadow="lg">
          <VStack gap={5} align="stretch">
            {/* Header */}
            <Box textAlign="center">
              <Text fontSize="2xl" fontWeight="800" color="gray.900">
                {mode === "login" ? "Welcome Back" : "Create Account"}
              </Text>
              <Text fontSize="sm" color="gray.500" mt={1}>
                {mode === "login"
                  ? "Login to your Bikewala account"
                  : "Sign up to start shopping"}
              </Text>
            </Box>

            {/* Toggle */}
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

            {/* Error */}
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
                  />
                  <Input
                    placeholder="Last Name"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                  />
                </HStack>
                <Input
                  placeholder="Phone Number"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </>
            )}

            {/* Common fields */}
            <Input
              placeholder="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Input
              placeholder="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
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
                (mode === "signup" && (!firstName || !phone))
              }
            >
              {mode === "login" ? "Login" : "Create Account"}
            </Button>
          </VStack>
        </Box>
      </Container>
    </Box>
  );
};

export default AuthPage;
