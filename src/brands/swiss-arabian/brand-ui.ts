/**
 * Swiss Arabian's UI for every route: the brand UI contract.
 *
 * Routes import page components from `@brand-ui`, which the build points at
 * the active brand's `brand-ui.ts` (see next.config.ts, tsconfig.json,
 * vitest.config.ts and src/brands/README.md). Another brand exports the same
 * names (checked by `src/brands/contract.check.ts`).
 *
 * Every name comes from the module that defines it, never a feature's index file, and this
 * folder is side-effect free (its package.json): a route that renders one view loads that view,
 * not every page of the site (UAE-G840: every page loaded checkout, Stripe, account and order
 * code, 754 KB gzipped, through this barrel).
 */
export { StorefrontShell } from "@/components/layout/StorefrontShell";
export { CheckoutShell } from "@/components/layout/checkout/CheckoutShell";
export { FeaturePlaceholder } from "@/components/shared/FeaturePlaceholder";
export { PageLoading } from "@/components/ui/PageLoading";
export { ShopUnavailableView } from "@/components/ui/ShopUnavailableView";
export { CrashFallback } from "@/components/ui/CrashFallback";
export { EmployeeBenefitsAccountView as AccountEmployeeBenefitsPageView } from "@/features/employeeBenefits/components/EmployeeBenefitsAccountView";
export { AccountPageView } from "@/features/account/components/AccountPageView";
export { AccountPlaceholderPageView } from "@/features/account/components/AccountPlaceholderPageView";
export { AccountProfilePageView } from "@/features/account/components/AccountProfilePageView";
export { RewardsAccountView as AccountRewardsPageView } from "@/features/loyalty/components/RewardsAccountView";
export { AccountAddressesPageView } from "@/features/account/components/AccountAddressesPageView";
export { AccountSecurityPageView } from "@/features/account/components/AccountSecurityPageView";
export { AccountAfterSalesPageView } from "@/features/afterSales/components/AccountAfterSalesPageView";
export { ForgotPasswordPageView } from "@/features/auth/components/ForgotPasswordPageView";
export { LoginPageView } from "@/features/auth/components/LoginPageView";
export { RegisterPageView } from "@/features/auth/components/RegisterPageView";
export { ResetPasswordPageView } from "@/features/auth/components/ResetPasswordPageView";
export { VerifyPageView } from "@/features/auth/components/VerifyPageView";
export { BlogArticlePageView } from "@/features/blog/components/BlogArticlePageView";
export { BlogPageView } from "@/features/blog/components/BlogPageView";
export { CartPageView } from "@/features/cart/components/CartPageView";
export { ProductDetailPageView } from "@/features/catalog/components/ProductDetailPageView";
export { CatalogJsonLd } from "@/features/catalog/components/CatalogJsonLd";
export { CategoryListing, CollectionListing, ProductsListing } from "@/features/catalog/routes/listingRoutes";
export { AmwalReturnView } from "@/features/checkout/components/AmwalReturnView";
export { CheckoutPageView } from "@/features/checkout/components/CheckoutPageView";
export { OrderConfirmationView } from "@/features/checkout/components/OrderConfirmationView";
export { PaymentCancelView } from "@/features/checkout/components/PaymentCancelView";
export { PaymentSuccessView } from "@/features/checkout/components/PaymentSuccessView";
export { PaymobPaymentFormView } from "@/features/checkout/components/PaymobPaymentFormView";
export { StripePaymentFormView } from "@/features/checkout/components/StripePaymentFormView";
export { TabbyReturnView } from "@/features/checkout/components/TabbyReturnView";
export { TamaraReturnView } from "@/features/checkout/components/TamaraReturnView";
export { TelrReturnView } from "@/features/checkout/components/TelrReturnView";
export { CheckoutSpinnerState, CheckoutStateShell } from "@/features/checkout/components/CheckoutStateShell";
export { CmsPreviewHomeView } from "@/features/cms/components/CmsPreviewHomeView";
export { CollectionsPageView } from "@/features/collections/components/CollectionsPageView";
export { FaqPageView } from "@/features/faq/components/FaqPageView";
export { HomePageView } from "@/features/home/components/HomePageView";
// The home route: the same homepage (Swiss Arabian has one home design).
export { HomePageView as HomeRouteView } from "@/features/home/components/HomePageView";
// No Design 2 home or collection pages on Swiss Arabian: its /preview/design-2 pages are not found.
export { ContactRoute as ContactRouteView } from "@/features/support/components/ContactRoute";
export { PlainAccountFrame as AccountDesignFrame } from "@/lib/site/noAccountDesign";
export {
  NoDesignPreviewHome as DesignPreviewHome,
  NoDesignPreviewCollection as DesignPreviewCollection,
  NoDesignPreviewPage as DesignPreviewPage,
} from "@/lib/site/noDesignPreview";
export { AccountOrderDetailPageView } from "@/features/orders/components/AccountOrderDetailPageView";
export { PurchaseHistoryPageView } from "@/features/orders/components/PurchaseHistoryPageView";
export { PaymentsPageView } from "@/features/payments/components/PaymentsPageView";
export { OfferPageView } from "@/features/promotions/components/OfferPageView";
export { AccountReviewsPageView } from "@/features/reviews/components/AccountReviewsPageView";
export { ReviewRequestPageView } from "@/features/reviews/components/ReviewRequestPageView";
export { ShopReviewsPageView } from "@/features/reviews/components/ShopReviewsPageView";
export { SearchPageView } from "@/features/search/components/SearchPageView";
export { FooterSeoText } from "@/features/seo-footer/FooterSeoText";
export { MarketSeoTextSlot } from "@/features/seo-footer/MarketSeoTextSlot";
export { SitePageView } from "@/features/site-pages/components/SitePageView";
export { OurStoryFallbackView } from "@/features/site-pages/components/OurStoryFallbackView";
export { SitePageRoute } from "@/features/site-pages/sitePageRoute";
export { AccountSubscriptionDetailPageView } from "@/features/subscriptions/components/AccountSubscriptionDetailPageView";
export { AccountSubscriptionsPageView } from "@/features/subscriptions/components/AccountSubscriptionsPageView";
export { SubscriptionCheckoutPageView } from "@/features/subscriptions/components/SubscriptionCheckoutPageView";
export { SubscriptionsPageView } from "@/features/subscriptions/components/SubscriptionsPageView";
export { StoresPageView as StoreLocatorPageView, StoreAreaPageView } from "@/features/stores/components/StoresPageView";
export { StorePageView } from "@/features/stores/components/StorePageView";
export { GuestTrackingPageView } from "@/features/tracking/components/GuestTrackingPageView";
export { AfterSalesFlowPageView } from "@/features/afterSales/components/flow/AfterSalesFlowPageView";
export { TrackLookupView } from "@/features/tracking/components/TrackLookupView";
export { ReturnTermsPageView } from "@/features/afterSales/components/ReturnTermsPageView";
// No policies hub on Swiss Arabian: /policies answers "not found".
export { NoPoliciesHub as PoliciesHubPageView } from "@/features/site-pages/NoPoliciesHub";
export { SeoFaqSection } from "@/features/seo-faq/SeoFaqSection";
export { UnsubscribeView } from "@/features/journeys/components/UnsubscribeView";
export { NewsletterLinkView } from "@/features/newsletter/components/NewsletterLinkView";
export { EmailLinkRedirect } from "@/features/journeys/components/EmailLinkRedirect";
export { AccountWishlistPageView } from "@/features/wishlist/components/AccountWishlistPageView";
export { BrandHead } from "./BrandHead";

/** CMS section types this brand's home shows (reported to the backend: site capabilities). */
export { HOME_SECTION_TYPES } from "./homeSectionTypes";
