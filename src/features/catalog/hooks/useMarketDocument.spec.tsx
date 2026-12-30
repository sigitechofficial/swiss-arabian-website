// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { expect, it, vi } from "vitest";
import { useMarketDocument } from "./useMarketDocument";

vi.mock("@/features/markets/hooks/useSelectedCatalogMarket", () => ({ useSelectedCatalogMarket: () => null }));
vi.mock("@/features/cms/hooks/useContentTokenValues", () => {
  const values = { returnWindowDays: "14" };
  return { useContentTokenValues: () => values };
});

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
);
const read = <T,>(server: T) =>
  renderHook(() => useMarketDocument({ server, queryKey: () => ["d"], fetch: async () => server }), { wrapper }).result.current.data;

it("fills the live values in the texts of a product, collection or category (ST-56)", () => {
  expect(
    read({ price: 200, description: "<p>A rich oud. Free over {freeDeliveryThreshold}.</p><p>Returns within {returnWindowDays} days.</p>" }),
  ).toEqual({ price: 200, description: "<p>A rich oud. </p><p>Returns within 14 days.</p>" });
});

it("leaves a text that names no value untouched", () => {
  const document = { description: "A rich oud." };
  expect(read(document)).toBe(document);
});
