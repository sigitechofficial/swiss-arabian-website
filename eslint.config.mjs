import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "v5/**",
    "scripts/**",
    // Other companies' own scripts, kept exactly as they ship them (Paymob Pixel).
    "public/assets/payments/**",
  ]),
  {
    rules: {
      // A leading underscore marks a deliberately unused binding (e.g. a prop
      // a component accepts for API compatibility but does not read).
      "@typescript-eslint/no-unused-vars": [
        "warn",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          destructuredArrayIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
        },
      ],
    },
  },
  {
    // Accessible names are shopper wording: they come from the messages (`useShopCopy`), never
    // from English written in the markup (UAE-G368). Trade names are named constants.
    files: ["src/**/*.tsx"],
    ignores: ["src/**/*.test.tsx", "src/**/*.spec.tsx", "src/brands/*/kit/**"],
    rules: {
      "no-restricted-syntax": [
        "error",
        ...[
          "> Literal",
          "> JSXExpressionContainer > Literal",
          "> JSXExpressionContainer > ConditionalExpression > Literal",
          "> JSXExpressionContainer > LogicalExpression > Literal",
          "> JSXExpressionContainer > TemplateLiteral > TemplateElement",
        ].map((path) => ({
          selector: `JSXAttribute[name.name=/^aria-(label|roledescription|valuetext|placeholder)$/] ${path}[value=/[A-Za-z]/]`,
          message:
            "Accessible names are shopper wording: use a message (useShopCopy), not English in the markup.",
        })),
      ],
    },
  },
  {
    // Animations use LazyMotion's light `m` components: the full `motion` bundles every feature into
    // the first load (UAE-G377). LazyMotion `strict` (src/app/providers.tsx) refuses it at run time.
    files: ["src/**/*.ts", "src/**/*.tsx"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "framer-motion",
              importNames: ["motion"],
              message: "Use `m` (LazyMotion) instead of `motion`: see src/app/providers.tsx.",
            },
            {
              // It downloads the font at every build: a failed download stopped two deploys.
              name: "next/font/google",
              message: "Keep the font's files in src/fonts/files and use next/font/local: see src/fonts/README.txt.",
            },
          ],
        },
      ],
    },
  },
]);

export default eslintConfig;
