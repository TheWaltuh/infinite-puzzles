// The website build must work with no connection after one visit, and dist/ must be up to date.  node test/offline.test.js [screenshot folder]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const root = path.join(__dirname, '../dist/site'), out = process.argv[2], type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { const f = path.join(root, q.url === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': type[path.extname(f)] || 'text/plain' }); r.end(d); }); }).listen(0);
(async () => {
  for (const f of ['index.html', 'css/style.css', 'js/app.js', 'js/motion.js', 'js/games/boards.js', 'js/games/words.js']) assert(fs.readFileSync(path.join(root, f)).equals(fs.readFileSync(path.join(__dirname, '..', f))), f + ' changed: run node tools/build.js');
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 390, height: 844 } }), page = await ctx.newPage(), errs = [];
  page.on('pageerror', e => errs.push(e.message)); page.on('response', r => r.status() >= 400 && errs.push(r.url()));
  await page.goto(`http://localhost:${srv.address().port}/`); await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForFunction(() => navigator.serviceWorker.controller);
  srv.closeAllConnections(); srv.close(); await ctx.setOffline(true);
  await page.reload(); await page.waitForSelector('.packet'); await page.evaluate(() => document.fonts.ready);
  assert(await page.evaluate(() => document.fonts.check('20px Caprasimo') && [...document.fonts].some(f => f.family.includes('Caprasimo') && f.status === 'loaded')), 'font offline');
  await page.click('.packet:nth-child(3)'); await page.waitForFunction(() => G.debug()?.g.id === 'snail');
  for (let k = 0; k < 60 && !await page.evaluate(() => G.debug().over); k++) await page.evaluate(() => document.getElementById('hint').click());
  assert(await page.isVisible('#pip svg')); if (out) { await page.waitForTimeout(1200); await page.screenshot({ path: path.join(out, 'offline.png') }); }
  const m = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'))); m.icons.forEach(i => assert(fs.existsSync(path.join(root, i.src))));
  assert.deepEqual(errs, []); console.log('offline ok'); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
