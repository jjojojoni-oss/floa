'use client';

import { type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject, useEffect, useMemo, useRef, useState } from 'react';
import { Confetti, Finale, Hint, Sprite, Stage, TapCue, cx, haptic, sfx, useArtReady, useTimers } from '../kit';
import type { TemplateProps } from '../types';
import { fmt, useLocale } from '@/i18n/client';
import { PopperGame } from './Game';
import { LOCALE_TAG, type RekapText, TEXT } from './i18n';
import { meta } from './meta';
import s from './style.module.css';

const BACKDROP = '/art/bg-rekap.webp';
const ART = [
  'bg-rekap',
  'rekap-kartu',
  'rekap-punggung',
  'rekap-roset',
  'rekap-emas',
  'rekap-amplop-isi',
  'rekap-amplop',
  'rekap-amplop-tutup',
  'rekap-roda',
  'rekap-pita',
  'rekap-piala',
  'bunga-kamboja',
  'bunga-kamboja-pink',
  'daun-2',
  'daun-4',
];

/* ───────────── tanggal ───────────── */

const DAY = 86_400_000;
function parseDate(v?: string | null): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((v ?? '').trim());
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dt = new Date(y, mo - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === mo - 1 && dt.getDate() === d ? dt : null;
}
const dayNo = (d: Date) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY);
/** tahun yang direkap: Januari & Februari masih merekap tahun lalu */
const recapYear = (now: Date) => (now.getMonth() < 2 ? now.getFullYear() - 1 : now.getFullYear());

type Days = { year: number; total: number; first: boolean; start: Date };
/** hari bareng di tahun rekap (dari tanggal jadian atau 1 Januari, sampai hari ini atau 31 Desember) + total sejak jadian */
function countDays(date: string | undefined, now: Date, year: number): Days | null {
  const start = parseDate(date);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!start || start > today) return null;
  const jan1 = new Date(year, 0, 1);
  const dec31 = new Date(year, 11, 31);
  const end = today < dec31 ? today : dec31;
  const from = start > jan1 ? start : jan1;
  if (from > end) return null;
  return { year: dayNo(end) - dayNo(from) + 1, total: dayNo(today) - dayNo(start) + 1, first: start >= jan1, start };
}

/* ───────────── kartu-kartu ───────────── */

type Item =
  | { kind: 'cover' }
  | { kind: 'stats' }
  | { kind: 'award'; cat: number; note: string; photo: string | null; nth: number }
  | { kind: 'gag' }
  | { kind: 'wow' }
  | { kind: 'letter' };

/** kertas tiap penghargaan diberi rona sendiri (dikalikan ke kertas krem) */
const TINTS = ['#fff6e2', '#ffe0d8', '#e3efd9', '#fff0c2', '#f9dde6'];

/** lama sebuah kartu yang sudah terbuka tampil sebelum lanjut sendiri (ms); 0 = menunggu ketukan */
function autoMs(it: Item) {
  if (it.kind === 'stats') return 9500;
  if (it.kind === 'award') return 8000 + it.note.length * 45 + (it.photo ? 1500 : 0);
  if (it.kind === 'gag') return 9000;
  if (it.kind === 'wow') return 11000;
  return 0;
}

function useReduce() {
  const r = useRef(false);
  useEffect(() => {
    r.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);
  return r;
}

/** angka yang menghitung naik; `run` diganti untuk menghitung ulang */
function useCount(target: number, run: number, ms = 1500) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setV(target);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / ms);
      setV(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, run, ms]);
  return v;
}

/** Hiasan emas: kamboja kecil diapit dua sulur. */
function Ornament({ className }: { className?: string }) {
  return (
    <svg className={cx(s.orn, className)} viewBox="0 0 200 36" aria-hidden>
      <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
        <path d="M80,19H34c-9,0 -13,-4 -13,-9c0,-4 3,-6 6,-6c3,0 5,2 5,4.5" />
        <path d="M120,19h46c9,0 13,-4 13,-9c0,-4 -3,-6 -6,-6c-3,0 -5,2 -5,4.5" />
        <path d="M74,25H46M126,25h28" opacity="0.55" />
      </g>
      <g transform="translate(100 20)" fill="currentColor">
        {[0, 72, 144, 216, 288].map((a) => (
          <path key={a} d="M0,0C5.2,-4.5 5.6,-11.2 0,-13.8C-5.6,-11.2 -5.2,-4.5 0,0Z" transform={`rotate(${a})`} />
        ))}
      </g>
      <circle cx="100" cy="20" r="2.3" fill="#fff6dc" />
    </svg>
  );
}

export default function Rekap(props: TemplateProps) {
  const [run, setRun] = useState(0);
  return (
    <Stage {...meta.palette} backdrop={BACKDROP}>
      <Scene key={run} {...props} onReplay={() => setRun((v) => v + 1)} />
    </Stage>
  );
}

