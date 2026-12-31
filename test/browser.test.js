// Plays every game in a real browser with the mouse and keyboard. Needs Playwright.  node test/browser.test.js [screenshot folder]
// PAGE=dist/endless-garden.html tests the single-file build instead of the site.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..'), out = process.argv[2], type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const srv = http.createServer((q, r) => { const f = path.join(root, q.url === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': type[path.extname(f)] || 'text/plain' }); r.end(d); }); }).listen(0);
(async () => {
  const b = await chromium.launch(), url = process.env.PAGE ? 'file://' + path.resolve(process.env.PAGE) : `http://localhost:${srv.address().port}/`, ids = ['crows', 'bees', 'snail', 'tray', 'beds', 'dew', 'vine', 'trellis', 'root'];
  /* three workers, each with its own browser context, so saved data never mixes */
  await Promise.all([0, 1, 2].map(k => run(b, url, ids.filter((_, i) => i % 3 === k), k === 0)));
  console.log('ok'); await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });

async function run(b, url, mine, general) {
  const page = await (await b.newContext({ viewport: { width: 1100, height: 860 } })).newPage(), errs = [];
  page.on('pageerror', e => errs.push(e.stack)); 
  const shot = n => out && page.screenshot({ path: path.join(out, n + '.png') });
  const P = f => page.evaluate(`(()=>{const P=G.debug();return ${f}})()`);
  const at = async c => { const n = await P('P.g.size(P.puz)'), r = await page.locator('#board').boundingBox(); return [r.x + (c % n + .5) * r.width / n, r.y + ((c / n | 0) + .5) * r.height / n]; };
  const settle = () => page.waitForFunction(() => !['#stage', '.crate'].some(s => document.querySelector(s).getAnimations().length));
  const tap = async c => page.mouse.click(...await at(c));
  const drag = async cs => { await page.mouse.move(...await at(cs[0])); await page.mouse.down(); for (const c of cs.slice(1)) await page.mouse.move(...await at(c), { steps: 4 }); await page.mouse.up(); };
  const play = {
    async crows() { for (const c of await P('P.puz.sol')) { await tap(c); await tap(c); } },
    async bees() { const p = await P('P.puz'); for (let c = 0; c < p.n ** 2; c++) if (p.giv[c] < 0) { await tap(c); if (!p.sol[c]) await tap(c); } },
    async snail() { await drag(await P('P.puz.sol')); },
    async tray() { const p = await P('P.puz'); for (let c = 0; c < 36; c++) if (!p.giv[c]) { await tap(c); c % 2 ? await page.keyboard.press(String(p.sol[c])) : await page.click(`[data-act="${p.sol[c]}"]`); } },
    async beds() { const p = await P('P.puz'); for (const [x, y, w, h] of p.sol) await drag([y * p.n + x, (y + h - 1) * p.n + x + w - 1]); },
    async dew() { for (const [i, m] of (await P('P.puz.sol')).entries()) { if (i % 2) await drag(m); else { await tap(m[0]); await tap(m[1]); } } },
    async vine() { for (const s of await P('P.puz.sol')) await drag(s.cs); },
    async trellis() {
      const w = await P('P.puz.words');
      for (let i = 1; i < w.length - 1; i++) await page.fill('#rung' + i, w[i]);
      for (let k = 0; k < 60 && !await P('P.g.open(P)'); k++) { const o = await P('P.st.order'), j = o.findIndex((v, i) => i && v < o[i - 1]); await page.click(`[data-i="${o[j]}"] [data-d="-1"]`); }
      const [t, u] = await P('P.g.ends(P)'); await page.fill('#runga', w[t]); await page.fill('#rungb', w[u]);
    },
    async root() { await page.fill('#guess', 'zzz'); await page.keyboard.press('Enter'); assert.equal(await P('P.st.n'), 2); await page.fill('#guess', await P('P.puz.a')); await page.keyboard.press('Enter'); },
  };
  await page.goto(url); if (general) await shot('home-empty');
  let total = 0;
  for (const id of mine) {
    await page.goto(url + '#' + id); await page.waitForFunction(id => G.debug()?.g.id === id, id);
    for (const lvl of id === 'root' ? [1] : [1, 0, 2]) {
      if (await P('P.lvl') !== lvl) await page.click(`#lvl [data-v="${lvl}"]`);
      await shot(`${id}-${lvl}`);
      const before = JSON.stringify(await P('P.puz'));
      await settle(); await play[id](); total++;
      assert(await P('P.over'), `${id} level ${lvl} did not finish: ` + JSON.stringify(await P('[P.puz,P.st]')));
      assert(await page.isVisible('#done'));
      if (lvl === 1) { await page.waitForTimeout(1250); await shot(`${id}-won`); assert(await page.isVisible('#pip svg')); await page.waitForFunction(() => !G.debug().over, null, { timeout: 12000 }); }
      else await page.click('#next');
      assert.notEqual(JSON.stringify(await P('P.puz')), before, 'a new puzzle starts'); assert(!await P('P.over')); assert(await page.isHidden('#done'));
    }
    // hints alone must always finish a puzzle, from a fresh board, and undo must work
    if (id !== 'root') { await page.click('#hint'); assert.equal(await P('P.undo.length'), 1); await page.click('#undo'); assert.equal(await P('P.undo.length'), 0); for (let k = 0; k < 120 && !await P('P.over'); k++) await page.click('#hint'); assert(await P('P.over'), id + ' hints'); total++; await page.click('#next'); }
    // progress survives a reload
    const pz = JSON.stringify(await P('P.puz')); await page.reload(); await page.waitForFunction(() => G.debug()); assert.equal(JSON.stringify(await P('P.puz')), pz, id + ' reload');
    console.log('played', id);
  }
  if (!general) { assert.deepEqual(errs, []); return; }
  await page.goto(url + '#root'); await page.waitForFunction(() => G.debug()?.g.id === 'root'); await page.click('#after [data-v="mix"]'); await settle(); await play.root(); await page.click('#next'); await page.waitForFunction(() => G.debug().g.id !== 'root'); total++;
  await page.goto(url + '#garden'); await page.waitForSelector('.packet'); assert.equal((await page.textContent('#tally')).split(' ')[0], String(total)); await shot('home');
  // phones: no sideways scrolling, board fits
  await page.setViewportSize({ width: 375, height: 720 });
  for (const id of ['garden', ...Object.keys(play)]) { await page.goto(url + '#' + id); await page.waitForTimeout(out ? 900 : 60); assert.equal(await page.evaluate('document.documentElement.scrollWidth'), 375, id); await shot('phone-' + id); }
  await page.emulateMedia({ colorScheme: 'dark' }); await page.setViewportSize({ width: 1100, height: 860 }); await page.goto(url + '#garden'); await page.waitForTimeout(900); await shot('dark-home'); await page.goto(url + '#vine'); await page.waitForTimeout(900); await shot('dark-vine');
  assert.deepEqual(errs, []);
}
