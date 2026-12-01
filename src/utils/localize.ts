import { de } from "../translations/de";
import { en } from "../translations/en";
import { fr } from "../translations/fr";
import { pl } from "../translations/pl";
import { pt } from "../translations/pt";
import { ru } from "../translations/ru";
import { uk } from "../translations/uk";
import type { LibrusHass } from "./types";

export type TranslationKey = keyof typeof en;

const LANGUAGES: Record<string, Record<TranslationKey, string>> = {
  en,
  pl,
  uk,
  pt,
  ru,
  de,
  fr,
};

function dictFor(hass: LibrusHass | undefined): Record<TranslationKey, string> {
  const raw = hass?.language ?? "en";
  const base = raw.split("-")[0]?.toLowerCase();
  return LANGUAGES[base] ?? en;
}

/** Plain `{name}` substitution - no ICU plural rules, matches this card family's scope.
 * One exception: Polish "{x} dni" with x = 1 reads "1 dzień" ("w ciągu 1 dnia",
 * "w najbliższym 1 dniu"),
 * every other count keeps "dni". */
export function t(
  hass: LibrusHass | undefined,
  key: TranslationKey,
  vars?: Record<string, string | number>
): string {
  const dict = dictFor(hass);
  let str = dict[key] ?? en[key];
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      if (dict === pl && Number(v) === 1) {
        str = str
          .replace(`w ciągu {${k}} dni`, "w ciągu 1 dnia")
          .replace(`najbliższych {${k}} dniach`, "najbliższym 1 dniu")
          .replace(new RegExp(`\\{${k}\\} dni\\b`), "1 dzień");
      }
      str = str.replace(`{${k}}`, String(v));
    }
  }
  return str;
}

/**
 * Locale-aware "in X" countdown, picking minutes/hours(+minutes)/days(+hours)
 * granularity by magnitude - "in 612 min" for a lesson ~10h away is much
 * harder to read at a glance than "in 10h 12m".
 */
export function formatCountdown(hass: LibrusHass | undefined, totalMinutes: number): string {
  const minutes = Math.max(0, Math.round(totalMinutes));
  if (minutes < 60) {
    return t(hass, "label.in_minutes", { minutes });
  }
  if (minutes < 60 * 24) {
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return rest === 0
      ? t(hass, "label.in_hours", { hours })
      : t(hass, "label.in_hours_minutes", { hours, minutes: rest });
  }
  const days = Math.floor(minutes / (60 * 24));
  const hours = Math.floor((minutes % (60 * 24)) / 60);
  return hours === 0
    ? t(hass, "label.in_days", { days })
    : t(hass, "label.in_days_hours", { days, hours });
}

/**
 * "4 min temu" / "4 min ago" - the past-time counterpart to
 * `formatCountdown` above, same minutes/hours/days granularity switch by
 * magnitude. Falls back to an empty string for a missing/unparseable
 * timestamp rather than throwing - callers render this straight into a
 * tile, where a blank is far less confusing than "NaN min ago".
 */
export function formatTimeAgo(hass: LibrusHass | undefined, iso: string | undefined): string {
  if (!iso) return "";
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const minutes = Math.max(0, Math.floor((Date.now() - then) / 60_000));
  if (minutes < 1) return t(hass, "label.just_now");
  if (minutes < 60) return t(hass, "label.minutes_ago", { minutes });
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return t(hass, "label.hours_ago", { hours });
  const days = Math.floor(hours / 24);
  return t(hass, "label.days_ago", { days });
}

/** Text bases with `_one` / `_few` / `_many` / `_other` keys in every language. */
export type CountedText =
  | "label.lessons_before"
  | "label.lessons_before_short"
  | "card.exam_prep.lessons"
  | "card.achievements.u_grades"
  | "card.achievements.u_days"
  | "card.achievements.u_notes"
  | "card.achievements.u_tasks"
  | "card.achievements.u_lessons"
  | "card.grades_by_subject.subjects"
  | "card.grades_by_subject.grades"
  | "card.grades_by_subject.sixes"
  | "card.grades_by_subject.ones";

/**
 * "{count}" text in the right plural form for the card's language - Polish,
 * Ukrainian and Russian need three ("1 lekcja", "2 lekcje", "5 lekcji"), so
 * the form comes from Intl.PluralRules. A language the browser doesn't know
 * falls back to `_other`.
 */
export function tCount(hass: LibrusHass | undefined, count: number, base: CountedText): string {
  return t(hass, `${base}_${pluralForm(hass, count)}` as TranslationKey, { count });
}

const pluralRules = new Map<string, Intl.PluralRules | null>();

/** The plural category of `count` in the user's language - "one", "few",
 * "many" or "other" (zero/two fold into "other"). The rules object is built
 * once per language; a language the browser doesn't know gives "other". */
export function pluralForm(hass: LibrusHass | undefined, count: number): "one" | "few" | "many" | "other" {
  const language = (hass?.language ?? "en").split("-")[0]?.toLowerCase() || "en";
  let rules = pluralRules.get(language);
  if (rules === undefined) {
    try {
      rules = new Intl.PluralRules(language);
    } catch {
      rules = null;
    }
    pluralRules.set(language, rules);
  }
  const form = rules?.select(count) ?? "other";
  return form === "one" || form === "few" || form === "many" ? form : "other";
}

/** Picks a `*_one` / `*_other` key pair by count - a two-way plural split. */
export function tPlural(
  hass: LibrusHass | undefined,
  count: number,
  oneKey: TranslationKey,
  otherKey: TranslationKey,
  vars?: Record<string, string | number>
): string {
  return t(hass, count === 1 ? oneKey : otherKey, { count, ...vars });
}
