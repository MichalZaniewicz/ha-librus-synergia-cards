import { LitElement, css, html, nothing, type CSSResultGroup, type PropertyValues, type TemplateResult } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import type { LibrusHass } from "./utils/types";
import { LIBRUS_PLATFORM, UNAVAILABLE, mapAllByTranslationKey, mapByTranslationKey } from "./utils/entities";
import { t, tCount } from "./utils/localize";
import { fetchCalendarEvents, isoDate, lessonInfo, wallTime, type LibrusCalendarEvent } from "./utils/calendar";
import { abbreviate } from "./utils/subjects";
import { gradeNumber } from "./utils/grade-math";
import type { GradeLogEntry } from "./utils/grade-filters";

/**
 * Features for Home Assistant's own Tile card ("Add feature" under a tile):
 * a small strip under a Librus entity - the lesson's progress, today's
 * plan, the latest grades, the reasons behind the child status, the
 * attendance bar, the countdown to the next test. Each one is offered only
 * for the Librus entities it fits.
 */

interface FeatureConfig {
  type: string;
}

interface FeatureContext {
  entity_id?: string;
}

const COLOR = {
  good: "var(--success-color, #43a047)",
  warn: "var(--warning-color, #ffa600)",
  bad: "var(--error-color, #db4437)",
  brand: "var(--primary-color, #03a9f4)",
};

function registryEntry(hass: LibrusHass | undefined, entityId: string | undefined) {
  return entityId ? hass?.entities?.[entityId] : undefined;
}

/** True if the tile's entity is a Librus entity with one of `keys`. */
function fits(hass: LibrusHass, context: FeatureContext, keys: readonly string[]): boolean {
  const entry = registryEntry(hass, context.entity_id);
  return !!entry && entry.platform === LIBRUS_PLATFORM && keys.includes(entry.translation_key ?? "");
}

function minutesUntil(iso: string | undefined, now: Date): number | undefined {
  if (!iso) return undefined;
  const at = new Date(iso).getTime();
  return Number.isNaN(at) ? undefined : Math.max(0, Math.ceil((at - now.getTime()) / 60_000));
}

function gradeColor(value: string): string {
  const n = gradeNumber(value);
  if (n === undefined) return "var(--secondary-text-color)";
  if (n < 3) return COLOR.bad;
  if (n < 4) return COLOR.warn;
  if (n < 5) return COLOR.brand;
  return COLOR.good;
}

abstract class LibrusFeatureBase extends LitElement {
  @property({ attribute: false }) public hass?: LibrusHass;
  @property({ attribute: false }) public context?: FeatureContext;
  @state() protected _config?: FeatureConfig;

  protected readonly clock: boolean = false;
  private _timer?: number;

  public setConfig(config: FeatureConfig): void {
    if (!config) throw new Error("Invalid configuration");
    this._config = config;
  }

  connectedCallback(): void {
    super.connectedCallback();
    if (this.clock) this._startClock();
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    window.clearTimeout(this._timer);
    this._timer = undefined;
  }

  private _startClock(): void {
    window.clearTimeout(this._timer);
    this._timer = window.setTimeout(() => {
      this.requestUpdate();
      this._startClock();
    }, 60_000 - (Date.now() % 60_000) + 50);
  }

  /** The tile entity's student: translation_key -> entity_id. */
  protected map(): Record<string, string> {
    const deviceId = registryEntry(this.hass, this.context?.entity_id)?.device_id;
    return this.hass && deviceId ? mapByTranslationKey(this.hass, deviceId) : {};
  }

  protected state(entityId: string | undefined) {
    return entityId ? this.hass?.states[entityId] : undefined;
  }

  static styles: CSSResultGroup = css`
    :host {
      display: block;
      width: 100%;
      min-height: var(--feature-height, 42px);
      box-sizing: border-box;
      font-family: var(--ha-font-family-body, inherit);
      color: var(--primary-text-color);
    }
    .wrap {
      min-height: var(--feature-height, 42px);
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 6px;
    }
    .track {
      height: 8px;
      border-radius: 4px;
      background: color-mix(in srgb, var(--feature-color, var(--primary-color, #03a9f4)) 20%, transparent);
      overflow: hidden;
      display: flex;
    }
    .fill {
      height: 100%;
      background: var(--feature-color, var(--primary-color, #03a9f4));
      border-radius: 4px;
    }
    .row {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 8px;
      font-size: 12px;
      color: var(--secondary-text-color);
    }
    .row strong {
      color: var(--primary-text-color);
      font-weight: 500;
    }
    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      align-items: center;
    }
    .chip {
      font-size: 12px;
      line-height: 1.2;
      padding: 5px 10px;
      border-radius: 14px;
      color: var(--chip-color);
      background: color-mix(in srgb, var(--chip-color) 16%, transparent);
    }
    .muted {
      font-size: 12px;
      color: var(--secondary-text-color);
    }
  `;
}

