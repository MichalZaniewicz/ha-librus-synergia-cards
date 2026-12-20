import { html, css, nothing, type TemplateResult } from "lit";
import { customElement, state } from "lit/decorators.js";
import type { LovelaceCardEditor } from "custom-card-helpers";
import type { LibrusCardConfig } from "./utils/types";
import { LibrusBaseCard } from "./utils/base-card";
import { librusCardEditor } from "./utils/card-editor";
import { librusTokens, librusSharedStyles } from "./utils/style-tokens";
import { UNAVAILABLE } from "./utils/entities";
import { t } from "./utils/localize";
import { formatDate, formatNumber } from "./utils/format";
import { gradeNumber } from "./utils/grade-math";

type Comparison = "lower" | "same" | "higher";

/** One entry of the Proposed grades sensor's `subjects` (integration 0.12.64+). */
interface ProposalRow {
  subject_id?: number;
  subject: string;
  proposed: string;
  date?: string | null;
  teacher?: string | null;
  /** The grade actually given for the same period, once it is. */
  given?: string | null;
  predicted?: number | null;
  average?: number | null;
  /** Point-graded subject: its percentage (then `average` is one too). */
  percentage?: number | null;
  comparison?: Comparison | null;
  to_next_grade?: number | null;
}

/** One entry of the Grade forecast sensor's `subjects`. */
interface ForecastRow {
  subject: string;
  average: number;
  predicted: number;
  percentage?: number | null;
}

/** Rows of the table: a proposal, a grade given without one, or a subject
 * still waiting. */
interface Row {
  subject: string;
  proposal?: ProposalRow;
  /** The grade already given in a subject nobody proposed one in. */
  given?: string;
  comparison?: Comparison | null;
  predicted?: number | null;
  average?: number | null;
  percentage?: number | null;
}

// "Same as the forecast but this close to the next grade up" - the
// integration's own close_to_next_grade line.
const CLOSE = 0.1;

// The integration's order of the proposals: lower than the forecast first.
const ORDER: Record<Comparison, number> = { lower: 0, same: 1, higher: 2 };

/** A given grade against the forecast, the way the integration compares a
 * proposal: by its whole grade, nothing for "nk", "zw"... */
function compareToForecast(grade: string, predicted: number | null | undefined): Comparison | null {
  const digit = /[1-6]/.exec(grade);
  if (!digit || typeof predicted !== "number") return null;
  const diff = Number(digit[0]) - predicted;
  return diff < 0 ? "lower" : diff > 0 ? "higher" : "same";
}

/** The mean of the proposed and the given grades in the column. */
function columnAverage(rows: Row[]): number | null {
  const grades = rows
    .map((r) => gradeNumber(r.proposal?.proposed ?? r.given ?? ""))
    .filter((g): g is number => g !== undefined);
  return grades.length ? grades.reduce((sum, g) => sum + g, 0) / grades.length : null;
}

/**
 * "Propozycje ocen" (mockup variant B, approved 2026-12-12): the teachers'
 * semester or year-end grade proposals as a report card table, next to the
 * forecast from the averages. Orange = lower than the forecast, blue =
 * higher, a dashed "-" = not given yet. A teacher can also give the grade
 * without proposing one first: the column then shows that grade, outlined.
 * Reads the integration's Proposed grades sensor, the Grade forecast sensor
 * for subjects without a proposal and the subject sensors for the grades
 * given.
 */
@customElement("librus-grade-proposals-card")
export class LibrusGradeProposalsCard extends LibrusBaseCard {
  @state() private _config?: LibrusCardConfig;

  public static getConfigElement(): LovelaceCardEditor {
    return librusCardEditor();
  }

  public static getStubConfig(): LibrusCardConfig {
    return { type: "custom:librus-grade-proposals-card" };
  }

  public setConfig(config: LibrusCardConfig): void {
    this._config = config;
    this._configuredDeviceId = config.device_id;
  }

  public getCardSize(): number {
    return 6;
  }

