import { html, css, nothing, type PropertyValues, type TemplateResult } from "lit";
import { customElement, state } from "lit/decorators.js";
import type { LovelaceCardEditor } from "custom-card-helpers";
import type { LibrusCardConfig } from "./utils/types";
import { LibrusBaseCard } from "./utils/base-card";
import { librusCardEditor } from "./utils/card-editor";
import { librusTokens, librusSharedStyles } from "./utils/style-tokens";
import { subjectColorer } from "./utils/subject-colors";
import { activateOnKey, subjectDot } from "./utils/render-helpers";
import { formatDate, formatNumber, formatShortDate, numOrNull } from "./utils/format";
import { isoDate } from "./utils/calendar";
import { gradeNumber } from "./utils/grade-math";
import {
  activityDate,
  isEdited,
  notCounted,
  pointGradeEntries,
  pointTone,
  previousValue,
  textGradeEntries,
  type GradeLogEntry,
} from "./utils/grade-filters";
import { t, tCount, type TranslationKey } from "./utils/localize";
import type { SubjectEntity } from "./utils/entities";
import { gbsExpandStyles, gbsMonthsStyles } from "./utils/gbs-layout-styles";
import { monthIndex, periodMonths, type MonthCols } from "./utils/gbs-months";
import { monthLabel } from "./utils/months";

type View = "subjects" | "recent" | "final";
type Period = 1 | 2 | "year";
/** The look of the Subjects view: every grade as a chip, unfoldable subjects, a grid of months. */
type Layout = "list" | "expand" | "months";

const VIEWS: View[] = ["subjects", "recent", "final"];
const DEFAULT_MAX = 15;
/** Expandable subjects: grades shown before "Show all", and the count from which that button appears. */
const XP_FIRST = 8;
const XP_BUTTON_FROM = 10;
/** Expandable subjects: newest grades in a folded subject's row (3 when one is a point grade). */
const XP_PREVIEW = 4;

/** One grade of a subject, with its place in the subject's sorted year. */
interface Row {
  g: GradeLogEntry;
  /** Index in `Subj.rows`: stable across periods, so it keys the open grade. */
  i: number;
  period: 1 | 2;
}

type Kind = "classic" | "points" | "mixed" | "none";

/** What the card knows about one subject, whatever period is shown. */
interface Subj {
  entityId: string;
  subject: string;
  attrs: Record<string, unknown>;
  rows: Row[];
  kind: Kind;
  teacher?: string;
  /** A correction -> the grade it corrects, and back (see `pair`). */
  pairs: CorrectionPairs;
  hasData: boolean;
  /** Thresholds of a point-graded subject (grade = 1 + thresholds reached). */
  thresholds?: number[];
}

interface Model {
  subjects: Subj[];
  /** Last day of the first semester ("YYYY-MM-DD"), if the class sensor has it. */
  first?: string;
  /** First and last day of the school year, if the sensors have them (the month columns). */
  start?: string;
  end?: string;
  /** The semester that is running (or the last one), from the sensors. */
  current: 1 | 2;
  /** "forecast" lines apply to the first semester, or to the second/whole year. */
  forecastFor: 1 | 2;
  weighted: boolean;
}

/** A term / year grade pill of a subject's head. */
interface Fin {
  prop: boolean;
  label: string;
  value: string;
  title: string;
  aria: string;
}

/** A subject's average in the period: the 1-6 number and/or the share of points. */
interface Avg {
  avg: number | null;
  pct: number | null;
}

interface Open {
  id: string;
  kind: "grade" | "subject";
  idx?: number;
  /** value|date of the grade when it was opened - a changed grade closes the panel. */
  sig?: string;
  x: number;
}

const PERIOD_KEY: Record<string, TranslationKey> = {
  "1": "card.grades_by_subject.period_1",
  "2": "card.grades_by_subject.period_2",
  year: "card.grades_by_subject.period_year",
};

const MARK_MEANING: Record<string, TranslationKey> = {
  np: "card.grades_by_subject.mark_np",
  bz: "card.grades_by_subject.mark_bz",
  "+": "card.grades_by_subject.mark_plus",
  "-": "card.grades_by_subject.mark_minus",
};

/** "YYYY-MM-DD" part of a grade's date as a local date. */
function dayDate(iso: string): Date {
  return new Date(`${iso.slice(0, 10)}T00:00:00`);
}

/** The semester a grade belongs to: the integration's own field if it ever
 * sends one, else by the date against the end of the first semester. */
function periodOf(g: GradeLogEntry, first: string | undefined, current: 1 | 2): 1 | 2 {
  if (g.semester === 1 || g.semester === 2) return g.semester;
  const d = (g.date ?? "").slice(0, 10);
  if (!first || !d) return current;
  return d <= first ? 1 : 2;
}

/** A value that stands for a number of the 1-6 scale. */
function isNumeric(g: GradeLogEntry): boolean {
  return gradeNumber(g.value) !== undefined;
}

/** "+", "-", "np", "bz" ... - nothing to average. */
function isMark(g: GradeLogEntry): boolean {
  return !g.points && !g.text && !isNumeric(g);
}

function str(v: unknown): string | undefined {
  return typeof v === "string" && v.trim() !== "" ? v : undefined;
}

/** Pairs every correction with the grade it corrected (and back), when that
 * is unambiguous: same category and value, given earlier, the latest such
 * candidate, and no second candidate with the same date. */
interface CorrectionPairs {
  /** correction -> the grade it corrects */
  corrects: Map<GradeLogEntry, GradeLogEntry>;
  /** corrected grade -> its correction */
  correctedBy: Map<GradeLogEntry, GradeLogEntry>;
}

function pairCorrections(rows: Row[]): CorrectionPairs {
  const pairs: CorrectionPairs = { corrects: new Map(), correctedBy: new Map() };
  const taken = new Set<GradeLogEntry>();
  for (const { g } of rows) {
    if (!g.improves || !g.date) continue;
    const day = g.date.slice(0, 19);
    const candidates = rows
      .map((r) => r.g)
      .filter(
        (c) =>
          c.improved === true &&
          !taken.has(c) &&
          c.value === g.improves &&
          (c.category ?? "") === (g.category ?? "") &&
          !!c.date &&
          c.date.slice(0, 19) < day
      )
      .sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""));
    const best = candidates[candidates.length - 1];
    if (!best) continue;
    if (candidates.filter((c) => c.date === best.date).length > 1) continue;
    taken.add(best);
    pairs.corrects.set(g, best);
    pairs.correctedBy.set(best, g);
  }
  return pairs;
}

/**
 * Every grade of every subject, subject by subject - the "grade book" view
 * of the year. Three views (tabs): the subjects with all their grades as
 * chips (semester I / II / whole year, dates, tap a grade or a subject for
 * the details), the newest grades by day, and the term and final grades
 * with the averages in one table. Reads only the subject sensors' attributes
 * (grades, point grades, text grades, averages, term/final grades, forecast)
 * and the class/overall sensors for the semester split - no averages are
 * calculated here except the one in the Final view's last row.
 */
@customElement("librus-grades-by-subject-card")
export class LibrusGradesBySubjectCard extends LibrusBaseCard {
  @state() private _config?: LibrusCardConfig;
  @state() private _view: View = "subjects";
  @state() private _period?: Period;
  @state() private _dates = false;
  @state() private _open?: Open;
  @state() private _recentLimit = 0;
  /** Roving tab stop of every subject's row of grades (subject -> row index). */
  @state() private _rove: Record<string, number> = {};
  /** Unfolded subjects of the expand layout (entity ids). Always replaced, never mutated. */
  @state() private _expanded: ReadonlySet<string> = new Set();
  /** Unfolded subjects that show every grade instead of the newest few. */
  @state() private _showAll: ReadonlySet<string> = new Set();

  private _color: (subject?: string | null) => string | undefined = () => undefined;
  private _lastSubjectCount = 0;
  /** Where the focus goes after a render: a grade chip, or (idx -1) the subject's head. */
  private _focusAfter?: { id: string; idx: number };
  private _ro?: ResizeObserver;
  /** The aria-label of a grade chip, kept while the grade object and language stay the same. */
  private _labels = new WeakMap<GradeLogEntry, { key: string; label: string }>();

  public static getConfigElement(): LovelaceCardEditor {
    return librusCardEditor();
  }

  public static getStubConfig(): LibrusCardConfig {
    return { type: "custom:librus-grades-by-subject-card" };
  }

  public setConfig(config: LibrusCardConfig): void {
    this._config = config;
    this._configuredDeviceId = config.device_id;
    const views = this._views(config);
    this._view = config.default_view && views.includes(config.default_view) ? config.default_view : views[0];
    this._dates = !!config.show_dates;
    this._period = undefined;
    this._open = undefined;
    this._recentLimit = 0;
    this._expanded = new Set();
    this._showAll = new Set();
  }

  public connectedCallback(): void {
    super.connectedCallback();
    // The arrow of an open grade points at its chip: follow it when the card is resized.
    this._ro = new ResizeObserver(() => this._placeArrow());
    this._ro.observe(this);
  }

  public disconnectedCallback(): void {
    super.disconnectedCallback();
    this._ro?.disconnect();
    this._ro = undefined;
  }

  public getCardSize(): number {
    const n = this._lastSubjectCount || 7;
    if (this._layout === "months") return Math.max(4, Math.min(30, 3 + n * 2));
    return Math.max(4, Math.min(30, 2 + n * 2));
  }

  /** Only the Subjects view has layouts; anything unknown (a `grid` copied from the timetable) is the list. */
  private get _layout(): Layout {
    const l = this._config?.layout;
    return l === "expand" || l === "months" ? l : "list";
  }

  private _views(config: LibrusCardConfig | undefined): View[] {
    const wanted = Array.isArray(config?.views) ? config!.views!.filter((v) => VIEWS.includes(v)) : [];
    return wanted.length ? VIEWS.filter((v) => wanted.includes(v)) : VIEWS;
  }

  // ------------------------------------------------------------ model

  private _model(resolved: { deviceId: string; map: Record<string, string> }): Model {
    const hass = this.hass!;
    const { deviceId, map } = resolved;
    const config = this._config!;
    const entities = this._resolveAllByTranslationKey(deviceId, "subject_average").filter((s) => hass.states[s.entityId]);
    const cls = map.school_class ? hass.states[map.school_class] : undefined;
    const overall = map.overall_average ? hass.states[map.overall_average] : undefined;
    const forecast = map.grade_forecast ? hass.states[map.grade_forecast] : undefined;
    return this._memo(
      "gbs:model",
      [config, cls, overall, forecast, new Date().toDateString(), ...entities.map((s) => hass.states[s.entityId])],
      () => {
        const summary = overall?.attributes.semester_summary as
          | { current?: number; semesters?: Record<string, { start?: string; end?: string }> }
          | undefined;
        const first =
          str(cls?.attributes.first_semester_end) ?? str(summary?.semesters?.["1"]?.end) ?? undefined;
        const start = str(cls?.attributes.school_year_start) ?? str(summary?.semesters?.["1"]?.start) ?? undefined;
        const end = str(cls?.attributes.school_year_end) ?? str(summary?.semesters?.["2"]?.end) ?? undefined;
        const today = isoDate(new Date());
        const basis = forecast?.attributes.basis;
        const fromCalendar: 1 | 2 = first && today > first ? 2 : 1;
        const current: 1 | 2 =
          summary?.current === 1 || summary?.current === 2
            ? summary.current
            : basis === "semester_1"
              ? 1
              : basis === "school_year"
                ? 2
                : fromCalendar;
        const forecastFor: 1 | 2 = basis === "semester_1" ? 1 : basis === "school_year" ? 2 : current;
        return {
          subjects: entities.map((s) => this._subject(s, first, current)),
          first,
          start,
          end,
          current,
          forecastFor,
          weighted: overall?.attributes.average_mode !== "arithmetic",
        };
      }
    );
  }

