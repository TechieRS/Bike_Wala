/**
 * ErrorBoundary Component
 * BUG FIX #17: Error boundary for graceful error handling
 * Catches React component errors and displays fallback UI
 */

import React, { ReactNode } from "react";
import { Box, VStack, Text, Button, Container } from "@chakra-ui/react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("Error caught by boundary:", error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.href = "/";
  };

  render() {
    if (this.state.hasError) {
      return (
        <Box
          minH="100vh"
          bg="gray.50"
          display="flex"
          alignItems="center"
          justifyContent="center"
        >
          <Container maxW="md">
            <VStack gap={6} align="center" textAlign="center">
              <Box>
                <Text fontSize="4xl" fontWeight="800" color="red.500" mb={2}>
                  Oops!
                </Text>
                <Text fontSize="xl" fontWeight="600" color="gray.900" mb={2}>
                  Something went wrong
                </Text>
                <Text fontSize="sm" color="gray.600" mb={4}>
                  We encountered an unexpected error. Please try refreshing the
                  page or going back home.
                </Text>
                {import.meta.env.DEV && this.state.error && (
                  <Box
                    bg="red.50"
                    p={4}
                    borderRadius="md"
                    mt={4}
                    textAlign="left"
                  >
                    <Text
                      fontSize="xs"
                      fontFamily="mono"
                      color="red.800"
                      whiteSpace="pre-wrap"
                    >
                      {this.state.error.message}
                    </Text>
                  </Box>
                )}
              </Box>
              <Button
                colorPalette="orange"
                size="lg"
                onClick={this.handleReset}
                fontWeight="600"
              >
                Go Home
              </Button>
            </VStack>
          </Container>
        </Box>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
