/** "15:00" (a stored 24-hour time) in the page's language and clock style: "3:00 PM", "١٥:٠٠". */
export function clockTime(time: string, locale: string): string {
  const [hours, minutes] = time.split(":").map(Number);
  try {
    return new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit", timeZone: "UTC" }).format(
      new Date(Date.UTC(2000, 0, 1, hours, minutes)),
    );
  } catch {
    return time;
  }
}
