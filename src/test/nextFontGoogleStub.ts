/**
 * next/font/google runs only in the Next compiler. In tests a font is a plain object with empty class
 * names, so components that use one render as they do in the app (with the fallback font).
 */
type FontStub = { className: string; variable: string; style: { fontFamily: string } };

const font = (): FontStub => ({ className: "", variable: "", style: { fontFamily: "" } });

export const Outfit = font;
export const Cormorant_Garamond = font;
export const Fraunces = font;
export const Gloock = font;
export const Poppins = font;
export const IBM_Plex_Sans_Arabic = font;
