/**
 * The brand's accent as a Tailwind background class (e.g. `bg-brand-accent`),
 * passed from the widget to its cards. It is a class name, never a colour:
 * use it in `className`; putting it in an inline `style` makes the element
 * transparent (UAE-G358). Text in the accent colour: `text-brand-accent`.
 */
export type AccentClass = `bg-${string}`;
