import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

// O3: the route the app is on. Each test moves it as a link or router.push would.
const route = vi.hoisted(() => ({ path: "/~URD1/products/oud" }));
vi.mock("next/navigation", () => ({ usePathname: () => route.path }));
function go(path: string) {
  route.path = path;
  window.history.pushState({}, "", path);
}

import { Toaster, toast, toastFailure, toastSuccess, useFailureToast, useToastFeed } from "./Toaster";

describe("toast hosts", () => {
  it("the default Toaster shows toasts when no brand host is mounted", () => {
    render(<Toaster />);
    act(() => toast("Saved to wishlist", "success"));
    expect(screen.getByText("Saved to wishlist")).toBeInTheDocument();
  });

  it("a brand host receives toasts and hides the default Toaster", () => {
    render(<Toaster />);
    const { result, unmount } = renderHook(() => useToastFeed());
    act(() => toast("Added to your bag"));
    expect(result.current).toMatchObject({ open: true, message: "Added to your bag", tone: "info" });
    expect(screen.queryByText("Added to your bag")).toBeNull();
    act(() => result.current.dismiss());
    expect(result.current.open).toBe(false);
    unmount();
    act(() => toast("Back to default"));
    expect(screen.getByText("Back to default")).toBeInTheDocument();
  });

  it("shows a toast's button and closes the toast before running it", () => {
    render(<Toaster />);
    const onClick = vi.fn();
    act(() => toast("Added to your bag", "success", { label: "View bag", onClick }));
    fireEvent.click(screen.getByRole("button", { name: "View bag" }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("Added to your bag")).toBeNull();
  });

  it("passes the button to a brand host", () => {
    const { result, unmount } = renderHook(() => useToastFeed());
    const onClick = vi.fn();
    act(() => toast("Added to your bag", "success", { label: "View bag", onClick }));
    expect(result.current.action?.label).toBe("View bag");
    unmount();
  });
});

describe("U115: the toast rule for what a shopper just did", () => {
  it("a failure with a line on the page shows but doesn't announce twice; alone it is an alert", () => {
    render(<Toaster />);
    act(() => toastFailure("Your card was declined.", { inline: true }));
    const quiet = screen.getByText("Your card was declined.").parentElement!;
    expect(quiet).not.toHaveAttribute("role");
    act(() => toastFailure("We couldn't save it.", { inline: false }));
    expect(screen.getByText("We couldn't save it.").parentElement).toHaveAttribute("role", "alert");
    act(() => toastSuccess("Saved."));
    expect(screen.getByText("Saved.").parentElement).toHaveAttribute("role", "status");
  });

  it("error toasts stay 6 seconds, others 4", () => {
    vi.useFakeTimers();
    try {
      render(<Toaster />);
      act(() => toastFailure("Declined.", { inline: false }));
      act(() => vi.advanceTimersByTime(4500));
      expect(screen.getByText("Declined.")).toBeInTheDocument();
      act(() => vi.advanceTimersByTime(2000));
      expect(screen.queryByText("Declined.")).toBeNull();
      act(() => toastSuccess("Saved."));
      act(() => vi.advanceTimersByTime(4100));
      expect(screen.queryByText("Saved.")).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("one with a button leaves by itself too, after 6 seconds (owner 2026-12-17: it stayed for good)", () => {
    vi.useFakeTimers();
    try {
      render(<Toaster />);
      act(() => toastSuccess("Added to your bag", { label: "View bag", onClick: vi.fn() }));
      act(() => vi.advanceTimersByTime(5500));
      expect(screen.getByText("Added to your bag")).toBeInTheDocument();
      act(() => vi.advanceTimersByTime(1000));
      expect(screen.queryByText("Added to your bag")).toBeNull();
      // Held while the shopper points at it.
      act(() => toastSuccess("Added to your bag", { label: "View bag", onClick: vi.fn() }));
      fireEvent.mouseEnter(screen.getByText("Added to your bag").parentElement!);
      act(() => vi.advanceTimersByTime(20000));
      expect(screen.getByText("Added to your bag")).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("useFailureToast toasts each new failure once, and again after the form clears it", () => {
    const { result, unmount } = renderHook(() => useToastFeed());
    const { rerender } = renderHook(({ message }: { message: string | null }) => useFailureToast(message, { inline: true }), {
      initialProps: { message: null as string | null },
    });
    rerender({ message: "Declined." });
    expect(result.current).toMatchObject({ open: true, message: "Declined.", tone: "error", announce: false });
    act(() => result.current.dismiss());
    rerender({ message: "Declined." });
    expect(result.current.open).toBe(false);
    rerender({ message: null });
    rerender({ message: "Declined." });
    expect(result.current.open).toBe(true);
    unmount();
  });
});

describe("O3: a toast belongs to the page that raised it", () => {
  it("'Added to bag' with 'View bag' closes when the shopper goes to the offer page", () => {
    go("/~URD1/products/oud");
    const { rerender } = render(<Toaster />);
    act(() => toast("Added to your bag", "success", { label: "View bag", onClick: vi.fn() }));
    expect(screen.getByText("Added to your bag")).toBeInTheDocument();
    go("/~URD1/offers/MINIS");
    rerender(<Toaster />);
    expect(screen.queryByText("Added to your bag")).toBeNull();
  });

  it("a toast raised on the new page stays there", () => {
    go("/~URD1/products/oud");
    const { rerender } = render(<Toaster />);
    go("/~URD1/offers/MINIS");
    rerender(<Toaster />);
    act(() => toast("Added to your bag", "success", { label: "View bag", onClick: vi.fn() }));
    rerender(<Toaster />);
    expect(screen.getByText("Added to your bag")).toBeInTheDocument();
  });

  it("opening the bag drawer or changing a filter (no new page) keeps it", () => {
    go("/~URD1/collections/oud");
    const { rerender } = render(<Toaster />);
    act(() => toast("Added to your bag", "success", { label: "View bag", onClick: vi.fn() }));
    window.history.pushState({}, "", "/~URD1/collections/oud?sort=price");
    rerender(<Toaster />);
    expect(screen.getByText("Added to your bag")).toBeInTheDocument();
  });

  it("a toast meant for the next page is read there, then belongs to it", () => {
    go("/~URD1/account/security");
    const { rerender } = render(<Toaster />);
    act(() => toast("Password updated", "success", undefined, { nextPage: true }));
    go("/~URD1/login");
    rerender(<Toaster />);
    expect(screen.getByText("Password updated")).toBeInTheDocument();
    go("/~URD1/");
    rerender(<Toaster />);
    expect(screen.queryByText("Password updated")).toBeNull();
  });

  it("a brand host (Sapil) follows the same rule", () => {
    go("/~UAE/products/oud");
    const { result, rerender, unmount } = renderHook(() => useToastFeed());
    act(() => toast("Added to your bag", "success", { label: "View bag", onClick: vi.fn() }));
    expect(result.current.open).toBe(true);
    go("/~UAE/offers/MINIS");
    rerender();
    expect(result.current.open).toBe(false);
    unmount();
  });
});
