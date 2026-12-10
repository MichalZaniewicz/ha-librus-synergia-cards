import { html, css, nothing, type TemplateResult } from "lit";
import { customElement, state } from "lit/decorators.js";
import type { LovelaceCardEditor } from "custom-card-helpers";
import type { LibrusCardConfig } from "./utils/types";
import { LibrusBaseCard } from "./utils/base-card";
import { librusTokens, librusSharedStyles } from "./utils/style-tokens";
import { t } from "./utils/localize";
import { librusCardEditor } from "./utils/card-editor";
import { formatShortDate } from "./utils/format";
import { hasLibrusService, sendMessage, serviceErrorText } from "./utils/services";

/** One justification in the Absence justifications sensor's `recent`. */
interface Justification {
  id: number;
  status: string;
  /** accepted / rejected / pending (integration 0.12.1+). */
  decision?: "accepted" | "rejected" | "pending";
  posted: string | null;
  date_from: string | null;
  date_to: string | null;
  justified_absences: number;
  message: string;
}

/** One record of the Attendance sensor's `recent` (integration 0.12.42+). */
interface AttendanceMark {
  date: string;
  lesson_no: number | null;
  subject: string | null;
  kind: string;
}

/** One sent message of the Unread messages sensor's `outbox_recent`. */
interface SentMessageItem {
  topic?: string;
  date?: string | null;
  read_by?: string[];
  read_count?: number;
}

/** A day asked about in a message to the homeroom teacher: when, and whether it was read. */
interface WrittenDay {
  on: string;
  read: boolean;
}

// The message goes to a Polish school's homeroom teacher, so it's written in
// Polish whatever language Home Assistant uses. The topic carries the days
// ("Usprawiedliwienie nieobecności: 8.12, 9.12"): the outbox only keeps a
// message's first 200 characters, but its whole topic, so that's where the
// card finds them again (on any device) to mark the days as written about.
const TOPIC = "Usprawiedliwienie nieobecności";
const WEEKDAYS_PL = ["niedz.", "pon.", "wt.", "śr.", "czw.", "pt.", "sob."];

/** "2026-12-09" -> "9.12". */
function dayMonth(isoDate: string): string {
  const [, month, day] = isoDate.slice(0, 10).split("-");
  return `${Number(day)}.${month}`;
}

/** Lesson numbers as short text: [1, 2, 3, 5] -> "1–3, 5", [4, 5] -> "4, 5". */
export function lessonRanges(numbers: number[]): string {
  const sorted = [...new Set(numbers)].sort((a, b) => a - b);
  const parts: string[] = [];
  for (let i = 0; i < sorted.length; ) {
    let j = i;
    while (j + 1 < sorted.length && sorted[j + 1] === sorted[j] + 1) j++;
    if (j - i >= 2) parts.push(`${sorted[i]}–${sorted[j]}`);
    else for (let k = i; k <= j; k++) parts.push(String(sorted[k]));
    i = j + 1;
  }
  return parts.join(", ");
}

function lessonNumbers(marks: AttendanceMark[]): number[] {
  return marks.map((m) => m.lesson_no).filter((n): n is number => typeof n === "number");
}

/** One line per day: "- wt. 9.12: lekcje 1–3 (Matematyka, Fizyka)". A day
 * without records in `recent` (older ones) gets just its date. */
function dayLine(day: string, marks: AttendanceMark[]): string {
  const weekday = WEEKDAYS_PL[new Date(`${day.slice(0, 10)}T00:00:00`).getDay()] ?? "";
  const head = `${weekday} ${dayMonth(day)}`.trim();
  const numbers = lessonNumbers(marks);
  if (!numbers.length) return `- ${head}`;
  const subjects = [...new Set(marks.map((m) => m.subject).filter((s): s is string => Boolean(s)))];
  const word = numbers.length === 1 ? "lekcja" : "lekcje";
  return `- ${head}: ${word} ${lessonRanges(numbers)}${subjects.length ? ` (${subjects.join(", ")})` : ""}`;
}

/** The topic and text of a request to excuse `days` - the days and, where
 * known, which lessons, as schools' statutes usually ask, then the reason. */