function Scene({ data, mode, onReplay }: TemplateProps & { onReplay: () => void }) {
  const locale = useLocale();
  const t = TEXT[locale];
  const later = useTimers();
  const ready = useArtReady(ART);
  const reduce = useReduce();

  const to = data.to.trim() || t.you;
  const from = data.from.trim();
  const names = from ? `${to} & ${from}` : to;
  const [now] = useState(() => new Date());
  const year = recapYear(now);
  const days = useMemo(() => countDays(data.date, now, year), [data.date, now, year]);

  /** penghargaan: catatan ke-k berpasangan dengan foto ke-k (dipasangkan dulu, baru yang kosong dibuang) */
  const items = useMemo<Item[]>(() => {
    const awards: Item[] = [];
    for (let k = 0; k < 5; k++) {
      const note = (data.notes[k] ?? '').trim();
      if (note) awards.push({ kind: 'award', cat: k, note, photo: data.photos[k] || null, nth: 0 });
    }
    if (!awards.length) awards.push({ kind: 'award', cat: 0, note: t.emptyNote, photo: data.photos[0] || null, nth: 0 });
    awards.forEach((a, i) => {
      if (a.kind === 'award') a.nth = i + 1;
    });
    return [{ kind: 'cover' }, { kind: 'stats' }, ...awards, { kind: 'gag' }, { kind: 'wow' }, { kind: 'letter' }];
  }, [data.notes, data.photos, t.emptyNote]);
  const awardCount = items.filter((it) => it.kind === 'award').length;
  const photoCount = data.photos.filter(Boolean).length;

  const [idx, setIdx] = useState(0);
  const [dir, setDir] = useState(1);
  const [done, setDone] = useState<Record<number, true>>({});
  const [paused, setPaused] = useState(false);
  const [poke, setPoke] = useState(0);
  const [game, setGame] = useState<'off' | 'on' | 'done'>('off');
  const [finale, setFinale] = useState(false);
  const [burst, setBurst] = useState(0);
  const cueRef = useRef<HTMLElement | null>(null);
  const rightRef = useRef<HTMLButtonElement>(null);

  const it = items[idx];
  const isDone = (i: number) => items[i].kind === 'cover' || items[i].kind === 'stats' || !!done[i];
  const cur = isDone(idx);
  const markDone = (i: number) => setDone((d) => (d[i] ? d : { ...d, [i]: true }));

  // foto pemenang disiapkan dari awal
  useEffect(() => {
    data.photos.forEach((src) => {
      if (!src) return;
      const img = new Image();
      img.src = src;
    });
  }, [data.photos]);

  const go = (to: number) => {
    if (to < 0 || to >= items.length) return;
    setDir(to > idx ? 1 : -1);
    setIdx(to);
    setPaused(false);
    sfx.tap();
    haptic(8);
  };
  const forward = () => {
    if (finale || game === 'on') return;
    if (!cur) {
      // ketukan di kartu yang belum dibuka = cara cepat membukanya
      setPoke((p) => p + 1);
      return;
    }
    if (it.kind === 'wow' && game === 'off') {
      setGame('on');
      sfx.pop();
      return;
    }
    go(idx + 1);
  };
  const back = () => {
    if (finale || game === 'on' || idx === 0) return;
    // dari surat kembali ke penghargaan utama (mini-game tidak diulang)
    go(idx - 1);
  };
  const fwdRef = useRef(forward);
  fwdRef.current = forward;
  const backRef = useRef(back);
  backRef.current = back;

  /* ── lanjut sendiri seperti cerita: hanya kartu yang sudah terbuka, dijeda saat layar ditahan ── */
  const auto = autoMs(it);
  const active = auto > 0 && cur && !paused && game !== 'on' && !finale;
  const remain = useRef(0);
  const since = useRef(0);
  useEffect(() => {
    remain.current = autoMs(items[idx]);
  }, [idx, items]);
  useEffect(() => {
    if (!active) return;
    since.current = performance.now();
    const id = setTimeout(() => fwdRef.current(), remain.current);
    return () => {
      clearTimeout(id);
      remain.current = Math.max(500, remain.current - (performance.now() - since.current));
    };
  }, [active, idx]);

  // papan ketik: panah kanan/kiri
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') fwdRef.current();
      else if (e.key === 'ArrowLeft') backRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // fokus mengikuti kartu (pengguna papan ketik / pembaca layar); tidak di pratinjau editor
  useEffect(() => {
    if (mode === 'preview' || finale || game === 'on') return;
    const id = setTimeout(() => rightRef.current?.focus({ preventScroll: true }), 500);
    return () => clearTimeout(id);
  }, [idx, mode, finale, game]);

  /* ── tahan = jeda, ketuk = navigasi ── */
  const holdT = useRef<ReturnType<typeof setTimeout> | null>(null);
  const held = useRef(false);
  const navDown = () => {
    held.current = false;
    if (holdT.current) clearTimeout(holdT.current);
    holdT.current = setTimeout(() => {
      held.current = true;
      setPaused(true);
      haptic(6);
    }, 340);
  };
  const navUp = () => {
    if (holdT.current) clearTimeout(holdT.current);
    if (held.current) setPaused(false);
  };
  useEffect(() => () => void (holdT.current && clearTimeout(holdT.current)), []);
  const navClick = (side: 'l' | 'r') => {
    if (held.current) {
      held.current = false;
      return;
    }
    if (side === 'r' || idx === 0) forward();
    else back();
  };

  const finishCard = (i: number) => markDone(i);

  const gameDone = () => {
    setGame('done');
    const letter = items.length - 1;
    setDir(1);
    setIdx(letter);
    setPaused(false);
  };

  const openLetter = () => {
    markDone(items.length - 1);
    later(() => {
      sfx.chime();
      setFinale(true);
    }, reduce.current ? 250 : 1300);
  };

  /* ── isi kartu ── */
  let body;
  let hint: string | null = null;
  if (it.kind === 'cover') {
    hint = t.hintStart;
    body = <Cover t={t} year={year} names={names} />;
  } else if (it.kind === 'stats') {
    body = <Stats t={t} locale={locale} days={days} moments={awardCount} photos={photoCount} song={data.music?.title?.trim() || ''} />;
  } else if (it.kind === 'award') {
    const c = t.cats[it.cat];
    if (!cur) hint = c.hint;
    body = (
      <Award
        key={idx}
        t={t}
        it={it}
        total={awardCount}
        revealed={cur}
        poke={poke}
        cueRef={cueRef}
        reduce={reduce}
        onDone={() => finishCard(idx)}
      />
    );
  } else if (it.kind === 'gag') {
    if (!cur) hint = t.hintGag;
    body = <Gag key={idx} t={t} to={to} other={from || t.me} revealed={cur} poke={poke} cueRef={cueRef} reduce={reduce} onDone={() => finishCard(idx)} />;
  } else if (it.kind === 'wow') {
    if (!cur) hint = t.hintDrum;
    body = (
      <Wow
        key={idx}
        t={t}
        to={to}
        year={year}
        title={data.title.trim() || t.wowNoTitle}
        revealed={cur}
        poke={poke}
        cueRef={cueRef}
        reduce={reduce}
        onBurst={() => setBurst((b) => b + 1)}
        onDone={() => finishCard(idx)}
      />
    );
  } else {
    if (!cur) hint = t.hintLetter;
    body = <Letter key={idx} t={t} from={from} poke={poke} cueRef={cueRef} reduce={reduce} opened={cur} onOpen={openLetter} />;
  }

  const night = it.kind === 'wow';
  const tint = it.kind === 'award' ? TINTS[it.cat] : it.kind === 'stats' ? '#e8eefc' : it.kind === 'gag' ? '#ffe9cf' : null;
  const firstAward = items.findIndex((x) => x.kind === 'award');
  const playing = game === 'on';

  return (
    <div className={cx(s.wrap, ready && s.ready, finale && s.over, paused && s.isPaused, playing && s.gaming)}>
      <div className={s.top}>
        <div className={s.segs} aria-hidden>
          {items.map((x, i) => (
            <i key={i} className={cx(i < idx && s.segFull, i === idx && s.segNow, i === idx && !cur && s.segWait)}>
              {i === idx && cur && auto > 0 ? <b key={idx} style={{ '--dur': `${auto}ms`, animationPlayState: active ? 'running' : 'paused' } as CSSProperties} /> : null}
              {i === idx && cur && auto === 0 ? <b className={s.segDone} /> : null}
            </i>
          ))}
        </div>
        <div className={s.head}>
          <span>{fmt(t.head, { y: year })}</span>
          {paused ? <em className={s.pausedTag}>{t.paused}</em> : null}
        </div>
      </div>

      <div className={s.deck}>
        <span className={cx(s.stack, s.stackA)} aria-hidden>
          <Sprite name="rekap-punggung" className={s.fill} />
        </span>
        <span className={cx(s.stack, s.stackB)} aria-hidden>
          <Sprite name="rekap-punggung" className={s.fill} />
        </span>
        <div key={idx} className={cx(s.card, dir > 0 ? s.inR : s.inL, night && s.night, it.kind === 'cover' && s.isCover)} aria-live="polite">
          <Sprite name={night ? 'rekap-punggung' : 'rekap-kartu'} className={s.paperArt} />
          {tint ? <span className={s.tint} style={{ background: tint }} aria-hidden /> : null}
          {!playing && !finale ? (
            <>
              <button type="button" className={cx(s.nav, s.navL)} aria-label={t.prevLabel} tabIndex={idx === 0 ? -1 : 0} onPointerDown={navDown} onPointerUp={navUp} onPointerCancel={navUp} onPointerLeave={navUp} onContextMenu={(e) => e.preventDefault()} onClick={() => navClick('l')} />
              <button ref={rightRef} type="button" className={cx(s.nav, s.navR)} aria-label={t.nextLabel} onPointerDown={navDown} onPointerUp={navUp} onPointerCancel={navUp} onPointerLeave={navUp} onContextMenu={(e) => e.preventDefault()} onClick={() => navClick('r')} />
            </>
          ) : null}
          <div className={s.body}>{body}</div>
        </div>
      </div>

      {!playing && !finale && ready ? (
        hint ? (
          <Hint key={`h${idx}`}>{hint}</Hint>
        ) : it.kind === 'stats' ? (
          <Hint key="hNav">{t.hintNav}</Hint>
        ) : idx === firstAward && cur ? (
          <Hint key="hHold">{t.hintHold}</Hint>
        ) : null
      ) : null}

      {!playing && !finale && ready ? (
        it.kind === 'cover' ? (
          <TapCue key="cueCover" target={rightRef} at={{ x: 0.6, y: 0.82 }} delay={2600} />
        ) : !cur && it.kind !== 'stats' ? (
          <TapCue key={`cue${idx}`} target={cueRef} kind={it.kind === 'award' && it.cat === 4 ? 'drag' : 'tap'} dir={{ x: 0, y: 3 }} delay={2600} />
        ) : null
      ) : null}

      <Confetti burst={burst} count={130} origin={{ x: 0.5, y: 0.5 }} colors={['#f2b84b', '#fff3da', '#ef8b98', '#ffd98a', '#9fd8c8', '#ffffff']} />

      {playing ? <PopperGame t={t.game} onDone={gameDone} /> : null}

      {finale ? (
        <Finale
          data={data}
          mode={mode}
          eyebrow={t.finale}
          flower="bunga-kamboja"
          theme={{ backdrop: BACKDROP, ink: '#fdf3df', paper: '#fffaf0', paperInk: '#2a2440' }}
          onReplay={onReplay}
        />
      ) : null}
    </div>
  );
}

