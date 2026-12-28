// @vitest-environment node
import { readdirSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { isDesignFile } from "@/features/landing-pages/subscription-designs/designFiles";
import { GET } from "./route";

const env = vi.hoisted(() => ({ shown: true, brand: "SWISS_ARABIAN" }));
vi.mock("@/features/landing-pages/card-designs/onDevSite", () => ({ cardDesignsShown: () => env.shown }));
vi.mock("@/lib/brand", () => ({ getBrand: () => ({ code: env.brand }) }));

const open = (file: string) => GET(new Request("http://localhost/"), { params: Promise.resolve({ file }) });

afterEach(() => {
  env.shown = true;
  env.brand = "SWISS_ARABIAN";
});

describe("subscription designs", () => {
  it("serves every prototype in the folder as a page search engines leave out", async () => {
    const files = readdirSync("prototypes/subscriptions");
    expect(files).toHaveLength(8);
    for (const file of files) {
      expect(isDesignFile(file)).toBe(true);
      const response = await open(file);
      expect(response.status).toBe(200);
      expect(response.headers.get("Content-Type")).toBe("text/html; charset=utf-8");
      expect(response.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
      expect(await response.text()).toContain("</html>");
    }
  });

  it.each(["../../package.json", "concept-z.html", "all"])("does not open %s", async (file) => {
    expect((await open(file)).status).toBe(404);
  });

  it("is not there on a real store or for another brand", async () => {
    env.shown = false;
    expect((await open("all.html")).status).toBe(404);
    env.shown = true;
    env.brand = "SAPIL";
    expect((await open("all.html")).status).toBe(404);
  });
});
