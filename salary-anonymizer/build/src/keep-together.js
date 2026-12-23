/* Russian line-break rules of this page, on top of the site's nbsp.mjs.
 * HOLDS: words that must not end a line. PHRASES: never split across lines.
 * Used by build.cjs (inserts no-break spaces) and check.cjs (measures lines).
 */
const HOLDS = ["после", "перед", "между", "только", "их", "им", "ваш", "ваши", "вашей", "вашем", "этой", "когда", "если", "где", "чтобы", "куда"];
const PHRASES = [
  "с помощью нейросетей", "персональных данных",
  "ключ соответствия", "тип CSV", "косвенной идентификации",
  "на вашем компьютере", "вашей компании", "в том числе", "страница работает", "прямые идентификаторы",
  "уникальными кодами", "результатов анализа", "удалить или обобщить", "ответ нейросети",
];
const NB = "\u00a0";
const keep = (s) => {
  for (const p of PHRASES) s = s.split(p).join(p.replace(/ /g, NB));
  return s.replace(new RegExp(`(?<=^|[\\s\\u00a0«(])(${HOLDS.join("|")}) (?=\\S)`, "giu"), `$1${NB}`);
};

/* The method page is running text, so it holds more together: set phrases, a number
 * with the words around it, a pronoun with its verb, and the short first word of a
 * sentence with the next one. */
const TEXT_PHRASES = [
  "как устроен инструмент", "шаг за шагом", "один и тот же", "ещё можно узнать", "Все данные смоделированы",
  "финансовый директор", "финансового директора", "ФИО + табельный номер", "табельный номер", "Claude Code", "редкие специалисты", "его строку", "файл не отдаётся", "разные номера", "девять исключённых", "У вас код Павла", "кого ещё можно узнать", "табельных номеров", "табельным номером",
  "табельному номеру", "табельного номера", "два Кузнецова Павла", "двух Кузнецовых Павлов", "инструменты разработчика",
  "тоже будет два", "каждому возвращается", "своему окладу", "её не видела", "не отдаст", "и файл", "исключённых строк",
  "номера кодов", "чужой фамилией", "весь путь", "файл не отдаст", "две вещи", "две колонки", "9, Москва", "грейд, город", "удалить её",
].sort((a, b) => b.length - a.length); // longest first: a short phrase must not split a long one
const HOLD_NEXT = /^[«(]?(?:он|она|они|я|мы|вы|это|все|всё|так)$/i;
/** Must a and z stay on one line? before: the word in front of a, empty at the start. */
const joined = (before, a, z) =>
  (/^[а-яё-]+$/i.test(a) && /^(?:\d|EMP-)/.test(z)) ||
  (/\d$/.test(a) && /^[а-яё]/.test(z)) ||
  HOLD_NEXT.test(a) ||
  (/^[«(]?[а-яё]{1,6}$/i.test(a) && (!before || /[.!?:]$/.test(before)));
const keepText = (s) => {
  for (const p of TEXT_PHRASES) s = s.split(p).join(p.replace(/ /g, NB));
  const w = s.split(" ");
  return w.reduce((out, z, i) => {
    if (!i) return z;
    const a = w[i - 1].split(NB), b = a.pop();
    return out + (b && z && joined(a.pop() || w[i - 2], b, z.split(NB)[0]) ? NB : " ") + z;
  }, "");
};
module.exports = { HOLDS, PHRASES, TEXT_PHRASES, keep, keepText, joined };
