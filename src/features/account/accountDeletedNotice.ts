import { create } from "zustand";

/**
 * "Your account has been deleted", from the moment it is until the shopper closes it (624). Kept in
 * memory only: nothing about a deleted account stays on the device, and a reload has said it once.
 */
export const useAccountDeletedNotice = create<{ shown: boolean; show: () => void; close: () => void }>((set) => ({
  shown: false,
  show: () => set({ shown: true }),
  close: () => set({ shown: false }),
}));