/* ───────────────────────── sampul ───────────────────────── */

function Cover({ t, year, names }: { t: RekapText; year: number; names: string }) {
  return (
    <div className={s.cover}>
      <span className={s.corsage} aria-hidden>
        <Sprite name="daun-2" className={s.csLeaf1} />
        <Sprite name="daun-4" className={s.csLeaf2} />
        <Sprite name="bunga-kamboja-pink" className={s.csFlower} />
        <Sprite name="bunga-kamboja" className={s.csFlower2} />
      </span>
      <Sprite name="rekap-roset" className={s.coverRoset} />
      <span className={s.eyebrow}>{t.coverEyebrow}</span>
      <h1 className={s.coverTitle}>
        {t.coverRekap} <b>{year}</b>
      </h1>
      <Ornament />
      <span className={s.small}>{t.coverFor}</span>
      <em className={cx(s.coverNames, names.length > 18 && s.long, names.length > 30 && s.xl)}>{names}</em>
      <div className={s.ticket}>
        {t.ticket.map(([k, v]) => (
          <div key={k}>
            <span>{k}</span>
            <b>{v}</b>
          </div>
        ))}
      </div>
      <span className={s.coverStart}>{t.coverStart}</span>
    </div>
  );
}

/* ───────────────────────── angka ───────────────────────── */

