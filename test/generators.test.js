// node test/generators.test.js [puzzles per level]
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const load = f => vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../js', f), 'utf8'), f);
['base', 'data-clues', 'data-themes', 'data-words', 'gen-logic', 'gen-words'].forEach(f => load(f + '.js'));
const N = +process.argv[2] || 40;

const check = {
  crows(p) {
    const s = G.crows.solve(p.n, p.reg, 3); assert.equal(s.length, 1); assert.deepEqual(s[0].map((c, y) => y * p.n + c), p.sol);
    p.sol.forEach(a => p.sol.forEach(b => assert(!G.crows.clash(p.n, p.reg, a, b))));
  },
  bees(p) {
    assert.deepEqual(G.bees.logic(p.n, p.giv, p.signs), p.sol);
    for (let i = 0; i < 2 * p.n; i++) assert(G.bees.fits(p.n, i, p.sol, p.signs).length === 1);
  },
  snail(p) {
    assert.equal(new Set(p.sol).size, p.n ** 2); p.sol.slice(1).forEach((c, i) => assert(G.nb(p.n)[c].includes(p.sol[i]) && !p.walls[G.edge(c, p.sol[i])]));
    assert.deepEqual(p.sol.map(c => p.num[c]).filter(Boolean), G.range(Math.max(...p.num)).map(i => i + 1));
    assert.equal(p.num[p.sol.at(-1)], Math.max(...p.num)); assert.equal(G.snail.other(p.n, p.num, p.walls, p.sol[0], p.sol, 1e6), null);
  },
  tray(p) { assert.equal(G.tray.count(p.giv.slice(), 3), 1); p.sol.forEach((v, c) => assert(G.tray.peers[c].length === 12 && G.tray.peers[c].every(q => p.sol[q] !== v))); },
  beds(p) { assert.equal(G.beds.count(p.n, p.clues, 3, 1e6), 1); assert.equal(new Set(p.sol.flatMap(q => G.beds.cells(p.n, q))).size, p.n ** 2); p.clues.forEach((c, i) => assert(G.beds.fits(c, p.sol[i]))); },
  dew(p) { let g = p.g; for (const [a, b] of p.sol) { assert(G.dew.join(g[a], g[b]) != null); g = G.dew.move(g, a, b); } assert.equal(g.filter(v => v != null).length, 1); },
  vine(p) {
    assert.equal(G.vine.count(p.n, p.L, p.lens, 1e6), 1); const u = p.sol.flatMap(s => s.cs); assert.equal(new Set(u).size, p.L.filter(Boolean).length); assert.equal(u.length, p.L.filter(Boolean).length);
    p.sol.forEach(s => { assert.equal(s.cs.map(c => p.L[c]).join(''), s.w); s.cs.slice(1).forEach((c, i) => assert(G.nb(p.n)[c].includes(s.cs[i]))); });
  },
  trellis(p) {
    p.words.forEach((w, i) => p.words.forEach((x, j) => assert.equal(G.trellis.near(w, x), Math.abs(i - j) === 1))); assert(p.clues.every(Boolean)); assert(!G.trellis.sorted(p.order));
  },
  root(p) { assert.equal(p.items.length, 5); assert(G.root.right(p, p.a), p.a); },
};
let seed = 1;
for (const id in check) for (let lvl = 0; lvl < 3; lvl++) {
  const used = [], seen = new Set(); let max = 0, sum = 0;
  for (let i = 0; i < N; i++) { const t = performance.now(), p = G[id].gen(G.rng(seed++ * 104729), lvl, used), d = performance.now() - t; sum += d; max = Math.max(max, d); check[id](p); used.push(p.id); seen.add(JSON.stringify(p)); }
  assert(seen.size > N * .95, id + ' repeats: ' + seen.size);
  console.log(id.padEnd(8), G.LEVELS[lvl].padEnd(8), `${seen.size}/${N} unique`, `avg ${sum / N | 0}ms max ${max | 0}ms`);
}
// data checks
G.trellis.load(); for (const w in G.trellis.clue) if (new RegExp('\\b' + w, 'i').test(G.trellis.clue[w])) console.log('clue gives away', w, '|', G.trellis.clue[w]);
console.log('lonely ladder words:', Object.keys(G.trellis.next).filter(w => !G.trellis.next[w].length).join(' ') || 'none', '| usable', G.trellis.start.length);
G.root.bank.forEach(b => b.clues.forEach(c => { if (b.keys.some(k => c.toLowerCase().includes(k))) console.log('theme gives away', b.a, '|', c); }));
console.log('ok');
