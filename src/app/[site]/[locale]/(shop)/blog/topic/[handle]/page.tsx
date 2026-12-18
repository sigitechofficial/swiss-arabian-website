import type { Metadata } from "next";
import { BlogListing, blogListingMetadata, type BlogListTarget } from "@/features/blog/routes/blogListingRoute";

/** /blog/topic/{handle}: the Journal's section list (G1135). Page 2+ (`?page=N`) is served from `p/[page]`. */
export const revalidate = 300;

export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ handle: string }> };

const target = async (params: Props["params"]): Promise<BlogListTarget> => ({
  kind: "section",
  handle: decodeURIComponent((await params).handle),
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return blogListingMetadata(1, await target(params));
}

export default async function BlogSectionPage({ params }: Props) {
  return <BlogListing page={1} target={await target(params)} />;
}
