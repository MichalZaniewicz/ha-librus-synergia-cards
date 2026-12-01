import { css } from "lit";

/**
 * Styles of the extra looks of the Subjects view in the grades-by-subject card
 * (`layout: expand` and `layout: months`). Tokens only (`--lc-*`, HA variables).
 * Class names are unique across the repo because `eink-styles.ts` applies to all
 * cards; `.srow` is the one positioned ancestor of a chip and of its box (the
 * arrow is placed from their offsets), so `.xbody`, `.glist` and `.grow` must
 * not get a `position`.
 */

/** Expandable subjects (`layout: expand`). */
export const gbsExpandStyles = css`
  .xp .srow.open {
    background: var(--lc-chip-bg);
    border-radius: 12px;
    margin: 2px -8px;
    padding: 10px 8px 12px;
    border-top-color: transparent;
  }
  .xp .srow.open + .srow {
    border-top-color: transparent;
  }
  /* With list_height the open block (8 px wider on each side) must not be clipped by the
     scrolling box: it gets a gutter of 8 px on the left and 16 px on the right (the
     block, then 8 px for the scrollbar), the content stays where it was. */
  .scroll-list.xscroll {
    margin-inline: -8px;
    padding-inline: 8px 16px;
  }
  .xhead {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto 20px;
    column-gap: 8px;
    row-gap: 2px;
    align-items: start;
    cursor: pointer;
    border-radius: 10px;
    -webkit-tap-highlight-color: transparent;
  }
  .xhead.nogo {
    cursor: default;
  }
  .xhead .sname {
    grid-column: 1;
  }
  .xhead .avg {
    grid-column: 2;
    grid-row: 1 / span 2;
  }
  .xhead .xchev {
    grid-column: 3;
    grid-row: 1 / span 2;
    align-self: center;
    --mdc-icon-size: 20px;
    color: var(--secondary-text-color);
    transition: transform 0.18s;
  }
  .xhead.nogo .xchev {
    visibility: hidden;
  }
  .xp .srow.open .xchev {
    transform: rotate(180deg);
    color: var(--lc-brand);
  }
  .xhead .xmeta {
    grid-column: 1;
    font-size: 0.68rem;
    color: var(--secondary-text-color);
    font-variant-numeric: tabular-nums;
  }
  .xhead .xmeta.none {
    font-style: italic;
  }
  .xhead .xchips {
    grid-column: 1 / -1;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 5px;
    margin-top: 5px;
    min-height: 24px;
  }
  .xchips .grade-chip {
    min-width: 24px;
    height: 24px;
    border-radius: 7px;
    font-size: 0.74rem;
  }
  .xchips .xmore {
    font-size: 0.68rem;
    font-weight: 700;
    color: var(--secondary-text-color);
  }
  .xchips .fins {
    margin-left: auto;
    padding-top: 0;
  }

  .xbody {
    margin-top: 11px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .xsum {
    display: flex;
    flex-direction: column;
    gap: 3px;
    font-size: 0.76rem;
    line-height: 1.45;
  }
  .xsum .muted {
    color: var(--secondary-text-color);
    font-size: 0.72rem;
  }
  .xsum .muted.note {
    font-size: 0.68rem;
    font-style: italic;
    line-height: 1.35;
    margin-top: 2px;
  }
  .glist {
    display: flex;
    flex-direction: column;
    gap: 2px;
    --chipcol: 2.25rem;
  }
  .glist.haspts {
    --chipcol: 5.5rem;
  }
  .glist .day {
    margin: 8px 0 2px;
  }
  .glist .day:first-child {
    margin-top: 0;
  }
  .grow {
    display: grid;
    grid-template-columns: minmax(var(--chipcol), max-content) minmax(0, 1fr);
    gap: 9px;
    align-items: start;
    text-align: left;
    width: calc(100% + 12px);
    margin: 0 -6px;
    padding: 5px 6px;
    border: 0;
    border-radius: 9px;
    background: none;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  .grow .grade-chip {
    justify-self: start;
  }
  .grow .gbody {
    display: block;
    min-width: 0;
    padding-top: 4px;
  }
  .grow .row1 .l {
    font-size: 0.75rem;
    line-height: 1.3;
    min-width: 0;
    font-weight: 600;
  }
  .grow .quote {
    display: block;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  @media (hover: hover) {
    .grow:hover {
      background: var(--card-background-color);
    }
  }
  /* The selected row keeps the chip's own background visible: a brand outline, no fill. */
  .grow.sel,
  .grow.sel:hover {
    background: var(--card-background-color);
    box-shadow: inset 0 0 0 1.5px var(--lc-brand);
  }
  .xhead:focus-visible,
  .grow:focus-visible {
    outline: 2px solid var(--lc-brand);
    outline-offset: 2px;
  }
  .glist .explain.grade {
    margin: 4px 0 6px;
  }
  @media (prefers-reduced-motion: reduce) {
    .xhead .xchev {
      transition: none;
    }
  }
  @container (max-width: 360px) {
    .glist.haspts {
      --chipcol: 3.75rem;
    }
  }
`;