export function justificationMessage(
  days: string[],
  marksByDay: Map<string, AttendanceMark[]>,
  reason: string,
  signature = ""
): { topic: string; message: string } {
  const sorted = [...new Set(days)].sort();
  const sig = signature.trim();
  return {
    topic: `${TOPIC}: ${sorted.map(dayMonth).join(", ")}`,
    message: [
      "Dzień dobry,",
      "",
      `proszę o usprawiedliwienie nieobecności ${sorted.length === 1 ? "w dniu" : "w dniach"}:`,
      ...sorted.map((d) => dayLine(d, marksByDay.get(d) ?? [])),
      "",
      `Powód: ${reason.trim()}`,
      "",
      // The signer's name goes on its own line under "Z poważaniem," when
      // given, so the teacher sees who wrote it (the sender is the account,
      // but a parent writing from a child's account wants to sign by name).
      sig ? "Z poważaniem," : "Z poważaniem",
      ...(sig ? [sig] : []),
    ].join("\n"),
  };
}

/** The days asked about in messages sent from this card, read back from the
 * outbox topics. A topic's "9.12" has no year: it's the year the message was
 * sent, or the one before for a month later than the sending month. */
export function writtenDays(outbox: SentMessageItem[]): Map<string, WrittenDay> {
  const result = new Map<string, WrittenDay>();
  for (const item of outbox) {
    const topic = item.topic ?? "";
    const sent = item.date ?? "";
    if (!topic.startsWith(TOPIC) || !/^\d{4}-\d{2}/.test(sent)) continue;
    const sentYear = Number(sent.slice(0, 4));
    const sentMonth = Number(sent.slice(5, 7));
    const read = (item.read_by?.length ?? 0) > 0 || (item.read_count ?? 0) > 0;
    for (const m of topic.slice(TOPIC.length).matchAll(/(\d{1,2})\.(\d{1,2})/g)) {
      const day = Number(m[1]);
      const month = Number(m[2]);
      if (day < 1 || day > 31 || month < 1 || month > 12) continue;
      const year = month > sentMonth ? sentYear - 1 : sentYear;
      const key = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      const previous = result.get(key);
      if (!previous || previous.on < sent) result.set(key, { on: sent, read });
    }
  }
  return result;
}

function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Everything the card shows, read from the current states. */
interface JustificationsView {
  toExcuse: string[];
  marksByDay: Map<string, AttendanceMark[]>;
  written: Map<string, WrittenDay>;
  homeroom?: string;
  canWrite: boolean;
}

/**
 * Absence justifications: the days still to excuse (nothing sent yet), then
 * the justifications sent, each with the school's decision.
 *
 * Turn on "Show the 'Write to the homeroom teacher' button" in the card's
 * options (and "Allow sending messages (beta)" in the integration) and that
 * button opens a short form: tick the days, give the reason and your name
 * (the `signature` option seeds it; it's also remembered in this browser),
 * and the card sends the homeroom teacher an ordinary Wiadomości message
 * signed with that name (the same
 * send_message service and second confirming click as the Messages card)
 * listing the days and lessons. It isn't a Librus e-Usprawiedliwienie
 * - those can only be sent from the Librus app with a Konto LIBRUS - so it's
 * for schools that accept a justification by message.
 */
@customElement("librus-justifications-card")
export class LibrusJustificationsCard extends LibrusBaseCard {
  @state() private _config?: LibrusCardConfig;
  @state() private _writing = false;
  @state() private _days: string[] = [];
  @state() private _reason = "";
  @state() private _signature = "";
  @state() private _confirm = false;
  @state() private _sending = false;
  @state() private _error?: string;
  @state() private _sentTo?: string;
  // Days sent from this card until the outbox (refreshed with the next
  // update) lists the message.
  @state() private _justSent: string[] = [];

  public static getConfigElement(): LovelaceCardEditor {
    return librusCardEditor();
  }

  public static getStubConfig(): LibrusCardConfig {
    return { type: "custom:librus-justifications-card" };
  }

  public setConfig(config: LibrusCardConfig): void {
    this._config = config;
    this._configuredDeviceId = config.device_id;
  }

  public getCardSize(): number {
    return 4;
  }

