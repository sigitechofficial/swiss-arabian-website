"use client";

import { useMutation } from "@tanstack/react-query";
import {
  addCartItem,
  clearCartItems,
  removeCartItem,
  updateCartItem,
  validateCart,
} from "../api/cart.service";
import { applyServerCart } from "../api/applyServerCart";
import { toastApiError } from "@/lib/api/toastApiError";

export function useCartMutations() {
  const sync = (cart: Awaited<ReturnType<typeof addCartItem>>) => {
    applyServerCart(cart);
  };

  const add = useMutation({
    mutationFn: addCartItem,
    onSuccess: sync,
    onError: toastApiError,
  });

  const update = useMutation({
    mutationFn: updateCartItem,
    onSuccess: sync,
    onError: toastApiError,
  });

  const remove = useMutation({
    mutationFn: removeCartItem,
    onSuccess: sync,
    onError: toastApiError,
  });

  const clear = useMutation({
    mutationFn: clearCartItems,
    onSuccess: sync,
    onError: toastApiError,
  });

  /**
   * Re-checks every line against live pricing and stock. The guide requires
   * this before checkout; `sync` also writes the returned `validation` block
   * into the store so the bag can render per-item errors.
   */
  const validate = useMutation({
    mutationFn: validateCart,
    onSuccess: sync,
    onError: toastApiError,
  });

  return { add, update, remove, clear, validate };
}
