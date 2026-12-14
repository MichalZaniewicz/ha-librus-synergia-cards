import { LitElement, css, html, nothing, type PropertyValues, type TemplateResult } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import type { LovelaceCardEditor } from "custom-card-helpers";
import type { LibrusCardConfig, LibrusHass } from "./utils/types";
import { librusCardEditor } from "./utils/card-editor";
import {
  LIBRUS_PLATFORM,
  LibrusConfigError,
  UNAVAILABLE,
  currentSubject,
  deviceName,
  findLibrusDeviceIds,
  mapByTranslationKey,
  resolveLibrusDevice,
} from "./utils/entities";
import { pluralForm, t, tCount, type TranslationKey } from "./utils/localize";
import { fetchCalendarEvents, freeDayLessons, freeDayName, isoDate, wallTime } from "./utils/calendar";

/**
 * Badges for the top of a dashboard view (HA 2024.8+ "badges"), drawn like
 * Home Assistant's own entity badges: an icon, a small label and the value.
 * Each one shows only while there is something to say - a test tomorrow,
 * days to excuse - and hides itself otherwise, so on a quiet day the row is
 * nearly empty. Clicking opens the entity behind it.
 */

export interface LibrusBadgeConfig extends LibrusCardConfig {
  /** Child status badge: hide it while the status is OK. */
  hide_ok?: boolean;
  /** Lucky number badge: show it only on the student's own number. */
  only_yours?: boolean;
}

interface BadgeView {
  icon: string;
  label: string;
  content: string;
  color: string;
  /** Opened on click. */
  entity?: string;
}

const COLOR = {
  good: "var(--success-color, #43a047)",
  warn: "var(--warning-color, #ffa600)",
  bad: "var(--error-color, #db4437)",
  brand: "var(--primary-color, #03a9f4)",
  neutral: "var(--secondary-text-color, #727272)",
};

/** The student's first name, for a label when several students are set up. */
function firstName(hass: LibrusHass, deviceId: string): string {
  return deviceName(hass, deviceId).replace(/^e-dziennik\s+/i, "").split(" ")[0] ?? "";
}

function minutesUntil(iso: string | undefined, now: Date): number | undefined {
  if (!iso) return undefined;
  const at = new Date(iso).getTime();
  return Number.isNaN(at) ? undefined : Math.max(0, Math.ceil((at - now.getTime()) / 60_000));
}

function sameDay(iso: string | undefined, day: Date): boolean {
  return !!iso && iso.slice(0, 10) === isoDate(day);
}

abstract class LibrusBadgeBase extends LitElement {
  @property({ attribute: false }) public hass?: LibrusHass;
  @property({ type: Boolean }) public preview = false;
  @state() protected _config?: LibrusBadgeConfig;

  /** hui-badge keeps a hidden badge in the page, so it can show itself again. */
  public connectedWhileHidden = true;

  /** What the badge is, for the dashboard editor: while editing, Home
   * Assistant shows a hidden badge too, so it is drawn greyed with this
   * icon and name and "nothing now" instead of a value. */
  protected abstract readonly placeholder: { icon: string; label: TranslationKey };

  /** Badges that count down re-render every minute. */
  protected readonly clock: boolean = false;
  private _timer?: number;
  private _shown?: boolean;

  public static getConfigElement(): LovelaceCardEditor {
    return librusCardEditor();
  }

  public setConfig(config: LibrusBadgeConfig): void {
    this._config = config;
  }

