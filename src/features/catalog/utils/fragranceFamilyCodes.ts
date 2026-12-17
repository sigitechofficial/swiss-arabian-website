/** The backend's family codes as they are (never rebuilt here from the family text). */
export function readFragranceFamilyCodes(raw: unknown): string[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  return raw.map((code) => String(code).trim().toLowerCase()).filter(Boolean);
}