  private _view(map: Record<string, string>): JustificationsView {
    const hass = this.hass!;
    const unexcused = map.unexcused_absences ? hass.states[map.unexcused_absences] : undefined;
    const toExcuse = [
      ...new Set(
        ((unexcused?.attributes.awaiting_justification as string[] | undefined) ?? []).map((d) => d.slice(0, 10))
      ),
    ].sort();
    const attendance = map.attendance ? hass.states[map.attendance] : undefined;
    const marksByDay = new Map<string, AttendanceMark[]>();
    for (const mark of (attendance?.attributes.recent as AttendanceMark[] | undefined) ?? []) {
      const day = mark.date?.slice(0, 10);
      if (mark.kind !== "unexcused" || !day || !toExcuse.includes(day)) continue;
      marksByDay.set(day, [...(marksByDay.get(day) ?? []), mark]);
    }
    for (const marks of marksByDay.values()) marks.sort((a, b) => (a.lesson_no ?? 0) - (b.lesson_no ?? 0));
    const messages = map.unread_messages ? hass.states[map.unread_messages] : undefined;
    const written = writtenDays((messages?.attributes.outbox_recent as SentMessageItem[] | undefined) ?? []);
    for (const day of this._justSent) if (!written.has(day)) written.set(day, { on: todayIso(), read: false });
    const cls = map.school_class ? hass.states[map.school_class] : undefined;
    return {
      toExcuse,
      marksByDay,
      written,
      homeroom: (cls?.attributes.homeroom_teacher as string | undefined) || undefined,
      canWrite:
        this._config?.write_to_tutor === true &&
        messages?.attributes.sending_enabled === true &&
        hasLibrusService(hass, "send_message"),
    };
  }

  private _toggleForm(view: JustificationsView, deviceId?: string): void {
    this._writing = !this._writing;
    const open = view.toExcuse.filter((d) => !view.written.has(d));
    this._days = open.length ? open : [...view.toExcuse];
    this._reason = "";
    if (this._writing && deviceId) this._signature = this._loadSignature(deviceId);
    this._confirm = false;
    this._error = undefined;
    this._sentTo = undefined;
  }

  /** The signature to start the form with: the card's `signature` option, or
   * else whatever was last typed into the form on this browser (per device). */
  private _loadSignature(deviceId: string): string {
    const fromConfig = this._config?.signature?.trim();
    if (fromConfig) return fromConfig;
    try {
      return window.localStorage.getItem(`librus-justif-sig:${deviceId}`) ?? "";
    } catch {
      return "";
    }
  }

  private _saveSignature(deviceId: string, value: string): void {
    try {
      if (value.trim()) window.localStorage.setItem(`librus-justif-sig:${deviceId}`, value.trim());
      else window.localStorage.removeItem(`librus-justif-sig:${deviceId}`);
    } catch {
      /* private mode / storage disabled - the in-memory value still works for this message */
    }
  }

  private _toggleDay(day: string): void {
    this._days = this._days.includes(day) ? this._days.filter((d) => d !== day) : [...this._days, day].sort();
    this._confirm = false;
  }

  private async _send(view: JustificationsView, deviceId: string): Promise<void> {
    if (!this.hass || this._sending) return;
    if (!this._confirm) {
      this._confirm = true;
      return;
    }
    this._sending = true;
    this._error = undefined;
    const days = this._days.filter((d) => view.toExcuse.includes(d));
    try {
      const { topic, message } = justificationMessage(days, view.marksByDay, this._reason, this._signature);
      // "tutor" is the integration's word for the class's homeroom teacher.
      const sent = await sendMessage(this.hass, deviceId, { recipient: "tutor", topic, message });
      this._sentTo = (sent.to ?? []).join(", ") || view.homeroom || t(this.hass, "card.teachers.homeroom");
      this._justSent = [...new Set([...this._justSent, ...days])];
      this._saveSignature(deviceId, this._signature);
      this._writing = false;
      this._reason = "";
    } catch (err) {
      this._error = serviceErrorText(err);
    } finally {
      this._sending = false;
      this._confirm = false;
    }
  }

