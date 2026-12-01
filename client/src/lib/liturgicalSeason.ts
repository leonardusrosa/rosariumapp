export type LiturgicalSeason = "ordinary" | "advent" | "septuagesima" | "lent" | "passion" | "easter";

const DAY = 86_400_000;

// Gregorian computus (Meeus/Jones/Butcher). UTC is used only for civil-date arithmetic.
function easterSunday(year: number): number {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return Date.UTC(year, Math.floor(n / 31) - 1, n % 31 + 1);
}

// Traditional Roman calendar, mapped to the six prayer variants in Dom Beda's UI.
// Civil dates, not First Vespers or the hour of the Easter Vigil; Christmas and
// Epiphany use the existing throughout-the-year variant.
export function getLiturgicalSeason(date = new Date()): LiturgicalSeason {
  const year = date.getFullYear();
  const today = Date.UTC(year, date.getMonth(), date.getDate());
  const easter = easterSunday(year);
  const nov27 = Date.UTC(year, 10, 27);
  const advent = nov27 + ((7 - new Date(nov27).getUTCDay()) % 7) * DAY;

  if (today >= advent && today < Date.UTC(year, 11, 25)) return "advent";
  if (today >= easter - 63 * DAY && today < easter - 46 * DAY) return "septuagesima";
  if (today >= easter - 46 * DAY && today < easter - 14 * DAY) return "lent";
  if (today >= easter - 14 * DAY && today < easter) return "passion";
  if (today >= easter && today < easter + 56 * DAY) return "easter";
  return "ordinary";
}
