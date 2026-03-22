import React from "react";
import ReactDOM from "react-dom/client";
import { ChakraProvider } from "@chakra-ui/react";
import { HelmetProvider } from "react-helmet-async";
import { system } from "./theme";
import { Toaster } from "./components/ui/toaster";
import App from "./App";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <HelmetProvider>
      <ChakraProvider value={system}>
        <App />
        <Toaster />
      </ChakraProvider>
    </HelmetProvider>
  </React.StrictMode>,
);
