import { html, css, nothing, type TemplateResult } from "lit";
import { customElement, state } from "lit/decorators.js";
import type { LovelaceCardEditor } from "custom-card-helpers";
import type { LibrusCardConfig, LibrusHass } from "./utils/types";
import { LibrusBaseCard } from "./utils/base-card";
import { librusTokens, librusSharedStyles } from "./utils/style-tokens";
import { t } from "./utils/localize";
import { librusCardEditor } from "./utils/card-editor";
import { isoDate, mondayOfWeek } from "./utils/calendar";
import { formatDate } from "./utils/format";
import { hasLibrusService, serviceErrorText } from "./utils/services";

/** One lesson with its topic: a row of the Lesson topics sensor's `recent`
 * attribute (integration 0.12.0+) or of the `get_lesson_topics` action
 * (0.12.59+, which adds `subject_id`). */
interface TopicRow {
  date: string;
  lesson_no: number | null;
  subject: string | null;
  subject_id?: number | string | null;
  topic: string;
  is_trip: boolean;
  absent?: boolean;
}

interface SubjectOption {
  id: string;
  name: string;
}

interface TopicsResponse {
  lessons: TopicRow[];
  subjects: { id: number | string; name: string }[];
}

/** The week a fetch was for, and what came back. */
interface Fetched {
  view: string;
  stamp: string;
  rows: TopicRow[];
  subjects: SubjectOption[];
}

const ALL = "";
/** How far back the arrows go when the school year's start isn't known. */
const MAX_WEEKS_BACK = 52;

function addDays(d: Date, days: number): Date {
  const out = new Date(d);
  out.setDate(out.getDate() + days);
  return out;
}

/** "16–20 listopada 2026" - `formatRange` where the browser has it. */
function weekLabel(from: Date, to: Date, locale: string | undefined): string {
  const options: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" };
  const format = new Intl.DateTimeFormat(locale, options) as Intl.DateTimeFormat & {
    formatRange?: (a: Date, b: Date) => string;
  };
  if (typeof format.formatRange === "function") return format.formatRange(from, to);
  return `${formatDate(from, locale, options)} – ${formatDate(to, locale, options)}`;
}

/** The value the subject list uses for a row: its id, or its name on an
 * integration that sends no id. */
function subjectKey(row: TopicRow): string {
  return String(row.subject_id ?? row.subject ?? "");
}

/**
 * "Co było na lekcji": the topics of one school week, day by day and lesson
 * by lesson; the arrows go back week by week through the school year and
 * the list narrows it to one subject. Lessons the student missed are
 * marked, so it doubles as a "what to catch up on" list. Weeks come from
 * the `get_lesson_topics` action (no Librus request); an older integration
 * only has the Lesson topics sensor's last weeks.
 */
@customElement("librus-lesson-topics-card")
export class LibrusLessonTopicsCard extends LibrusBaseCard {
  @state() private _config?: LibrusCardConfig;
  /** 0 = this week, -1 = last week... */
  @state() private _offset = 0;
  @state() private _subject = ALL;
  @state() private _fetched?: Fetched;
  @state() private _error?: string;
  private _loading = "";

  public static getConfigElement(): LovelaceCardEditor {
    return librusCardEditor();
  }

  public static getStubConfig(): LibrusCardConfig {
    return { type: "custom:librus-lesson-topics-card" };
  }

  public setConfig(config: LibrusCardConfig): void {
    this._config = config;
    this._configuredDeviceId = config.device_id;
  }

  public getCardSize(): number {
    return 6;
  }

  private _dayLabel(day: string): string {
    const hass = this.hass!;
    const today = new Date();
    const yesterday = addDays(today, -1);
    const date = new Date(`${day}T00:00:00`);
    const formatted = formatDate(date, hass.language, { weekday: "short", day: "numeric", month: "short" });
    if (day === isoDate(today)) return `${t(hass, "card.lesson_topics.today")} · ${formatted}`;
    if (day === isoDate(yesterday)) return `${t(hass, "card.lesson_topics.yesterday")} · ${formatted}`;
    return formatted;
  }

  /** Fetches one week (of one subject) through the action; the result is
   * kept for that view until a newer refresh (`stamp`) asks again. */
  private async _load(hass: LibrusHass, deviceId: string, view: string, stamp: string, start: string, end: string, subject: string): Promise<void> {
    const ticket = `${view}|${stamp}`;
    if (this._loading === ticket) return;
    this._loading = ticket;
    try {
      const result = await hass.callWS<{ response: TopicsResponse }>({
        type: "call_service",
        domain: "librus_synergia",
        service: "get_lesson_topics",
        service_data: { device_id: deviceId, start_date: start, end_date: end, ...(subject ? { subject } : {}) },
        return_response: true,
      });
      if (this._loading !== ticket) return;
      this._fetched = {
        view,
        stamp,
        rows: result.response.lessons ?? [],
        subjects: (result.response.subjects ?? []).map((s) => ({ id: String(s.id), name: s.name })),
      };
      this._error = undefined;
    } catch (err) {
      if (this._loading !== ticket) return;
      this._error = serviceErrorText(err);
      this._fetched = { view, stamp, rows: [], subjects: this._fetched?.subjects ?? [] };
    } finally {
      if (this._loading === ticket) this._loading = "";
    }
  }

