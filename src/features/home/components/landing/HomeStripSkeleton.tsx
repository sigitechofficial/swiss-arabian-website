import { stripCard, photoCorner } from "@/styles/productCard";

export function HomeStripSkeleton({ count = 5 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, index) => (
        <li
          key={index}
          className={stripCard}
          aria-hidden="true"
        >
          <div className={`mb-4 aspect-[4/5] max-[767px]:aspect-[5/7] loading-shape ${photoCorner}`} />
          <div className="mb-2 h-4 w-3/5 loading-shape rounded-sm" />
          <div className="h-3 w-2/5 loading-shape rounded-sm" />
        </li>
      ))}
    </>
  );
}
