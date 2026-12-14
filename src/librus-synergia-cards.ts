import "./utils/card-editor";
import "./librus-grades-card";
import "./librus-grade-log-card";
import "./librus-lesson-topics-card";
import "./librus-school-trips-card";
import "./librus-exam-prep-card";
import "./librus-school-documents-card";
import "./librus-library-card";
import "./librus-cancelled-lessons-card";
import "./librus-justifications-card";
import "./librus-catch-up-card";
import "./librus-month-calendar-card";
import "./librus-subject-grades-card";
import "./librus-grades-by-subject-card";
import "./librus-grade-trend-card";
import "./librus-grade-goal-card";
import "./librus-grade-simulator-card";
import "./librus-semester-comparison-card";
import "./librus-semester-card";
import "./librus-grade-distribution-card";
import "./librus-grades-radar-card";
import "./librus-grade-category-distribution-card";
import "./librus-grades-by-month-card";
import "./librus-subject-trends-card";
import "./librus-grade-weight-card";
import "./librus-exam-weeks-card";
import "./librus-latest-grade-card";
import "./librus-behaviour-grade-card";
import "./librus-descriptive-grades-card";
import "./librus-subject-spotlight-card";
import "./librus-attendance-card";
import "./librus-attendance-tile-card";
import "./librus-attendance-heatmap-card";
import "./librus-attendance-weekday-card";
import "./librus-attendance-subject-card";
import "./librus-subject-attendance-card";
import "./librus-report-card-card";
import "./librus-grade-proposals-card";
import "./librus-school-day-card";
import "./librus-behaviour-notices-card";
import "./librus-behaviour-notices-tile-card";
import "./librus-messages-card";
import "./librus-messages-tile-card";
import "./librus-substitutions-card";
import "./librus-announcements-card";
import "./librus-announcements-tile-card";
import "./librus-homework-assignments-card";
import "./librus-homework-checklist-card";
import "./librus-recent-activity-card";
import "./librus-today-lessons-card";
import "./librus-next-lesson-tile-card";
import "./librus-agenda-card";
import "./librus-exam-countdown-card";
import "./librus-free-days-card";
import "./librus-free-days-tile-card";
import "./librus-week-timetable-card";
import "./librus-bell-schedule-card";
import "./librus-subject-time-card";
import "./librus-school-card";
import "./librus-school-year-card";
import "./librus-today-card";
import "./librus-tomorrow-card";
import "./librus-first-lesson-card";
import "./librus-siblings-card";
import "./librus-family-card";
import "./librus-dashboard-strategy";
import "./librus-week-summary-card";
import "./librus-lucky-number-card";
import "./librus-student-card";
import "./librus-streak-card";
import "./librus-rank-card";
import "./librus-achievements-card";
import "./librus-teachers-card";
import "./librus-level-card";
import "./librus-hero-card";
import "./librus-hero-stats-card";
import "./librus-hero-history-card";
import "./librus-last-update-tile-card";
import "./librus-ai-summary-card";
import "./librus-view-badges";
import "./librus-tile-features";

interface CustomCardEntry {
  type: string;
  name: string;
  description: string;
  preview?: boolean;
}

declare global {
  interface Window {
    customCards?: CustomCardEntry[];
  }
}

