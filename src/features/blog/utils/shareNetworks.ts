/**
 * Share targets for an article (each takes the page address and its title). A plain module, not
 * the client component's: values exported from a "use client" file reach server components only
 * as references, never as data.
 */
export const SHARE_NETWORKS = [
  { label: "Facebook", href: (url: string) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}` },
  { label: "X", href: (url: string, title: string) => `https://x.com/intent/post?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}` },
  {
    label: "Pinterest",
    href: (url: string, title: string) =>
      `https://www.pinterest.com/pin/create/button/?url=${encodeURIComponent(url)}&description=${encodeURIComponent(title)}`,
  },
  { label: "WhatsApp", href: (url: string, title: string) => `https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}` },
] as const;

/** The networks' names (the page names each link "Share on {network}" in its language). */
export const SHARE_NETWORK_NAMES: readonly string[] = SHARE_NETWORKS.map((n) => n.label);