  private _go(step: number): void {
    this._offset = Math.min(0, this._offset + step);
  }

  private _pick(ev: Event): void {
    this._subject = (ev.target as HTMLSelectElement).value;
  }

  protected render(): TemplateResult | typeof nothing {
    if (!this._config || !this.hass) return nothing;
    this._syncTheme();

    const resolved = this._resolveEntities();
    if ("error" in resolved) return resolved.error;
    const hass = this.hass;
    const { deviceId, map } = resolved;
    const icon = "mdi:book-open-page-variant-outline";
    const entityId = map["lesson_topics"];
    const entity = entityId ? hass.states[entityId] : undefined;
    if (!entity) {
      return this._message(icon, t(hass, "card.lesson_topics.requires"));
    }

    const monday = addDays(mondayOfWeek(new Date()), 7 * this._offset);
    const sunday = addDays(monday, 6);
    const start = isoDate(monday);
    const end = isoDate(sunday);
    // The arrows stop at the week the school year started in.
    const yearStartIso = map.school_class
      ? (hass.states[map.school_class]?.attributes.school_year_start as string | undefined)
      : undefined;
    const firstMonday = yearStartIso
      ? mondayOfWeek(new Date(`${yearStartIso.slice(0, 10)}T00:00:00`))
      : addDays(mondayOfWeek(new Date()), -7 * MAX_WEEKS_BACK);
    const canGoBack = addDays(monday, -7) >= firstMonday;

    let rows: TopicRow[] | undefined;
    let subjects: SubjectOption[];
    const recent = ((entity.attributes.recent as TopicRow[] | undefined) ?? []).filter((r) => r.date);
    if (hasLibrusService(hass, "get_lesson_topics")) {
      const view = `${deviceId}|${start}|${this._subject}`;
      const stamp = this._dataStamp();
      const fetched = this._fetched;
      if (!fetched || fetched.view !== view || fetched.stamp !== stamp) {
        void this._load(hass, deviceId, view, stamp, start, end, this._subject);
      }
      // A newer refresh of the same week shows the old rows meanwhile.
      rows = fetched && fetched.view === view ? fetched.rows : undefined;
      subjects = fetched?.subjects ?? [];
    } else {
      // An integration without the action: only the sensor's last weeks.
      rows = recent.filter(
        (r) => r.date >= start && r.date <= end && (!this._subject || subjectKey(r) === this._subject)
      );
      const names = new Map<string, string>();
      for (const r of recent) if (r.subject) names.set(subjectKey(r), r.subject);
      subjects = [...names.entries()]
        .map(([id, name]) => ({ id, name }))
        .sort((a, b) => a.name.localeCompare(b.name, hass.language));
    }

    const days = rows ? [...new Set(rows.map((r) => r.date))].sort().reverse() : [];
    const lastDay = days.length && days[0] > isoDate(addDays(monday, 4)) ? new Date(`${days[0]}T00:00:00`) : addDays(monday, 4);
    const missed = rows ? rows.filter((r) => r.absent).length : 0;
    const subtitle = rows
      ? [
          t(hass, "card.lesson_topics.lessons", { count: rows.length }),
          missed ? t(hass, "card.lesson_topics.missed_short", { count: missed }) : "",
        ]
          .filter(Boolean)
          .join(" · ")
      : t(hass, "card.lesson_topics.loading");

    return html`
      <ha-card class="static">
        <div class="header">
          <div class="icon-badge"><ha-icon icon=${icon}></ha-icon></div>
          <div class="title-block">
            <div class="title">${this._config.title ?? t(hass, "card.lesson_topics.title")}</div>
            <div class="subtitle">${subtitle}</div>
          </div>
        </div>
        <div class="week-nav">
          <button
            class="nav"
            aria-label=${t(hass, "card.lesson_topics.prev_week")}
            ?disabled=${!canGoBack}
            @click=${() => this._go(-1)}
          >
            <ha-icon icon="mdi:chevron-left"></ha-icon>
          </button>
          <div class="week">${weekLabel(monday, lastDay, hass.language)}</div>
          <button
            class="nav"
            aria-label=${t(hass, "card.lesson_topics.next_week")}
            ?disabled=${this._offset >= 0}
            @click=${() => this._go(1)}
          >
            <ha-icon icon="mdi:chevron-right"></ha-icon>
          </button>
        </div>
        ${subjects.length > 1
          ? html`<label class="picker">
              <select aria-label=${t(hass, "card.lesson_topics.subject")} .value=${this._subject} @change=${this._pick}>
                <option value=${ALL} ?selected=${this._subject === ALL}>${t(hass, "card.lesson_topics.all_subjects")}</option>
                ${subjects.map(
                  (s) => html`<option value=${s.id} ?selected=${this._subject === s.id}>${s.name}</option>`
                )}
              </select>
              <ha-icon icon="mdi:chevron-down"></ha-icon>
            </label>`
          : nothing}
        ${this._error ? html`<div class="error">${this._error}</div>` : nothing}
        ${rows && days.length === 0
          ? html`<div class="none">${t(hass, "card.lesson_topics.week_empty")}</div>`
          : nothing}
        <div class="scroll-list">
          ${days.map(
            (day) => html`
              <div class="day">${this._dayLabel(day)}</div>
              ${rows!
                .filter((r) => r.date === day)
                .sort((a, b) => (a.lesson_no ?? 99) - (b.lesson_no ?? 99))
                .map(
                  (r) => html`
                    <div class="topic-row ${r.absent ? "missed" : ""}">
                      <span class="no">${r.lesson_no ?? "·"}</span>
                      <div class="body">
                        <div class="subj">
                          ${r.subject ?? t(hass, "card.lesson_topics.lesson")}${r.is_trip
                            ? html`<span class="lesson-tag substitution">${t(hass, "card.lesson_topics.trip")}</span>`
                            : nothing}${r.absent
                            ? html`<span class="lesson-tag cancelled">${t(hass, "card.lesson_topics.absent")}</span>`
                            : nothing}
                        </div>
                        <div class="topic">${r.topic}</div>
                      </div>
                    </div>
                  `
                )}
            `
          )}
        </div>
      </ha-card>
    `;
  }

