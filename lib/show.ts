const show = (options: Intl.DateTimeFormatOptions) => (at: Date, timeZone: string) =>
  at.toLocaleString("en-US", { ...options, timeZone });

export const showTime = show({ hour: "numeric", minute: "2-digit" });
export const showDate = show({ weekday: "short", month: "short", day: "numeric" });

/** A day such as 2026-12-28, without a time or a time zone. */
export const dayToDate = (day: string) => new Date(`${day}T00:00:00Z`);

/** "today", "tomorrow" or "Wed, Dec 30". */
export function showDay(at: Date, tz: string, today: string): string {
  const day = at.toLocaleDateString("en-CA", { timeZone: tz });
  const days = (dayToDate(day).getTime() - dayToDate(today).getTime()) / 86_400_000;
  return days === 0 ? "today" : days === 1 ? "tomorrow" : showDate(at, tz);
}
