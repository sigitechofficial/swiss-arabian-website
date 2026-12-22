import type { Metadata } from "next";
import { D2OnlyPage, d2OnlyMetadata } from "@/features/site-pages/design2/d2OnlyPage";

/** Design 2 only (Website → Page designs); without it this address is not a page. */
export async function generateMetadata(): Promise<Metadata> {
  return d2OnlyMetadata("join-our-team", "/join-our-team");
}

export default function Page() {
  return <D2OnlyPage pageKey="join-our-team" path="/join-our-team" />;
}
