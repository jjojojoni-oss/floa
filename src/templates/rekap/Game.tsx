'use client';

import { useRef, useState } from 'react';
import { Confetti, MiniGame, Sprite, TapCue, cx, haptic, sfx, useTimers } from '../kit';
import type { RekapText } from './i18n';
import g from './game.module.css';

type GameText = RekapText['game'];
type Mood = 'idle' | 'nervous' | 'oops' | 'pop';
const GOAL = 3;

/** Wajah si Peletup (viewBox sama dengan lukisannya, 260×380): menunggu, grogi berkeringat, malu, lalu lega. */
function Face({ mood }: { mood: Mood }) {
  const ink = '#3a1d2a';
  return (
    <svg className={g.face} viewBox="0 0 260 380" aria-hidden>
      {mood === 'pop' ? (
        <>
          <path d="M98,160q10,-11 20,0M142,160q10,-11 20,0" fill="none" stroke={ink} strokeWidth={5} strokeLinecap="round" />
          <path d="M112,176q18,24 36,0Z" fill={ink} stroke={ink} strokeWidth={4} strokeLinejoin="round" />
        </>
      ) : mood === 'nervous' ? (
        <>
          <circle cx={108} cy={160} r={10} fill="#fff" stroke={ink} strokeWidth={3.5} />
          <circle cx={152} cy={160} r={10} fill="#fff" stroke={ink} strokeWidth={3.5} />
          <circle cx={109} cy={162} r={4} fill={ink} />
          <circle cx={151} cy={162} r={4} fill={ink} />
          <path d="M114,186q4,-5 8,0t8,0t8,0t8,0" fill="none" stroke={ink} strokeWidth={4} strokeLinecap="round" />
          <path d="M178,132q7,11 0,18q-8,-5 0,-18Z" fill="#bfe2ff" stroke="#7fb3dc" strokeWidth={1.5} />
        </>
      ) : mood === 'oops' ? (
        <>
          <path d="M98,162h20M142,162h20" stroke={ink} strokeWidth={5} strokeLinecap="round" />
          <path d="M118,186q12,-7 24,0" fill="none" stroke={ink} strokeWidth={4.5} strokeLinecap="round" />
        </>
      ) : (
        <>
          <ellipse cx={108} cy={160} rx={8} ry={10} fill={ink} />
          <ellipse cx={152} cy={160} rx={8} ry={10} fill={ink} />
          <circle cx={105} cy={156} r={3} fill="#fff" />
          <circle cx={149} cy={156} r={3} fill="#fff" />
          <path d="M118,180q12,12 24,0" fill="none" stroke={ink} strokeWidth={4.5} strokeLinecap="round" />
        </>
      )}
      <ellipse cx={92} cy={180} rx={11} ry={6} fill="#ff7f97" opacity={mood === 'oops' ? 0.9 : 0.6} />
      <ellipse cx={168} cy={180} rx={11} ry={6} fill="#ff7f97" opacity={mood === 'oops' ? 0.9 : 0.6} />
    </svg>
  );
}

/**
 * Letuskan Peletupnya: si peletup konfeti berwajah gugup di atas panggung kecil. Ketukan pertama: ia grogi.
 * Kedua: keluar satu helai konfeti saja, malu. Ketiga: DOR, konfeti ke mana-mana. Tidak bisa kalah.
 */
export function PopperGame({ t, onDone }: { t: GameText; onDone: () => void }) {
  const later = useTimers();
  const [n, setN] = useState(0);
  const [mood, setMood] = useState<Mood>('idle');
  const [line, setLine] = useState<string | null>(null);
  const [shake, setShake] = useState(0);
  const [single, setSingle] = useState(0);
  const [burst, setBurst] = useState(0);
  const busy = useRef(false);
  const ref = useRef<HTMLButtonElement>(null);

  const hit = () => {
    if (busy.current || n >= GOAL) return;
    busy.current = true;
    const k = n + 1;
    setLine(t.lines[k - 1]);
    setShake((v) => v + 1);
    if (k === 1) {
      setMood('nervous');
      sfx.squeak();
      haptic(12);
    } else if (k === 2) {
      setMood('oops');
      sfx.pop();
      setSingle((v) => v + 1);
      haptic(14);
    } else {
      setMood('pop');
      sfx.crack();
      setBurst((b) => b + 1);
      haptic(34);
    }
    later(() => {
      setN(k);
      busy.current = false;
    }, k === GOAL ? 250 : 520);
  };

  return (
    <MiniGame title={t.title} how={t.how} goal={GOAL} score={n} won={n >= GOAL} winTitle={t.winTitle} winLine={t.winLine} onDone={onDone}>
      <div className={g.field} onClick={hit}>
        <span className={g.stage} aria-hidden />
        <button
          ref={ref}
          type="button"
          className={cx(g.popper, mood === 'pop' && g.popped)}
          onClick={(e) => {
            e.stopPropagation();
            hit();
          }}
          aria-label={t.label}
        >
          <span key={shake} className={cx(g.body, shake > 0 && g.jolt, mood === 'idle' && g.idle)}>
            <Sprite name="game-rekap-peletup" className={g.art} />
            <Face mood={mood} />
          </span>
          {single ? <i key={single} className={g.single} aria-hidden /> : null}
        </button>
        {line ? (
          <div key={line} className={g.bubble} role="status">
            {line}
          </div>
        ) : null}
        <Confetti burst={burst} origin={{ x: 0.5, y: 0.5 }} count={120} colors={['#f2b84b', '#fff3da', '#ef8b98', '#9fd8c8', '#ffd98a']} />
        <TapCue target={ref} show={n === 0} delay={1800} at={{ x: 0.5, y: 0.45 }} />
      </div>
    </MiniGame>
  );
}