function Stats({ t, locale, days, moments, photos, song }: { t: RekapText; locale: 'id' | 'ms' | 'en'; days: Days | null; moments: number; photos: number; song: string }) {
  const run = 0;
  const nf = useMemo(() => new Intl.NumberFormat(LOCALE_TAG[locale]), [locale]);
  const big = useCount(days ? days.year : 365, run, 1700);
  const m = useCount(moments, run, 900);
  const p = useCount(photos, run, 900);
  const dateStr = days ? new Intl.DateTimeFormat(LOCALE_TAG[locale], { day: 'numeric', month: 'long', year: 'numeric' }).format(days.start) : '';
  return (
    <div className={s.stats}>
      <span className={s.eyebrow}>{t.statsEyebrow}</span>
      <h2 className={s.cardTitle}>{t.statsTitle}</h2>
      <div className={s.bigStat}>
        <b className={s.bigNum}>{nf.format(big)}</b>
        <span className={s.bigLabel}>{days ? t.daysYear : t.noDate}</span>
        <span className={s.bigSub}>{days ? (days.first ? t.daysFirst : fmt(t.daysTotal, { n: nf.format(days.total), date: dateStr })) : t.noDateSub}</span>
      </div>
      <div className={s.tiles}>
        <div>
          <b>{m}</b>
          <span>{t.tMoments}</span>
        </div>
        <div>
          <b>{p}</b>
          <span>{photos ? t.tPhotos : t.tPhotos0}</span>
        </div>
        <div>
          <b>1</b>
          <span>{t.tFav}</span>
        </div>
      </div>
      {song ? (
        <div className={s.song}>
          <svg viewBox="0 0 24 24" aria-hidden>
            <path d="M9 17.5V5.5l11-2v12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="6.5" cy="17.5" r="2.6" fill="currentColor" />
            <circle cx="17.5" cy="15.5" r="2.6" fill="currentColor" />
          </svg>
          <span>
            <small>{t.song}</small>
            <b>{song}</b>
          </span>
        </div>
      ) : null}
    </div>
  );
}

/* ───────────────────────── penghargaan ───────────────────────── */

type AwardItem = Extract<Item, { kind: 'award' }>;
type Common = { t: RekapText; revealed: boolean; poke: number; cueRef: RefObject<HTMLElement | null>; reduce: RefObject<boolean>; onDone: () => void };

/** poke berubah setelah kartu dipasang = ketukan "lanjut" di kartu yang belum dibuka */
function usePoke(poke: number, fn: () => void) {
  const first = useRef(poke);
  const cb = useRef(fn);
  cb.current = fn;
  useEffect(() => {
    if (poke !== first.current) cb.current();
  }, [poke]);
}

function Winner({ t, note, photo, show }: { t: RekapText; note: string; photo: string | null; show: boolean }) {
  return (
    <div className={cx(s.winner, show && s.winShow, !photo && s.noPhoto)} aria-hidden={!show}>
      {photo ? (
        <span className={s.frame}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo} alt="" draggable={false} />
        </span>
      ) : (
        <span className={s.bloom} aria-hidden>
          <Sprite name="daun-2" className={s.bloomLeaf} />
          <Sprite name="bunga-kamboja-pink" className={s.bloomFlower} />
        </span>
      )}
      <span className={s.winLabel}>{t.winner}</span>
      <p className={cx(s.winNote, note.length > 46 && s.long)}>{note}</p>
    </div>
  );
}

