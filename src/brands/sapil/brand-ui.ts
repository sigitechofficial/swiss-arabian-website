/**
 * Sapil's UI for every route (the brand UI contract, see src/brands/README.md).
 *
 * Every name of the contract is exported here by name (no `export *` of
 * Swiss Arabian's barrel, which pulled its whole UI into Sapil's bundles).
 * `src/brands/contract.check.ts` fails the type check if a name is missing.
 * Keep each area's lines inside its block (see docs/sapil/BUILD_CONVENTIONS.md).
 */
export { BrandHead } from "./BrandHead";

// --- shared, brand-neutral parts (nothing visible: JSON-LD script, a path-based slot) ---
// Imported from their own modules (not from feature barrels) so nothing else comes along.
export { CatalogJsonLd } from "@/features/catalog/components/CatalogJsonLd";
export { MarketSeoTextSlot } from "@/features/seo-footer/MarketSeoTextSlot";
// --- Sapil's own loading / placeholder / SEO text ---
export { SapilPageLoading as PageLoading } from "./components/states/SapilPageLoading";
export {
  SapilFeaturePlaceholder as FeaturePlaceholder,
  SapilOurStoryFallback as OurStoryFallbackView,
} from "./components/states/SapilPlaceholders";
export { SapilFooterSeoText as FooterSeoText } from "./components/shell/SapilFooterSeoText";
// Off for Sapil (brand features): every route below answers "not found" before it renders
// (requireBrandFeature) and is never linked. Swiss Arabian's views stay only to fill the contract.
export { AccountPlaceholderPageView } from "@/features/account/components/AccountPlaceholderPageView";
export { AccountRewardsPageView } from "@/features/account/components/AccountRewardsPageView";
export { EmployeeBenefitsAccountView as AccountEmployeeBenefitsPageView } from "@/features/employeeBenefits/components/EmployeeBenefitsAccountView";
export { AccountSubscriptionDetailPageView } from "@/features/subscriptions/components/AccountSubscriptionDetailPageView";
export { AccountSubscriptionsPageView } from "@/features/subscriptions/components/AccountSubscriptionsPageView";
export { SubscriptionCheckoutPageView } from "@/features/subscriptions/components/SubscriptionCheckoutPageView";
// Off for Sapil (`features.reviews`): the shared view, never shown.
export { ShopReviewsPageView } from "@/features/reviews/components/ShopReviewsPageView";
export { SubscriptionsPageView } from "@/features/subscriptions/components/SubscriptionsPageView";

// --- shell (StorefrontShell, error and 404 chrome) ---
export { SapilStorefrontShell as StorefrontShell } from "./components/shell/SapilStorefrontShell";
// Sapil keeps its full frame on checkout (its own checkout page and chrome).
export { SapilCheckoutShell as CheckoutShell } from "./components/shell/SapilCheckoutShell";
export { SapilCrashFallback as CrashFallback } from "./components/states/SapilErrorViews";
export { SapilShopUnavailableView as ShopUnavailableView } from "./components/states/SapilShopUnavailableView";

// --- home + content (HomePageView, Blog*, FaqPageView, SitePageView, …) ---
export { SapilHomePage as HomePageView } from "./pages/home/SapilHomePage";
// The home route: Design 1 (the CMS homepage) or Design 2 (the v2 landing page), per market.
export { SapilHomeRoute as HomeRouteView, SapilDesignPreviewHome as DesignPreviewHome } from "./pages/home/SapilHomeRoute";
export { SapilCmsPreviewHome as CmsPreviewHomeView } from "./pages/home/SapilCmsPreviewHome";
export { SapilBlogPage as BlogPageView } from "./pages/content/SapilBlogPage";
export { SapilBlogArticlePage as BlogArticlePageView } from "./pages/content/SapilBlogArticlePage";
export { SapilFaqPage as FaqPageView } from "./pages/content/SapilFaqPage";
export { SapilSitePage as SitePageView } from "./pages/content/SapilSitePage";
export { SapilSitePageRoute as SitePageRoute } from "./pages/content/SapilSitePageRoute";
export { SapilCollectionsRoute as CollectionsPageView } from "./pages/content/SapilCollectionsRoute";
export { SapilContactRoute as ContactRouteView } from "./pages/content/SapilContactRoute";
export { SapilAccountDesignFrame as AccountDesignFrame } from "./pages/account/SapilAccountDesignFrame";
export { SapilReviewRequestPage as ReviewRequestPageView } from "./pages/content/SapilReviewRequestPage";
export { SapilOfferPage as OfferPageView } from "./pages/content/SapilOfferPage";
export { SapilReturnTermsPage as ReturnTermsPageView } from "./pages/content/SapilReturnTermsPage";
export { SapilPoliciesHub as PoliciesHubPageView } from "./components/policies/SapilPoliciesHub";
export { SapilSeoFaqSection as SeoFaqSection } from "./components/content/SapilSeoFaqSection";
export {
  SapilUnsubscribePage as UnsubscribeView,
  SapilEmailLinkPage as EmailLinkRedirect,
  SapilNewsletterLinkPage as NewsletterLinkView,
} from "./pages/content/SapilEmailPages";
export {
  SapilStoreLocatorPage as StoreLocatorPageView,
  SapilStoreAreaPage as StoreAreaPageView,
  SapilStorePage as StorePageView,
} from "./pages/content/SapilStorePages";