/** Month by month (`layout: months`): a strip of month columns under each subject's head.
 * The strip and its cells are not positioned, so the chips and the grade box share one
 * positioned ancestor (the subject's row) and the box's arrow can find its chip. */
export const gbsMonthsStyles = css`
  .bymonth .srow .shead {
    margin-bottom: 5px;
  }
  .mhead,
  .mstrip {
    display: grid;
    grid-template-columns: repeat(var(--n, 5), minmax(0, 1fr));
  }
  .mhead {
    padding-bottom: 6px;
    font-size: 0.62rem;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--secondary-text-color);
  }
  .mh {
    text-align: center;
    min-width: 0;
    box-sizing: border-box;
  }
  .mh span {
    display: inline-block;
    padding: 3px 6px;
    border-radius: 999px;
  }
  .mh.now span {
    background: var(--lc-brand-bg);
    color: var(--lc-brand-strong);
  }
  .mh.future {
    opacity: 0.8;
    font-weight: 600;
  }
  /* Vertical scrolling only: a sticky header in one axis is safe on iOS too. */
  .scroll-list .mhead {
    position: sticky;
    top: 0;
    z-index: 1;
    background: var(--card-background-color);
  }
  .mcell {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    align-content: flex-start;
    gap: 6px;
    padding: 5px 2px;
    min-width: 0;
    min-height: 34px;
    box-sizing: border-box;
  }
  .mcell.now {
    background: var(--lc-chip-bg);
    border-radius: 6px;
  }
  /* Whole year: ten narrow columns - a tall grey bar looks like a disabled field, so only
     the header pill marks the current month. */
  .bymonth.y .mcell.now {
    background: none;
  }
  .mcell.split,
  .mh.split {
    border-left: 1.5px dashed var(--divider-color);
  }
  .mgap {
    display: block;
    width: 10px;
    height: 2px;
    border-radius: 1px;
    background: var(--divider-color);
    margin-top: 11px;
  }
  .bymonth .grade-chip {
    min-width: 24px;
    height: 24px;
    border-radius: 7px;
    font-size: 0.74rem;
    padding: 0 3px;
    max-width: 100%;
  }
  /* Never wider than the cell. (Not on the chip itself: its "edited" dot sits outside.) */
  .bymonth .grade-chip .pv {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .bymonth .grade-chip.points {
    font-size: 0.66rem;
    gap: 0;
    padding: 0 3px;
  }
  /* Whole year: ten columns of about 35 px - a point chip ("100%") must fit one. */
  .bymonth.y .mcell {
    padding-left: 1px;
    padding-right: 1px;
  }
  .bymonth.y .grade-chip.points {
    font-size: 0.62rem;
    padding: 0 2px;
  }
  .bymonth .grade-chip.edited::after {
    width: 6px;
    height: 6px;
    top: -2px;
    left: -2px;
  }
  .bymonth .gc.sel .grade-chip {
    outline-offset: 1px;
  }
  .bymonth .mcell .gc {
    min-width: 0;
  }
  @container (max-width: 340px) {
    .bymonth.y .grade-chip .pc {
      display: none;
    }
  }
`;
