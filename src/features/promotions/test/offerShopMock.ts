import type {
  OfferSelection,
  OfferShopGroup,
  offerTrayPlaces,
} from "../hooks/useOfferShop";

type MockState = {
  shop?: { groups: OfferShopGroup[] } | null;
  selections?: OfferSelection[];
  activeId?: string;
  groupHave?: (group: OfferShopGroup) => number;
  [key: string]: unknown;
};

/**
 * A component test's stand-in for `useOfferShop` with the derived fields the real hook gives every
 * brand (tray places, pieces counted, out-of-stock bag pieces), computed by the real shared code.
 */
export function withSharedOfferState<T extends MockState>(
  trayPlaces: typeof offerTrayPlaces,
  state: T,
) {
  const groups = state.shop?.groups ?? [];
  const selections = state.selections ?? [];
  const have =
    state.groupHave ??
    ((group: OfferShopGroup) =>
      selections
        .filter((row) => row.groupId === group.id)
        .reduce((sum, row) => sum + row.quantity, 0));
  return {
    ...state,
    required: groups.reduce(
      (sum, group) => sum + (group.requiredQuantity ?? 1),
      0,
    ),
    picked: groups.reduce(
      (sum, group) => sum + Math.min(have(group), group.requiredQuantity ?? 1),
      0,
    ),
    goneFromBag: groups.flatMap((group) =>
      (group.inBag?.lines ?? []).filter((line) => !line.inStock),
    ),
    trayPlaces: trayPlaces(groups, selections, state.activeId),
  };
}
