/** An offer's kind, for its label and icon. "tiers": a spend ladder; "code": a code the shopper types. */
export type OfferIcon = "bundle" | "delivery" | "card" | "star" | "tag" | "gift" | "bank" | "clock" | "tiers" | "code";

export type OfferAction = { label: string; href: string } | { label: string; copy: string };

export type OfferProgress = {
  value: number;
  max: number;
  label: string;
  /**
   * Where the bar reaches with the product on the page, when that is more than `value` (the bag's
   * own): drawn as a lighter part after the bag's (B13-10).
   */
  withProduct?: number;
};

/**
 * One row in the offers modal. `progress` is the server's spend-goal progress for the shopper's
 * bag plus the product at the chosen quantity (UAE-G448).
 */
export type PdpOffer = {
  id: string;
  tag: string;
  icon: OfferIcon;
  featured?: boolean;
  short?: string;
  headline?: string;
  title: string;
  text?: string;
  progress?: OfferProgress;
  action?: OfferAction;
  /** "Ends 7 December": the offer's last day in the market (UAE-G103); absent = no end date. */
  ends?: string;
  /** The largest percentage off the offer gives, from the server's number (never its wording). */
  percentOff?: number;
  /** The percentage is the top of a range (a spend ladder): the stamp says "up to". */
  percentIsTop?: boolean;
};
