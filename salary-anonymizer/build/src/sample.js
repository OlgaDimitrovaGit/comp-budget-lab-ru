/* Deterministic synthetic payroll extract used as the built-in example.
 * Every name, date and amount is simulated. The same seed gives the same
 * table in the browser and in the build, so the downloadable sample and the
 * "Try the example" button always match.
 */
(function (root) {
  "use strict";

  function rng(seed) {
    // mulberry32
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const DATA = {
    ru: {
      header: ["Табельный номер", "ФИО", "Дата рождения", "Пол", "Подразделение", "Должность", "Грейд", "Город", "Дата приёма", "Оклад, руб.", "Премия за год, руб.", "E-mail", "Комментарий руководителя"],
      male: { first: ["Алексей", "Дмитрий", "Сергей", "Андрей", "Максим", "Илья", "Павел", "Роман", "Олег", "Кирилл"], last: ["Смирнов", "Кузнецов", "Попов", "Васильев", "Петров", "Соколов", "Михайлов", "Новиков", "Фёдоров", "Морозов", "Волков", "Алексеев", "Лебедев", "Семёнов"] },
      female: { first: ["Анна", "Мария", "Елена", "Ольга", "Наталья", "Ирина", "Татьяна", "Светлана", "Юлия", "Екатерина"], last: ["Смирнова", "Кузнецова", "Попова", "Васильева", "Петрова", "Соколова", "Михайлова", "Новикова", "Фёдорова", "Морозова", "Волкова", "Алексеева", "Лебедева", "Семёнова"] },
      genders: ["М", "Ж"],
      cities: ["Москва", "Москва", "Москва", "Новосибирск", "Екатеринбург"],
      mail: "company.ru",
      units: [
        { unit: "Продажи", jobs: [["Менеджер по продажам", 9, 95000], ["Старший менеджер по продажам", 11, 130000], ["Руководитель отдела продаж", 14, 230000]] },
        { unit: "Финансы", jobs: [["Бухгалтер", 9, 90000], ["Финансовый аналитик", 11, 140000], ["Финансовый директор", 18, 520000]] },
        { unit: "IT", jobs: [["Разработчик", 12, 210000], ["Ведущий разработчик", 14, 290000], ["Тестировщик", 10, 120000]] },
        { unit: "HR", jobs: [["Специалист по подбору", 9, 85000], ["HR бизнес-партнёр", 12, 160000]] },
        { unit: "Склад", jobs: [["Кладовщик", 6, 60000], ["Начальник склада", 11, 125000]] },
      ],
      comments: ["", "", "", "Кандидат в кадровый резерв", "Просил пересмотр оклада, телефон для связи +7 912 345-67-89", "Замещает руководителя на время отпуска", "", "Согласовать премию с {surname}ым", ""],
      date: (d, m, y) => `${String(d).padStart(2, "0")}.${String(m).padStart(2, "0")}.${y}`,
      id: (n) => String(10200 + n * 7),
    },
    en: {
      header: ["Employee ID", "Full name", "Date of birth", "Gender", "Department", "Job title", "Grade", "Location", "Hire date", "Base salary, EUR", "Annual bonus, EUR", "Email", "Manager comment"],
      male: { first: ["James", "David", "Daniel", "Thomas", "Michael", "Lucas", "Mark", "Paul", "Adam", "Peter"], last: ["Walker", "Bennett", "Hughes", "Carter", "Morgan", "Turner", "Parker", "Collins", "Foster", "Reed", "Hayes", "Brooks", "Price", "Ward"] },
      female: { first: ["Emma", "Sophie", "Laura", "Anna", "Claire", "Julia", "Sarah", "Helen", "Maria", "Kate"], last: ["Walker", "Bennett", "Hughes", "Carter", "Morgan", "Turner", "Parker", "Collins", "Foster", "Reed", "Hayes", "Brooks", "Price", "Ward"] },
      genders: ["M", "F"],
      cities: ["Madrid", "Madrid", "Madrid", "Barcelona", "Lisbon"],
      mail: "company.example",
      units: [
        { unit: "Sales", jobs: [["Sales Executive", 9, 38000], ["Senior Sales Executive", 11, 52000], ["Head of Sales", 14, 85000]] },
        { unit: "Finance", jobs: [["Accountant", 9, 36000], ["Financial Analyst", 11, 50000], ["Chief Financial Officer", 18, 160000]] },
        { unit: "IT", jobs: [["Software Engineer", 12, 62000], ["Lead Engineer", 14, 82000], ["QA Engineer", 10, 44000]] },
        { unit: "HR", jobs: [["Recruiter", 9, 34000], ["HR Business Partner", 12, 56000]] },
        { unit: "Warehouse", jobs: [["Warehouse Operative", 6, 24000], ["Warehouse Manager", 11, 47000]] },
      ],
      comments: ["", "", "", "Succession candidate", "Asked for a pay review, call +34 612 345 678", "Covers for the manager during leave", "", "Agree the bonus with {surname}", ""],
      date: (d, m, y) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
      id: (n) => "E" + String(10200 + n * 7),
    },
  };

  // Headcount per job, in unit order. A single CFO and a single Head of Sales
  // are deliberate: they are the rows anyone can recognise without a name.
  const COUNTS = [[6, 3, 1], [3, 2, 1], [5, 2, 3], [3, 2], [5, 1]];

  function makeSample(lang) {
    const L = DATA[lang];
    const r = rng(20270111);
    const pick = (arr) => arr[Math.floor(r() * arr.length)];
    const rows = [L.header];
    const people = [];
    let n = 0;
    L.units.forEach((u, ui) => {
      u.jobs.forEach(([job, grade, base], ji) => {
        for (let k = 0; k < COUNTS[ui][ji]; k++) {
          n++;
          const female = r() < 0.45;
          const g = female ? L.female : L.male;
          const first = pick(g.first), last = pick(g.last);
          const name = lang === "ru" ? `${last} ${first}` : `${first} ${last}`;
          const by = 1970 + Math.floor(r() * 32), bm = 1 + Math.floor(r() * 12), bd = 1 + Math.floor(r() * 28);
          const hy = 2012 + Math.floor(r() * 14), hm = 1 + Math.floor(r() * 12), hd = 1 + Math.floor(r() * 28);
          const salary = Math.round((base * (0.9 + r() * 0.22)) / 500) * 500;
          // Monthly salary in the Russian example, annual in the English one.
          const bonus = lang === "ru" ? Math.round((salary * (0.6 + r() * 1.4)) / 1000) * 1000 : Math.round((salary * (0.05 + r() * 0.15)) / 100) * 100;
          const city = job.match(/директор|Head|Chief/i) ? L.cities[0] : pick(L.cities);
          const mail = `${lang === "ru" ? "u" + (1000 + n) : (first[0] + last).toLowerCase()}@${L.mail}`;
          people.push({ last });
          rows.push([L.id(n), name, L.date(bd, bm, by), female ? L.genders[1] : L.genders[0], u.unit, job, String(grade), city, L.date(hd, hm, hy), String(salary), String(bonus), mail, ""]);
        }
      });
    });
    // Comments are filled after all people exist, so a comment can name a colleague.
    for (let i = 1; i < rows.length; i++) {
      const c = L.comments[i % L.comments.length];
      rows[i][12] = c.replace("{surname}", people[(i * 5) % people.length].last);
    }
    return rows;
  }

  const api = { makeSample };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.CBLSample = api;
})(typeof window !== "undefined" ? window : globalThis);