const LESSON_KEYS = ["current_lesson", "next_lesson", "in_school"] as const;

@customElement("librus-lesson-progress-feature")
export class LibrusLessonProgressFeature extends LibrusFeatureBase {
  protected readonly clock = true;

  static getStubConfig(): FeatureConfig {
    return { type: "custom:librus-lesson-progress-feature" };
  }

  protected render(): TemplateResult | typeof nothing {
    const hass = this.hass;
    if (!hass || !this._config) return nothing;
    const map = this.map();
    const now = new Date();
    const current = this.state(map.current_lesson);
    if (current && !UNAVAILABLE.has(current.state)) {
      const start = new Date(current.attributes.start as string).getTime();
      const end = new Date(current.attributes.end as string).getTime();
      if (end > start) {
        const share = Math.min(100, Math.max(0, ((now.getTime() - start) / (end - start)) * 100));
        const room = current.attributes.classroom as string | undefined;
        const minutes = minutesUntil(current.attributes.end as string, now) ?? 0;
        return html`
          <div class="wrap">
            <div class="track"><div class="fill" style="width: ${share}%"></div></div>
            <div class="row">
              <span>${wallTime(current.attributes.start as string)}${room ? ` · ${room}` : ""}</span>
              <strong>${t(hass, "feature.progress.left", { minutes })}</strong>
            </div>
          </div>
        `;
      }
    }
    const next = this.state(map.next_lesson);
    const nextStart = next?.attributes.start as string | undefined;
    if (!next || UNAVAILABLE.has(next.state) || !nextStart || nextStart.slice(0, 10) !== isoDate(now)) {
      return nothing;
    }
    return html`
      <div class="wrap">
        <div class="row">
          <span>${t(hass, "feature.progress.next", { subject: next.state, time: wallTime(nextStart) })}</span>
          <strong>${t(hass, "feature.progress.in", { minutes: minutesUntil(nextStart, now) ?? 0 })}</strong>
        </div>
      </div>
    `;
  }
}

const PLAN_KEYS = [
  "next_lesson",
  "current_lesson",
  "in_school",
  "school_day_today",
  "school_start",
  "school_end",
  "timetable",
] as const;

interface BellPeriod {
  lesson_no: number;
  start: string;
  end: string;
}

@customElement("librus-day-plan-feature")
export class LibrusDayPlanFeature extends LibrusFeatureBase {
  protected readonly clock = true;
  @state() private _events?: LibrusCalendarEvent[];
  private _loadedFor?: string;

  static getStubConfig(): FeatureConfig {
    return { type: "custom:librus-day-plan-feature" };
  }

  /** Today, or - once today's lessons are over or there are none - the
   * day of the next lesson. */
  private _day(map: Record<string, string>): string {
    const next = this.state(map.next_lesson)?.attributes.start as string | undefined;
    const today = isoDate(new Date());
    const current = this.state(map.current_lesson);
    if (current && !UNAVAILABLE.has(current.state)) return today;
    return next ? next.slice(0, 10) : today;
  }

  protected updated(changed: PropertyValues): void {
    super.updated(changed);
    const hass = this.hass;
    if (!hass) return;
    const map = this.map();
    const calendar = map.timetable;
    if (!calendar) return;
    const day = this._day(map);
    const stamp = this.state(map.last_update)?.state ?? "";
    const key = `${calendar}|${day}|${stamp}`;
    if (key === this._loadedFor) return;
    this._loadedFor = key;
    const start = new Date(`${day}T00:00:00`);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    fetchCalendarEvents(hass, calendar, start, end)
      .then((events) => {
        this._events = events
          .filter((e) => !e.allDay && e.start.slice(0, 10) === day)
          .sort((a, b) => a.start.localeCompare(b.start));
      })
      .catch(() => {
        this._loadedFor = undefined;
      });
  }

  protected render(): TemplateResult | typeof nothing {
    const hass = this.hass;
    if (!hass || !this._config) return nothing;
    const events = this._events;
    if (!events) return nothing;
    if (!events.length) {
      return html`<div class="wrap"><span class="muted">${t(hass, "feature.plan.none")}</span></div>`;
    }
    const map = this.map();
    const periods = (this.state(map.school)?.attributes.bell_schedule as BellPeriod[] | undefined) ?? [];
    const now = Date.now();
    return html`
      <div class="wrap">
        <div class="plan">
          ${events.map((ev, index) => {
            const info = lessonInfo(ev);
            const start = wallTime(ev.start);
            const no =
              periods.find((p) => p.start === start)?.lesson_no ??
              periods.find((p) => p.start <= start && start < p.end)?.lesson_no ??
              index + 1;
            const from = new Date(ev.start).getTime();
            const to = new Date(ev.end).getTime();
            const cls = info.cancelled ? "slot cancelled" : now >= to ? "slot past" : now >= from ? "slot now" : "slot";
            return html`
              <div class=${cls} title=${`${start} ${info.name}`}>
                <span class="no">${no}</span>
                <span class="subj">${abbreviate(info.name)}</span>
              </div>
            `;
          })}
        </div>
      </div>
    `;
  }

