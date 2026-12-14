import { defineConfig } from "vitest/config";
import path from "node:path";
import react from "@vitejs/plugin-react";
import { messageLocaleFiles } from "./src/lib/i18n/messageLocaleFiles";

const BRAND_UI_THEME = process.env.BRAND_UI_THEME || "swiss-arabian";

// Node 25+ ships its own `localStorage` global (on by default) that hides
// jsdom's and throws without `--localstorage-file`. Tests use jsdom's.
const nodeMajor = Number(process.versions.node.split(".")[0]);
const execArgv = nodeMajor >= 25 ? ["--no-experimental-webstorage"] : [];

export default defineConfig({
  plugins: [react()],
  test: {
    execArgv,
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    globals: true,
    // Component tests render whole widgets and pages in jsdom (the shopping assistant, checkout,
    // subscriptions): the slowest take 2-4.5 s on their own, and the full suite runs one worker per
    // CPU, so their wall time grows with machine load. Vitest's 5 s default then failed tests that
    // pass alone (UAE-G380). The limit sits at about three times the slowest test alone: it still
    // stops a test that hangs.
    testTimeout: 15_000,
    // The build passes the brand's languages the same way (next.config.ts `env`).
    env: { STOREFRONT_MESSAGE_LOCALES: messageLocaleFiles(__dirname, BRAND_UI_THEME).join(",") },
    hookTimeout: 15_000,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      // Tests run against Swiss Arabian's UI unless BRAND_UI_THEME is set (see src/brands/README.md).
      "@brand-ui/client": path.resolve(__dirname, `./src/brands/${BRAND_UI_THEME}/brand-ui.client.ts`),
      "@brand-ui/home-sections": path.resolve(__dirname, `./src/brands/${BRAND_UI_THEME}/homeSectionTypes.ts`),
      "@brand-ui": path.resolve(__dirname, `./src/brands/${BRAND_UI_THEME}/brand-ui.ts`),
      // The page's one Tailwind entry (next.config.ts); tests do not process CSS.
      "@brand-styles": path.resolve(__dirname, `./src/brands/${BRAND_UI_THEME}/styles.css`),
      // Provided by the Next compiler; tests read the default locale.
      "next/root-params": path.resolve(__dirname, "./src/test/rootParamsStub.ts"),
      // Fonts are self-hosted by the Next compiler; tests get empty class names (see the stub).
      "next/font/google": path.resolve(__dirname, "./src/test/nextFontGoogleStub.ts"),
    },
  },
});
