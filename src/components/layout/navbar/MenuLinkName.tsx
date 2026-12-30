import type { ReactNode } from "react";
import { SizedImage } from "@/components/ui/SizedImage";
import type { NavMenuPicture } from "@/features/navigation/types/navigation";
import {
  mobileNavNamed,
  mobileNavPicture,
  mobileNavPicturePercent,
  mobileNavPictureSpace,
} from "@/styles/siteChrome";

/** The tile's CSS size (`mobileNavPicture`: size-11). */
const PICTURE_SIZE = 44;

/**
 * A link's name in the phone menu with its small picture before it (owner, 2026-12-29). `withPictures`: its list
 * shows pictures; a link without one then keeps the space, so the names stay in one line. A list without any
 * picture (an older backend, a market without photos) stays plain text. The picture only decorates the name.
 */
export function MenuLinkName({
  picture,
  withPictures,
  children,
}: {
  picture?: NavMenuPicture;
  withPictures: boolean;
  children: ReactNode;
}) {
  if (!withPictures) return <span>{children}</span>;
  return (
    <span className={mobileNavNamed}>
      {picture ? (
        <span className={mobileNavPicture} aria-hidden="true">
          {picture.kind === "PERCENT" ? (
            <span className={mobileNavPicturePercent}>%</span>
          ) : (
            <SizedImage src={picture.url} alt="" width={PICTURE_SIZE} height={PICTURE_SIZE} />
          )}
        </span>
      ) : (
        <span className={mobileNavPictureSpace} aria-hidden="true" />
      )}
      <span className="min-w-0">{children}</span>
    </span>
  );
}
