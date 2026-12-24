import { createElement } from "react";
import { Apple, Bean, Candy, Cherry, Citrus, Coffee, Droplets, Flame, Flower2, Gem, Grape, Leaf, type LucideIcon, Sprout, TreePine, Waves } from "lucide-react";

/** A drawing for each kind of note. The first match wins; a note without one gets a drop. */
const KINDS: ReadonlyArray<[RegExp, LucideIcon]> = [
  [/bergamot|lemon|orange|citrus|mandarin|grapefruit|lime|tangerine|neroli/i, Citrus],
  [/coffee|cocoa|chocolate/i, Coffee],
  [/vanilla|tonka|almond|cumin|cardamom|clove/i, Bean],
  [/toffee|caramel|honey|sugar|praline|date/i, Candy],
  [/pepper|cinnamon|saffron|spic|ginger|incense|smoke|tobacco/i, Flame],
  [/oud|agarwood|cedar|sandal|wood|vetiver|birch|pine/i, TreePine],
  [/cherry|berry|plum|currant/i, Cherry],
  [/grape/i, Grape],
  [/apple|peach|pear|apricot|fig|pineapple|mango|melon|fruit/i, Apple],
  [/rose|jasmine|iris|flower|floral|ylang|violet|lavender|lily|geranium|magnolia|orchid|peony|heliotrope|carnation|osmanthus/i, Flower2],
  [/amber|resin|benzoin|balsam|labdanum|myrrh/i, Gem],
  [/patchouli|mint|leaf|tea|sage|basil|green|leather/i, Leaf],
  [/moss|orris|root|grass/i, Sprout],
  [/aquatic|marine|sea|ocean|water/i, Waves],
];

const iconOf = (note: string) => KINDS.find(([words]) => words.test(note))?.[1] ?? Droplets;

export function NoteIcon({ note }: { note: string }) {
  return createElement(iconOf(note), { size: 18, strokeWidth: 1.5, "aria-hidden": true });
}
