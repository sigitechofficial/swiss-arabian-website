import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { findHardCodedCopy, looksLikeProse } from "@/test/hardCodedCopy";

/**
 * Every `.ts` / `.tsx` file under `src/` is a shopper file unless it is excluded below with its
 * reason: a sentence written into one would show English on every other language's pages, so the
 * scan fails until it moves to a message key (`src/messages/<locale>.json`, or a brand's own
 * `src/brands/<brand>/i18n/messages/<locale>/<area>.json`), or is allow-listed below with a reason.
 * A new file is covered the day it is written (before 2026-12-18 only a fixed list of ~110 files
 * was scanned, and the product grid's "Products" heading slipped through).
 */
const EXCLUDED: ReadonlyArray<{ pattern: RegExp; reason: string }> = [
  { pattern: /\.(spec|test)\.tsx?$/, reason: "tests" },
  { pattern: /(^|\/)testing\//, reason: "test data" },
  { pattern: /\.fixture\.ts$/, reason: "test data" },
  { pattern: /^test\//, reason: "test helpers" },
  { pattern: /\.d\.ts$/, reason: "type declarations (generated API types)" },
  // Dev-only Sapil kit and preview: `page.dev.tsx` routes, notFound() in production unless
  // SAPIL_KIT=1 (the visual diff). DEV_ONLY below proves no shipped file imports them.
  { pattern: /^app\/\[site\]\/\[locale\]\/\(dev\)\//, reason: "dev-only routes" },
  { pattern: /^brands\/sapil\/kit\//, reason: "dev-only Sapil design kit" },
  { pattern: /^brands\/sapil\/components\/home\/fixtures\.ts$/, reason: "dev-only kit fixture" },
  // Route handlers answer programs (JSON errors, robots.txt, the sitemap, the manifest), not pages.
  { pattern: /(^|\/)route\.ts$/, reason: "route handlers" },
  // Header design comparisons /lp/1–6: not linked from the shop (2026-12-18 report: reachable in
  // production with a fixed English menu; 404 outside dev is the owner's call).
  { pattern: /^app\/\[site\]\/\[locale\]\/\(lp\)\//, reason: "header design comparison pages" },
  { pattern: /^features\/landing-pages\//, reason: "header design comparison pages" },
  // Tailwind class constants (src/styles has its own guards).
  { pattern: /^styles\//, reason: "class constants" },
  // Build and start configuration checks: messages for the developer running the build.
  { pattern: /^lib\/config\//, reason: "configuration checks" },
  { pattern: /^lib\/brand\/(validate|types|brandConfig\.schema|publicEnv)\.ts$/, reason: "configuration checks" },
  // Server-to-server answers and logs (the admin's site reports, cache refresh signatures, auth forwarding).
  { pattern: /^lib\/site\/(siteCapabilities|siteRefreshSignature)\.ts$/, reason: "server-to-server answers" },
  { pattern: /^lib\/auth\/server\//, reason: "server-to-server answers" },
  // Analytics page names sent to Insider and the reports: one language on purpose, so reports group
  // every language's visits together. Never shown.
  { pattern: /^lib\/analytics\//, reason: "analytics names" },
  { pattern: /^lib\/insider\.ts$/, reason: "analytics names" },
  { pattern: /^components\/layout\/InsiderScripts\.tsx$/, reason: "analytics names" },
  // Rewritten without English on feat/blog-enterprise (blogs worker, 2026-12-18, unmerged). The
  // test below fails once the file is clean: remove this line in that merge.
];

/** Excluded modules that must never ship: no scanned file may import them. */
const DEV_ONLY = [/^brands\/sapil\/kit\//, /^brands\/sapil\/components\/home\/fixtures$/, /^app\/\[site\]\/\[locale\]\/\(dev\)\//];

/** Excluded until another branch merges: fails once the file has no hard-coded copy left. */
const PENDING_ELSEWHERE: string[] = [];

/**
 * Text allowed to stay in the source, by file, each with its reason. Anything
 * else a shopper reads belongs in `src/messages/<locale>.json`.
 */
const ALLOWED: Record<string, string[]> = {
  // English phrases the tests assert a pending registration never shows (not rendered).
  "features/subscriptions/utils/subscriptionRules.ts": [
    "payment successful",
    "order confirmed",
    "delivery confirmed",
    "next charge",
    "automatically renews",
    "active subscription",
  ],
  // Provider names shown as the provider's mark.
  "features/checkout/components/TabbyReturnView.tsx": ["Tabby"],
  "features/checkout/components/TamaraReturnView.tsx": ["Tamara"],
  // Tabby's / Tamara's own mandated wording ({en, ar} provider texts, see providerText.ts).
  "features/checkout/utils/tabby.ts": [
    "Sorry, Tabby is unable to approve this purchase. Please use an alternative payment method for your order.",
    "You aborted the payment. Please retry or choose another payment method.",
    "Pay later with Tabby",
    "4 payments of {} /mo or up to 12 months.",
  ],
  "features/checkout/utils/tamara.ts": [
    "Sorry, Tamara is not available for this order. Please use an alternative payment method.",
    "Tamara could not approve this purchase. Please choose another payment method.",
    "You cancelled the Tamara payment. Please retry or choose another payment method.",
    "Split into 4 interest-free payments of {} with Tamara.",
  ],
  // Sign-in provider names, the same in every language (the sentences around them are message keys).
  // "name email" is the scope sent to Apple, never shown.
  "features/auth/lib/socialProviders.ts": ["Google", "Apple", "name email"],
  // Wallet names.
  "features/checkout/utils/paymentOptions.ts": ["Apple Pay", "Google Pay"],
  // Google asks for its name beside its suggestions, untranslated.
  "lib/google/SuggestInput.tsx": ["Google Maps"],
  // The Tamara wordmark (a logo drawn as text).
  "features/checkout/components/checkout/CheckoutPayment.tsx": ["tamara"],
  // "Pay" is part of the Apple Pay / Google Pay marks.
  "features/checkout/components/checkout/InlineMethodPayment.tsx": ["Pay"],
  // The concentration term (perfumery's own term, printed the same on every label).
  // The catalog's placeholder text, matched to hide it (not shown).
  "features/catalog/hooks/useProductDetailPage.ts": ["Product details will appear"],
  // Social network names.
  // Wallet and provider marks, the same in every language. Card scheme names are never written in
  // website code: they come from the backend's card catalogue (UAE-G1230).
  "components/payments/TabbyLogo.tsx": ["Tabby"],
  "features/catalog/utils/instalments.ts": ["Tamara", "Tabby"],
  "features/cart/components/CartTamaraPromo.tsx": ["Tamara"],
  "brands/sapil/components/checkout/SapilInlinePayment.tsx": ["tabby"],
  "brands/sapil/pages/checkout/SapilPaymentScreens.tsx": ["Tabby", "Tamara"],
  "brands/sapil/ui/Forms.tsx": ["VISA"],
  // Social network names.
  "features/catalog/components/pdp/PdpShare.tsx": ["Facebook", "Pinterest"],
  "brands/sapil/components/product-page/PdpShare.tsx": ["Facebook", "Pinterest"],
  "lib/social/socialNetworks.tsx": ["Facebook", "Instagram", "Snapchat", "Pinterest"],
  // Brand names in the brand's configuration (its per-language texts are checked by brandTextLanguages.spec.ts).
  "lib/brand/brands/swiss-arabian.ts": [
    "Swiss Arabian",
    "Swiss Arabian Online Perfume Store",
    "Shop Swiss Arabian perfumes, oud, attars and gift sets online.",
    "Swiss Arabian, parfumerie en ligne",
    "Achetez en ligne les parfums, l’oud, les attars et les coffrets cadeaux Swiss Arabian.",
    // The house story (UAE-G1265: brand voice, moved here from the shared messages).
    "Our Story · Est. 1974",
    "Notre histoire · Depuis 1974",
    "A legacy where two worlds meet",
    "Un héritage où deux mondes se rencontrent",
    "For five decades, Swiss Arabian has built its identity on duality — the meeting point of Western craftsmanship and Oriental tradition. From precious beginnings to a house known the world over, that fusion turns deep local knowledge into fragrance of universal quality.",
    "Depuis cinq décennies, Swiss Arabian a bâti son identité sur une dualité : la rencontre du savoir-faire occidental et de la tradition orientale. Des débuts précieux à une maison reconnue dans le monde entier, cette alliance transforme une connaissance profonde du terroir en parfums d’une qualité universelle.",
    "Swiss Arabian heritage",
    "Patrimoine Swiss Arabian",
  ],
  // Plain HTTP status texts the proxy answers before a site or language is known (no page to word them).
  "proxy.ts": ["Not found", "Service unavailable", "Forbidden"],
  "lib/brand/brands/sapil.ts": [
    "Sapil",
    "Sapil Online Perfume Store",
    "Shop Sapil perfumes online.",
    "Sapil, parfumerie en ligne",
    "Achetez en ligne les parfums Sapil.",
  ],
  // Codes that look like words: each is worded by its message key where it is shown.
  "features/orders/utils/orderStatus.ts": ["Placed", "Confirmed", "Preparing", "Shipped", "Delivered"],
  "features/catalog/utils/pdpMetafields.ts": ["Top", "Heart", "Base"],
  // schema.org dayOfWeek values (structured data for search engines, an English enumeration).
  "features/stores/utils/openingHours.ts": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
  "lib/seo/openingHours.ts": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
  // Open Graph `product:availability` and robots values (enumerations read by crawlers).
  "app/[site]/[locale]/(shop)/products/[slug]/page.tsx": ["in stock", "out of stock"],
  "features/catalog/components/OfferListNoIndex.tsx": ["noindex, follow"],
  "lib/seo/siteRobots.ts": ["Allow: {}", "Disallow: {}", "Host: {}", "Sitemap: {}"],
  // ISO 15924 script codes.
  "lib/i18n/locales.ts": ["Arab", "Hebr", "Thaa", "Syrc", "Nkoo", "Adlm", "Rohg", "Mand", "Samr", "Mend"],
  // Sent to the backend for staff, D365 and couriers (one language, like the backend writes them).
  "features/checkout/hooks/useCheckout.ts": ["Bag changed during checkout"],
  "features/account/utils/addressRegions.ts": ["Block", "Street", "Avenue", "Building", "Floor", "Flat", "Zone", "District", "Additional number", "Short address"],
  // The QA "Fill test data" button's test-order address (AE/SA test markets; a tester's data, not wording).
  "features/checkout/utils/checkoutTestData.ts": [
    "Test Order UAE",
    "Sheikh Zayed Road, Building 12",
    "Apartment 304 — TEST ORDER, do not ship",
    "Dubai",
    "Test Order KSA",
    "King Fahd Road, Building 8",
    "Apartment 12 — TEST ORDER, do not ship",
    "Riyadh",
  ],
  // The catalog's placeholder description, matched to hide it (never shown).
  "features/catalog/api/catalog.service.ts": ["Product details will appear once the catalog is fully refreshed."],
  // Developer text: an Error's message (shoppers read getUserFacingErrorMessage), a dev warning's label.
  "lib/api/apiError.ts": ["Request failed with status {}"],
  "brands/sapil/i18n/load.ts": ["sapil {} / {} .json"],
  // Code: an auth header, a cookie flag, a CSS selector, a message-key path.
  "features/auth/lib/performLogout.ts": ["Bearer {}"],
  "features/markets/utils/zoneCookie.ts": ["Secure"],
  "features/checkout/hooks/useInlinePaymobCard.ts": ["input, form"],
  "features/checkout/utils/checkoutPrefill.ts": ["shipping. {}"],
  // Class lists, CSS values and font stacks the scan reads as words.
  "features/catalog/catalogChrome.ts": [
    "sticky top-[calc(var(--site-header-h,9.25rem)+1rem)] self-start pb-6 max-[860px]:fixed max-[860px]:inset-x-0 max-[860px]:top-auto max-[860px]:bottom-0 max-[860px]:z-[200] max-[860px]:m-0 max-[860px]:flex max-[860px]:w-full max-[860px]:max-h-[min(85vh,640px)] max-[860px]:flex-col max-[860px]:overflow-hidden max-[860px]:rounded-t-2xl max-[860px]:border max-[860px]:border-b-0 max-[860px]:border-[var(--line)] max-[860px]:bg-[var(--cream,#faf6ee)] max-[860px]:p-0 max-[860px]:shadow-[0_-16px_48px_rgba(10,6,3,0.28)] max-[860px]:transition-transform {}",
  ],
  "components/layout/ConsentBanner.tsx": ["{} border border-black/20"],
  "components/layout/TopbarTicker.tsx": ["topbar-ticker-scroll {} ms linear 1 both"],
  "brands/sapil/ui/Button.tsx": [
    "{} border border-sapil-accent bg-sapil-accent text-sapil-white hover:bg-sapil-white hover:text-sapil-accent",
    "{} border border-sapil-line-2 bg-sapil-card hover:border-sapil-accent",
  ],
  "brands/sapil/components/checkout/paymentLook.ts": ["Poppins, system-ui, sans-serif"],
  // Sapil v2 pages: GSAP scroll positions ("top top") and message-key names built from parts
  // (`launch${n}Word`, `soc_${key}_note${j}Name`); never shown.
  "brands/sapil/v2/home/HomeV2Client.tsx": ["Top", "Heart", "Base", "launch {} {}", "launch {} Word", "launch {} Family", "launch {} Tagline", "top top", "top bottom", "bottom top", "top {} %", "left right", "right left"],
  "brands/sapil/v2/collection/SocietyV2Client.tsx": ["note {} Name", "note {} Text"],
  "brands/sapil/v2/collection/CollectionV2Client.tsx": ["top top", "top bottom", "bottom top"],
  "brands/sapil/v2/home/HomeV2More.tsx": ["top top", "top bottom", "bottom top"],
  "features/checkout/utils/stripeCheckoutAppearance.ts": ["Benton Sans Wide"],
  // The local font the text logo is sized from while its own font loads.
  "components/layout/navbar/brandWordmarkFont.ts": ["Times New Roman"],
  // The name of a font of our own in globals.css.
  "fonts/readingFont.ts": ["Outfit Latin Stand-in"],
  "features/stores/components/map/LeafletStoreMap.tsx": [
    "<div style=\"width: {} px;height: {} px;border-radius:9999px;background: {} ;color:#fff;font:700 11px/ {} px system-ui,sans-serif;text-align:center;box-shadow:0 1px 4px rgba(0,0,0,.35);border:2px solid #fff\"> {} </div>",
    // The map tiles' required attribution (Esri's own wording).
    "Tiles &copy; Esri",
  ],
  // Shared with the admin (no app imports): English defaults for `words` (the website passes
  // its own), inline CSS values, and labels drawn only while editing in the admin playground.
  "features/onsite/design/OnsiteDesignView.tsx": [
    "Please enter a valid email address.",
    "Please enter your phone number.",
    "Please tick the box to agree.",
    "Something went wrong. Please try again.",
    "This form is not available right now.",
    "Time left",
    "Close",
    "Message",
    "Confirm your email with the link we just sent you. Your code works once it is confirmed.",
    // Font stack, led by the riyal and dirham signs' font (UAE-G900).
    "var(--font-currency-signs), var(--font-heading, var(--font-serif, Georgia, 'Times New Roman', serif))",
    "@keyframes sa-onsite-fade { from { opacity: 0 } to { opacity: 1 } } @keyframes sa-onsite-zoom { from { opacity: 0; transform: scale(.92) } to { opacity: 1; transform: scale(1) } } @keyframes sa-onsite-slide-up { from { opacity: 0; transform: translateY(24px) } to { opacity: 1; transform: translateY(0) } } @keyframes sa-onsite-slide-down { from { opacity: 0; transform: translateY(-24px) } to { opacity: 1; transform: translateY(0) } } @media (prefers-reduced-motion: reduce) { [data-onsite-box] { animation: none !important } }",
    "Add your image",
    "Edit element {}",
    "1px dashed transparent",
    "min( {} px, calc(100% - 32px))",
    // CSS justify-content value: a full bar line starts at the edge instead of spilling (QA-109).
    "safe center",
  ],
};

const root = path.resolve(__dirname, "../..");

/** The payment gateways. Shoppers see how they pay, never who processes it (D201, owner 2026-12-14). */
const GATEWAY_NAME = /\b(stripe|paymob|telr|amwal)\b/i;

describe("shopper pages never show a payment gateway (D201)", () => {
  it("allows no gateway name in the source of a shopper page", () => {
    const allowedGateways = Object.entries(ALLOWED).flatMap(([file, texts]) =>
      texts.filter((text) => GATEWAY_NAME.test(text)).map((text) => `${file} ${JSON.stringify(text)}`),
    );
    expect(allowedGateways).toEqual([]);
  });
});

const SOURCE_FILE = /\.tsx?$/;

function sourceFiles(dir: string, base = ""): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const rel = base ? `${base}/${entry.name}` : entry.name;
    if (entry.isDirectory()) return sourceFiles(path.join(dir, entry.name), rel);
    return SOURCE_FILE.test(entry.name) ? [rel] : [];
  });
}

const exclusion = (file: string) => EXCLUDED.find((rule) => rule.pattern.test(file));
const ALL_FILES = sourceFiles(root);
const SCANNED = ALL_FILES.filter((file) => !exclusion(file));

function hardCodedCopy(file: string) {
  return findHardCodedCopy(readFileSync(path.join(root, file), "utf8"), file);
}

describe("shopper pages have no hard-coded English", () => {
  it("scans every shopper file", () => {
    // A path rule that matches nothing has gone stale (a file moved): fix the rule.
    const unused = EXCLUDED.filter((rule) => !ALL_FILES.some((file) => rule.pattern.test(file))).map((rule) => String(rule.pattern));
    expect(unused).toEqual([]);
    expect(SCANNED.length).toBeGreaterThan(900);
  });

  it.each(SCANNED)("%s", (file) => {
    const allowed = new Set(ALLOWED[file] ?? []);
    const found = hardCodedCopy(file)
      .filter((hit) => !allowed.has(hit.text))
      .map((hit) => `${file}:${hit.line} ${JSON.stringify(hit.text)}`);
    expect(found).toEqual([]);
  });

  it("allows only texts that are still there", () => {
    const stale = Object.entries(ALLOWED).flatMap(([file, texts]) => {
      if (!SCANNED.includes(file)) return [`${file} (not a scanned file)`];
      const found = new Set(hardCodedCopy(file).map((hit) => hit.text));
      return texts.filter((text) => !found.has(text)).map((text) => `${file} ${JSON.stringify(text)}`);
    });
    expect(stale).toEqual([]);
  });

  it("ships no dev-only module", () => {
    const importsOf = (file: string) =>
      [...readFileSync(path.join(root, file), "utf8").matchAll(/(?:from\s+|import\s*\(\s*)["']([^"']+)["']/g)].map(
        ([, spec]) =>
          spec!.startsWith("@/")
            ? spec!.slice(2)
            : spec!.startsWith(".")
              ? path.posix.normalize(path.posix.join(path.posix.dirname(file), spec!))
              : spec!,
      );
    const shippedImports = SCANNED.flatMap((file) =>
      importsOf(file)
        .filter((target) => DEV_ONLY.some((rule) => rule.test(target.replace(/\.tsx?$/, ""))))
        .map((target) => `${file} imports ${target}`),
    );
    expect(shippedImports).toEqual([]);
  });

  it.each(PENDING_ELSEWHERE)("%s still waits for its branch", (file) => {
    // Clean now: its branch has merged. Remove the file from EXCLUDED and PENDING_ELSEWHERE.
    expect(hardCodedCopy(file).length).toBeGreaterThan(0);
  });
});

describe("the scan", () => {
  it("finds JSX text, prose attributes, toasts and plural templates", () => {
    const source = `
      export function View({ n }: { n: number }) {
        toast.error("Could not save your address.");
        const label = \`\${n} products\`;
        return (
          <section aria-label="Order summary" className="flex items-center gap-2">
            <h2>Thank you</h2>
            <input placeholder="Search" />
            <p>{label}</p>
          </section>
        );
      }`;
    expect(findHardCodedCopy(source).map((hit) => hit.text)).toEqual([
      "Could not save your address.",
      "{} products",
      "Order summary",
      "Thank you",
      "Search",
    ]);
  });

  it("skips code: imports, classes, keys, comparisons, types and developer errors", () => {
    const source = `
      import { Thing } from "Some Module";
      type Tone = "Very Good";
      const key = "checkout.confirmation.title";
      export function View({ status }: { status: string }) {
        if (status === "Payment Pending") throw new Error("Not reachable here");
        console.warn("Something odd happened");
        return <div className="relative flex w-full" data-state="Open Now">{t("home")}</div>;
      }`;
    expect(findHardCodedCopy(source)).toEqual([]);
  });

  it("skips entities, inline styles, JSON-LD keywords, key lists and Error classes' own messages", () => {
    const source = `
      class HeldBagError extends Error {
        constructor() { super("The held bag could not be released"); }
      }
      const ld = { "@type": "Product", rel: "noopener noreferrer" };
      export function View({ keyName }: { keyName: string }) {
        if (["Home", "End"].includes(keyName)) return null;
        return <p style={{ fontFamily: "Benton Sans Wide" }}>&ldquo;{keyName}&rdquo; &nbsp;</p>;
      }`;
    expect(findHardCodedCopy(source)).toEqual([]);
  });

  it("still finds words next to an entity and in a plain error object", () => {
    const source = `
      const failure = { message: "Could not save" };
      export const View = () => <p>View details &nbsp;→</p>;`;
    expect(findHardCodedCopy(source).map((hit) => hit.text)).toEqual(["Could not save", "View details &nbsp;→"]);
  });

  it("tells words from identifiers", () => {
    expect(looksLikeProse("Subtotal")).toBe(true);
    expect(looksLikeProse("Choose Men or Women.")).toBe(true);
    expect(looksLikeProse("PENDING_PAYMENT")).toBe(false);
    expect(looksLikeProse("rounded-full px-3 py-1")).toBe(false);
    expect(looksLikeProse("subscriptions.plan.queueFull")).toBe(false);
  });
});
