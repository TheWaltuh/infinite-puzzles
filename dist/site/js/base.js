/* Shared helpers. Everything hangs off one global, G, so the site also works opened straight from disk. */
var G = globalThis.G = { games: [], LEVELS: ['Gentle', 'Regular', 'Tricky'] };

G.rng = seed => () => {
  seed = seed + 0x6D2B79F5 | 0;
  let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
G.int = (r, n) => Math.floor(r() * n);
G.pick = (r, a) => a[G.int(r, a.length)];
G.shuffle = (r, a) => {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = G.int(r, i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
G.range = n => Array.from({ length: n }, (_, i) => i);
G.hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = Math.imul(h, 33) ^ s.charCodeAt(i); return (h >>> 0).toString(36); };
G.esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

/* Orthogonal neighbours on an n by n board, cached. */
G.nb = n => G.nb[n] || (G.nb[n] = G.range(n * n).map(c => {
  const r = c / n | 0, k = c % n, o = [];
  if (r) o.push(c - n); if (r < n - 1) o.push(c + n); if (k) o.push(c - 1); if (k < n - 1) o.push(c + 1);
  return o;
}));
G.edge = (a, b) => a < b ? a + '-' + b : b + '-' + a;

/* Random path through every cell of the board ("backbite" moves on a zigzag). */
G.fullPath = (r, n) => {
  const nb = G.nb(n);
  let p = G.range(n * n).map(i => { const y = i / n | 0, x = i % n; return y * n + (y % 2 ? n - 1 - x : x); });
  for (let i = 0; i < n * n * 25; i++) {
    if (r() < .5) p.reverse();
    const e = p[p.length - 1], c = G.pick(r, nb[e]), at = p.indexOf(c);
    if (at < p.length - 2) p = p.slice(0, at + 1).concat(p.slice(at + 1).reverse());
  }
  return p;
};