  /** What to show now, or null to hide the badge. */
  protected abstract view(hass: LibrusHass, map: Record<string, string>, deviceId: string): BadgeView | null;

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
    const toNextMinute = 60_000 - (Date.now() % 60_000) + 50;
    this._timer = window.setTimeout(() => {
      this.requestUpdate();
      this._startClock();
    }, toNextMinute);
  }

  private _compute(): BadgeView | null {
    const hass = this.hass;
    if (!hass || !this._config) return null;
    let deviceId: string;
    try {
      deviceId = resolveLibrusDevice(hass, this._config.device_id);
    } catch (err) {
      if (!(err instanceof LibrusConfigError)) throw err;
      return {
        icon: "mdi:alert-circle-outline",
        label: "Librus",
        content: t(hass, err.code === "multiple_devices" ? "error.multiple_devices" : "error.no_device"),
        color: COLOR.bad,
      };
    }
    const view = this.view(hass, mapByTranslationKey(hass, deviceId), deviceId);
    if (view && findLibrusDeviceIds(hass).length > 1) {
      view.label = `${firstName(hass, deviceId)} · ${view.label}`;
    }
    return view;
  }

  protected render(): TemplateResult | typeof nothing {
    const hass = this.hass;
    if (!hass) return nothing;
    const view = this._compute();
    this._setShown(!!view || this.preview);
    if (!view) {
      if (!this.preview) return nothing;
      return this._pill({
        icon: this.placeholder.icon,
        label: t(hass, this.placeholder.label),
        content: t(hass, "vbadge.nothing"),
        color: COLOR.neutral,
      }, true);
    }
    return this._pill(view);
  }

  private _pill(view: BadgeView, idle = false): TemplateResult {
    return html`
      <div
        class="badge ${idle ? "idle" : ""}"
        role=${view.entity ? "button" : "status"}
        tabindex=${view.entity ? "0" : "-1"}
        style="--badge-color: ${view.color}"
        @click=${() => this._open(view.entity)}
        @keydown=${(e: KeyboardEvent) => {
          if (e.key === "Enter" || e.key === " ") this._open(view.entity);
        }}
      >
        <ha-icon icon=${view.icon}></ha-icon>
        <span class="info">
          <span class="label">${view.label}</span>
          <span class="content">${view.content}</span>
        </span>
      </div>
    `;
  }

  private _open(entityId: string | undefined): void {
    if (!entityId || this.preview) return;
    this.dispatchEvent(
      new CustomEvent("hass-more-info", { detail: { entityId }, bubbles: true, composed: true })
    );
  }

  /** Tells the surrounding hui-badge when the badge appears or disappears. */
  private _setShown(shown: boolean): void {
    if (this._shown === shown) return;
    this._shown = shown;
    this.hidden = !shown;
    this.dispatchEvent(new CustomEvent("badge-visibility-changed", { detail: { value: shown } }));
  }

  protected updated(changed: PropertyValues): void {
    super.updated(changed);
    this.afterRender();
  }

  /** For badges that load something (the Free day badge). */
  protected afterRender(): void {}

  static styles = css`
    :host {
      display: block;
      -webkit-tap-highlight-color: transparent;
    }
    :host([hidden]) {
      display: none;
    }
    .badge.idle {
      opacity: 0.5;
    }
    .badge {
      display: flex;
      align-items: center;
      gap: 8px;
      height: var(--ha-badge-size, 36px);
      min-width: var(--ha-badge-size, 36px);
      padding: 0 12px;
      box-sizing: border-box;
      border-radius: var(--ha-badge-border-radius, 18px);
      background: var(--ha-card-background, var(--card-background-color, white));
      backdrop-filter: var(--ha-card-backdrop-filter, none);
      border: var(--ha-card-border-width, 1px) solid var(--ha-card-border-color, var(--divider-color, #e0e0e0));
      box-shadow: var(--ha-card-box-shadow, none);
      font-family: var(--ha-font-family-body, inherit);
    }
    .badge[role="button"] {
      cursor: pointer;
    }
    .badge[role="button"]:focus-visible {
      outline: none;
      border-color: var(--badge-color);
      box-shadow: 0 0 0 1px var(--badge-color);
    }
    ha-icon {
      --mdc-icon-size: var(--ha-badge-icon-size, 18px);
      color: var(--badge-color);
      line-height: 0;
      margin-inline-start: -4px;
    }
    .info {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      min-width: 0;
    }
    .label {
      font-size: var(--ha-font-size-xs, 10px);
      font-weight: var(--ha-font-weight-medium, 500);
      line-height: 10px;
      letter-spacing: 0.1px;
      color: var(--secondary-text-color);
      white-space: nowrap;
    }
    .content {
      font-size: var(--ha-badge-font-size, var(--ha-font-size-s, 12px));
      font-weight: var(--ha-font-weight-medium, 500);
      line-height: var(--ha-line-height-condensed, 1.2);
      letter-spacing: 0.1px;
      color: var(--primary-text-color);
      white-space: nowrap;
    }
  `;
}

@customElement("librus-status-badge")
export class LibrusStatusBadge extends LibrusBadgeBase {
  protected readonly placeholder = { icon: "mdi:shield-check-outline", label: "vbadge.status.label" as const };

  public static getStubConfig(): LibrusBadgeConfig {
    return { type: "custom:librus-status-badge" };
  }

