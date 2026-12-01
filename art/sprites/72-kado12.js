/* Kotak Kado 12 Bulan: malam tahun baru di meja kayu. Dinding krem berkawung dengan jendela malam (langit dan
   bingkainya terpisah, supaya kembang api dari DOM meledak di antara keduanya), kotak kado besar merah berpita
   emas (badan terbuka + tutup terpisah), kertas tisu di dasarnya, dua belas kotak kecil (badan, tutup, pita
   terpisah, lima kertas kado), dua belas oleh-oleh kecil per bulan, toples berisi kembang api lidi, bohlam,
   jepit jemuran, kartu emas, amplop, dan pita ngeyel untuk mini-game.
   Koordinat adegan: kanvas 780×1180 satuan (lihat src/templates/kado12/style.module.css). Semua tulisan dari DOM. */
(() => {
  const F = window.FLOA;
  const { el, painted, wash, dabs, mix, jitter, ramp, leaf, linGrad, radGrad } = F;
  const WARM = '#3a1d12';
  const RED = { hi: '#f7c3b4', light: '#e5705f', base: '#c8453b', mid: '#a9362f', dark: '#7f2523', deep: '#4f1416' };
  const GOLD = { hi: '#fff3c4', light: '#f6d77c', base: '#e0aa3e', mid: '#b47f22', dark: '#7a5212', deep: '#4a300a' };
  const TEAL = { hi: '#c4ebe2', light: '#66b8ab', base: '#2f8f83', mid: '#237268', dark: '#17534c', deep: '#0d3531' };
  const NAVY = { hi: '#a4b1dc', light: '#53639e', base: '#2f3b6b', mid: '#242e56', dark: '#171e3a', deep: '#0c1024' };
  const CRM = { hi: '#fffaf0', light: '#fbf1d8', base: '#f2e1bf', mid: '#e2c99c', dark: '#bf9f6c', deep: '#7a5a34' };
  const KRAFT = { hi: '#f3dcb8', light: '#e2bf8f', base: '#cfa274', mid: '#b6875a', dark: '#8a6140', deep: '#5a3c24' };
  const CREAM = ['#ead8b4', '#fbf1d8', '#fffaf0'];

  const rrect = (x, y, w, h, r) => `M${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h - r}Q${x + w},${y + h} ${x + w - r},${y + h}H${x + r}Q${x},${y + h} ${x},${y + h - r}V${y + r}Q${x},${y} ${x + r},${y}Z`;
  const circ = (cx, cy, r) => `M${cx - r},${cy}A${r},${r} 0 1 1 ${cx + r},${cy}A${r},${r} 0 1 1 ${cx - r},${cy}Z`;
  const pol = (cx, cy, r, deg) => [cx + Math.cos((deg * Math.PI) / 180) * r, cy + Math.sin((deg * Math.PI) / 180) * r];
  const star5 = (cx, cy, r, k = 0.45, rot = -90) => {
    let d = '';
    for (let i = 0; i < 10; i++) {
      const [x, y] = pol(cx, cy, i % 2 ? r * k : r, rot + i * 36);
      d += (i ? 'L' : 'M') + x.toFixed(1) + ',' + y.toFixed(1);
    }
    return d + 'Z';
  };
  const sparkle = (g, x, y, s, fill = '#fffdf2', o = 0.9) => el('path', { d: `M0,${-s}Q${s * 0.16},${-s * 0.16} ${s},0Q${s * 0.16},${s * 0.16} 0,${s}Q${-s * 0.16},${s * 0.16} ${-s},0Q${-s * 0.16},${-s * 0.16} 0,${-s}Z`, fill, opacity: o, transform: `translate(${x} ${y})` }, g);
  const clip = (g, d) => { const id = F.uid('k'); el('path', { d }, el('clipPath', { id }, g)); return el('g', { 'clip-path': `url(#${id})` }, g); };

  /** bidang bebas dilukis dengan sapuan searah `dir`; cols = [gelap, dasar, terang] */
  const shape = (g, d, box, cols, R, { n = 60, dir = [1, 0.05], width = [8, 20], filter = 'impastoFine', cast, len = [26, 90], base, op = [0.3, 0.7] } = {}) => painted(g, d, {
    base: base || cols[1], n, R, filter, cast,
    stroke: () => {
      const x = box[0] + R() * box[2], y = box[1] + R() * box[3], L = len[0] + R() * (len[1] - len[0]), m = Math.hypot(dir[0], dir[1]);
      return { d: `M${x},${y}l${(dir[0] / m) * L},${(dir[1] / m) * L}`, color: jitter(mix(cols[1], R() < 0.5 ? cols[0] : cols[2], R() * 0.7), 5, R), width: width[0] + R() * (width[1] - width[0]), opacity: op[0] + R() * (op[1] - op[0]) };
    },
  });

  const GOLD_STOPS = [[0, GOLD.light], [0.18, GOLD.hi], [0.4, GOLD.light], [0.62, GOLD.base], [0.85, GOLD.mid], [1, GOLD.dark]];
  function gold(g, d, box, R, { n = 30, cast = 'cast', dir = [0.3, 1] } = {}) {
    const [x, y, w, h] = box;
    return painted(g, d, {
      base: linGrad(g, GOLD_STOPS, x, y, x + w, y + h), n, R, filter: 'impastoFine', cast,
      stroke: () => {
        const u = R(), v = R(), L = Math.max(w, h) * (0.1 + R() * 0.22), m = Math.hypot(dir[0], dir[1]);
        return { d: `M${x + u * w},${y + v * h}l${(dir[0] / m) * L},${(dir[1] / m) * L}`, color: jitter(ramp(GOLD_STOPS, (u + v) / 2 + (R() - 0.5) * 0.08), 4, R), width: 3 + R() * 6, opacity: 0.18 + R() * 0.22 };
      },
    });
  }

  /** motif kawung sebagai pattern; mengembalikan url(#id) */
  function kawung(svg, color, size = 46, sw = 1.3, tr) {
    const id = F.uid('kw');
    const pt = el('pattern', { id, width: size, height: size, patternUnits: 'userSpaceOnUse', patternTransform: tr }, (svg.ownerSVGElement || svg).querySelector('defs'));
    const h = size / 2;
    for (const [cx, cy] of [[0, 0], [size, 0], [0, size], [size, size], [h, h]]) {
      for (const an of [45, 135, 225, 315]) el('ellipse', { cx, cy, rx: size * 0.2, ry: size * 0.09, fill: 'none', stroke: color, 'stroke-width': sw, transform: `rotate(${an} ${cx} ${cy}) translate(${size * 0.23} 0)` }, pt);
      el('circle', { cx, cy, r: sw * 1.3, fill: color }, pt);
    }
    return `url(#${id})`;
  }
  /** pola kertas kado; mengembalikan url(#id). kind: dots | stars | confetti | kawung | foil */
  function pattern(svg, kind, P, tr) {
    const defs = (svg.ownerSVGElement || svg).querySelector('defs');
    const id = F.uid('pt');
    const S = kind === 'dots' ? (P.big ? 40 : 22) : kind === 'stars' ? 30 : kind === 'confetti' ? 34 : kind === 'foil' ? 34 : 30;
    const pt = el('pattern', { id, width: S, height: S, patternUnits: 'userSpaceOnUse', patternTransform: tr }, defs);
    if (kind === 'dots') {
      for (const [x, y] of [[S / 4, S / 4], [(S * 3) / 4, (S * 3) / 4]]) el('circle', { cx: x, cy: y, r: P.big ? 6 : 3.6, fill: P.dot }, pt);
    } else if (kind === 'stars') {
      el('path', { d: star5(S * 0.28, S * 0.3, 5.2), fill: P.dot }, pt);
      el('circle', { cx: S * 0.76, cy: S * 0.72, r: 1.7, fill: P.dot }, pt);
    } else if (kind === 'confetti') {
      el('rect', { x: 4, y: 6, width: 7, height: 3, rx: 1, fill: P.dot, transform: 'rotate(-30 7 7)' }, pt);
      el('circle', { cx: 24, cy: 10, r: 2.2, fill: P.dot2 }, pt);
      el('rect', { x: 18, y: 22, width: 7, height: 3, rx: 1, fill: P.dot2, transform: 'rotate(40 21 23)' }, pt);
      el('path', { d: star5(8, 26, 3.6), fill: P.dot }, pt);
    } else if (kind === 'foil') {
      el('path', { d: star5(S * 0.3, S * 0.3, 4.6), fill: P.dot }, pt);
      el('path', { d: star5(S * 0.78, S * 0.76, 3), fill: P.dot }, pt);
    } else {
      return kawung(svg, P.dot, 30, 1.4, tr);
    }
    return `url(#${id})`;
  }

  /** satu muka kertas kado: warna dasar, sapuan kuas, pola, lalu terang-gelap. top = muka atas (pola dipipihkan) */
  function paperFace(g, d, box, P, R, { top = false, cast = 'cast', n = 26, shade = 0.3 } = {}) {
    const [x, y, w, h] = box;
    const p = shape(g, d, box, [P.mid, P.base, P.light], R, { n, dir: top ? [1, 0.03] : [1, 0.06], width: [5, 12], len: [w * 0.15, w * 0.5], cast, base: linGrad(g, [[0, top ? P.light : P.base], [0.55, P.base], [1, P.mid]], x, y, x + w * 0.6, y + h) });
    el('path', { d, fill: pattern(g, P.kind, P, top ? 'scale(1 0.62)' : undefined), opacity: P.po ?? 0.9 }, p.inner);
    if (top) el('path', { d, fill: linGrad(g, [[0, '#fff', 0.14], [0.5, '#fff', 0.03], [1, '#fff', 0]], x, y, x + w, y + h) }, p.inner);
    else el('path', { d, fill: linGrad(g, [[0, '#2a0e08', 0], [0.6, '#2a0e08', shade * 0.4], [1, '#2a0e08', shade]], 0, y, 0, y + h) }, p.inner);
    el('rect', { x: x + w * 0.78, y, width: w * 0.22, height: h, fill: linGrad(g, [[0, '#2a0e08', 0], [1, '#2a0e08', 0.22]], x + w * 0.78, 0, x + w, 0) }, p.inner);
    return p;
  }
  /** pita satin: pita lurus selebar `w` dari (x,y1) ke (x,y2) (tegak) atau mendatar */
  function band(g, P, R, { x, y, w, h, vertical = true }) {
    const d = rrect(x, y, w, h, Math.min(w, h) * 0.12);
    const st = [[0, P.dark], [0.22, P.base], [0.45, P.hi], [0.62, P.light], [1, P.mid]];
    const base = vertical ? linGrad(g, st, x, 0, x + w, 0) : linGrad(g, st, 0, y, 0, y + h);
    const p = painted(g, d, {
      base, n: 10, R, filter: 'impastoFine',
      stroke: () => {
        const u = R(), v = R();
        return vertical
          ? { d: `M${x + u * w},${y + v * h}l0,${h * (0.08 + R() * 0.2)}`, color: jitter(ramp(st, u), 4, R), width: w * 0.1 + R() * w * 0.12, opacity: 0.3 }
          : { d: `M${x + v * w},${y + u * h}l${w * (0.08 + R() * 0.2)},0`, color: jitter(ramp(st, u), 4, R), width: h * 0.1 + R() * h * 0.12, opacity: 0.3 };
      },
    });
    el('path', { d, fill: 'none', stroke: P.dark, 'stroke-width': 1, 'stroke-opacity': 0.5 }, p.inner);
    return p;
  }
  /** pita kupu-kupu; (0,0) = simpul. s = skala (1 ≈ 140 lebar) */
  function bow(g, P, R, s = 1) {
    const b = el('g', { transform: `scale(${s})` }, g);
    el('ellipse', { cx: 4, cy: 10, rx: 62, ry: 20, fill: WARM, opacity: 0.25, filter: 'url(#soft)' }, b);
    const st = [[0, P.hi], [0.35, P.light], [0.7, P.base], [1, P.dark]];
    // ekor
    for (const sgn of [-1, 1]) {
      const d = `M${sgn * 4},4C${sgn * 12},22 ${sgn * 20},34 ${sgn * 30},48L${sgn * 22},50L${sgn * 18},42C${sgn * 12},30 ${sgn * 6},20 ${sgn * -4},8Z`;
      painted(b, d, { base: linGrad(b, [[0, P.light], [1, P.dark]], 0, 0, sgn * 30, 50), n: 8, R, filter: 'impastoFine', cast: 'cast', stroke: () => ({ d: `M${sgn * (4 + R() * 14)},${8 + R() * 30}l${sgn * 6},12`, color: jitter(P.base, 5, R), width: 3, opacity: 0.4 }) });
    }
    // dua simpul
    for (const sgn of [-1, 1]) {
      const d = `M0,0C${sgn * 14},-26 ${sgn * 56},-40 ${sgn * 64},-18C${sgn * 70},0 ${sgn * 50},18 ${sgn * 0},4Z`;
      const p = painted(b, d, {
        base: radGrad(b, st, sgn * 30 - 10, -22, 62), n: 22, R, filter: 'impastoFine', cast: 'cast',
        stroke: () => {
          const t = R();
          return { d: `M${sgn * (8 + t * 40)},${-18 + R() * 24}q${sgn * 10},-6 ${sgn * 18},-2`, color: jitter(ramp(st, t * 0.8 + R() * 0.2), 5, R), width: 3 + R() * 4, opacity: 0.35 };
        },
      });
      el('path', { d: `M${sgn * 10},-6C${sgn * 22},-24 ${sgn * 46},-30 ${sgn * 56},-16`, fill: 'none', stroke: P.hi, 'stroke-width': 4, 'stroke-opacity': 0.8, 'stroke-linecap': 'round', filter: 'url(#blur2)' }, p.inner);
      el('path', { d: `M${sgn * 4},2C${sgn * 30},10 ${sgn * 52},4 ${sgn * 62},-10`, fill: 'none', stroke: P.deep || P.dark, 'stroke-width': 6, 'stroke-opacity': 0.35, filter: 'url(#blur2)' }, p.inner);
    }
    const k = painted(b, rrect(-11, -12, 22, 22, 7), { base: radGrad(b, st, -4, -6, 18), n: 6, R, filter: 'impastoFine', cast: 'cast', stroke: () => ({ d: `M${-8 + R() * 16},-10l0,18`, color: jitter(P.base, 5, R), width: 2, opacity: 0.4 }) });
    el('path', { d: 'M-6,-8Q0,-11 6,-8', fill: 'none', stroke: P.hi, 'stroke-width': 2.4, 'stroke-opacity': 0.9, 'stroke-linecap': 'round' }, k.inner);
    return b;
  }

  /* ───────────── latar meja: kayu madu dilihat dari atas, konfeti berserakan ───────────── */
  const W = 780, H = 1500;
  const WOOD = [[0, '#d9a36c'], [0.45, '#cf9660'], [1, '#b97f4c']];
  function table(svg, R) {
    wash(svg, { x: -40, y: -40, w: W + 80, h: H + 80, R, n: 520, angle: 90, len: [0.12, 0.4], width: [6, 18], opacity: [0.25, 0.6], base: linGrad(svg, WOOD, 0, 0, 0, H), color: (u, v) => mix(ramp(WOOD, v), R() < 0.5 ? '#f0c690' : '#9c6538', R() * 0.45) });
    // sambungan papan (mengerucut sedikit ke belakang)
    for (let i = -2; i <= 8; i++) {
      const x = i * 118 + 40;
      el('path', { d: `M${390 + (x - 390) * 0.82},-20L${x},${H + 20}`, stroke: '#6e4020', 'stroke-width': 3, 'stroke-opacity': 0.34 }, svg);
      el('path', { d: `M${390 + (x - 390) * 0.82 + 4},-20L${x + 4},${H + 20}`, stroke: '#f6d2a0', 'stroke-width': 1.6, 'stroke-opacity': 0.3 }, svg);
    }
    // serat kayu
    for (let i = 0; i < 46; i++) {
      const x = R() * W, y = R() * H, L = 80 + R() * 220;
      el('path', { d: `M${x},${y}q${(R() - 0.5) * 16},${L / 2} ${(R() - 0.5) * 8},${L}`, fill: 'none', stroke: '#8a5428', 'stroke-width': 1.2 + R() * 1.4, 'stroke-opacity': 0.16 + R() * 0.12 }, svg);
    }
    el('rect', { x: 0, y: 0, width: W, height: H, fill: kawung(svg, '#ffe9c4', 110, 1.6), opacity: 0.07 }, svg);
    // genangan cahaya hangat di tengah, tepi lebih gelap
    el('rect', { x: 0, y: 0, width: W, height: H, fill: radGrad(svg, [[0, '#ffe7b8', 0.4], [0.55, '#ffe7b8', 0.08], [1, '#ffe7b8', 0]], W * 0.46, H * 0.5, 620) }, svg);
    el('rect', { x: 0, y: 0, width: W, height: H, fill: radGrad(svg, [[0, '#000', 0], [0.62, '#000', 0], [1, '#3a1608', 0.4]], W / 2, H * 0.52, H * 0.66) }, svg);
    // konfeti, payet bintang, pita keriting
    const cols = [RED.base, GOLD.light, '#fffaf0', TEAL.light, GOLD.base, RED.light];
    const conf = el('g', { filter: 'url(#cast)' }, svg);
    for (let i = 0; i < 70; i++) {
      const edge = R() < 0.75;
      const x = edge ? (R() < 0.5 ? R() * 150 : W - R() * 150) : R() * W;
      const y = 60 + R() * (H - 120);
      const c = cols[Math.floor(R() * cols.length)];
      const k = R();
      if (k < 0.45) el('rect', { x: x - 7, y: y - 3, width: 14, height: 6, rx: 1.5, fill: c, opacity: 0.9, transform: `rotate(${R() * 180} ${x} ${y})` }, conf);
      else if (k < 0.8) el('circle', { cx: x, cy: y, r: 3 + R() * 3, fill: c, opacity: 0.9 }, conf);
      else el('path', { d: star5(x, y, 7 + R() * 4), fill: GOLD.light, opacity: 0.95 }, conf);
    }
    const curl = (x, y, rot, c) => {
      const g2 = el('g', { transform: `translate(${x} ${y}) rotate(${rot})`, filter: 'url(#cast)' }, svg);
      el('path', { d: 'M0,0c20,-30 50,-10 40,10s-40,10 -20,-25s60,-30 70,0s-30,40 -10,10s50,-40 80,-10', fill: 'none', stroke: c, 'stroke-width': 7, 'stroke-linecap': 'round' }, g2);
      el('path', { d: 'M0,0c20,-30 50,-10 40,10s-40,10 -20,-25s60,-30 70,0s-30,40 -10,10s50,-40 80,-10', fill: 'none', stroke: '#fff', 'stroke-width': 2, 'stroke-opacity': 0.45, 'stroke-linecap': 'round', transform: 'translate(-1 -2)' }, g2);
    };
    curl(30, 1180, -20, GOLD.base);
    curl(640, 1330, 14, RED.base);
    curl(600, 860, -60, TEAL.base);
    curl(40, 760, 50, RED.light);
  }

  /* ───────────── dinding: krem hangat berkawung, alas bayangan di tepi meja ─────────────
     kanvas 1560×1140 satuan; (0,0) = titik adegan (-390, -800); tepi meja di y 1100 (= adegan 300) */
  function wall(svg, R) {
    const WW = 1560, WH = 1100;
    const tone = [[0, '#fbf0de'], [0.5, '#f3e2c8'], [1, '#e4c9a6']];
    wash(svg, { x: -20, y: -20, w: WW + 40, h: WH + 20, R, n: 420, angle: 88, len: [0.05, 0.14], width: [30, 70], opacity: [0.2, 0.45], base: radGrad(svg, tone, WW * 0.42, WH * 0.62, WW * 0.62), color: (u, v) => ramp(tone, Math.hypot(u - 0.42, (v - 0.62) * 0.9) * 1.5) });
    el('rect', { x: 0, y: 0, width: WW, height: WH, fill: kawung(svg, '#ffffff', 86, 1.8), opacity: 0.4 }, svg);
    el('rect', { x: 0, y: 0, width: WW, height: WH, fill: kawung(svg, '#b98a5a', 86, 1.4), opacity: 0.12, transform: 'translate(1.6 2)' }, svg);
    // cahaya lampu hias di dinding atas jendela + teduh dekat meja
    el('rect', { x: 0, y: 0, width: WW, height: WH, fill: radGrad(svg, [[0, '#fff2cf', 0.5], [0.5, '#fff2cf', 0.12], [1, '#fff2cf', 0]], WW / 2, 880, 620) }, svg);
    el('rect', { x: 0, y: WH - 120, width: WW, height: 120, fill: linGrad(svg, [[0, '#6a3a1c', 0], [1, '#6a3a1c', 0.32]], 0, WH - 120, 0, WH) }, svg);
    // bibir meja: garis terang + bayangan dinding jatuh ke meja
    el('rect', { x: 0, y: WH, width: WW, height: 40, fill: linGrad(svg, [[0, '#3a1608', 0.42], [1, '#3a1608', 0]], 0, WH, 0, WH + 40) }, svg);
    el('path', { d: `M0,${WH + 1}H${WW}`, stroke: '#ffe2b0', 'stroke-width': 2.4, 'stroke-opacity': 0.55 }, svg);
  }

  /* ───────────── jendela malam: langit (kanvas 400×240 = adegan 190..590, 28..268) ───────────── */
  function sky(svg, R) {
    const SW = 400, SH = 240;
    const tone = [[0, '#141a3a'], [0.55, '#25306a'], [0.82, '#4a3a78'], [1, '#7a4a7a']];
    wash(svg, { x: -10, y: -10, w: SW + 20, h: SH + 20, R, n: 160, angle: 0, len: [0.2, 0.5], width: [8, 18], opacity: [0.3, 0.6], base: linGrad(svg, tone, 0, 0, 0, SH), color: (u, v) => ramp(tone, v + (R() - 0.5) * 0.1) });
    dabs(svg, { n: 60, R, filter: null, place: (i, R2) => ({ x: R2() * SW, y: R2() * SH * 0.62, rx: 0.8 + R2() * 1.6, color: R2() < 0.8 ? '#fff8e6' : '#ffd88a', opacity: 0.4 + R2() * 0.6 }) });
    [[60, 40, 5], [330, 30, 6], [250, 70, 4], [140, 90, 3.5]].forEach(([x, y, s]) => sparkle(svg, x, y, s, '#fff6dc', 0.9));
    // bulan sabit kecil
    el('circle', { cx: 336, cy: 62, r: 22, fill: '#ffe9b0', opacity: 0.25, filter: 'url(#soft)' }, svg);
    el('path', { d: 'M340,44A20,20 0 1 0 352,78A16,16 0 1 1 340,44Z', fill: '#fff1c8' }, svg);
    // kota: siluet gedung + jendela-jendela menyala
    const base = SH;
    let x = -6;
    const city = el('g', {}, svg);
    while (x < SW + 10) {
      const w = 22 + R() * 34, h = 30 + R() * 70;
      el('path', { d: `M${x},${base}V${base - h}H${x + w}V${base}Z`, fill: mix('#1a1838', '#2c2550', R() * 0.6) }, city);
      for (let yy = base - h + 8; yy < base - 6; yy += 10) for (let xx = x + 5; xx < x + w - 4; xx += 8) if (R() < 0.34) el('rect', { x: xx, y: yy, width: 3.2, height: 4.2, fill: R() < 0.8 ? '#ffd27a' : '#fff3d0', opacity: 0.55 + R() * 0.45 }, city);
      x += w + 2 + R() * 6;
    }
    el('rect', { x: 0, y: SH - 90, width: SW, height: 90, fill: linGrad(svg, [[0, '#ff9e6a', 0], [1, '#ff9e6a', 0.16]], 0, SH - 90, 0, SH) }, svg);
  }
  /** bingkai jendela + tirai tipis; kanvas 480×310, (0,0) = adegan (150, 0); kaca = 46..434, 34..262 */
  function windowFrame(svg, R) {
    const ox = 46, oy = 34, gw = 388, gh = 228;
    const outer = `M26,14H454V282H26Z`;
    const inner = `M${ox},${oy}H${ox + gw}V${oy + gh}H${ox}Z`;
    const g = el('g', { filter: 'url(#castBig)' }, svg);
    void outer;
    const fb = linGrad(g, [[0, '#fffaf0'], [0.6, '#f3e6cc'], [1, '#dcc6a0']], 26, 14, 454, 282);
    for (const [x, y, w, h, dir] of [[26, 14, 428, 20, [1, 0]], [26, 262, 428, 20, [1, 0]], [26, 14, 20, 268, [0, 1]], [434, 14, 20, 268, [0, 1]]]) shape(g, rrect(x, y, w, h, 3), [x, y, w, h], ['#e4d2ae', '#f6ead2', '#fffdf6'], R, { n: 16, dir, width: [4, 8], base: fb });
    el('path', { d: inner, fill: 'none', stroke: '#8a6a44', 'stroke-width': 3, 'stroke-opacity': 0.5 }, svg);
    el('path', { d: `M${ox + 2},${oy + 3}H${ox + gw - 2}`, stroke: '#3a2a20', 'stroke-width': 8, 'stroke-opacity': 0.25, filter: 'url(#blur2)' }, svg);
    // palang jendela
    const mull = el('g', { filter: 'url(#cast)' }, svg);
    shape(mull, rrect(236, oy, 10, gh, 2), [236, oy, 10, gh], ['#dcc6a0', '#f6ead2', '#fffaf0'], R, { n: 10, dir: [0, 1], width: [3, 5] });
    shape(mull, rrect(ox, 144, gw, 10, 2), [ox, 144, gw, 10], ['#dcc6a0', '#f6ead2', '#fffaf0'], R, { n: 10, dir: [1, 0], width: [3, 5] });
    // kilau kaca
    for (const [x, y] of [[ox + 20, oy + 14], [252, oy + 14], [ox + 20, 160], [252, 160]]) el('path', { d: `M${x},${y + 70}L${x + 50},${y}L${x + 66},${y}L${x + 16},${y + 70}Z`, fill: '#fff', opacity: 0.07 }, svg);
    // ambang
    shape(svg, rrect(10, 276, 460, 24, 6), [10, 276, 460, 24], ['#d6bf96', '#f4e7cc', '#fffaf0'], R, { n: 20, dir: [1, 0], width: [4, 8], cast: 'castBig' });
    el('path', { d: 'M16,279H464', stroke: '#fff', 'stroke-width': 2, 'stroke-opacity': 0.8 }, svg);
    // tirai tipis di kiri & kanan, diikat
    for (const side of [-1, 1]) {
      const cx = side < 0 ? 0 : 480;
      const d = side < 0
        ? 'M-6,-6H74C70,60 58,120 40,150C56,190 66,240 70,300H-6Z'
        : 'M486,-6H406C410,60 422,120 440,150C424,190 414,240 410,300H486Z';
      const p = shape(svg, d, [side < 0 ? -6 : 406, -6, 80, 306], ['#e8d6b4', '#f8eedb', '#fffaf2'], R, { n: 40, dir: [0.05, 1], width: [6, 14], len: [40, 140], cast: 'cast', filter: 'impastoFine' });
      p.g.setAttribute('opacity', '0.93');
      for (let i = 0; i < 4; i++) { const x = cx + side * -(14 + i * 14); el('path', { d: `M${x},0C${x + side * 6},80 ${x - side * 10},140 ${x + side * 4},300`, fill: 'none', stroke: '#c9ad82', 'stroke-width': 2, 'stroke-opacity': 0.35 }, p.inner); }
      el('path', { d: side < 0 ? 'M30,142Q48,150 52,160' : 'M450,142Q432,150 428,160', stroke: RED.base, 'stroke-width': 8, 'stroke-linecap': 'round', fill: 'none', filter: 'url(#cast)' }, svg);
    }
    // batang tirai
    gold(svg, rrect(-4, 0, 488, 10, 5), [-4, 0, 488, 10], R, { n: 10, dir: [1, 0] });
  }

  /* ───────────── kotak besar: kanvas 600×800, (0,0) = adegan (90, 310) ─────────────
     bibir luar 110..670 × 330..960; dinding dalam belakang 348..430; lantai 430..946; muka depan 960..1080 */
  const BIG = { kind: 'kawung', dot: '#f7cfa8', po: 0.22, ...RED };
  const BIGDOT = { ...RED, base: '#c23f36', light: '#d85a4c', kind: 'dots', dot: '#f6d9a8', po: 0.8, big: true };
  function bigBody(svg, R) {
    const g = el('g', { transform: 'translate(-90 -310)' }, svg);
    el('ellipse', { cx: 398, cy: 1088, rx: 300, ry: 22, fill: WARM, opacity: 0.45, filter: 'url(#soft)' }, g);
    // muka depan
    const front = rrect(110, 952, 560, 128, 8);
    const fp = paperFace(g, front, [110, 952, 560, 128], BIGDOT, R, { cast: 'castBig', n: 40, shade: 0.34 });
    el('path', { d: front, fill: kawung(g, '#ffd9b0', 40, 1.2), opacity: 0.12 }, fp.inner);
    band(g, GOLD, R, { x: 362, y: 952, w: 56, h: 128 });
    // bibir atas (kertas terlipat ke dalam) + isi kotak
    const rim = rrect(110, 330, 560, 632, 10);
    const rp = paperFace(g, rim, [110, 330, 560, 632], BIGDOT, R, { top: true, cast: 'cast', n: 30 });
    void rp;
    // dinding dalam belakang & lantai: karton krem berkawung
    const innerD = 'M132,350H648V946H132Z';
    const ip = shape(g, innerD, [132, 350, 516, 596], [KRAFT.mid, KRAFT.base, KRAFT.light], R, { n: 80, dir: [1, 0.02], width: [12, 26], len: [80, 200], base: linGrad(g, [[0, KRAFT.dark], [0.14, KRAFT.mid], [0.15, KRAFT.light], [1, KRAFT.base]], 0, 350, 0, 946) });
    el('path', { d: innerD, fill: kawung(g, '#fff0d6', 52, 1.4), opacity: 0.3 }, ip.inner);
    el('rect', { x: 132, y: 350, width: 516, height: 82, fill: linGrad(g, [[0, '#3a1a0c', 0.55], [1, '#3a1a0c', 0.15]], 0, 350, 0, 432) }, ip.inner);
    el('path', { d: 'M132,432H648', stroke: '#3a1a0c', 'stroke-width': 3, 'stroke-opacity': 0.35 }, ip.inner);
    el('rect', { x: 132, y: 430, width: 516, height: 520, fill: radGrad(g, [[0, '#fff', 0.12], [1, '#3a1a0c', 0.2]], 340, 600, 420) }, ip.inner);
    // bayangan dinding samping ke dalam
    el('rect', { x: 132, y: 350, width: 36, height: 596, fill: linGrad(g, [[0, '#3a1a0c', 0.35], [1, '#3a1a0c', 0]], 132, 0, 168, 0) }, ip.inner);
    el('rect', { x: 612, y: 350, width: 36, height: 596, fill: linGrad(g, [[0, '#3a1a0c', 0], [1, '#3a1a0c', 0.4]], 612, 0, 648, 0) }, ip.inner);
    // pita emas yang menyeberangi bibir
    band(g, GOLD, R, { x: 362, y: 330, w: 56, h: 22 });
    band(g, GOLD, R, { x: 362, y: 944, w: 56, h: 20 });
    el('path', { d: 'M114,958H666', stroke: RED.hi, 'stroke-width': 2.4, 'stroke-opacity': 0.55, 'stroke-linecap': 'round' }, g);
    el('path', { d: 'M132,946H648', stroke: '#2a0e08', 'stroke-width': 3, 'stroke-opacity': 0.4 }, g);
    el('path', { d: 'M114,333H666', stroke: RED.hi, 'stroke-width': 2, 'stroke-opacity': 0.5, 'stroke-linecap': 'round' }, g);
  }
  /** tutup kotak besar: kanvas 620×740, (0,0) = adegan (80, 300) */
  function bigLid(svg, R) {
    const g = el('g', { transform: 'translate(-80 -300)' }, svg);
    el('rect', { x: 100, y: 960, width: 580, height: 60, rx: 10, fill: WARM, opacity: 0.35, filter: 'url(#soft)' }, g);
    const top = rrect(96, 316, 588, 650, 12);
    paperFace(g, top, [96, 316, 588, 650], BIGDOT, R, { top: true, cast: 'castBig', n: 50 });
    const rim = rrect(96, 954, 588, 62, 10);
    paperFace(g, rim, [96, 954, 588, 62], BIGDOT, R, { cast: 'cast', n: 20, shade: 0.4 });
    el('path', { d: 'M104,958H676', stroke: RED.hi, 'stroke-width': 3, 'stroke-opacity': 0.7, 'stroke-linecap': 'round' }, g);
    // pita silang
    band(g, GOLD, R, { x: 360, y: 316, w: 60, h: 700 });
    band(g, GOLD, R, { x: 96, y: 610, w: 588, h: 52, vertical: false });
    el('rect', { x: 360, y: 954, width: 60, height: 62, fill: '#2a0e08', opacity: 0.16 }, g);
    // pita besar
    bow(el('g', { transform: 'translate(390 632)' }, g), GOLD, R, 2.9);
    sparkle(g, 520, 560, 12, '#fffdf2', 0.85);
    sparkle(g, 250, 780, 9, '#fffdf2', 0.7);
  }
  /** kertas tisu di dasar kotak: kanvas 540×560, (0,0) = adegan (120, 405) */
  function tissue(svg, R) {
    const T = [[0, '#fde7e1'], [0.5, '#f8d6cf'], [1, '#efc0b8']];
    const d = 'M18,40C80,18 150,32 240,20C330,8 420,30 520,18L530,520C440,540 330,526 250,540C160,552 80,532 10,544Z';
    const p = painted(svg, d, { base: linGrad(svg, T, 0, 0, 540, 560), n: 140, R, filter: 'impastoFine', cast: 'cast', stroke: () => { const x = R() * 540, y = 20 + R() * 520, a = (R() - 0.5) * 2.4, L = 40 + R() * 120; return { d: `M${x},${y}l${Math.cos(a) * L},${Math.sin(a) * L}`, color: jitter(R() < 0.5 ? '#fff6f2' : '#e6aaa0', 5, R), width: 4 + R() * 10, opacity: 0.25 + R() * 0.3 }; } });
    // lipatan-lipatan lembut
    for (let i = 0; i < 16; i++) {
      const x = 30 + R() * 480, y = 50 + R() * 460, a = (R() - 0.5) * 1.6, L = 80 + R() * 160;
      el('path', { d: `M${x},${y}q${Math.cos(a) * L * 0.5 + 10},${Math.sin(a) * L * 0.5 - 10} ${Math.cos(a) * L},${Math.sin(a) * L}`, fill: 'none', stroke: '#c98a80', 'stroke-width': 2.2, 'stroke-opacity': 0.4 }, p.inner);
      el('path', { d: `M${x + 3},${y - 3}q${Math.cos(a) * L * 0.5 + 10},${Math.sin(a) * L * 0.5 - 10} ${Math.cos(a) * L},${Math.sin(a) * L}`, fill: 'none', stroke: '#fff', 'stroke-width': 3, 'stroke-opacity': 0.55 }, p.inner);
    }
    el('path', { d, fill: kawung(svg, '#ffffff', 60, 1.4), opacity: 0.35 }, p.inner);
    // serutan kertas emas & merah di tepian
    const sh = el('g', { filter: 'url(#cast)' }, svg);
    for (let i = 0; i < 70; i++) {
      const side = R();
      const x = side < 0.5 ? (R() < 0.5 ? 6 + R() * 40 : 494 + R() * 40) : 10 + R() * 520;
      const y = side < 0.5 ? 20 + R() * 520 : R() < 0.5 ? 10 + R() * 34 : 506 + R() * 40;
      el('path', { d: `M${x},${y}q${6 + R() * 8},${-8 - R() * 6} ${12 + R() * 12},${(R() - 0.5) * 10}`, fill: 'none', stroke: R() < 0.6 ? GOLD.light : RED.light, 'stroke-width': 2.4, 'stroke-linecap': 'round' }, sh);
    }
  }
  /** amplop krem bersegel lilin merah; kanvas 260×190 */
  function envelope(svg, R) {
    const g = el('g', { transform: 'translate(20 18)' }, svg);
    const w = 220, h = 150;
    const d = rrect(0, 0, w, h, 8);
    const p = shape(g, d, [0, 0, w, h], CREAM, R, { n: 46, dir: [1, 0.04], width: [10, 22], cast: 'castBig' });
    el('path', { d, fill: kawung(g, '#c9a66a', 40, 1), opacity: 0.14 }, p.inner);
    el('path', { d: `M0,${h}L${w * 0.42},${h * 0.52}M${w},${h}L${w * 0.58},${h * 0.52}`, stroke: '#b9975c', 'stroke-width': 1.6, 'stroke-opacity': 0.5 }, p.inner);
    el('path', { d: `M0,6Q${w / 2},${h * 0.92} ${w},6`, fill: 'none', stroke: WARM, 'stroke-width': 6, 'stroke-opacity': 0.18, filter: 'url(#blur2)', transform: 'translate(0 4)' }, p.inner);
    el('path', { d: `M-2,-2H${w + 2}V6Q${w / 2},${h * 0.9} -2,6Z`, fill: linGrad(g, [[0, '#fffdf4'], [1, '#f1e2c0']], 0, 0, 0, h * 0.6) }, p.inner);
    el('path', { d: `M0,6Q${w / 2},${h * 0.9} ${w},6`, fill: 'none', stroke: '#b9975c', 'stroke-width': 1.4, 'stroke-opacity': 0.6 }, p.inner);
    el('rect', { x: 9, y: 9, width: w - 18, height: h - 18, rx: 4, fill: 'none', stroke: RED.base, 'stroke-width': 1.4, 'stroke-opacity': 0.4, 'stroke-dasharray': '6 5' }, p.inner);
    // segel lilin
    const sx = w / 2, sy = h * 0.52;
    el('path', { d: `M${sx - 24},${sy}C${sx - 26},${sy - 20} ${sx - 6},${sy - 28} ${sx + 6},${sy - 25}C${sx + 26},${sy - 22} ${sx + 28},${sy - 2} ${sx + 23},${sy + 10}C${sx + 18},${sy + 26} ${sx - 6},${sy + 28} ${sx - 16},${sy + 20}C${sx - 26},${sy + 14} ${sx - 24},${sy + 6} ${sx - 24},${sy}Z`, fill: radGrad(g, [[0, RED.light], [0.6, RED.base], [1, RED.dark]], sx - 8, sy - 8, 30), filter: 'url(#cast)' }, g);
    el('circle', { cx: sx, cy: sy, r: 14, fill: 'none', stroke: RED.dark, 'stroke-width': 2, 'stroke-opacity': 0.6 }, g);
    el('path', { d: star5(sx, sy, 9), fill: RED.hi, opacity: 0.7 }, g);
    // tangkai kamboja kecil terselip
    F.flora.flowers.kamboja(el('g', { transform: `translate(${w - 18} 14) rotate(-20)` }, g), R, 0.3);
  }

  /* ───────────── kotak kecil: kanvas 200×200 ─────────────
     badan: bibir 22..178 × 44..114, muka depan 112..176; tutup: atas 14..186 × 30..114, lis 112..138 */
  const PAPERS = {
    merah: { ...RED, kind: 'dots', dot: '#fbe6cc', po: 0.85, ribbon: GOLD },
    hijau: { ...TEAL, kind: 'stars', dot: '#f6d77c', po: 0.9, ribbon: RED },
    krem: { ...CRM, kind: 'kawung', dot: '#d2675a', po: 0.55, ribbon: TEAL },
    biru: { ...NAVY, kind: 'confetti', dot: '#f6d77c', dot2: '#e5705f', po: 0.9, ribbon: GOLD },
    emas: { ...GOLD, kind: 'foil', dot: '#fff6d2', po: 0.75, ribbon: RED },
  };
  function smallBody(svg, R, P) {
    el('ellipse', { cx: 104, cy: 178, rx: 86, ry: 11, fill: WARM, opacity: 0.4, filter: 'url(#soft)' }, svg);
    const front = rrect(22, 108, 156, 68, 5);
    paperFace(svg, front, [22, 108, 156, 68], P, R, { cast: 'cast', n: 18, shade: 0.36 });
    band(svg, P.ribbon, R, { x: 91, y: 108, w: 18, h: 68 });
    const rim = rrect(22, 44, 156, 70, 6);
    paperFace(svg, rim, [22, 44, 156, 70], P, R, { top: true, cast: null, n: 12 });
    const inner = 'M30,50H170V108H30Z';
    const ip = shape(svg, inner, [30, 50, 140, 58], [KRAFT.mid, KRAFT.base, KRAFT.light], R, { n: 16, dir: [1, 0], width: [5, 10], len: [20, 60], base: linGrad(svg, [[0, KRAFT.dark], [0.4, KRAFT.mid], [0.41, KRAFT.base], [1, KRAFT.light]], 0, 50, 0, 108) });
    el('rect', { x: 30, y: 50, width: 140, height: 24, fill: linGrad(svg, [[0, '#2a1208', 0.6], [1, '#2a1208', 0.2]], 0, 50, 0, 74) }, ip.inner);
    el('rect', { x: 30, y: 74, width: 140, height: 34, fill: radGrad(svg, [[0, '#2a1208', 0.05], [1, '#2a1208', 0.35]], 100, 92, 80) }, ip.inner);
    band(svg, P.ribbon, R, { x: 91, y: 44, w: 18, h: 7 });
    el('path', { d: 'M24,111H176', stroke: P.hi, 'stroke-width': 1.8, 'stroke-opacity': 0.6, 'stroke-linecap': 'round' }, svg);
  }
  function smallLid(svg, R, P) {
    el('rect', { x: 18, y: 126, width: 168, height: 18, rx: 6, fill: WARM, opacity: 0.3, filter: 'url(#blur2)' }, svg);
    const top = rrect(14, 30, 172, 86, 7);
    paperFace(svg, top, [14, 30, 172, 86], P, R, { top: true, cast: 'cast', n: 16 });
    const rim = rrect(14, 110, 172, 28, 5);
    paperFace(svg, rim, [14, 110, 172, 28], P, R, { cast: null, n: 8, shade: 0.42 });
    el('path', { d: 'M18,112H182', stroke: P.hi, 'stroke-width': 2, 'stroke-opacity': 0.75, 'stroke-linecap': 'round' }, svg);
    band(svg, P.ribbon, R, { x: 90, y: 30, w: 20, h: 108 });
    band(svg, P.ribbon, R, { x: 14, y: 63, w: 172, h: 17, vertical: false });
  }

  /* ───────────── oleh-oleh tiap bulan: kanvas 160×160, benda berpusat ±(80,84) ───────────── */
  const KEEP = [
    // 1 Januari: terompet kertas tahun baru
    (g, R) => {
      const d = 'M30,120L128,52Q138,60 134,74L44,132Q32,134 30,120Z';
      const p = shape(g, d, [30, 52, 108, 82], [GOLD.mid, GOLD.light, GOLD.hi], R, { n: 20, dir: [1, -0.6], width: [4, 8], cast: 'cast' });
      for (let i = 0; i < 5; i++) el('path', { d: `M${44 + i * 18},${108 - i * 12}l12,18`, stroke: RED.base, 'stroke-width': 7, 'stroke-opacity': 0.9 }, p.inner);
      el('path', { d: 'M126,50Q150,40 146,64Q160,70 140,80', fill: 'none', stroke: TEAL.base, 'stroke-width': 5, 'stroke-linecap': 'round' }, g);
      for (let i = 0; i < 6; i++) { const [x, y] = pol(140, 62, 22, -60 + i * 26); el('path', { d: `M140,62L${x},${y}`, stroke: [RED.light, GOLD.light, TEAL.light][i % 3], 'stroke-width': 3, 'stroke-linecap': 'round' }, g); }
      el('circle', { cx: 32, cy: 126, r: 9, fill: '#fffaf0', stroke: RED.dark, 'stroke-width': 2 }, g);
    },
    // 2 Februari: payung
    (g, R) => {
      el('path', { d: 'M82,70V136Q82,146 92,146Q102,146 102,136', fill: 'none', stroke: '#6a4428', 'stroke-width': 6, 'stroke-linecap': 'round' }, g);
      const d = 'M18,74Q24,22 82,18Q140,22 146,74Q132,64 118,74Q104,62 82,74Q60,62 46,74Q32,64 18,74Z';
      const p = shape(g, d, [18, 18, 128, 56], [RED.mid, RED.base, RED.light], R, { n: 24, dir: [1, -0.2], width: [5, 10], cast: 'cast', base: radGrad(g, [[0, RED.light], [1, RED.mid]], 60, 30, 90) });
      for (const x of [46, 82, 118]) el('path', { d: `M82,20Q${x - 4},40 ${x},72`, fill: 'none', stroke: RED.dark, 'stroke-width': 1.8, 'stroke-opacity': 0.5 }, p.inner);
      el('path', { d: 'M40,46Q60,30 80,28', fill: 'none', stroke: '#fff', 'stroke-width': 4, 'stroke-opacity': 0.5, 'stroke-linecap': 'round', filter: 'url(#blur2)' }, p.inner);
      el('circle', { cx: 82, cy: 16, r: 4, fill: GOLD.base }, g);
      for (const [x, y] of [[30, 100], [124, 108], [56, 126]]) el('path', { d: `M${x},${y}q4,8 0,12q-4,-4 0,-12Z`, fill: '#8fd0f0', opacity: 0.9 }, g);
    },
    // 3 Maret: layang-layang
    (g, R) => {
      el('path', { d: 'M80,126C70,140 96,146 84,158', fill: 'none', stroke: '#6a4428', 'stroke-width': 2.4 }, g);
      for (const [x, y, c] of [[78, 136, RED.base], [88, 150, GOLD.base]]) el('path', { d: `M${x - 7},${y - 5}L${x + 7},${y + 5}M${x - 7},${y + 5}L${x + 7},${y - 5}`, stroke: c, 'stroke-width': 5, 'stroke-linecap': 'round' }, g);
      const d = 'M80,14L132,64L80,128L28,64Z';
      const p = shape(g, d, [28, 14, 104, 114], [TEAL.mid, TEAL.base, TEAL.light], R, { n: 20, dir: [1, 0.3], width: [5, 10], cast: 'cast' });
      el('path', { d: 'M80,14L132,64L80,64Z', fill: GOLD.light, opacity: 0.9 }, p.inner);
      el('path', { d: 'M28,64L80,128L80,64Z', fill: RED.base, opacity: 0.85 }, p.inner);
      el('path', { d: 'M80,14V128M28,64H132', stroke: '#6a4428', 'stroke-width': 2.4, 'stroke-opacity': 0.8 }, p.inner);
    },
    // 4 April: pesawat kertas
    (g, R) => {
      el('path', { d: 'M14,132C40,128 50,116 60,104', fill: 'none', stroke: '#8a6a44', 'stroke-width': 2.4, 'stroke-dasharray': '6 6', 'stroke-linecap': 'round' }, g);
      const a = 'M146,26L30,78L72,92Z', b = 'M146,26L72,92L84,132Z', c = 'M146,26L84,108L72,92Z';
      shape(g, a, [30, 26, 116, 66], ['#e6dcc8', '#fffaf0', '#ffffff'], R, { n: 10, dir: [1, -0.4], width: [4, 8], cast: 'cast' });
      shape(g, b, [72, 26, 74, 106], ['#d8cbb0', '#f4ecdc', '#fffaf0'], R, { n: 10, dir: [1, -1], width: [4, 8], cast: 'cast' });
      el('path', { d: c, fill: '#c9b896', opacity: 0.9 }, g);
      el('path', { d: 'M146,26L72,92', stroke: '#a08a64', 'stroke-width': 1.6 }, g);
    },
    // 5 Mei: secangkir kopi
    (g, R) => {
      for (const x of [62, 82, 100]) el('path', { d: `M${x},48c-10,-12 10,-18 0,-32`, fill: 'none', stroke: '#fff', 'stroke-width': 4, 'stroke-opacity': 0.75, 'stroke-linecap': 'round', filter: 'url(#blur2)' }, g);
      el('ellipse', { cx: 82, cy: 136, rx: 62, ry: 12, fill: '#f6efe2', filter: 'url(#cast)' }, g);
      el('path', { d: 'M120,76C150,72 150,112 116,110', fill: 'none', stroke: '#e9ddc6', 'stroke-width': 9 }, g);
      const d = 'M34,62H130L122,118Q118,134 98,134H66Q46,134 42,118Z';
      const p = shape(g, d, [34, 62, 96, 72], ['#e4d6bc', '#fbf6ec', '#ffffff'], R, { n: 16, dir: [1, 0], width: [5, 10], cast: 'cast' });
      el('rect', { x: 34, y: 90, width: 96, height: 14, fill: TEAL.base, opacity: 0.85 }, p.inner);
      el('rect', { x: 100, y: 60, width: 30, height: 80, fill: '#6a4428', opacity: 0.1 }, p.inner);
      el('ellipse', { cx: 82, cy: 63, rx: 47, ry: 9, fill: '#7a4a26' }, g);
      el('ellipse', { cx: 76, cy: 61, rx: 20, ry: 3.4, fill: '#d9a878', opacity: 0.6 }, g);
    },
    // 6 Juni: es loli
    (g, R) => {
      el('path', { d: rrect(74, 108, 14, 42, 7), fill: '#e2bf8f', stroke: '#b6875a', 'stroke-width': 1.4 }, g);
      const d = 'M46,40Q46,16 80,16Q114,16 114,40V112Q114,118 108,118H52Q46,118 46,112Z';
      const p = painted(g, d, { base: linGrad(g, [[0, '#ffe08a'], [0.36, '#ffe08a'], [0.37, '#f49a8a'], [0.72, '#f49a8a'], [0.73, '#66b8ab'], [1, '#66b8ab']], 0, 16, 0, 118), n: 18, R, filter: 'impastoFine', cast: 'cast', stroke: () => { const y = 18 + R() * 98; const c = y < 52 ? '#ffe08a' : y < 89 ? '#f49a8a' : '#66b8ab'; return { d: `M${48 + R() * 56},${y}l${8 + R() * 8},0`, color: jitter(mix(c, R() < 0.5 ? '#fff' : '#a04030', R() * 0.25), 4, R), width: 4 + R() * 4, opacity: 0.5 }; } });
      el('path', { d: 'M58,30V100', stroke: '#fff', 'stroke-width': 6, 'stroke-opacity': 0.45, 'stroke-linecap': 'round', filter: 'url(#blur2)' }, p.inner);
      el('path', { d: 'M100,112q4,14 -2,20', fill: 'none', stroke: '#66b8ab', 'stroke-width': 5, 'stroke-linecap': 'round' }, g);
    },
    // 7 Juli: kerang
    (g, R) => {
      const d = 'M80,136L26,74Q30,26 80,20Q130,26 134,74Z';
      const p = shape(g, d, [26, 20, 108, 116], ['#e59c7c', '#fbd2b8', '#fff0e2'], R, { n: 20, dir: [0, 1], width: [5, 10], cast: 'cast', base: radGrad(g, [[0, '#fff3e6'], [0.7, '#f8c8ae'], [1, '#e08e70']], 80, 50, 100) });
      for (let i = 0; i < 7; i++) { const [x, y] = pol(80, 136, 112, -150 + i * 20); el('path', { d: `M80,136L${x},${y}`, stroke: '#c8735a', 'stroke-width': 2.4, 'stroke-opacity': 0.55 }, p.inner); }
      el('path', { d: 'M66,136H94L90,146H70Z', fill: '#e8a88c' }, g);
      sparkle(g, 128, 34, 8);
    },
    // 8 Agustus: kitiran
    (g, R) => {
      el('path', { d: 'M80,80L80,152', stroke: '#8a6140', 'stroke-width': 6, 'stroke-linecap': 'round' }, g);
      const cols = [RED.base, GOLD.light, TEAL.base, '#fffaf0'];
      for (let i = 0; i < 4; i++) {
        const t = el('g', { transform: `rotate(${i * 90} 80 74)` }, g);
        const d = 'M80,74L80,18Q112,30 80,74Z';
        shape(t, d, [80, 18, 32, 56], [mix(cols[i], '#000', 0.2), cols[i], mix(cols[i], '#fff', 0.4)], R, { n: 8, dir: [0, 1], width: [4, 7], cast: 'cast' });
      }
      el('circle', { cx: 80, cy: 74, r: 7, fill: GOLD.base, stroke: GOLD.deep, 'stroke-width': 1.2 }, g);
    },
    // 9 September: buku kecil
    (g, R) => {
      const back = 'M28,44L126,34L134,120L36,130Z';
      shape(g, back, [28, 34, 106, 96], [NAVY.mid, NAVY.base, NAVY.light], R, { n: 14, dir: [1, -0.1], width: [5, 9], cast: 'cast' });
      const pages = 'M38,40L124,31L128,112L42,121Z';
      shape(g, pages, [38, 31, 90, 90], ['#e6dcc8', '#fffaf0', '#ffffff'], R, { n: 10, dir: [1, -0.1], width: [3, 6] });
      el('path', { d: 'M82,36L86,117', stroke: '#b9a27a', 'stroke-width': 2 }, g);
      for (let i = 0; i < 5; i++) el('path', { d: `M${46 + i * 0.4},${54 + i * 12}L${76},${51 + i * 12}M${92},${49 + i * 12}L${120},${46 + i * 12}`, stroke: '#8a7a64', 'stroke-width': 2, 'stroke-opacity': 0.4, 'stroke-linecap': 'round' }, g);
      el('path', { d: 'M108,28V60L114,54L120,60V27', fill: RED.base }, g);
    },
    // 10 Oktober: lilin
    (g, R) => {
      el('ellipse', { cx: 80, cy: 34, rx: 26, ry: 32, fill: '#ffd27a', opacity: 0.35, filter: 'url(#soft)' }, g);
      el('path', { d: 'M80,14C92,30 90,44 80,48C70,44 68,30 80,14Z', fill: radGrad(g, [[0, '#fffbe0'], [0.5, '#ffd27a'], [1, '#f08a3a']], 80, 40, 22) }, g);
      el('path', { d: 'M80,48V58', stroke: '#3a2a20', 'stroke-width': 2 }, g);
      const d = rrect(58, 56, 44, 78, 6);
      const p = shape(g, d, [58, 56, 44, 78], ['#e8d6b4', '#fbf1dc', '#fffaf0'], R, { n: 12, dir: [0, 1], width: [4, 8], cast: 'cast' });
      el('path', { d: 'M62,58q4,14 2,24', fill: 'none', stroke: '#fff', 'stroke-width': 4, 'stroke-opacity': 0.6 }, p.inner);
      el('path', { d: 'M90,58q-2,10 4,16', fill: 'none', stroke: '#f1e2c0', 'stroke-width': 5 }, p.inner);
      const plate = 'M30,132Q80,120 130,132Q130,146 80,148Q30,146 30,132Z';
      gold(g, plate, [30, 120, 100, 28], R, { n: 10 });
    },
    // 11 November: balon hati
    (g, R) => {
      el('path', { d: 'M80,110C70,126 92,136 78,154', fill: 'none', stroke: '#8a6a44', 'stroke-width': 2 }, g);
      const d = 'M80,110C40,84 20,60 32,36C44,14 72,18 80,40C88,18 116,14 128,36C140,60 120,84 80,110Z';
      const p = shape(g, d, [24, 16, 112, 94], [RED.mid, RED.base, RED.light], R, { n: 20, dir: [1, 0.4], width: [5, 10], cast: 'cast', base: radGrad(g, [[0, RED.hi], [0.35, RED.light], [1, RED.mid]], 56, 40, 90) });
      el('ellipse', { cx: 52, cy: 42, rx: 10, ry: 6, fill: '#fff', opacity: 0.75, transform: 'rotate(-30 52 42)', filter: 'url(#blur2)' }, p.inner);
      el('path', { d: 'M74,108L86,108L82,116L78,116Z', fill: RED.dark }, g);
    },
    // 12 Desember: bintang kertas
    (g, R) => {
      el('path', { d: 'M80,4V28', stroke: '#8a6a44', 'stroke-width': 2 }, g);
      el('circle', { cx: 80, cy: 86, r: 56, fill: '#ffd27a', opacity: 0.3, filter: 'url(#soft)' }, g);
      const d = star5(80, 84, 58, 0.48);
      gold(g, d, [22, 26, 116, 116], R, { n: 20 });
      for (let i = 0; i < 5; i++) { const [x, y] = pol(80, 84, 58, -90 + i * 72); el('path', { d: `M80,84L${x},${y}`, stroke: GOLD.dark, 'stroke-width': 1.6, 'stroke-opacity': 0.5 }, g); }
      sparkle(g, 126, 40, 9);
      sparkle(g, 36, 130, 6);
    },
  ];

  /* ───────────── benda kecil di adegan ───────────── */
  /** bohlam lampu hias menggantung; kanvas 40×64, kabel di (20,0) */
  function bulb(svg, R) {
    el('path', { d: rrect(13, 2, 14, 16, 3), fill: '#2f4a3a' }, svg);
    el('path', { d: 'M15,6H25M15,11H25', stroke: '#0f2018', 'stroke-width': 1.4, 'stroke-opacity': 0.6 }, svg);
    el('path', { d: 'M14,18C8,26 6,38 12,50C16,58 24,58 28,50C34,38 32,26 26,18Z', fill: radGrad(svg, [[0, '#fffbea'], [0.45, '#ffe6a8'], [1, '#e8b660']], 17, 34, 24), stroke: '#b98a3a', 'stroke-width': 1, 'stroke-opacity': 0.6 }, svg);
    el('path', { d: 'M16,26Q13,36 16,46', fill: 'none', stroke: '#fff', 'stroke-width': 2.4, 'stroke-opacity': 0.85, 'stroke-linecap': 'round' }, svg);
    el('path', { d: 'M18,30Q20,38 22,30', fill: 'none', stroke: '#c9883a', 'stroke-width': 1.2, 'stroke-opacity': 0.7 }, svg);
  }
  /** jepit jemuran kayu; kanvas 26×56 */
  function peg(svg, R) {
    shape(svg, rrect(5, 2, 16, 52, 4), [5, 2, 16, 52], [KRAFT.mid, KRAFT.light, KRAFT.hi], R, { n: 8, dir: [0, 1], width: [2, 4], cast: 'cast' });
    el('path', { d: 'M13,4V52', stroke: KRAFT.deep, 'stroke-width': 1.2, 'stroke-opacity': 0.6 }, svg);
    el('path', { d: 'M4,22H22', stroke: '#9aa0a6', 'stroke-width': 3 }, svg);
  }
  /** bintang kertas kecil penghias kabel; kanvas 80×90, tali di (40,0) */
  function paperStar(svg, R, P = GOLD) {
    el('path', { d: 'M40,0V22', stroke: '#8a6a44', 'stroke-width': 1.6 }, svg);
    const d = star5(40, 52, 32, 0.5);
    shape(svg, d, [8, 20, 64, 64], [P.mid, P.light, P.hi], R, { n: 12, dir: [1, 0.5], width: [3, 6], cast: 'cast', base: radGrad(svg, [[0, P.hi], [0.5, P.light], [1, P.mid]], 32, 40, 44) });
    for (let i = 0; i < 5; i++) { const [x, y] = pol(40, 52, 32, -90 + i * 72); el('path', { d: `M40,52L${x},${y}`, stroke: P.dark, 'stroke-width': 1.2, 'stroke-opacity': 0.45 }, svg); }
  }
  /** toples kaca berisi kembang api lidi; kanvas 140×450, (0,0) = adegan (-6, 720). Ujung lidi utama di (74, 20) */
  function jar(svg, R) {
    el('ellipse', { cx: 76, cy: 440, rx: 64, ry: 9, fill: WARM, opacity: 0.45, filter: 'url(#soft)' }, svg);
    // lidi
    for (const [x0, x1, y1] of [[58, 50, 46], [72, 74, 20], [86, 98, 52]]) {
      el('path', { d: `M${x0},300L${x1},${y1}`, stroke: '#7a7470', 'stroke-width': 3.4, 'stroke-linecap': 'round' }, svg);
      el('path', { d: `M${x0 + (x1 - x0) * 0.35},${300 - (300 - y1) * 0.35}L${x1},${y1}`, stroke: '#4a4440', 'stroke-width': 6.4, 'stroke-linecap': 'round' }, svg);
      el('path', { d: `M${x0 + (x1 - x0) * 0.35},${300 - (300 - y1) * 0.35}L${x1},${y1}`, stroke: '#8a8480', 'stroke-width': 2, 'stroke-opacity': 0.6, 'stroke-linecap': 'round', transform: 'translate(-1 0)' }, svg);
    }
    // kaca
    const body = 'M30,250Q24,262 24,280V420Q24,436 40,436H112Q128,436 128,420V280Q128,262 122,250Z';
    el('path', { d: body, fill: radGrad(svg, [[0, '#ffffff', 0.5], [0.6, '#e8f2ee', 0.34], [1, '#a8c8c0', 0.5]], 50, 300, 140), stroke: '#c8dcd6', 'stroke-width': 2, 'stroke-opacity': 0.9 }, svg);
    // konfeti di dasar toples
    const cf = clip(svg, body);
    for (let i = 0; i < 46; i++) { const x = 28 + R() * 96, y = 380 + R() * 54; el('rect', { x, y, width: 8, height: 4, rx: 1, fill: [RED.base, GOLD.light, TEAL.light, '#fffaf0'][i % 4], transform: `rotate(${R() * 180} ${x + 4} ${y + 2})` }, cf); }
    el('path', { d: 'M38,276Q34,340 38,410', fill: 'none', stroke: '#fff', 'stroke-width': 7, 'stroke-opacity': 0.7, 'stroke-linecap': 'round', filter: 'url(#blur2)' }, svg);
    el('path', { d: 'M114,290Q118,350 114,412', fill: 'none', stroke: '#6a8a84', 'stroke-width': 5, 'stroke-opacity': 0.35, 'stroke-linecap': 'round', filter: 'url(#blur2)' }, svg);
    // bibir + pita
    el('path', { d: rrect(26, 238, 100, 16, 7), fill: linGrad(svg, [[0, '#f4fbf8'], [1, '#b8d2cb']], 0, 238, 0, 254), stroke: '#9fbfb7', 'stroke-width': 1.4 }, svg);
    band(svg, RED, R, { x: 26, y: 262, w: 100, h: 14, vertical: false });
    bow(el('g', { transform: 'translate(98 268) rotate(14)' }, svg), RED, R, 0.42);
  }
  /** kartu emas (wow): kanvas 560×400 */
  function goldCard(svg, R) {
    const g = el('g', { transform: 'translate(20 16)' }, svg);
    const w = 520, h = 360;
    gold(g, rrect(0, 0, w, h, 22), [0, 0, w, h], R, { n: 90, cast: 'castBig', dir: [1, 0.6] });
    el('path', { d: rrect(0, 0, w, h, 22), fill: kawung(g, '#fff6d2', 64, 1.6), opacity: 0.2 }, g);
    el('path', { d: rrect(14, 14, w - 28, h - 28, 14), fill: 'none', stroke: GOLD.deep, 'stroke-width': 2, 'stroke-opacity': 0.55 }, g);
    el('path', { d: rrect(17, 17, w - 34, h - 34, 12), fill: 'none', stroke: GOLD.hi, 'stroke-width': 1.6, 'stroke-opacity': 0.8 }, g);
    // panel krem untuk tulisan
    const pn = rrect(34, 34, w - 68, h - 68, 10);
    const pp = shape(g, pn, [34, 34, w - 68, h - 68], ['#f6e6be', '#fff7e0', '#fffdf4'], R, { n: 60, dir: [1, 0.04], width: [10, 22], len: [60, 160] });
    el('path', { d: pn, fill: kawung(g, '#e0b860', 46, 1.1), opacity: 0.14 }, pp.inner);
    el('path', { d: rrect(38, 40, w - 68, h - 68, 10), fill: 'none', stroke: GOLD.dark, 'stroke-width': 10, 'stroke-opacity': 0.18, filter: 'url(#soft)' }, pp.inner);
    // bintang di sudut
    for (const [x, y] of [[34, 34], [w - 34, 34], [34, h - 34], [w - 34, h - 34]]) {
      el('circle', { cx: x, cy: y, r: 15, fill: radGrad(g, [[0, GOLD.hi], [0.6, GOLD.light], [1, GOLD.mid]], x - 4, y - 4, 18), stroke: GOLD.deep, 'stroke-width': 1.2, 'stroke-opacity': 0.6 }, g);
      el('path', { d: star5(x, y, 9), fill: RED.base, opacity: 0.85 }, g);
    }
    sparkle(g, 90, 8, 12);
    sparkle(g, w - 70, h - 4, 10);
  }

  /* ───────────── mini-game: pita ngeyel (simpul + ekor, dan dua simpul terpisah) ───────────── */
  const GR = { ...RED, deep: RED.deep };
  /** pita bergelombang dari (x0,y0) dengan garis tengah kubik, berujung potongan V */
  function tailPath(pts, w0, w1) {
    const [p0, p1, p2, p3] = pts;
    const at = (t) => { const u = 1 - t; return [u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]; };
    const L = [], Rr = [];
    const N = 16;
    for (let i = 0; i <= N; i++) {
      const t = i / N, [x, y] = at(t), [x2, y2] = at(Math.min(1, t + 0.01)), [x1, y1] = at(Math.max(0, t - 0.01));
      const dx = x2 - x1, dy = y2 - y1, m = Math.hypot(dx, dy) || 1, nx = -dy / m, ny = dx / m, w = (w0 + (w1 - w0) * t) / 2;
      L.push([x + nx * w, y + ny * w]);
      Rr.push([x - nx * w, y - ny * w]);
    }
    const [ex, ey] = at(1), [bx, by] = at(0.93);
    let d = 'M' + L.map((q) => q.map((v) => v.toFixed(1)).join(',')).join('L');
    d += `L${(bx + (ex - bx) * 0.2).toFixed(1)},${(by + (ey - by) * 0.2).toFixed(1)}`;
    d += 'L' + Rr.slice().reverse().map((q) => q.map((v) => v.toFixed(1)).join(',')).join('L') + 'Z';
    return d;
  }
  /** simpul tengah + ekor; kanvas 260×300, simpul di (130, 100) */
  function gameKnot(svg, R) {
    const g = el('g', { transform: 'translate(130 100)' }, svg);
    el('ellipse', { cx: 6, cy: 186, rx: 90, ry: 12, fill: WARM, opacity: 0.3, filter: 'url(#soft)' }, g);
    for (const sgn of [-1, 1]) {
      const d = tailPath([[sgn * 8, 30], [sgn * 14, 90], [sgn * 70, 100], [sgn * 70, 176]], 40, 46);
      const p = painted(g, d, { base: linGrad(g, [[0, GR.light], [0.5, GR.base], [1, GR.mid]], sgn * -20, 30, sgn * 80, 180), n: 30, R, filter: 'impastoFine', cast: 'cast', stroke: () => { const y = 40 + R() * 130; return { d: `M${sgn * (4 + R() * 70)},${y}l${sgn * 8},18`, color: jitter(R() < 0.5 ? GR.light : GR.mid, 5, R), width: 4 + R() * 5, opacity: 0.4 }; } });
      el('path', { d: `M${sgn * -2},40C${sgn * 4},88 ${sgn * 56},96 ${sgn * 58},160`, fill: 'none', stroke: GR.hi, 'stroke-width': 5, 'stroke-opacity': 0.5, filter: 'url(#blur2)' }, p.inner);
      el('path', { d: `M${sgn * 18},34C${sgn * 26},80 ${sgn * 84},96 ${sgn * 86},170`, fill: 'none', stroke: GR.deep, 'stroke-width': 8, 'stroke-opacity': 0.3, filter: 'url(#blur2)' }, p.inner);
    }
    const kd = 'M-48,-4C-48,-38 -26,-48 0,-48C26,-48 48,-38 48,-4C48,30 28,46 0,46C-28,46 -48,30 -48,-4Z';
    const k = painted(g, kd, { base: radGrad(g, [[0, GR.hi], [0.3, GR.light], [0.75, GR.base], [1, GR.mid]], -16, -22, 80), n: 30, R, filter: 'impastoFine', cast: 'castBig', stroke: () => ({ d: `M${-44 + R() * 88},${-46 + R() * 10}q${(R() - 0.5) * 10},40 0,84`, color: jitter(R() < 0.5 ? GR.light : GR.mid, 5, R), width: 4 + R() * 6, opacity: 0.3 }) });
    el('path', { d: 'M-30,-40Q0,-48 30,-40', fill: 'none', stroke: '#fff', 'stroke-width': 6, 'stroke-opacity': 0.5, 'stroke-linecap': 'round', filter: 'url(#blur2)' }, k.inner);
    el('path', { d: 'M-46,34Q0,52 46,34', fill: 'none', stroke: GR.deep, 'stroke-width': 12, 'stroke-opacity': 0.3, filter: 'url(#blur2)' }, k.inner);
    for (const sgn of [-1, 1]) el('path', { d: `M${sgn * 44},-30Q${sgn * 36},0 ${sgn * 44},30`, fill: 'none', stroke: GR.dark, 'stroke-width': 3, 'stroke-opacity': 0.45, 'stroke-linecap': 'round' }, k.inner);
  }
  /** satu simpul pita (kanan); kanvas 200×160, pangkal di (8, 80). Kiri = dicerminkan di CSS */
  function gameLoop(svg, R) {
    const g = el('g', { transform: 'translate(8 80)' }, svg);
    const st = [[0, GR.mid], [0.3, GR.base], [0.65, GR.light], [1, GR.hi]];
    const d = 'M0,-14C30,-74 150,-82 180,-34C198,0 176,56 124,62C74,68 30,40 0,14Z';
    const p = painted(g, d, { base: radGrad(g, [[0, GR.hi], [0.3, GR.light], [0.7, GR.base], [1, GR.dark]], 110, -40, 160), n: 44, R, filter: 'impastoFine', cast: 'castBig', stroke: () => { const t = R(); return { d: `M${20 + t * 150},${-50 + R() * 100}q20,-8 34,0`, color: jitter(ramp(st, 1 - t * 0.6 + R() * 0.2), 5, R), width: 5 + R() * 7, opacity: 0.35 }; } });
    // bagian dalam simpul (lubangnya): lebih gelap, berbayang
    const hole = 'M58,-10C86,-36 136,-38 152,-18C160,-2 144,16 118,18C94,20 74,10 58,-10Z';
    el('path', { d: hole, fill: radGrad(g, [[0, GR.dark], [0.7, GR.mid], [1, GR.base]], 104, -14, 70) }, p.inner);
    el('path', { d: hole, fill: 'none', stroke: GR.deep, 'stroke-width': 10, 'stroke-opacity': 0.45, filter: 'url(#blur2)', transform: 'translate(3 -4)' }, p.inner);
    el('path', { d: 'M50,10C80,34 130,40 158,24', fill: 'none', stroke: GR.hi, 'stroke-width': 4, 'stroke-opacity': 0.6, 'stroke-linecap': 'round', filter: 'url(#blur2)' }, p.inner);
    el('path', { d: 'M20,-40C60,-74 140,-78 170,-40', fill: 'none', stroke: '#fff', 'stroke-width': 6, 'stroke-opacity': 0.5, 'stroke-linecap': 'round', filter: 'url(#blur2)' }, p.inner);
    el('path', { d: 'M4,8C40,50 120,70 170,40', fill: 'none', stroke: GR.deep, 'stroke-width': 12, 'stroke-opacity': 0.3, filter: 'url(#blur2)' }, p.inner);
  }

  /* ───────────── sprite ───────────── */
  const scaled = (name, w, h, seed, draw, k = 0.5) => { F.sprites[name] = { w: Math.round(w * k), h: Math.round(h * k), viewBox: `0 0 ${w} ${h}`, seed, draw }; };

  F.sprites['bg-kado12'] = { w: W * 0.6, h: H * 0.6, viewBox: `0 0 ${W} ${H}`, seed: 721, scale: 1, draw(svg, R) { table(svg, R); } };
  scaled('kado12-dinding', 1560, 1140, 722, (svg, R) => wall(svg, R), 0.26);
  scaled('kado12-langit', 400, 240, 723, (svg, R) => sky(svg, R), 0.5);
  scaled('kado12-jendela', 480, 310, 724, (svg, R) => windowFrame(svg, R), 0.5);
  scaled('kado12-kotak', 600, 800, 725, (svg, R) => bigBody(svg, R), 0.4);
  scaled('kado12-tutup', 620, 740, 726, (svg, R) => bigLid(svg, R), 0.4);
  scaled('kado12-tisu', 540, 560, 727, (svg, R) => tissue(svg, R), 0.38);
  scaled('kado12-amplop', 260, 190, 728, (svg, R) => envelope(svg, R), 0.55);
  Object.keys(PAPERS).forEach((p, i) => {
    scaled(`kado12-kecil-${p}`, 200, 200, 730 + i, (svg, R) => smallBody(svg, R, PAPERS[p]), 0.52);
    scaled(`kado12-tutup-${p}`, 200, 200, 740 + i, (svg, R) => smallLid(svg, R, PAPERS[p]), 0.52);
  });
  [['merah', RED], ['emas', GOLD], ['toska', TEAL]].forEach(([n, P], i) => scaled(`kado12-pita-${n}`, 140, 100, 750 + i, (svg, R) => bow(el('g', { transform: 'translate(70 42)' }, svg), P, R, 0.95), 0.6));
  KEEP.forEach((fn, i) => scaled(`kado12-oleh-${i + 1}`, 160, 160, 760 + i, (svg, R) => fn(svg, R), 0.45));
  scaled('kado12-bohlam', 40, 64, 780, (svg, R) => bulb(svg, R), 0.6);
  scaled('kado12-jepit', 26, 56, 781, (svg, R) => peg(svg, R), 0.6);
  scaled('kado12-bintang', 80, 90, 782, (svg, R) => paperStar(svg, R), 0.6);
  scaled('kado12-toples', 140, 450, 783, (svg, R) => jar(svg, R), 0.5);
  scaled('kado12-kartu', 560, 400, 784, (svg, R) => goldCard(svg, R), 0.52);
  scaled('game-kado12-simpul', 260, 300, 785, (svg, R) => gameKnot(svg, R), 0.6);
  scaled('game-kado12-simpul-sisi', 200, 160, 786, (svg, R) => gameLoop(svg, R), 0.6);

  F.sprites['cover-kado12'] = { w: 480, h: 600, viewBox: '0 0 780 975', seed: 790, draw(svg, R) {
    // dinding + jendela dengan kembang api, lampu hias, kotak besar terbuka dengan kotak kecil
    table(el('g', { transform: 'translate(0 -300)' }, svg), R);
    wall(el('g', { transform: 'translate(-390 -620)' }, svg), R);
    const win = el('g', { transform: 'translate(150 20)' }, svg);
    const skyG = el('g', { transform: 'translate(40 28)' }, clip(win, 'M40,28H440V268H40Z'));
    sky(skyG, R);
    // kembang api di langit
    const fw = el('g', { transform: 'translate(40 28)' }, win);
    for (const [x, y, r, c] of [[110, 80, 54, GOLD.light], [300, 110, 44, '#ff9aa8'], [210, 50, 34, '#9be0d2']]) {
      for (let i = 0; i < 18; i++) { const [x1, y1] = pol(x, y, r, i * 20); const [x0, y0] = pol(x, y, r * 0.3, i * 20); el('path', { d: `M${x0},${y0}L${x1},${y1}`, stroke: c, 'stroke-width': 3.2, 'stroke-linecap': 'round', opacity: 0.9 }, fw); el('circle', { cx: x1, cy: y1, r: 3.4, fill: '#fffbe8' }, fw); }
      el('circle', { cx: x, cy: y, r: r * 0.9, fill: c, opacity: 0.18, filter: 'url(#soft)' }, fw);
    }
    windowFrame(win, R);
    // kabel lampu
    el('path', { d: 'M-30,60Q390,240 810,60', fill: 'none', stroke: '#2f4a3a', 'stroke-width': 3 }, svg);
    for (let i = 0; i < 9; i++) {
      const t = 0.06 + i * 0.11, x = (1 - t) * (1 - t) * -30 + 2 * (1 - t) * t * 390 + t * t * 810, y = (1 - t) * (1 - t) * 60 + 2 * (1 - t) * t * 240 + t * t * 60;
      el('circle', { cx: x, cy: y + 34, r: 26, fill: '#ffd98a', opacity: 0.4, filter: 'url(#soft)' }, svg);
      bulb(el('g', { transform: `translate(${x - 20} ${y})` }, svg), R);
    }
    // kotak besar terbuka (dari adegan, digeser)
    const bx = el('g', { transform: 'translate(-30 -20) scale(1.08)' }, svg);
    bigBody(el('g', { transform: 'translate(90 310)' }, bx), R);
    tissue(el('g', { transform: 'translate(120 405)' }, bx), R);
    const grid = [['merah', 175, 470], ['hijau', 320, 470], ['emas', 465, 470], ['biru', 175, 640], ['krem', 320, 640], ['merah', 465, 640]];
    grid.forEach(([p, x, y], i) => {
      const s = el('g', { transform: `translate(${x - 10} ${y - 30}) scale(0.82)` }, bx);
      smallBody(s, R, PAPERS[p]);
      if (i !== 1) { smallLid(s, R, PAPERS[p]); bow(el('g', { transform: 'translate(100 72)' }, s), PAPERS[p].ribbon === TEAL ? TEAL : PAPERS[p].ribbon, R, 0.95); }
      else KEEP[1](el('g', { transform: 'translate(30 -40) scale(0.8)' }, s), R);
    });
    el('circle', { cx: 0, cy: 0, r: 0 }, bx);
    // tutup besar bersandar di kanan, toples di kiri
    jar(el('g', { transform: 'translate(-12 560)' }, svg), R);
    for (let i = 0; i < 12; i++) { const [x, y] = pol(62, 584, 10 + R() * 24, R() * 360); el('path', { d: `M62,584L${x},${y}`, stroke: i % 2 ? '#fff3c4' : '#ffd27a', 'stroke-width': 2.6, 'stroke-linecap': 'round' }, svg); }
    el('circle', { cx: 62, cy: 584, r: 22, fill: '#fff3c4', opacity: 0.7, filter: 'url(#soft)' }, svg);
    sparkle(svg, 600, 900, 14);
    sparkle(svg, 700, 400, 10);
  } };
})();