  static styles = [
    librusTokens,
    librusSharedStyles,
    css`
      .week-nav {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 8px;
      }
      .week {
        flex: 1;
        text-align: center;
        font-size: 0.86rem;
        font-weight: 600;
      }
      .nav {
        width: 34px;
        height: 34px;
        flex: none;
        border: none;
        border-radius: 10px;
        background: var(--lc-chip-bg);
        color: var(--primary-text-color);
        display: grid;
        place-items: center;
        cursor: pointer;
        padding: 0;
        --mdc-icon-size: 20px;
      }
      .nav:disabled {
        opacity: 0.35;
        cursor: default;
      }
      .nav:focus-visible {
        outline: 2px solid var(--lc-brand);
      }
      /* A native select, like the Grade weight card's: on a phone it opens
         the system picker. */
      .picker {
        position: relative;
        display: block;
        margin-bottom: 10px;
      }
      .picker select {
        width: 100%;
        appearance: none;
        -webkit-appearance: none;
        font: inherit;
        font-size: 0.8rem;
        font-weight: 600;
        color: var(--primary-text-color);
        background: var(--lc-chip-bg);
        border: 1px solid var(--divider-color);
        border-radius: 10px;
        padding: 8px 34px 8px 12px;
        cursor: pointer;
        outline: none;
      }
      .picker select:focus-visible {
        border-color: var(--lc-brand);
      }
      .picker option {
        background: var(--card-background-color, var(--ha-card-background, #fff));
        color: var(--primary-text-color);
      }
      .picker ha-icon {
        position: absolute;
        right: 10px;
        top: 50%;
        transform: translateY(-50%);
        --mdc-icon-size: 18px;
        color: var(--secondary-text-color);
        pointer-events: none;
      }
      .none {
        font-size: 0.8rem;
        color: var(--secondary-text-color);
        padding: 8px 0;
      }
      .error {
        font-size: 0.78rem;
        color: var(--lc-bad);
        margin-bottom: 6px;
      }
      .day {
        font-size: 0.68rem;
        font-weight: 700;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        color: var(--secondary-text-color);
        margin: 6px 0 2px;
      }
      .day:first-child {
        margin-top: 0;
      }
      .topic-row {
        display: grid;
        grid-template-columns: 26px 1fr;
        gap: 10px;
        padding: 5px 0;
      }
      .topic-row.missed {
        border-left: 3px solid var(--lc-warn);
        padding-left: 8px;
      }
      .no {
        width: 26px;
        height: 26px;
        border-radius: 8px;
        background: var(--lc-brand-bg);
        color: var(--lc-brand-strong);
        display: grid;
        place-items: center;
        font-weight: 800;
        font-size: 0.78rem;
      }
      .body {
        min-width: 0;
      }
      .subj {
        font-weight: 600;
        font-size: 0.84rem;
      }
      .topic {
        font-size: 0.8rem;
        color: var(--primary-text-color);
        opacity: 0.85;
        overflow-wrap: anywhere;
      }
    `,
  ];
}

declare global {
  interface HTMLElementTagNameMap {
    "librus-lesson-topics-card": LibrusLessonTopicsCard;
  }
}
