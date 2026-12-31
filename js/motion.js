/* Movement: redrawing a board without restarting its animations, small one-off animations, petals, and Pip the mole. */
{
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const moves = {
    pop: [[{ transform: 'scale(.6)' }, { transform: 'scale(1.12)', offset: .55 }, { transform: 'scale(1)' }], 340],
    hop: [[{ transform: 'translateY(0) scale(1,1)' }, { transform: 'translateY(6%) scale(1.12,.86)', offset: .18 }, { transform: 'translateY(-34%) scale(.94,1.1) rotate(-7deg)', offset: .48 }, { transform: 'translateY(4%) scale(1.1,.9)', offset: .8 }, { transform: 'none' }], 620],
    shake: [[0, -7, 6, -4, 3, 0].map(x => ({ transform: `translateX(${x}px)` })), 340],
    dig: [[{ transform: 'perspective(500px) rotateX(-80deg) scale(.9)', opacity: 0 }, { transform: 'perspective(500px) rotateX(14deg) scale(1.03)', opacity: 1, offset: .6 }, { transform: 'none' }], 480],
  };
  G.calm = () => calm.matches;
  G.anim = (el, kind, delay = 0) => { if (el && !calm.matches) el.animate(moves[kind][0], { duration: moves[kind][1], delay, easing: 'ease-out' }); };
  /* play a layout change as a glide: note the old places, run fn, slide from there */
  G.glide = (els, fn) => {
    els = [...els]; const was = els.map(e => e.getBoundingClientRect().top); fn();
    if (!calm.matches) els.forEach((e, i) => { const d = was[i] - e.getBoundingClientRect().top; if (d) e.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.3,1.35,.5,1)' }); });
  };

  /* Update an SVG to new markup. Unchanged shapes keep their node, so nothing replays. A shape with data-k is moved and
     recolored in place, so CSS transitions apply. A removed .pop shape shrinks away, or slides if `fly` is [from, to]. */
  G.morph = (svg, html, n, fly) => {
    const tmp = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); tmp.innerHTML = html;
    const intro = !svg.firstChild, same = new Map(), keyed = new Map(), keep = new Set();
    for (const e of svg.children) if (!e._gone) { const k = e.dataset.k; if (k) keyed.set(k, e); else same.has(e._h) ? same.get(e._h).push(e) : same.set(e._h, [e]); }
    const list = [...tmp.children].map(e => {
      const h = e.outerHTML, k = e.dataset.k, old = k ? keyed.get(k) : same.get(h)?.shift();
      if (!old) { e._h = h; if (intro && e.dataset.c) { const c = +e.dataset.c; e.style.animationDelay = (c % n + (c / n | 0)) * 28 + 'ms'; } return e; }
      keep.add(old);
      if (k && old._h !== h) { for (const a of e.attributes) if (old.getAttribute(a.name) !== a.value) old.setAttribute(a.name, a.value); if (old.innerHTML !== e.innerHTML) old.innerHTML = e.innerHTML; old._h = h; }
      return old;
    });
    for (const e of [...svg.children]) if (!keep.has(e) && !e._gone) {
      if (!e.classList.contains('pop') || calm.matches) { e.remove(); continue; }
      e._gone = true;
      let to = { transform: 'scale(0)', opacity: 0 }, t = 150;
      if (fly) { if (+e.dataset.c !== fly[0]) { e.remove(); continue; } const d = fly[1] - fly[0], r = Math.trunc(d / n); to = { transform: `translate(${(d - r * n) * 100}px,${r * 100}px) scale(.75)`, opacity: .5 }; t = 170; }
      e.animate([{ transform: 'none', opacity: 1 }, to], { duration: t, easing: 'ease-in', fill: 'forwards' }).onfinish = () => e.remove();
    }
    let at = svg.firstChild;
    for (const e of list) { while (at && at._gone) at = at.nextSibling; if (e === at) at = at.nextSibling; else svg.insertBefore(e, at); }
  };

  /* the old board slides off as the new one slides on */
  G.swap = (win, stage, make) => {
    const old = stage.firstChild && !calm.matches && stage.cloneNode(true);
    win.querySelectorAll('.leaving').forEach(e => e.remove());
    make();
    if (!old) return;
    old.removeAttribute('id'); old.querySelectorAll('[id]').forEach(e => e.removeAttribute('id')); old.className = 'leaving'; old.inert = true; win.append(old);
    old.animate([{ transform: 'none' }, { transform: 'translateX(-106%) rotate(-3deg)' }], { duration: 320, easing: 'cubic-bezier(.6,0,.8,.4)', fill: 'forwards' }).onfinish = () => old.remove();
    stage.animate([{ transform: 'translateX(106%) rotate(3deg)' }, { transform: 'none' }], { duration: 430, delay: 60, easing: 'cubic-bezier(.2,1.15,.4,1)', fill: 'backwards' });
  };

  /* Petals: thrown up from a point, then drifting down. One canvas, only alive while something is falling. */
  let bits = [], cv = null, prev = 0;
  const frame = now => {
    const g = cv.getContext('2d'), d = devicePixelRatio || 1, dt = Math.min(.04, (now - prev) / 1000 || .016); prev = now;
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, innerWidth, innerHeight);
    bits = bits.filter(b => b.y < innerHeight + 30 && b.life > 0);
    for (const b of bits) {
      if ((b.wait -= dt) > 0) continue;
      b.life -= dt; b.vx *= 1 - 1.6 * dt; b.vy += 620 * dt; if (b.vy > b.max) b.vy = b.max; b.sway += b.ws * dt; b.turn += b.wt * dt;
      b.x += (b.vx + Math.sin(b.sway) * 38) * dt; b.y += b.vy * dt;
      g.save(); g.translate(b.x, b.y); g.rotate(b.turn); g.scale(1, .35 + .65 * Math.abs(Math.cos(b.sway * 1.4))); g.globalAlpha = Math.min(1, b.life * 1.6); g.fillStyle = b.color;
      g.beginPath();
      if (b.round) g.arc(0, 0, b.s * .42, 0, 7); else { g.moveTo(0, -b.s); g.quadraticCurveTo(b.s * .95, -b.s * .1, 0, b.s); g.quadraticCurveTo(-b.s * .95, -b.s * .1, 0, -b.s); }
      g.fill(); g.restore();
    }
    if (bits.length) requestAnimationFrame(frame); else { cv.remove(); cv = null; }
  };
  G.petals = (box, colors, count) => {
    if (calm.matches) return;
    for (let i = 0; i < count; i++) {
      const side = i % 2 ? 1 : -1, x = box.left + box.width * (side > 0 ? .06 : .94), v = 380 + Math.random() * 520;
      bits.push({ x, y: box.bottom - 10, vx: side * (60 + Math.random() * 420), vy: -v, max: 90 + Math.random() * 110, s: 6 + Math.random() * 7, sway: Math.random() * 7, ws: 2 + Math.random() * 4, turn: Math.random() * 7, wt: (Math.random() - .5) * 7, life: 2.4 + Math.random() * 1.6, wait: (i % 3) * .16, color: colors[i % colors.length], round: i % 5 === 0 });
    }
    if (cv) return;
    cv = document.createElement('canvas'); cv.className = 'petals'; cv.setAttribute('aria-hidden', 'true');
    const d = devicePixelRatio || 1; cv.width = innerWidth * d; cv.height = innerHeight * d; document.body.append(cv); prev = performance.now(); requestAnimationFrame(frame);
  };

  /* Pip, the garden's mole. Pops out of a molehill holding the flower just grown; droops when a round is lost. */
  const paw = x => `<ellipse cx="${x}" cy="66" rx="9" ry="11" fill="#f6a5a0"/><path d="M${x - 5} 58v-5M${x} 57v-6M${x + 5} 58v-5" stroke="#f6a5a0" stroke-width="4" stroke-linecap="round"/>`;
  G.pip = (flower, sad) => `<svg viewBox="0 0 120 130" class="${sad ? 'sad' : 'dance' + (1 + Math.random() * 3 | 0)}" aria-hidden="true"><clipPath id="burrow"><path d="M-30-60H150V113H-30z"/></clipPath>
    <g clip-path="url(#burrow)"><g class="rise"><g class="jig">
      <g class="arm l">${paw(17)}<path d="M20 74q6 14 18 16" stroke="#6b5a86" stroke-width="12" stroke-linecap="round" fill="none"/></g>
      <g class="arm r">${sad ? '' : `<path d="M103 66V34" stroke="#2f7d32" stroke-width="4"/>${G.use(flower, 84, 4, 38)}`}${paw(103)}<path d="M100 74q-6 14-18 16" stroke="#6b5a86" stroke-width="12" stroke-linecap="round" fill="none"/></g>
      <path d="M60 28c28 0 34 26 34 50v52H26V78c0-24 6-50 34-50z" fill="#7d6b9a"/><path d="M60 28c28 0 34 26 34 50v52H74c10-30 8-80-14-102z" fill="#6b5a86"/><ellipse cx="60" cy="104" rx="21" ry="24" fill="#cbbede"/>
      <path d="M22 37q38-14 76 0-4 7-12 6-26-7-52 0-8 1-12-6z" fill="#e9b949"/><path d="M38 35q2-23 22-23t22 23q-22-7-44 0z" fill="#f7d06a"/><path d="M38 35q22-7 44 0l-1-6q-21-7-42 0z" fill="#4a9e3f"/>
      <g class="eyes" fill="none" stroke="#2b1b33" stroke-width="4" stroke-linecap="round">${sad ? '<path d="M39 58q5-6 10-3M71 55q5-3 10 3"/>' : '<path d="M38 58q6-9 12 0M70 58q6-9 12 0"/>'}</g>
      <circle cx="36" cy="69" r="6" fill="#f0a0b8" opacity=".7"/><circle cx="84" cy="69" r="6" fill="#f0a0b8" opacity=".7"/>
      ${sad ? '<path d="M53 82q7-6 14 0" stroke="#2b1b33" stroke-width="3.5" fill="none" stroke-linecap="round"/>' : '<path d="M50 75q10 18 20 0z" fill="#7a2748"/><path d="M55 81q5-3 10 0-5 5-10 0z" fill="#f58aa0"/>'}
      <ellipse cx="60" cy="69" rx="10" ry="7" fill="#f58a94"/><ellipse cx="57" cy="66.500" rx="3" ry="1.800" fill="#fff" opacity=".8"/>
    </g></g></g>
    <path d="M4 128q4-20 22-18 8-10 20-5 14-7 26 1 14-6 22 4 18-1 22 18z" fill="#7a4a21"/><path d="M4 128q4-12 18-10 10-6 22-1 16-5 30 0 12-4 20 1 18-1 22 10z" fill="#5b3417"/>
    <g class="crumbs" fill="#7a4a21"><circle cx="30" cy="108" r="4"/><circle cx="52" cy="104" r="3"/><circle cx="72" cy="104" r="4"/><circle cx="92" cy="108" r="3"/></g></svg>`;
}