  private _subject(s: SubjectEntity, first: string | undefined, current: 1 | 2): Subj {
    const st = this.hass!.states[s.entityId];
    const attrs = (st?.attributes ?? {}) as Record<string, unknown>;
    const raw: GradeLogEntry[] = [
      ...((Array.isArray(attrs.grades) ? (attrs.grades as GradeLogEntry[]) : []).map((g) => ({
        ...g,
        comments: g.comments ?? [],
      })) as GradeLogEntry[]),
      ...pointGradeEntries(attrs),
      ...textGradeEntries(attrs),
    ];
    // Grades arrive newest first: for the same date the later index was given earlier.
    const sorted = raw
      .map((g, n) => ({ g, n }))
      .sort((a, b) => {
        if (!a.g.date && !b.g.date) return b.n - a.n;
        if (!a.g.date) return 1;
        if (!b.g.date) return -1;
        return a.g.date.slice(0, 19).localeCompare(b.g.date.slice(0, 19)) || b.n - a.n;
      });
    const rows: Row[] = sorted.map(({ g }, i) => ({ g, i, period: periodOf(g, first, current) }));
    const hasPoints = rows.some((r) => r.g.points);
    const hasClassic = rows.some((r) => !r.g.points && !r.g.text && isNumeric(r.g) && !notCounted(r.g));
    const kind: Kind = hasPoints && hasClassic ? "mixed" : hasPoints ? "points" : rows.length ? "classic" : "none";
    const hasTerm = ["semester_grade", "proposed_semester_grade", "final_grade", "proposed_final_grade"].some((k) =>
      str(attrs[k])
    );
    const thresholds = Array.isArray(attrs.point_thresholds)
      ? (attrs.point_thresholds as unknown[]).map(numOrNull).filter((n): n is number => n !== null)
      : undefined;
    return {
      entityId: s.entityId,
      subject: s.subject,
      attrs,
      rows,
      kind,
      teacher: rows.map((r) => r.g.teacher).find((x) => !!x) ?? undefined,
      pairs: pairCorrections(rows),
      hasData: st?.state !== "unavailable" && (rows.length > 0 || hasTerm),
      thresholds: thresholds?.length ? thresholds : undefined,
    };
  }

  // ------------------------------------------------------------ period & numbers

  private _periodNow(model: Model): Period {
    if (!model.first) return "year";
    if (this._period !== undefined) return this._period;
    const cfg = this._config?.semester;
    if (cfg === "1") return 1;
    if (cfg === "2") return 2;
    if (cfg === "year") return "year";
    return model.current;
  }

  private _inPeriod(row: Row, period: Period): boolean {
    return period === "year" || row.period === period;
  }

  /** The subject's average in the period: the number (1-6) and/or the share of points. */
  private _average(s: Subj, period: Period, overall?: Record<string, unknown>): Avg {
    const a = s.attrs;
    let avg: number | null = null;
    if (s.kind !== "points") {
      if (period === "year") {
        avg = numOrNull(this.hass?.states[s.entityId]?.state);
        if (avg === null) {
          const arithmetic = overall?.average_mode === "arithmetic";
          avg = numOrNull(arithmetic ? a.average_arithmetic : a.average_weighted);
        }
      } else {
        avg = numOrNull(a[`average_semester_${period}`]);
      }
    }
    let pct: number | null = null;
    if (s.kind === "points" || s.kind === "mixed") {
      pct = numOrNull(a[period === "year" ? "points_percentage" : `points_percentage_semester_${period}`]);
    }
    return { avg, pct };
  }

