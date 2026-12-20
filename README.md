# Librus Synergia Cards

<p align="center">
  <img src="https://raw.githubusercontent.com/MichalZaniewicz/ha-librus-synergia-cards/main/docs/hero-banner.svg" alt="Librus Synergia Cards">
</p>

Custom Lovelace cards for [`ha-librus-synergia`](https://github.com/MichalZaniewicz/ha-librus-synergia) (the
`librus_synergia` integration) - purpose-built widgets instead of wiring its sensors and calendars into
generic entity/gauge cards by hand.

> [!TIP]
> ⭐ **Enjoying these cards?** Every star is real motivation to keep building new features :)
>
> ☕ Want to say thanks another way? You can [buy me a coffee](https://buymeacoffee.com/zanula).

<!-- The badge lives OUTSIDE the alert on purpose: Home Assistant/HACS rewrites a GitHub alert
into <ha-alert> and drops every child whose textContent is empty, which silently removes any
<img> placed inside it. -->

[![Star this repo](https://img.shields.io/github/stars/MichalZaniewicz/ha-librus-synergia-cards?style=for-the-badge&logo=github&label=STAR%20THIS%20REPO&labelColor=555555&color=4f46e5)](https://github.com/MichalZaniewicz/ha-librus-synergia-cards) [![Buy me a coffee](https://img.shields.io/badge/BUY%20ME%20A%20COFFEE-FFDD00?style=for-the-badge&logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/zanula)

<p align="center">
  <a href="https://my.home-assistant.io/redirect/hacs_repository/?owner=MichalZaniewicz&repository=ha-librus-synergia-cards&category=plugin"><img alt="Open your Home Assistant instance and open this repository inside the Home Assistant Community Store." src="https://my.home-assistant.io/badges/hacs_repository.svg"></a>
</p>

## A school dashboard, ready-made

<p align="center">
  <img src="https://raw.githubusercontent.com/MichalZaniewicz/ha-librus-synergia-cards/main/docs/trailer.webp" alt="Librus Synergia Cards trailer: 65 cards, light and dark, English and Polish, the visual editor">
</p>

77 cards built for one job: showing a child's school life from Librus on a Home Assistant dashboard. Today's lessons and what changed, grades with a report card forecast, attendance, messages, homework, tests and the lucky number. Every card follows your light or dark theme, speaks English, Polish, Ukrainian, Portuguese, Russian, German or French, and is set up in the visual editor, without YAML. With more than one child, each card picks a student, and some show all of them at once.

The cards read the entities of the [Librus Synergia integration](https://github.com/MichalZaniewicz/ha-librus-synergia), so install that first.

## Meet the cards

![Preview of the Librus Synergia cards](https://raw.githubusercontent.com/MichalZaniewicz/ha-librus-synergia-cards/main/docs/screenshots/cards-overview-dark.png)

## Cards

| Card | `type` | What it shows |
|---|---|---|
| Grade average | `custom:librus-grades-card` | Overall average (weighted, or arithmetic if the integration's average mode says so) and per-subject averages with comparison bars (a subject graded in points shows its percentage) |
| School trips | `custom:librus-school-trips-card` | The next school trip - date, how the class travels, the route and the coordinator - with a "tomorrow" / "in N days" badge, and the trips after it. Options: title, how many trips to list. Needs `ha-librus-synergia` 0.12.0+ (Next school trip sensor) |
| Test revision | `custom:librus-exam-prep-card` | Tests of the coming days, each with the topics to revise: the lessons taught in that subject since the previous test, the ones the student missed marked, and how many lessons of the subject are left before it (integration 0.12.50+). The soonest test is open; tap any other to open it. Options: title, how many days ahead (default 14). Needs `ha-librus-synergia` 0.12.1+ (Next exam sensor with topics) |
| School documents | `custom:librus-school-documents-card` | The forms and regulations the school shares with parents, newest first, "new" for a week after they're added; a tap downloads the document through Home Assistant (needs `ha-librus-synergia` 0.12.5+; with an older one it opens the document in Synergia, which works only where the browser is logged in to Librus). Options: title, how many to list (default 6). Needs `ha-librus-synergia` 0.12.0+ (School documents sensor) |
| Library | `custom:librus-library-card` | The books the school library lent to the student, with author and lending date, and how long until the school year ends - in its last 30 days a reminder to return them turns amber. Librus's own due date isn't shown: for textbooks lent for the year it's nominal. Options: title. Needs `ha-librus-synergia` 0.12.10+ (Library books sensor) |
| Cancelled lessons | `custom:librus-cancelled-lessons-card` | Every lesson cancelled or covered by a substitute this school year, not just the two timetable weeks: the counts and the share of lessons cancelled, the subjects ranked with cancelled and substituted lessons on one bar, and a column per month of the school year. Options: title, how many subjects (default 6). Needs `ha-librus-synergia` 0.12.10+ (Cancelled lessons sensor) |
| Justifications | `custom:librus-justifications-card` | The days still to excuse (nothing sent yet), then the justifications sent with the school's decision (waiting, accepted, rejected). Turn on **Show the 'Write to the homeroom teacher' button** in the card options (and "Allow sending messages (beta)" in the integration) and that button sends an ordinary Wiadomości message (in Polish, second click confirms) listing the ticked days with their lessons and your reason, signed with your name; the days then show as written about, and read, from the outbox. It isn't a Librus e-Usprawiedliwienie (only the Librus app with a Konto LIBRUS sends those), so it's for schools that accept a justification by message. Options: title, how many to list (default 5), show the write button, a `signature` (your name signed under the message - it also appears in the form, remembered in this browser). Needs `ha-librus-synergia` 0.12.0+ (Absence justifications sensor) |
| Month calendar | `custom:librus-month-calendar-card` | A month grid with coloured dots for tests, quizzes, trips, meetings and other Agenda entries, homework due dates and days off; arrows switch the month, tapping a day lists its entries. Tests and quizzes are recognised by the school's own Agenda category names. With `ha-librus-synergia` 0.12.10+, cancelled lessons and substitutions show as red and amber rings, with the lessons listed under the day. Options: title, hide the lesson changes, hide the absences. A day off that frees only some lessons (`ha-librus-synergia` 0.12.19+, e.g. "Rekolekcje (lekcje 3–4)") is listed but not shaded as a day off. With `ha-librus-synergia` 0.12.28+, days with an absence get a bar under the date - red while an absence still needs excusing, amber when excused, blue for a late arrival - and tapping the day lists the lessons. |
| Catch up | `custom:librus-catch-up-card` | After the latest absence: the lessons missed with their topics and the homework given meanwhile, grouped by subject, each with a tick-box (kept in this browser) and a progress bar. Options: title, `all_absences` (every absence of the last 3 weeks, not just the latest - needs 0.12.60+). Needs `ha-librus-synergia` 0.12.2+ (Lesson topics sensor with `catch_up`) |
| What was taught | `custom:librus-lesson-topics-card` | The topics of one school week, day by day and lesson by lesson. The arrows go back week by week through the school year and a list narrows it to one subject; lessons the student missed are marked, so it doubles as a "what to catch up on" list. Options: title. Needs `ha-librus-synergia` 0.12.0+ (Lesson topics sensor); weeks before the last month need 0.12.60+ (`get_lesson_topics` action) |
| Grade log | `custom:librus-grade-log-card` | Every grade from every subject, newest first, one chronological list (point grades as "17/20 85%"). A grade the teacher edited after giving it (a "bz" turned into a 5) comes back to the top with the day of the change and "changed from bz" - needs `ha-librus-synergia` 0.12.42+ |
| Subject grades | `custom:librus-subject-grades-card` | Every grade from ONE subject you pick in the card's own config (point grades as "17/20 85%"); edited grades come back to the top, as in the Grade log |
| Grade trend | `custom:librus-grade-trend-card` | How the overall (or one subject's) average has moved over the last 60 days, from its own state history For a subject graded in points (`ha-librus-synergia` 0.12.19+) it charts the daily percentage from long-term statistics, with the next grade's threshold as a dashed line. |
| Grade goal | `custom:librus-grade-goal-card` | Progress ring toward a target average you pick (overall or one subject), plus a rough "how many more top grades" estimate For a subject graded in points (0.12.19+) the goal is a grade - `target` rounded up - whose threshold comes from the subject's scale, with a hint like "5× 20/20" (full-score tests of the usual size) to get there. |
| Grade simulator | `custom:librus-grade-simulator-card` | Tap a grade + weight and see where the chosen subject's average would land (rough estimate) For a subject graded in points (0.12.19+) a slider sets the next score in percent instead, and the card shows the new percentage and the forecast grade on the subject's scale. |
| Semester in numbers | `custom:librus-semester-card` | The whole semester on one card: the average with its change over the last 30 days, a week-by-week line and the distance to an honours average, the semester's progress, grades counted up (sixes, tests and their average, pluses, corrections, grades a week) with a 1-6 distribution, the best and weakest subjects, attendance with absences by weekday and the days since the last one, and lessons held and cancelled, praise and remarks, badges, homework, tests still to come, substitutions and library books. Shows the current semester (the second one also over the summer) or the one you pick. Options: title, semester. Needs `ha-librus-synergia` 0.12.26+ (`semester_summary`) |
| Semester comparison | `custom:librus-semester-comparison-card` | Semester 1 vs 2 average per subject, side by side, with the change - fills in as semester 2 data lands A subject graded in points (0.12.19+) shows each semester's percentage. |
| Grade distribution | `custom:librus-grade-distribution-card` | Histogram - how many 6s/5s/4s/... across every subject. With the integration's point grade forecast thresholds (`ha-librus-synergia` 0.12.17+), point grades count too, each in the grade its percentage maps to - on the subject's own scale when it has one (0.12.19+) |
| Grade profile (radar) | `custom:librus-grades-radar-card` | Every subject's average on one spider/radar chart, so a strong or weak subject stands out at a glance. With the integration's point grade forecast thresholds (`ha-librus-synergia` 0.12.17+), a subject graded in points sits at its forecast grade (percentage in the tooltip). Subjects that shorten to the same label get the word that tells them apart ("Ang" / "Ang zaw") |
| Grades by category | `custom:librus-grade-category-distribution-card` | A ranked horizontal bar chart of how the year's grades split across categories (Sprawdzian/Kartkówka/Odpowiedź/...), point grades included |
| Grades by subject | `custom:librus-grades-by-subject-card` | The grade book of the year, subject by subject: every grade of every subject as a chip (weight, correction, edit and not-averaged marks, point grades with their percentage, descriptive grades), the subject's average, its term and year grades (proposed ones dashed) and, in mixed subjects, the points share. Semester 1 / Semester 2 / Whole year, optional dates under the grades, and three views: *Subjects*, *Latest* (newest first, by day) and *Final* (one table of both semester averages, the year average, term and year grades). The *Subjects* view has three looks (`layout`): the list of chips, expandable subjects or a month-by-month grid. Tap a grade for its details (teacher, weight, points, change, which grade it corrects) or a subject's name for its averages and forecast ("2 more sixes to reach a 5"). Options below. Needs `ha-librus-synergia` 0.12.37+ for the weights. The semester of a grade is worked out from its date (see [Status](#status)) |
| Grades month by month | `custom:librus-grades-by-month-card` | One stacked bar per month of the school year: how many 1s to 6s came in, with that month's average above the bar. Every subject, or one picked in the editor |
| Subject trends | `custom:librus-subject-trends-card` | A small line of every subject's average over the last 30 days (option `days`) with the change, biggest movers first. Comes from the subject sensors' own history, so it needs the recorder |
| What weighs in the average | `custom:librus-grade-weight-card` | How much each grade category (test, quiz, answer...) weighs in a subject's average - its weight times its grades, as a share - and the average within it. A drop-down on the card switches subjects or shows all together. Needs `ha-librus-synergia` 0.12.37+ (grade weights) |
| Latest grade | `custom:librus-latest-grade-card` | The most recent grade across all subjects (a point grade too, as "17/20"), with the teacher's comment if any |
| Behaviour grade | `custom:librus-behaviour-grade-card` | The formal "ocena zachowania" - distinct from the free-text notices below - with a month strip of the school year |
| Descriptive grades | `custom:librus-descriptive-grades-card` | Non-numeric descriptive assessment, for schools that use it |
| Report card forecast | `custom:librus-report-card-card` | The report card the averages point to: a tile per subject with the forecast grade (red when heading for a 1, amber when it dropped recently), the forecast report-card average with progress towards a distinction (4.75), and the subjects where one grade changes something. Thresholds come from the integration's options (requires `ha-librus-synergia` 0.12.0+). A subject graded in points shows its percentage once the integration's point grade forecast thresholds are set (0.12.17+) |
| Grade proposals | `custom:librus-grade-proposals-card` | The teachers' semester or year-end grade proposals as a report card table, next to the forecast from the averages: orange when a proposal is lower than the forecast, blue when higher, a dashed dash for subjects still waiting, how many are given so far and their average. A grade given without a proposal shows in its place, outlined. A subject one step from the next grade says how close it is (requires `ha-librus-synergia` 0.12.64+) |
| Best & weakest subject | `custom:librus-subject-spotlight-card` | The two extremes by average, side by side - computed from the per-subject average sensors. With the integration's point grade forecast thresholds (`ha-librus-synergia` 0.12.17+), subjects graded in points are ranked too: by forecast grade first, a point-graded tile shows its percentage |
| Attendance | `custom:librus-attendance-card` | Percentage, unexcused count and excused count as their own stat tiles (requires `ha-librus-synergia` 0.4.19+), late arrivals as a fourth tile (hover: this semester; requires 0.12.48+, takes the place of the record count), full per-type breakdown below (excused absences in their own color, distinct from unexcused), and a per-semester breakdown with late arrivals per semester |
| Attendance tile | `custom:librus-attendance-tile-card` | Compact single-row tile - unexcused absence count + percentage, with excused ones called out separately (requires `ha-librus-synergia` 0.4.19+) |
| Attendance heatmap | `custom:librus-attendance-heatmap-card` | A GitHub-contributions-style calendar of the school year so far, one square per school day colored by that day's worst attendance status (requires `ha-librus-synergia` 0.4.20+) |
| Absences by weekday | `custom:librus-attendance-weekday-card` | Which weekday absences/lates tend to land on - each weekday's bar split into its own excused/unexcused/late segments (requires `ha-librus-synergia` 0.4.21+) |
| Absences by subject | `custom:librus-attendance-subject-card` | Ranked bar per subject showing which one is missed most often, split into excused/unexcused (requires `ha-librus-synergia` 0.7.7+) |
| Attendance by subject | `custom:librus-subject-attendance-card` | A tile per subject with the % of lessons attended, coloured green / amber / red (below 50%); subjects with fewer than 5 lessons greyed out (requires `ha-librus-synergia` 0.9.0+). With 0.12.22+ each tile also says how many more lessons can be missed this semester before more than half are missed ("3 left", amber at 3 or fewer, red once over half) - an estimate from the timetable |
| School day | `custom:librus-school-day-card` | Today's lessons as a strip of cells with short subject names - or the next school day's once school is out: the current lesson highlighted, past ones dimmed, cancelled ones struck through, substitutions, room changes and moved lessons outlined. Below: the lesson now (and minutes left), the break before the next one, or the first lesson and when it starts |
| Behaviour notices | `custom:librus-behaviour-notices-card` | Recent "uwagi" with category and sentiment (positive/negative/neutral) |
| Behaviour notices tile | `custom:librus-behaviour-notices-tile-card` | Compact single-row tile - count + latest category |
| Messages | `custom:librus-messages-card` | Unread counts across every Wiadomości mailbox, with a preview of recent messages from the chosen mailbox (inbox by default; 6 shown, `max_items` up to 50 - how many the integration fetches is its *Messages to fetch per mailbox* option, 10 by default, 0.12.17+) - click one to load its full content (requires `ha-librus-synergia` 0.4.11+; this marks the message read in Librus, exactly like opening it in the Librus app). A paperclip badge marks messages with an attachment; the expanded view shows its real filename (requires 0.7.2+); with 0.12.0+ a tap on the file name downloads it to your device, without saving it in Home Assistant or opening the message in Librus. Tap a mailbox chip to switch to it; with a newer integration there are also *Sent* (with the recipient) and *Archive* (past school years), and mailboxes your account doesn't have are hidden. A mailbox with no messages (or, for the count-only ones, nothing unread) is greyed out. With `ha-librus-synergia` 0.12.22+ an unread message has a small envelope button that marks it read without opening it, and with more than one unread there's **Mark all as read**. A message the sender withdrew (Librus replaces its text with "Wiadomość usunięta przez nadawcę...") shows greyed out as *Withdrawn by the sender* with the date, and doesn't open. Files in archived messages can't be downloaded here - Librus doesn't allow it outside Synergia - so the card lists them without a download. In *Sent*, a message from the last 30 days says whether it has been read (and by how many recipients; the names show on hover) - needs a newer integration **Writing (beta, `ha-librus-synergia` 0.12.12+):** while *Allow sending messages (beta)* is on under the integration's Configure, an opened inbox message has **Reply** (the answer goes to its sender, in its thread) and the header has **Write** - a new message with the recipient picked from a searchable drop-down (class tutor, the student's teachers with their subjects, school staff). Sending always takes a second, confirming click; afterwards a small bar offers **Withdraw**. |
| Messages tile | `custom:librus-messages-tile-card` | Compact single-row tile - unread count + latest sender/topic |
| Timetable changes | `custom:librus-substitutions-card` | Substitutions, cancelled lessons, room changes and moved lessons from the timetable calendar - the next days (`days_ahead`, default 7) with filter chips, plus the last few changes (`hide_past: true` hides them). Below them, the school's own "Zastępstwa", "Alerty" and "Usprawiedliwienia" mailboxes when the school uses them (click a message to load it in full). With `ha-librus-synergia` 0.12.10+, a line with the school year's totals (cancelled, substitutions, the subject with the most changes) opens the year's latest changes. |
| Announcements | `custom:librus-announcements-card` | The school notice board - unread notices in bold with a green dot, read ones dimmed (needs `ha-librus-synergia` 0.12.5+; older versions show unread ones only). Click one to expand its full content. With `ha-librus-synergia` 0.12.17+, opening an unread notice also marks it read in Librus (as opening it there does - `keep_unread: true` turns that off), and a "Mark all read" button marks the rest |
| Announcements tile | `custom:librus-announcements-tile-card` | Compact single-row tile - unread count + latest subject |
| Homework assignments | `custom:librus-homework-assignments-card` | Real "zadania domowe" with due dates - distinct from the general agenda feed. Homework drops off the day after its due date (`show_overdue: true` keeps last month's). Files a teacher attached are listed under each homework; a tap downloads one (needs a newer integration) |
| Homework checklist | `custom:librus-homework-checklist-card` | The same list with a tick-box per item, soonest first; ticked items drop to the bottom. Homework drops off the day after its due date - `show_overdue: true` keeps the overdue ones (after the upcoming, unticked first, most recent first) for as long as the integration's Homework to-do list keeps them: a week after the due date from integration 0.12.54, a month without the to-do list. With `ha-librus-synergia` 0.11.0+ the ticks go to its Homework to-do list, so every device sees the same; on older versions they stay in this browser. Files a teacher attached are listed under the homework; a tap downloads one without ticking the homework off (needs a newer integration) |
| What's new | `custom:librus-recent-activity-card` | A timeline of everything in the gradebook, grouped by day with a filter chip per kind: grades (point grades as "17/20 (85%)"; an edited grade comes back to the top with "changed from bz"), absences and late arrivals, homework, new Agenda entries, timetable changes, messages, announcements and notes. Each kind can be switched off in the editor, and the chips hidden (`hide_filters`). Absences, Agenda entries and timetable changes need `ha-librus-synergia` 0.12.42+; Agenda entries and timetable changes show from the day the integration first sees them (Librus gives no date for that) |
| Today's lessons | `custom:librus-today-lessons-card` | A timeline of today's timetable, highlighting the current lesson. Marks cancelled lessons, substitutions (with what they replace), room changes ("room 12 → 21") and moved lessons. A free period between lessons (30 minutes or more, e.g. after a cancelled lesson) shows as *Free period* with its length. Activities outside the timetable (extra activities, individualised learning path, one-to-one teaching; integration 0.12.34+) are listed at their own times with an *outside the timetable* tag. |
| Next lesson | `custom:librus-next-lesson-tile-card` | A single-row tile with the next (or current) lesson, for denser dashboards |
| Agenda | `custom:librus-agenda-card` | Upcoming terminarz events, grouped by date |
| Next exam | `custom:librus-exam-countdown-card` | A countdown to the next test/exam - uses the integration's `next_exam` sensor when present, otherwise scans the Agenda feed for "[Sprawdzian]"-tagged items. With integration 0.12.50+ it also says how many lessons of the subject are left before each test |
| Tests this semester | `custom:librus-exam-weeks-card` | Tests and quizzes week by week across the semester, from the Agenda: past weeks solid, the rest faded, this week outlined, a dashed line at a heavy week (3+), and how many are left |
| Free days | `custom:librus-free-days-card` | A countdown to the next school break, plus a short list of the next few. During a break it says it's on and until when |
| Free days tile | `custom:librus-free-days-tile-card` | Compact single-row tile - days until the next break, or the break that's on now and its last day |
| Week timetable | `custom:librus-week-timetable-card` | The whole week's lesson grid at a glance, with the lesson happening right now highlighted; substitutions, room changes and moved lessons are outlined (details in the tooltip). Arrows move to earlier and later weeks (up to 12 either way). Days off are labelled under the date and their lessons hatched - a whole day or only the lessons it frees ("Rekolekcje · l. 3–4"). Activities outside the timetable (integration 0.12.34+) get their own row under the lessons, with their start time. Layout `timeline` shows the lessons on a time axis instead, with tests and trips above each day, the activities outside the timetable at their own times, and a "now" line. Options: layout, show Saturday, show lesson hours (requires the school's `bell_schedule` attribute) |
| Today's schedule | `custom:librus-bell-schedule-card` | The day's period grid (bell times) with each period's subject and room from the timetable, current period highlighted, past ones dimmed; once the day's lessons are over it shows the next school day - needs the integration's `bell_schedule` attribute |
| Lesson time split | `custom:librus-subject-time-card` | A ranked horizontal bar chart of how the week's lesson slots split across subjects, from the timetable |
| School & class | `custom:librus-school-card` | School name/address/head teacher, class, homeroom teacher, semester dates |
| End of school year | `custom:librus-school-year-card` | A countdown to the end of the school year, a progress ring for how far through it you are, and the current semester's own end date. With `ha-librus-synergia` 0.12.10+, also how many library books are still to be returned (amber in the year's last 30 days) |
| Today | `custom:librus-today-card` | Lucky number, unread messages/announcements and the next lesson in one card |
| Tomorrow | `custom:librus-tomorrow-card` | The next school day (skips the weekend): its lessons, plus any homework due or exam that day. Free periods are listed too, and activities outside the timetable (integration 0.12.34+), which don't count towards the number of lessons or the start and end times. |
| School hours | `custom:librus-siblings-card` | **Every child at once**: a bar per child from the first lesson to the last on a time axis, for the day picked in the tabs (today by default), with a "now" line and days off marked. Activities outside the timetable count too, drawn striped: Librus's own and, with `ha-librus-synergia` 0.12.42+, those from other calendars of yours (after-school club, a sports class) picked under the integration's Configure as *Other calendars with activities* - they then show in every timetable card. Options: title, names |
| First lesson | `custom:librus-first-lesson-card` | **Every child at once**: when and with what each one starts today and on the next school day, who has to leave first, a cancelled first lesson or a substitution. Made for families with several kids |
| Family | `custom:librus-family-card` | **Every child at once**: a row per child with their class, how their school day stands (lessons from / at school until / lessons over / day off) and only what matters today - a test within 3 days (`days_ahead`), homework due on the next school day, absences to excuse, a subject with 3 or fewer absences left this semester (`ha-librus-synergia` 0.12.22+), a heavy week (3 or more tests and short tests, `ha-librus-synergia` 0.12.24+), grades from the last 2 days (`days`), unread messages, their own lucky number. Each kind can be hidden in the editor, a name can be set per child, and a tap on a child's row can open a dashboard path you set per child. Reads only the sensors, no extra requests |
| Week in review | `custom:librus-week-summary-card` | What the last 7 days brought: new grades (each grade, point grades too), days with an absence, new behaviour notes - and the next agenda item. With an older integration that has no per-day attendance it shows the school-year count of unexcused absences instead, under that name |
| Lucky number | `custom:librus-lucky-number-card` | The latest "szczęśliwy numerek" in large type - labeled "For {date}" instead of "Today" when Librus has published the next school day's number ahead of time (requires `ha-librus-synergia` 0.4.15+) |
| Student card | `custom:librus-student-card` | A playful trading-card style summary computed from attendance/behaviour/grades/activity. With the integration's point grade thresholds (0.12.17+), point-graded subjects count in the grades and activity scores |
| Streaks | `custom:librus-streak-card` | Three "passy": days without an absence, days without a negative behaviour note, consecutive good grades in a row (requires `ha-librus-synergia` 0.6.0+ for the two new ones - falls back to the old attendance-only computation on an older backend) |
| Rank | `custom:librus-rank-card` | Cosmetic Bronze/Silver/Gold/Diamond tier from your overall average, as a progress ring toward the next one up (requires `ha-librus-synergia` 0.6.0+) |
| Achievements | `custom:librus-achievements-card` | Every badge earned (20 badges, several with tiers - sixes, good-grade, attendance and behaviour streaks, a full month at school, a test at 5+, and more), the three closest goals with progress bars and the latest earned with their dates. Badges come from the Rank sensor's `badges` attribute (`ha-librus-synergia` 0.12.5+), counted from the whole school year, so ones earned before the card was added show too. With an older integration the card falls back to the events it saw in this browser. Tap (or hover) a badge to see how it is earned: the requirement, its levels with the dates earned and where it stands now |
| Teachers | `custom:librus-teachers-card` | Homeroom teacher plus every subject teacher, one directory in one place (requires `ha-librus-synergia` 0.6.0+ for the `subject_teachers` attribute). While *Allow sending messages (beta)* is on under the integration's Configure, each teacher has a pencil that opens a short message form right under them; the teacher is found among the Wiadomości recipients by name and sending takes a second, confirming click, as in the Messages card |
| Level | `custom:librus-level-card` | A pure-fun XP meter, separate from Rank - it only ever goes up (XP for every grade ever recorded, point grades too, more for a good one - for a point grade, a 4 or better on the integration's point grade thresholds - plus attendance), computed entirely client-side, no backend change needed |
| Hero | `custom:librus-hero-card` | One deterministic result computed from subject averages, attendance, behaviour and streaks - never random, same data always gives the same answer. "Mode" in the card's editor picks the tone: a school-counsellor-style **Archetype** (e.g. "Naukowiec") or an RPG-flavoured **Hero** (e.g. "Archimag") for the exact same underlying result. Every name/description is written to a fixed length so the card's height never changes across any of the 12 possible results. Tap the result to see how results are picked: every result in order with its condition, yours highlighted. With the integration's point grade thresholds (0.12.17+), point-graded subjects count with their forecast grade. |
| Hero Stats | `custom:librus-hero-stats-card` | An RPG character sheet - six stats (Siła/Intelekt/Wiedza/Charyzma/Wytrwałość/Szczęście), each 0-10 and each from exactly one real signal (a subject cluster average, the behaviour grade, the current semester's attendance - 80% or less is 0, 100% is 10 - and the rank tier), on a radar chart. Tap a stat (or its icon on the radar) to see where it comes from and how to raise it. With the integration's point grade thresholds (0.12.17+), point-graded subjects count with their forecast grade. |
| Hero History | `custom:librus-hero-history-card` | A timeline of the Hero card's own past results and how long each one lasted, tracked locally in the browser from whenever this card was first added (same limitation as Achievements - nothing before that can be recovered) |
| Last Update | `custom:librus-last-update-tile-card` | How long ago Librus last answered - a quick "is this still fresh" signal without opening Settings. Turns amber with the next retry time while Librus isn't responding |
| Weekly AI summary | `custom:librus-ai-summary-card` | The weekly AI summary written for the parent or the student: headline and status, one tab per section (grades, attendance, behaviour, next week, optionally news from the school) with its own status dot, the to-dos for the coming week, and a **Generate now** button. Requires `ha-librus-synergia` 0.10+ with the weekly AI summary turned on - see [how to set it up](https://github.com/MichalZaniewicz/ha-librus-synergia/wiki/Weekly-AI-summary) |

Each card auto-detects your child's device - **zero YAML required** for the common case of one student.
If you ever have more than one, the card's visual editor shows a student picker. In YAML, `device_id`
takes the student's name (or just the first name, if only one child has it) as well as Home Assistant's
device id:

```yaml
type: custom:librus-grades-card
device_id: Zosia
```

**Subject grades** needs one extra field, editable from its own visual editor (a subject picker):

```yaml
type: custom:librus-subject-grades-card
subject_id: 42005
```

**Grade trend** uses the same subject-picker editor, but `subject_id` is *optional* there -
leave it unset for the Overall average's trend, or set it for one subject's:

```yaml
type: custom:librus-grade-trend-card
subject_id: 42005 # omit for the overall average
```

## Languages

Every label follows your Home Assistant language automatically - English, Polish, Ukrainian,
Portuguese, Russian, German and French are built in (`src/translations/`). Anything else falls back to English. Data from Librus
(subject names, categories, messages) stays as the school writes it; the integration's Subject and
category names under Configure translate the subjects and grade categories. Adding a language is one new typed
file - see [Adding a language](#adding-a-language) below.

## Ready-made dashboard

Don't want to place cards one by one? After installing the cards, go to **Settings → Dashboards → Add dashboard** and pick **Szkoła (Librus)**. You get a finished dashboard:

- with two or more children, a **Family** tab with the Family and First lesson cards,
- a tab for every child, most important first: **Today** (School day, Today's lessons, Tomorrow), **To do** (Next exam, Justifications, Messages, Homework checklist), **This week** (the Weekly AI summary, when it's set up), **What's new** (the timeline), **Grades** (Report card, Grade proposals with integration 0.12.64+, Semester in numbers, Grade log), **Attendance** (Attendance, Attendance by subject), **Timetable** (Week timetable, Timetable changes, Month calendar) and **School** (Announcements, Lucky number). On a wide screen the first three are the top row. Every card is full width.

The dashboard is built from the integration each time it opens, so a child added later, or a card added to this layout in a newer version, shows up by itself. It doesn't touch your other dashboards. To change it by hand, use **Take control** in the dashboard's menu: it turns into an ordinary dashboard you can edit. The same in YAML, with its two options:

```yaml
strategy:
  type: custom:librus
  family_view: true      # the Family tab (only shown with 2+ children)
  students:              # optional: these children only, in this order
    - <device id>
```

Rather pick a layout yourself? The wiki has [**example dashboards**](https://github.com/MichalZaniewicz/ha-librus-synergia/wiki/Example-dashboards) to copy, from a minimal one for the phone to a full one for a wall tablet, each with a screenshot and its YAML.

## Badges and tile features

Besides the cards, the bundle adds **badges** for the top of a dashboard view and **features** for Home Assistant's own Tile card. Both show up in the editor's pickers (named "Librus: …") once the cards are installed.

**Badges** (Edit dashboard → Badges → Add badge). Each one hides itself when there is nothing to say, so a row of them stays short:

| Badge | Shows |
|---|---|
| `custom:librus-status-badge` | The Child status sensor: All good / Attention / Problem with the number of reasons (integration 0.12.66+). Option `hide_ok` |
| `custom:librus-now-badge` | The lesson going on and minutes left, the next lesson during a break, or when lessons start today |
| `custom:librus-exam-badge` | A test or quiz within 24 hours: subject and time |
| `custom:librus-lucky-number-badge` | Today's lucky number, green when it is the student's own. Option `only_yours` |
| `custom:librus-justify-badge` | How many days still wait for an excuse |
| `custom:librus-messages-badge` | Unread messages |
| `custom:librus-free-day-badge` | Tomorrow is a day off, with its name |

**Tile features** (Tile card → Features → Add feature). Pick the Librus entity on the Tile card first; each feature is offered only on the entity it fits:

| Feature | On the tile of | Shows |
|---|---|---|
| `custom:librus-lesson-progress-feature` | Current lesson, Next lesson, At school | A bar for the lesson, room and minutes left (or the next lesson between lessons) |
| `custom:librus-day-plan-feature` | Next or Current lesson, At school, School day today, School start or end, the Timetable calendar | Today's (or the next school day's) lessons by number; past ones faded, cancelled ones crossed out |
| `custom:librus-recent-grades-feature` | Overall average / a subject average | The latest six grades in grade colours |
| `custom:librus-status-reasons-feature` | Child status | The reasons as chips |
| `custom:librus-attendance-bar-feature` | Attendance | Present / late / excused / unexcused as one bar |
| `custom:librus-exam-countdown-feature` | Next exam | Today / Tomorrow / in N days and the subject |

With more than one child, pick the student in the badge's editor (`device_id`, like the cards); a tile feature follows the entity on its tile. The ready-made dashboard puts all the badges at the top of every child's tab.

```yaml
badges:
  - type: custom:librus-status-badge
  - type: custom:librus-now-badge
cards:
  - type: tile
    entity: sensor.zosia_current_lesson
    features:
      - type: custom:librus-lesson-progress-feature
```

## Installation

1. HACS → ⋮ → **Custom repositories** → add this repo as category **Dashboard** (or use the
   badge above) → install **Librus Synergia Cards**.
2. Add a card to any dashboard with `type: custom:librus-grades-card` (or any other type from the
   table above) - no other configuration needed for a single student's account. Or create the
   [ready-made dashboard](#ready-made-dashboard) with every card already in place.

Manual install: copy `dist/librus-synergia-cards.js` into `<config>/www/`, then Settings →
Dashboards → Resources → add `/local/librus-synergia-cards.js` as a JavaScript module.

Requires [`ha-librus-synergia`](https://github.com/MichalZaniewicz/ha-librus-synergia) already set up.

### Card options

Every card works with zero config. A visual editor (the ⚙ / "Edit" pane) exposes the options a
card supports:

| Option | Cards | |
|---|---|---|
| Student (`device_id`) | all except First lesson | Only shown when more than one child's e-dziennik is configured. In YAML: the student's name (`Zosia`, `Zosia Kowalska` - case and Polish letters don't matter) or the device id |
| Names | First lesson, School hours | The name shown for each child (default: the first name from the device name) |
| `hide_room` / `only_tomorrow` | First lesson | Hide the classroom; show only the next school day (e.g. for an evening dashboard) |
| `title` | every card with a header (all except the tiles and the Student card) | Header title override |
| `max_items` | Grade log, Subject grades, Recent activity, Announcements, Messages, Homework checklist, School trips, Agenda, Behaviour notices, Homework assignments, Teachers, Substitutions, Descriptive grades, Hero History, Subject trends, Grades by subject (Latest view, default 15) | Row cap (School trips: default 4; no cap by default where there was none) |
| `max_items` | Next exam, Free days | How many later exams / free days to list under the next one (default 4, `0` hides them) |
| `list_height` | the cards with a scrolling list (Grade log, Agenda, Messages, Announcements, Grades, ...), Grades by subject | Height limit of the list in px (default 320; Grades 220) |
| `max_lines` | every card with entries of text (in the editor of Homework, Agenda, Messages, Announcements and others) | Shortens each entry's text to this many lines, with an ellipsis, so one long entry can't fill the card. A message or announcement you open still shows in full |
| `title_max_lines` | the same cards as `max_lines` | Shortens each entry's title (its bold first line) the same way - a date or label next to it stays whole |
| `days_ahead` | Agenda | How far forward to look (default 14) |
| `days_ahead` | Next exam | How far forward to look for tests when there's no Next exam sensor (default 90) |
| `good_above` / `bad_below` | Attendance, Attendance by subject | Colour lines in %: good from `good_above` (default 90), bad below `bad_below` (Attendance 75, Attendance by subject 50) |
| `honours` | Report card forecast | The average the distinction needs (default 4.75) |
| `weeks` | Attendance heatmap | Show only the last N weeks (default: the whole school year) |
| `hide_changes` | Month calendar | Leave out cancelled lessons and substitutions - off by default |
| `hide_absences` | Month calendar | Leave out the absence bars - off by default |
| `hide_subject_colors` | Weekly timetable, Today's lessons, Tomorrow, Today's schedule, School day, Grade average, Grade log, Grades by subject | Turn off the subject colours - with `ha-librus-synergia` 0.12.44+ every subject has its own colour, the same in every card (a stripe on timetable cells, a dot before the subject in lists). The colours pick themselves; to choose some, use the integration's Configure → *Subject colours* ("Matematyka: #2563eb", one a line) |
| `hide_grades` / `hide_absences` / `hide_homework` / `hide_agenda` / `hide_plan` / `hide_messages` / `hide_notes` / `hide_filters` | What's new | Leave a kind of entry out of the timeline, or hide the filter chips - all off by default |
| `days` | Grade trend | How much history to chart (default 60) |
| `days` | Subject trends | How far back to compare (default 30) |
| `days` | Grade log, Subject grades | Only include grades from the last N days (unset = no limit) |
| `days` | What was taught | Number of school days shown (default 3, 1-10) |
| `category_filter` | Grade log, Subject grades | Comma-separated category keywords - keeps a grade if its category matches any, e.g. `sprawdzian, kartkówka` |
| `sort` | Grade log, Subject grades, Announcements, Messages, Recent activity, Behaviour notices, Descriptive grades | `newest` (default) or `oldest` first. Grade log and Subject grades also have `given`: newest first by the date the grade was given, so an edited grade stays where it was |
| `subject_id` | Subject grades, Grade trend, Grade goal, Grade simulator, Grades month by month, What weighs in the average | Pick one subject (Grade trend / Grade goal default to the overall average; Grades month by month to every subject; What weighs in the average to all subjects, switchable in the card's drop-down) |
| `target` | Grade goal | Target average, e.g. `4.5` |
| `mode` | Hero, Hero History | `archetype` or `hero` - which set of names and descriptions to use |
| `mailbox` | Messages | The mailbox shown first: `inbox` / `substitutions` / `alerts` / `justifications` / `outbox` / `archive` |
| `show_saturday` | Weekly timetable, Lesson-time split | Include Saturday (6-day week) - off by default |
| `show_hours` | Weekly timetable | Bell times under each lesson number - off by default; needs the School sensor's `bell_schedule` |
| `layout` | Weekly timetable, Grades by subject | Weekly timetable: `grid` (rows of lesson numbers, default) or `timeline` (lessons on a time axis, with tests and trips above each day and a "now" line). Grades by subject (the *Subjects* view only): `list` (default - every grade as a chip under the subject), `expand` (one line per subject with its average, term grade and latest grades; tap it to unfold the averages, the forecast and every grade with its category, weight, date and comment) or `months` (a column for each month of the period, the grades of each subject in the month they were given; no date toggle, no weight digit - both are in the grade's details) |
| `semester` | Semester in numbers, Tests this semester, Grades by subject (also `year`) | Which semester: `auto` (the current one, the default), `1` or `2` |
| `default_view` / `views` | Grades by subject | The view it opens on: `subjects` (default), `recent` or `final`; `views` (YAML only) limits the tabs shown, e.g. `[subjects, final]` |
| `subject_sort` | Grades by subject | Order of the subjects: `name` (alphabetical, default), `average` (best first), `average_asc` (weakest first) or `recent` (graded most recently first). A subject graded in points is ranked by its percentage on the grade scale, through its point thresholds |
| `show_dates` | Grades by subject | Show the date under every grade chip (also a chip on the card) - off by default (`list` layout only) |
| `hide_weights` | Grades by subject | Leave the weight digit off the chips - off by default. In the `expand` layout it hides "weight N" in the grade rows; the `months` layout never shows the digit |
| `show_empty` | Grades by subject | Also list subjects that have no grades yet - off by default |
| `hide_teacher` | Grade log, Descriptive grades, Grades by subject | Don't show who gave each grade - off by default |
| `hide_comments` | Grade log, Subject grades, Descriptive grades, Latest grade, Behaviour grade, Grades by subject | Don't show teachers' comments - off by default. A text grade's own text and the behaviour grade's description stay |
| `hide_room` | Today's lessons, Today's schedule, Tomorrow | Don't show the classroom - off by default |
| `hide_history` | Behaviour grade | Hide the month strip (September-June, the grade given for each month; integration 0.12.24+) - off by default |
| `hide_legend` | Attendance, Attendance heatmap, Absences by subject, Absences by weekday, Attendance by subject, Grade profile (radar), Grades by subject | Hide the colour legend under the chart - off by default |
| `keep_unread` | Announcements | Opening an unread notice doesn't mark it read in Librus - off by default (`ha-librus-synergia` 0.12.17+ marks it read, as opening it in Librus does) |
| `show_descriptive` | Grade log | Also list descriptive grades (a skill-based subject, e.g. music in grades 1-3), with the skill shown where other grades show their category - off by default |
| `version` / `summary_only` / `hide_generate` | Weekly AI summary | Which text to show with *Written to: Parent and student* (`parent` / `student`, integration 0.12.30+; default the main one); show only the headline, warning and to-dos (no section tabs); hide the Generate now button |
| `exam_keywords` | Next exam | Comma-separated Agenda-category keywords that count as an exam (default `sprawdzian`), e.g. `sprawdzian, praca klasowa, egzamin` |
| `icon` | every card | Override the header icon, e.g. `mdi:star` |
| `accent_color` | every card | Any CSS color (`#e91e63`, `teal`, `rgb(0 150 136)`) instead of the indigo accent - rings, bars, chips and the icon badge follow it. The exact color is used in both themes, so pick one that reads on a dark background too. An invalid value is ignored |
| `text_size` | every card | Bigger text: `large` (115%), `larger` (130%), `largest` (150%), or any factor such as `1.2`. Icons, charts and spacing grow with it and the card reflows to fit its width. To enlarge every card at once, add `librus-cards-scale: 1.2` to your Home Assistant theme instead; a card's own `text_size` wins over it |
| `language` | every card | `pl`, `en`, `uk`, `pt`, `ru`, `de` or `fr`: the card's labels, dates and numbers in that language, whatever language Home Assistant uses. Unset follows Home Assistant. Data from Librus (subjects, messages, the AI summary text) stays as it is - the weekly AI summary has its own Language option in the integration |
| `hide_header` | every card | Hide the header row entirely |
| `hide_icon` / `hide_subtitle` | every card with a header | Hide just the icon badge, or just the line under the title |
| `eink` | every card | For e-paper screens. Choose the screen: `bw` or `true` (black and white), `gray` (4 shades of grey), `red` or `yellow` (black and white plus that colour), `color` (6 colours, such as Spectra 6). No tints, gradients, shadows or animation, sharp frames, and shapes or corner letters wherever a colour alone used to carry the meaning; colour only adds emphasis on top. Colours are the palette's pure values, so a screenshot tool has nothing to dither. Lists show every entry instead of scrolling (`list_height` still limits them) and the week and month arrows are hidden. To set it for every card, add `librus-cards-eink: gray` (or any other mode) to your Home Assistant theme; a card's own `eink` wins over it, `eink: false` included. `accent_color` is ignored in this mode |
| `compact` | every card | Tighter padding, smaller icon badge, subtitle hidden - for a denser dashboard |
| `hide_outage_warning` | every card | Hide the "Librus not responding" strip. By default a card with a header shows it under the header while the integration's *Connection status* sensor is `stale` (Librus isn't answering and the last data is shown), with the time of that data |
| `tap_action` | the glanceable cards: the tiles (except Last update), Student card, Today, Week in review, End of school year, Today's schedule, Grade goal, Lucky number, Next exam, Streaks, Rank | Standard Lovelace action - `navigate`, `more-info`, `url`, `perform-action`, `none`. Set it in the editor (Home Assistant's own action picker) or in YAML. A card with an action can also be reached with Tab and run with Enter or Space |

In YAML, e.g.:

```yaml
type: custom:librus-messages-tile-card
tap_action:
  action: navigate
  navigation_path: /lovelace/szkola
```

## Design

Every card is a real `ha-card`, so it inherits your Home Assistant theme's colors, radius and
shadow automatically. The brand accent (indigo) and secondary accent (amber) come from the
`librus_synergia` brand icon itself - an indigo notebook with an amber bookmark ribbon - so this
repo reads as the same product family. Semantic colors (good/warning/bad - used for attendance,
sentiment, streaks) are deliberately separate from that brand accent. See
[`src/utils/style-tokens.ts`](src/utils/style-tokens.ts) for the full token set.

## Development

```bash
npm install
npm run build       # -> dist/librus-synergia-cards.js (committed to the repo, HACS serves it directly)
npm run watch        # rebuild on change
npm run typecheck    # tsc --noEmit across the whole src/ tree
```

No live Home Assistant instance is needed to work on these cards. Serve the repo root with any
static file server (`import()`-ing a local module needs `http://`, not `file://` - Chrome blocks
cross-origin module fetches from `file://`) and open `dev/index.html` after building - it loads the
real compiled bundle against a hand-built mock `hass` object covering every card in both its normal
and empty state, with a light/dark toggle and a language switcher.

### Adding a new card

1. Add `src/librus-<name>-card.ts` extending `LibrusBaseCard` ([`src/utils/base-card.ts`](src/utils/base-card.ts)) -
   it gives you dark-mode sync, device resolution and a consistent empty/error state for free.
2. Reuse [`src/utils/style-tokens.ts`](src/utils/style-tokens.ts) (`librusTokens` +
   `librusSharedStyles`) and [`src/utils/render-helpers.ts`](src/utils/render-helpers.ts)
   (`segmentedBar`, `progressRing`) before writing new CSS/SVG - most layouts in this family are
   built entirely from those two files.
3. Register it in [`src/librus-synergia-cards.ts`](src/librus-synergia-cards.ts) (one `import` + one
   `window.customCards.push(...)` entry). For `getConfigElement()`: return `librusCardEditor()` from
   [`src/utils/card-editor.ts`](src/utils/card-editor.ts) - every card uses this one shared editor.
   If a student picker is all the card needs, that's it (no `EDITOR_FIELDS` entry required); for
   extra controls add one, keyed by the card's `custom:` type - a `text` field (`title`,
   `exam_keywords`, `category_filter`), a `number` (`max_items`, `days_ahead`, `days`, `target`), a
   `boolean` (`show_saturday`, `show_descriptive`, `hide_teacher`, ...), a `subject` picker, or a `select` (`mailbox`, `sort`, `mode`).
   Options several cards share (`max_items`, `sort`, `hide_comments`, `hide_room`, `hide_legend`,
   `list_height`) are added with `addField([...cards], field)` below `EDITOR_FIELDS`. The editor
   renders the student picker automatically whenever more than one Librus device exists, adds a `title`
   field to every card with a title line, the action picker to cards listed in `TAP_ACTION_CARDS`, and
   always appends the universal `icon` / `accent_color` / `text_size` / `language` / `hide_header` / `hide_icon` / `hide_subtitle` /
   `compact` / `eink` / `hide_outage_warning` fields - those are honored generically by `LibrusBaseCard` (see
   `utils/base-card.ts`), so a new card gets them for free. A new card's title should read
   `${this._config.title ?? t(hass, "...")}`; a list should go through `applyListOptions`
   (`utils/list-options.ts`) when it takes `sort` / `max_items`.
   A card that fetches a calendar or history keys the fetch on `_dataStamp()` and sets `preview: false`
   in its `customCards` entry; timers go through `this._every(ms, fn)` from `connectedCallback()`
   (stopped on disconnect, paused while the tab is hidden), and a periodic refetch calls
   `this._fetch(this._forceRefresh())`. A card showing every student sets `_watchAllDevices = true`.
4. Every user-facing string goes through `t(hass, key)` from
   [`src/utils/localize.ts`](src/utils/localize.ts) - add the key to
   [`src/translations/en.ts`](src/translations/en.ts) first (the canonical key list) and
   TypeScript will then require it in `pl.ts` too.
5. Add a mock-data entry in [`dev/index.html`](dev/index.html) and verify both the happy-path and
   empty-state render.

### Adding a language

Copy `src/translations/en.ts` to `src/translations/<code>.ts`, translate every value (TypeScript
will error if a key is missing or extra), then register it in `LANGUAGES` in
[`src/utils/localize.ts`](src/utils/localize.ts).

## Status

Entity discovery reads Home Assistant's entity registry by `translation_key`, which
`librus_synergia` sets equal to each sensor's internal key (`attendance`, `lucky_number`, ...) -
that keeps discovery language-independent and immune to the user renaming entities. The one
exception is `subject_average`, shared by every dynamically-discovered per-subject sensor - the
subject NAME comes from that entity's own `subject` attribute (added in `ha-librus-synergia`
v0.4.7 specifically for this), not from `entity_id` or `friendly_name`, both of which are
per-language and/or user-renameable.

The Grades by subject card puts each grade in the semester Librus filed it under (the grade's `semester` field, `ha-librus-synergia` 0.12.58+), so a semester's chips always match its average (`average_semester_1` / `average_semester_2`). With an older integration it splits by the grade's date against the class sensor's `first_semester_end` (or the Overall average's `semester_summary`); then a grade given around the turn of the semesters (the week after the winter break, say) can sit in one semester's chips and count in the other's average, and the card says so in the subject's panel when a grade lies within two weeks of the split. Whole-year averages are unaffected. Marker values such as `+`, `-`, `np` and `bz` are drawn in neutral grey; only a grade with `counts_to_average: false` is marked as not averaged.

The calendar-reading cards (Today's lessons, Agenda, Week timetable, Today's schedule, Tomorrow, First lesson, School day, Free days, Free days tile, Lesson-time split, and Next exam as a fallback) fetch events via
Home Assistant's REST API (`GET /api/calendars/<entity_id>?start=...&end=...`) rather than reading
sensor state - `src/utils/calendar.ts` normalizes both response shapes HA has shipped for
`start`/`end` (a bare ISO string, and a Google-Calendar-style `{date}`/`{dateTime}` object)
defensively, since which one a given HA version sends wasn't verified against every version this
repo might run on. Identical requests from several cards within 30 seconds (and for the same Librus
refresh) share one call.

The cards only re-render when something they show can have changed: a state of their own
student's Librus entities, the registry, language or theme, a timer (clocks, countdowns) or, at
most once a minute, any other update. Periodic refreshes pause while the browser tab is hidden and
catch up when it's shown again.

The Achievements card reads the Rank sensor's `badges` attribute (integration 0.12.5+): every
badge with its tiers, the date each tier was earned and the progress towards the next one. With an
older integration it falls back to the `librus_synergia_achievement_unlocked` event bus
(`hass.connection.subscribeEvents`), keeping a list in `localStorage` and filtering events by the
card's own config entry, so a multi-student household's cards don't mix achievements.

## Contributors

Thanks to everyone who sent code to this project:

- <img src="https://github.com/keysim86.png?size=40" width="20" height="20" alt=""> [@keysim86](https://github.com/keysim86): point-graded subjects in the radar, spotlight, distribution, report card and hero cards; hero cards that work with lower-case subject names, a fairer average and the Prymus / Collector order; point grades with their comment and teacher in the grade lists; each subject counted once in the hero stats and a Student card behaviour score from the behaviour grade, lowered only by reprimands; the Grades by subject card; writing a justification to the homeroom teacher from the Justifications card; grades given without a proposal in the Grade proposals card
- <img src="https://github.com/emes30.png?size=40" width="20" height="20" alt=""> [@emes30](https://github.com/emes30): lesson hours in the week timetable
- <img src="https://github.com/snooppoland-cpu.png?size=40" width="20" height="20" alt=""> [@snooppoland-cpu](https://github.com/snooppoland-cpu): Russian translation

## Supporters

Thanks to everyone who [bought me a coffee](https://buymeacoffee.com/zanula) for the Librus projects:

- **Anonymous supporter**
- **Anonymous supporter**
- **Anonymous supporter**
- **Kacpi**
- **Anonymous supporter**
- **Maciej Kozień**
- **Mateusz**
- **Paweł**
- **devNull**
- **M4hSzyna**

## Disclaimer

An unofficial companion to an unofficial integration - not affiliated with or endorsed by Librus.

## License

[MIT](LICENSE)
