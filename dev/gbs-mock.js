// Fictional data for librus-grades-by-subject-card: one student with a whole
// school year, in the shape of the integration's sensors (a `subject_average`
// sensor per subject plus the class, overall average, forecast and school
// sensors). Everything here is made up - names, teachers, grades.
//
// Dates are written as in a school year that ends on 2026-06-10 and shifted
// so that "today" is the day the page is opened: the first semester ended
// 131 days before, the same layout whenever you look.
//
// Used by dev/index.html and copied next to the standalone preview page.
// Usage: const { devices, entities, states } = gbsMock(new Date());
(function () {
  const REF = Date.UTC(2026, 5, 10);
  const SPLIT = '2026-01-30'; // last day of semester I (in REF's calendar)
  const DEVICE_ID = 'gbs1';

  const iso = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const TEACHERS = {
    mat: 'Anna Nowak', pol: 'Ewa Kamińska', ang: 'Marek Wiśniewski', his: 'Piotr Zieliński',
    bio: 'Joanna Lis', inf: 'Tomasz Kruk', tech: 'Robert Mazur', wf: 'Karol Dąbrowski',
    wdz: 'Maria Pawlak', fiz: 'Adam Sowa', geo: 'Ilona Bielska', muz: 'Halina Wrona',
    nie: 'Dorota Kowal', che: 'Zofia Lis',
  };

  // G(date, value, category, weight, options): a 1-6 grade or a mark.
  //   done: a grade that was corrected; imp: a correction of this value;
  //   ed: edited later {prev, at}; nc: not counted; c: teacher's comment.
  const G = (d, v, cat, w, o) => ({ d, v, cat, w, ...(o || {}) });
  // P(date, points, max, category, weight, options): a point grade.
  const P = (d, pts, max, cat, w, o) => ({ d, v: String(pts), pts, max, cat, w, point: true, ...(o || {}) });

  const SUBJ = [
    { id: 'mat', n: 'Matematyka', sid: 1, col: 10, sem: '4', propFinal: '5', grades: [
      G('2025-09-18', '4', 'Kartkówka', 2), G('2025-09-30', '5', 'Odpowiedź', 1), G('2025-10-14', '3+', 'Sprawdzian', 3), G('2025-10-27', '4', 'Praca domowa', 1),
      G('2025-11-18', '2', 'Kartkówka', 2, { done: true }), G('2025-11-25', '4', 'Kartkówka', 2, { imp: '2' }), G('2025-12-10', '5-', 'Sprawdzian', 3), G('2026-01-14', '4+', 'Sprawdzian', 3),
      G('2026-02-10', '5', 'Odpowiedź', 1), G('2026-02-17', '4', 'Kartkówka', 2), G('2026-02-26', '6', 'Aktywność', 1), G('2026-03-05', '5', 'Sprawdzian', 3),
      G('2026-03-12', '3', 'Kartkówka', 2), G('2026-03-19', '4+', 'Praca domowa', 1), G('2026-03-26', '5', 'Odpowiedź', 1),
      G('2026-04-02', '3', 'Kartkówka', 2, { ed: { prev: 'bz', at: '2026-04-09' }, c: 'Po ponownym sprawdzeniu pracy.' }),
      G('2026-04-14', '5', 'Sprawdzian', 3, { c: 'Świetna praca, tak trzymaj!' }), G('2026-04-21', '4', 'Praca domowa', 1, { nc: true }), G('2026-04-28', '5', 'Odpowiedź', 1),
      G('2026-05-05', '4-', 'Kartkówka', 2), G('2026-05-12', '5', 'Aktywność', 1), G('2026-05-19', '6', 'Sprawdzian', 3, { c: 'Zadanie dodatkowe rozwiązane bez błędu.' }),
      G('2026-05-26', '4', 'Kartkówka', 2), G('2026-06-02', '5', 'Odpowiedź', 1), G('2026-06-05', '4+', 'Praca domowa', 1), G('2026-06-09', '5', 'Kartkówka', 2)] },
    { id: 'pol', n: 'Język polski', sid: 2, col: 11, sem: '4', propFinal: '4', grades: [
      G('2025-10-08', '4', 'Sprawdzian', 3), G('2025-11-05', '5', 'Odpowiedź', 1), G('2025-12-03', '3+', 'Kartkówka', 2), G('2026-01-09', '4', 'Praca domowa', 1),
      G('2026-02-12', '4+', 'Sprawdzian', 3), G('2026-03-04', '5', 'Praca domowa', 1, { c: 'Uzupełnione.' }), G('2026-03-25', '4', 'Odpowiedź', 1), G('2026-04-15', '3', 'Sprawdzian', 3),
      G('2026-05-06', '5-', 'Kartkówka', 2), G('2026-05-27', '4', 'Praca domowa', 1), G('2026-06-08', '5', 'Aktywność', 1, { ed: { prev: 'bz', at: '2026-06-10' } })] },
    { id: 'ang', n: 'Język angielski', sid: 6, col: 8, sem: '5', propFinal: '5', grades: [
      G('2025-10-02', '4+', 'Kartkówka', 2), G('2025-11-13', '5', 'Sprawdzian', 3), G('2025-12-11', '5-', 'Odpowiedź', 1),
      G('2026-02-05', '5+', 'Kartkówka', 2), G('2026-02-26', '5', 'Sprawdzian', 3), G('2026-03-17', '6', 'Odpowiedź', 1), G('2026-04-07', '5-', 'Sprawdzian', 3),
      G('2026-04-28', '5', 'Praca domowa', 1), G('2026-05-19', '6', 'Kartkówka', 2), G('2026-06-04', '5', 'Aktywność', 1)] },
    { id: 'nie', n: 'Język niemiecki jako drugi język obcy nowożytny', sid: 7, col: 1, sem: '4', propFinal: '4', grades: [
      G('2025-10-16', '4', 'Kartkówka', 2), G('2025-12-04', '3+', 'Sprawdzian', 3), G('2026-01-22', '4', 'Odpowiedź', 1),
      G('2026-03-12', '4+', 'Kartkówka', 2), G('2026-04-23', '5', 'Sprawdzian', 3), G('2026-05-28', '4', 'Praca domowa', 1)] },
    { id: 'his', n: 'Historia', sid: 4, col: 9, sem: '3', propFinal: '3', grades: [
      G('2025-11-12', '3', 'Sprawdzian', 3), G('2025-12-05', '2', 'Kartkówka', 2),
      G('2026-02-19', '4', 'Kartkówka', 2), G('2026-02-26', 'bz', 'Odpowiedź', 1, { nc: true }), G('2026-03-10', 'np', 'Kartkówka', 2, { nc: true }), G('2026-03-31', '3', 'Sprawdzian', 3),
      G('2026-04-09', '1-', 'Kartkówka', 2), G('2026-04-23', '2', 'Kartkówka', 2), G('2026-05-14', '4', 'Praca domowa', 1), G('2026-06-03', '3+', 'Sprawdzian', 3)] },
    { id: 'bio', n: 'Biologia', sid: 3, col: 12, sem: '5', propFinal: '5', grades: [
      G('2025-10-21', '5', 'Sprawdzian', 3), G('2025-11-27', '5', 'Kartkówka', 2), G('2026-01-13', '4+', 'Odpowiedź', 1),
      G('2026-02-24', '5', 'Sprawdzian', 3), G('2026-03-18', '5', 'Kartkówka', 2), G('2026-04-09', '4+', 'Odpowiedź', 1), G('2026-05-07', '5', 'Sprawdzian', 3),
      G('2026-06-01', '6', 'Praca domowa', 1, { c: 'Projekt wykonany ponad oczekiwania.' })] },
    { id: 'che', n: 'Chemia', sid: 8, col: 3, sem: '4', propFinal: '4', grades: [
      G('2025-10-23', '4', 'Sprawdzian', 3), G('2025-12-11', '3+', 'Kartkówka', 2), G('2026-02-19', '4+', 'Kartkówka', 2),
      G('2026-03-26', '5-', 'Sprawdzian', 3), G('2026-05-21', '4', 'Odpowiedź', 1)] },
    { id: 'fiz', n: 'Fizyka', sid: 9, col: 5, sem: '2', declining: true, grades: [
      G('2025-10-09', '3', 'Sprawdzian', 3), G('2025-11-20', '2', 'Kartkówka', 2), G('2025-12-18', '2+', 'Sprawdzian', 3), G('2026-01-15', '2', 'Odpowiedź', 1)] },
    { id: 'inf', n: 'Informatyka', sid: 10, col: 14, sem: '5', propFinal: '5', thresholds: [40, 55, 75, 90, 98], grades: [
      G('2025-10-30', '5', 'Aktywność', 1), G('2025-12-18', '4+', 'Odpowiedź', 1), P('2026-01-15', 15, 20, 'Kartkówka', 2),
      G('2026-02-12', '5', 'Aktywność', 1), P('2026-02-26', 16.5, 20, 'Kartkówka', 2), G('2026-03-20', '4', 'Odpowiedź', 1), P('2026-04-02', 18, 20, 'Sprawdzian', 3),
      P('2026-04-30', 12, 20, 'Kartkówka', 2), G('2026-05-08', '5', 'Praca domowa', 1), P('2026-05-28', 9, 10, 'Sprawdzian', 3)] },
    { id: 'tech', n: 'Technika', sid: 11, col: 13, sem: '4', propFinal: '5', thresholds: [40, 55, 75, 90, 98], grades: [
      P('2025-11-20', 14, 20, 'Sprawdzian', 3), P('2025-12-18', 17, 20, 'Kartkówka', 2),
      P('2026-02-18', 18, 20, 'Sprawdzian', 3), P('2026-03-11', 16.5, 20, 'Kartkówka', 2, { c: 'Zadanie 3 bez wniosków.' }), P('2026-04-08', 9, 10, 'Kartkówka', 2),
      P('2026-05-06', 11, 20, 'Sprawdzian', 3), P('2026-05-20', 7, 10, 'Praca domowa', 1, { nc: true }), P('2026-06-03', 20, 20, 'Sprawdzian', 3)] },
    { id: 'wf', n: 'Wychowanie fizyczne', sid: 5, col: 7, sem: '5', final: '5', grades: [
      G('2025-10-09', '+', 'Aktywność', 1), G('2025-11-06', '+', 'Aktywność', 1), G('2025-12-04', '5', 'Sprawdzian', 3),
      G('2026-02-12', '+', 'Aktywność', 1), G('2026-02-26', '+', 'Aktywność', 1), G('2026-03-12', '-', 'Aktywność', 1), G('2026-04-02', '5', 'Sprawdzian', 3),
      G('2026-04-23', '+', 'Aktywność', 1), G('2026-05-14', 'bz', 'Aktywność', 1, { nc: true }), G('2026-05-21', '6', 'Sprawdzian', 3), G('2026-06-09', '+', 'Aktywność', 1)] },
    { id: 'wdz', n: 'Wychowanie do życia w rodzinie', sid: 12, col: 16, grades: [
      G('2025-11-19', '+', 'Aktywność', 1), G('2026-03-04', '+', 'Aktywność', 1), G('2026-04-22', '5', 'Praca domowa', 1)] },
    { id: 'muz', n: 'Muzyka', sid: 13, col: 4, text: [
      { d: '2025-11-06', cat: 'Praca na lekcji', t: 'Pięknie zaśpiewana piosenka, dobre wyczucie rytmu.' },
      { d: '2026-03-19', cat: 'Praca na lekcji', t: 'Aktywny udział w zajęciach, brak zeszytu.' },
      { d: '2026-05-28', cat: 'Projekt', t: 'Ciekawa prezentacja o instrumentach dętych.' }], grades: [] },
    { id: 'geo', n: 'Geografia', sid: 14, col: 15, grades: [] },
  ];

  const THRESHOLDS = [1.75, 2.75, 3.75, 4.75, 5.5];
  const r2 = (x) => Math.round(x * 100) / 100;
  const num = (v) => {
    const m = /^([1-6])([+-])?$/.exec(v);
    if (!m) return null;
    return +m[1] + (m[2] === '+' ? 0.5 : m[2] === '-' ? -0.25 : 0);
  };
  const sem = (g) => (g.d <= SPLIT ? 1 : 2);
  // Sum and weight of the counted 1-6 grades (a corrected grade doesn't count).
  const sums = (list) => {
    let s = 0, w = 0, n = 0;
    for (const g of list) {
      if (g.point || g.nc || g.done) continue;
      const x = num(g.v);
      if (x === null) continue;
      s += x * g.w; w += g.w; n += g.w ? 1 : 0;
    }
    return { s, w };
  };
  const avgOf = (list) => { const { s, w } = sums(list); return w ? s / w : null; };
  const arithOf = (list) => {
    const xs = list.filter((g) => !g.point && !g.nc && !g.done).map((g) => num(g.v)).filter((x) => x !== null);
    return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
  };
  const pctOf = (list) => {
    let s = 0, w = 0, e = 0, m = 0;
    for (const g of list) {
      if (!g.point || g.nc) continue;
      s += (g.pts / g.max) * 100 * g.w; w += g.w; e += g.pts * g.w; m += g.max * g.w;
    }
    return w ? { pct: s / w, earned: e / w, possible: m / w } : null;
  };

  function build(today) {
    const day0 = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    // A date of the fictional school year, shifted to this calendar.
    const shift = (ymd, extraDays) => {
      const [y, m, d] = ymd.split('-').map(Number);
      const n = Math.round((Date.UTC(y, m - 1, d) - REF) / 86400000) + (extraDays || 0);
      return iso(new Date(day0.getFullYear(), day0.getMonth(), day0.getDate() + n));
    };
    const stamp = (ymd, h, mi) => `${shift(ymd)}T${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}:00`;

    const devices = { [DEVICE_ID]: { id: DEVICE_ID, name: 'E-dziennik Uczeń Przykładowy', config_entries: ['gbs1_entry'] } };
    const entities = {};
    const states = {};
    const stamped = new Date(today.getTime() - 4 * 60000).toISOString();
    const add = (entityId, key, attrs, state) => {
      entities[entityId] = { entity_id: entityId, device_id: DEVICE_ID, platform: 'librus_synergia', translation_key: key };
      states[entityId] = { entity_id: entityId, state: String(state), attributes: attrs, last_updated: stamped, last_reported: stamped, last_changed: stamped };
    };

    const splitDay = shift(SPLIT);
    add('sensor.school_class', 'school_class', {
      homeroom_teacher: 'Anna Nowak', student_number: 12,
      school_year_start: shift('2025-09-01'), first_semester_end: splitDay, school_year_end: shift('2026-06-26'),
    }, '7a');
    add('sensor.school', 'school', {
      town: 'Przykładowo', street: 'ul. Szkolna', head_teacher: 'Ewa Wiśniewska', email: 'sekretariat@example.edu.pl',
      subject_palette: Object.fromEntries(SUBJ.map((s) => [s.n, s.col])),
      subject_colors: {},
    }, 'ok');
    add('sensor.status', 'status', { data_source: 'live', last_success: stamped, failures: 0, next_attempt: null, fallback_sections: [] }, 'ok');
    add('sensor.last_update', 'last_update', {}, stamped);

    const perSubject = SUBJ.map((s) => avgOf(s.grades)).filter((x) => x !== null);
    const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
    const subjMean = (p) => mean(SUBJ.map((s) => avgOf(s.grades.filter((g) => p === 0 || sem(g) === p))).filter((x) => x !== null));
    add('sensor.overall_average', 'overall_average', {
      average_semester_1: r2(subjMean(1)), average_semester_2: r2(subjMean(2)), average_mode: 'weighted',
      semester_summary: { current: 2, semesters: { '1': { semester: 1, start: shift('2025-09-01'), end: splitDay, finished: true }, '2': { semester: 2, start: shift(SPLIT, 1), end: shift('2026-06-26'), finished: false } } },
    }, r2(mean(perSubject)).toFixed(2));

    const forecasts = [];
    for (const s of SUBJ) {
      const sortedDesc = [...s.grades].sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : 0));
      const attrOf = (g) => ({
        value: g.v, category: g.cat, weight: g.w, date: shift(g.d), comments: g.c ? [g.c] : [], teacher: TEACHERS[s.id],
        counts_to_average: g.nc ? false : true,
        ...(g.imp ? { improves: g.imp, improved: false } : { improves: null, improved: !!g.done }),
        ...(g.ed ? { changed_at: stamp(g.ed.at, 9, 10), previous: { value: g.ed.prev } } : {}),
      });
      const classic = sortedDesc.filter((g) => !g.point).map(attrOf);
      const points = sortedDesc.filter((g) => g.point).map((g) => ({
        value: g.v, points: g.pts, max_points: g.max, percentage: Math.round(g.pts / g.max * 1000) / 10,
        category: g.cat, weight: g.w, date: shift(g.d), teacher: TEACHERS[s.id], comments: g.c ? [g.c] : [],
        counts_to_average: g.nc ? false : true,
      }));
      const texts = (s.text || []).map((x) => ({ value: x.t, category: x.cat, date: shift(x.d), teacher: TEACHERS[s.id] }));
      const has1to6 = s.grades.some((g) => !g.point && num(g.v) !== null && !g.nc && !g.done);
      const yearAvg = avgOf(s.grades);
      const pct = pctOf(s.grades);
      const attrs = {
        subject_id: s.sid, subject: s.n,
        grade_count: classic.length, grades: classic,
        ...(points.length ? { point_grades: points } : {}),
        ...(texts.length ? { text_grades: texts } : {}),
        latest_grade: classic[0] ? classic[0].value : null,
        latest_grade_date: classic[0] ? classic[0].date : null,
        proposed_semester_grade: null, semester_grade: s.sem || null,
        proposed_final_grade: s.propFinal || null, final_grade: s.final || null,
        average_weighted: has1to6 ? r2(yearAvg) : null,
        average_arithmetic: has1to6 ? r2(arithOf(s.grades)) : null,
        average_semester_1: has1to6 ? (avgOf(s.grades.filter((g) => sem(g) === 1)) !== null ? r2(avgOf(s.grades.filter((g) => sem(g) === 1))) : null) : null,
        average_semester_2: has1to6 ? (avgOf(s.grades.filter((g) => sem(g) === 2)) !== null ? r2(avgOf(s.grades.filter((g) => sem(g) === 2))) : null) : null,
      };
      if (pct) {
        const p1 = pctOf(s.grades.filter((g) => sem(g) === 1));
        const p2 = pctOf(s.grades.filter((g) => sem(g) === 2));
        Object.assign(attrs, {
          points_percentage: Math.round(pct.pct * 10) / 10,
          points_earned: r2(pct.earned), points_possible: r2(pct.possible),
          points_percentage_semester_1: p1 ? Math.round(p1.pct * 10) / 10 : null,
          points_percentage_semester_2: p2 ? Math.round(p2.pct * 10) / 10 : null,
        });
      }
      if (s.thresholds) attrs.point_thresholds = s.thresholds;
      // Forecast (classic subjects): grade by the thresholds, how many sixes lift it, how many ones drop it.
      if (has1to6) {
        const { s: sum, w } = sums(s.grades);
        const predicted = 1 + THRESHOLDS.filter((t) => yearAvg >= t).length;
        const next = predicted < 6 ? THRESHOLDS[predicted - 1] : null;
        const low = predicted > 1 ? THRESHOLDS[predicted - 2] : null;
        Object.assign(attrs, {
          forecast_average: r2(yearAvg), forecast_weight: w, predicted_grade: predicted, next_grade_at: next,
          sixes_to_next_grade: next ? Math.max(1, Math.ceil((next * w - sum) / (6 - next))) : null,
          ones_to_drop_grade: low ? Math.floor((sum - low * w) / (low - 1)) + 1 : null,
          forecast_declining: !!s.declining,
        });
        forecasts.push({ subject_id: s.sid, subject: s.n, average: r2(yearAvg), predicted });
      } else if (pct) {
        const predicted = 1 + s.thresholds.filter((t) => pct.pct >= t).length;
        Object.assign(attrs, {
          predicted_grade: predicted, next_grade_at: predicted < 6 ? s.thresholds[predicted - 1] : null,
          sixes_to_next_grade: null, ones_to_drop_grade: null, forecast_declining: false,
        });
      }
      add(`sensor.subject_${s.sid}_average`, 'subject_average', attrs, has1to6 ? r2(yearAvg).toFixed(2) : 'unknown');
    }
    add('sensor.grade_forecast', 'grade_forecast', {
      basis: 'school_year', thresholds: THRESHOLDS, point_thresholds: [40, 55, 75, 90, 98], subjects: forecasts,
    }, '4.4');
    return { devices, entities, states, deviceId: DEVICE_ID };
  }

  window.gbsMock = build;
})();
