import js from "@eslint/js";
import jsxA11y from "eslint-plugin-jsx-a11y";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import tseslint from "typescript-eslint";
import { boundaries } from "./eslint.boundaries.js";

export default tseslint.config(
  {
    ignores: [
      "dist",
      "coverage",
      "node_modules",
      "playwright-report",
      "test-results",
    ],
  },
  js.configs.recommended,
  tseslint.configs.strict,
  jsxA11y.flatConfigs.recommended,
  reactHooks.configs.flat.recommended,
  {
    languageOptions: { globals: { ...globals.browser } },
    rules: {
      // docs/frontend.md: no fetch in components, only the api/ client.
      "no-restricted-globals": [
        "error",
        {
          name: "fetch",
          message: "Call the API through src/shared/api/client.ts (request()).",
        },
      ],
    },
  },
  {
    files: [
      "src/shared/api/**",
      "src/features/*/api/**",
      "src/test/**",
      "**/*.test.{ts,tsx}",
    ],
    rules: { "no-restricted-globals": "off" },
  },
  {
    files: ["*.config.{ts,js}", "e2e/**"],
    languageOptions: { globals: { ...globals.node } },
  },
  ...boundaries,
);
