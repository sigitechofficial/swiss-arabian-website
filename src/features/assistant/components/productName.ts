/**
 * A product name typed in capitals in the catalogue ("SHAGHAF OUD AHMAR") shown in title case
 * ("Shaghaf Oud Ahmar"), as the shop's own pages show it. Mixed-case names, short codes such as "(M)",
 * "EDP" or "ML", and scripts without capitals (Arabic) are left exactly as they are.
 */
export function displayProductName(name: string): string {
  const letters = name.replace(/[^\p{L}]/gu, "");
  if (!letters || letters !== letters.toUpperCase() || !/[A-Z]/.test(letters)) return name;
  return name
    .toLowerCase()
    .replace(/(^|[\s(\-+&/])(\p{L})(\p{L}*)/gu, (_match, before: string, first: string, rest: string) =>
      rest.length === 0 || /^(edp|edt|ml)$/.test(first + rest)
        ? `${before}${(first + rest).toUpperCase()}`
        : `${before}${first.toUpperCase()}${rest}`,
    );
}
