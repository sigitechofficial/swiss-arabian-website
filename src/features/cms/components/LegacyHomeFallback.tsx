import { LandingBundleCards } from "@/features/home/components/landing/LandingBundleCards";
import { LandingCollections } from "@/features/home/components/landing/LandingCollections";
import { LandingFeatureCards } from "@/features/home/components/landing/LandingFeatureCards";
import { LandingHero } from "@/features/home/components/landing/LandingHero";
import { LandingNotes } from "@/features/home/components/landing/LandingNotes";
import { HomeLivePlans } from "@/features/home/components/landing/HomeLivePlans";
import { LandingProductsBand } from "@/features/home/components/landing/LandingProductsBand";
import { LandingReel } from "@/features/home/components/landing/LandingReel";
import { LandingReviews } from "@/features/home/components/landing/LandingReviews";
import { LandingStoryHouse } from "@/features/home/components/landing/LandingStory";
import { LandingTrending } from "@/features/home/components/landing/LandingTrending";

/**
 * Pre-CMS hardcoded Homepage composition.
 * Used only when the content service cannot be reached; a market without a published
 * homepage shows its empty state instead.
 */
export function LegacyHomeFallback() {
  return (
    <div>
      <LandingHero />
      <LandingFeatureCards />
      <LandingProductsBand />
      <LandingCollections />
      <LandingNotes />
      <LandingTrending />
      <LandingBundleCards />
      <LandingReel />
      <LandingReviews />
      <LandingStoryHouse />
      <HomeLivePlans />
    </div>
  );
}
