import type { Metadata } from "next";
import { BlogListing, blogListingMetadata, type BlogListTarget } from "@/features/blog/routes/blogListingRoute";

/** /blog/tag/{tag}: the Journal's tag list (G1135). Page 2+ (`?page=N`) is served from `p/[page]`. */
export const revalidate = 300;

export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ tag: string }> };

const target = async (params: Props["params"]): Promise<BlogListTarget> => ({
  kind: "tag",
  tag: decodeURIComponent((await params).tag),
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return blogListingMetadata(1, await target(params));
}

export default async function BlogTagPage({ params }: Props) {
  return <BlogListing page={1} target={await target(params)} />;
}
