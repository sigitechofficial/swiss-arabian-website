import { titleWords } from "@/lib/i18n/wordCase";
import { contactBlockIcon } from "./contactBlockIcon";
import { contactBlocks, linkContactDetails } from "./contactBlocks";

/**
 * A market's contact text (Pages & policies) as cards on Swiss Arabian's contact pages: one white card a
 * part ("Get in touch", "Head office", "Customer care"…), each with a line icon in a soft copper circle,
 * its heading as written but never in capitals (owner 2027-01-01: "what are these icons"), and emails
 * and phone numbers as links. The imported pages' pictures are not shown.
 */
export function ContactTextCards({ html, className = "", stacked = false }: { html: string; className?: string; /** One under another (beside the contact form). */ stacked?: boolean }) {
  const { intro, blocks } = contactBlocks(linkContactDetails(html));
  if (!blocks.length && !intro.trim()) return null;
  const odd = !stacked && blocks.length % 2 === 1;
  return (
    <div className={`grid gap-4 ${className}`}>
      {intro.trim() ? (
        <div
          className="text-caption leading-5 text-[var(--ink-2)] [overflow-wrap:anywhere] [&_a]:text-copper [&_a]:underline [&_a]:underline-offset-2"
          dangerouslySetInnerHTML={{ __html: intro }}
        />
      ) : null}
      {blocks.length ? (
        <div className={`grid grid-cols-1 gap-4 ${stacked ? "" : "sm:grid-cols-2"}`}>
          {blocks.map((block, i) => {
            const Icon = contactBlockIcon(block.html);
            return (
              <section
                key={`${i}-${block.title}`}
                className={`flex items-start gap-4 rounded-2xl bg-white p-5 ${odd && i === 0 ? "sm:col-span-2" : ""}`}
              >
                <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-copper/8 text-copper">
                  <Icon size={18} strokeWidth={1.6} />
                </span>
                <div className="min-w-0 flex-1">
                  {block.title ? (
                    <h3 className="m-0 text-label leading-5 font-medium text-[var(--ink,#241f1b)]">{titleWords(block.title)}</h3>
                  ) : null}
                  <div
                    className="mt-1 text-caption leading-5 text-[var(--ink-2)] [overflow-wrap:anywhere] [&_p]:m-0 [&_p+p]:mt-1 [&_a]:text-copper [&_a]:underline [&_a]:underline-offset-2 [&_img]:hidden"
                    dangerouslySetInnerHTML={{ __html: block.html }}
                  />
                </div>
              </section>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
