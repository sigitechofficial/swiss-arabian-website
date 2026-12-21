import type { Metadata } from "next";
import { routePage } from "@/features/catalog/routes/listingRoutes";
import { BlogListing, blogListingMetadata, type BlogListTarget } from "@/features/blog/routes/blogListingRoute";

/** /blog/tag/{tag}?page=N (the proxy serves page 2+ here; the address keeps ?page=N). */
export const revalidate = 300;

export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ tag: string; page: string }> };

const target = async (params: Props["params"]): Promise<BlogListTarget> => ({
  kind: "tag",
  tag: decodeURIComponent((await params).tag),
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return blogListingMetadata(routePage((await params).page), await target(params));
}

export default async function BlogTagPageN({ params }: Props) {
  return <BlogListing page={routePage((await params).page)} target={await target(params)} />;
}
