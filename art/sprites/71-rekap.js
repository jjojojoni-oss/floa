/* Rekap Tahun Kita: malam penghargaan berdua di penghujung tahun. Dinding biru tengah malam berkawung samar,
   untaian lampu, bintang kertas yang tergantung, daun tropis dan kamboja di sudut bawah, konfeti di lantai.
   Di atasnya: kartu cerita dari kertas krem bertepi emas (dan punggungnya yang biru malam), roset penghargaan,
   panel emas yang bisa digosok, amplop berlapis tiga, roda kecil, pita dan simpulnya, piala kamboja emas,
   dan si peletup konfeti untuk mini-game. Semua tulisan dipasang dari DOM di atas lukisan ini. */
(() => {
  const F = window.FLOA;
  const { el, painted, wash, dabs, mix, jitter, ramp, petal, leaf, linGrad, radGrad } = F;
  const W = 780, H = 1500;
  const NIGHT = { hi: '#46578f', light: '#2f3c70', base: '#222b52', mid: '#19203f', dark: '#11162d', deep: '#090c1b' };
  const GOLD = { hi: '#fff3c4', light: '#f6d77c', base: '#e0aa3e', mid: '#b47f22', dark: '#7a5212', deep: '#4a300a' };
  const CREAM = { hi: '#fffbf2', light: '#fbf1dc', base: '#f3e3c1', mid: '#e2c999', dark: '#b8975f' };
  const ROSE = { hi: '#ffc2c8', light: '#ef8b98', base: '#d4566c', mid: '#a83450', dark: '#74203a' };
  const TEAL = { light: '#5fa59a', base: '#2f7a72', dark: '#1c4f4b' };
  const GOLD_STOPS = [[0, GOLD.light], [0.18, GOLD.hi], [0.4, GOLD.light], [0.62, GOLD.base], [0.85, GOLD.mid], [1, GOLD.dark]];

  const rrect = (x, y, w, h, r) => `M${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h - r}Q${x + w},${y + h} ${x + w - r},${y + h}H${x + r}Q${x},${y + h} ${x},${y + h - r}V${y + r}Q${x},${y} ${x + r},${y}Z`;
  const circ = (cx, cy, r) => `M${cx - r},${cy}A${r},${r} 0 1 1 ${cx + r},${cy}A${r},${r} 0 1 1 ${cx - r},${cy}Z`;
  const starPath = (cx, cy, r1, r2, n = 5, rot = -90) => {
    let d = '';
    for (let i = 0; i < n * 2; i++) {
      const a = ((rot + (i * 180) / n) * Math.PI) / 180, r = i % 2 ? r2 : r1;
      d += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`;
    }
    return d + 'Z';
  };

  /** bidang bebas dilukis dengan sapuan searah `dir`; cols = [gelap, dasar, terang] */
  const shape = (g, d, box, cols, R, { n = 60, dir = [1, 0.05], width = [8, 20], filter = 'impastoFine', cast, len = [26, 90], base } = {}) => painted(g, d, {
    base: base || cols[1], n, R, filter, cast,
    stroke: () => {
      const x = box[0] + R() * box[2], y = box[1] + R() * box[3], L = len[0] + R() * (len[1] - len[0]), m = Math.hypot(dir[0], dir[1]);
      return { d: `M${x},${y}l${(dir[0] / m) * L},${(dir[1] / m) * L}`, color: jitter(mix(cols[1], R() < 0.5 ? cols[0] : cols[2], R() * 0.7), 5, R), width: width[0] + R() * (width[1] - width[0]), opacity: 0.35 + R() * 0.45 };
    },
  });

  /** logam emas dipoles: gradien diagonal (terang di kiri-atas) + sapuan halus */
  function gold(g, d, box, R, { n = 40, cast = 'cast', dir = [0.3, 1], filter = 'impastoFine' } = {}) {
    const [x, y, w, h] = box;
    return painted(g, d, {
      base: linGrad(g, GOLD_STOPS, x, y, x + w, y + h), n, R, filter, cast,
      stroke: () => {
        const u = R(), v = R(), L = Math.max(w, h) * (0.1 + R() * 0.22), m = Math.hypot(dir[0], dir[1]);
        return { d: `M${x + u * w},${y + v * h}l${(dir[0] / m) * L},${(dir[1] / m) * L}`, color: jitter(ramp(GOLD_STOPS, (u + v) / 2 + (R() - 0.5) * 0.08), 4, R), width: 3 + R() * 6, opacity: 0.18 + R() * 0.22 };
      },
    });
  }

  /** kamboja kecil lima kelopak (tanda floa), berpusat di (0,0) */
  const MARK = 'M0,0C7,-6 7.5,-15 0,-18.5C-7.5,-15 -7,-6 0,0Z';
  function mark(g, x, y, s, fill, opacity = 1, rot = 0) {
    const m = el('g', { transform: `translate(${x} ${y}) scale(${s}) rotate(${rot})`, opacity }, g);
    for (let i = 0; i < 5; i++) el('path', { d: MARK, fill, transform: `rotate(${i * 72})` }, m);
    el('circle', { r: 3.4, fill: mix(fill, '#fff4cc', 0.6) }, m);
  }

  /** motif kawung sebagai pattern; mengembalikan url(#id) */
  function kawung(svg, color, size = 46, sw = 1.3) {
    const id = F.uid('kw');
    const pt = el('pattern', { id, width: size, height: size, patternUnits: 'userSpaceOnUse' }, (svg.ownerSVGElement || svg).querySelector('defs'));
    const h = size / 2;
    for (const [cx, cy] of [[0, 0], [size, 0], [0, size], [size, size], [h, h]]) {
      for (const an of [45, 135, 225, 315]) el('ellipse', { cx, cy, rx: size * 0.2, ry: size * 0.09, fill: 'none', stroke: color, 'stroke-width': sw, transform: `rotate(${an} ${cx} ${cy}) translate(${size * 0.23} 0)` }, pt);
      el('circle', { cx, cy, r: sw * 1.3, fill: color }, pt);
    }
    return `url(#${id})`;
  }

  /** bintang kecil berkilau empat sudut */
  function twinkle(g, x, y, r, color, o = 1) {
    el('path', { d: `M${x},${y - r}Q${x + r * 0.16},${y - r * 0.16} ${x + r},${y}Q${x + r * 0.16},${y + r * 0.16} ${x},${y + r}Q${x - r * 0.16},${y + r * 0.16} ${x - r},${y}Q${x - r * 0.16},${y - r * 0.16} ${x},${y - r}Z`, fill: color, opacity: o }, g);
  }

  /** bola lampu kecil menyala (untaian lampu) */
  function bulb(g, x, y, R, { r = 9, hue = LAMP } = {}) {
    el('circle', { cx: x, cy: y + r * 0.6, r: r * 4.2, fill: hue.glow, opacity: 0.2, filter: 'url(#softer)' }, g);
    el('circle', { cx: x, cy: y + r * 0.6, r: r * 1.9, fill: hue.warm, opacity: 0.35, filter: 'url(#soft)' }, g);
    el('rect', { x: x - r * 0.42, y: y - r * 0.95, width: r * 0.84, height: r * 0.7, rx: 1.5, fill: '#2b2418' }, g);
    el('ellipse', { cx: x, cy: y + r * 0.55, rx: r * 0.72, ry: r, fill: radGrad(g, [[0, hue.hot], [0.55, hue.warm], [1, hue.glow]], x - r * 0.2, y + r * 0.3, r * 1.2) }, g);
    el('ellipse', { cx: x - r * 0.25, cy: y + r * 0.2, rx: r * 0.18, ry: r * 0.3, fill: '#fff', opacity: 0.8 }, g);
  }
  const LAMP = { hot: '#fffbe8', warm: '#ffe09a', glow: '#f2b84b' };
  const LAMP_PINK = { hot: '#fff3f0', warm: '#ffc1b6', glow: '#ef8b98' };
  const LAMP_TEAL = { hot: '#f4fffb', warm: '#b9eedd', glow: '#62bfa8' };

  /** untaian lampu melengkung dari (x1,y1) ke (x2,y2) */
  function lights(g, R, x1, y1, x2, y2, sag, count) {
    const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2 + sag * 2;
    el('path', { d: `M${x1},${y1}Q${cx},${cy} ${x2},${y2}`, fill: 'none', stroke: '#0a0c14', 'stroke-width': 3, 'stroke-opacity': 0.85 }, g);
    const hues = [LAMP, LAMP, LAMP_PINK, LAMP, LAMP_TEAL];
    for (let i = 1; i < count; i++) {
      const t = i / count;
      const x = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * cx + t * t * x2;
      const y = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * cy + t * t * y2;
      bulb(g, x, y + 6, R, { r: 8 + R() * 2.5, hue: hues[i % hues.length] });
    }
  }

  /** bintang kertas tergantung pada benang */
  function paperStar(g, R, x, y, r, string, cols = [GOLD.mid, GOLD.base, GOLD.light], rot = -90) {
    el('path', { d: `M${x},${y - string}V${y - r * 0.9}`, stroke: '#c9b48a', 'stroke-width': 1.6, 'stroke-opacity': 0.55 }, g);
    const d = starPath(x, y, r, r * 0.48, 5, rot);
    shape(g, d, [x - r, y - r, r * 2, r * 2], cols, R, { n: 40, dir: [0.4, 1], width: [4, 10], len: [r * 0.3, r * 0.9], cast: 'cast' });
    // lipatan kertas: garis dari pusat ke tiap sudut
    for (let i = 0; i < 5; i++) {
      const a = ((rot + i * 72) * Math.PI) / 180;
      el('path', { d: `M${x},${y}L${x + Math.cos(a) * r},${y + Math.sin(a) * r}`, stroke: i < 2 ? '#fff6d8' : '#6a4410', 'stroke-width': 1.6, 'stroke-opacity': 0.5 }, g);
    }
  }

  /* ───────────── latar: dinding tengah malam ───────────── */
  function backdrop(svg, R) {
    const tone = [[0, '#34417a'], [0.4, '#253060'], [0.75, '#171e3e'], [1, '#0b0f22']];
    wash(svg, {
      x: -40, y: -30, w: W + 80, h: H + 60, R, n: 560, angle: 84, len: [0.07, 0.2], width: [26, 60], opacity: [0.25, 0.55],
      base: radGrad(svg, tone, W * 0.5, H * 0.45, H * 0.72),
      color: (u, v) => ramp(tone, Math.hypot(u - 0.5, (v - 0.45) * 1.2) * 1.45),
    });
    // kawung samar, nada di atas nada
    el('rect', { x: 0, y: 0, width: W, height: H, fill: kawung(svg, '#8ea0dc', 92, 1.7), opacity: 0.075 }, svg);
    el('rect', { x: 0, y: 0, width: W, height: H, fill: kawung(svg, '#04060f', 92, 1.7), opacity: 0.16, transform: 'translate(2 2.4)' }, svg);
    // cahaya hangat di belakang tumpukan kartu
    el('ellipse', { cx: W / 2, cy: H * 0.5, rx: 420, ry: 560, fill: '#f2b84b', opacity: 0.09, filter: 'url(#softer)' }, svg);
    // bintang & kilau kecil di udara
    dabs(svg, { n: 70, R, filter: null, place: (i, R) => ({ x: R() * W, y: R() * H * 0.8, rx: 1.2 + R() * 2.2, color: R() < 0.6 ? '#fff3d0' : '#cfd9ff', opacity: 0.25 + R() * 0.5 }) });
    for (let i = 0; i < 16; i++) twinkle(svg, R() * W, 120 + R() * H * 0.7, 5 + R() * 9, R() < 0.5 ? '#ffe7a8' : '#ffffff', 0.35 + R() * 0.4);

    // untaian lampu di atas
    const L = el('g', {}, svg);
    lights(L, R, -30, 34, 420, 58, 40, 9);
    lights(L, R, 360, 50, 810, 30, 44, 9);
    lights(L, R, -40, 210, 120, 120, 50, 4);
    lights(L, R, 660, 110, 820, 230, 50, 4);

    // bintang kertas tergantung di kiri & kanan
    paperStar(svg, R, 62, 380, 44, 300);
    paperStar(svg, R, 726, 470, 36, 380, [ROSE.mid, ROSE.light, ROSE.hi], -80);
    paperStar(svg, R, 30, 640, 26, 560, [CREAM.dark, CREAM.base, CREAM.hi], -96);
    paperStar(svg, R, 752, 760, 30, 650, [GOLD.mid, GOLD.base, GOLD.light], -100);

    // lantai: sedikit lebih terang, konfeti berserakan
    el('rect', { x: 0, y: H - 260, width: W, height: 260, fill: linGrad(svg, [[0, '#2a335e', 0], [1, '#3a4478', 0.55]], 0, H - 260, 0, H) }, svg);
    const conf = el('g', { filter: 'url(#impastoFine)' }, svg);
    const ccol = [GOLD.light, GOLD.base, ROSE.light, CREAM.hi, '#9fd8c8', ROSE.hi];
    for (let i = 0; i < 90; i++) {
      const x = R() * W, y = H - 230 + Math.pow(R(), 0.7) * 220, w = 8 + R() * 10, h = 4 + R() * 5;
      el('rect', { x: x - w / 2, y: y - h / 2, width: w, height: h, rx: 1.5, fill: ccol[i % ccol.length], opacity: 0.55 + R() * 0.4, transform: `rotate(${R() * 180} ${x} ${y})` }, conf);
    }
    // daun tropis & kamboja di sudut bawah
    const gr = F.flora.GREEN;
    const corner = (x, y, flip) => {
      const g = el('g', { transform: `translate(${x} ${y}) scale(${flip ? -1 : 1} 1)` }, svg);
      leaf(g, { len: 330, w: 130, ...gr[0], R, transform: 'rotate(38)', curve: 0.2 });
      leaf(g, { len: 280, w: 110, ...gr[2], R, transform: 'translate(30 10) rotate(62)', curve: -0.15 });
      F.flora.fern(el('g', { transform: 'translate(-6 20) rotate(18)' }, g), R, { len: 300, bend: 70, gr: gr[1], pairs: 9, w: 80 });
      leaf(g, { len: 250, w: 100, ...gr[3], R, transform: 'translate(0 30) rotate(84)', curve: 0.1 });
      F.flora.flowers.kamboja(el('g', { transform: 'translate(118 -26) rotate(14)' }, g), R, 0.36);
      F.flora.flowers.kambojaPink(el('g', { transform: 'translate(52 -112) rotate(-30)' }, g), R, 0.28);
    };
    corner(-20, H + 10, false);
    corner(W + 20, H + 20, true);
    // gelap di tepi
    el('rect', { x: 0, y: 0, width: W, height: H, fill: radGrad(svg, [[0, '#000', 0], [0.6, '#000', 0], [1, '#03040c', 0.6]], W / 2, H * 0.48, H * 0.75) }, svg);
  }

  /* ───────────── kartu cerita: kertas krem bertepi emas ───────────── */
  const CW = 640, CH = 960;
  function cardFace(g, R, { night = false } = {}) {
    const m = 14, d = rrect(m, m, CW - m * 2, CH - m * 2, 30);
    const cols = night ? [NIGHT.dark, NIGHT.base, NIGHT.light] : [CREAM.base, CREAM.light, CREAM.hi];
    const base = night
      ? linGrad(g, [[0, '#2c376a'], [0.5, NIGHT.base], [1, '#151a35']], 0, 0, CW, CH)
      : linGrad(g, [[0, CREAM.hi], [0.55, CREAM.light], [1, CREAM.base]], 0, 0, CW, CH);
    const p = shape(g, d, [0, 0, CW, CH], cols, R, { n: 320, dir: [1, 0.08], width: [14, 34], len: [60, 200], base });
    // kawung samar di kertas
    el('rect', { x: 0, y: 0, width: CW, height: CH, fill: kawung(g, night ? GOLD.base : '#b39461', 58, 1.4), opacity: night ? 0.14 : 0.09 }, p.inner);
    // tepi kertas sedikit gelap, cahaya dari kiri atas
    el('rect', { x: 0, y: 0, width: CW, height: CH, fill: radGrad(g, [[0, '#fff', 0], [0.7, '#fff', 0], [1, night ? '#000' : '#8a6028', night ? 0.4 : 0.2]], CW * 0.44, CH * 0.44, CH * 0.62) }, p.inner);
    el('rect', { x: 0, y: 0, width: CW, height: CH, fill: linGrad(g, [[0, '#fff', night ? 0.08 : 0.22], [0.45, '#fff', 0], [1, '#3a1d12', 0.1]], 0, 0, CW, CH) }, p.inner);
    // bingkai emas ganda
    const fg = el('g', { filter: 'url(#impastoFine)' }, g);
    el('path', { d: rrect(34, 34, CW - 68, CH - 68, 20), fill: 'none', stroke: linGrad(g, GOLD_STOPS, 0, 0, CW, CH), 'stroke-width': 5 }, fg);
    el('path', { d: rrect(46, 46, CW - 92, CH - 92, 14), fill: 'none', stroke: night ? GOLD.light : GOLD.mid, 'stroke-width': 1.6, 'stroke-opacity': 0.75 }, fg);
    for (const [x, y] of [[46, 46], [CW - 46, 46], [46, CH - 46], [CW - 46, CH - 46]]) {
      el('circle', { cx: x, cy: y, r: 7, fill: linGrad(g, GOLD_STOPS, x - 7, y - 7, x + 7, y + 7) }, fg);
    }
  }

  /* ───────────── roset penghargaan ───────────── */
  function rosette(g, R, { col = ROSE } = {}) {
    // dua ekor pita berujung V
    for (const s of [-1, 1]) {
      const d = `M${s * 10},20L${s * 62},150L${s * 44},140L${s * 34},166L${s * -18},40Z`;
      shape(g, d, [-70, 20, 140, 150], [col.dark, col.base, col.light], R, { n: 30, dir: [s * 0.4, 1], width: [5, 10], len: [20, 60], cast: 'cast' });
      el('path', { d: `M${s * 14},34L${s * 56},140`, stroke: GOLD.light, 'stroke-width': 3, 'stroke-opacity': 0.8 }, g);
    }
    // lingkar berlipit
    const pl = el('g', { filter: 'url(#cast)' }, g);
    const n = 30;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2, r0 = 56, r1 = 96 + (i % 2 ? -4 : 2);
      const d = `M${Math.cos(a0) * r0},${Math.sin(a0) * r0}L${Math.cos(a0) * r1},${Math.sin(a0) * r1}Q${Math.cos((a0 + a1) / 2) * (r1 + 6)},${Math.sin((a0 + a1) / 2) * (r1 + 6)} ${Math.cos(a1) * r1},${Math.sin(a1) * r1}L${Math.cos(a1) * r0},${Math.sin(a1) * r0}Z`;
      const lightSide = Math.cos(a0 + Math.PI * 0.75); // terang di kiri atas
      el('path', { d, fill: jitter(mix(col.base, lightSide > 0 ? col.hi : col.dark, Math.abs(lightSide) * 0.55 + (i % 2) * 0.12), 6, R) }, pl);
    }
    el('circle', { r: 98, fill: 'none', stroke: col.dark, 'stroke-width': 1.5, 'stroke-opacity': 0.4 }, pl);
    // medali emas
    gold(g, circ(0, 0, 62), [-62, -62, 124, 124], R, { n: 30 });
    el('circle', { r: 52, fill: 'none', stroke: GOLD.dark, 'stroke-width': 2, 'stroke-opacity': 0.6 }, g);
    el('circle', { r: 47, fill: 'none', stroke: GOLD.hi, 'stroke-width': 1.2, 'stroke-dasharray': '2 5', 'stroke-opacity': 0.9 }, g);
    mark(g, 0, 0, 1.55, GOLD.dark, 0.9, 18);
    el('ellipse', { cx: -22, cy: -26, rx: 18, ry: 9, fill: '#fff', opacity: 0.35, transform: 'rotate(-35 -22 -26)', filter: 'url(#blur2)' }, g);
  }

  /* ───────────── panel emas untuk digosok ───────────── */
  const EW = 560, EH = 320;
  function foil(g, R) {
    const d = rrect(8, 8, EW - 16, EH - 16, 22);
    gold(g, d, [0, 0, EW, EH], R, { n: 160, dir: [1, -0.55], cast: null });
    // serat halus menyilang, seperti foil gosok
    const hatch = el('g', { opacity: 0.22 }, g);
    for (let x = -EH; x < EW; x += 9) el('path', { d: `M${x},${EH}L${x + EH * 0.9},0`, stroke: R() < 0.5 ? GOLD.hi : GOLD.mid, 'stroke-width': 1.2 }, hatch);
    hatch.setAttribute('clip-path', 'none');
    const cp = F.uid('fc');
    const clip = el('clipPath', { id: cp }, g);
    el('path', { d }, clip);
    hatch.setAttribute('clip-path', `url(#${cp})`);
    // kamboja timbul di tengah + kilau
    mark(g, EW / 2 + 2, EH / 2 + 3, 3.6, GOLD.dark, 0.35);
    mark(g, EW / 2, EH / 2, 3.6, GOLD.hi, 0.45);
    for (let i = 0; i < 14; i++) twinkle(g, 40 + R() * (EW - 80), 34 + R() * (EH - 68), 5 + R() * 9, '#fffbe8', 0.5 + R() * 0.4);
    el('path', { d: rrect(22, 22, EW - 44, EH - 44, 14), fill: 'none', stroke: GOLD.dark, 'stroke-width': 2, 'stroke-opacity': 0.4, 'stroke-dasharray': '10 8' }, g);
  }

  /* ───────────── amplop: lapisan dalam, saku depan, tutup ───────────── */
  const AW = 520, AH = 360;
  const BLUSH = ['#d98f86', '#f2c3b9', '#fde3da'];
  function envBack(g, R) {
    const d = rrect(10, 10, AW - 20, AH - 20, 14);
    shape(g, d, [0, 0, AW, AH], BLUSH, R, { n: 70, width: [10, 24], cast: 'castBig' });
    // lapisan dalam: biru malam berkawung emas
    const lin = `M24,22H${AW - 24}L${AW / 2},${AH * 0.62}Z`;
    shape(g, lin, [0, 0, AW, AH], [NIGHT.dark, NIGHT.base, NIGHT.light], R, { n: 40, width: [8, 18] });
    el('path', { d: lin, fill: kawung(g, GOLD.light, 34, 1.2), opacity: 0.35 }, g);
  }
  function envFront(g, R) {
    const d = `M10,24Q10,10 24,10L${AW / 2},${AH * 0.6}L${AW - 24},10Q${AW - 10},10 ${AW - 10},24V${AH - 24}Q${AW - 10},${AH - 10} ${AW - 24},${AH - 10}H24Q10,${AH - 10} 10,${AH - 24}Z`;
    shape(g, d, [0, 0, AW, AH], BLUSH, R, { n: 90, width: [10, 24], dir: [1, 0.1] });
    el('path', { d, fill: kawung(g, '#b0605a', 40, 1), opacity: 0.08 }, g);
    // lipatan saku: dua sisi + bawah
    el('path', { d: `M14,${AH - 14}L${AW / 2 - 6},${AH * 0.56}M${AW - 14},${AH - 14}L${AW / 2 + 6},${AH * 0.56}`, stroke: '#a8605a', 'stroke-width': 2.4, 'stroke-opacity': 0.45 }, g);
    el('path', { d: `M24,12L${AW / 2},${AH * 0.6}L${AW - 24},12`, fill: 'none', stroke: '#fff4ee', 'stroke-width': 2.2, 'stroke-opacity': 0.7 }, g);
    el('path', { d, fill: linGrad(g, [[0, '#fff', 0.18], [0.5, '#fff', 0], [1, '#5a2018', 0.16]], 0, 0, AW, AH) }, g);
  }
  function envFlap(g, R) {
    const d = `M10,10H${AW - 10}Q${AW - 6},14 ${AW - 16},22L${AW / 2 + 14},${AH * 0.64 - 4}Q${AW / 2},${AH * 0.64 + 6} ${AW / 2 - 14},${AH * 0.64 - 4}L16,22Q6,14 10,10Z`;
    shape(g, d, [0, 0, AW, AH * 0.66], BLUSH, R, { n: 70, width: [10, 22], cast: 'cast' });
    el('path', { d, fill: linGrad(g, [[0, '#fff', 0.2], [1, '#5a2018', 0.14]], 0, 0, AW, AH * 0.66) }, g);
    // segel lilin emas-merah dengan kamboja
    const sx = AW / 2, sy = AH * 0.56;
    const seal = el('g', { filter: 'url(#cast)' }, g);
    let sd = '';
    for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI * 2, r = 40 + (i % 2 ? 3 : -2) + (R() - 0.5) * 3; sd += `${i ? 'L' : 'M'}${sx + Math.cos(a) * r},${sy + Math.sin(a) * r}`; }
    shape(seal, sd + 'Z', [sx - 44, sy - 44, 88, 88], [ROSE.dark, ROSE.mid, ROSE.base], R, { n: 26, width: [5, 10], len: [10, 30] });
    el('circle', { cx: sx, cy: sy, r: 28, fill: 'none', stroke: ROSE.dark, 'stroke-width': 3, 'stroke-opacity': 0.6 }, seal);
    mark(seal, sx, sy, 1.25, GOLD.light, 0.95, 10);
    el('ellipse', { cx: sx - 14, cy: sy - 16, rx: 10, ry: 5, fill: '#fff', opacity: 0.35, transform: `rotate(-30 ${sx - 14} ${sy - 16})` }, seal);
  }

  /* ───────────── roda kecil yang selalu jujur ───────────── */
  const RW = 460;
  function wheel(g, R) {
    const c = RW / 2, r = 196, n = 8;
    const cols = [GOLD, ROSE, { dark: TEAL.dark, base: TEAL.base, light: TEAL.light }, { dark: CREAM.dark, base: CREAM.base, light: CREAM.hi }];
    const wg = el('g', { filter: 'url(#castBig)' }, g);
    gold(wg, circ(c, c, r + 24), [c - r - 24, c - r - 24, (r + 24) * 2, (r + 24) * 2], R, { n: 60, cast: null });
    for (let i = 0; i < n; i++) {
      const a0 = ((i - 0.5) / n) * Math.PI * 2 - Math.PI / 2, a1 = ((i + 0.5) / n) * Math.PI * 2 - Math.PI / 2;
      const d = `M${c},${c}L${c + Math.cos(a0) * r},${c + Math.sin(a0) * r}A${r},${r} 0 0 1 ${c + Math.cos(a1) * r},${c + Math.sin(a1) * r}Z`;
      const col = i === 0 ? GOLD : cols[1 + ((i - 1) % 3)];
      const am = (a0 + a1) / 2;
      painted(wg, d, {
        base: i === 0 ? linGrad(g, GOLD_STOPS, c - 60, c - r, c + 60, c) : col.base, n: 40, R, filter: 'impastoFine',
        stroke: () => {
          const t = 0.15 + R() * 0.85, aa = a0 + R() * (a1 - a0);
          const x = c + Math.cos(aa) * r * t, y = c + Math.sin(aa) * r * t, L = 20 + R() * 50;
          return { d: `M${x},${y}l${Math.cos(am) * L},${Math.sin(am) * L}`, color: jitter(mix(col.base, R() < 0.5 ? col.dark : col.light, R() * 0.6), 5, R), width: 6 + R() * 10, opacity: 0.4 + R() * 0.4 };
        },
      });
      el('path', { d: `M${c},${c}L${c + Math.cos(a0) * r},${c + Math.sin(a0) * r}`, stroke: GOLD.dark, 'stroke-width': 3, 'stroke-opacity': 0.7 }, wg);
      // tanda kecil di tiap juring; juring pemenang dapat bintang emas besar
      const mx = c + Math.cos(am) * r * 0.68, my = c + Math.sin(am) * r * 0.68;
      if (i === 0) {
        el('path', { d: starPath(mx, my - 4, 34, 15), fill: ROSE.mid, stroke: '#fff4d6', 'stroke-width': 3, filter: 'url(#cast)' }, wg);
      } else if (i % 2) mark(wg, mx, my, 1.3, i % 4 === 1 ? '#fff4e0' : NIGHT.base, 0.8);
      else el('circle', { cx: mx, cy: my, r: 9, fill: '#fff4e0', opacity: 0.75 }, wg);
    }
    // lampu kecil di lingkar emas
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const x = c + Math.cos(a) * (r + 12), y = c + Math.sin(a) * (r + 12);
      el('circle', { cx: x, cy: y, r: 6.5, fill: radGrad(g, [[0, '#fffdf0'], [1, '#f6c75e']], x - 2, y - 2, 8) }, wg);
    }
    el('circle', { cx: c, cy: c, r: r + 0.5, fill: 'none', stroke: GOLD.dark, 'stroke-width': 3, 'stroke-opacity': 0.6 }, wg);
    // poros
    gold(g, circ(c, c, 38), [c - 38, c - 38, 76, 76], R, { n: 20 });
    mark(g, c, c, 1.3, GOLD.dark, 0.8);
    el('rect', { x: 0, y: 0, width: RW, height: RW, fill: radGrad(g, [[0, '#fff', 0.18], [0.5, '#fff', 0], [1, '#fff', 0]], c - 90, c - 110, 260) }, g);
  }

  /* ───────────── pita & simpul (kartu yang diikat) ───────────── */
  const RED = { dark: '#6e1c30', base: '#b3304a', light: '#e0647a', hi: '#ffb3bd' };
  function bow(g, R) {
    const st = { stops: [[0, RED.dark], [0.35, RED.base], [0.8, RED.light], [1, RED.base]], shade: RED.dark, light: RED.hi };
    // ekor pita
    for (const s of [-1, 1]) {
      const d = `M${s * 6},0C${s * 30},70 ${s * 20},150 ${s * 58},250L${s * 36},238L${s * 30},266C${s * -6},160 ${s * 6},70 ${s * -12},6Z`;
      shape(g, d, [-70, 0, 140, 270], [RED.dark, RED.base, RED.light], R, { n: 40, dir: [s * 0.2, 1], width: [6, 12], len: [20, 60], cast: 'cast' });
      el('path', { d: `M${s * 2},6C${s * 24},80 ${s * 14},160 ${s * 46},244`, fill: 'none', stroke: GOLD.light, 'stroke-width': 2.4, 'stroke-opacity': 0.75 }, g);
    }
    // dua lengkung simpul
    for (const s of [-1, 1]) {
      petal(g, { len: 120, w: 96, round: 0.9, skew: 0.1 * s, R, n: 40, side: s * 0.6, veins: 3, ...st, transform: `rotate(${s * 72})` });
    }
    // simpul tengah
    shape(g, rrect(-22, -24, 44, 48, 14), [-22, -24, 44, 48], [RED.dark, RED.base, RED.light], R, { n: 16, dir: [0, 1], width: [5, 9], len: [10, 30], cast: 'cast' });
    el('path', { d: 'M-12,-18Q-16,0 -12,18', stroke: RED.hi, 'stroke-width': 2.4, 'stroke-opacity': 0.6, fill: 'none' }, g);
  }

  /* ───────────── piala kamboja emas ───────────── */
  function trophy(g, R) {
    // alas kayu gelap dengan plakat emas
    shape(g, rrect(-104, 300, 208, 86, 10), [-104, 300, 208, 86], ['#2a1409', '#4e2812', '#7a4424'], R, { n: 40, width: [6, 14], cast: 'castBig' });
    el('path', { d: 'M-104,312H104', stroke: '#9a5e34', 'stroke-width': 3, 'stroke-opacity': 0.6 }, g);
    gold(g, rrect(-62, 326, 124, 40, 6), [-62, 326, 124, 40], R, { n: 16 });
    for (const y of [340, 352]) el('path', { d: `M-40,${y}H40`, stroke: GOLD.dark, 'stroke-width': 2.4, 'stroke-opacity': 0.5, 'stroke-linecap': 'round' }, g);
    gold(g, rrect(-74, 280, 148, 26, 8), [-74, 280, 148, 26], R, { n: 16 });
    // tangkai: melebar ke bawah, ada cincin di tengah
    gold(g, 'M-20,120C-16,170 -14,220 -40,282H40C14,220 16,170 20,120Z', [-40, 120, 80, 162], R, { n: 30, dir: [0.1, 1] });
    gold(g, rrect(-30, 196, 60, 18, 8), [-30, 196, 60, 18], R, { n: 10 });
    // dua daun emas
    const gst = { dark: GOLD.dark, mid: GOLD.base, light: GOLD.hi };
    leaf(g, { len: 150, w: 64, ...gst, R, n: 30, transform: 'translate(-6 150) rotate(-58)', curve: -0.2 });
    leaf(g, { len: 140, w: 60, ...gst, R, n: 30, transform: 'translate(6 156) rotate(56)', curve: 0.2, side: -1 });
    // kamboja emas mekar
    const fl = el('g', { transform: 'translate(0 40)' }, g);
    const st = { stops: [[0, GOLD.dark], [0.28, GOLD.mid], [0.62, GOLD.base], [1, GOLD.light]], shade: GOLD.deep, light: GOLD.hi };
    for (let i = 0; i < 5; i++) petal(fl, { len: 124, w: 100, round: 0.9, skew: 0.16, R, n: 50, side: 0.8, veins: 2, ...st, transform: `rotate(${i * 72 + 8})` });
    el('circle', { r: 18, fill: GOLD.dark, opacity: 0.55, filter: 'url(#soft)' }, fl);
    el('circle', { r: 9, fill: GOLD.hi, opacity: 0.9 }, fl);
    for (let i = 0; i < 8; i++) twinkle(g, (R() - 0.5) * 220, -60 + R() * 200, 6 + R() * 8, '#fffbe8', 0.6 + R() * 0.4);
  }

  /* ───────────── si peletup konfeti (mini-game) ───────────── */
  function popper(g, R) {
    // tali & rumbai di ujung bawah
    el('path', { d: 'M0,246Q14,270 4,296', fill: 'none', stroke: GOLD.mid, 'stroke-width': 4, 'stroke-linecap': 'round' }, g);
    for (let i = 0; i < 7; i++) el('path', { d: `M4,294l${(i - 3) * 4},${26 + R() * 8}`, stroke: ROSE.base, 'stroke-width': 3.4, 'stroke-linecap': 'round' }, g);
    // badan kerucut bergaris
    const body = 'M-88,0C-60,90 -22,190 -8,246Q0,256 8,246C22,190 60,90 88,0Z';
    const p = painted(g, body, {
      base: linGrad(g, [[0, ROSE.hi], [0.5, ROSE.light], [1, ROSE.mid]], -88, 0, 88, 250), n: 60, R, filter: 'impastoFine', cast: 'castBig',
      stroke: () => { const x = -88 + R() * 176, y = R() * 250, L = 20 + R() * 50; return { d: `M${x},${y}l${L * 0.3},${L}`, color: jitter(mix(ROSE.light, R() < 0.5 ? ROSE.mid : ROSE.hi, R() * 0.6), 5, R), width: 6 + R() * 10, opacity: 0.4 + R() * 0.4 }; },
    });
    for (let k = -3; k < 6; k++) {
      const y = 18 + k * 36;
      el('path', { d: `M-120,${y + 40}L120,${y - 10}`, stroke: k % 2 ? GOLD.light : '#fff4e6', 'stroke-width': 13, 'stroke-opacity': 0.85 }, p.inner);
    }
    el('path', { d: body, fill: linGrad(g, [[0, '#fff', 0.25], [0.45, '#fff', 0], [1, '#5a1830', 0.3]], -88, 0, 88, 0) }, p.inner);
    // bibir emas + mulut gelap + konfeti mengintip
    el('ellipse', { cx: 0, cy: 0, rx: 92, ry: 26, fill: NIGHT.dark }, g);
    const cc = [GOLD.light, ROSE.light, '#9fd8c8', '#fff4e6', GOLD.base];
    for (let i = 0; i < 16; i++) {
      const x = (R() - 0.5) * 140, y = -6 - R() * 26;
      el('rect', { x: x - 6, y: y - 3, width: 12, height: 6, rx: 1.5, fill: cc[i % cc.length], transform: `rotate(${R() * 180} ${x} ${y})` }, g);
    }
    gold(g, 'M-94,0A94,28 0 0 0 94,0A94,28 0 0 0 -94,0ZM-82,0A82,20 0 0 1 82,0A82,20 0 0 1 -82,0Z', [-94, -28, 188, 56], R, { n: 20, cast: null });
  }

  /* ───────────── sprite ───────────── */
  const scaled = (name, w, h, seed, draw, k = 0.5) => { F.sprites[name] = { w: Math.round(w * k), h: Math.round(h * k), viewBox: `0 0 ${w} ${h}`, seed, draw }; };

  F.sprites['bg-rekap'] = { w: 520, h: 1000, viewBox: `0 0 ${W} ${H}`, seed: 711, draw(svg, R) { backdrop(svg, R); } };
  scaled('rekap-kartu', CW, CH, 712, (svg, R) => cardFace(svg, R), 0.55);
  scaled('rekap-punggung', CW, CH, 713, (svg, R) => cardFace(svg, R, { night: true }), 0.42);
  scaled('rekap-roset', 240, 300, 714, (svg, R) => rosette(el('g', { transform: 'translate(120 112)' }, svg), R), 0.62);
  scaled('rekap-emas', EW, EH, 715, (svg, R) => foil(svg, R), 0.5);
  scaled('rekap-amplop-isi', AW, AH, 716, (svg, R) => envBack(svg, R), 0.52);
  scaled('rekap-amplop', AW, AH, 717, (svg, R) => envFront(svg, R), 0.52);
  scaled('rekap-amplop-tutup', AW, Math.round(AH * 0.7), 718, (svg, R) => envFlap(svg, R), 0.52);
  scaled('rekap-roda', RW, RW, 719, (svg, R) => wheel(svg, R), 0.46);
  scaled('rekap-pita', 300, 400, 720, (svg, R) => bow(el('g', { transform: 'translate(150 120)' }, svg), R), 0.7);
  scaled('rekap-piala', 300, 520, 721, (svg, R) => trophy(el('g', { transform: 'translate(150 120)' }, svg), R), 0.55);
  scaled('game-rekap-peletup', 260, 380, 722, (svg, R) => popper(el('g', { transform: 'translate(130 52)' }, svg), R), 0.8);

  F.sprites['cover-rekap'] = { w: 480, h: 600, seed: 730, draw(svg, R) {
    backdrop(el('g', { transform: 'translate(0 -120) scale(0.6154)' }, svg), R);
    // tumpukan kartu dikipas
    cardFace(el('g', { transform: 'translate(70 150) rotate(-12) scale(0.42)' }, svg), R, { night: true });
    cardFace(el('g', { transform: 'translate(236 120) rotate(9) scale(0.42)' }, svg), R, { night: true });
    const front = el('g', { transform: 'translate(118 104) rotate(-2) scale(0.44)' }, svg);
    el('rect', { x: 20, y: 30, width: CW - 40, height: CH - 40, rx: 30, fill: '#000', opacity: 0.4, filter: 'url(#softer)' }, front);
    cardFace(front, R);
    // pengganti tulisan di kartu sampul: roset, garis-garis, kamboja
    rosette(el('g', { transform: `translate(${CW / 2} 330) scale(1.5)` }, front), R);
    for (const [y, half, o] of [[620, 200, 0.55], [670, 150, 0.4], [760, 110, 0.3]]) el('path', { d: `M${CW / 2 - half},${y}H${CW / 2 + half}`, stroke: '#6a4a2a', 'stroke-width': 12, 'stroke-opacity': o, 'stroke-linecap': 'round' }, front);
    mark(front, CW / 2, 840, 2.4, GOLD.mid, 0.8);
    // kamboja di sudut kartu
    F.flora.flowers.kambojaPink(el('g', { transform: 'translate(124 128) rotate(-18)' }, svg), R, 0.3);
    leaf(svg, { len: 90, w: 38, ...F.flora.GREEN[1], R, transform: 'translate(112 140) rotate(-120)' });
    F.flora.flowers.kamboja(el('g', { transform: 'translate(98 154) rotate(30)' }, svg), R, 0.22);
    // piala & peletup di depan
    trophy(el('g', { transform: 'translate(392 400) rotate(6) scale(0.5)' }, svg), R);
    popper(el('g', { transform: 'translate(70 470) rotate(-28) scale(0.46)' }, svg), R);
    const cc = [GOLD.light, ROSE.light, '#9fd8c8', '#fff4e6', GOLD.base];
    for (let i = 0; i < 40; i++) {
      const x = R() * 480, y = R() * 360, w = 6 + R() * 6;
      el('rect', { x, y, width: w, height: w * 0.5, rx: 1, fill: cc[i % cc.length], opacity: 0.85, transform: `rotate(${R() * 180} ${x} ${y})` }, svg);
    }
  } };
})();