function Award({ t, it, total, revealed, poke, cueRef, reduce, onDone }: Common & { it: AwardItem; total: number }) {
  const c = t.cats[it.cat];
  const [open, setOpen] = useState(revealed);
  /** panel emas mulai digosok: pemenangnya sudah ada di baliknya */
  const [peek, setPeek] = useState(false);
  const finish = () => {
    if (open) return;
    setOpen(true);
    onDone();
  };
  const props = { t, revealed, poke, cueRef, reduce, onDone: finish, label: c.label, cta: c.cta };
  return (
    <div className={s.award}>
      <header className={s.aHead}>
        <Sprite name="rekap-roset" className={s.roset} />
        <span className={s.eyebrow}>{fmt(t.awardOf, { i: it.nth, n: total })}</span>
        <h2 className={cx(s.cardTitle, c.name.length > 20 && s.long)}>{c.name}</h2>
        <p className={s.aLine}>{c.line}</p>
      </header>
      <div className={s.zone}>
        <Winner t={t} note={it.note} photo={it.photo} show={open || peek} />
        {it.cat === 0 ? <Scratch {...props} onPeek={() => setPeek(true)} /> : it.cat === 1 ? <EnvelopeAward {...props} /> : it.cat === 2 ? <Wheel {...props} /> : it.cat === 3 ? <Flip {...props} /> : <Ribbon {...props} />}
      </div>
    </div>
  );
}

type Inter = Common & { label: string; cta: string };

/* 1 · panel emas yang digosok */
function Scratch({ revealed, poke, cueRef, reduce, onDone, label, cta, onPeek }: Inter & { onPeek: () => void }) {
  const later = useTimers();
  const [state, setState] = useState<'idle' | 'rub' | 'clear' | 'gone'>(revealed ? 'gone' : 'idle');
  const cv = useRef<HTMLCanvasElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const drag = useRef<{ x: number; y: number; moved: boolean; id: number } | null>(null);
  const moved = useRef(false);
  const strokes = useRef(0);
  const lastSound = useRef(0);

  useEffect(() => {
    if (!revealed) cueRef.current = btn.current;
  }, [revealed, cueRef]);

  // foil emas dilukis ke kanvas (menutup seperti "cover")
  useEffect(() => {
    if (revealed) return;
    const c = cv.current;
    if (!c) return;
    const r = c.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = Math.max(1, Math.round(r.width * dpr));
    c.height = Math.max(1, Math.round(r.height * dpr));
    const g = c.getContext('2d', { willReadFrequently: true });
    if (!g) return;
    const gr = g.createLinearGradient(0, 0, c.width, c.height);
    gr.addColorStop(0, '#f6d77c');
    gr.addColorStop(0.4, '#fff3c4');
    gr.addColorStop(0.7, '#e0aa3e');
    gr.addColorStop(1, '#b47f22');
    g.fillStyle = gr;
    g.fillRect(0, 0, c.width, c.height);
    const img = new Image();
    img.src = '/art/rekap-emas.webp';
    img.onload = () => {
      if (strokes.current) return;
      const k = Math.max(c.width / img.width, c.height / img.height);
      const w = img.width * k;
      const h = img.height * k;
      g.drawImage(img, (c.width - w) / 2, (c.height - h) / 2, w, h);
    };
  }, [revealed]);

  const reveal = () => {
    if (state === 'clear' || state === 'gone') return;
    setState('clear');
    sfx.chime();
    haptic(20);
    later(() => setState('gone'), reduce.current ? 50 : 650);
    onDone();
  };
  usePoke(poke, reveal);

  const scratch = (x0: number, y0: number, x1: number, y1: number) => {
    const c = cv.current;
    const g = c?.getContext('2d');
    if (!c || !g) return;
    const r = c.getBoundingClientRect();
    const k = c.width / r.width;
    g.globalCompositeOperation = 'destination-out';
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.lineWidth = Math.max(26, r.width * 0.15) * k;
    g.beginPath();
    g.moveTo((x0 - r.left) * k, (y0 - r.top) * k);
    g.lineTo((x1 - r.left) * k + 0.1, (y1 - r.top) * k);
    g.stroke();
    strokes.current += 1;
    const now = performance.now();
    if (now - lastSound.current > 140) {
      lastSound.current = now;
      sfx.pencil();
      haptic(4);
    }
    if (strokes.current % 6 === 0) checkCleared();
  };
  const checkCleared = () => {
    const c = cv.current;
    const g = c?.getContext('2d');
    if (!c || !g || !c.width) return;
    const d = g.getImageData(0, 0, c.width, c.height).data;
    let clear = 0;
    let all = 0;
    const step = Math.max(4, Math.floor(c.width / 28));
    for (let y = step / 2; y < c.height; y += step) {
      for (let x = step / 2; x < c.width; x += step) {
        all += 1;
        if (d[(Math.floor(y) * c.width + Math.floor(x)) * 4 + 3] < 40) clear += 1;
      }
    }
    if (all && clear / all > 0.48) reveal();
  };

  if (state === 'gone') return null;
  return (
    <button
      ref={btn}
      type="button"
      className={cx(s.scratch, state === 'clear' && s.scratchGone)}
      aria-label={label}
      onPointerDown={(e) => {
        if (e.button > 0) return;
        moved.current = false;
        drag.current = { x: e.clientX, y: e.clientY, moved: false, id: e.pointerId };
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          /* pointer sudah tidak aktif */
        }
      }}
      onPointerMove={(e: ReactPointerEvent<HTMLButtonElement>) => {
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return;
        d.moved = true;
        moved.current = true;
        if (state === 'idle') {
          setState('rub');
          onPeek();
        }
        scratch(d.x, d.y, e.clientX, e.clientY);
        d.x = e.clientX;
        d.y = e.clientY;
      }}
      onPointerUp={() => {
        if (drag.current?.moved) checkCleared();
        drag.current = null;
      }}
      onPointerCancel={() => {
        drag.current = null;
      }}
      onClick={() => {
        // ketukan biasa (tanpa menggosok) langsung membuka panelnya
        if (!moved.current) reveal();
        moved.current = false;
      }}
    >
      <canvas ref={cv} className={s.foil} aria-hidden />
      <span className={cx(s.scratchCta, state !== 'idle' && s.ctaGone)} aria-hidden>
        <svg viewBox="0 0 24 24">
          <path d="M4 15c3-1 5-5 8-6s4 3 7 1M5 19c3-1 6-4 9-4s3 2 5 1" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        {cta}
      </span>
    </button>
  );
}

