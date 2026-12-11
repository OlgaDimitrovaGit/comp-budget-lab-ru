/* Checks that the dashboard makes no network calls, on load and after a CSV
 * is picked. The page promises that an uploaded file stays in the browser;
 * anything wired to the first upload (a lazy parser, a beacon) would slip past
 * a load-only check, so the sample CSV goes through the real file input.
 *
 * Further uploads are the same dataset saved four ways (comma/UTF-8, Russian
 * Excel in Windows-1251, Russian Excel in UTF-8 with BOM, quoted decimal comma);
 * all must give identical figures. A broken file must be rejected.
 *
 *   node build/check-network.js     exit 1 on any request, an ignored upload
 *                                   a rejected Russian Excel file or a broken
 *                                   file that was accepted
 */
const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');
const os = require('os');

const ROOT = path.resolve(__dirname, '..');
const PAGE = 'file:///' + path.join(ROOT, 'index.html').split(path.sep).join('/');
const SAMPLE = path.join(ROOT, 'sample.csv');

(async () => {
  const b = await puppeteer.launch({
    executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: 'new',
  });
  const p = await b.newPage();
  const requests = [];
  p.on('request', r => {
    const u = r.url();
    if (!u.startsWith('file://') && !u.startsWith('data:') && !u.startsWith('blob:')) requests.push(u);
  });
  await p.goto(PAGE, { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 300));
  console.log('network requests (load):', requests.length ? requests.join('; ') : 'none');

  const loadCount = requests.length;
  const before = await p.evaluate(() => document.body.innerText);
  const input = await p.$('#csv');
  if (!input) { console.error('csv input MISSING'); process.exit(1); }
  await input.uploadFile(SAMPLE);
  await p.waitForNetworkIdle({ idleTime: 500 }).catch(() => {});
  await new Promise(r => setTimeout(r, 1000));
  // A pick the page ignored would make "no requests" meaningless.
  const after = await p.evaluate(() => document.body.innerText);
  // Rejection also changes the text, so look for the success message itself;
  // it sits in a collapsed details block, hence textContent.
  const status = await p.evaluate(() => document.body.textContent);
  const changed = after !== before && status.includes('Загружено строк');
  console.log('page changed after CSV pick:', changed ? 'yes' : 'NO — upload not processed');
  const late = requests.slice(loadCount);
  console.log('network requests (after CSV pick):', late.length ? late.join('; ') : 'none');

  // The same dataset saved four ways (build/make_fixtures.py): comma + UTF-8,
  // Russian Excel (";", decimal comma, Windows-1251), the same in UTF-8 with
  // BOM, and a comma file with quoted decimal-comma amounts. Each goes through
  // the real file input on a fresh page; every one must show the same figures
  // as the comma version, and those figures must differ from the demo's.
  const FIX = path.join(__dirname, 'fixtures');
  const OK = 'Загружено строк';
  const readPage = (pg) => pg.evaluate(() => ({
    text: document.querySelector('main') ? document.querySelector('main').innerText : document.body.innerText,
    // The build ties short words to the next one with a non-breaking space.
    msg: document.getElementById('msg').textContent.replace(/\u00a0/g, ' '),
  }));
  const upload = async (file) => {
    const pg = await b.newPage();
    const reqs = [];
    pg.on('request', r => {
      const u = r.url();
      if (!u.startsWith('file://') && !u.startsWith('data:') && !u.startsWith('blob:')) reqs.push(u);
    });
    await pg.goto(PAGE, { waitUntil: 'networkidle0' });
    const demo = (await readPage(pg)).text;
    const inp = await pg.$('#csv');
    await inp.uploadFile(file);
    await new Promise(r => setTimeout(r, 1000));
    const res = await readPage(pg);
    await pg.close();
    return { demo, text: res.text, msg: res.msg, reqs };
  };

  let formatsOk = true;
  const ref = await upload(path.join(FIX, 'comma-utf8.csv'));
  if (!ref.msg.includes(OK) || ref.text === ref.demo) {
    console.log('comma-utf8.csv: NOT accepted;', ref.msg || '(empty)');
    formatsOk = false;
  }
  for (const name of ['excel-ru-cp1251.csv', 'excel-ru-utf8bom.csv', 'comma-quoted.csv']) {
    const r = await upload(path.join(FIX, name));
    const ok = r.msg.includes(OK) && !r.msg.includes('Файл не принят') && r.text === ref.text && !r.reqs.length;
    if (!ok) console.log('  status:', r.msg || '(empty: the file was not picked up)');
    console.log(name + ':', ok ? 'accepted, same figures as comma-utf8.csv' : 'NOT accepted or figures differ');
    if (!ok) formatsOk = false;
  }

  // A broken file must still be refused, not silently misread: a decimal comma
  // in a ";" file where one amount is text.
  const bad = path.join(os.tmpdir(), 'plan-fact-bad.csv');
  const badText = fs.readFileSync(path.join(FIX, 'excel-ru-utf8bom.csv'), 'utf8').replace('1 176 000,5', 'abc');
  fs.writeFileSync(bad, badText);
  const rej = await upload(bad);
  fs.unlinkSync(bad);
  const rejOk = rej.msg.includes('Файл не принят') && !rej.msg.includes(OK);
  console.log('  status:', rej.msg);
  console.log('broken file:', rejOk ? 'rejected' : 'NOT rejected');
  await b.close();
  if (requests.length || !changed || !formatsOk || !rejOk) process.exit(1);
})().catch(e => { console.error(e); process.exit(1); });