  static styles = [
    LibrusFeatureBase.styles,
    css`
      .plan {
        display: flex;
        gap: 4px;
      }
      .slot {
        flex: 1 1 0;
        min-width: 0;
        height: 34px;
        border-radius: 8px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        line-height: 1.1;
        background: color-mix(in srgb, var(--primary-text-color) 7%, transparent);
        border: 1px solid transparent;
      }
      .slot .no {
        font-size: 9px;
        opacity: 0.7;
      }
      .slot .subj {
        font-size: 11px;
        font-weight: 600;
        max-width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .slot.past {
        color: var(--secondary-text-color);
        opacity: 0.6;
      }
      .slot.now {
        border-color: var(--primary-color);
        background: color-mix(in srgb, var(--primary-color) 20%, transparent);
      }
      .slot.cancelled .subj {
        text-decoration: line-through;
      }
      .slot.cancelled {
        color: var(--secondary-text-color);
      }
    `,
  ];
}

const GRADE_KEYS = ["overall_average", "subject_average"] as const;

@customElement("librus-recent-grades-feature")
export class LibrusRecentGradesFeature extends LibrusFeatureBase {
  static getStubConfig(): FeatureConfig {
    return { type: "custom:librus-recent-grades-feature" };
  }

  private _grades(): (GradeLogEntry & { subject?: string })[] {
    const hass = this.hass;
    const entityId = this.context?.entity_id;
    const entry = registryEntry(hass, entityId);
    if (!hass || !entityId || !entry) return [];
    const own = (id: string, subject?: string) =>
      ((hass.states[id]?.attributes.grades as GradeLogEntry[] | undefined) ?? []).map((g) => ({ ...g, subject }));
    if (entry.translation_key === "subject_average") return own(entityId);
    if (!entry.device_id) return [];
    return mapAllByTranslationKey(hass, entry.device_id, "subject_average").flatMap((s) =>
      own(s.entityId, s.subject)
    );
  }

  protected render(): TemplateResult | typeof nothing {
    const hass = this.hass;
    if (!hass || !this._config) return nothing;
    const grades = this._grades()
      .filter((g) => g.value && !g.improved)
      .sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""))
      .slice(0, 6);
    if (!grades.length) {
      return html`<div class="wrap"><span class="muted">${t(hass, "feature.grades.none")}</span></div>`;
    }
    return html`
      <div class="wrap">
        <div class="chips">
          ${grades.map(
            (g) => html`<span
              class="grade"
              style="--chip-color: ${gradeColor(g.value)}"
              title=${[g.subject, g.category, g.date?.slice(0, 10)].filter(Boolean).join(" · ")}
              >${g.value}</span
            >`
          )}
        </div>
      </div>
    `;
  }

  static styles = [
    LibrusFeatureBase.styles,
    css`
      .grade {
        min-width: 30px;
        height: 28px;
        padding: 0 6px;
        box-sizing: border-box;
        border-radius: 8px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 13px;
        font-weight: 700;
        color: var(--chip-color);
        background: color-mix(in srgb, var(--chip-color) 16%, transparent);
      }
    `,
  ];
}

@customElement("librus-status-reasons-feature")
export class LibrusStatusReasonsFeature extends LibrusFeatureBase {
  static getStubConfig(): FeatureConfig {
    return { type: "custom:librus-status-reasons-feature" };
  }

  protected render(): TemplateResult | typeof nothing {
    const hass = this.hass;
    const entity = this.state(this.context?.entity_id);
    if (!hass || !this._config || !entity || UNAVAILABLE.has(entity.state)) return nothing;
    const reasons = (entity.attributes.reasons as { level?: string; text?: string }[] | undefined) ?? [];
    if (!reasons.length) {
      return html`<div class="wrap">
        <div class="chips"><span class="chip" style="--chip-color: ${COLOR.good}">${t(hass, "vbadge.status.ok")}</span></div>
      </div>`;
    }
    return html`
      <div class="wrap">
        <div class="chips">
          ${reasons.map(
            (r) =>
              html`<span class="chip" style="--chip-color: ${r.level === "problem" ? COLOR.bad : COLOR.warn}"
                >${r.text}</span
              >`
          )}
        </div>
      </div>
    `;
  }
}

@customElement("librus-attendance-bar-feature")
export class LibrusAttendanceBarFeature extends LibrusFeatureBase {
  static getStubConfig(): FeatureConfig {
    return { type: "custom:librus-attendance-bar-feature" };
  }

