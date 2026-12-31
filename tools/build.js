// Packs the site.  node tools/build.js
//   dist/endless-garden.html  everything in one file, to open straight from disk
//   dist/site/                the same game as a small website: upload this folder to any static host
//   sw.js                     offline support, stamped with a hash so browsers pick up each new build
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = path.join(__dirname, '..'), at = f => path.join(root, f), read = f => fs.readFileSync(at(f), 'utf8'), b64 = f => fs.readFileSync(at(f)).toString('base64');
const html = read('index.html'), scripts = [...html.matchAll(/<script src="(.+?)"><\/script>\n/g)].map(m => m[1]);
const files = ['index.html', 'manifest.webmanifest', 'css/style.css', 'fonts/caprasimo.woff2', 'fonts/figtree.woff2', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', ...scripts];

const stamp = crypto.createHash('sha256'); files.forEach(f => stamp.update(f).update(fs.readFileSync(at(f))));
const version = stamp.digest('hex').slice(0, 12);
fs.writeFileSync(at('sw.js'), `/* Written by tools/build.js. Saves the whole game on first visit, then serves it from there. */
const CACHE = 'endless-garden-${version}', FILES = ${JSON.stringify(['./', ...files])};
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('endless-garden-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method === 'GET' && new URL(e.request.url).origin === location.origin) e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request))); });
`);

fs.rmSync(at('dist'), { recursive: true, force: true });
for (const f of [...files, 'sw.js', 'js/WORDS-LICENSE.txt', 'fonts/caprasimo-OFL.txt', 'fonts/figtree-OFL.txt']) { fs.mkdirSync(path.dirname(at('dist/site/' + f)), { recursive: true }); fs.copyFileSync(at(f), at('dist/site/' + f)); }

const css = read('css/style.css').replace(/url\(\.\.\/(fonts\/.+?)\)/g, (_, f) => `url(data:font/woff2;base64,${b64(f)})`);
const js = scripts.map(f => `/* ${f} */\n${read(f)}`).join('\n');
if (/<\/script/i.test(js)) throw Error('a script contains a closing tag');
const once = (s, a, b) => { if (!s.includes(a)) throw Error('missing: ' + a); return s.replace(a, () => b); };
let one = html.replace(/<script src=".+?"><\/script>\n/g, '');
one = once(one, '<link rel="manifest" href="manifest.webmanifest">\n', '');
one = once(one, 'href="icons/icon-180.png"', `href="data:image/png;base64,${b64('icons/icon-180.png')}"`);
one = once(one, '<link rel="stylesheet" href="css/style.css">', `<style>\n${css}</style>`);
one = once(one, '</body>', `<!-- Fonts: Caprasimo and Figtree, SIL Open Font License 1.1. Word list: SCOWL, notice below. -->\n<script type="text/plain">\n${read('js/WORDS-LICENSE.txt')}</script>\n<script>\n${js}</script>\n</body>`);
if (/(?:src|href)="(?!data:|#)/.test(one.replace(/<script>[\s\S]*<\/script>/, ''))) throw Error('the single file still loads something');
fs.writeFileSync(at('dist/endless-garden.html'), one);
console.log(version, (one.length / 1024 | 0) + ' KB in one file');
