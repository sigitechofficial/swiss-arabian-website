import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiClientError } from "@/lib/api/apiError";
import { fetchWebsiteForm } from "@/features/website-forms/api/websiteForm.service";
import { fetchD2Sections } from "./sitePageSections";

const apiGet = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api/apiClient", () => ({ apiGet, apiPost: vi.fn() }));

const page = () => fetchD2Sections({ pageKey: "join-our-team", zoneCode: "URD1", languageCode: "en" });
const form = () => fetchWebsiteForm("join-our-team", "URD1", "en");

/** These pages are stored: a failed read that passes for "no content" keeps a real page away for minutes. */
describe("a failed read of a designed page", () => {
  beforeEach(() => {
    apiGet.mockReset();
  });

  it.each([429, 500, 503])("%i fails the page instead of emptying it", async (status) => {
    apiGet.mockRejectedValue(new ApiClientError(status));
    await expect(page()).rejects.toThrow();
    await expect(form()).rejects.toThrow();
  });

  it("no answer at all fails the page too", async () => {
    apiGet.mockRejectedValue(new TypeError("fetch failed"));
    await expect(page()).rejects.toThrow();
    await expect(form()).rejects.toThrow();
  });

  it("nothing there stays nothing there", async () => {
    apiGet.mockRejectedValue(new ApiClientError(404));
    expect(await page()).toEqual([]);
    expect(await form()).toBeNull();
  });
});