  protected render(): TemplateResult | typeof nothing {
    const hass = this.hass;
    const entity = this.state(this.context?.entity_id);
    if (!hass || !this._config || !entity) return nothing;
    const a = entity.attributes;
    const total = Number(a.total_records) || 0;
    if (!total) return nothing;
    const excused = Number(a.excused_count) || 0;
    const unexcused = Number(a.unexcused_count) || 0;
    const late = Number(a.late_count) || 0;
    const present = Math.max(0, total - excused - unexcused - late);
    const pct = (n: number) => (n / total) * 100;
    const share = a.percentage !== undefined && a.percentage !== null ? Number(a.percentage) : pct(present + late);
    return html`
      <div class="wrap">
        <div class="track" style="--feature-color: transparent">
          <div style="width: ${pct(present)}%; background: ${COLOR.good}"></div>
          <div style="width: ${pct(late)}%; background: ${COLOR.brand}"></div>
          <div style="width: ${pct(excused)}%; background: ${COLOR.warn}"></div>
          <div style="width: ${pct(unexcused)}%; background: ${COLOR.bad}"></div>
        </div>
        <div class="row legend">
          <span>${t(hass, "feature.attendance.present", { value: share.toLocaleString(hass.language, { maximumFractionDigits: 1 }) })}</span>
          <span>${t(hass, "feature.attendance.late", { count: late })}</span>
          <span>${t(hass, "feature.attendance.excused", { count: excused })}</span>
          <span>${t(hass, "feature.attendance.unexcused", { count: unexcused })}</span>
        </div>
      </div>
    `;
  }

  static styles = [
    LibrusFeatureBase.styles,
    css`
      .track {
        background: color-mix(in srgb, var(--primary-text-color) 10%, transparent);
      }
      .legend {
        justify-content: flex-start;
        flex-wrap: wrap;
        gap: 4px 12px;
        font-size: 11px;
      }
    `,
  ];
}

@customElement("librus-exam-countdown-feature")
export class LibrusExamCountdownFeature extends LibrusFeatureBase {
  static getStubConfig(): FeatureConfig {
    return { type: "custom:librus-exam-countdown-feature" };
  }

  protected render(): TemplateResult | typeof nothing {
    const hass = this.hass;
    const entity = this.state(this.context?.entity_id);
    if (!hass || !this._config || !entity || UNAVAILABLE.has(entity.state)) return nothing;
    const a = entity.attributes;
    const days = Number(a.days_until);
    if (!Number.isFinite(days) || days < 0) return nothing;
    const when =
      days === 0
        ? t(hass, "feature.exam.today")
        : days === 1
          ? t(hass, "feature.exam.tomorrow")
          : t(hass, "feature.exam.in_days", { count: days });
    const left = a.lessons_left !== undefined && a.lessons_left !== null && days > 0 ? Number(a.lessons_left) : undefined;
    const subject = a.subject as string | undefined;
    return html`
      <div class="wrap">
        <div class="row start">
          <span class="when">${when}</span>
          <span>${[subject, left !== undefined && left > 0 ? tCount(hass, left, "label.lessons_before_short") : ""]
            .filter(Boolean)
            .join(" · ")}</span>
        </div>
      </div>
    `;
  }

  static styles = [
    LibrusFeatureBase.styles,
    css`
      .start {
        justify-content: flex-start;
        align-items: center;
        gap: 10px;
      }
      .when {
        font-size: 18px;
        font-weight: 700;
        color: var(--error-color, #db4437);
      }
    `,
  ];
}

interface CustomFeatureEntry {
  type: string;
  name: string;
  configurable?: boolean;
  isSupported?: (hass: LibrusHass, context: FeatureContext) => boolean;
}

declare global {
  interface Window {
    customCardFeatures?: CustomFeatureEntry[];
  }
}

const features: [string, string, readonly string[]][] = [
  ["librus-lesson-progress-feature", "Librus: Lesson progress", LESSON_KEYS],
  ["librus-day-plan-feature", "Librus: Today's plan", PLAN_KEYS],
  ["librus-recent-grades-feature", "Librus: Latest grades", GRADE_KEYS],
  ["librus-status-reasons-feature", "Librus: Child status reasons", ["child_status"]],
  ["librus-attendance-bar-feature", "Librus: Attendance bar", ["attendance"]],
  ["librus-exam-countdown-feature", "Librus: Test countdown", ["next_exam"]],
];

window.customCardFeatures = window.customCardFeatures || [];
window.customCardFeatures.push(
  ...features.map(([type, name, keys]) => ({
    type,
    name,
    configurable: false,
    isSupported: (hass: LibrusHass, context: FeatureContext) => fits(hass, context, keys),
  }))
);
