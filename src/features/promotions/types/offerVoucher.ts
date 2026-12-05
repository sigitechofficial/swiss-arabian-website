export type OfferIcon = "bundle" | "delivery" | "card" | "star" | "tag" | "gift" | "bank" | "clock";

export type OfferContext = {
  qty: number;
  subtotal: number;
  price: number;
  fmt: (amount: number) => string;
};

export type OfferValue = string | ((ctx: OfferContext) => string);

export type OfferAction = { label: string; href: string } | { label: string; copy: string };

export type OfferProgress = {
  value: number;
  max: number;
  label: string;
};

/** One row in the offers modal. `title`, `text`, and `progress` may depend on quantity. */
export type PdpOffer = {
  id: string;
  tag: string;
  icon: OfferIcon;
  featured?: boolean;
  short?: string;
  headline?: string;
  title: OfferValue;
  text?: OfferValue;
  progress?: (ctx: OfferContext) => OfferProgress;
  action?: OfferAction;
  /** "Ends 7 December": the offer's last day in the market (UAE-G103); absent = no end date. */
  ends?: string;
  /** The largest percentage off the offer gives, from the server's number (never its wording). */
  percentOff?: number;
  /** The percentage is the top of a range (a spend ladder): the stamp says "up to". */
  percentIsTop?: boolean;
};