/** amplop tiga lapis; `stage`: closed → open (tutup terangkat) → slip (kertas naik) */
function Envelope({ stage, className, children }: { stage: 'closed' | 'open' | 'slip' | 'out'; className?: string; children?: ReactNode }) {
  return (
    <span className={cx(s.env, s[`env_${stage}`], className)} aria-hidden>
      <Sprite name="rekap-amplop-isi" className={s.envBack} />
      <span className={s.slip}>{children}</span>
      <Sprite name="rekap-amplop" className={s.envFront} />
      <span className={s.flap}>
        <Sprite name="rekap-amplop-tutup" className={s.fill} />
      </span>
    </span>
  );
}

/* 2 · amplop "dan pemenangnya adalah…" */
function EnvelopeAward({ t, revealed, poke, cueRef, reduce, onDone, label }: Inter) {
  const later = useTimers();
  const [stage, setStage] = useState<'closed' | 'open' | 'slip' | 'out' | 'gone'>(revealed ? 'gone' : 'closed');
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!revealed) cueRef.current = btn.current;
  }, [revealed, cueRef]);
  const open = () => {
    if (stage !== 'closed') return;
    setStage('open');
    sfx.rustle();
    haptic(14);
    const q = reduce.current ? 0.25 : 1;
    later(() => {
      setStage('slip');
      sfx.whoosh();
    }, 520 * q);
    later(() => setStage('out'), 2000 * q);
    later(() => {
      setStage('gone');
      sfx.chime();
      onDone();
    }, 2450 * q);
  };
  usePoke(poke, open);
  if (stage === 'gone') return null;
  return (
    <button ref={btn} type="button" className={cx(s.envBtn, stage === 'out' && s.envAway)} aria-label={label} onClick={open}>
      <Envelope stage={stage}>
        <span className={s.slipText}>{t.envelopeSlip}</span>
      </Envelope>
    </button>
  );
}

/* 3 · roda kecil yang selalu mendarat di jawaban yang benar */
function Wheel({ t, revealed, poke, cueRef, reduce, onDone, label, cta }: Inter) {
  const later = useTimers();
  const [stage, setStage] = useState<'idle' | 'spin' | 'landed' | 'gone'>(revealed ? 'gone' : 'idle');
  const [rot, setRot] = useState(0);
  const [tick, setTick] = useState<string | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!revealed) cueRef.current = btn.current;
  }, [revealed, cueRef]);
  const spin = () => {
    if (stage !== 'idle') return;
    const fast = reduce.current;
    setStage('spin');
    setRot(360 * (fast ? 1 : 5));
    sfx.whoosh();
    haptic(16);
    if (!fast) {
      t.decoys.forEach((d, i) => {
        later(() => {
          setTick(d);
          sfx.tap();
        }, 250 + i * 720);
      });
    }
    later(() => {
      setStage('landed');
      setTick(t.landed);
      sfx.chime();
      haptic(20);
    }, fast ? 700 : 3500);
    later(() => {
      setStage('gone');
      onDone();
    }, fast ? 1500 : 4700);
  };
  usePoke(poke, spin);
  if (stage === 'gone') return null;
  return (
    <div className={s.wheelBox}>
      <button ref={btn} type="button" className={cx(s.wheel, stage === 'idle' && s.wheelIdle)} aria-label={label} onClick={spin}>
        <span className={s.wheelSpin} style={{ transform: `rotate(${rot}deg)`, transitionDuration: reduce.current ? '0.6s' : '3.3s' }}>
          <Sprite name="rekap-roda" className={s.fill} />
        </span>
        <svg className={s.pointer} viewBox="0 0 40 46" aria-hidden>
          <path d="M20,44L4,10A16,16 0 1 1 36,10Z" fill="#c5304a" stroke="#fff3da" strokeWidth="3" strokeLinejoin="round" />
          <circle cx="20" cy="14" r="5" fill="#fff3da" />
        </svg>
      </button>
      <p className={cx(s.ticker, stage === 'landed' && s.tickerWin)} role="status">
        {tick ?? cta}
      </p>
    </div>
  );
}

/* 4 · kartu yang dibalik */
function Flip({ revealed, poke, cueRef, reduce, onDone, label, cta }: Inter) {
  const later = useTimers();
  const [stage, setStage] = useState<'idle' | 'turn' | 'gone'>(revealed ? 'gone' : 'idle');
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!revealed) cueRef.current = btn.current;
  }, [revealed, cueRef]);
  const flip = () => {
    if (stage !== 'idle') return;
    setStage('turn');
    sfx.whoosh();
    haptic(14);
    later(() => {
      setStage('gone');
      sfx.boing();
      onDone();
    }, reduce.current ? 120 : 420);
  };
  usePoke(poke, flip);
  if (stage === 'gone') return null;
  return (
    <button ref={btn} type="button" className={cx(s.flip, stage === 'turn' && s.turning)} aria-label={label} onClick={flip}>
      <span className={s.flipCard}>
        <Sprite name="rekap-punggung" className={s.fill} />
        <span className={s.flipQ} aria-hidden>
          ?
        </span>
        <span className={s.giggle} aria-hidden>
          <i>hi</i>
          <i>hi</i>
          <i>hi</i>
        </span>
        <span className={s.flipCta}>{cta}</span>
      </span>
    </button>
  );
}

