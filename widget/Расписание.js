// Scriptable: расписание группы 21Т + замены с pk.brest.by
// Замены берутся из data/zamena.json (его обновляет GitHub Actions, см. README).

// ======================= НАСТРОЙКИ =======================
const CONFIG = {
  group: "21Т",
  subgroup: null, // 1 или 2, если хочешь видеть только свою подгруппу; null = показывать обе

  // Ссылка на zamena.json в твоём репозитории (подставь свой ник и имя репозитория):
  substitutionsUrl:
    "https://raw.githubusercontent.com/ТВОЙ_НИК/schedule-widget/main/data/zamena.json",
  sitePdf: "https://pk.brest.by/zamena.pdf", // открывается по тапу на виджет

  refreshMinutes: 30,
  switchHour: 16, // если звонки не заданы: после этого часа показываем следующий учебный день

  // Время пар (по желанию). Формат: номер: ["начало", "конец"]
  // Пример: 1: ["08:30", "09:15"], 2: ["09:25", "10:10"],
  bells: {},
};

// Основное расписание группы 21Т (по фото). Ключ: день недели (1 = пн ... 6 = сб).
// S(номер_урока, предмет, кабинет, преподаватель, подгруппа)  подгруппа: 0 = вся группа
const S = (n, subject, room, teacher, sg = 0) => ({ n, subject, room, teacher, sg });
const PE1 = (n) => S(n, "Физ. культ.", "Сз1", "Невар Ю.Ф.", 1);
const PE2 = (n) => S(n, "Физ. культ.", "Сз3", "Мельникович В.В.", 2);

const SCHEDULE = {
  1: [ // понедельник
    PE1(1), PE2(1),
    S(2, "История Беларуси", "208", "Колесникович Е.С."),
    S(3, "Ин. язык", "310", "Панасюк Д.Г.", 1), S(3, "Ин. язык", "311", "Яроцкая И.Н.", 2),
    S(4, "Ин. язык", "310", "Панасюк Д.Г.", 1), S(4, "Ин. язык", "311", "Яроцкая И.Н.", 2),
    S(5, "Техническая механика", "304", "Дыдышко Е.В."),
    S(6, "Техническая механика", "304", "Дыдышко Е.В."),
  ],
  2: [ // вторник
    S(1, "История государствен.", "313", "Пешко Н.Н."),
    S(2, "История государствен.", "313", "Пешко Н.Н."),
    S(3, "Слесарное дело", "306", "Картелев Ю.В."),
    S(4, "Техническая механика", "304", "Дыдышко Е.В."),
    S(5, "Техническая механика", "304", "Дыдышко Е.В."),
    PE1(6), PE2(6),
  ],
  3: [ // среда
    S(1, "Материаловедение и ТМ", "207", "Кошель И.В."),
    S(2, "Материаловедение и ТМ", "207", "Кошель И.В."),
    S(3, "Слесарное дело", "209", "Картелев Ю.В."),
    S(4, "Слесарное дело", "204", "Картелев Ю.В."),
    S(6, "Инж. граф.", "301", "Кобринец Н.В.", 1), S(6, "Инж. граф.", "204", "Картелев Ю.В.", 2),
    S(7, "Инж. граф.", "301", "Кобринец Н.В.", 1), S(7, "Инж. граф.", "204", "Картелев Ю.В.", 2),
  ],
  4: [ // четверг
    S(1, "Инф. технол.", "205", "Козак В.М.", 1), S(1, "Инф. технол.", "307", "Кирикович О.В.", 2),
    S(2, "Инф. технол.", "205", "Козак В.М.", 1), S(2, "Инф. технол.", "307", "Кирикович О.В.", 2),
    S(3, "Охрана труда", "301", "Климович С.В."),
    S(4, "Охрана труда", "302", "Климович С.В."),
    S(5, "История Беларуси", "208", "Колесникович Е.С."),
    S(7, "Материаловедение и ТМ", "207", "Кошель И.В."),
    S(8, "Материаловедение и ТМ", "207", "Кошель И.В."),
  ],
  5: [ // пятница
    PE1(1), PE2(1),
    S(2, "История государствен.", "313", "Пешко Н.Н."), // кабинет на фото не разобрал, проверь
    S(3, "Охрана труда", "111", "Климович С.В."),
    S(4, "Охрана труда", "107", "Климович С.В."),
    S(5, "Слесарное дело", "209", "Картелев Ю.В."),
    S(7, "Инж. граф.", "301", "Кобринец Н.В.", 1), S(7, "Инж. граф.", "209", "Картелев Ю.В.", 2),
    S(8, "Инж. граф.", "301", "Кобринец Н.В.", 1), S(8, "Инж. граф.", "209", "Картелев Ю.В.", 2),
  ],
  6: [ // суббота
    S(1, "Металлорежущие станки", "105", "Рыжкова Л.А."),
    S(2, "Металлорежущие станки", "105", "Рыжкова Л.А."),
    S(3, "Электротехн. с осн. электрон.", "303", "Костюков Р.Н."),
    S(4, "Электротехн. с осн. электрон.", "303", "Костюков Р.Н."),
  ],
};
// =========================================================

