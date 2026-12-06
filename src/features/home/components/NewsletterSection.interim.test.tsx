import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { NewsletterSection } from "./NewsletterSection";
import { NEWSLETTER_SIGNUP_AVAILABLE } from "@/features/newsletter/hooks/useNewsletterSignup";

/** UAE-G356 (interim): no form pretends to sign a shopper up while no sign-up exists. */
describe("newsletter forms are hidden until the real sign-up exists (UAE-G356)", () => {
  it("draws no newsletter form", () => {
    expect(NEWSLETTER_SIGNUP_AVAILABLE).toBe(false);
    const { container } = render(<NewsletterSection />);
    expect(container.querySelector("form")).toBeNull();
    expect(container).toBeEmptyDOMElement();
  });
});
