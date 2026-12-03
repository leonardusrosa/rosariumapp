export type PrayerLanguage = "latin" | "portuguese";

const prefix = "rosarium:prayer-language:v1:";

// Each prayer has its own storage entry so changing one never resets another.
export function readPrayerLanguage(prayerId: string): PrayerLanguage {
  try {
    return localStorage.getItem(prefix + prayerId) === "portuguese" ? "portuguese" : "latin";
  } catch {
    return "latin";
  }
}

export function writePrayerLanguage(prayerId: string, language: PrayerLanguage): void {
  try {
    localStorage.setItem(prefix + prayerId, language);
  } catch {
    // Storage may be unavailable; the current React selection still works.
  }
}
