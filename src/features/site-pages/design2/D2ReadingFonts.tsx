import type { ReactNode } from "react";
import { pageFontStyle, pageFonts } from "@/lib/site/pageFonts";

/**
 * The wrapper of an information page (FAQ, policies, Our story, Contact): its headings and body
 * text in the fonts staff chose in the admin (Website → Page designs → Fonts), the brand's own font
 * or the reading font (design2.css, d2-fonts).
 */
export async function D2ReadingFonts({ className, children }: { className: string; children: ReactNode }) {
  return (
    <div style={pageFontStyle(await pageFonts())} className={`d2-fonts ${className}`}>
      {children}
    </div>
  );
}