  protected render(): TemplateResult | typeof nothing {
    if (!this._config || !this.hass) return nothing;
    this._syncTheme();

    const resolved = this._resolveEntities();
    if ("error" in resolved) return resolved.error;
    const hass = this.hass;
    const entityId = resolved.map["justifications"];
    const entity = entityId ? hass.states[entityId] : undefined;
    const icon = "mdi:clipboard-check-outline";
    if (!entity) return this._message(icon, t(hass, "card.justifications.requires"));

    const view = this._view(resolved.map);
    const { toExcuse, written } = view;
    const items = (entity.attributes.recent as Justification[] | undefined) ?? [];
    const pending = Number(entity.attributes.pending ?? 0);
    const accepted = Number(entity.attributes.accepted ?? 0);
    const rejected = Number(entity.attributes.rejected ?? 0);
    const title = this._config.title ?? t(hass, "card.justifications.title");
    if (items.length === 0 && toExcuse.length === 0 && !this._sentTo) {
      return this._message(icon, title, t(hass, "card.justifications.empty"));
    }
    const subtitle = pending
      ? t(hass, "card.justifications.subtitle_pending", { count: pending })
      : t(hass, "card.justifications.subtitle_done");
    const open = toExcuse.filter((d) => !written.has(d));
    // Days written about, grouped by the message (its day and whether it was read).
    const groups = new Map<string, { on: string; read: boolean; days: string[] }>();
    for (const day of toExcuse) {
      const w = written.get(day);
      if (!w) continue;
      const key = `${w.on.slice(0, 10)}|${w.read}`;
      const group = groups.get(key) ?? { on: w.on, read: w.read, days: [] };
      group.days.push(day);
      groups.set(key, group);
    }
    const dates = (days: string[]): string => days.map((d) => formatShortDate(d, hass.language)).join(", ");

    return html`
      <ha-card class="static">
        <div class="header">
          <div class="icon-badge ${toExcuse.length || pending ? "amber" : "good"}">
            <ha-icon icon=${icon}></ha-icon>
          </div>
          <div class="title-block">
            <div class="title">${title}</div>
            <div class="subtitle">${subtitle}</div>
          </div>
        </div>
        ${this._sentTo
          ? html`<div class="sent-bar">
              <ha-icon icon="mdi:check"></ha-icon><span>${t(hass, "card.messages.sent", { names: this._sentTo })}</span>
            </div>`
          : nothing}
        ${toExcuse.length
          ? html`<div class="todo">
              <ha-icon icon="mdi:clock-outline"></ha-icon>
              <div class="todo-body">
                <div>${t(hass, "card.justifications.to_excuse", { count: toExcuse.length })}</div>
                ${open.length
                  ? html`<div class="todo-dates">${dates(open)} · ${t(hass, "card.justifications.nothing_sent")}</div>`
                  : nothing}
                ${[...groups.values()].map(
                  (g) => html`<div class="todo-dates">
                    ${dates(g.days)} ·
                    ${t(hass, "card.justifications.written", { date: formatShortDate(g.on, hass.language) })}${g.read
                      ? html` · ${t(hass, "card.justifications.read")}`
                      : nothing}
                  </div>`
                )}
                ${view.canWrite
                  ? html`<button
                      class="pill-btn write ${this._writing ? "on" : ""}"
                      type="button"
                      aria-expanded=${this._writing ? "true" : "false"}
                      @click=${() => this._toggleForm(view, resolved.deviceId)}
                    >
                      <ha-icon icon="mdi:email-edit-outline"></ha-icon>${t(hass, "card.justifications.write")}
                    </button>`
                  : nothing}
              </div>
            </div>`
          : nothing}
        ${this._writing && view.canWrite && toExcuse.length ? this._renderForm(view, resolved.deviceId) : nothing}
        ${items.length
          ? html`<div class="chips">
                <span class="chip">${t(hass, "card.justifications.pending")} <span class="n">${pending}</span></span>
                <span class="chip">${t(hass, "card.justifications.accepted")} <span class="n">${accepted}</span></span>
                <span class="chip">${t(hass, "card.justifications.rejected")} <span class="n">${rejected}</span></span>
              </div>
              <div class="list">
                ${items.slice(0, this._config.max_items ?? 5).map((item) => this._item(item))}
              </div>`
          : nothing}
      </ha-card>
    `;
  }

