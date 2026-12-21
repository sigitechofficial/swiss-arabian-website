import type { Metadata } from "next";
import { BlogListing, blogListingMetadata, type BlogListTarget } from "@/features/blog/routes/blogListingRoute";

/** /blog/author/{slug}: the Journal's author list (G1135). Page 2+ (`?page=N`) is served from `p/[page]`. */
export const revalidate = 300;

export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

const target = async (params: Props["params"]): Promise<BlogListTarget> => ({
  kind: "author",
  slug: decodeURIComponent((await params).slug),
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return blogListingMetadata(1, await target(params));
}

export default async function BlogAuthorPage({ params }: Props) {
  return <BlogListing page={1} target={await target(params)} />;
}