  protected render(): TemplateResult | typeof nothing {
    if (!this._config || !this.hass) return nothing;
    this._syncTheme();

    const resolved = this._resolveEntities();
    if ("error" in resolved) return resolved.error;
    const { deviceId, map } = resolved;
    const hass = this.hass;
    const icon = "mdi:file-certificate-outline";

    const sensor = map.proposed_grades ? hass.states[map.proposed_grades] : undefined;
    if (!sensor) return this._message(icon, t(hass, "card.grade_proposals.needs_backend"));
    if (UNAVAILABLE.has(sensor.state)) return this._message(icon, t(hass, "empty.generic_error"));

    const proposals = ((sensor.attributes.subjects as ProposalRow[] | undefined) ?? []).filter(
      (p) => p && typeof p.subject === "string"
    );
    const final = sensor.attributes.kind === "final";
    const given = this._givenWithoutProposal(deviceId, final ? "final_grade" : "semester_grade", proposals);
    if (proposals.length === 0 && given.length === 0) {
      return this._message(icon, t(hass, "card.grade_proposals.empty"), t(hass, "card.grade_proposals.empty_hint"));
    }

    // Subjects without a proposal take their forecast from the Grade forecast sensor.
    const forecast = map.grade_forecast ? hass.states[map.grade_forecast] : undefined;
    const forecasts = new Map<string, ForecastRow>();
    for (const f of (forecast?.attributes.subjects as ForecastRow[] | undefined) ?? []) {
      if (f && typeof f.subject === "string") forecasts.set(f.subject, f);
    }
    const waiting = ((sensor.attributes.without_proposal as string[] | undefined) ?? []).filter(
      (s) => typeof s === "string"
    );
    // No proposal is coming any more where the grade itself is given.
    for (const g of given) {
      const at = waiting.indexOf(g.subject);
      if (at !== -1) waiting.splice(at, 1);
    }
    const withForecast = (subject: string): Row => {
      const f = forecasts.get(subject);
      return { subject, predicted: f?.predicted, average: f?.average, percentage: f?.percentage };
    };

    const settled: Row[] = [
      ...proposals.map((p) => ({
        subject: p.subject,
        proposal: p,
        comparison: p.comparison,
        predicted: p.predicted,
        average: p.average,
        percentage: p.percentage,
      })),
      ...given.map((g) => {
        const row = withForecast(g.subject);
        return { ...row, given: g.grade, comparison: compareToForecast(g.grade, row.predicted) };
      }),
    ];
    settled.sort(
      (a, b) => ORDER[a.comparison ?? "same"] - ORDER[b.comparison ?? "same"] || a.subject.localeCompare(b.subject)
    );
    const rows: Row[] = [...settled, ...waiting.map(withForecast)];
    const total = rows.length;
    // The mean of the column: the integration's while it holds proposals only.
    const average = given.length
      ? columnAverage(settled)
      : typeof sensor.attributes.average === "number"
        ? sensor.attributes.average
        : null;
    const fmtAvg = (v: number) =>
      formatNumber(v, hass.language, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    const kindText = t(hass, final ? "card.grade_proposals.kind_final" : "card.grade_proposals.kind_semester");
    const subtitle =
      average !== null
        ? `${kindText} · ${t(hass, given.length ? "card.grade_proposals.average_all" : "card.grade_proposals.average", {
            avg: fmtAvg(average),
          })}`
        : kindText;
    const lower = settled.some((r) => r.comparison === "lower");
    const higher = settled.some((r) => r.comparison === "higher");

    return html`
      <ha-card class="static">
        <div class="header">
          <div class="icon-badge"><ha-icon icon=${icon}></ha-icon></div>
          <div class="title-block">
            <div class="title">${this._config.title ?? t(hass, "card.grade_proposals.title")}</div>
            <div class="subtitle">${subtitle}</div>
          </div>
        </div>

        <div class="progress">
          <div class="prow">
            <span
              >${t(hass, given.length ? "card.grade_proposals.given_so_far_all" : "card.grade_proposals.given_so_far")}</span
            >
            <b>${t(hass, "card.grade_proposals.n_of_m", { n: settled.length, m: total })}</b>
          </div>
          <div class="pbar"><span style="width:${(settled.length / Math.max(total, 1)) * 100}%"></span></div>
        </div>

        <div class="table" role="table">
          <div class="thead" role="row">
            <span role="columnheader">${t(hass, "card.grade_proposals.col_subject")}</span>
            <span role="columnheader" class="c">${t(hass, "card.grade_proposals.col_forecast")}</span>
            <span role="columnheader" class="c">${t(hass, "card.grade_proposals.col_proposal")}</span>
          </div>
          ${rows.map((r) => this._row(r))}
        </div>

        <div class="legend">
          ${lower ? html`<span><i class="sw lower"></i>${t(hass, "card.grade_proposals.legend_lower")}</span>` : nothing}
          ${higher ? html`<span><i class="sw higher"></i>${t(hass, "card.grade_proposals.legend_higher")}</span>` : nothing}
          ${waiting.length ? html`<span><i class="sw none"></i>${t(hass, "card.grade_proposals.legend_none")}</span>` : nothing}
        </div>
        <div class="foot">${t(hass, "card.grade_proposals.footer")}</div>
      </ha-card>
    `;
  }

  /** Subjects whose grade for this period is given although nobody proposed
   * one, from the subject sensors. */
  private _givenWithoutProposal(
    deviceId: string,
    attribute: "semester_grade" | "final_grade",
    proposals: ProposalRow[]
  ): { subject: string; grade: string }[] {
    return this._resolveAllByTranslationKey(deviceId, "subject_average").flatMap(({ entityId, subject, subjectId }) => {
      const grade = this.hass!.states[entityId]?.attributes[attribute];
      if (typeof grade !== "string" || !grade) return [];
      const proposed = proposals.some((p) =>
        p.subject_id !== undefined && subjectId !== undefined ? p.subject_id === subjectId : p.subject === subject
      );
      return proposed ? [] : [{ subject, grade }];
    });
  }

  private _row(r: Row): TemplateResult {
    const hass = this.hass!;
    const p = r.proposal;
    const grade = p?.proposed ?? r.given;
    const forecastValue =
      typeof r.percentage === "number"
        ? `${formatNumber(r.percentage, hass.language, { maximumFractionDigits: 1 })} %`
        : typeof r.average === "number"
          ? formatNumber(r.average, hass.language, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
          : null;
    const close =
      p?.comparison === "same" && typeof p.to_next_grade === "number" && p.to_next_grade <= CLOSE
        ? p.to_next_grade
        : null;

    const tooltip = p
      ? [
          `${r.subject}: ${p.proposed}`,
          p.teacher ?? "",
          p.date ? formatDate(new Date(`${p.date}T12:00:00`), hass.language, { day: "numeric", month: "short" }) : "",
          p.given ? t(hass, "card.grade_proposals.given", { grade: p.given }) : "",
        ]
          .filter(Boolean)
          .join("\n")
      : r.given
        ? `${r.subject}: ${r.given}\n${t(hass, "card.grade_proposals.given_already")}`
        : `${r.subject}: ${t(hass, "card.grade_proposals.legend_none")}`;

    return html`
      <div class="tr ${grade ? "" : "waiting"}" role="row" title=${tooltip}>
        <span class="subj" role="cell">
          <span class="name">${r.subject}</span>
          ${p?.given
            ? html`<span class="sub">${t(hass, "card.grade_proposals.given", { grade: p.given })}</span>`
            : r.given
              ? html`<span class="sub">${t(hass, "card.grade_proposals.given_already")}</span>`
              : close !== null
                ? html`<span class="sub close"
                    >${t(hass, "card.grade_proposals.close", {
                      d: formatNumber(close, hass.language, { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
                    })}</span
                  >`
                : nothing}
        </span>
        <span class="fc c" role="cell">
          ${typeof r.predicted === "number"
            ? html`<b>${r.predicted}</b>${forecastValue ? html` <span>(${forecastValue})</span>` : nothing}`
            : html`<span>–</span>`}
        </span>
        <span class="c" role="cell">
          ${grade
            ? html`<span class="chip ${r.comparison ?? "same"} ${r.given ? "given" : ""}">${grade}</span>`
            : html`<span class="chip none">–</span>`}
        </span>
      </div>
    `;
  }

  static styles = [
    librusTokens,
    librusSharedStyles,
    css`
      :host {
        --gp-higher: var(--lc-chart-10);
      }
      .progress {
        display: flex;
        flex-direction: column;
        gap: 5px;
      }
      .prow {
        display: flex;
        justify-content: space-between;
        gap: 8px;
        font-size: 0.72rem;
        color: var(--secondary-text-color);
      }
      .prow b {
        color: var(--primary-text-color);
        font-variant-numeric: tabular-nums;
      }
      .pbar {
        height: 6px;
        border-radius: 3px;
        background: var(--lc-track);
        position: relative;
        overflow: hidden;
      }
      .pbar span {
        position: absolute;
        inset: 0 auto 0 0;
        background: var(--lc-brand);
        border-radius: 3px;
      }
      .table {
        display: flex;
        flex-direction: column;
      }
      .thead,
      .tr {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto minmax(3.4rem, auto);
        align-items: center;
        gap: 10px;
      }
      .thead {
        font-size: 0.66rem;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        font-weight: 700;
        color: var(--secondary-text-color);
        padding-bottom: 6px;
        border-bottom: 1px solid var(--divider-color);
      }
      .tr {
        padding: 7px 0;
        border-bottom: 1px solid var(--divider-color);
      }
      .tr:last-child {
        border-bottom: none;
      }
      .c {
        text-align: center;
      }
      .subj {
        display: flex;
        flex-direction: column;
        min-width: 0;
      }
      .subj .name {
        font-size: 0.85rem;
        font-weight: 600;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .tr.waiting .name {
        color: var(--secondary-text-color);
        font-weight: 500;
      }
      .subj .sub {
        font-size: 0.66rem;
        color: var(--secondary-text-color);
      }
      .subj .sub.close {
        color: var(--gp-higher);
      }
      .fc {
        font-size: 0.8rem;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
        color: var(--secondary-text-color);
      }
      .fc b {
        color: var(--primary-text-color);
        font-weight: 700;
      }
      .chip {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 2.2rem;
        height: 1.8rem;
        padding: 0 6px;
        box-sizing: border-box;
        border-radius: 8px;
        font-weight: 800;
        font-size: 0.95rem;
        background: var(--lc-chip-bg);
        color: var(--primary-text-color);
      }
      .chip.lower {
        background: var(--lc-warn);
        color: #fff;
      }
      .chip.higher {
        background: var(--gp-higher);
        color: #fff;
      }
      /* Given, not just proposed. An outline, so it goes with every colour
         above (and e-ink, which has no shadows). */
      .chip.given {
        outline: 1.5px solid var(--lc-brand);
        outline-offset: 2px;
      }
      .chip.none {
        background: transparent;
        border: 1.5px dashed var(--divider-color);
        color: var(--secondary-text-color);
        font-weight: 600;
      }
      .legend {
        display: flex;
        flex-wrap: wrap;
        gap: 6px 14px;
        font-size: 0.68rem;
        color: var(--secondary-text-color);
      }
      .legend:empty {
        display: none;
      }
      .legend span {
        display: inline-flex;
        align-items: center;
        gap: 5px;
      }
      .sw {
        width: 10px;
        height: 10px;
        border-radius: 3px;
        box-sizing: border-box;
      }
      .sw.lower {
        background: var(--lc-warn);
      }
      .sw.higher {
        background: var(--gp-higher);
      }
      .sw.none {
        border: 1.5px dashed var(--divider-color);
      }
      .foot {
        font-size: 0.66rem;
        color: var(--secondary-text-color);
        line-height: 1.35;
      }
      /* E-ink: colour can't carry the meaning - lower is a filled black chip
         with a down arrow, higher a framed chip with an up arrow. */
      :host(.eink) .chip.lower,
      :host(.eink) .sw.lower {
        background: #000;
        color: #fff;
      }
      :host(.eink) .chip.higher,
      :host(.eink) .sw.higher {
        background: #fff;
        color: #000;
        border: 2px solid #000;
      }
      :host(.eink) .chip.lower::after {
        content: "↓";
        font-size: 0.7rem;
        margin-left: 2px;
      }
      :host(.eink) .chip.higher::after {
        content: "↑";
        font-size: 0.7rem;
        margin-left: 2px;
      }
      :host(.eink) .chip.none,
      :host(.eink) .sw.none {
        border: 1.5px dashed #000;
      }
    `,
  ];
}

declare global {
  interface HTMLElementTagNameMap {
    "librus-grade-proposals-card": LibrusGradeProposalsCard;
  }
}