// --- catalog (listings, product page, search, collections) ---
export {
  SapilProductsListing as ProductsListing,
  SapilCollectionListing as CollectionListing,
  SapilDesignPreviewCollection as DesignPreviewCollection,
  SapilCategoryListing as CategoryListing,
  SapilProductRoute as ProductDetailPageView,
  SapilSearchRoute as SearchPageView,
} from "./pages/catalog/SapilListings";

// --- bag, checkout, orders, tracking ---
// Bag and checkout: Design 1, or Design 2 (the v2 look) per market under Website → Page designs.
export { SapilCartRoute as CartPageView, SapilCheckoutRoute as CheckoutPageView } from "./pages/checkout/SapilBagRoutes";
// The team's /preview/design-2 shop pages (local and dev only).
export { SapilDesignPreviewPage as DesignPreviewPage } from "./v2/shop/SapilDesignPreviewPage";
export {
  SapilAmwalReturn as AmwalReturnView,
  SapilCheckoutSpinner as CheckoutSpinnerState,
  SapilCheckoutStateShell as CheckoutStateShell,
  SapilPaymentCancel as PaymentCancelView,
  SapilPaymentSuccess as PaymentSuccessView,
  SapilTabbyReturn as TabbyReturnView,
  SapilTamaraReturn as TamaraReturnView,
  SapilTelrReturn as TelrReturnView,
} from "./pages/checkout/SapilPaymentScreens";
export {
  SapilPaymobPaymentForm as PaymobPaymentFormView,
  SapilStripePaymentForm as StripePaymentFormView,
} from "./pages/checkout/SapilCardPayment";
export { SapilOrderConfirmationPage as OrderConfirmationView } from "./pages/orders/SapilOrderConfirmationPage";
export { SapilOrdersPage as PurchaseHistoryPageView } from "./pages/orders/SapilOrdersPage";
export { SapilOrderDetailPage as AccountOrderDetailPageView } from "./pages/orders/SapilOrderDetailPage";
export { SapilGuestTrackingPage as GuestTrackingPageView, SapilTrackLookupPage as TrackLookupView } from "./pages/orders/SapilTrackPages";
export { SapilAfterSalesFlowPage as AfterSalesFlowPageView } from "./pages/orders/SapilAfterSalesFlowPage";

// --- auth + account ---
export {
  SapilForgotPasswordPage as ForgotPasswordPageView,
  SapilLoginPage as LoginPageView,
  SapilRegisterPage as RegisterPageView,
  SapilResetPasswordPage as ResetPasswordPageView,
  SapilVerifyPage as VerifyPageView,
} from "./pages/auth/SapilAuthPages";
export {
  SapilAccountAddressesPage as AccountAddressesPageView,
  SapilAccountAfterSalesPage as AccountAfterSalesPageView,
  SapilAccountPage as AccountPageView,
  SapilAccountProfilePage as AccountProfilePageView,
  SapilAccountReviewsPage as AccountReviewsPageView,
  SapilAccountSecurityPage as AccountSecurityPageView,
  SapilAccountWishlistPage as AccountWishlistPageView,
  SapilPaymentsPage as PaymentsPageView,
} from "./pages/account/SapilAccountPages";

/** CMS section types this brand's home shows (reported to the backend: site capabilities). */
export { HOME_SECTION_TYPES } from "./homeSectionTypes";