  protected view(hass: LibrusHass, map: Record<string, string>): BadgeView | null {
    const id = map.child_status;
    const entity = id ? hass.states[id] : undefined;
    if (!entity || UNAVAILABLE.has(entity.state)) return null;
    const label = t(hass, "vbadge.status.label");
    if (entity.state === "problem") {
      const count = Number(entity.attributes.problems) || 1;
      return { icon: "mdi:alert", label, content: t(hass, "vbadge.status.problem", { count }), color: COLOR.bad, entity: id };
    }
    if (entity.state === "attention") {
      const count = Number(entity.attributes.attentions) || 1;
      return { icon: "mdi:alert-circle-outline", label, content: t(hass, "vbadge.status.attention", { count }), color: COLOR.warn, entity: id };
    }
    if (this._config?.hide_ok) return null;
    return { icon: "mdi:shield-check-outline", label, content: t(hass, "vbadge.status.ok"), color: COLOR.good, entity: id };
  }
}

@customElement("librus-now-badge")
export class LibrusNowBadge extends LibrusBadgeBase {
  protected readonly placeholder = { icon: "mdi:school-outline", label: "vbadge.now.label" as const };

  protected readonly clock = true;

  public static getStubConfig(): LibrusBadgeConfig {
    return { type: "custom:librus-now-badge" };
  }

  protected view(hass: LibrusHass, map: Record<string, string>): BadgeView | null {
    const now = new Date();
    const current = map.current_lesson ? hass.states[map.current_lesson] : undefined;
    if (current && currentSubject(current)) {
      const minutes = minutesUntil(current.attributes.end as string | undefined, now);
      if (minutes !== undefined) {
        return {
          icon: "mdi:school-outline",
          label: t(hass, "vbadge.now.label"),
          content: t(hass, "vbadge.now.lesson", { subject: current.state, minutes }),
          color: COLOR.brand,
          entity: map.current_lesson,
        };
      }
    }
    const next = map.next_lesson ? hass.states[map.next_lesson] : undefined;
    const nextStart = next?.attributes.start as string | undefined;
    if (!next || UNAVAILABLE.has(next.state) || !sameDay(nextStart, now)) return null;
    const inSchool = map.in_school ? hass.states[map.in_school]?.state === "on" : false;
    const time = wallTime(nextStart as string);
    if (inSchool) {
      return {
        icon: "mdi:coffee-outline",
        label: t(hass, "vbadge.now.break"),
        content: t(hass, "vbadge.now.next", { subject: next.state, time }),
        color: COLOR.brand,
        entity: map.next_lesson,
      };
    }
    return {
      icon: "mdi:clock-outline",
      label: t(hass, "vbadge.now.today"),
      content: t(hass, "vbadge.now.starts", { time }),
      color: COLOR.brand,
      entity: map.next_lesson,
    };
  }
}

@customElement("librus-exam-badge")
export class LibrusExamBadge extends LibrusBadgeBase {
  protected readonly placeholder = { icon: "mdi:calendar-alert-outline", label: "vbadge.exam.label" as const };

  protected readonly clock = true;

  public static getStubConfig(): LibrusBadgeConfig {
    return { type: "custom:librus-exam-badge" };
  }

  protected view(hass: LibrusHass, map: Record<string, string>): BadgeView | null {
    const id = map.exam_soon;
    const entity = id ? hass.states[id] : undefined;
    const exams = (entity?.attributes.exams as { start?: string; subject?: string | null; kind?: string }[] | undefined) ?? [];
    const now = new Date();
    const upcoming = exams.filter((e) => e.start && new Date(e.start).getTime() > now.getTime());
    const first = upcoming[0];
    if (!first?.start) return null;
    const label = sameDay(first.start, now)
      ? `${t(hass, "vbadge.exam.today")} ${wallTime(first.start)}`
      : t(hass, "vbadge.exam.tomorrow");
    const kind = t(hass, first.kind === "quiz" ? "label.lesson_quiz" : "label.lesson_test");
    const what = first.subject ? `${first.subject} (${kind})` : kind;
    const more = upcoming.length > 1 ? ` +${upcoming.length - 1}` : "";
    return { icon: "mdi:calendar-alert-outline", label, content: `${what}${more}`, color: COLOR.bad, entity: id };
  }
}

@customElement("librus-lucky-number-badge")
export class LibrusLuckyNumberBadge extends LibrusBadgeBase {
  protected readonly placeholder = { icon: "mdi:clover", label: "vbadge.lucky.label" as const };