  private _renderForm(view: JustificationsView, deviceId: string): TemplateResult {
    const hass = this.hass!;
    const name = view.homeroom
      ? `${t(hass, "card.teachers.homeroom")} ${view.homeroom}`
      : t(hass, "card.teachers.homeroom");
    const days = this._days.filter((d) => view.toExcuse.includes(d));
    const ready = days.length > 0 && this._reason.trim().length > 0;
    const preview = justificationMessage(days, view.marksByDay, this._reason || "…", this._signature);
    return html`
      <div class="form">
        <div class="to-line">${t(hass, "card.teachers.to", { name })}</div>
        <div class="days" role="group" aria-label=${t(hass, "card.justifications.days")}>
          ${view.toExcuse.map((day) => {
            const on = days.includes(day);
            const numbers = lessonNumbers(view.marksByDay.get(day) ?? []);
            return html`<button
              class="day ${on ? "on" : ""}"
              type="button"
              aria-pressed=${on ? "true" : "false"}
              @click=${() => this._toggleDay(day)}
            >
              <ha-icon icon=${on ? "mdi:checkbox-marked" : "mdi:checkbox-blank-outline"}></ha-icon>
              ${formatShortDate(day, hass.language)}${numbers.length
                ? html`<span class="lessons">${t(hass, "card.justifications.lesson_numbers", { numbers: lessonRanges(numbers) })}</span>`
                : nothing}${view.written.has(day)
                ? html`<ha-icon class="was-written" icon="mdi:email-check-outline"></ha-icon>`
                : nothing}
            </button>`;
          })}
        </div>
        <textarea
          .value=${this._reason}
          placeholder=${t(hass, "card.justifications.reason")}
          aria-label=${t(hass, "card.justifications.reason")}
          @input=${(ev: Event) => {
            this._reason = (ev.target as HTMLTextAreaElement).value;
            this._confirm = false;
          }}
        ></textarea>
        <input
          class="sig-input"
          type="text"
          .value=${this._signature}
          placeholder=${t(hass, "card.justifications.signature")}
          aria-label=${t(hass, "card.justifications.signature")}
          @input=${(ev: Event) => {
            this._signature = (ev.target as HTMLInputElement).value;
            this._confirm = false;
          }}
        />
        ${days.length
          ? html`<div class="preview" aria-label=${t(hass, "card.justifications.preview")}>
              <div class="preview-topic">${preview.topic}</div>
              <div class="preview-text">${preview.message}</div>
            </div>`
          : nothing}
        <div class="note">${t(hass, "card.justifications.note")}</div>
        ${this._error ? html`<div class="form-error">${this._error}</div>` : nothing}
        <div class="form-actions">
          ${this._confirm
            ? html`<span class="confirm-hint">${t(hass, "card.messages.confirm_hint", { name })}</span>`
            : nothing}
          <button class="pill-btn ghost" type="button" @click=${() => this._toggleForm(view)}>
            ${t(hass, "card.messages.cancel")}
          </button>
          <button
            class="pill-btn ${this._confirm ? "warn" : "solid"}"
            type="button"
            ?disabled=${this._sending || !ready}
            @click=${() => this._send(view, deviceId)}
          >
            <ha-icon icon="mdi:send"></ha-icon>${this._sending
              ? t(hass, "card.messages.sending")
              : this._confirm
                ? t(hass, "card.messages.confirm_send")
                : t(hass, "card.messages.send")}
          </button>
        </div>
      </div>
    `;
  }

  private _decision(item: Justification): "accepted" | "rejected" | "pending" {
    if (item.decision) return item.decision;
    // Older integrations: only the raw status, seen live as "accept".
    const status = (item.status || "").toLowerCase();
    if (status.startsWith("accept")) return "accepted";
    if (status.startsWith("reject") || status.startsWith("denied") || status.startsWith("refuse")) {
      return "rejected";
    }
    return "pending";
  }

  private _item(item: Justification): TemplateResult {
    const hass = this.hass!;
    const decision = this._decision(item);
    const from = item.date_from ? formatShortDate(item.date_from, hass.language) : "";
    const to = item.date_to ? formatShortDate(item.date_to, hass.language) : "";
    const range = to && to !== from ? `${from} – ${to}` : from;
    const details = [
      item.justified_absences
        ? t(hass, "card.justifications.lessons", { count: item.justified_absences })
        : null,
      item.posted
        ? t(hass, "card.justifications.sent", { date: formatShortDate(item.posted, hass.language) })
        : null,
    ].filter(Boolean);
    return html`
      <div class="item ${decision}">
        <span class="stripe"></span>
        <div class="body">
          <div class="row1">
            <span>${range}</span>
            <span class="pill ${decision}">${t(hass, `card.justifications.${decision}`)}</span>
          </div>
          <div class="item-text">
            ${details.join(" · ")}${item.message ? html` · „${item.message.trim()}”` : nothing}
          </div>
        </div>
      </div>
    `;
  }

