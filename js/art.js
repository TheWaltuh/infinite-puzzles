/* Original artwork: small SVG symbols on a 100 by 100 field, reused by boards, seed packets and the garden. */
{
  const petals = (n, d, f) => G.range(n).map(i => `<path d="${d}" fill="${f}" transform="rotate(${i * 360 / n} 50 50)"/>`).join('');
  const sym = {
    crow: `<path d="M47 50h6v46h-6z" fill="#7a4a21"/><path d="M12 47h76v6H12z" fill="#7a4a21"/><path d="M12 43l-9 1 6 6-6 6 9 1zM88 43l9 1-6 6 6 6-9 1z" fill="#f2c230"/>
      <path d="M24 43h52l3 14-15 1 3 24H33l3-24-15-1z" fill="#2f6fb0"/><path d="M50 43h26l3 14-15 1 3 24H50z" fill="#245a92"/><path d="M41 62h9v9h-9z" fill="#ffd34d"/>
      <circle cx="50" cy="30" r="15" fill="#f6d79a"/><path d="M50 15a15 15 0 010 30z" fill="#e9c27c"/><path d="M24 23q26-9 52 0l-3 4q-23-7-46 0z" fill="#a8452c"/><path d="M35 21L45 3l9 4 11 14q-15-5-30 0z" fill="#c4583a"/>
      <circle cx="44" cy="31" r="2.4" fill="#2b1b12"/><circle cx="56" cy="31" r="2.4" fill="#2b1b12"/><path d="M43 38q7 5 14 0" stroke="#2b1b12" stroke-width="2" fill="none"/>`,
    bee: `<ellipse cx="38" cy="30" rx="13" ry="20" transform="rotate(-28 38 30)" fill="#dff3fb" stroke="#8fc3d8" stroke-width="2"/><ellipse cx="60" cy="29" rx="13" ry="20" transform="rotate(22 60 29)" fill="#eefaff" stroke="#8fc3d8" stroke-width="2"/>
      <path d="M14 58l-9 2 9 5z" fill="#33231a"/><ellipse cx="49" cy="60" rx="36" ry="23" fill="#ffc629"/><path d="M27 42q-6 18 0 36l9 4q-7-22 0-44zM49 37q-6 23 0 46h10q-6-23 0-46z" fill="#33231a"/><path d="M13 60a36 23 0 0072 0q-36 16-72 0z" fill="#d98a00" opacity=".35"/>
      <circle cx="74" cy="56" r="3.5" fill="#33231a"/><path d="M76 42q4-12 13-11M82 46q8-8 14-4" stroke="#33231a" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    bloom: petals(8, 'M50 50Q34 22 50 7Q66 22 50 50z', '#e8447f') + petals(8, 'M50 50Q50 22 50 7Q66 22 50 50z', '#c92f69') + `<circle cx="50" cy="50" r="14" fill="#ffd34d"/><path d="M50 36a14 14 0 010 28z" fill="#efb01f"/>`,
    snail: `<path d="M8 84q-2-12 12-14l52-2q8-2 8-18 0-10 8-10t8 12q0 32-26 32z" fill="#e6b57c"/><path d="M8 84h62q20 0 25-20 1 8-3 14-7 10-24 10H12q-4 0-4-4z" fill="#c98f52"/>
      <path d="M85 42l-4-18M91 42l5-17" stroke="#c98f52" stroke-width="4" stroke-linecap="round"/><circle cx="81" cy="22" r="4" fill="#33231a"/><circle cx="96" cy="24" r="4" fill="#33231a"/>
      <circle cx="44" cy="47" r="29" fill="#8e4bb0"/><path d="M44 18a29 29 0 010 58 40 40 0 000-58z" fill="#6f3591"/><path d="M44 47q0-8 8-8 10 0 10 11 0 14-16 14-19 0-19-19 0-20 20-20" fill="none" stroke="#e9c6f5" stroke-width="5" stroke-linecap="round"/>`,
    pot: `<path d="M22 44h56l-8 46q-20 5-40 0z" fill="#d9663a"/><path d="M50 44h28l-8 46q-10 3-20 3z" fill="#b84e27"/><path d="M17 32h66v15H17z" fill="#ea7c4e"/><path d="M50 32h33v15H50z" fill="#cf6236"/><path d="M50 32Q48 16 34 10q-6 16 16 22Q52 12 70 8q4 18-20 24z" fill="#4a9e3f"/>`,
    bed: `<path d="M6 22h88v62H6z" fill="#8a5a33"/><path d="M13 29h74v48H13z" fill="#4b2f20"/><path d="M6 77h88v7H6z" fill="#6b421f"/>` + [26, 50, 74].map(x => [44, 66].map(y => `<path d="M${x} ${y}q-12-2-11-14 11 1 11 14 0-14 11-14 1 12-11 14z" fill="${y > 50 ? '#8bcf4a' : '#5fb03c'}"/>`).join('')).join(''),
    vine: `<path d="M10 92C10 40 52 88 50 48S86 30 90 8" fill="none" stroke="#3f8f3a" stroke-width="7" stroke-linecap="round"/><path d="M18 60q-16-6-12-24 18 4 12 24zM42 74q18 14 32 0-14-16-32 0zM54 38Q34 34 38 14q20 4 16 24zM74 34q20 6 22-8-14-8-22 8z" fill="#6cc04a"/><circle cx="66" cy="54" r="7" fill="#7b3fa0"/><circle cx="77" cy="57" r="7" fill="#8e4bb0"/><circle cx="71" cy="66" r="7" fill="#6a3390"/>`,
    dew: `<path d="M50 6Q82 48 82 64a32 30 0 01-64 0Q18 48 50 6z" fill="#3fa9dd"/><path d="M50 6Q82 48 82 64a32 30 0 01-32 30q18-30 0-88z" fill="#2489bd"/><path d="M31 60q1-13 10-25" stroke="#e2f6ff" stroke-width="6" fill="none" stroke-linecap="round"/>`,
    trellis: `<path d="M20 6h8v90h-8zM72 6h8v90h-8z" fill="#a8703d"/><path d="M12 18h76v7H12zM12 42h76v7H12zM12 66h76v7H12z" fill="#c78a50"/><path d="M34 96C30 70 70 74 66 50S34 34 44 8" fill="none" stroke="#3f8f3a" stroke-width="6" stroke-linecap="round"/><path d="M64 58q18-4 16-20-18 2-16 20zM38 80q-18 0-18-16 18-2 18 16zM42 30Q24 28 26 12q18 2 16 18z" fill="#6cc04a"/><circle cx="58" cy="34" r="9" fill="#f05a4a"/><circle cx="44" cy="62" r="9" fill="#f05a4a"/>`,
    root: `<path d="M50 34Q30 4 20 20q8 12 30 14Q46 2 58 4q6 14-8 30 18-26 30-14-4 14-30 14z" fill="#4a9e3f"/><path d="M50 32q30-2 28 20-4 22-22 30-4 6-6 16-2-10-6-16-18-8-22-30-2-22 28-20z" fill="#b3265e"/><path d="M50 32q30-2 28 20-4 22-22 30-4 6-6 16z" fill="#8c1746"/><path d="M30 50q8 4 16 1M34 62q7 3 13 1" stroke="#e58bae" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    leaf: `<path d="M50 86q-2 8-9 12" stroke="#357a24" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M50 3Q96 30 86 62 78 88 50 90 22 88 14 62 4 30 50 3z" fill="#55a534"/><path d="M50 3Q96 30 86 62 78 88 50 90z" fill="#458f2b"/><path d="M50 12v14M50 90V78" stroke="#8fd06a" stroke-width="4" stroke-linecap="round"/>`,
    drop: `<path d="M50 4Q86 44 86 62a36 32 0 01-72 0Q14 44 50 4z" fill="#2f93c9"/><path d="M50 4Q86 44 86 62a36 32 0 01-36 32q22-30 0-90z" fill="#1f7bad"/>`,
    tulip: `<path d="M22 20q14 10 14 18 0-20 14-32 14 12 14 32 0-8 14-18 6 60-28 62-34-2-28-62z" fill="#f2543d"/><path d="M50 6q14 12 14 32 0-8 14-18 6 60-28 62z" fill="#cf3a26"/>`,
    daisy: petals(12, 'M50 50Q40 24 50 6Q60 24 50 50z', '#fff') + `<circle cx="50" cy="50" r="15" fill="#ffc629"/><path d="M50 35a15 15 0 010 30z" fill="#e89f10"/>`,
    sunf: petals(14, 'M50 50Q36 20 50 2Q64 20 50 50z', '#ffb400') + `<circle cx="50" cy="50" r="22" fill="#5b3417"/><circle cx="46" cy="46" r="12" fill="#7a4a21"/>`,
    bell: `<path d="M50 10q24 6 24 44l12 20q-12 6-18-4-8 14-18 4-10 10-18-4-6 10-18 4l12-20q0-38 24-44z" fill="#5a6fe0"/><path d="M50 10q24 6 24 44l12 20q-12 6-18-4-8 14-18 4z" fill="#4154b8"/>`,
    pansy: `<circle cx="34" cy="34" r="23" fill="#7b3fa0"/><circle cx="66" cy="34" r="23" fill="#6a3390"/><circle cx="26" cy="58" r="20" fill="#b98be0"/><circle cx="74" cy="58" r="20" fill="#a272cf"/><circle cx="50" cy="70" r="24" fill="#ffd34d"/><path d="M50 50l-10 22 10-5 10 5z" fill="#3a1a52"/>`,
    puff: `<circle cx="50" cy="50" r="38" fill="#ff8a3c"/>` + petals(16, 'M50 50L45 16L50 6L55 16z', '#ffb067') + `<circle cx="50" cy="50" r="12" fill="#d9601a"/>`,
  };
  G.symbols = '<svg width="0" height="0" style="position:absolute" aria-hidden="true">' + Object.entries(sym).map(([k, v]) => `<symbol id="s-${k}" viewBox="0 0 100 100">${v}</symbol>`).join('') + '</svg>';
  G.use = (id, x, y, s, extra = '') => `<use href="#s-${id}" x="${x}" y="${y}" width="${s}" height="${s}" ${extra}/>`;
  G.icon = id => `<svg viewBox="0 0 100 100" aria-hidden="true">${G.use(id, 0, 0, 100)}</svg>`;

  /* The garden scene: `list` holds the game ids of the latest solves, one flower each. */
  G.scene = (list, total, since = total, view = 1200) => {
    /* narrow screens crop the sides, so plant only across the `view` units that show */
    const W = 1200, H = 420, r = G.rng(7), off = total - list.length;
    const fl = list.map((id, i) => {
      const q = G.rng((i + off) * 7919 + 13), row = (i + off) % 3, x = W / 2 - view / 2 + 26 + ((i + off) * .618 % 1 * .94 + q() * .06) * (view - 52), y = [318, 352, 388][row] + q() * 14, s = [40, 52, 64][row], h = s * (.9 + q() * .7), g = G.games.find(g => g.id === id);
      const fresh = i + off - Math.max(since, total - 12);
      return { y, svg: `<g${fresh >= 0 ? ` class="sprout" style="animation-delay:${300 + fresh * 130}ms"` : ''}><path d="M${x} ${y}q${q() * 14 - 7} ${-h / 2} 0 ${-h}" stroke="#2f7d32" stroke-width="5" fill="none"/><path d="M${x} ${y - h * .3}q${s * .5} -4 ${s * .5} ${-s * .4}q${-s * .4} 0 ${-s * .5} ${s * .4}z" fill="#57ab3a"/>${G.use(g ? g.flower : 'daisy', x - s / 2, y - h - s / 2, s)}</g>` };
    }).sort((a, b) => a.y - b.y).map(f => f.svg).join('');
    const tuft = G.range(60).map(() => { const x = r() * W, y = 300 + r() * 110; return `<path d="M${x} ${y}l-5-13 7 10 3-15 3 15 7-10-5 13z"/>`; }).join('');
    const fence = G.range(31).map(i => `<path d="M${i * 40 + 2} 292v-54l11-13 11 13v54z"/>`).join('');
    return `<svg class="scene" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <circle class="orb" cx="985" cy="92" r="52"/><g class="cloud"><path d="M690 96q6-30 38-26 14-30 48-16 30-4 34 26 24 0 24 20H680q-4-4 10-4zM60 190q4-20 26-18 12-20 36-10 22-2 24 18 18 2 16 14H52q-2-4 8-4z"/></g>
      <path class="h3" d="M0 250Q180 140 420 226T820 200 1200 236V420H0z"/><path class="h2" d="M0 280Q260 200 560 262T1200 250V420H0z"/>
      <g class="fence"><path d="M0 246h1200v9H0zM0 272h1200v9H0z"/>${fence}</g><path class="h1" d="M0 296Q300 274 640 292T1200 284V420H0z"/><g class="tuft">${tuft}</g>${fl}</svg>`;
  };
}