  public static getStubConfig(): LibrusBadgeConfig {
    return { type: "custom:librus-lucky-number-badge" };
  }

  protected view(hass: LibrusHass, map: Record<string, string>): BadgeView | null {
    const id = map.lucky_number;
    const entity = id ? hass.states[id] : undefined;
    if (!entity || UNAVAILABLE.has(entity.state)) return null;
    // Librus can publish the next school day's number a day ahead.
    if (entity.attributes.is_today === false) return null;
    const yours = entity.attributes.is_yours === true;
    if (!yours && this._config?.only_yours) return null;
    return {
      icon: yours ? "mdi:party-popper" : "mdi:clover",
      label: t(hass, "vbadge.lucky.label"),
      content: yours ? t(hass, "vbadge.lucky.yours", { number: entity.state }) : entity.state,
      color: yours ? COLOR.good : COLOR.neutral,
      entity: id,
    };
  }
}

@customElement("librus-justify-badge")
export class LibrusJustifyBadge extends LibrusBadgeBase {
  protected readonly placeholder = { icon: "mdi:file-document-alert-outline", label: "vbadge.justify.label" as const };

  public static getStubConfig(): LibrusBadgeConfig {
    return { type: "custom:librus-justify-badge" };
  }

  protected view(hass: LibrusHass, map: Record<string, string>): BadgeView | null {
    const id = map.unexcused_absences;
    const entity = id ? hass.states[id] : undefined;
    const days = (entity?.attributes.awaiting_justification as string[] | undefined) ?? [];
    if (!days.length) return null;
    return {
      icon: "mdi:file-document-alert-outline",
      label: t(hass, "vbadge.justify.label"),
      content: tCount(hass, days.length, "card.achievements.u_days"),
      color: COLOR.warn,
      entity: id,
    };
  }
}

@customElement("librus-messages-badge")
export class LibrusMessagesBadge extends LibrusBadgeBase {
  protected readonly placeholder = { icon: "mdi:email-outline", label: "vbadge.messages.label" as const };

  public static getStubConfig(): LibrusBadgeConfig {
    return { type: "custom:librus-messages-badge" };
  }

  protected view(hass: LibrusHass, map: Record<string, string>): BadgeView | null {
    const id = map.unread_messages;
    const count = id ? Number(hass.states[id]?.state) : NaN;
    if (!Number.isFinite(count) || count <= 0) return null;
    const form = pluralForm(hass, count);
    const key = `card.family.messages_${form === "other" ? "many" : form}` as TranslationKey;
    return {
      icon: "mdi:email-outline",
      label: t(hass, "vbadge.messages.label"),
      content: t(hass, key, { n: count }),
      color: COLOR.brand,
      entity: id,
    };
  }
}

@customElement("librus-free-day-badge")
export class LibrusFreeDayBadge extends LibrusBadgeBase {
  protected readonly placeholder = { icon: "mdi:palm-tree", label: "vbadge.free.label" as const };

  /** Tomorrow's date -> the name of its day off ("" = none). */
  @state() private _names: Record<string, string> = {};
  private _loading = new Set<string>();

  public static getStubConfig(): LibrusBadgeConfig {
    return { type: "custom:librus-free-day-badge" };
  }

  private _tomorrow(): Date {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    d.setHours(0, 0, 0, 0);
    return d;
  }

  protected view(hass: LibrusHass, map: Record<string, string>): BadgeView | null {
    const tomorrow = this._tomorrow();
    const weekday = tomorrow.getDay();
    if (weekday === 0 || weekday === 6) return null;
    const name = this._names[`${map.free_days ?? ""}|${isoDate(tomorrow)}`];
    if (!name) return null;
    return {
      icon: "mdi:palm-tree",
      label: t(hass, "vbadge.free.label"),
      content: name,
      color: COLOR.good,
      entity: map.free_days,
    };
  }

  protected afterRender(): void {
    const hass = this.hass;
    if (!hass || !this._config) return;
    let map: Record<string, string>;
    try {
      map = mapByTranslationKey(hass, resolveLibrusDevice(hass, this._config.device_id));
    } catch {
      return;
    }
    const calendar = map.free_days;
    const tomorrow = this._tomorrow();
    const key = `${calendar ?? ""}|${isoDate(tomorrow)}`;
    if (!calendar || key in this._names || this._loading.has(key)) return;
    this._loading.add(key);
    const end = new Date(tomorrow);
    end.setDate(end.getDate() + 1);
    fetchCalendarEvents(hass, calendar, tomorrow, end)
      .then((events) => {
        const whole = events.find((e) => e.allDay && !freeDayLessons(e.summary));
        this._names = { ...this._names, [key]: whole ? freeDayName(whole.summary) : "" };
      })
      .catch(() => {
        // Tried again with the next render after a refresh.
      })
      .finally(() => this._loading.delete(key));
  }
}

