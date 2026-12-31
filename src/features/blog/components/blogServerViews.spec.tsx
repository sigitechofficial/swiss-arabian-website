import { readFileSync } from "node:fs";
import path from "node:path";
import { cloneElement, isValidElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

/**
 * The Journal's static views are server components (UAE-G377): their text is rendered on the
 * server with the route's translator, and only the small interactive parts (the share row,
 * motion wrappers, localised links) ship code to the browser.
 */
vi.mock("next/navigation", () => ({ usePathname: () => "/ar/blog" }));
vi.mock("next/image", () => ({
  default: () => null,
  // SizedImage (the card's picture) builds its <img> from this.
  getImageProps: ({ src, alt }: { src: string; alt: string }) => ({ props: { src, alt } }),
}));
vi.mock("@/lib/i18n/routeLocale", () => ({
  routeTranslator: async () => ({
    locale: "ar",
    brandName: "Brand",
    t: (key: string, values?: Record<string, unknown>) =>
      values ? `[${key} ${JSON.stringify(values)}]` : `[${key}]`,
  }),
}));
vi.mock("@/features/catalog/components/pdp/PdpShare", () => ({
  PdpShare: ({ url, title, image }: { url: string; title: string; image?: string | null }) => (
    <span data-testid="share">{`${url}|${title}|${image}`}</span>
  ),
}));
vi.mock("@/components/motion", () => ({
  Reveal: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  InViewItem: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

import { BlogPageView } from "./BlogPageView";
import { BlogPagination } from "./BlogPagination";
import { BlogRelatedArticles } from "./BlogRelatedArticles";
import { BlogArticlePageView } from "./BlogArticlePageView";
import type { BlogArticleDetail, BlogListPage, BlogPost } from "../data/blogContent";

const post: BlogPost = {
  slug: "oud-notes",
  language: "ar",
  fallback: false,
  title: "Oud notes",
  excerpt: "About oud",
  image: "/img.jpg",
  imageAlt: "",
  category: "Guides",
  section: { handle: "guides", title: "Guides" },
  author: { slug: "iqra", name: "Iqra", role: "", avatar: "", avatarAlt: "" },
  publishedAt: "2026-03-01T10:00:00Z",
  readingMinutes: 3,
};

const listPage = (over: Partial<BlogListPage> = {}): BlogListPage => ({
  kind: "journal",
  posts: [post],
  page: 1,
  totalPages: 1,
  total: 1,
  basePath: "/blog",
  heading: { eyebrow: "E", title: "Journal", subtitle: "S", image: "", imageAlt: "" },
  headingFromAdmin: false,
  sections: [
    { handle: "guides", title: "Guides", posts: 1 },
    { handle: "news", title: "News", posts: 2 },
  ],
  activeSection: null,
  author: null,
  breadcrumbs: [],
  ...over,
});

/** Resolves async (server) components in a tree, as the server does before sending it. */
async function resolveServer(node: React.ReactNode): Promise<React.ReactNode> {
  if (Array.isArray(node)) return Promise.all(node.map(resolveServer));
  if (!isValidElement(node)) return node;
  const { type, props } = node as React.ReactElement<{
    children?: React.ReactNode;
  }>;
  if (typeof type === "function" && type.constructor.name === "AsyncFunction") {
    return resolveServer(
      await (type as (p: unknown) => Promise<React.ReactNode>)(props),
    );
  }
  if (props.children === undefined) return node;
  return cloneElement(
    node as React.ReactElement<{ children?: React.ReactNode }>,
    undefined,
    await resolveServer(props.children),
  );
}

async function renderServer(node: Promise<React.ReactNode>) {
  return render(<>{await resolveServer(await node)}</>);
}

describe("Journal views are server components (UAE-G377)", () => {
  const SERVER_VIEWS = [
    "BlogPageView",
    "BlogArticlePageView",
    "BlogRelatedArticles",
    "JournalCards",
    "BlogPagination",
  ];

  it.each(SERVER_VIEWS)("%s has no client directive", (name) => {
    const source = readFileSync(path.join(__dirname, `${name}.tsx`), "utf8");
    expect(source.trimStart().startsWith('"use client"')).toBe(false);
  });

  it("the listing renders its wording on the server, in the route's language", async () => {
    await renderServer(BlogPageView(listPage()));
    expect(
      screen.getByRole("heading", { level: 2, name: "[blog.all.title]" }),
    ).toBeTruthy();
    expect(screen.getByText('[blog.all.count {"count":1}]')).toBeTruthy();
    // The post links keep the page's language (they used to drop /ar).
    const links = screen
      .getAllByRole("link")
      .map((a) => a.getAttribute("href"));
    expect(links).toContain("/ar/blog/oud-notes");
    expect(links).not.toContain("/blog/oud-notes");
    // Sections are real addresses (crawlable), the section and author of a card too (G1135).
    expect(links).toContain("/ar/blog/topic/news");
    expect(links).toContain("/ar/blog/topic/guides");
    expect(screen.getByText(/\[blog.byline/)).toBeTruthy();
  });

  it("a section page marks its own section link as the current page", async () => {
    await renderServer(BlogPageView(listPage({ kind: "section", activeSection: "news", basePath: "/blog/topic/news" })));
    const current = screen.getAllByRole("link").find((a) => a.getAttribute("aria-current") === "page");
    expect(current?.getAttribute("href")).toBe("/ar/blog/topic/news");
  });

  it("pagination: translated, and every link keeps the page's language", async () => {
    await renderServer(
      BlogPagination({
        page: 1,
        totalPages: 3,
        hrefForPage: (p) => (p <= 1 ? "/blog" : `/blog?page=${p}`),
      }),
    );
    expect(
      screen.getByRole("navigation", { name: "[blog.pagination.label]" }),
    ).toBeTruthy();
    const hrefs = screen
      .getAllByRole("link")
      .map((a) => a.getAttribute("href"));
    expect(hrefs).toEqual([
      "/ar/blog?page=2",
      "/ar/blog?page=3",
      "/ar/blog?page=2",
    ]);
    expect(screen.getAllByRole("link").at(-1)?.textContent).toContain(
      "[pagination.next]",
    );
  });

  it("related articles: nothing for no items, translated title and localised links otherwise", async () => {
    expect(await BlogRelatedArticles({ items: [] })).toBeNull();
    await renderServer(
      BlogRelatedArticles({
        items: [
          { slug: "a", title: "A", excerpt: "x", image: "/a.jpg", imageAlt: "", category: "", publishedAt: "2026-03-01T10:00:00Z" },
        ],
      }),
    );
    expect(screen.getByText("[blog.related.title]")).toBeTruthy();
    // One link per card, over the whole card; the reading time only when the backend sent it.
    expect(screen.getByRole("link", { name: "A" }).getAttribute("href")).toBe("/ar/blog/a");
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(screen.getByText(/2026/)).toBeTruthy();
    expect(screen.queryByText(/blog.readingTime/)).toBeNull();
  });

  it("the article renders on the server, with the product share row for its canonical address", async () => {
    const article = {
      slug: "oud-notes",
      heroImage: "/h.jpg",
      heroEyebrow: "Guide",
      heroTitle: "Oud notes",
      heroSubtitle: "Sub",
      body: [{ type: "p", text: "First paragraph" }],
      tags: ["oud"],
      related: [],
      alternates: [],
      section: null,
      author: null,
      readingMinutes: 2,
    } as unknown as BlogArticleDetail;
    const share = { url: "https://example.test/ar/blog/oud-notes", image: "https://example.test/h.jpg" };
    await renderServer(BlogArticlePageView({ article, share }));
    expect(screen.getByText("First paragraph")).toBeTruthy();
    expect(screen.getByTestId("share").textContent).toBe(`${share.url}|Oud notes|${share.image}`);
    expect(
      screen.getByRole("link", { name: "[blog.back]" }).getAttribute("href"),
    ).toBe("/ar/blog");
    // Tags lead to their lists.
    expect(screen.getByRole("link", { name: "oud" }).getAttribute("href")).toBe("/ar/blog/tag/oud");
  });

  it("an article in a topic links its topic, and its Back link still leads to the Journal itself", async () => {
    const article = {
      slug: "oud-notes",
      heroImage: "/h.jpg",
      heroEyebrow: "Guide",
      heroTitle: "Oud notes",
      heroSubtitle: "Sub",
      body: [{ type: "p", text: "First paragraph" }],
      tags: [],
      related: [],
      alternates: [],
      section: { handle: "blog", title: "Blog" },
      author: null,
      readingMinutes: 2,
    } as unknown as BlogArticleDetail;
    const share = { url: "https://example.test/ar/blog/oud-notes", image: "https://example.test/h.jpg" };
    await renderServer(BlogArticlePageView({ article, share }));
    expect(screen.getByRole("link", { name: "[blog.back]" }).getAttribute("href")).toBe("/ar/blog");
    expect(screen.getByRole("link", { name: "Blog" }).getAttribute("href")).toBe("/ar/blog/topic/blog");
  });

  it("an article without a version in the page's language says so and carries its own language", async () => {
    const article = {
      slug: "oud-notes",
      language: "en",
      fallback: true,
      heroImage: "",
      heroTitle: "Oud notes",
      heroSubtitle: "",
      heroEyebrow: "",
      body: [{ type: "p", text: "English text" }],
      tags: [],
      related: [],
      alternates: [],
      section: null,
      author: null,
      readingMinutes: 1,
    } as unknown as BlogArticleDetail;
    await renderServer(BlogArticlePageView({ article }));
    expect(screen.getByText(/\[blog.fallbackNotice/)).toBeTruthy();
    expect(screen.getByText("English text").closest("article")?.getAttribute("lang")).toBe("en");
  });

  it("a missing article shows the translated not-found state", async () => {
    await renderServer(BlogArticlePageView({ article: null }));
    expect(screen.getByText("[blog.notFound.title]")).toBeTruthy();
  });
});
