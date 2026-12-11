# План-факт ФОТ

**[Открыть дашборд](https://olgadimitrovagit.github.io/comp-budget-lab-ru/budget-plan-fact/)**

Дашборд сигнальный. HR-директор открывает ссылку с телефона и за несколько
секунд видит один из двух исходов: бюджет исполняется в пределах порога или есть
проблема и пора звонить.

Дашборд отвечает, где бюджет расходится с планом и на сколько. Почему — не
отвечает: причины выясняют в разговоре.

## Ничего скачивать не нужно

Откройте ссылку — дашборд работает в браузере. Загрузите свой CSV, и цифры
посчитаются прямо во вкладке: ничего не отправляется и не сохраняется, страница
не делает ни одного сетевого запроса. Затем она отдаёт тот же самодостаточный
файл уже с вашими данными — его можно переслать дальше.

Если удобнее таблица или нужна копия:

| | |
|---|---|
| **[budget-plan-fact-model.xlsx](budget-plan-fact-model.xlsx)** | тот же расчёт в Excel, живые формулы. Скачайте и откройте: больше ничего не нужно. |
| **[sample.csv](sample.csv)** | формат входных данных, заполненный примером. Замените строки своими. |

Всё в папке `build/` — исходники, из которых собирается страница, генератор
демо-данных и проверки цифр. Это лежит здесь, чтобы расчёт можно было проверить.
**Чтобы пользоваться дашбордом или моделью, ничего из этого не нужно.**

## Что такое ФОТ здесь

План и факт — одна итоговая сумма ФОТ по подразделению за месяц, в том виде,
в каком её выгружает учёт. Дашборд и модель не раскладывают ФОТ на
составляющие: они считают отклонения от того, что в файле. Главное, чтобы
план и факт были посчитаны одинаково.

## Демо-данные

Семь подразделений, двенадцать месяцев, годовой план ФОТ — 521 149 442 ₽. Факт —
по август включительно, сентябрь–декабрь — прогноз. Компания та же, что в
[калькуляторе пересмотра зарплат](https://olgadimitrovagit.github.io/comp-budget-lab-ru/merit-matrix-calculator/):
212 сотрудников; план отдела — их годовой ФОТ, разложенный по месяцам с учётом
сезонности отпусков.

| | План, ₽ | Факт и прогноз, ₽ | Отклонение |
|---|---|---|---|
| Факт 8M YTD | 346 564 379 | 359 535 959 | **+12 971 580 ₽** (+3,74%) |
| Прогноз сен–дек | 174 585 063 | 181 123 244 | **+6 538 181 ₽** (+3,74%) |
| **Прогноз 12M YTD** | **521 149 442** | **540 659 203** | **+19 509 761 ₽** (+3,74%) |

Порог «проблемы» настраивается, по умолчанию 3%. Ожидаемое исполнение за год выше плана
на порог и больше — дашборд подаёт сигнал.

### По подразделениям

| Подразделение | План на год, ₽ | Ожидание, ₽ | Отклонение |
|---|---|---|---|
| Продажи | 91 916 763 | 100 690 111 | +9,54% |
| Разработка | 126 482 645 | 130 242 680 | +2,97% |
| Производство | 77 046 349 | 79 302 959 | +2,93% |
| Операции | 81 139 868 | 83 368 773 | +2,75% |
| Маркетинг | 73 600 430 | 75 484 780 | +2,56% |
| Поддержка клиентов | 42 946 608 | 43 905 993 | +2,23% |
| Юристы | 28 016 778 | 27 663 907 | −1,26% |

Основной перерасход даёт отдел продаж: без него компания была бы около +2,5%,
в пределах порога. Перерасходуют шесть подразделений из семи, Юристы — ниже
плана.

## Откуда прогноз

Прогноз на сентябрь–декабрь продолжает тренд каждого подразделения: план
месяца, умноженный на (1 + тренд). Тренд задан для каждого подразделения на
листе «Тренд» Excel-модели; в демо он близок к отклонению за январь–август, но
это вводимое значение, а не формула.
Прогноз «ровно по плану» молча предполагал бы, что перерасход с сентября
исчезнет.

## Формат входных данных

CSV с колонками:

```
department,month,month_no,plan,fact,forecast
Продажи,янв,1,1200000,1176000,
Продажи,сен,9,1200000,,1200000
```

`fact` заполнен по последний закрытый месяц и пуст после него; `forecast` —
наоборот. У каждого подразделения должны быть все двенадцать месяцев. Месяцы —
краткие русские названия (`янв` … `дек`), порядок задаёт `month_no`. Суммы в
рублях. `sample.csv` — рабочий пример на два подразделения.

Комментарий для директора вводится на странице, в CSV его нет.

## Excel-модель

`budget-plan-fact-model.xlsx` повторяет расчёт живыми формулами на семи листах:
план → факт → отклонение → накопительный итог → прогноз по тренду → итог года.
Ни одна величина, которую можно посчитать, не вписана числом: openpyxl пишет
формулы, считает их настоящий Excel. Жёлтое — исходные данные, голубое —
формулы, зелёное — настройки (число месяцев с фактом, порог сигнала). Тренд
подразделений — на листе «Тренд»: поменяйте его, и прогноз с итогами
пересчитаются.

Книга пересчитана живым Excel и сходится с CSV до 0,00 ₽ по пяти контрольным
цифрам: план года, ожидаемое исполнение за год, отклонение за год, план и факт за восемь
месяцев. Ошибок формул нет.

## Файлы

```
index.html                          the dashboard, self-contained, no network requests
budget-plan-fact-model.xlsx         the same model in Excel, live formulas
sample.csv                          two-department example of the input format
README.md                           this file

build/                              sources and checks - not needed to use the tool
  template.html                     markup and page logic (calculation, CSV, threshold)
  build_dashboard.py                checks the data and embeds it into the page
  lovable/                          styles and chart, inlined into the page at build
    styles.css                      Tailwind 4 stylesheet: palette, both themes, components
    chart.jsx                       the monthly chart (React + Recharts)
    build.py                        compiles both, inlines them, calls build_dashboard.py
    package.json, package-lock.json the pinned toolchain (npm ci)
    vite.config.js, entry.js        bundle settings
  generate_dataset.py               the seeded dataset generator, with its checks
  budget-plan-fact.csv              the demo dataset, 7 departments x 12 months
  department-deviation.csv          per-department trend, input to the generator and the model
  make_sample.py                    writes sample.csv
  build_model.py                    builds the Excel workbook from the CSV
  recalc_model.ps1                  recalculates the workbook and checks it against the CSV
  comment.txt                       the comment baked into the published build
  check-network.js                  no network request on load or after a CSV is picked; four CSV formats give the same figures
  make_fixtures.py                  writes build/fixtures/: the same dataset as comma/UTF-8, Excel-ru (;, decimal comma, Windows-1251 and UTF-8 BOM), quoted decimal comma
```

Дашборд собирается скриптом. Правки — в `build/template.html` или `build/lovable/`, затем
`python build/lovable/build.py`: он пишет `index.html`, который и публикуется.
React и Recharts встроены в страницу, поэтому из сети она ничего не грузит.

## Как воспроизвести цифры

```
python build/generate_dataset.py          # writes budget-plan-fact.csv, runs 8 checks
python build/build_model.py               # writes budget-plan-fact-model.xlsx
powershell -File build/recalc_model.ps1   # recalculates it and verifies against the CSV
cd build/lovable && npm ci && cd ../..    # once: Node 20+, installs the toolchain
python build/lovable/build.py             # writes index.html
node build/check-network.js               # fails on any request, on load or after upload
```

Генератор детерминирован (фиксированный seed) и воспроизводит тот же CSV байт в
байт. Генератор берёт ФОТ сотрудников из общей демо-компании
(`../demo-company/employees.csv`), поэтому эта папка нужна вместе с ним. При расхождении проверки в каждом скрипте завершаются с ошибкой.

`check-network.js` нужны `puppeteer-core` и локальный Chrome; путь к Chrome,
если он не стандартный для Windows, задаётся переменной `CHROME_PATH`. Проверка выбирает
`sample.csv` через поле загрузки на странице, так что запрос, вызванный первой
загрузкой файла, тоже валит проверку. Затем она загружает тот же набор данных в четырёх
форматах (`build/fixtures/`, пишет `python build/make_fixtures.py`): запятая и UTF-8,
русский Excel (`;`, десятичная запятая, Windows-1251 и UTF-8 с BOM), запятая с цифрами в
кавычках; цифры на странице должны совпасть, а сломанный файл — быть отклонён.

## Ограничения

Данные смоделированы генератором, реальной компании за ними нет. Дашборд
показывает метод; это не финансовая и не бухгалтерская консультация.

Сознательно вне рамок: объяснение отклонений, планирование численности,
несколько валют, разбивка ФОТ на составляющие и любое сравнение подразделений, кроме размера
отклонения.

## Лицензия

[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Можно использовать и
переделывать, в том числе коммерчески, с указанием автора.