// ==== LOGIC START ====
const LATIN_TO_CYR = { A: "А", B: "В", C: "С", E: "Е", H: "Н", K: "К", M: "М", O: "О", P: "Р", T: "Т", X: "Х", Y: "У" };

function normGroup(s) {
  return String(s || "")
    .replace(/^[^0-9A-Za-zА-Яа-яЁё]+/, "")
    .toUpperCase()
    .replace(/[A-Z]/g, (ch) => LATIN_TO_CYR[ch] || ch);
}

function ymd(d) {
  const p = (x) => String(x).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function toMinutes(t) {
  if (!t) return null;
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

// Расписание дня + замены -> список уроков для показа.
// rep = { date: "YYYY-MM-DD", entries: [{group, n, removed, added}] } или null
function mergeDay(date, rep) {
  const base = SCHEDULE[date.getDay()] || [];
  const myGroup = normGroup(CONFIG.group);
  const reps =
    rep && rep.date === ymd(date)
      ? rep.entries.filter((e) => normGroup(e.group) === myGroup)
      : [];

  const numbers = [...new Set([...base.map((b) => b.n), ...reps.map((r) => r.n)])].sort((a, b) => a - b);
  const lessons = [];
  const sgOk = (it) => !CONFIG.subgroup || it.sg === 0 || it.sg === CONFIG.subgroup;

  for (const n of numbers) {
    let items = base.filter((b) => b.n === n).map((b) => ({ ...b, changed: false }));
    const cancelled = [];
    const mine = reps.filter((r) => r.n === n);

    // 1) что сняли
    for (const r of mine) {
      if (!r.removed) continue;
      const sg = r.removed.sg;
      const kept = [];
      for (const it of items) {
        if (sg === 0 || it.sg === sg) cancelled.push(it);
        else if (it.sg === 0) { // пара у всей группы, снята у одной подгруппы
          cancelled.push({ ...it, sg });
          kept.push({ ...it, sg: 3 - sg });
        } else kept.push(it);
      }
      items = kept;
    }
    // 2) что назначили
    for (const r of mine) {
      if (!r.added) continue;
      items.push({ n, subject: r.added.subject, room: r.added.room, teacher: r.added.teacher, sg: r.added.sg, changed: true });
    }

    const active = items.filter(sgOk);
    const gone = cancelled.filter(sgOk);
    if (!active.length && !gone.length) continue;

    const shown = active.length ? active : gone;
    const uniq = (arr) => [...new Set(arr.filter(Boolean))];
    lessons.push({
      n,
      subject: uniq(shown.map((i) => i.subject)).join(" / "),
      room: uniq(shown.map((i) => i.room)).join("/"),
      changed: active.some((i) => i.changed),
      cancelled: !active.length,
      start: (CONFIG.bells[n] || [])[0] || "",
      end: (CONFIG.bells[n] || [])[1] || "",
    });
  }
  return lessons;
}

// Какой день показывать: сегодня, а когда пары кончились, ближайший учебный день.
function pickDay(rep, now = new Date()) {
  const today = mergeDay(now, rep);
  const ends = today.map((l) => toMinutes(l.end)).filter((x) => x !== null);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const finished = !today.length || (ends.length ? nowMin > Math.max(...ends) : now.getHours() >= CONFIG.switchHour);
  if (!finished) return { date: now, lessons: today, isToday: true };

  for (let i = 1; i <= 7; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    const lessons = mergeDay(d, rep);
    if (lessons.length) return { date: d, lessons, isToday: false };
  }
  return { date: now, lessons: today, isToday: true };
}
// ==== LOGIC END ====

// ---------- Загрузка замен ----------
const fm = FileManager.local();
const CACHE_PATH = fm.joinPath(fm.documentsDirectory(), "zamena_cache.json");

async function loadReplacements() {
  if (CONFIG.substitutionsUrl.includes("ТВОЙ_НИК")) return { rep: null, status: "unset" };
  try {
    const req = new Request(`${CONFIG.substitutionsUrl}?t=${Date.now()}`);
    req.timeoutInterval = 15;
    const rep = await req.loadJSON();
    fm.writeString(CACHE_PATH, JSON.stringify(rep));
    return { rep, status: "ok" };
  } catch (e) {
    if (fm.fileExists(CACHE_PATH)) return { rep: JSON.parse(fm.readString(CACHE_PATH)), status: "offline" };
    return { rep: null, status: "offline" };
  }
}

// ---------- Виджет ----------
function buildWidget(state, rep, status, family) {
  const w = new ListWidget();
  w.backgroundColor = Color.dynamic(new Color("#F2F2F7"), new Color("#1C1C1E"));
  w.setPadding(12, 14, 10, 14);
  w.url = CONFIG.sitePdf;
  w.refreshAfterDate = new Date(Date.now() + CONFIG.refreshMinutes * 60 * 1000);

  const textColor = Color.dynamic(Color.black(), Color.white());
  const dim = Color.dynamic(new Color("#6C6C70"), new Color("#98989D"));
  const orange = new Color("#FF9F0A");
  const red = new Color("#FF453A");
  const blue = new Color("#0A84FF");

  const df = new DateFormatter();
  df.locale = "ru_RU";
  df.dateFormat = "EEEE, d MMMM";
  const title = df.string(state.date);

  const head = w.addStack();
  head.centerAlignContent();
  const t = head.addText(title.charAt(0).toUpperCase() + title.slice(1));
  t.font = Font.boldSystemFont(family === "small" ? 12 : 14);
  t.textColor = textColor;
  t.lineLimit = 1;
  t.minimumScaleFactor = 0.8;
  head.addSpacer();
  const hasChanges = state.lessons.some((l) => l.changed);
  if (hasChanges || !state.isToday) {
    const chip = head.addText(hasChanges ? "● замены" : "следующий день");
    chip.font = Font.mediumSystemFont(10);
    chip.textColor = hasChanges ? orange : dim;
  }
  w.addSpacer(6);

  const maxRows = family === "large" ? 9 : family === "small" ? 4 : 5;
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();

  if (!state.lessons.length) {
    const e = w.addText("Занятий нет");
    e.font = Font.mediumSystemFont(14);
    e.textColor = dim;
  }

  state.lessons.slice(0, maxRows).forEach((l) => {
    const isNow = state.isToday && l.start && nowMin >= toMinutes(l.start) && nowMin <= toMinutes(l.end);
    const row = w.addStack();
    row.centerAlignContent();
    row.spacing = 6;

    const num = row.addText(String(l.n));
    num.font = Font.boldSystemFont(12);
    num.textColor = isNow ? blue : dim;

    const subj = row.addText(l.subject);
    subj.font = l.cancelled ? Font.italicSystemFont(13) : isNow ? Font.boldSystemFont(13) : Font.mediumSystemFont(13);
    subj.lineLimit = 1;
    subj.minimumScaleFactor = 0.65;
    subj.textColor = l.cancelled ? red : l.changed ? orange : textColor;

    row.addSpacer();
    if (family !== "small" && l.start) {
      const tm = row.addText(l.start);
      tm.font = Font.systemFont(11);
      tm.textColor = dim;
    }
    const roomText = l.cancelled ? "отмена" : /^\d/.test(l.room) ? `каб. ${l.room}` : l.room;
    const room = row.addText(roomText);
    room.font = Font.mediumSystemFont(11);
    room.textColor = l.cancelled ? red : l.changed ? orange : dim;

    w.addSpacer(family === "large" ? 8 : 3);
  });

  if (state.lessons.length > maxRows) {
    const more = w.addText(`ещё ${state.lessons.length - maxRows}…`);
    more.font = Font.systemFont(10);
    more.textColor = dim;
  }

  w.addSpacer();
  const tf = new DateFormatter();
  tf.dateFormat = "HH:mm";
  let foot;
  if (status === "unset") foot = "⚠︎ замены не подключены (см. README)";
  else if (status === "offline") foot = "⚠︎ нет сети, замены из кэша";
  else if (rep && rep.date) foot = `замены на ${rep.date.slice(8)}.${rep.date.slice(5, 7)} · ${tf.string(new Date())}`;
  else foot = `обновлено ${tf.string(new Date())}`;
  const f = w.addText(foot);
  f.font = Font.systemFont(9);
  f.textColor = status === "ok" ? dim : orange;
  return w;
}

// ---------- Запуск ----------
const { rep, status } = await loadReplacements();
const state = pickDay(rep);
const widget = buildWidget(state, rep, status, config.widgetFamily || "medium");
if (config.runsInWidget) Script.setWidget(widget);
else await widget.presentMedium();
Script.complete();
