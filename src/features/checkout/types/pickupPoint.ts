/** A point the order is collected from, in the page's language (the courier's locker or counter). */
export interface PickupPointView {
  id: string;
  /** The code on the locker itself. */
  name: string;
  kind: "LOCKER" | "COUNTER" | null;
  /** The shop or building it stands in. */
  host: string | null;
  address: string | null;
  city: string | null;
  directions: string | null;
  latitude: number | null;
  longitude: number | null;
}

export interface PickupPointHours {
  /** 1 = Monday … 7 = Sunday. */
  weekday: number;
  closed: boolean;
  allDay: boolean;
  periods: { from: string; to: string }[];
}

export interface PickupPointOption extends PickupPointView {
  full: boolean;
  freeDays: number | null;
  hours: PickupPointHours[];
  distanceKm: number | null;
}

export interface PickupPointsResult {
  total: number;
  points: PickupPointOption[];
}

export interface PickupPointSearch {
  deliveryMethodId: string;
  query?: string;
  city?: string;
  latitude?: number;
  longitude?: number;
}