/* 5 · lipatan kertas berpita: tarik pitanya ke bawah (atau ketuk) */
function Ribbon({ revealed, poke, cueRef, reduce, onDone, label, cta }: Inter) {
  const later = useTimers();
  const [stage, setStage] = useState<'tied' | 'untie' | 'open' | 'gone'>(revealed ? 'gone' : 'tied');
  const [pull, setPull] = useState(0);
  const btn = useRef<HTMLButtonElement>(null);
  const drag = useRef<{ y: number; id: number; h: number; moved: boolean } | null>(null);
  const moved = useRef(false);
  useEffect(() => {
    if (!revealed) cueRef.current = btn.current;
  }, [revealed, cueRef]);
  const untie = () => {
    if (stage !== 'tied') return;
    drag.current = null;
    setStage('untie');
    setPull(0);
    sfx.untie();
    haptic(18);
    const q = reduce.current ? 0.2 : 1;
    later(() => {
      setStage('open');
      sfx.rustle();
    }, 480 * q);
    later(() => {
      sfx.chime();
      onDone();
    }, 900 * q);
    later(() => setStage('gone'), 1500 * q);
  };
  usePoke(poke, untie);
  if (stage === 'gone') return null;
  return (
    <button
      ref={btn}
      type="button"
      className={cx(s.parcel, s[`p_${stage}`])}
      style={{ '--pull': pull } as CSSProperties}
      aria-label={label}
      onPointerDown={(e) => {
        if (e.button > 0 || stage !== 'tied') return;
        moved.current = false;
        drag.current = { y: e.clientY, id: e.pointerId, h: e.currentTarget.getBoundingClientRect().height || 1, moved: false };
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          /* pointer sudah tidak aktif */
        }
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        const dist = Math.max(0, e.clientY - d.y);
        if (dist > 6) {
          d.moved = true;
          moved.current = true;
        }
        const p = Math.min(1, dist / (d.h * 0.32));
        setPull(p);
        if (p >= 1) untie();
      }}
      onPointerUp={() => {
        const d = drag.current;
        drag.current = null;
        if (d?.moved && pull > 0.45) untie();
        else setPull(0);
      }}
      onPointerCancel={() => {
        drag.current = null;
        setPull(0);
      }}
      onClick={() => {
        if (!moved.current) untie();
        moved.current = false;
      }}
    >
      <span className={cx(s.half, s.halfL)} aria-hidden />
      <span className={cx(s.half, s.halfR)} aria-hidden />
      <span className={s.bandH} aria-hidden />
      <span className={s.bandV} aria-hidden />
      <span className={s.bow} aria-hidden>
        <Sprite name="rekap-pita" className={s.fill} />
      </span>
      <span className={s.pullTag} aria-hidden>
        {cta} ↓
      </span>
    </button>
  );
}

/* ───────────────────────── kategori lucu ───────────────────────── */

function Gag({ t, to, other, revealed, poke, cueRef, reduce, onDone }: Common & { to: string; other: string }) {
  const later = useTimers();
  const [res, setRes] = useState<'none' | 'to' | 'recount' | 'tie'>(revealed ? 'to' : 'none');
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!revealed) cueRef.current = first.current;
  }, [revealed, cueRef]);
  const choose = (w: 'to' | 'other') => {
    if (res !== 'none') return;
    haptic(14);
    if (w === 'to') {
      setRes('to');
      sfx.success();
      onDone();
    } else {
      setRes('recount');
      sfx.pencil();
      later(() => {
        setRes('tie');
        sfx.wahwah();
        later(() => sfx.chime(), 500);
        onDone();
      }, reduce.current ? 300 : 1500);
    }
  };
  usePoke(poke, () => choose('to'));
  const winTo = res === 'to' || res === 'tie';
  const winOther = res === 'tie';
  const nominee = (who: 'to' | 'other', name: string, ref?: RefObject<HTMLButtonElement | null>) => {
    const won = who === 'to' ? winTo : winOther;
    return (
      <button ref={ref} type="button" className={cx(s.nominee, won && s.won, res !== 'none' && res !== 'recount' && !won && s.lost)} onClick={() => choose(who)} disabled={res !== 'none'} aria-pressed={won}>
        <span className={s.nomLabel}>{who === 'to' ? '01' : '02'}</span>
        <b className={cx(s.nomName, name.length > 9 && s.long, name.length > 14 && s.xl)}>{name}</b>
        <span className={s.votes}>{who === 'to' ? t.gagVotes : res === 'tie' ? t.gagVotes : '3×'}</span>
        {won ? <Sprite name="rekap-roset" className={s.nomRoset} /> : null}
      </button>
    );
  };
  return (
    <div className={s.gag}>
      <span className={s.eyebrow}>{t.gagEyebrow}</span>
      <h2 className={cx(s.cardTitle, s.gagTitle)}>{t.gagTitle}</h2>
      <div className={cx(s.nominees, res !== 'none' && s.counted)}>
        {nominee('to', to, first)}
        <span className={s.vs} aria-hidden>
          vs
        </span>
        {nominee('other', other)}
      </div>
      <p key={res} className={s.gagLine} role="status">
        {res === 'none' ? t.gagPick : res === 'to' ? t.gagWinTo : res === 'recount' ? t.gagRecount : t.gagTie}
      </p>
    </div>
  );
}

