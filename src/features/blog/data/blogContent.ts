/**
 * The Journal's data as the website uses it (G1126 – G1139). Every text comes from the backend
 * (admin → Website → Blog) or the message files: none is written here.
 */

export type BlogSectionLink = { handle: string; title: string };

export type BlogAuthorLink = {
  slug: string;
  name: string;
  role: string;
  avatar: string;
  avatarAlt: string;
};

/** A card in a list (Journal, section, tag, author, related). */
export type BlogPost = {
  slug: string;
  /** The language the post is written in. */
  language: string;
  /** Shown in another language than the visitor's: the article has no translation yet. */
  fallback: boolean;
  title: string;
  excerpt: string;
  /** The section's title (eyebrow). */
  category: string;
  section: BlogSectionLink | null;
  author: BlogAuthorLink | null;
  image: string;
  imageAlt: string;
  publishedAt: string | null;
  readingMinutes: number;
};

export type NoteRow = { label: string; notes: string };

export type ArticleBlock =
  | { type: "lead"; text: string }
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "notes"; rows: NoteRow[] }
  | { type: "wear"; text: string }
  | { type: "quote"; text: string }
  /** HTML from the admin rich-text editor, already cleaned (allow-list) when loaded. */
  | { type: "rich"; html: string };

export type BlogRelated = {
  slug: string;
  title: string;
  excerpt: string;
  image: string;
  imageAlt: string;
  category: string;
  publishedAt: string | null;
  /** Not sent with an article's related posts yet: shown only when known. */
  readingMinutes?: number;
  language?: string;
  fallback?: boolean;
};

export type BlogArticleDetail = {
  slug: string;
  language: string;
  fallback: boolean;
  /** Seen through a signed admin preview link (not live). */
  preview: boolean;
  heroImage: string;
  heroImageAlt: string;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  section: BlogSectionLink | null;
  author: (BlogAuthorLink & { bio: string; links: string[] }) | null;
  body: ArticleBlock[];
  tags: string[];
  readingMinutes: number;
  publishedAt: string | null;
  updatedAt: string | null;
  /** The search result's title and description (the admin's, else the title and excerpt). */
  seoTitle: string;
  seoDescription: string;
  /** Live versions of the article in each language (hreflang, language switcher). */
  alternates: { language: string; slug: string }[];
  related: BlogRelated[];
};

/** The Journal page's own text in the visitor's language (empty = the website's default). */
export type BlogJournalText = {
  heroImage: string;
  heroImageAlt: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  seoTitle: string;
  seoDescription: string;
};

export type BlogSectionInfo = {
  handle: string;
  title: string;
  description: string;
  seoTitle: string;
  seoDescription: string;
  heroImage: string;
  heroImageAlt: string;
  posts: number;
};

export type BlogAuthorInfo = {
  slug: string;
  name: string;
  role: string;
  bio: string;
  avatar: string;
  avatarAlt: string;
  links: string[];
  posts: number;
};

/** What a Journal list page shows (the Journal, a section, a tag or an author), for both brands' views. */
export type BlogListPage = {
  kind: "journal" | "section" | "tag" | "author";
  posts: BlogPost[];
  page: number;
  totalPages: number;
  total: number;
  /** "/blog", "/blog/topic/news", "/blog/tag/oud", "/blog/author/iqra-jamil" (page 2+: "?page=N"). */
  basePath: string;
  heading: { eyebrow: string; title: string; subtitle: string; image: string; imageAlt: string };
  /** The Journal heading's words are the admin's (Journal page), not the website's defaults. */
  headingFromAdmin: boolean;
  /** Sections with live posts here, for the section links ("All" is the Journal itself). */
  sections: (BlogSectionLink & { posts: number })[];
  /** The section this page is (null on the Journal, a tag or an author page). */
  activeSection: string | null;
  author: BlogAuthorInfo | null;
  /** Home › Journal › … (the last one is this page). */
  breadcrumbs: { label: string; href?: string }[];
};

/** What the article's share row shares: its canonical address (absolute) and cover. */
export type ArticleShare = { url: string; image: string | null };