  static styles = [
    librusTokens,
    librusSharedStyles,
    css`
      .todo {
        display: flex;
        gap: 10px;
        align-items: center;
        background: var(--lc-warn-bg);
        color: var(--lc-warn);
        border-radius: 10px;
        padding: 10px 12px;
        font-size: 0.78rem;
        font-weight: 600;
      }
      .todo ha-icon {
        --mdc-icon-size: 20px;
        flex: none;
      }
      .todo-body {
        flex: 1;
        min-width: 0;
      }
      .todo-dates {
        color: var(--primary-text-color);
        font-weight: 400;
        font-size: 0.74rem;
        margin-top: 1px;
      }
      .pill-btn.write {
        margin-top: 8px;
        background: var(--card-background-color, #fff);
        color: var(--lc-brand);
      }
      .pill-btn.write.on {
        background: var(--lc-brand);
        color: #fff;
      }
      .form {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .to-line,
      .note {
        font-size: 0.74rem;
        color: var(--secondary-text-color);
      }
      .days {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .day {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        border: 1px solid var(--divider-color);
        border-radius: 999px;
        padding: 3px 10px 3px 6px;
        font: inherit;
        font-size: 0.76rem;
        cursor: pointer;
        background: transparent;
        color: var(--secondary-text-color);
      }
      .day.on {
        border-color: var(--lc-brand);
        background: var(--lc-brand-bg);
        color: var(--primary-text-color);
      }
      .day ha-icon {
        --mdc-icon-size: 15px;
      }
      .day.on ha-icon {
        color: var(--lc-brand);
      }
      .day .lessons {
        color: var(--secondary-text-color);
      }
      .day .was-written {
        color: var(--lc-good);
      }
      textarea,
      .sig-input {
        font: inherit;
        font-size: 0.82rem;
        color: var(--primary-text-color);
        background: var(--lc-chip-bg);
        border: 1px solid var(--divider-color);
        border-radius: 8px;
        padding: 8px 10px;
        width: 100%;
        box-sizing: border-box;
        line-height: 1.4;
      }
      textarea {
        min-height: 56px;
        resize: vertical;
      }
      .preview {
        border-left: 3px solid var(--divider-color);
        padding: 2px 0 2px 10px;
        font-size: 0.74rem;
        line-height: 1.4;
        color: var(--secondary-text-color);
      }
      .preview-topic {
        font-weight: 600;
        color: var(--primary-text-color);
        margin-bottom: 2px;
      }
      .preview-text {
        white-space: pre-wrap;
        overflow-wrap: anywhere;
      }
      .form-actions {
        display: flex;
        justify-content: flex-end;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
      }
      .confirm-hint {
        font-size: 0.74rem;
        color: var(--lc-amber);
        margin-right: auto;
      }
      .form-error {
        font-size: 0.74rem;
        color: var(--lc-bad);
      }
      .pill-btn {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        border: 0;
        border-radius: 999px;
        padding: 5px 11px;
        font: inherit;
        font-size: 0.78rem;
        font-weight: 600;
        cursor: pointer;
        background: var(--lc-brand-bg);
        color: var(--lc-brand);
      }
      .pill-btn ha-icon {
        --mdc-icon-size: 15px;
      }
      .pill-btn.solid {
        background: var(--lc-brand);
        color: #fff;
      }
      .pill-btn.warn {
        background: var(--lc-amber);
        color: #fff;
      }
      .pill-btn.ghost {
        background: transparent;
        color: var(--secondary-text-color);
      }
      .pill-btn:disabled {
        opacity: 0.5;
        cursor: default;
      }
      .pill-btn:focus-visible,
      .day:focus-visible {
        outline: 2px solid var(--lc-brand);
        outline-offset: 2px;
      }
      .sent-bar {
        display: flex;
        align-items: center;
        gap: 6px;
        border-radius: 8px;
        padding: 3px 8px;
        font-size: 0.74rem;
        line-height: 1.3;
        background: var(--lc-good-bg);
        color: var(--lc-good);
      }
      .sent-bar ha-icon {
        --mdc-icon-size: 14px;
        flex: none;
      }
      .list {
        display: grid;
        gap: 10px;
      }
      .item {
        display: flex;
        gap: 10px;
      }
      .stripe {
        width: 3px;
        flex: none;
        border-radius: 2px;
        background: var(--lc-warn);
      }
      .item.accepted .stripe {
        background: var(--lc-good);
      }
      .item.rejected .stripe {
        background: var(--lc-bad);
      }
      .body {
        flex: 1;
        min-width: 0;
      }
      .row1 {
        align-items: center;
      }
      .pill {
        font-size: 0.66rem;
        font-weight: 700;
        border-radius: 999px;
        padding: 2px 8px;
        white-space: nowrap;
        flex: none;
        background: var(--lc-warn-bg);
        color: var(--lc-warn);
      }
      .pill.accepted {
        background: var(--lc-good-bg);
        color: var(--lc-good);
      }
      .pill.rejected {
        background: var(--lc-bad-bg);
        color: var(--lc-bad);
      }
      .item-text {
        overflow-wrap: anywhere;
      }
    `,
  ];
}

declare global {
  interface HTMLElementTagNameMap {
    "librus-justifications-card": LibrusJustificationsCard;
  }
}
