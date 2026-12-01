'use client';

import { type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Confetti, Finale, Hint, Sprite, Stage, TapCue, cx, haptic, sfx, useArtReady, useTimers } from '../kit';
import type { TemplateProps } from '../types';
import { fmt, useLocale } from '@/i18n/client';
import { StubbornBow } from './Game';
import { type Kado12Text, TEXT } from './i18n';
import { meta } from './meta';
import s from './style.module.css';

const BACKDROP = '/art/bg-kado12.webp';
type Paper = 'merah' | 'hijau' | 'biru' | 'krem' | 'emas';
type Bow = 'merah' | 'emas' | 'toska';
const PAPERS: Paper[] = ['merah', 'hijau', 'biru', 'krem'];
const BOW_OF: Record<Paper, Bow> = { merah: 'emas', hijau: 'merah', biru: 'emas', krem: 'toska', emas: 'merah' };
const ART = [
  'bg-kado12',
  'kado12-dinding',
  'kado12-langit',
  'kado12-jendela',
  'kado12-kotak',
  'kado12-tutup',
  'kado12-tisu',
  'kado12-toples',
  'kado12-bohlam',
  ...PAPERS.map((p) => `kado12-kecil-${p}`),
  ...PAPERS.map((p) => `kado12-tutup-${p}`),
  'kado12-kecil-emas',
  'kado12-tutup-emas',
  'kado12-pita-merah',
  'kado12-pita-emas',
  'kado12-pita-toska',
];

/**
 * lid    → kotak besar tertutup di meja; tutupnya diangkat (seret ke atas, atau ketuk)
 * grid   → kotak-kotak kecil di dalamnya; tiap ketukan: kotak melompat keluar, terbuka (gaya bergiliran), kartunya
 *          muncul; ketuk lagi untuk menyimpannya kembali. Kotak ketiga adalah lelucon kotak-dalam-kotak.
 *          Tiap kotak yang disimpan menyalakan bohlam & polaroid di lampu hias.
 * gold   → kotak emas (bulan terakhir yang terisi): kamar meredup, hitung mundur 3-2-1, kembang api di jendela,
 *          kembang api lidi menyala, kartu emas berisi ucapan utama
 * game   → mini-game pita ngeyel
 * tissue → kotak kecil diangkat keluar, kertas tisu di dasar kotak diangkat (seret ke atas, atau ketuk)
 * letter → amplop di dasar kotak → surat
 */
type Phase = 'lid' | 'grid' | 'gold' | 'game' | 'tissue' | 'letter';
type Style = 'pop' | 'shake' | 'ribbon' | 'flip' | 'gag';
const STYLES: Style[] = ['pop', 'shake', 'gag', 'ribbon', 'flip', 'pop', 'shake', 'ribbon', 'flip', 'pop', 'shake'];

/** photo = foto milik kotak ini: foto ke-k untuk kotak ke-k (urut bulan yang terisi) */
type Box = { month: number; note: string; paper: Paper; gold: boolean; photo?: string };

/** kabel lampu hias: kurva kuadrat dalam satuan adegan (kanvas 780×1180) */
const WIRE = { x0: -30, y0: 40, x1: 390, y1: 200, x2: 810, y2: 40 };
const wireAt = (t: number) => {
  const u = 1 - t;
  return { x: u * u * WIRE.x0 + 2 * u * t * WIRE.x1 + t * t * WIRE.x2, y: u * u * WIRE.y0 + 2 * u * t * WIRE.y1 + t * t * WIRE.y2 };
};
const BULBS = Array.from({ length: 11 }, (_, i) => wireAt(0.03 + i * 0.094));
/** area lantai kotak besar tempat kotak kecil berjajar */
const GRID = { x: 142, y: 436, w: 496, h: 500 };

const u = (n: number) => `calc(var(--s) * ${Math.round(n * 10) / 10})`;
const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Kotak kecil: badan + tutup (+ pita). `lid`: on = tertutup, off = dilepas, lean = bersandar di belakang (sudah dibuka). */
function Gift({
  paper,
  lid = 'on',
  anim,
  keep,
  className,
  style,
  children,
}: {
  paper: Paper;
  lid?: 'on' | 'off';
  anim?: string;
  keep?: number | null;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}) {
  const lidEl = (
    <span className={s.gLid}>
      <Sprite name={`kado12-tutup-${paper}`} />
      <Sprite name={`kado12-pita-${BOW_OF[paper]}`} className={s.gBow} />
    </span>
  );
  return (
    <span className={cx(s.gift, anim, className)} style={style}>
      <Sprite name={`kado12-kecil-${paper}`} className={s.gBody} />
      {keep != null ? (
        <>
          {/* oleh-oleh menyembul dari kotak yang sudah dibuka: di depan bagian dalam, di belakang muka depan */}
          <Sprite name={`kado12-oleh-${keep + 1}`} className={s.gKeep} />
          <Sprite name={`kado12-kecil-${paper}`} className={s.gFront} />
        </>
      ) : null}
      {children}
      {lid === 'on' ? lidEl : null}
    </span>
  );
}

