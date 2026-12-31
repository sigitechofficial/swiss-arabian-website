import { createContext, useContext } from "react";

/** Which form of the page a field belongs to: a page may hold more than one, with the same questions. */
export const FormScope = createContext("");

export const fieldId = (scope: string, key: string) => `form-${scope}${key}`;

export function useFieldId(key: string): string {
  return fieldId(useContext(FormScope), key);
}
