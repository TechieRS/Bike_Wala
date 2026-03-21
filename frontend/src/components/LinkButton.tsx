/**
 * LinkButton & LinkBox
 * Chakra UI v3 compatible link components.
 * Wraps React Router Link around Chakra components.
 */

import React from "react";
import { Link } from "react-router-dom";
import { Button, Box, ButtonProps } from "@chakra-ui/react";

/** A Chakra Button rendered as a React Router Link */
export const LinkButton: React.FC<
  ButtonProps & { to: string; children: React.ReactNode }
> = ({ to, children, ...props }) => (
  <Link to={to} style={{ textDecoration: "none" }}>
    <Button {...props}>{children}</Button>
  </Link>
);

/** A styled Box rendered as a React Router Link */
export const LinkBox: React.FC<{
  to: string;
  children: React.ReactNode;
  [key: string]: any;
}> = ({ to, children, ...props }) => (
  <Link to={to} style={{ textDecoration: "none" }}>
    <Box {...props}>{children}</Box>
  </Link>
);