  private _two(v: number): string {
    return formatNumber(v, this.hass!.language, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  private _overallAverage(map: Record<string, string>, period: Period): number | null {
    const o = map.overall_average ? this.hass!.states[map.overall_average] : undefined;
    if (!o) return null;
    if (period === 1) return numOrNull(o.attributes.average_semester_1);
    if (period === 2) return numOrNull(o.attributes.average_semester_2);
    return numOrNull(o.state);
  }

  /** A subject's standing on the 1-6 grade scale, so a subject graded in
   * points can be ranked among the others: its percentage goes through the
   * subject's own point thresholds (the minimum % for a 2, 3, 4, 5 and 6),
   * linearly between them - 74% with thresholds 70 and 90 is about 4.2.
   * Without thresholds the percentage maps onto 1-6 directly. */
  private _gradeScale(s: Subj, period: Period, overall?: Record<string, unknown>): number | null {
    const { avg, pct } = this._average(s, period, overall);
    if (avg !== null) return avg;
    if (pct === null) return null;
    const raw = s.attrs.point_thresholds;
    const th = Array.isArray(raw) ? raw.map(numOrNull).filter((n): n is number => n !== null) : [];
    if (th.length >= 5 && th[0] > 0) {
      if (pct < th[0]) return 1 + Math.max(0, pct) / th[0];
      for (let i = 0; i < th.length - 1; i++) {
        if (pct < th[i + 1]) return 2 + i + (pct - th[i]) / (th[i + 1] - th[i] || 1);
      }
      return 1 + th.length;
    }
    return 1 + (Math.min(100, Math.max(0, pct)) / 100) * 5;
  }

  /** Order of the subjects (the `subject_sort` option). */
  private _sorted(model: Model, period: Period, overall?: Record<string, unknown>): Subj[] {
    const lang = this.hass!.language;
    const byName = (a: Subj, b: Subj): number => a.subject.localeCompare(b.subject, lang);
    const sort = this._config?.subject_sort ?? "name";
    const list = [...model.subjects];
    if (sort === "average" || sort === "average_asc") {
      // Weakest first (average_asc) or best first (average); subjects with
      // no average yet go last either way.
      const dir = sort === "average_asc" ? 1 : -1;
      return list.sort((a, b) => {
        const ka = this._gradeScale(a, period, overall);
        const kb = this._gradeScale(b, period, overall);
        if (ka === null || kb === null) return ka === kb ? byName(a, b) : ka === null ? 1 : -1;
        return dir * (ka - kb) || byName(a, b);
      });
    }
    if (sort === "recent") {
      const key = (s: Subj): string =>
        s.rows
          .filter((r) => this._inPeriod(r, period))
          .map((r) => activityDate(r.g) ?? "")
          .sort()
          .pop() ?? "";
      return list.sort((a, b) => {
        const ka = key(a);
        const kb = key(b);
        if (!ka || !kb) return ka === kb ? byName(a, b) : !ka ? 1 : -1;
        return kb.localeCompare(ka) || byName(a, b);
      });
    }
    return list.sort(byName);
  }

  private _visible(list: Subj[]): Subj[] {
    return this._config?.show_empty ? list : list.filter((s) => s.hasData);
  }

  // ------------------------------------------------------------ render

  protected render(): TemplateResult | typeof nothing {
    if (!this._config || !this.hass) return nothing;
    this._syncTheme();

    const resolved = this._resolveEntities();
    if ("error" in resolved) return resolved.error;
    const hass = this.hass;
    this._color = subjectColorer(hass, resolved.deviceId, this._config);
    const icon = "mdi:book-education-outline";
    const title = this._config.title ?? t(hass, "card.grades_by_subject.title");

    const model = this._model(resolved);
    const overallState = resolved.map.overall_average ? hass.states[resolved.map.overall_average] : undefined;
    const overall = overallState?.attributes as Record<string, unknown> | undefined;
    const period = this._periodNow(model);
    const views = this._views(this._config);
    const view = views.includes(this._view) ? this._view : views[0];
    const shown = this._visible(this._sorted(model, period, overall));
    this._lastSubjectCount = shown.length;
    if (shown.length === 0) return this._message(icon, title, t(hass, "card.grades.empty"));

    const stat = view === "final" ? undefined : this._overallAverage(resolved.map, period);
    const subtitle =
      view === "final"
        ? t(hass, "card.grades_by_subject.subtitle_final")
        : view === "recent"
          ? t(hass, "card.grades_by_subject.subtitle_recent", { period: t(hass, PERIOD_KEY[String(period)]) })
          : t(hass, "card.grades_by_subject.subtitle_subjects", {
              period: t(hass, PERIOD_KEY[String(period)]),
              subjects: tCount(hass, shown.length, "card.grades_by_subject.subjects"),
            });

    const body =
      view === "subjects"
        ? this._subjectsView(model, shown, period, overall)
        : view === "recent"
          ? this._recentView(model, shown, period)
          : this._finalView(model, shown, resolved.map, overall);
    // Expandable subjects widen their open block by 8 px on both sides: the scrolling box
    // has to leave room for that (`xscroll`), or the block's background would be clipped.
    const scrollCls = view === "subjects" && this._layout === "expand" ? "scroll-list xscroll" : "scroll-list";
    const scroll = this._config.list_height ? html`<div class=${scrollCls}>${body.main}</div>` : body.main;

    return html`
      <ha-card class="static gbs" @keydown=${this._onCardKey}>
        <div class="header">
          <div class="icon-badge"><ha-icon icon=${icon}></ha-icon></div>
          <div class="title-block">
            <div class="title">${title}</div>
            <div class="subtitle">${subtitle}</div>
          </div>
          ${view !== "final" ? this._headStat(stat, model.weighted) : nothing}
        </div>
        ${views.length > 1 ? this._tabs(views, view, title) : nothing}
        ${this._filters(model, view, period)}
        <div id="gbs-panel" role=${views.length > 1 ? "tabpanel" : "group"} aria-label=${title} class="view">
          ${scroll}
        </div>
        ${body.foot}
        <div class="sr" role="status" aria-live="polite">${this._announce(model)}</div>
      </ha-card>
    `;
  }

  private _headStat(value: number | null | undefined, weighted: boolean): TemplateResult {
    const hass = this.hass!;
    return html`
      <div class="head-stat">
        <div class="stat-value">${value === null || value === undefined ? "–" : this._two(value)}</div>
        <div class="stat-label">
          <span class="lw">${t(hass, weighted ? "card.semester.weighted" : "card.semester.arithmetic")}</span
          ><span class="ln">${t(hass, "card.semester.arithmetic")}</span>
        </div>
      </div>
    `;
  }

  private _tabs(views: View[], view: View, title: string): TemplateResult {
    const hass = this.hass!;
    return html`
      <div class="tabs" role="tablist" aria-label=${title} @keydown=${this._onTabKey}>
        ${views.map(
          (v) => html`
            <button
              type="button"
              class="tab"
              role="tab"
              id="gbs-tab-${v}"
              aria-selected=${view === v ? "true" : "false"}
              aria-controls="gbs-panel"
              tabindex=${view === v ? 0 : -1}
              @click=${() => this._setView(v)}
            >
              ${t(hass, `card.grades_by_subject.view_${v}` as TranslationKey)}
            </button>
          `
        )}
      </div>
    `;
  }

  private _filters(model: Model, view: View, period: Period): TemplateResult | typeof nothing {
    if (view === "final") return nothing;
    const hass = this.hass!;
    const periods: Period[] = model.first ? [1, 2, "year"] : [];
    const dates = view === "subjects" && this._layout === "list";
    if (!periods.length && !dates) return nothing;
    return html`
      <div class="filters">
        ${periods.length
          ? html`<span class="fgroup" role="group" aria-label=${t(hass, "card.grades_by_subject.period_group")}>
              ${periods.map(
                (p) => html`<button
                  type="button"
                  class="fchip ${period === p ? "on" : ""}"
                  aria-pressed=${period === p ? "true" : "false"}
                  @click=${() => this._setPeriod(p)}
                >
                  ${t(hass, PERIOD_KEY[String(p)])}
                </button>`
              )}
            </span>`
          : nothing}
        <span class="sp"></span>
        ${dates
          ? html`<button
              type="button"
              class="fchip ${this._dates ? "on" : ""}"
              aria-pressed=${this._dates ? "true" : "false"}
              @click=${this._toggleDates}
            >
              ${t(hass, "card.grades_by_subject.dates")}
            </button>`
          : nothing}
      </div>
    `;
  }

  // ------------------------------------------------------------ state changes

  private _setView(v: View): void {
    this._view = v;
    this._open = undefined;
    this._recentLimit = 0;
  }

  private _setPeriod(p: Period): void {
    this._period = p;
    this._open = undefined;
    this._recentLimit = 0;
    this._showAll = new Set();
  }

  private _toggleDates = (): void => {
    this._dates = !this._dates;
    this._open = undefined;
  };

  private _onTabKey = (ev: KeyboardEvent): void => {
    const views = this._views(this._config);
    const at = views.indexOf(this._view);
    let next = at;
    if (ev.key === "ArrowRight") next = (at + 1) % views.length;
    else if (ev.key === "ArrowLeft") next = (at - 1 + views.length) % views.length;
    else if (ev.key === "Home") next = 0;
    else if (ev.key === "End") next = views.length - 1;
    else return;
    ev.preventDefault();
    this._setView(views[next]);
    void this.updateComplete.then(() =>
      (this.renderRoot.querySelector(`#gbs-tab-${views[next]}`) as HTMLElement | null)?.focus()
    );
  };

  private _onCardKey = (ev: KeyboardEvent): void => {
    if (ev.key !== "Escape") return;
    if (this._open) {
      this._close(true);
      return;
    }
    // Expandable subjects: a second Escape folds the subject the focus is in (its body).
    if (this._layout !== "expand") return;
    // Only from inside the body (a grade row, the "show all" button): Escape on the head
    // (or in some other field of the card) must not fold the subject by accident.
    const target = ev.target as HTMLElement | null;
    if (!target?.closest(".xbody")) return;
    const id = target.closest<HTMLElement>(".xrow")?.dataset.sid;
    if (!id || !this._expanded.has(id)) return;
    this._fold(id);
    this._focusAfter = { id, idx: -1 };
  };

  private _close(refocus: boolean): void {
    const open = this._open;
    if (!open) return;
    if (refocus) {
      if (open.kind === "grade" && open.idx !== undefined) this._focusAfter = { id: open.id, idx: open.idx };
      else if (open.kind === "subject") this._focusAfter = { id: open.id, idx: -1 };
    }
    this._open = undefined;
  }

  protected updated(changed: PropertyValues): void {
    super.updated(changed);
    this._placeArrow();
    const focus = this._focusAfter;
    if (!focus) return;
    this._focusAfter = undefined;
    (focus.idx < 0 ? this._headButton(focus.id) : this._chipButton(focus.id, focus.idx))?.focus();
  }

  /** Puts the arrow of the open grade's box under the middle of its chip. */
  private _placeArrow(): void {
    const root = this.renderRoot;
    if (!root) return;
    // Chip and box share one positioned ancestor (the subject's row); in the list the
    // box starts at its left edge (offsetLeft 0), in the other layouts it is indented.
    const chip = root.querySelector<HTMLElement>(".gc.sel, .grow.sel .grade-chip");
    const box = root.querySelector<HTMLElement>(".explain.grade");
    if (chip && box && chip.offsetParent === box.offsetParent) {
      box.style.setProperty("--x", `${chip.offsetLeft - box.offsetLeft + chip.offsetWidth / 2}px`);
    }
  }

  private _headButton(id: string): HTMLElement | null {
    for (const el of this.renderRoot.querySelectorAll<HTMLElement>(".shead, .xhead")) {
      if (el.dataset.sid === id) return el;
    }
    return null;
  }

  /** What the live region says when a box opens (the box itself is a region after the chip row). */
  private _announce(model: Model): string {
    const open = this._open;
    if (!open) return "";
    const s = model.subjects.find((x) => x.entityId === open.id);
    if (!s) return "";
    if (open.kind === "subject") return t(this.hass, "card.grades_by_subject.aria_subject_detail", { subject: s.subject });
    const g = s.rows.find((r) => r.i === open.idx)?.g;
    return g ? t(this.hass, "card.grades_by_subject.aria_detail", { value: this._label(g), subject: s.subject }) : "";
  }

  private _chipButton(id: string, idx: number): HTMLElement | null {
    for (const el of this.renderRoot.querySelectorAll<HTMLElement>(".gc, .grow")) {
      if (el.dataset.sid === id && el.dataset.i === String(idx)) return el;
    }
    return null;
  }

  private _toggleGrade(ev: Event, s: Subj, row: Row): void {
    const same = this._open?.kind === "grade" && this._open.id === s.entityId && this._open.idx === row.i;
    this._rove = { ...this._rove, [s.entityId]: row.i };
    if (same) {
      this._open = undefined;
      return;
    }
    const btn = ev.currentTarget as HTMLElement;
    this._open = {
      id: s.entityId,
      kind: "grade",
      idx: row.i,
      sig: `${row.g.value}|${row.g.date ?? ""}`,
      x: btn.offsetLeft + btn.offsetWidth / 2,
    };
  }

  private _toggleSubject(s: Subj): void {
    this._open =
      this._open?.kind === "subject" && this._open.id === s.entityId
        ? undefined
        : { id: s.entityId, kind: "subject", x: 4 };
  }

  /** Arrow keys, Home and End walk along one subject's row of grades. */
  private _onGradesKey(ev: KeyboardEvent, s: Subj, rows: Row[]): void {
    const keys = ["ArrowRight", "ArrowLeft", "Home", "End"];
    if (!keys.includes(ev.key)) return;
    const from = (ev.target as HTMLElement).closest<HTMLElement>(".gc");
    if (!from) return;
    const at = rows.findIndex((r) => String(r.i) === from.dataset.i);
    if (at < 0) return;
    const to =
      ev.key === "Home" ? 0 : ev.key === "End" ? rows.length - 1 : Math.max(0, Math.min(rows.length - 1, at + (ev.key === "ArrowRight" ? 1 : -1)));
    ev.preventDefault();
    this._rove = { ...this._rove, [s.entityId]: rows[to].i };
    this._chipButton(s.entityId, rows[to].i)?.focus();
  }

  // ------------------------------------------------------------ chips

  private _pointGrade(s: Subj, g: GradeLogEntry): string {
    const pct = g.percentage;
    if (pct === null || pct === undefined) return "";
    if (s.thresholds) {
      const grade = 1 + s.thresholds.filter((x) => pct >= x).length;
      return grade < 2 ? "pt-bad" : grade >= 5 ? "pt-good" : "";
    }
    return pointTone(pct);
  }

  /** The chip's text. A point grade is built from the numbers, so it follows the user's number format. */
  private _val(g: GradeLogEntry): string {
    if (g.points && typeof g.earned === "number" && typeof g.max === "number" && g.max) {
      const f = (n: number): string => formatNumber(n, this.hass!.language, { maximumFractionDigits: 1 });
      return `${f(g.earned)}/${f(g.max)}`;
    }
    return g.value;
  }

  /** How a grade is named when read out: a descriptive grade has no value to say. */
  private _label(g: GradeLogEntry): string {
    return g.text ? t(this.hass, "card.grades_by_subject.aria_descriptive") : this._val(g);
  }

  /** Whether the grade's weight means anything: it counts to the average and is a
   * 1-6 grade or points (not a marker like "+" or "np", not a descriptive grade). */
  private _weighs(g: GradeLogEntry): boolean {
    return !notCounted(g) && !g.text && (!!g.points || isNumeric(g));
  }

  private _weightText(g: GradeLogEntry): string | undefined {
    if (typeof g.weight !== "number" || !Number.isFinite(g.weight)) return undefined;
    return formatNumber(g.weight, this.hass!.language, { maximumFractionDigits: 1 });
  }

  /** The grade as a chip. `plain` leaves out the weight digit (detail panel, Latest).
   * `compact` makes a point grade just its percentage ("83%"). */
  private _chip(s: Subj, g: GradeLogEntry, plain = false, compact = false): TemplateResult {
    const counted = !notCounted(g);
    const weightText = this._weightText(g);
    const showWeight =
      !plain &&
      !this._config?.hide_weights &&
      this._weighs(g) &&
      typeof g.weight === "number" &&
      g.weight > 1 &&
      !!weightText;
    const classes = [
      "grade-chip",
      g.points ? `points ${this._pointGrade(s, g)}` : "",
      isMark(g) ? "mark" : "",
      !counted ? "nocount" : "",
      showWeight ? "hasw" : "",
      g.improves ? "fix" : "",
      g.improved ? "improved" : "",
      isEdited(g) ? "edited" : "",
      g.text ? "descriptive" : "",
    ]
      .filter(Boolean)
      .join(" ");
    const pct = g.points && g.percentage !== null && g.percentage !== undefined ? Math.round(g.percentage) : undefined;
    if (compact && g.points && pct === undefined) {
      // A point grade without a percentage: just the points earned ("8"); "8/10" is in the details.
      const earned = this._val(g).split("/")[0].trim();
      return html`<span class=${classes}><span class="pv">${earned}</span>${!counted ? html`<sup>*</sup>` : nothing}</span>`;
    }
    if (compact && pct !== undefined) {
      return html`<span class=${classes}><span class="pv">${pct}<span class="pc">%</span></span>${!counted ? html`<sup>*</sup>` : nothing}</span>`;
    }
    return html`<span class=${classes}
      >${this._val(g)}${pct !== undefined ? html`<small>${pct}%</small>` : nothing}${!counted ? html`<sup>*</sup>` : nothing}${showWeight
        ? html`<i class="w ${weightText!.length > 2 ? "w-long" : ""}">${weightText}</i>`
        : nothing}</span
    >`;
  }

  private _chipLabel(s: Subj, g: GradeLogEntry, secondSemesterStart: boolean): string {
    const lang = this.hass!.language;
    const key = `${lang}|${s.subject}|${secondSemesterStart ? 1 : 0}`;
    const cached = this._labels.get(g);
    if (cached?.key === key) return cached.label;
    const hass = this.hass!;
    const date = g.date ? formatDate(dayDate(g.date), lang, { day: "numeric", month: "long", year: "numeric" }) : t(hass, "card.grades_by_subject.no_date");
    const parts = [
      t(hass, g.text ? "card.grades_by_subject.aria_chip_text" : "card.grades_by_subject.aria_chip", {
        subject: s.subject,
        value: this._val(g),
        category: g.category ?? t(hass, "card.grades_by_subject.grade_default"),
        date,
      }),
    ];
    const weight = this._weightText(g);
    if (weight && this._weighs(g) && typeof g.weight === "number" && g.weight > 1) parts.push(t(hass, "card.grades_by_subject.aria_weight", { n: weight }));
    if (notCounted(g)) parts.push(t(hass, "card.grades_by_subject.aria_not_counted"));
    if (g.improves) parts.push(t(hass, "card.grades_by_subject.aria_fix", { value: g.improves }));
    if (g.improved) parts.push(t(hass, "card.grades_by_subject.aria_improved"));
    if (isEdited(g)) {
      const prev = previousValue(g);
      parts.push(prev !== undefined ? t(hass, "card.grades_by_subject.aria_edited_from", { value: prev }) : t(hass, "card.grades_by_subject.aria_edited"));
    }
    if (g.points && g.percentage !== null && g.percentage !== undefined) {
      parts.push(t(hass, "card.grades_by_subject.aria_points", { pct: Math.round(g.percentage) }));
    }
    if (secondSemesterStart) parts.push(t(hass, "card.grades_by_subject.second_semester"));
    const label = parts.join(", ");
    this._labels.set(g, { key, label });
    return label;
  }

  // ------------------------------------------------------------ view: subjects

  /** The term / year grade pills of a subject for the period (the proposed ones are dashed). */
  private _fins(s: Subj, period: Period): Fin[] {
    const hass = this.hass!;
    const a = s.attrs;
    const term = str(a.semester_grade);
    const propTerm = str(a.proposed_semester_grade);
    const fin = str(a.final_grade);
    const propFin = str(a.proposed_final_grade);
    const L = (k: string, vars?: Record<string, string | number>): string =>
      t(hass, `card.grades_by_subject.${k}` as TranslationKey, vars);
    const out: Fin[] = [];
    const termPill = (): void => {
      if (term) out.push({ prop: false, label: L("semester_grade"), value: term, title: "", aria: L("aria_term", { value: term }) });
      else if (propTerm) out.push({ prop: true, label: L("proposed"), value: propTerm, title: L("proposed_semester"), aria: `${L("proposed_semester")}: ${propTerm}` });
    };
    const finalPill = (): void => {
      if (fin) out.push({ prop: false, label: L("final_grade"), value: fin, title: "", aria: L("aria_final", { value: fin }) });
      else if (propFin) out.push({ prop: true, label: L("proposed"), value: propFin, title: L("proposed_final"), aria: `${L("proposed_final")}: ${propFin}` });
    };
    if (period === 1) termPill();
    else if (period === 2) finalPill();
    else {
      termPill();
      finalPill();
    }
    return out;
  }

  private _finsHtml(fins: Fin[]): TemplateResult[] {
    return fins.map(
      (f) => html`<span class="fin ${f.prop ? "prop" : ""}" title=${f.title}
        ><span class="l">${f.label}</span><span class="v">${f.value}</span></span
      >`
    );
  }

  private _avgBlock({ avg, pct }: Avg): TemplateResult {
    if (avg === null && pct === null) return html`<div class="avg none"><b>–</b></div>`;
    if (avg !== null) {
      return html`<div class="avg"><b>${this._two(avg)}</b>${pct !== null ? html`<small>${Math.round(pct)}%</small>` : nothing}</div>`;
    }
    return html`<div class="avg"><b>${Math.round(pct!)}%</b></div>`;
  }

  private _subjectsView(
    model: Model,
    shown: Subj[],
    period: Period,
    overall?: Record<string, unknown>
  ): { main: TemplateResult; foot: TemplateResult | typeof nothing } {
    const hass = this.hass!;
    const names = new Map<string, number>();
    for (const s of shown) names.set(s.subject, (names.get(s.subject) ?? 0) + 1);
    const layout = this._layout;
    let any = false;
    const used = new Set<string>();
    // ---- view: subjects (months): the columns are the same for every subject
    const cols = layout === "months" ? this._monthCols(model, shown, period) : undefined;
    const rowsHtml = shown.map((s, n) => {
      const rows = s.rows.filter((r) => this._inPeriod(r, period));
      if (rows.length) any = true;
      const fins = this._fins(s, period);
      if (fins.some((f) => f.prop)) used.add("prop");
      const average = this._average(s, period, overall);
      const showTeacher = (names.get(s.subject) ?? 0) > 1;
      // ---- view: subjects (expand): one folded line per subject, see _expandRow
      if (layout === "expand") return this._expandRow(model, s, rows, period, average, fins, showTeacher, n, used);
      for (const r of rows) this._legendUse(r.g, used, layout === "list");
      return this._subjectRow(model, s, rows, period, average, fins, showTeacher, cols);
    });
    const cls =
      layout === "expand"
        ? "subjects xp"
        : layout === "months"
          ? `subjects bymonth ${period === "year" ? "y" : ""}`
          : null;
    return {
      main: html`
        ${any ? nothing : html`<div class="empty-line top">${t(hass, "card.grades_by_subject.empty_period_all")}</div>`}
        ${cls === null
          ? html`<div class="subjects ${this._dates ? "dates" : ""}">${rowsHtml}</div>`
          : html`<div class=${cls} style=${cols ? `--n:${cols.months.length}` : nothing}>
              ${cols && any ? this._monthHead(cols) : nothing}${rowsHtml}
            </div>`}
      `,
      foot: this._legend(used),
    };
  }

  /** `weights`: whether chips carry the weight digit (only the list's do). */
  private _legendUse(g: GradeLogEntry, used: Set<string>, weights = true): void {
    if (weights && !this._config?.hide_weights && this._weighs(g) && typeof g.weight === "number" && g.weight > 1) used.add("weight");
    if (g.improves) used.add("fix");
    if (g.improved) used.add("improved");
    if (isEdited(g)) used.add("edited");
    if (notCounted(g)) used.add("nocount");
    if (isMark(g) && !notCounted(g)) used.add("mark");
  }

  private _legend(used: Set<string>): TemplateResult | typeof nothing {
    if (!used.size) return nothing;
    const hass = this.hass!;
    const L = (k: string): string => t(hass, `card.grades_by_subject.${k}` as TranslationKey);
    return html`
      <div class="legend">
        ${used.has("weight") ? html`<span><span class="grade-chip hasw">4<i class="w">3</i></span>${L("lg_weight")}</span>` : nothing}
        ${used.has("fix") ? html`<span><span class="grade-chip fix">4</span>${L("lg_fix")}</span>` : nothing}
        ${used.has("improved") ? html`<span><span class="grade-chip improved">2</span>${L("lg_improved")}</span>` : nothing}
        ${used.has("edited") ? html`<span><span class="grade-chip edited">3</span>${L("lg_edited")}</span>` : nothing}
        ${used.has("nocount") ? html`<span><span class="grade-chip nocount">np<sup>*</sup></span>${L("lg_nocount")}</span>` : nothing}
        ${used.has("mark") ? html`<span><span class="grade-chip mark">+</span>${L("lg_mark")}</span>` : nothing}
        ${used.has("prop")
          ? html`<span><span class="fin prop"><span class="l">${L("proposed")}</span><span class="v">5</span></span>${L("lg_proposed")}</span>`
          : nothing}
      </div>
    `;
  }

  /** The pieces of a subject's head, shared by the layouts: name, term pills, average. */
  private _headParts(
    s: Subj,
    average: Avg,
    fins: Fin[],
    showTeacher: boolean
  ): { name: TemplateResult; fins: TemplateResult; avg: TemplateResult } {
    return {
      name: html`<div class="sname">
        ${subjectDot(this._color(s.subject))}${s.subject}${showTeacher && s.teacher ? html`<span class="tname">${s.teacher}</span>` : nothing}
      </div>`,
      fins: html`<div class="fins">${this._finsHtml(fins)}</div>`,
      avg: this._avgBlock(average),
    };
  }

  /** What a screen reader says for a subject's head: name, average, term / final grades. */
  private _ariaHead(s: Subj, { avg, pct }: Avg, fins: Fin[]): string {
    const ariaAvg = avg !== null ? this._two(avg) : pct !== null ? `${Math.round(pct)}%` : "–";
    return [t(this.hass, "card.grades_by_subject.aria_subject", { subject: s.subject, avg: ariaAvg }), ...fins.map((f) => f.aria)].join(", ");
  }

  private _subjectRow(
    model: Model,
    s: Subj,
    rows: Row[],
    period: Period,
    average: Avg,
    fins: Fin[],
    showTeacher: boolean,
    cols?: MonthCols
  ): TemplateResult {
    const hass = this.hass!;
    const open = this._open?.id === s.entityId ? this._open : undefined;
    const openRow =
      open?.kind === "grade"
        ? s.rows.find((r) => r.i === open.idx && `${r.g.value}|${r.g.date ?? ""}` === open.sig && this._inPeriod(r, period))
        : undefined;
    const subjectOpen = open?.kind === "subject";
    const ariaHead = this._ariaHead(s, average, fins);
    const head = this._headParts(s, average, fins, showTeacher);
    const stop = rows.find((r) => r.i === this._rove[s.entityId])?.i ?? rows[0]?.i;
    const firstSecond = period === "year" ? rows.findIndex((r) => r.period === 2) : -1;
    const hasFirst = rows.some((r) => r.period === 1);
    return html`
      <section class="srow">
        <div
          class="shead"
          role="button"
          tabindex="0"
          data-sid=${s.entityId}
          aria-expanded=${subjectOpen ? "true" : "false"}
          aria-controls=${subjectOpen ? "gbs-detail" : nothing}
          aria-label=${ariaHead}
          @click=${() => this._toggleSubject(s)}
          @keydown=${activateOnKey(() => this._toggleSubject(s))}
        >
          ${head.name}${head.fins}${head.avg}
        </div>
        ${rows.length && cols
          ? this._monthStrip(s, rows, cols, openRow, stop, firstSecond, hasFirst)
          : rows.length
          ? html`<div
              class="grades"
              role="group"
              aria-label=${t(hass, "card.grades_by_subject.aria_grades", { subject: s.subject })}
              @keydown=${(ev: KeyboardEvent) => this._onGradesKey(ev, s, rows)}
            >
              ${rows.map((r, n) => {
                const secondStart = n === firstSecond && hasFirst;
                const selected = openRow === r;
                return html`${secondStart ? html`<span class="sep" aria-hidden="true"></span>` : nothing}<button
                    type="button"
                    class="gc ${selected ? "sel" : ""}"
                    data-sid=${s.entityId}
                    data-i=${r.i}
                    tabindex=${r.i === stop ? 0 : -1}
                    aria-expanded=${selected ? "true" : "false"}
                    aria-controls=${selected ? "gbs-detail" : nothing}
                    aria-label=${this._chipLabel(s, r.g, secondStart)}
                    @click=${(ev: Event) => this._toggleGrade(ev, s, r)}
                  >
                    ${this._chip(s, r.g)}${this._dates
                      ? html`<span class="gd" aria-hidden="true">${r.g.date ? formatDate(dayDate(r.g.date), hass.language, { day: "2-digit", month: "2-digit" }) : ""}</span>`
                      : nothing}
                  </button>`;
              })}
            </div>`
          : html`<div class="empty-line">${t(hass, s.rows.length || s.hasData ? "card.grades_by_subject.empty_period" : "card.grades_by_subject.empty_subject")}</div>`}
        ${openRow ? this._gradeDetail(s, openRow.g, open!.x, model.weighted) : nothing}
        ${subjectOpen ? this._subjectDetail(model, s, rows, period) : nothing}
      </section>
    `;
  }

  // ---- view: subjects (months)

  /** The month columns of the period: every subject gets the same ones. */
  private _monthCols(model: Model, shown: Subj[], period: Period): MonthCols {
    const used = new Set<string>();
    for (const s of shown) {
      for (const r of s.rows) if (r.g.date && this._inPeriod(r, period)) used.add(r.g.date.slice(0, 7));
    }
    const today = isoDate(new Date());
    const cols = periodMonths({ start: model.start, end: model.end, first: model.first, period, today, used });
    return cols.months.length ? cols : { ...cols, months: [cols.now], split: -1 };
  }

  /** The month names above the subjects (decorative: every chip says its full date). */
  private _monthHead(cols: MonthCols): TemplateResult {
    const lang = this.hass!.language;
    return html`<div class="mhead" aria-hidden="true">
      ${cols.months.map(
        (m, i) =>
          html`<div class="mh ${m === cols.now ? "now" : ""} ${m > cols.now ? "future" : ""} ${i === cols.split ? "split" : ""}"
            ><span>${monthLabel(m, lang)}</span></div
          >`
      )}
    </div>`;
  }

  /** A subject's grades, each in the month it was given. The chips are the same buttons as in
   * the list (one tab stop, arrow keys walk over all of them in date order). */
  private _monthStrip(
    s: Subj,
    rows: Row[],
    cols: MonthCols,
    openRow: Row | undefined,
    stop: number | undefined,
    firstSecond: number,
    hasFirst: boolean
  ): TemplateResult {
    const hass = this.hass!;
    const buckets: Row[][] = cols.months.map(() => []);
    for (const r of rows) buckets[monthIndex(r.g.date, cols.months)].push(r);
    return html`<div
      class="mstrip"
      role="group"
      aria-label=${t(hass, "card.grades_by_subject.aria_grades", { subject: s.subject })}
      @keydown=${(ev: KeyboardEvent) => this._onGradesKey(ev, s, rows)}
    >
      ${cols.months.map((m, c) => {
        const cell = buckets[c];
        return html`<div class="mcell ${m === cols.now ? "now" : ""} ${c === cols.split ? "split" : ""}">
          ${cell.length
            ? cell.map((r) => {
                const selected = openRow === r;
                const secondStart = hasFirst && rows.indexOf(r) === firstSecond;
                return html`<button
                  type="button"
                  class="gc ${selected ? "sel" : ""}"
                  data-sid=${s.entityId}
                  data-i=${r.i}
                  tabindex=${r.i === stop ? 0 : -1}
                  aria-expanded=${selected ? "true" : "false"}
                  aria-controls=${selected ? "gbs-detail" : nothing}
                  aria-label=${this._chipLabel(s, r.g, secondStart)}
                  @click=${(ev: Event) => this._toggleGrade(ev, s, r)}
                >
                  ${this._chip(s, r.g, true, true)}
                </button>`;
              })
            : m < cols.now
              ? html`<i class="mgap" aria-hidden="true"></i>`
              : nothing}
        </div>`;
      })}
    </div>`;
  }

  /** The labels after a grade's category: correction, edit, not counted (each led by " · "). */
  private _gradeTags(g: GradeLogEntry, improved = false): TemplateResult {
    const hass = this.hass!;
    return html`${g.improves
      ? html` · <span class="fix-label">${t(hass, "label.grade_improves", { value: g.improves })}</span>`
      : nothing}${isEdited(g)
      ? html` · <span class="edit-label">${previousValue(g) !== undefined ? t(hass, "label.grade_edited_from", { value: previousValue(g)! }) : t(hass, "label.grade_edited")}</span>`
      : nothing}${notCounted(g) ? html` · <span class="nocount-label">${t(hass, "label.grade_not_counted")}</span>` : nothing}${improved && g.improved
      ? html` · <span class="nocount-label">${t(hass, "card.grades_by_subject.improved")}</span>`
      : nothing}`;
  }

  // ---- view: subjects (expand)

  /** Newest grade first; the undated ones (they sort last in `Subj.rows`) at the end. */
  private _newest(rows: Row[]): Row[] {
    return [...rows.filter((r) => r.g.date).reverse(), ...rows.filter((r) => !r.g.date)];
  }

  private _toggleExpand(s: Subj): void {
    if (this._expanded.has(s.entityId)) {
      this._fold(s.entityId);
      return;
    }
    this._expanded = new Set(this._expanded).add(s.entityId);
  }

  /** Folds a subject; the grade box that belongs to it goes with it. */
  private _fold(id: string): void {
    const expanded = new Set(this._expanded);
    expanded.delete(id);
    this._expanded = expanded;
    const all = new Set(this._showAll);
    all.delete(id);
    this._showAll = all;
    if (this._open?.id === id) this._open = undefined;
  }

  /** "Show all" / "Show fewer". Going back to the newest few closes the box of a grade that is no longer listed. */
  private _toggleShowAll(s: Subj, newest: Row[]): void {
    const all = new Set(this._showAll);
    if (all.has(s.entityId)) {
      all.delete(s.entityId);
      const open = this._open;
      if (open?.id === s.entityId && open.kind === "grade") {
        const at = newest.findIndex((r) => r.i === open.idx);
        if (at >= XP_FIRST) this._open = undefined;
      }
    } else {
      all.add(s.entityId);
    }
    this._showAll = all;
  }

  /**
   * Expandable subjects: a head (name, average, how many grades and when the last,
   * the newest chips, term pills) that unfolds to the summary lines of the subject
   * and every grade as a row with its category, weight, date and comment.
   */
  private _expandRow(
    model: Model,
    s: Subj,
    rows: Row[],
    period: Period,
    average: Avg,
    fins: Fin[],
    showTeacher: boolean,
    n: number,
    used: Set<string>
  ): TemplateResult {
    const hass = this.hass!;
    const L = (k: string, vars?: Record<string, string | number>): string =>
      t(hass, `card.grades_by_subject.${k}` as TranslationKey, vars);
    const can = rows.length > 0;
    const isOpen = can && this._expanded.has(s.entityId);
    const newest = this._newest(rows);
    let preview = newest.filter((r) => !r.g.improved).slice(0, XP_PREVIEW);
    if (preview.some((r) => r.g.points)) preview = preview.slice(0, XP_PREVIEW - 1);
    for (const r of preview) this._legendUse(r.g, used, false);
    const head = this._headParts(s, average, fins, showTeacher);
    const meta = can
      ? L("count_line", { grades: tCount(hass, rows.length, "card.grades_by_subject.grades"), date: this._lastDate(rows) })
      : L(s.rows.length || s.hasData ? "empty_period" : "empty_subject");
    const more = rows.length - preview.length;
    const bodyId = `gbs-x-${n}`;
    const toggle = (): void => this._toggleExpand(s);
    return html`
      <section class="srow xrow ${isOpen ? "open" : ""}" data-sid=${s.entityId}>
        <div
          class="xhead ${can ? "" : "nogo"}"
          data-sid=${s.entityId}
          role=${can ? "button" : nothing}
          tabindex=${can ? 0 : nothing}
          aria-expanded=${can ? (isOpen ? "true" : "false") : nothing}
          aria-controls=${isOpen ? bodyId : nothing}
          aria-label=${can ? `${this._ariaHead(s, average, fins)}, ${meta}` : nothing}
          @click=${can ? toggle : nothing}
          @keydown=${can ? activateOnKey(toggle) : nothing}
        >
          ${head.name}${head.avg}
          <ha-icon class="xchev" icon="mdi:chevron-down" aria-hidden="true"></ha-icon>
          <div class="xmeta ${can ? "" : "none"}">${meta}</div>
          ${preview.length || fins.length
            ? html`<div class="xchips" aria-hidden="true">
                ${preview.map((r) => this._chip(s, r.g, true, true))}${more > 0 ? html`<span class="xmore">+${more}</span>` : nothing}${head.fins}
              </div>`
            : nothing}
        </div>
        ${isOpen ? this._expandBody(model, s, rows, newest, period, bodyId, used) : nothing}
      </section>
    `;
  }

  private _expandBody(
    model: Model,
    s: Subj,
    rows: Row[],
    newest: Row[],
    period: Period,
    bodyId: string,
    used: Set<string>
  ): TemplateResult {
    const hass = this.hass!;
    const lang = hass.language;
    const L = (k: string, vars?: Record<string, string | number>): string =>
      t(hass, `card.grades_by_subject.${k}` as TranslationKey, vars);
    const lines = this._subjectLines(model, s, rows, period, false);
    const all = this._showAll.has(s.entityId);
    const folded = newest.length > XP_BUTTON_FROM;
    const visible = all || !folded ? newest : newest.slice(0, XP_FIRST);
    const open = this._open?.id === s.entityId ? this._open : undefined;
    const openRow =
      open?.kind === "grade"
        ? visible.find((r) => r.i === open.idx && `${r.g.value}|${r.g.date ?? ""}` === open.sig)
        : undefined;
    // No legend entries from the rows here: each marker is spelled out in the row's own text.
    const months = visible.length > 6;
    const out: TemplateResult[] = [];
    let current: string | undefined;
    for (const r of visible) {
      const month = r.g.date ? r.g.date.slice(0, 7) : "";
      if (months && month !== current) {
        current = month;
        out.push(
          html`<div class="day">${month ? formatDate(dayDate(r.g.date!), lang, { month: "long", year: "numeric" }) : L("no_date")}</div>`
        );
      }
      const g = r.g;
      const selected = openRow === r;
      const weight = this._weighs(g) && !this._config?.hide_weights ? this._weightText(g) : undefined;
      out.push(html`<button
          type="button"
          class="grow ${selected ? "sel" : ""}"
          data-sid=${s.entityId}
          data-i=${r.i}
          aria-expanded=${selected ? "true" : "false"}
          aria-controls=${selected ? "gbs-detail" : nothing}
          aria-label=${this._chipLabel(s, g, false)}
          @click=${(ev: Event) => this._toggleGrade(ev, s, r)}
        >
          ${this._chip(s, g, true)}
          <span class="gbody">
            <span class="row1"
              ><span class="l"
                ><span class="cat-label">${g.category ?? L("grade_default")}</span>${weight !== undefined
                  ? html` · ${L("weight_n", { n: weight })}`
                  : nothing}${this._gradeTags(g, true)}</span
              >${g.date ? html`<time>${formatShortDate(g.date, lang)}</time>` : nothing}</span
            >${g.comments.length ? html`<span class="quote ${g.text ? "" : "comment"}">${g.comments.join(" · ")}</span>` : nothing}
          </span>
        </button>`);
      if (selected) out.push(this._gradeDetail(s, g, open!.x, model.weighted));
    }
    return html`<div class="xbody" id=${bodyId} role="group" aria-label=${L("aria_grades", { subject: s.subject })}>
      ${lines.length ? html`<div class="xsum">${lines}</div>` : nothing}
      <div class="glist ${rows.some((r) => r.g.points) ? "haspts" : ""}">${out}</div>
      ${folded
        ? html`<button type="button" class="more xall" aria-expanded=${all ? "true" : "false"} @click=${() => this._toggleShowAll(s, newest)}>
            ${all ? L("show_less") : L("show_all", { count: newest.length })}
          </button>`
        : nothing}
    </div>`;
  }

  // ------------------------------------------------------------ details

  private _gradeDetail(s: Subj, g: GradeLogEntry, x: number, weighted: boolean): TemplateResult {
    const hass = this.hass!;
    const lang = hass.language;
    const L = (k: string, vars?: Record<string, string | number>): string =>
      t(hass, `card.grades_by_subject.${k}` as TranslationKey, vars);
    const long = (iso: string): string => formatDate(dayDate(iso), lang, { day: "numeric", month: "long", year: "numeric" });
    const kv: [string, string][] = [];
    if (g.date) kv.push([L("k_given"), long(g.date)]);
    // The weight only means something for a grade that counts (as on its chip).
    const weight = this._weightText(g);
    if (weight !== undefined && this._weighs(g)) {
      kv.push([L("k_weight"), weighted ? weight : `${weight} ${L("arith_note")}`]);
    }
    if (g.points && g.percentage !== null && g.percentage !== undefined) {
      const [earned, max] = this._val(g).split("/");
      if (max) kv.push([L("k_points"), L("points_text", { points: earned, max, pct: formatNumber(g.percentage, lang, { maximumFractionDigits: 1 }) })]);
    }
    if (g.teacher && !this._config?.hide_teacher) kv.push([L("k_teacher"), g.teacher]);
    if (isEdited(g)) {
      const at = activityDate(g)!;
      const day = formatShortDate(at, lang);
      const prev = previousValue(g);
      kv.push([L("k_change"), prev !== undefined ? L("change_text", { date: day, from: prev, to: g.value }) : day]);
    }
    const earlier = s.pairs.corrects.get(g);
    const later = s.pairs.correctedBy.get(g);
    const dateOf = (e: GradeLogEntry): string => (e.date ? formatShortDate(e.date, lang) : "");
    if (g.improves) {
      kv.push([
        L("k_improves"),
        earlier && earlier.date ? L("improves_text", { value: g.improves, date: dateOf(earlier) }) : L("improves_text_short", { value: g.improves }),
      ]);
    }
    if (g.improved && later && later.date) kv.push([L("k_improved_by"), L("improved_by_text", { value: later.value, date: dateOf(later) })]);
    const meaning = isMark(g) ? MARK_MEANING[g.value.toLowerCase()] : undefined;
    if (meaning) kv.push([L("k_meaning"), t(hass, meaning)]);
    const prev = previousValue(g);
    return html`
      <div
        class="explain grade"
        id="gbs-detail"
        role="region"
        aria-label=${L("aria_detail", { value: this._label(g), subject: s.subject })}
        style="--x:${x}px"
      >
        ${this._chip(s, g, true)}
        <div class="body">
          <div class="head">
            <span class="cat-label">${g.category ?? L("grade_default")}</span>
            ${g.improves ? html`<span class="fix-label">${t(hass, "label.grade_improves", { value: g.improves })}</span>` : nothing}
            ${isEdited(g)
              ? html`<span class="edit-label">${prev !== undefined ? t(hass, "label.grade_edited_from", { value: prev }) : t(hass, "label.grade_edited")}</span>`
              : nothing}
            ${notCounted(g) ? html`<span class="nocount-label">${t(hass, "label.grade_not_counted")}</span>` : nothing}
            ${g.improved ? html`<span class="nocount-label">${L("improved")}</span>` : nothing}
          </div>
          ${kv.length
            ? html`<dl class="kv">${kv.map(([k, v]) => html`<dt>${k}</dt><dd>${v}</dd>`)}</dl>`
            : nothing}
          ${g.comments.length ? html`<div class="quote ${g.text ? "" : "comment"}">${g.comments.join(" · ")}</div>` : nothing}
        </div>
        <button type="button" class="x" aria-label=${L("close")} @click=${() => this._close(true)}>
          <ha-icon icon="mdi:close"></ha-icon>
        </button>
      </div>
    `;
  }

  /** `Do oceny {grade} brakuje {sixes}` with the numbers in bold. */
  private _rich(key: TranslationKey, vars: Record<string, string | number>): TemplateResult {
    const marked: Record<string, string> = {};
    for (const [k, v] of Object.entries(vars)) marked[k] = `\u0002${v}\u0003`;
    const parts = t(this.hass, key, marked).split(/[\u0002\u0003]/);
    return html`${parts.map((p, i) => (i % 2 ? html`<b>${p}</b>` : p))}`;
  }

  /** The date of the newest grade of the rows, formatted ("–" when none is dated). */
  private _lastDate(rows: Row[]): string {
    const last = rows
      .map((r) => r.g.date)
      .filter((d): d is string => !!d)
      .sort()
      .pop();
    return last ? formatShortDate(last, this.hass!.language) : "–";
  }

  /** The lines of a subject's summary: averages, semesters, points, forecast, count.
   * `withCount` adds the "12 grades · latest ..." line (the expandable layout has it in the head). */
  private _subjectLines(model: Model, s: Subj, rows: Row[], period: Period, withCount = true): TemplateResult[] {
    const hass = this.hass!;
    const lang = hass.language;
    const a = s.attrs;
    const one = (v: number): string => formatNumber(v, lang, { maximumFractionDigits: 2 });
    // Averages of the 1-6 scale always have two decimals, as in the subject's row.
    const two = (v: number): string => this._two(v);
    const pct1 = (v: number): string => formatNumber(v, lang, { maximumFractionDigits: 1 });
    const L = (k: string, vars?: Record<string, string | number>): string =>
      t(hass, `card.grades_by_subject.${k}` as TranslationKey, vars);
    const lines: TemplateResult[] = [];

    const aw = numOrNull(a.average_weighted);
    const aa = numOrNull(a.average_arithmetic);
    if (s.kind !== "points" && aw !== null && aa !== null) lines.push(html`<div>${L("avg_line", { w: two(aw), a: two(aa) })}</div>`);
    else if (s.kind !== "points" && (aw !== null || aa !== null)) lines.push(html`<div>${L("avg_year", { v: two((aw ?? aa)!) })}</div>`);
    const s1 = s.kind === "points" ? numOrNull(a.points_percentage_semester_1) : numOrNull(a.average_semester_1);
    const s2 = s.kind === "points" ? numOrNull(a.points_percentage_semester_2) : numOrNull(a.average_semester_2);
    if (s1 !== null || s2 !== null) {
      const f = (v: number | null): string => (v === null ? "–" : s.kind === "points" ? `${pct1(v)}%` : two(v));
      lines.push(html`<div>${L("sem_line", { s1: f(s1), s2: f(s2) })}</div>`);
    }
    const earned = numOrNull(a.points_earned);
    const possible = numOrNull(a.points_possible);
    const pctAll = numOrNull(a.points_percentage);
    if ((s.kind === "points" || s.kind === "mixed") && earned !== null && possible !== null && pctAll !== null) {
      lines.push(html`<div>${L("points_line", { earned: one(earned), possible: one(possible), pct: pct1(pctAll) })}</div>`);
    }
    const forecastHere = period === 1 ? model.forecastFor === 1 : model.forecastFor === 2;
    const predicted = numOrNull(a.predicted_grade);
    if (forecastHere && predicted !== null) {
      const declining = a.forecast_declining === true;
      lines.push(html`<div class="fc-line">
        ${declining ? html`<ha-icon class="down" icon="mdi:menu-down"></ha-icon>` : nothing}<span>${this._rich("card.grades_by_subject.forecast", { grade: predicted })}</span>
      </div>`);
      const sixes = numOrNull(a.sixes_to_next_grade);
      const at = numOrNull(a.next_grade_at);
      if (sixes !== null && sixes > 0 && at !== null && predicted < 6) {
        lines.push(html`<div class="fc-line">
          <ha-icon class="up" icon="mdi:menu-up"></ha-icon><span>${this._rich("card.grades_by_subject.to_next", {
            grade: predicted + 1,
            sixes: tCount(hass, sixes, "card.grades_by_subject.sixes"),
            at: two(at),
          })}</span>
        </div>`);
      }
      const ones = numOrNull(a.ones_to_drop_grade);
      if (ones !== null && ones > 0 && predicted > 1) {
        lines.push(html`<div class="fc-line">
          <ha-icon class="down" icon="mdi:menu-down"></ha-icon><span>${this._rich("card.grades_by_subject.to_drop", {
            grade: predicted - 1,
            ones: tCount(hass, ones, "card.grades_by_subject.ones"),
          })}</span>
        </div>`);
      }
    }
    if (withCount && rows.length) {
      lines.push(html`<div class="muted">
        ${L("count_line", {
          grades: tCount(hass, rows.length, "card.grades_by_subject.grades"),
          date: this._lastDate(rows),
        })}
      </div>`);
    }
    // The split into semesters is by date; Librus may have put a grade from around
    // the end of the first semester in the other one (see the README).
    const first = model.first ? dayDate(model.first).getTime() : undefined;
    if (
      first !== undefined &&
      period !== "year" &&
      s.rows.some((r) => r.g.semester == null && r.g.date && Math.abs(dayDate(r.g.date).getTime() - first) <= 14 * 86400000)
    ) {
      lines.push(html`<div class="muted note">${L("sem_note")}</div>`);
    }
    return lines;
  }

  private _subjectDetail(model: Model, s: Subj, rows: Row[], period: Period): TemplateResult {
    const hass = this.hass!;
    const L = (k: string): string => t(hass, `card.grades_by_subject.${k}` as TranslationKey);
    const lines = this._subjectLines(model, s, rows, period);
    return html`
      <div class="explain subject" id="gbs-detail" role="region" aria-label=${s.subject}>
        <div class="body">
          <div class="head"><span class="cat-label">${s.subject}</span></div>
          <div class="lines">${lines}</div>
        </div>
        <button type="button" class="x" aria-label=${L("close")} @click=${() => this._close(true)}>
          <ha-icon icon="mdi:close"></ha-icon>
        </button>
      </div>
    `;
  }

  // ------------------------------------------------------------ view: latest

  private _recentView(
    model: Model,
    shown: Subj[],
    period: Period
  ): { main: TemplateResult; foot: TemplateResult | typeof nothing } {
    const hass = this.hass!;
    const lang = hass.language;
    const all: { s: Subj; g: GradeLogEntry; at: string | null }[] = [];
    for (const s of shown) for (const r of s.rows) if (this._inPeriod(r, period)) all.push({ s, g: r.g, at: activityDate(r.g) });
    all.sort((a, b) => {
      if (!a.at && !b.at) return 0;
      if (!a.at) return 1;
      if (!b.at) return -1;
      return b.at.slice(0, 19).localeCompare(a.at.slice(0, 19));
    });
    if (!all.length) {
      return { main: html`<div class="empty-line top">${t(hass, "card.grades_by_subject.empty_period")}</div>`, foot: nothing };
    }
    const max = Math.max(1, this._config?.max_items ?? DEFAULT_MAX);
    const limit = this._recentLimit || max;
    const page = all.slice(0, limit);
    const todayIso = isoDate(new Date());
    const yesterdayIso = isoDate(new Date(Date.now() - 86400000));
    const dayLabel = (iso: string | null): string => {
      if (!iso) return t(hass, "card.grades_by_subject.no_date");
      const day = iso.slice(0, 10);
      const short = formatShortDate(day, lang);
      if (day === todayIso) return `${t(hass, "card.recent_activity.today")} · ${short}`;
      if (day === yesterdayIso) return `${t(hass, "card.recent_activity.yesterday")} · ${short}`;
      return short;
    };
    const out: TemplateResult[] = [];
    let current: string | null | undefined;
    for (const { s, g, at } of page) {
      const day = at ? at.slice(0, 10) : null;
      if (day !== current) {
        current = day;
        out.push(html`<div class="day">${dayLabel(day)}</div>`);
      }
      const weight = this._weighs(g) ? this._weightText(g) : undefined;
      out.push(html`
        <div class="list-item">
          ${this._chip(s, g, true)}
          <div class="body">
            <div class="row1">
              <span
                >${subjectDot(this._color(s.subject))}${s.subject}${g.category ? html` · <span class="cat-label">${g.category}</span>` : nothing}${this._gradeTags(g)}</span
              >
              ${weight !== undefined && !this._config?.hide_weights
                ? html`<time>${t(hass, "card.grades_by_subject.weight_n", { n: weight })}</time>`
                : nothing}
            </div>
            ${g.teacher && !this._config?.hide_teacher ? html`<div class="item-text">${g.teacher}</div>` : nothing}
            ${g.comments.length ? html`<div class="quote ${g.text ? "" : "comment"}">${g.comments.join(" · ")}</div>` : nothing}
          </div>
        </div>
      `);
    }
    const rest = all.length - page.length;
    return {
      main: html`
        <div class="recent">${out}</div>
        ${rest > 0
          ? html`<button type="button" class="more" @click=${() => (this._recentLimit = limit + max)}>
              ${t(hass, "card.grades_by_subject.show_older", { count: rest })}
            </button>`
          : nothing}
      `,
      foot: nothing,
    };
  }

  // ------------------------------------------------------------ view: final

  private _finalView(
    model: Model,
    shown: Subj[],
    map: Record<string, string>,
    overall: Record<string, unknown> | undefined
  ): { main: TemplateResult; foot: TemplateResult | typeof nothing } {
    const hass = this.hass!;
    const L = (k: string): string => t(hass, `card.grades_by_subject.${k}` as TranslationKey);
    const list = this._sorted(model, "year", overall).filter((s) => shown.includes(s));
    const lang = hass.language;
    const cell = (s: Subj, p: Period): TemplateResult | string => {
      const { avg, pct } = this._average(s, p, overall);
      if (avg !== null) return this._two(avg);
      if (pct !== null) {
        return html`<span class="pct1">${formatNumber(pct, lang, { maximumFractionDigits: 1 })}%</span><span class="pct0">${Math.round(pct)}%</span>`;
      }
      return "–";
    };
    const gcell = (value: string | undefined, prop: string | undefined, label?: string): TemplateResult => {
      if (value) return html`<span class="c">${this._termChip(value, false)}</span>`;
      if (prop) return html`<span class="c" title=${label ?? ""}>${this._termChip(prop, true)}</span>`;
      return html`<span class="c n">–</span>`;
    };
    const rows = list.map((s) => {
      const a = s.attrs;
      return html`<div class="frow">
        <div class="nm">${subjectDot(this._color(s.subject))}<span>${s.subject}</span></div>
        <div class="n">${cell(s, 1)}</div>
        <div class="n">${cell(s, 2)}</div>
        <div class="n yr">${cell(s, "year")}</div>
        ${gcell(str(a.semester_grade), str(a.proposed_semester_grade), L("proposed_semester"))}
        ${gcell(str(a.final_grade), str(a.proposed_final_grade), L("proposed_final"))}
      </div>`;
    });
    // Mean of the numeric grades shown in a column (proposed ones too).
    const mean = (key: "term" | "final"): TemplateResult | string => {
      const values: number[] = [];
      let proposed = false;
      for (const s of list) {
        const full = str(s.attrs[key === "term" ? "semester_grade" : "final_grade"]);
        const prop = str(s.attrs[key === "term" ? "proposed_semester_grade" : "proposed_final_grade"]);
        const v = full ?? prop;
        const n = v ? gradeNumber(v) : undefined;
        if (n === undefined) continue;
        values.push(n);
        if (!full) proposed = true;
      }
      if (!values.length) return "";
      const m = values.reduce((x, y) => x + y, 0) / values.length;
      return html`<span class="mean" title=${proposed ? L("from_proposed") : ""}>${proposed ? html`<i>≈</i>` : nothing}${this._two(m)}</span>`;
    };
    const termMean = mean("term");
    const finalMean = mean("final");
    const ov = (p: Period): string => {
      const v = this._overallAverage(map, p);
      return v === null ? "" : this._two(v);
    };
    const hasPoints = list.some((s) => s.kind === "points");
    const empty = !list.some(
      (s) =>
        [1, 2, "year"].some((p) => {
          const { avg, pct } = this._average(s, p as Period, overall);
          return avg !== null || pct !== null;
        }) || ["semester_grade", "proposed_semester_grade", "final_grade", "proposed_final_grade"].some((k) => str(s.attrs[k]))
    );
    if (empty) return { main: html`<div class="empty-line top">${L("empty_final")}</div>`, foot: nothing };
    return {
      main: html`
        <div class="final ${model.current === 2 ? "cur2" : "cur1"}">
          <div class="frow head">
            <div>${L("col_subject")}</div>
            <div>${L("col_s1")}</div>
            <div>${L("col_s2")}</div>
            <div>${L("col_year")}</div>
            <div>${L("col_term")}</div>
            <div>${L("col_final")}</div>
          </div>
          ${rows}
          <div class="frow total">
            <div class="nm"><span>${L("total")}</span></div>
            <div class="n">${ov(1)}</div>
            <div class="n">${ov(2)}</div>
            <div class="n yr">${ov("year")}</div>
            <div class="n mean-cell">${termMean}</div>
            <div class="n mean-cell">${finalMean}</div>
          </div>
        </div>
      `,
      foot: html`
        <div class="fnote">
          <span><span class="grade-chip">5</span>${L("lg_given")}</span>
          <span><span class="grade-chip prop">5</span>${L("lg_proposed")}</span>
          ${hasPoints ? html`<span>${L("points_note")}</span>` : nothing}
          ${termMean || finalMean ? html`<span>${L("mean_note")}</span>` : nothing}
        </div>
      `,
    };
  }

  private _termChip(value: string, prop: boolean): TemplateResult {
    const mark = gradeNumber(value) === undefined;
    return html`<span class="grade-chip term ${prop ? "prop" : ""} ${mark ? "mark" : ""}">${value}</span>`;
  }

  // ------------------------------------------------------------ styles

  static styles = [
    librusTokens,
    librusSharedStyles,
    css`
      ha-card {
        container-type: inline-size;
      }
      button {
        font: inherit;
        color: inherit;
      }
      .sr {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
      .head-stat {
        text-align: right;
        flex: none;
      }
      .head-stat .stat-value {
        font-size: 1.15rem;
        font-weight: 800;
        line-height: 1.1;
      }
      .head-stat .stat-label {
        font-size: 0.66rem;
        color: var(--secondary-text-color);
        margin-top: 1px;
      }
      .head-stat .ln {
        display: none;
      }

      /* Tabs (as in the AI summary card) and filter chips (as in Recent activity). */
      .tabs {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .tab {
        font: inherit;
        font-size: 0.78rem;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        white-space: nowrap;
        border: 1px solid var(--divider-color);
        background: none;
        color: var(--secondary-text-color);
        border-radius: 999px;
        padding: 5px 10px;
        cursor: pointer;
      }
      .tab[aria-selected="true"] {
        background: var(--lc-brand-bg);
        border-color: transparent;
        color: var(--lc-brand);
        font-weight: 600;
      }
      .tab:focus-visible,
      .fchip:focus-visible,
      .gc:focus-visible,
      .shead:focus-visible,
      .more:focus-visible,
      .x:focus-visible {
        outline: 2px solid var(--lc-brand);
        outline-offset: 2px;
        border-radius: 8px;
      }
      .tab:focus-visible,
      .fchip:focus-visible {
        border-radius: 999px;
      }
      .filters {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        align-items: center;
      }
      .fgroup {
        display: contents;
      }
      .filters .sp {
        flex: 1;
      }
      /* Quieter than the tabs above them: only the chosen one is dark. */
      .fchip {
        border: 1px solid var(--divider-color);
        background: none;
        color: var(--secondary-text-color);
        font: inherit;
        font-size: 0.72rem;
        font-weight: 500;
        min-height: 26px;
        padding: 3px 9px;
        border-radius: 14px;
        cursor: pointer;
      }
      .fchip.on {
        background: var(--lc-brand-bg);
        border-color: var(--lc-brand);
        color: var(--lc-brand-strong);
        font-weight: 600;
      }

      /* The grade chip (same code as Grade log; the shared styles add points/nocount). */
      .grade-chip {
        flex: none;
        min-width: 26px;
        height: 26px;
        border-radius: 8px;
        background: var(--lc-brand-bg);
        color: var(--lc-brand-strong);
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: 800;
        font-size: 0.78rem;
        padding: 0 4px;
        position: relative;
        box-sizing: border-box;
      }
      .grade-chip.mark {
        background: var(--lc-chip-bg);
        color: var(--secondary-text-color);
        font-weight: 700;
      }
      .grade-chip.descriptive {
        background: transparent;
        box-shadow: inset 0 0 0 1.5px var(--lc-brand-bg);
      }
      .grade-chip.improved {
        text-decoration: line-through;
        opacity: 0.55;
      }
      .grade-chip.hasw {
        padding: 0 8px 0 5px;
        min-width: 29px;
      }
      .grade-chip.points.hasw {
        padding: 0 10px 0 7px;
      }
      .grade-chip .w {
        position: absolute;
        top: 2px;
        right: 3px;
        font-size: 0.6rem;
        font-weight: 700;
        line-height: 1;
        opacity: 0.85;
        font-style: normal;
        font-variant-numeric: tabular-nums;
      }
      .grade-chip .w.w-long {
        font-size: 0.54rem;
      }
      .grade-chip.fix {
        box-shadow: inset 0 -2.5px 0 var(--lc-good);
      }
      .grade-chip.nocount.fix {
        box-shadow:
          inset 0 0 0 1.5px var(--divider-color),
          inset 0 -2.5px 0 var(--lc-good);
      }
      .grade-chip.edited::after {
        content: "";
        position: absolute;
        top: -3px;
        left: -3px;
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: var(--lc-amber);
        box-shadow: 0 0 0 1.5px var(--card-background-color);
      }
      .fix-label {
        color: var(--lc-good);
        font-weight: 600;
      }
      .edit-label {
        color: var(--lc-amber);
        font-weight: 600;
      }

      /* Subjects. */
      .subjects {
        display: flex;
        flex-direction: column;
      }
      .srow {
        padding: 10px 0;
        position: relative;
      }
      .srow:first-child {
        padding-top: 0;
      }
      .srow:last-child {
        padding-bottom: 0;
      }
      .srow + .srow {
        border-top: 1px dashed var(--divider-color);
      }
      .shead {
        display: flex;
        align-items: flex-start;
        gap: 8px;
        margin-bottom: 7px;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
      }
      .sname {
        flex: 1;
        min-width: 0;
        font-size: 0.82rem;
        font-weight: 700;
        line-height: 1.3;
        padding-top: 2px;
        overflow-wrap: anywhere;
      }
      .sname .tname {
        display: block;
        font-size: 0.68rem;
        font-weight: 600;
        color: var(--secondary-text-color);
      }
      .fins {
        display: flex;
        gap: 4px;
        flex: none;
        padding-top: 1px;
      }
      .fin {
        display: inline-flex;
        align-items: baseline;
        gap: 4px;
        font-size: 0.66rem;
        font-weight: 700;
        padding: 2px 7px;
        border-radius: 999px;
        background: var(--lc-brand-bg);
        color: var(--lc-brand-strong);
        white-space: nowrap;
        line-height: 1.25;
      }
      .fin .l {
        font-weight: 600;
        opacity: 0.8;
      }
      .fin .v {
        font-weight: 800;
        font-size: 0.72rem;
      }
      .fin.prop {
        background: none;
        color: var(--lc-brand);
        border: 1px dashed var(--lc-brand);
        padding: 1px 6px;
      }
      .avg {
        flex: none;
        min-width: 2.7rem;
        text-align: right;
        line-height: 1.1;
      }
      .avg b {
        display: block;
        font-size: 1.02rem;
        font-weight: 800;
        font-variant-numeric: tabular-nums;
      }
      .avg small {
        display: block;
        font-size: 0.66rem;
        font-weight: 600;
        color: var(--secondary-text-color);
        font-variant-numeric: tabular-nums;
        margin-top: 1px;
      }
      .avg.none b {
        color: var(--secondary-text-color);
        font-weight: 600;
      }
      .grades {
        display: flex;
        flex-wrap: wrap;
        gap: 5px;
        align-items: flex-start;
      }
      .gc {
        border: 0;
        background: none;
        padding: 0;
        cursor: pointer;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 2px;
        border-radius: 9px;
        position: relative;
        -webkit-tap-highlight-color: transparent;
      }
      .gc::before {
        content: "";
        position: absolute;
        inset: -3px;
      }
      .gc .gd {
        font-size: 0.62rem;
        font-weight: 600;
        color: var(--secondary-text-color);
        font-variant-numeric: tabular-nums;
        line-height: 1;
      }
      .gc.sel .grade-chip {
        outline: 2px solid var(--lc-brand);
        outline-offset: 1px;
      }
      /* The outline of the chosen chip must not cut through the date below it. */
      .gc.sel .gd {
        margin-top: 2px;
      }
      .sep {
        align-self: stretch;
        width: 0;
        border-left: 1.5px dashed var(--divider-color);
        margin: 2px 3px;
        min-height: 22px;
      }
      .dates .sep {
        margin-bottom: 12px;
      }
      .empty-line {
        font-size: 0.75rem;
        color: var(--secondary-text-color);
        font-style: italic;
      }
      .empty-line.top {
        padding: 2px 0 10px;
      }

      /* The opened grade / subject: a quiet box with an arrow to what was tapped. */
      .explain {
        position: relative;
        display: flex;
        gap: 10px;
        align-items: flex-start;
      }
      .explain::before {
        content: "";
        position: absolute;
        top: -6px;
        left: calc(var(--x, 20px) - 5px);
        width: 9px;
        height: 9px;
        transform: rotate(45deg);
        border-top: 1px solid var(--divider-color);
        border-left: 1px solid var(--divider-color);
        background:
          linear-gradient(var(--lc-chip-bg), var(--lc-chip-bg)),
          var(--card-background-color);
      }
      /* A subject's box opens under its whole row, not under one chip: no arrow
         (pinned to the left edge it sat on the rounded corner). */
      .explain.subject::before {
        display: none;
      }
      .explain .grade-chip {
        margin-top: 1px;
      }
      .explain .body {
        min-width: 0;
        flex: 1;
      }
      .explain .head {
        display: flex;
        gap: 4px 8px;
        align-items: baseline;
        flex-wrap: wrap;
        font-weight: 600;
        font-size: 0.74rem;
      }
      .explain .x {
        flex: none;
        border: 0;
        background: none;
        color: var(--secondary-text-color);
        cursor: pointer;
        padding: 0;
        width: 20px;
        height: 20px;
        display: flex;
        align-items: center;
        justify-content: center;
        margin: -2px -4px 0 0;
        border-radius: 6px;
        --mdc-icon-size: 16px;
      }
      dl.kv {
        display: grid;
        grid-template-columns: auto 1fr;
        gap: 3px 12px;
        margin: 6px 0 0;
      }
      dl.kv dt {
        font-size: 0.62rem;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: var(--secondary-text-color);
        align-self: baseline;
        padding-top: 1px;
      }
      dl.kv dd {
        font-size: 0.76rem;
        font-weight: 600;
        color: var(--primary-text-color);
        margin: 0;
        min-width: 0;
        overflow-wrap: anywhere;
      }
      .explain .quote {
        margin-top: 6px;
      }
      .explain.subject .lines {
        display: flex;
        flex-direction: column;
        gap: 3px;
        margin-top: 4px;
        font-size: 0.76rem;
        line-height: 1.45;
      }
      .explain.subject .muted {
        color: var(--secondary-text-color);
        font-size: 0.72rem;
      }
      .explain.subject .muted.note {
        font-size: 0.68rem;
        font-style: italic;
        line-height: 1.35;
        margin-top: 2px;
      }
      .fc-line {
        display: flex;
        align-items: center;
        gap: 2px;
      }
      .fc-line ha-icon {
        --mdc-icon-size: 16px;
        font-size: 16px;
        flex: none;
        margin-left: -3px;
      }
      .fc-line ha-icon.up {
        color: var(--lc-good);
      }
      .fc-line ha-icon.down {
        color: var(--lc-bad);
      }

      /* Legend: only what appears on screen. */
      .legend {
        justify-content: flex-start;
        gap: 5px 14px;
        font-size: 0.68rem;
        align-items: center;
        padding-top: 11px;
        border-top: 1px dashed var(--divider-color);
      }
      .legend > span {
        display: inline-flex;
        align-items: center;
        gap: 5px;
      }
      .legend .grade-chip {
        min-width: 19px;
        height: 19px;
        border-radius: 6px;
        font-size: 0.62rem;
        padding: 0 3px;
      }
      .legend .grade-chip.hasw {
        min-width: 22px;
        padding: 0 6px 0 3px;
      }
      .legend .grade-chip .w {
        font-size: 0.5rem;
        top: 1px;
        right: 2px;
      }
      .legend .grade-chip.edited::after {
        width: 6px;
        height: 6px;
        top: -2px;
        left: -2px;
      }
      .legend .fin {
        padding: 0 5px;
        font-size: 0.6rem;
      }

      /* Latest. */
      .day {
        font-size: 0.66rem;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: var(--secondary-text-color);
        margin: 13px 0 7px;
      }
      .day:first-child {
        margin-top: 0;
      }
      .recent {
        display: flex;
        flex-direction: column;
      }
      .recent .list-item + .list-item {
        margin-top: 9px;
      }
      .more {
        align-self: flex-start;
        margin-top: 12px;
        border: 1px solid var(--divider-color);
        background: none;
        border-radius: 14px;
        font-size: 0.72rem;
        font-weight: 600;
        padding: 3px 11px;
        color: var(--secondary-text-color);
        cursor: pointer;
      }

      /* Final. */
      .final {
        display: flex;
        flex-direction: column;
      }
      .frow {
        display: grid;
        grid-template-columns: minmax(0, 1fr) 2.45rem 2.45rem 2.45rem 2.2rem 2.2rem;
        gap: 6px;
        align-items: center;
        font-size: 0.8rem;
        padding: 7px 0;
        border-top: 1px dashed var(--divider-color);
      }
      .frow.head {
        border-top: 0;
        padding: 0 0 6px;
        font-size: 0.62rem;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: var(--secondary-text-color);
      }
      .frow.head div + div,
      .frow .n,
      .frow .c {
        text-align: right;
      }
      .frow .c {
        display: flex;
        justify-content: flex-end;
      }
      /* The dot never wraps off on its own: it sits beside the whole name. */
      .frow .nm {
        display: flex;
        align-items: flex-start;
        font-weight: 600;
        line-height: 1.3;
        min-width: 0;
      }
      .frow .nm .subj-dot {
        margin: 0.42em 6px 0 0;
      }
      .frow .nm > span {
        min-width: 0;
        overflow-wrap: break-word;
        hyphens: auto;
      }
      .frow .n {
        font-variant-numeric: tabular-nums;
        color: var(--secondary-text-color);
        font-size: 0.8rem;
      }
      .frow .n.yr {
        color: var(--primary-text-color);
        font-weight: 800;
      }
      .frow .grade-chip.term {
        min-width: 24px;
        height: 24px;
        font-size: 0.74rem;
      }
      .grade-chip.prop {
        background: none;
        color: var(--lc-brand);
        box-shadow: none;
        border: 1.5px dashed var(--lc-brand);
        font-weight: 700;
      }
      .frow.total {
        border-top: 1px solid var(--divider-color);
        font-weight: 800;
      }
      .frow.total .nm {
        font-weight: 800;
      }
      .frow.total .n {
        color: var(--primary-text-color);
        font-weight: 800;
      }
      .frow.total {
        align-items: baseline;
      }
      .frow.total .mean-cell {
        display: flex;
        justify-content: flex-end;
        white-space: nowrap;
      }
      .frow.total .mean i {
        font-style: normal;
        font-size: 0.64rem;
        font-weight: 700;
        margin-right: 1px;
      }
      .pct0 {
        display: none;
      }
      .fnote {
        font-size: 0.7rem;
        color: var(--secondary-text-color);
        line-height: 1.4;
        padding-top: 11px;
        border-top: 1px dashed var(--divider-color);
        display: flex;
        gap: 12px;
        flex-wrap: wrap;
        align-items: center;
      }
      .fnote > span {
        display: inline-flex;
        gap: 5px;
        align-items: center;
      }
      .fnote .grade-chip {
        min-width: 19px;
        height: 19px;
        border-radius: 6px;
        font-size: 0.62rem;
      }
      :host(.hide-legend) .fnote {
        display: none;
      }

      /* A narrow card (a phone column). The container is ha-card's content box, so
         its width is the card's minus the 2 x 16 px padding: "max-width: 360px" is a
         card up to about 392 px outside - every column of a 390 px phone - and a 420 px
         dashboard column stays wide. \`text_size\` scales the card (zoom), so a large
         card turns narrow earlier on purpose. */
      @container (max-width: 360px) {
        .grade-chip.points small {
          display: none;
        }
        .shead {
          flex-wrap: wrap;
        }
        .shead .fins {
          order: 3;
          width: 100%;
          padding-top: 0;
        }
        .head-stat .lw {
          display: none;
        }
        .head-stat .ln {
          display: inline;
        }
      }
      /* Up to a 412 px card: the table of final grades gives its room to the names -
         narrower number columns, one semester average column. */
      @container (max-width: 380px) {
        .pct1 {
          display: none;
        }
        .pct0 {
          display: inline;
        }
        .frow {
          grid-template-columns: minmax(0, 1fr) 2.1rem 2.1rem 2.1rem 2.1rem;
          gap: 4px;
        }
        /* Only the current semester's average stays: in semester I the
           semester II column would be empty, in semester II the semester I
           one is history (it is still in the Subjects view). */
        .final.cur2 .frow > :nth-child(2),
        .final.cur1 .frow > :nth-child(3) {
          display: none;
        }
      }
    `,
    gbsExpandStyles,
    gbsMonthsStyles,
  ];
}

declare global {
  interface HTMLElementTagNameMap {
    "librus-grades-by-subject-card": LibrusGradesBySubjectCard;
  }
}