/* ───────────────────────── penghargaan utama (wow) ───────────────────────── */

function Wow({ t, to, year, title, revealed, poke, cueRef, reduce, onDone, onBurst }: Common & { to: string; year: number; title: string; onBurst: () => void }) {
  const later = useTimers();
  const [stage, setStage] = useState<'idle' | 'roll' | 'reveal' | 'title'>(revealed ? 'title' : 'idle');
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!revealed) cueRef.current = btn.current;
  }, [revealed, cueRef]);
  const drum = () => {
    if (stage !== 'idle') return;
    const fast = reduce.current;
    setStage('roll');
    const roll = fast ? 500 : 2100;
    for (let ms = 0; ms < roll; ms += 85) later(() => sfx.tap(), ms);
    for (let ms = 0; ms < roll; ms += 260) later(() => haptic(6), ms);
    later(() => {
      setStage('reveal');
      sfx.success();
      haptic(40);
      onBurst();
      later(() => onBurst(), fast ? 0 : 900);
    }, roll);
    later(() => {
      setStage('title');
      sfx.chime();
      onDone();
    }, roll + (fast ? 400 : 2200));
  };
  usePoke(poke, drum);
  const lit = stage === 'reveal' || stage === 'title';
  return (
    <div className={cx(s.wow, s[`w_${stage}`])}>
      <span className={s.beams} aria-hidden>
        <i />
        <i />
      </span>
      <span className={s.eyebrow}>{t.wowEyebrow}</span>
      <h2 className={cx(s.cardTitle, s.wowTitle)}>{fmt(t.wowTitle, { y: year })}</h2>
      <div className={s.podium}>
        {lit ? (
          <span className={s.fireworks} aria-hidden>
            {[0, 1, 2].map((k) => (
              <span key={k} className={s.fw}>
                {Array.from({ length: 12 }, (_, i) => (
                  <i key={i} style={{ '--a': `${i * 30}deg` } as CSSProperties} />
                ))}
              </span>
            ))}
          </span>
        ) : null}
        <span className={s.spot} aria-hidden />
        <Sprite name="rekap-piala" className={s.trophy} />
        {!lit ? (
          <button ref={btn} type="button" className={cx(s.drum, stage === 'roll' && s.rolling)} aria-label={t.wowDrumLabel} onClick={drum} disabled={stage !== 'idle'}>
            <svg viewBox="0 0 64 52" aria-hidden>
              <path d="M10,6L26,20M54,6L38,20" stroke="#f6d77c" strokeWidth="3.4" strokeLinecap="round" />
              <circle cx="10" cy="6" r="3.6" fill="#fff3c4" />
              <circle cx="54" cy="6" r="3.6" fill="#fff3c4" />
              <path d="M8,24V40Q32,52 56,40V24" fill="#c5304a" stroke="#7a1a2e" strokeWidth="2" />
              <path d="M8,24L18,46M24,26L32,48M40,26L32,48M56,24L46,46" stroke="#f6d77c" strokeWidth="2" fill="none" />
              <ellipse cx="32" cy="24" rx="24" ry="7" fill="#fff6e2" stroke="#e0aa3e" strokeWidth="2.4" />
            </svg>
            <span>{stage === 'roll' ? t.wowRolling : t.wowDrum}</span>
          </button>
        ) : null}
      </div>
      <div className={s.wName} aria-hidden={!lit}>
        <span>{t.winner}</span>
        <b className={cx(to.length > 9 && s.long, to.length > 14 && s.xl)}>{to}</b>
      </div>
      <div className={s.wNext} aria-hidden={stage !== 'title'}>
        <span>{t.wowNext}</span>
        <p className={cx(title.length > 28 && s.long)}>{title}</p>
      </div>
    </div>
  );
}

/* ───────────────────────── surat ───────────────────────── */

function Letter({ t, from, poke, cueRef, reduce, opened, onOpen }: Omit<Common, 'revealed' | 'onDone'> & { from: string; opened: boolean; onOpen: () => void }) {
  const later = useTimers();
  const [stage, setStage] = useState<'closed' | 'open' | 'slip'>(opened ? 'slip' : 'closed');
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    cueRef.current = btn.current;
  }, [cueRef]);
  const open = () => {
    if (stage !== 'closed') return;
    setStage('open');
    sfx.rustle();
    haptic(16);
    later(() => setStage('slip'), reduce.current ? 100 : 500);
    onOpen();
  };
  usePoke(poke, open);
  return (
    <div className={s.letter}>
      <span className={s.eyebrow}>{t.letterEyebrow}</span>
      <h2 className={s.cardTitle}>{t.letterTitle}</h2>
      <p className={s.aLine}>{from ? fmt(t.letterFrom, { from }) : t.letterAnon}</p>
      <button ref={btn} type="button" className={s.letterBtn} aria-label={t.letterLabel} onClick={open}>
        <span className={s.letterSprig} aria-hidden>
          <Sprite name="daun-4" className={s.lsLeaf} />
          <Sprite name="bunga-kamboja" className={s.lsFlower} />
        </span>
        <Envelope stage={stage} className={s.envBig}>
          <span className={s.slipLines} />
        </Envelope>
      </button>
    </div>
  );
}