export default function Kado12(props: TemplateProps) {
  const [run, setRun] = useState(0);
  return (
    <Stage {...meta.palette} backdrop={BACKDROP}>
      <Scene key={run} {...props} onReplay={() => setRun((v) => v + 1)} />
    </Stage>
  );
}

/* ───────────────────────── kotak yang sedang dibuka ───────────────────────── */

function Reveal({
  box,
  style,
  fresh,
  t,
  hasNext,
  target,
  onSay,
  onDone,
}: {
  box: Box;
  style: Style;
  fresh: boolean;
  t: Kado12Text;
  hasNext: boolean;
  target: () => HTMLElement | null;
  onSay: (v: string) => void;
  onDone: (next: boolean) => void;
}) {
  const later = useTimers();
  /** in = melompat keluar, open = tutup terlepas, g1/g2 = kotak di dalam kotak, card = kartunya terbaca, out = kembali */
  const [st, setSt] = useState<'in' | 'open' | 'g1' | 'g2' | 'card' | 'out'>(fresh ? 'in' : 'card');
  const [armed, setArmed] = useState(!fresh);
  const [fly, setFly] = useState<{ x: number; y: number; k: number } | null>(null);
  const giftRef = useRef<HTMLSpanElement>(null);
  const cbs = useRef({ onSay, onDone });
  cbs.current = { onSay, onDone };
  const gag = fresh && style === 'gag';

  useEffect(() => {
    if (!fresh) return;
    const q = reduced();
    const lag = style === 'shake' || style === 'ribbon' ? 520 : 0;
    later(() => {
      setSt('open');
      if (style === 'shake') sfx.tug();
      else if (style === 'ribbon') sfx.untie();
      else sfx.pop();
      haptic(14);
    }, q ? 60 : 340);
    if (style === 'shake' || style === 'ribbon') later(() => sfx.pop(), q ? 80 : 340 + lag);
    later(() => {
      if (gag) {
        setSt('g1');
        sfx.boing();
        cbs.current.onSay(t.sayGag1);
      } else {
        setSt('card');
        sfx.note(box.month % 7);
      }
    }, q ? 140 : 900 + lag);
    later(() => setArmed(true), q ? 200 : gag ? 1100 + lag : 1200 + lag);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // kotak di dalam kotak: maju sendiri kalau tidak diketuk
  useEffect(() => {
    if (st !== 'g1' && st !== 'g2') return;
    const id = setTimeout(() => advance(), 2600);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [st]);

  const advance = () => {
    if (st === 'g1') {
      setSt('g2');
      sfx.pop();
      haptic(12);
      cbs.current.onSay(t.sayGag2);
    } else if (st === 'g2') {
      setSt('card');
      sfx.pop();
      later(() => sfx.chime(), 160);
      haptic(16);
      cbs.current.onSay(t.sayGag3);
      setArmed(false);
      later(() => setArmed(true), reduced() ? 150 : 900);
    }
  };

  const leave = (next: boolean) => {
    if (st === 'g1' || st === 'g2') return advance();
    if (st !== 'card' || !armed) return;
    const g = giftRef.current?.getBoundingClientRect();
    const tr = target()?.getBoundingClientRect();
    if (g && tr && !reduced()) setFly({ x: tr.left + tr.width / 2 - (g.left + g.width / 2), y: tr.top + tr.height / 2 - (g.top + g.height / 2), k: tr.width / g.width });
    setSt('out');
    sfx.whoosh();
    haptic(8);
    later(() => cbs.current.onDone(next), reduced() ? 60 : 420);
  };

  const lidState = st === 'in' ? 'on' : 'off';
  const anim = st === 'open' ? s[`op_${style === 'gag' ? 'pop' : style}`] : st === 'in' ? s.hop : undefined;
  const inner1 = PAPERS[(PAPERS.indexOf(box.paper) + 1) % PAPERS.length];
  const inner2 = PAPERS[(PAPERS.indexOf(box.paper) + 2) % PAPERS.length];
  const showCard = st === 'card' || st === 'out';

  return (
    <div
      className={cx(s.rv, s[`rv_${st}`])}
      style={fly ? ({ '--kx': `${fly.x}px`, '--ky': `${fly.y}px`, '--kk': fly.k } as CSSProperties) : undefined}
      onClick={() => leave(false)}
      role="dialog"
      aria-label={t.months[box.month]}
    >
      <span className={s.rvScrim} aria-hidden />
      <span ref={giftRef} className={s.rvGiftWrap}>
        <Gift paper={box.paper} lid={lidState} anim={anim} className={s.rvGift} />
      </span>
      {gag && (st === 'g1' || st === 'g2' || showCard) ? (
        <Gift paper={inner1} lid={st === 'g1' ? 'on' : 'off'} anim={st === 'g2' ? s.op_pop : st === 'g1' ? s.rise : undefined} className={cx(s.rvInner1, showCard && s.sink)} />
      ) : null}
      {gag && (st === 'g2' || showCard) ? (
        <Gift paper={inner2} lid={st === 'g2' ? 'on' : 'off'} anim={showCard ? s.op_pop : s.rise} className={cx(s.rvInner2, showCard && s.sink)} />
      ) : null}
      {(st === 'g1' || st === 'g2') && armed ? (
        <p className={s.rvTapInner} aria-hidden>
          {t.tapInner}
        </p>
      ) : null}

      {showCard ? (
        <div className={s.rvCard} role="status">
          {box.photo ? (
            <span className={s.cardPhoto}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={box.photo} alt="" draggable={false} />
            </span>
          ) : null}
          <span className={s.cardMonth}>{t.months[box.month]}</span>
          <p className={cx(s.cardNote, box.note.length > 42 && s.long)}>{box.note}</p>
          <Sprite name={`kado12-oleh-${box.month + 1}`} className={s.cardKeep} />
        </div>
      ) : null}

      <div className={cx(s.rvFoot, armed && st === 'card' && s.on)}>
        <p className={s.rvKeep}>{t.keep}</p>
        {hasNext ? (
          <button
            type="button"
            className={s.nextBtn}
            tabIndex={armed && st === 'card' ? 0 : -1}
            onClick={(e) => {
              e.stopPropagation();
              leave(true);
            }}
          >
            {t.next} <span aria-hidden>→</span>
          </button>
        ) : null}
      </div>
    </div>
  );
}

/* ───────────────────────── kembang api di jendela ───────────────────────── */

const BURSTS = [
  { x: 26, y: 36, c: '#ffd36e', d: 0, k: 1.2 },
  { x: 74, y: 30, c: '#ff8fa0', d: 0.35, k: 1 },
  { x: 50, y: 52, c: '#9be0d2', d: 0.7, k: 1.3 },
  { x: 14, y: 62, c: '#fff3c4', d: 1.05, k: 0.8 },
  { x: 86, y: 58, c: '#ffb26b', d: 1.4, k: 0.9 },
  { x: 40, y: 20, c: '#c8b4ff', d: 1.75, k: 1 },
  { x: 62, y: 16, c: '#ffd36e', d: 2.1, k: 0.85 },
  { x: 32, y: 66, c: '#ff8fa0', d: 2.35, k: 1.1 },
];
function Fireworks() {
  return (
    <div className={s.fw} aria-hidden>
      {BURSTS.map((b, i) => (
        <span key={i} className={s.burst} style={{ left: `${b.x}%`, top: `${b.y}%`, '--c': b.c, '--k': b.k, animationDelay: `${b.d}s` } as CSSProperties}>
          {Array.from({ length: 12 }, (_, k) => (
            <i key={k} style={{ '--a': `${k * 30}deg`, animationDelay: `${b.d}s` } as CSSProperties} />
          ))}
        </span>
      ))}
    </div>
  );
}

/* ───────────────────────── adegan ───────────────────────── */

type Drag = { id: number; y0: number; moved: boolean; dy: number };

function Scene({ data, mode, onReplay }: TemplateProps & { onReplay: () => void }) {
  const t = TEXT[useLocale()];
  const later = useTimers();
  const ready = useArtReady(ART);

  const to = data.to.trim() || t.you;
  const from = data.from.trim();

  /** kotak ke-k = bulan dengan catatan (catatan ke-i = bulan ke-i; bulan kosong dilewati). Yang terakhir = emas. */
  const boxes = useMemo<Box[]>(() => {
    const out: Box[] = [];
    data.notes.slice(0, 12).forEach((n, month) => {
      const note = (n ?? '').trim();
      if (note) out.push({ month, note, paper: PAPERS[out.length % PAPERS.length], gold: false, photo: data.photos[out.length] || undefined });
    });
    if (!out.length) out.push({ month: 11, note: t.emptyNote, paper: 'emas', gold: true, photo: data.photos[0] || undefined });
    const last = out[out.length - 1];
    last.gold = true;
    last.paper = 'emas';
    return out;
  }, [data.notes, data.photos, t.emptyNote]);
  const n = boxes.length;
  const regular = n - 1;
  const goldBox = boxes[n - 1];
  const title = data.title.trim() || fmt(t.goldFallback, { to });

  /** polaroid di kabel lampu = foto milik kotak-kotaknya; tiap polaroid menyala setelah kotaknya dibuka */
  const pics = useMemo(() => {
    const all = boxes.map((b, k) => ({ src: b.photo ?? '', cap: b.note, k })).filter((p) => p.src);
    // kabelnya muat enam polaroid: kalau fotonya lebih banyak, diambil merata dari awal sampai akhir tahun
    return all.length <= 6 ? all : Array.from({ length: 6 }, (_, i) => all[Math.round((i * (all.length - 1)) / 5)]);
  }, [boxes]);

  /** tata letak kotak kecil di lantai kotak besar, dalam satuan adegan */
  const layout = useMemo(() => {
    const cols = n <= 1 ? 1 : n === 2 ? 2 : n <= 4 ? 2 : n <= 6 ? 3 : n <= 9 ? 3 : 3;
    const rows = Math.ceil(n / cols);
    const cw = GRID.w / cols;
    const ch = GRID.h / rows;
    const size = Math.min(cw * 0.98, ch * 1.22, 236);
    return boxes.map((_, k) => {
      const r = Math.floor(k / cols);
      const inRow = Math.min(cols, n - r * cols);
      const c = k % cols;
      const x = GRID.x + (GRID.w - inRow * cw) / 2 + c * cw;
      const y = GRID.y + r * ch;
      return { x, y, w: cw, h: ch, size, gx: (cw - size) / 2, gy: ch / 2 - size * 0.56, row: r };
    });
  }, [boxes, n]);

  const [phase, setPhase] = useState<Phase>('lid');
  const [lid, setLid] = useState<'on' | 'fly' | 'gone'>('on');
  const [lift, setLift] = useState(0);
  const [opened, setOpened] = useState<boolean[]>(() => boxes.map(() => false));
  const [view, setView] = useState<{ k: number; fresh: boolean; style: Style } | null>(null);
  const [say, setSay] = useState<string | null>(null);
  const [wiggle, setWiggle] = useState<number | null>(null);
  /** kotak emas: 0 diam, 1..3 hitung mundur, 4 meledak, 5 kartu */
  const [gold, setGold] = useState(0);
  const [night, setNight] = useState(false);
  const [spark, setSpark] = useState(false);
  const [game, setGame] = useState<'off' | 'on' | 'done'>('off');
  const [tissue, setTissue] = useState<'on' | 'lift' | 'gone'>('on');
  const [tlift, setTlift] = useState(0);
  const [finale, setFinale] = useState(false);
  const [burst, setBurst] = useState(0);
  const [zoom, setZoom] = useState<number | null>(null);
  const [darkTap, setDarkTap] = useState<number | null>(null);
  /** kotak emas diketuk sebelum waktunya: berapa kali (untuk petunjuk yang jelas & jalan keluar), dan dorongan ke kotak lain */
  const [lockTaps, setLockTaps] = useState(0);
  const [nudge, setNudge] = useState(0);

  const phaseRef = useRef<Phase>('lid');
  const seq = useRef(0);
  const lidRef = useRef<HTMLButtonElement>(null);
  const tissueRef = useRef<HTMLButtonElement>(null);
  const envRef = useRef<HTMLButtonElement>(null);
  const goldCta = useRef<HTMLButtonElement>(null);
  const firstRef = useRef<HTMLButtonElement | null>(null);
  const goldRef = useRef<HTMLButtonElement | null>(null);
  const slots = useRef<(HTMLButtonElement | null)[]>([]);
  const gifts = useRef<(HTMLSpanElement | null)[]>([]);
  const drag = useRef<Drag | null>(null);
  const tdrag = useRef<Drag | null>(null);

  const go = (p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  };
  const q = (ms: number, fast: number) => (reduced() ? fast : ms);

  const openCount = opened.filter((v, k) => v && k < regular).length;
  const allRegular = openCount >= regular;
  const litBulbs = phase === 'lid' ? 0 : gold >= 4 || phase === 'game' || phase === 'tissue' || phase === 'letter' ? BULBS.length : Math.round((BULBS.length * openCount) / Math.max(1, n));
  const allLit = gold >= 4 || phase === 'game' || phase === 'tissue' || phase === 'letter';
  const picLit = (i: number) => allLit || !!opened[pics[i]?.k ?? -1];

  // keepsake & lukisan berikutnya disiapkan selagi tutup diangkat
  useEffect(() => {
    const names = ['kado12-kartu', 'kado12-amplop', 'kado12-jepit', 'kado12-bintang', 'game-kado12-simpul', 'game-kado12-simpul-sisi', ...boxes.map((b) => `kado12-oleh-${b.month + 1}`)];
    names.forEach((nm) => {
      const img = new Image();
      img.src = `/art/${nm}.webp`;
    });
    boxes.forEach((b) => {
      if (!b.photo) return;
      const img = new Image();
      img.src = b.photo;
    });
  }, [boxes]);

  useEffect(() => {
    if (mode === 'preview' || gold !== 5) return;
    const id = setTimeout(() => goldCta.current?.focus({ preventScroll: true }), 700);
    return () => clearTimeout(id);
  }, [gold, mode]);

  /* ── 1. tutup kotak besar ── */
  const openLid = () => {
    if (phaseRef.current !== 'lid' || lid !== 'on') return;
    drag.current = null;
    setLid('fly');
    sfx.whoosh();
    haptic(20);
    later(() => sfx.chime(), q(260, 30));
    later(() => {
      setLid('gone');
      setSay(n > 1 ? fmt(t.sayGrid, { n }) : t.sayGrid1);
      go('grid');
    }, q(700, 80));
  };
  const lidDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.button > 0 || lid !== 'on') return;
    drag.current = { id: e.pointerId, y0: e.clientY, moved: false, dy: 0 };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* pointer sudah tidak aktif */
    }
  };
  const lidMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dy = Math.min(0, e.clientY - d.y0);
    if (!d.moved && dy < -6) {
      d.moved = true;
      setSay(t.sayLidPull);
      sfx.rustle();
    }
    d.dy = dy;
    if (d.moved) setLift(dy);
    if (dy < -e.currentTarget.getBoundingClientRect().height * 0.42) openLid();
  };
  const lidUp = (e: ReactPointerEvent<HTMLButtonElement>, cancelled: boolean) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!cancelled && (!d.moved || d.dy < -36)) return openLid();
    setLift(0);
  };

  /* ── 2. kotak kecil ── */
  const tapBox = (k: number) => {
    if (phaseRef.current !== 'grid' || view) return;
    const b = boxes[k];
    if (b.gold) {
      if (!allRegular) {
        // Belum waktunya. Tulisan di kepala saja mudah terlewat (kesannya kotaknya rusak), jadi: petunjuk jelas di
        // bawah + kotak lain ikut melompat. Dan tidak pernah buntu: ketukan ketiga membukanya sekarang juga.
        const tries = lockTaps + 1;
        setLockTaps(tries);
        if (tries >= 3) {
          setSay(t.sayGiveIn);
          return startGold();
        }
        setSay(fmt(tries === 1 ? t.sayLocked : t.sayLocked2, { left: regular - openCount }));
        setNudge((v) => v + 1);
        sfx.bonk();
        haptic(10);
        setWiggle(null);
        later(() => setWiggle(k), 10);
        return;
      }
      return startGold();
    }
    setLockTaps(0);
    sfx.tap();
    haptic(10);
    if (opened[k]) return setView({ k, fresh: false, style: 'pop' });
    const style = regular >= 3 ? STYLES[seq.current % STYLES.length] : (['pop', 'shake', 'ribbon'] as Style[])[seq.current % 3];
    seq.current += 1;
    setView({ k, fresh: true, style });
  };
  const nextUnopened = (from: number, done: boolean[]) => {
    for (let i = 1; i <= regular; i++) {
      const k = (from + i) % regular;
      if (!done[k]) return k;
    }
    return -1;
  };
  const onRevealDone = (next: boolean) => {
    const v = view;
    setView(null);
    if (!v) return;
    if (!v.fresh) return;
    const done = opened.slice();
    done[v.k] = true;
    setOpened(done);
    sfx.pop();
    later(() => sfx.chime(), 140);
    const left = done.filter((x, k) => !x && k < regular).length;
    if (left === 0) {
      setSay(t.sayGoldReady);
      later(() => sfx.success(), q(300, 20));
      return;
    }
    setSay(fmt(t.sayOpen[(regular - left - 1) % t.sayOpen.length], { left: left + 1 }));
    if (next) {
      const k = nextUnopened(v.k, done);
      if (k >= 0)
        later(() => {
          const style = regular >= 3 ? STYLES[seq.current % STYLES.length] : (['pop', 'shake', 'ribbon'] as Style[])[seq.current % 3];
          seq.current += 1;
          setView({ k, fresh: true, style });
        }, q(460, 60));
    }
  };

  /* ── 3. kotak emas ── */
  const startGold = () => {
    if (phaseRef.current !== 'grid' || gold) return;
    go('gold');
    setGold(1);
    setNight(true);
    setSay(t.sayCount);
    sfx.note(0);
    haptic(12);
    later(() => {
      setSpark(true);
      sfx.crack();
    }, q(300, 20));
    later(() => {
      setGold(2);
      sfx.note(2);
      haptic(12);
    }, q(800, 60));
    later(() => {
      setGold(3);
      sfx.note(4);
      haptic(12);
    }, q(1600, 100));
    later(() => {
      setGold(4);
      setBurst((v) => v + 1);
      sfx.success();
      sfx.pop();
      haptic(36);
      setSay(fmt(t.sayGold, { to }));
      setOpened((o) => o.map(() => true));
    }, q(2400, 140));
    later(() => {
      setGold(5);
      sfx.chime();
    }, q(3300, 220));
  };
  const goldNext = () => {
    if (gold !== 5) return;
    sfx.tap();
    setGold(6);
    go('game');
    later(() => setGame('on'), q(450, 60));
  };
  const gameDone = () => {
    setGame('done');
    setNight(false);
    setSay(t.sayTissue);
    sfx.pop();
    go('tissue');
  };

  /* ── 4. kertas tisu → amplop ── */
  const liftTissue = () => {
    if (phaseRef.current !== 'tissue' || tissue !== 'on') return;
    tdrag.current = null;
    setTissue('lift');
    sfx.rustle();
    haptic(16);
    later(() => {
      setTissue('gone');
      setSay(t.sayLetter);
      sfx.chime();
      go('letter');
    }, q(760, 80));
  };
  const tDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.button > 0 || tissue !== 'on') return;
    tdrag.current = { id: e.pointerId, y0: e.clientY, moved: false, dy: 0 };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* pointer sudah tidak aktif */
    }
  };
  const tMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = tdrag.current;
    if (!d || d.id !== e.pointerId) return;
    const dy = Math.min(0, e.clientY - d.y0);
    if (!d.moved && dy < -6) {
      d.moved = true;
      sfx.rustle();
    }
    d.dy = dy;
    if (d.moved) setTlift(dy);
    if (dy < -e.currentTarget.getBoundingClientRect().height * 0.38) liftTissue();
  };
  const tUp = (e: ReactPointerEvent<HTMLButtonElement>, cancelled: boolean) => {
    const d = tdrag.current;
    if (!d || d.id !== e.pointerId) return;
    tdrag.current = null;
    if (!cancelled && (!d.moved || d.dy < -30)) return liftTissue();
    setTlift(0);
  };
  const read = () => {
    if (phaseRef.current !== 'letter' || finale) return;
    sfx.chime();
    haptic(15);
    setFinale(true);
  };

  /* ── foto di lampu hias ── */
  const tapPhoto = (i: number) => {
    if (view || gold) return;
    if (!picLit(i)) {
      setSay(t.sayDark);
      sfx.tug();
      setDarkTap(null);
      later(() => setDarkTap(i), 10);
      return;
    }
    sfx.tap();
    setZoom(i);
  };

  /* ── tampilan ── */
  const playing = game === 'on';
  const calm = ready && !view && !finale && !playing && zoom === null && (phase !== 'gold');
  const sayText = say ?? fmt(t.sayLid, { to });
  const goldIdx = n - 1;
  const firstIdx = opened.findIndex((v, k) => !v && k < regular);
  const cleared = phase === 'tissue' || phase === 'letter';
  const showPics = pics.length > 0;
  const hangers = showPics ? pics.map((_, i) => 0.13 + (0.74 * (i + 0.5)) / pics.length) : [0.24, 0.5, 0.76];

  return (
    <div className={cx(s.wrap, ready && s.ready, night && s.night, playing && s.gaming, finale && s.over)}>
      <span className={s.shade} aria-hidden />
      <div className={s.head}>
        <div className={s.eyebrow}>{t.eyebrow}</div>
        <p key={sayText} className={s.say} aria-live="polite">
          {sayText}
        </p>
      </div>

      <div className={s.scene}>
        <Sprite name="kado12-dinding" className={s.wall} decoding="sync" />
        <Sprite name="kado12-langit" className={s.sky} />
        {night ? <Fireworks /> : null}
        <Sprite name="kado12-jendela" className={s.window} />

        {/* lampu hias: kabel, bohlam, polaroid */}
        <svg className={s.wire} viewBox="0 0 780 260" preserveAspectRatio="none" aria-hidden>
          <path d={`M${WIRE.x0},${WIRE.y0}Q${WIRE.x1},${WIRE.y1} ${WIRE.x2},${WIRE.y2}`} />
        </svg>
        {BULBS.map((b, i) => (
          <span key={i} className={cx(s.bulb, i < litBulbs && s.lit)} style={{ left: u(b.x - 12), top: u(b.y - 3), '--i': i } as CSSProperties} aria-hidden>
            <i className={s.glowDot} />
            <Sprite name="kado12-bohlam" />
          </span>
        ))}
        {hangers.map((h, i) => {
          const p = wireAt(h);
          const rot = ((i * 37) % 11) - 5;
          return showPics ? (
            <button
              key={`p${i}`}
              type="button"
              className={cx(s.pol, picLit(i) && s.lit, darkTap === i && s.nope)}
              style={{ left: u(p.x - 38), top: u(p.y - 8), '--r': `${rot}deg` } as CSSProperties}
              onClick={() => tapPhoto(i)}
              aria-label={fmt(t.photoLabel, { k: i + 1 })}
              disabled={phase === 'lid'}
            >
              <span className={s.polFrame}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={pics[i].src} alt="" draggable={false} />
              </span>
              <Sprite name="kado12-jepit" className={s.peg} />
            </button>
          ) : (
            <span key={`st${i}`} className={cx(s.star, litBulbs > 0 && s.lit)} style={{ left: u(p.x - 24), top: u(p.y - 2), '--r': `${rot}deg` } as CSSProperties} aria-hidden>
              <Sprite name="kado12-bintang" />
            </span>
          );
        })}

        {/* kotak besar */}
        <Sprite name="kado12-kotak" className={s.box} decoding="sync" />
        <button
          ref={tissueRef}
          type="button"
          className={cx(s.tissue, tissue === 'lift' && s.tLift, tissue === 'gone' && s.tGone, tlift !== 0 && s.tDrag)}
          style={{ '--tl': `${tlift}px` } as CSSProperties}
          disabled={phase !== 'tissue' || tissue !== 'on'}
          tabIndex={phase === 'tissue' ? 0 : -1}
          aria-hidden={phase !== 'tissue'}
          aria-label={t.tissueLabel}
          onPointerDown={tDown}
          onPointerMove={tMove}
          onPointerUp={(e) => tUp(e, false)}
          onPointerCancel={(e) => tUp(e, true)}
          onClick={(e) => {
            if (e.detail === 0) liftTissue();
          }}
        >
          <Sprite name="kado12-tisu" />
        </button>
        {phase === 'letter' ? (
          <button ref={envRef} type="button" className={s.env} onClick={read} aria-label={t.letterLabel}>
            <Sprite name="kado12-amplop" />
            <span className={cx(s.envFor, to.length > 12 && s.long)}>{fmt(t.goldFor, { to })}</span>
          </button>
        ) : null}

        <div className={cx(s.grid, lid !== 'on' && s.gridIn, cleared && s.cleared)}>
          {boxes.map((b, k) => {
            const L = layout[k];
            const isOpen = opened[k];
            const isGold = b.gold;
            const glow = isGold && allRegular && phase === 'grid';
            const hidden = (view && view.k === k) || (isGold && gold >= 1);
            return (
              <button
                key={k}
                ref={(el) => {
                  slots.current[k] = el;
                  if (k === firstIdx) firstRef.current = el;
                  if (k === goldIdx) goldRef.current = el;
                }}
                type="button"
                className={cx(s.slot, isOpen && s.slotOpen, isGold && s.slotGold, glow && s.glow, wiggle === k && s.wiggle, nudge > 0 && !isOpen && !isGold && (nudge % 2 ? s.nudgeA : s.nudgeB))}
                style={{ left: u(L.x), top: u(L.y), width: u(L.w), height: u(L.h), zIndex: 3 + L.row, '--i': k } as CSSProperties}
                disabled={phase !== 'grid' || !!view}
                tabIndex={phase === 'grid' ? 0 : -1}
                aria-label={fmt(isGold ? t.goldLabel : isOpen ? t.boxOpenLabel : t.boxLabel, { m: t.months[b.month] })}
                onClick={() => tapBox(k)}
              >
                <span
                  ref={(el) => {
                    gifts.current[k] = el;
                  }}
                  className={cx(s.slotGift, hidden && s.away)}
                  style={{ left: u(L.gx), top: u(L.gy), width: u(L.size), height: u(L.size) }}
                >
                  <Gift paper={b.paper} lid={isOpen ? 'off' : 'on'} keep={isOpen && !isGold ? b.month : null} />
                  <span className={cx(s.tag, isGold && s.tagGold)}>{t.short[b.month]}</span>
                  {glow ? <span className={s.twinkle} aria-hidden /> : null}
                </span>
              </button>
            );
          })}
        </div>

        <Sprite name="kado12-kotak" className={s.boxFront} decoding="sync" />
        <div className={cx(s.plate, (to.length > 12 || from.length > 30) && s.long, to.length > 17 && s.xl)}>
          <b>{fmt(t.plateFor, { to })}</b>
          <span>{phase === 'lid' ? t.plateShake : fmt(t.plateCount, { k: Math.min(n, openCount + (gold >= 4 ? 1 : 0)), n })}</span>
        </div>

        <button
          ref={lidRef}
          type="button"
          className={cx(s.lid, lid === 'fly' && s.lidFly, lid === 'gone' && s.lidGone, lift !== 0 && s.lidDrag)}
          style={{ '--lift': `${lift}px` } as CSSProperties}
          disabled={lid !== 'on'}
          aria-hidden={lid !== 'on'}
          aria-label={t.lidLabel}
          onPointerDown={lidDown}
          onPointerMove={lidMove}
          onPointerUp={(e) => lidUp(e, false)}
          onPointerCancel={(e) => lidUp(e, true)}
          onClick={(e) => {
            if (e.detail === 0) openLid();
          }}
        >
          <Sprite name="kado12-tutup" decoding="sync" />
        </button>

        <span className={s.jar} aria-hidden>
          <Sprite name="kado12-toples" />
          {spark ? (
            <span className={s.spark}>
              {Array.from({ length: 10 }, (_, i) => (
                <i key={i} style={{ '--a': `${i * 36 + 8}deg`, '--d': `${(i % 5) * 0.09}s` } as CSSProperties} />
              ))}
            </span>
          ) : null}
        </span>
      </div>

      {/* kotak yang sedang dibuka */}
      {view ? (
        <Reveal
          key={`${view.k}${view.fresh ? 'f' : 'r'}`}
          box={boxes[view.k]}
          style={view.style}
          fresh={view.fresh}
          t={t}
          hasNext={view.fresh && opened.filter((v, k) => !v && k < regular && k !== view.k).length > 0}
          target={() => gifts.current[view.k] ?? null}
          onSay={setSay}
          onDone={onRevealDone}
        />
      ) : null}

      {/* kotak emas */}
      {gold >= 1 && gold <= 5 ? (
        <div className={cx(s.gw, s[`gw${gold}`])}>
          <span className={s.gwGlow} aria-hidden />
          {gold <= 3 ? (
            <b key={gold} className={s.count} aria-live="polite">
              {4 - gold}
            </b>
          ) : null}
          <span className={s.rays} aria-hidden>
            <i />
          </span>
          <Gift paper="emas" lid={gold >= 4 ? 'off' : 'on'} anim={gold === 4 ? s.op_pop : gold < 4 ? s.goldShake : undefined} className={s.gwGift} />
          {gold === 5 ? (
            <>
              {goldBox.photo ? (
                <span className={s.gPhoto} aria-hidden>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={goldBox.photo} alt="" draggable={false} />
                </span>
              ) : null}
              <div className={s.gCard} role="status">
                <Sprite name="kado12-kartu" className={s.gCardArt} />
                <div className={s.gCardBody}>
                  <span className={s.gEyebrow}>{fmt(t.goldEyebrow, { m: t.months[goldBox.month] })}</span>
                  {goldBox.note ? <p className={s.gNote}>{goldBox.note}</p> : null}
                  <b className={cx(s.gTitle, title.length > 24 && s.long, title.length > 33 && s.xl)}>{title}</b>
                  <span className={s.gRule} aria-hidden />
                  <em className={cx(s.gSign, to.length + from.length > 24 && s.long)}>
                    {fmt(t.goldFor, { to })}
                    {from ? ` · ${fmt(t.goldFrom, { from })}` : ''}
                  </em>
                </div>
              </div>
              <div className={s.foot}>
                <button ref={goldCta} type="button" className={s.cta} onClick={goldNext}>
                  {t.goldNext} <span aria-hidden>→</span>
                </button>
              </div>
              <TapCue key="cueGoldNext" target={goldCta} delay={4200} />
            </>
          ) : null}
        </div>
      ) : null}

      {/* foto diperbesar */}
      {zoom !== null && pics[zoom] ? (
        <div className={s.zoom} onClick={() => setZoom(null)} role="dialog" aria-label={fmt(t.photoLabel, { k: zoom + 1 })}>
          <figure className={s.zoomFig}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={pics[zoom].src} alt="" />
            {pics[zoom].cap ? <figcaption>{pics[zoom].cap}</figcaption> : null}
          </figure>
          <button type="button" className={s.zoomClose}>
            {t.close}
          </button>
        </div>
      ) : null}

      {calm && phase === 'lid' && lid === 'on' ? <Hint key="hLid">{t.hintLid}</Hint> : null}
      {calm && phase === 'grid' && !allRegular && lockTaps > 0 ? (
        <Hint key={`hLock${lockTaps}`}>{fmt(lockTaps >= 2 ? t.hintLocked2 : t.hintLocked, { left: regular - openCount })}</Hint>
      ) : calm && phase === 'grid' && openCount === 0 && regular > 0 ? (
        <Hint key="hBox">{t.hintBox}</Hint>
      ) : null}
      {calm && phase === 'grid' && allRegular ? <Hint key="hGold">{t.hintGold}</Hint> : null}
      {calm && phase === 'tissue' && tissue === 'on' ? <Hint key="hTissue">{t.hintTissue}</Hint> : null}
      {calm && phase === 'letter' ? <Hint key="hLetter">{t.hintLetter}</Hint> : null}

      {!calm ? null : phase === 'lid' ? (
        lid === 'on' ? <TapCue key="cueLid" target={lidRef} kind="drag" dir={{ x: 0, y: -5 }} at={{ x: 0.5, y: 0.55 }} delay={2400} /> : null
      ) : phase === 'grid' ? (
        allRegular ? <TapCue key="cueGold" target={goldRef} delay={2600} /> : openCount === 0 ? <TapCue key="cueBox" target={firstRef} delay={2600} /> : null
      ) : phase === 'tissue' ? (
        <TapCue key="cueTissue" target={tissueRef} kind="drag" dir={{ x: 0, y: -4 }} delay={2200} />
      ) : phase === 'letter' ? (
        <TapCue key="cueEnv" target={envRef} delay={2400} />
      ) : null}

      <Confetti burst={burst} count={120} origin={{ x: 0.5, y: 0.58 }} colors={['#c8453b', '#f6d77c', '#fffaf0', '#66b8ab', '#e0aa3e', '#ff9aa8']} />

      {playing ? <StubbornBow t={t.game} onDone={gameDone} /> : null}

      {finale ? (
        <Finale data={data} mode={mode} eyebrow={t.finale} flower="bunga-kamboja" theme={{ backdrop: BACKDROP, ink: '#2e1a14', paper: '#fffaf0', paperInk: '#3b2a22' }} onReplay={onReplay} />
      ) : null}
    </div>
  );
}