window.customCards = window.customCards || [];
window.customCards.push(
  {
    type: "librus-grades-card",
    name: "Librus - Średnia ocen",
    description: "Średnia ogólna i średnie z każdego przedmiotu, z paskami porównawczymi.",
    preview: true,
  },
  {
    type: "librus-lesson-topics-card",
    name: "Librus - Co było na lekcji",
    description: "Tematy lekcji z ostatnich dni szkolnych, dzień po dniu; lekcje z nieobecnością wyróżnione.",
    preview: true,
  },
  {
    type: "librus-school-trips-card",
    name: "Librus - Wycieczki",
    description: "Najbliższa wycieczka szkolna: data, transport, trasa i opiekun, plus kolejne wycieczki.",
    preview: true,
  },
  {
    type: "librus-exam-prep-card",
    name: "Librus - Do sprawdzianu",
    description: "Sprawdziany z najbliższych dni z tematami do powtórki od poprzedniego sprawdzianu; opuszczone lekcje wyróżnione.",
    preview: true,
  },
  {
    type: "librus-school-documents-card",
    name: "Librus - Dokumenty szkoły",
    description: "Formularze i regulaminy udostępnione przez szkołę, z linkiem do otwarcia w Synergii.",
    preview: true,
  },
  {
    type: "librus-library-card",
    name: "Librus - Biblioteka",
    description: "Książki wypożyczone z biblioteki szkolnej, z przypomnieniem o oddaniu przed końcem roku.",
    preview: true,
  },
  {
    type: "librus-cancelled-lessons-card",
    name: "Librus - Odwołane lekcje",
    description: "Odwołane lekcje i zastępstwa w tym roku szkolnym: według przedmiotów i miesięcy.",
    preview: true,
  },
  {
    type: "librus-justifications-card",
    name: "Librus - Usprawiedliwienia",
    description: "Dni do usprawiedliwienia i wysłane usprawiedliwienia z decyzją szkoły.",
    preview: true,
  },
  {
    type: "librus-month-calendar-card",
    name: "Librus - Kalendarz miesiąca",
    description: "Miesiąc w siatce: sprawdziany, kartkówki, wycieczki, zebrania, terminy zadań i dni wolne.",
    preview: false,
  },
  {
    type: "librus-catch-up-card",
    name: "Librus - Do nadrobienia",
    description: "Po ostatniej nieobecności: tematy opuszczonych lekcji i zadania, według przedmiotów, do odhaczenia.",
    preview: true,
  },
  {
    type: "librus-grade-log-card",
    name: "Librus - Dziennik ocen",
    description: "Wszystkie oceny ze wszystkich przedmiotów w jednej chronologicznej liście.",
    preview: true,
  },
  {
    type: "librus-subject-grades-card",
    name: "Librus - Oceny z przedmiotu",
    description: "Pełna lista ocen z JEDNEGO wybranego przedmiotu (wybór w konfiguracji karty).",
    preview: true,
  },
  {
    type: "librus-grades-by-subject-card",
    name: "Librus - Oceny wg przedmiotów",
    description: "Wszystkie oceny każdego przedmiotu w jednym miejscu: semestr I/II, najnowsze i oceny końcowe.",
    preview: true,
  },
  {
    type: "librus-grade-trend-card",
    name: "Librus - Trend średniej",
    description: "Jak zmieniała się średnia (ogólna lub przedmiotu) w ostatnich 60 dniach.",
    preview: false,
  },
  {
    type: "librus-grade-goal-card",
    name: "Librus - Cel oceny",
    description: "Postęp do wybranej docelowej średniej (ogólnej lub z przedmiotu) + ile ocen brakuje.",
    preview: true,
  },
  {
    type: "librus-grade-simulator-card",
    name: "Librus - Symulator ocen",
    description: "A gdyby następna ocena to __ (waga __)? Zobacz, gdzie wylądowałaby średnia z przedmiotu.",
    preview: true,
  },
  {
    type: "librus-semester-card",
    name: "Librus - Semestr w liczbach",
    description: "Cały semestr na jednej karcie: średnia i jej zmiana, rozkład ocen, przedmioty, frekwencja i reszta.",
    preview: true,
  },
  {
    type: "librus-semester-comparison-card",
    name: "Librus - Porównanie semestrów",
    description: "Średnia z semestru 1 i 2 dla każdego przedmiotu obok siebie, ze zmianą.",
    preview: true,
  },
  {
    type: "librus-grade-distribution-card",
    name: "Librus - Rozkład ocen",
    description: "Histogram: ile było szóstek, piątek, czwórek itd. ze wszystkich przedmiotów.",
    preview: true,
  },
  {
    type: "librus-grades-radar-card",
    name: "Librus - Profil ocen (radar)",
    description: "Wykres pajęczynowy średnich wszystkich przedmiotów na jednym wykresie.",
    preview: true,
  },
  {
    type: "librus-grade-category-distribution-card",
    name: "Librus - Oceny wg kategorii",
    description: "Poziomy wykres słupkowy: ile ocen ze sprawdzianów, kartkówek, odpowiedzi itd.",
    preview: true,
  },
  {
    type: "librus-grades-by-month-card",
    name: "Librus - Oceny miesiąc po miesiącu",
    description: "Słupki: ile i jakich ocen w każdym miesiącu roku szkolnego, ze średnią miesiąca nad słupkiem.",
    preview: true,
  },
  {
    type: "librus-subject-trends-card",
    name: "Librus - Trendy przedmiotów",
    description: "Mini-wykres średniej każdego przedmiotu z ostatnich dni i jej zmiana - największe zmiany na górze.",
    preview: true,
  },
  {
    type: "librus-grade-weight-card",
    name: "Librus - Co waży w średniej",
    description: "Ile każda kategoria ocen (sprawdzian, kartkówka...) waży w średniej przedmiotu i jaka jest w niej średnia.",
    preview: true,
  },
  {
    type: "librus-exam-weeks-card",
    name: "Librus - Sprawdziany w semestrze",
    description: "Sprawdziany i kartkówki tydzień po tygodniu przez cały semestr, z zaznaczonymi ciężkimi tygodniami.",
    preview: true,
  },
  {
    type: "librus-latest-grade-card",
    name: "Librus - Ostatnia ocena",
    description: "Najnowsza ocena ze wszystkich przedmiotów, wraz z komentarzem nauczyciela.",
    preview: true,
  },
  {
    type: "librus-behaviour-grade-card",
    name: "Librus - Ocena zachowania",
    description: "Formalna ocena zachowania, odrębna od uwag.",
    preview: true,
  },
  {
    type: "librus-descriptive-grades-card",
    name: "Librus - Oceny opisowe",
    description: "Oceny opisowe (nienumeryczne), jeśli szkoła je stosuje.",
    preview: true,
  },
  {
    type: "librus-subject-spotlight-card",
    name: "Librus - Najlepszy i najsłabszy przedmiot",
    description: "Dwa skrajne przedmioty wg średniej, obliczone z sensorów średnich per przedmiot.",
    preview: true,
  },
  {
    type: "librus-attendance-card",
    name: "Librus - Frekwencja",
    description: "Liczba realnych nieobecności i spóźnień, z rozbiciem na typy, % i podziałem na semestr.",
    preview: true,
  },
  {
    type: "librus-attendance-tile-card",
    name: "Librus - Frekwencja (kafelek)",
    description: "Kompaktowy kafelek z liczbą nieobecności i frekwencją %.",
    preview: true,
  },
  {
    type: "librus-attendance-heatmap-card",
    name: "Librus - Frekwencja (mapa roku)",
    description: "Mapa dni całego roku szkolnego kolorowana wg statusu frekwencji, w stylu GitHub contributions.",
    preview: true,
  },
  {
    type: "librus-attendance-weekday-card",
    name: "Librus - Nieobecności wg dnia tygodnia",
    description: "Słupek na każdy dzień tygodnia podzielony na usprawiedliwione/nieusprawiedliwione/spóźnienia.",
    preview: true,
  },
  {
    type: "librus-attendance-subject-card",
    name: "Librus - Nieobecności wg przedmiotu",
    description: "Ranking przedmiotów wg liczby nieobecności, podzielony na usprawiedliwione/nieusprawiedliwione.",
    preview: true,
  },
  {
    type: "librus-school-day-card",
    name: "Librus - Dzień szkolny",
    description: "Lekcje dzisiaj (albo w następny dzień szkolny) jako pasek: bieżąca podświetlona, odwołane przekreślone, pod spodem co teraz i ile zostało.",
    preview: false,
  },
  {
    type: "librus-report-card-card",
    name: "Librus - Świadectwo (prognoza)",
    description: "Przewidywane oceny na świadectwo ze średnich: kafelki przedmiotów, średnia świadectwa, droga do paska i co jedna ocena może zmienić.",
    preview: true,
  },
  {
    type: "librus-grade-proposals-card",
    name: "Librus - Propozycje ocen",
    description: "Propozycje ocen semestralnych lub rocznych od nauczycieli obok prognozy ze średnich: niższe na pomarańczowo, wyższe na niebiesko, brakujące przerywaną linią.",
    preview: true,
  },
  {
    type: "librus-subject-attendance-card",
    name: "Librus - Frekwencja z przedmiotów",
    description: "Kafelki z procentem obecności na każdym przedmiocie, kolorem widać, gdzie jest problem.",
    preview: true,
  },
  {
    type: "librus-behaviour-notices-card",
    name: "Librus - Uwagi",
    description: "Lista uwag z kategorią i zabarwieniem (pozytywna/negatywna/neutralna).",
    preview: true,
  },
  {
    type: "librus-behaviour-notices-tile-card",
    name: "Librus - Uwagi (kafelek)",
    description: "Kompaktowy kafelek z liczbą uwag i ostatnią kategorią.",
    preview: true,
  },
  {
    type: "librus-messages-card",
    name: "Librus - Wiadomości",
    description: "Nieprzeczytane wiadomości ze wszystkich skrzynek i podgląd ostatnich z odebranych.",
    preview: true,
  },
  {
    type: "librus-messages-tile-card",
    name: "Librus - Wiadomości (kafelek)",
    description: "Kompaktowy kafelek z liczbą nieprzeczytanych i ostatnim nadawcą.",
    preview: true,
  },
  {
    type: "librus-substitutions-card",
    name: "Librus - Zastępstwa i alerty",
    description: "Pełna treść zastępstw i alertów - kliknij, by rozwinąć.",
    preview: false,
  },
  {
    type: "librus-announcements-card",
    name: "Librus - Ogłoszenia",
    description: "Nieprzeczytane ogłoszenia z tablicy szkolnej.",
    preview: true,
  },
  {
    type: "librus-announcements-tile-card",
    name: "Librus - Ogłoszenia (kafelek)",
    description: "Kompaktowy kafelek z liczbą nieprzeczytanych ogłoszeń.",
    preview: true,
  },
  {
    type: "librus-homework-assignments-card",
    name: "Librus - Zadania domowe",
    description: "Lista realnych zadań domowych z terminami.",
    preview: true,
  },
  {
    type: "librus-homework-checklist-card",
    name: "Librus - Zadania do odhaczenia",
    description: "Zadania domowe z polem wyboru - odhaczone lądują na dole (stan zapisany lokalnie w przeglądarce).",
    preview: true,
  },
  {
    type: "librus-recent-activity-card",
    name: "Librus - Co nowego",
    description: "Wspólny, chronologiczny feed najnowszych ocen, uwag, ogłoszeń i wiadomości.",
    preview: true,
  },
  {
    type: "librus-today-lessons-card",
    name: "Librus - Dzisiejszy plan lekcji",
    description: "Oś czasu dzisiejszych lekcji z podświetleniem aktualnej.",
    preview: false,
  },
  {
    type: "librus-next-lesson-tile-card",
    name: "Librus - Najbliższa lekcja",
    description: "Kompaktowy kafelek z najbliższą lub trwającą lekcją.",
    preview: true,
  },
  {
    type: "librus-agenda-card",
    name: "Librus - Terminarz",
    description: "Nadchodzące wydarzenia z terminarza, pogrupowane wg dnia.",
    preview: false,
  },
  {
    type: "librus-exam-countdown-card",
    name: "Librus - Najbliższy sprawdzian",
    description: "Odliczanie do najbliższego sprawdzianu z terminarza, wyodrębnione z ogólnej listy.",
    preview: false,
  },
  {
    type: "librus-free-days-card",
    name: "Librus - Dni wolne",
    description: "Odliczanie do najbliższej przerwy i lista kolejnych dni wolnych.",
    preview: false,
  },
  {
    type: "librus-free-days-tile-card",
    name: "Librus - Dni wolne (kafelek)",
    description: "Kompaktowy kafelek z odliczaniem do najbliższej przerwy.",
    preview: false,
  },
  {
    type: "librus-week-timetable-card",
    name: "Librus - Plan tygodniowy",
    description: "Siatka planu lekcji na cały tydzień.",
    preview: false,
  },
  {
    type: "librus-bell-schedule-card",
    name: "Librus - Plan dnia",
    description: "Rozkład dzwonków na dziś z podświetleniem bieżącej lekcji.",
    preview: false,
  },
  {
    type: "librus-subject-time-card",
    name: "Librus - Podział czasu lekcji",
    description: "Poziomy wykres słupkowy liczby lekcji w tygodniu na przedmiot, z planu lekcji.",
    preview: false,
  },
  {
    type: "librus-school-card",
    name: "Librus - Szkoła i klasa",
    description: "Nazwa i adres szkoły, klasa, wychowawca, terminy semestru.",
    preview: true,
  },
  {
    type: "librus-school-year-card",
    name: "Librus - Koniec roku szkolnego",
    description: "Odliczanie do końca roku szkolnego, pasek postępu roku i data końca semestru.",
    preview: true,
  },
  {
    type: "librus-today-card",
    name: "Librus - Dziś",
    description: "Szczęśliwy numerek, nieprzeczytane wiadomości/ogłoszenia i najbliższa lekcja w jednym miejscu.",
    preview: true,
  },
  {
    type: "librus-tomorrow-card",
    name: "Librus - Jutro",
    description: "Następny dzień nauki: lekcje, zadania na termin i sprawdziany (ogarnia weekend).",
    preview: false,
  },
  {
    type: "librus-first-lesson-card",
    name: "Librus - Pierwsza lekcja",
    description: "O której i od czego zaczyna każde dziecko dziś i w następny dzień nauki - wszystkie dzieci na jednej karcie.",
    preview: false,
  },
  {
    type: "librus-siblings-card",
    name: "Librus - Godziny w szkole",
    description: "Kiedy każde dziecko jest w szkole: paski od pierwszej do ostatniej lekcji na osi dnia, dzień do wyboru, kreska teraz.",
    preview: false,
  },
  {
    type: "librus-family-card",
    name: "Librus - Rodzina",
    description: "Wszystkie dzieci na jednej karcie: status dnia i tylko to, co dziś ważne - sprawdziany, zadania, nieobecności, nowe oceny, wiadomości.",
    preview: false,
  },
  {
    type: "librus-week-summary-card",
    name: "Librus - Tydzień w skrócie",
    description: "Nowe oceny, nieobecności, uwagi i najbliższe wydarzenie w tym tygodniu.",
    preview: true,
  },
  {
    type: "librus-lucky-number-card",
    name: "Librus - Szczęśliwy numerek",
    description: "Dzisiejszy szczęśliwy numerek w dużym formacie.",
    preview: true,
  },
  {
    type: "librus-student-card",
    name: "Librus - Karta ucznia",
    description: "Zabawowa karta w stylu trading-card, licząca ogólną ocenę z frekwencji/zachowania/ocen/aktywności.",
    preview: true,
  },
  {
    type: "librus-streak-card",
    name: "Librus - Passy",
    description: "Trzy serie: bez nieobecności, bez uwag, dobrych ocen z rzędu.",
    preview: true,
  },
  {
    type: "librus-rank-card",
    name: "Librus - Ranga",
    description: "Brąz/Srebro/Złoto/Diament wg średniej ocen, z pierścieniem postępu do kolejnej rangi.",
    preview: true,
  },
  {
    type: "librus-achievements-card",
    name: "Librus - Osiągnięcia",
    description: "Gablota trofeów - odblokowane odznaki grywalizacji (pierwsza szóstka, serie ocen/frekwencji/zachowania). Śledzi je na żywo od dodania karty.",
    preview: true,
  },
  {
    type: "librus-teachers-card",
    name: "Librus - Nauczyciele",
    description: "Wychowawca i nauczyciele przedmiotów, wyliczeni z planu lekcji.",
    preview: true,
  },
  {
    type: "librus-level-card",
    name: "Librus - Poziom",
    description: "Licznik XP za oceny i frekwencję z pierścieniem postępu - w przeciwieństwie do Rangi rośnie tylko w górę.",
    preview: true,
  },
  {
    type: "librus-hero-card",
    name: "Librus - Bohater",
    description: "Jeden wynik liczony z ocen, frekwencji, zachowania i serii - jako archetyp ucznia albo postać RPG (tryb w ustawieniach karty).",
    preview: true,
  },
  {
    type: "librus-hero-stats-card",
    name: "Librus - Statystyki bohatera",
    description: "Karta postaci RPG - sześć statystyk (Siła/Intelekt/Wiedza/Charyzma/Wytrwałość/Szczęście) na wykresie radarowym, liczonych z ocen, frekwencji, zachowania i rangi.",
    preview: true,
  },
  {
    type: "librus-hero-history-card",
    name: "Librus - Historia bohatera",
    description: "Oś czasu poprzednich wyników karty Bohater - kiedy się zmieniały i jak długo trwały (śledzone od dodania karty, lokalnie w przeglądarce).",
    preview: true,
  },
  {
    type: "librus-last-update-tile-card",
    name: "Librus - Ostatnia aktualizacja",
    description: "Ile czasu temu integracja ostatnio pobrała dane z Librusa.",
    preview: true,
  },
  {
    type: "librus-ai-summary-card",
    name: "Librus - Podsumowanie tygodnia (AI)",
    description: "Tygodniowe podsumowanie nauki napisane przez AI: oceny, frekwencja, zachowanie, następny tydzień i rady.",
    preview: true,
  }
);

// eslint-disable-next-line no-console
console.info(
  "%c LIBRUS-SYNERGIA-CARDS %c 75 cards loaded ",
  "color: #fff; background: #4f46e5; font-weight: 700; border-radius: 3px 0 0 3px; padding: 2px 6px;",
  "color: #4f46e5; background: transparent; font-weight: 500;"
);
