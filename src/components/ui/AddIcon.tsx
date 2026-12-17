import { LoaderCircle, Plus } from "lucide-react";

/** The "+" of a round add button; while the product is being added, a turning ring in its place. */
export function AddIcon({ busy = false }: { busy?: boolean }) {
  return busy ? (
    <LoaderCircle className="animate-spin motion-reduce:animate-busy-pulse" strokeWidth={2} aria-hidden="true" data-testid="add-busy" />
  ) : (
    <Plus strokeWidth={2} aria-hidden="true" />
  );
}
