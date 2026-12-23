/**
 * next/font/local runs only in the Next compiler. In tests a font is a plain object with empty class
 * names, so components that use one render as they do in the app (with the fallback font).
 */
type FontStub = { className: string; variable: string; style: { fontFamily: string } };

export default function localFont(): FontStub {
  return { className: "", variable: "", style: { fontFamily: "" } };
}