interface CustomBadgeEntry {
  type: string;
  name: string;
  description: string;
  preview?: boolean;
  getEntitySuggestion?: (hass: LibrusHass, entityId: string) => BadgeSuggestion[] | null;
}

interface BadgeSuggestion {
  label?: string;
  config: LibrusBadgeConfig;
}

/** Which badge fits which Librus entity, by the entity's translation key. In
 * the "Add badge" dialog Home Assistant asks for an entity first and then
 * lists suggestions for it; picking e.g. the Next lesson sensor then offers
 * the Now badge instead of only a plain entity badge. */
const BADGE_FOR_KEY: Record<string, string> = {
  child_status: "status",
  current_lesson: "now",
  next_lesson: "now",
  in_school: "now",
  school_day_today: "now",
  school_start: "now",
  school_end: "now",
  school_day_end: "now",
  timetable: "now",
  exam_soon: "exam",
  next_exam: "exam",
  agenda: "exam",
  lucky_number: "lucky-number",
  unexcused_absences: "justify",
  justifications: "justify",
  attendance: "justify",
  absences: "justify",
  unread_messages: "messages",
  free_days: "free-day",
  school_day_tomorrow: "free-day",
};

const BADGE_LABEL: Record<string, TranslationKey> = {
  status: "vbadge.status.label",
  now: "vbadge.now.label",
  exam: "vbadge.exam.label",
  "lucky-number": "vbadge.lucky.label",
  justify: "vbadge.justify.label",
  messages: "vbadge.messages.label",
  "free-day": "vbadge.free.label",
};

function suggestBadge(name: string) {
  return (hass: LibrusHass, entityId: string): BadgeSuggestion[] | null => {
    const entry = hass.entities?.[entityId];
    if (!entry || entry.platform !== LIBRUS_PLATFORM || !entry.translation_key) return null;
    // Each badge is offered only with the entities it shows.
    if (BADGE_FOR_KEY[entry.translation_key] !== name) return null;
    const config: LibrusBadgeConfig = { type: `custom:librus-${name}-badge` };
    if (entry.device_id && findLibrusDeviceIds(hass).length > 1) config.device_id = entry.device_id;
    return [{ label: `Librus: ${t(hass, BADGE_LABEL[name])}`, config }];
  };
}

declare global {
  interface Window {
    customBadges?: CustomBadgeEntry[];
  }
}

window.customBadges = window.customBadges || [];
window.customBadges.push(
  {
    type: "librus-status-badge",
    getEntitySuggestion: suggestBadge("status"),
    name: "Librus: Child status",
    description: "OK, Attention or Problem, with how many things need a parent.",
    preview: true,
  },
  {
    type: "librus-now-badge",
    getEntitySuggestion: suggestBadge("now"),
    name: "Librus: Now",
    description: "The lesson going on and minutes to the bell; in a break the next lesson; before school when lessons start.",
    preview: true,
  },
  {
    type: "librus-exam-badge",
    getEntitySuggestion: suggestBadge("exam"),
    name: "Librus: Test soon",
    description: "A test or quiz within 24 hours. Hidden otherwise.",
    preview: true,
  },
  {
    type: "librus-lucky-number-badge",
    getEntitySuggestion: suggestBadge("lucky-number"),
    name: "Librus: Lucky number",
    description: "Today's lucky number, in green when it's the student's own.",
    preview: true,
  },
  {
    type: "librus-justify-badge",
    getEntitySuggestion: suggestBadge("justify"),
    name: "Librus: Absences to excuse",
    description: "Days with an absence still to excuse. Hidden otherwise.",
    preview: true,
  },
  {
    type: "librus-messages-badge",
    getEntitySuggestion: suggestBadge("messages"),
    name: "Librus: New messages",
    description: "Unread Wiadomości messages. Hidden otherwise.",
    preview: true,
  },
  {
    type: "librus-free-day-badge",
    getEntitySuggestion: suggestBadge("free-day"),
    name: "Librus: Day off tomorrow",
    description: "Tomorrow is a school day off (not a weekend), with its name.",
    preview: true,
  }
);
