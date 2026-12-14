import type { ActionConfig, HomeAssistant, LovelaceCardConfig } from "custom-card-helpers";

// custom-card-helpers' Themes type predates `darkMode`, which the real
// frontend has sent for years - augment rather than casting at every call site.
declare module "custom-card-helpers" {
  interface Themes {
    darkMode?: boolean;
  }
}

/**
 * Card config. `device_id` is the only field every card reads; the rest
 * are optional per-card overrides surfaced by `librus-card-editor` (see
 * `utils/card-editor.ts` for which card exposes which). All optional, so
 * a bare `{ type: ... }` stays valid.
 */
export interface LibrusCardConfig extends LovelaceCardConfig {
  device_id?: string;
  /** Header title override. */
  title?: string;
  /** Numeric Librus subject id, for the per-subject cards. */
  subject_id?: number;
  /** Row cap for the list cards. */
  max_items?: number;
  /** Forward-looking window, in days (Agenda). */
  days_ahead?: number;
  /** Announcements card: opening an unread notice doesn't mark it read in Librus. */
  keep_unread?: boolean;
  /** Timetable changes card: hide the last few changes (shown by default). */
  hide_past?: boolean;
  /** Older spelling of `hide_past` (`show_past: false`), still honoured from YAML. */
  show_past?: boolean;
  /** History window, in days (grade trend). */
  days?: number;
  /** Target average for the grade-goal card. */
  target?: number;
  /** Which mailbox the Messages card reads. */
  mailbox?: string;
  /** Include Saturday in the week-timetable / lesson-time cards. */
  show_saturday?: boolean;
  /** Homework assignments / checklist cards: also list homework past its due date (hidden by default). */
  show_overdue?: boolean;
  /** Catch up card: every absence of the last 3 weeks, not just the latest (integration 0.12.60+). */
  all_absences?: boolean;
  /** Justifications card: show the "Write to the homeroom teacher" button
   * (also needs the integration's "Allow sending messages (beta)" on). */
  write_to_tutor?: boolean;
  /** View badges: status badge hidden while OK; lucky badge only for the student's number. */
  hide_ok?: boolean;
  only_yours?: boolean;
  /** Justifications card: the name signed under "Z poważaniem," in the
   * message to the homeroom teacher. Seeds the form's signature field; the
   * field (remembered per browser) can override it for one message. */
  signature?: string;
  /** Week timetable: show bell schedule times beneath lesson numbers. */
  show_hours?: boolean;
  /** Week timetable: `grid` (default) or `timeline`. Grades by subject (the
   * Subjects view only): `list` (default), `expand` or `months`. */
  layout?: "grid" | "timeline" | "list" | "expand" | "months";
  /** Grade log: also list descriptive grades (off by default). */
  show_descriptive?: boolean;
  /** Grade log / Descriptive grades: don't show who gave each grade. */
  hide_teacher?: boolean;
  /** Comma-separated category keywords the exam-countdown card treats as an exam. */
  exam_keywords?: string;
  /** Comma-separated category keywords - grade-log/subject-grades keep a grade if its category matches any. */
  category_filter?: string;
  /** Sort order for the list cards that support it ("newest" default). */
  sort?: "newest" | "oldest" | "given";
  /** Attendance colours: at or above this % is good (default 90). */
  good_above?: number;
  /** Attendance colours: below this % is bad (Attendance 75, Attendance by subject 50). */
  bad_below?: number;
  /** Report card: the average the distinction needs (default 4.75). */
  honours?: number;
  /** Attendance heatmap: show only the last N weeks (default: the whole school year). */
  weeks?: number;
  /** Month calendar: leave out the cancelled lessons and substitutions. */
  hide_changes?: boolean;
  /** Which tone the Hero/Archetype card shows ("archetype" default). */
  mode?: "archetype" | "hero";
  /** Semester in numbers card: which semester ("auto" = the current one). */
  semester?: "auto" | "1" | "2" | "year";
  /** Tap behaviour for the glanceable cards (navigate / more-info / url / call-service).
   * Configured via YAML - see the README. */
  tap_action?: ActionConfig;
  /** Overrides the header icon (any `mdi:...` name). Universal - see `LibrusBaseCard`. */
  icon?: string;
  /** Hides the card's header row entirely. Universal - see `LibrusBaseCard`. */
  hide_header?: boolean;
  /** Shrinks padding and drops subtitles for a denser dashboard. Universal - see `LibrusBaseCard`. */
  compact?: boolean;
  /** Hides the header's icon badge. Universal. */
  hide_icon?: boolean;
  /** Hides the line under the title. Universal. */
  hide_subtitle?: boolean;
  /** Any CSS color ("#e91e63", "teal") replacing the indigo accent. Universal. */
  accent_color?: string;
  /** For e-paper screens (eink-styles.ts): true / "bw", "gray", "red", "yellow" or "color". Universal. */
  eink?: boolean | string;
  /** Text size: "normal" / "large" / "larger" / "largest" or a factor (1.2). Universal. */
  text_size?: string | number;
  /** Card language ("pl", "en"), whatever Home Assistant uses. Universal. */
  language?: string;
  /** Height limit of the scrolling lists, in px (320 by default). */
  list_height?: number;
  /** Shortens an entry's text to this many lines, with an ellipsis. Universal. */
  max_lines?: number;
  /** Shortens an entry's title (its bold first line) the same way. Universal. */
  title_max_lines?: number;
  /** Hides the colour legend under the attendance charts and the grade radar. */
  hide_legend?: boolean;
  /** Hides teachers' comments under grades and notes. */
  hide_comments?: boolean;
  /** Behaviour grade card: hides the month strip. */
  hide_history?: boolean;
  /** Hides the "Librus not responding" strip under the header. Universal - see `LibrusBaseCard`. */
  hide_outage_warning?: boolean;
  /** First-lesson card: device_id -> display name. */
  names?: Record<string, string>;
  /** First-lesson card: which students to show, in this order (YAML only). */
  devices?: string[];
  /** Family card: device_id -> dashboard path opened when that child's row is tapped. */
  links?: Record<string, string>;
  /** Family card: leave these out of every child's row. */
  hide_exams?: boolean;
  hide_homework?: boolean;
  hide_absences?: boolean;
  hide_grades?: boolean;
  hide_messages?: boolean;
  /** Recent activity card: leave these kinds out (with hide_grades,
   * hide_absences, hide_homework, hide_messages), and hide the filter chips. */
  hide_agenda?: boolean;
  hide_plan?: boolean;
  hide_notes?: boolean;
  hide_filters?: boolean;
  /** Cards with subjects: no subject colours (integration 0.12.44+). */
  hide_subject_colors?: boolean;
  hide_lucky?: boolean;
  /** First-lesson card: hide the classroom. */
  hide_room?: boolean;
  /** First-lesson card: show only the next school day. */
  only_tomorrow?: boolean;
  /** Grades by subject: which view opens first ("subjects" default). */
  default_view?: "subjects" | "recent" | "final";
  /** Grades by subject: which tabs to show (YAML only; one entry = no tabs). */
  views?: ("subjects" | "recent" | "final")[];
  /** Grades by subject: the order of the subjects ("name" default). */
  subject_sort?: "name" | "average" | "average_asc" | "recent";
  /** Grades by subject: show the dates under the grades from the start. */
  show_dates?: boolean;
  /** Grades by subject: no weight digit on the grades. */
  hide_weights?: boolean;
  /** Grades by subject: also list subjects with no grades this year. */
  show_empty?: boolean;
  /** AI summary card: headline, warning and to-dos only (no section tabs). */
  summary_only?: boolean;
  /** AI summary card: hide the "Generate now" button. */
  hide_generate?: boolean;
  /** AI summary card: which text with "Written to: Parent and student" (auto = the main one). */
  version?: "auto" | "parent" | "student";
}

/** Entity registry entry shape available on `hass.entities` (HA 2024.8+). */
export interface EntityRegistryEntry {
  entity_id: string;
  device_id?: string;
  platform?: string;
  translation_key?: string;
  hidden?: boolean;
  disabled_by?: string | null;
}

export interface DeviceRegistryEntry {
  id: string;
  name?: string;
  name_by_user?: string | null;
  /** Config entry ids this device belongs to - for librus-achievements-card
   * to tell which config entry (student) a `librus_synergia_achievement_
   * unlocked` bus event's `entry_id` belongs to, since that event is
   * fired domain-wide (all students), not scoped to one device the way
   * entity state updates already are. */
  config_entries?: string[];
}

/**
 * `custom-card-helpers`'s HomeAssistant type predates the entity/device
 * registry dictionaries the frontend now exposes - extend it locally
 * rather than widening every call site to `any`.
 */
export interface LibrusHass extends HomeAssistant {
  entities: Record<string, EntityRegistryEntry>;
  devices: Record<string, DeviceRegistryEntry>;
}
