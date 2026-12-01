'use client';

import { useEffect, useRef, useState } from 'react';
import { MiniGame, Sprite, TapCue, cx, haptic, sfx, useTimers } from '../kit';
import type { Kado12Text } from './i18n';
import g from './game.module.css';

type GameText = Kado12Text['game'];
const GOAL = 3;

/** Wajah di simpul pita (viewBox 100×100): sok santai, kaget, atau lega. */
function Face({ mood }: { mood: 'smug' | 'shock' | 'happy' }) {
  const ink = '#3a1410';
  return (
    <svg className={g.face} viewBox="0 0 100 100" aria-hidden>
      {mood === 'shock' ? (
        <>
          <circle cx={34} cy={42} r={7} fill="#fff" stroke={ink} strokeWidth={3} />
          <circle cx={66} cy={42} r={7} fill="#fff" stroke={ink} strokeWidth={3} />
          <circle cx={34} cy={43} r={3} fill={ink} />
          <circle cx={66} cy={43} r={3} fill={ink} />
          <ellipse cx={50} cy={66} rx={6} ry={7} fill={ink} />
        </>
      ) : mood === 'happy' ? (
        <>
          <path d="M26,44q8,-10 16,0M58,44q8,-10 16,0" fill="none" stroke={ink} strokeWidth={4.5} strokeLinecap="round" />
          <path d="M38,60q12,14 24,0" fill="none" stroke={ink} strokeWidth={4.5} strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M25,42h16M59,42h16" stroke={ink} strokeWidth={4.5} strokeLinecap="round" />
          <circle cx={36} cy={46} r={4} fill={ink} />
          <circle cx={70} cy={46} r={4} fill={ink} />
          <path d="M40,64q10,6 22,-2" fill="none" stroke={ink} strokeWidth={4} strokeLinecap="round" />
        </>
      )}
      <ellipse cx={20} cy={58} rx={8} ry={5} fill="#ff8f8f" opacity={0.75} />
      <ellipse cx={80} cy={58} rx={8} ry={5} fill="#ff8f8f" opacity={0.75} />
    </svg>
  );
}

/**
 * Pita ngeyel: pita merah berwajah yang mengikat kertas tisu. Tiap ketukan (di mana saja) menarik simpulnya
 * lepas, tapi pitanya mengikat dirinya lagi sambil berkomentar; ketukan ketiga dia menyerah. Tidak ada kalah.
 */
export function StubbornBow({ t, onDone }: { t: GameText; onDone: () => void }) {
  const later = useTimers();
  const [pulls, setPulls] = useState(0);
  /** tied = terikat, loose = simpul tertarik lepas, retie = mengikat diri lagi, free = menyerah */
  const [st, setSt] = useState<'in' | 'tied' | 'loose' | 'retie' | 'free'>('in');
  const [line, setLine] = useState<string | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const quick = useRef(false);

  useEffect(() => {
    quick.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    later(() => sfx.boing(), 200);
    later(() => setSt('tied'), quick.current ? 60 : 700);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pull = () => {
    if (st !== 'tied') return;
    const k = pulls + 1;
    setSt('loose');
    setLine(t.lines[k - 1]);
    sfx.untie();
    sfx.score(k);
    haptic(k === GOAL ? 26 : 14);
    later(() => {
      if (k >= GOAL) {
        setPulls(k);
        setSt('free');
        sfx.boing();
        return;
      }
      setSt('retie');
      sfx.squeak();
      later(() => {
        setPulls(k);
        setSt('tied');
      }, quick.current ? 80 : 520);
    }, quick.current ? 140 : 820);
  };

  const mood = st === 'loose' ? 'shock' : st === 'free' ? 'happy' : 'smug';

  return (
    <MiniGame title={t.title} how={t.how} goal={GOAL} score={st === 'free' ? GOAL : pulls} won={st === 'free'} winTitle={t.winTitle} winLine={t.winLine} onDone={onDone}>
      <div className={g.field} onClick={pull}>
        <span className={g.shade} aria-hidden />
        <button
          ref={btn}
          type="button"
          className={cx(g.bow, g[st])}
          onClick={(e) => {
            e.stopPropagation();
            pull();
          }}
          disabled={st !== 'tied'}
          aria-label={t.label}
        >
          <span className={g.tissue} aria-hidden />
          <span className={cx(g.loop, g.loopL)}>
            <Sprite name="game-kado12-simpul-sisi" className={g.loopArt} />
          </span>
          <span className={cx(g.loop, g.loopR)}>
            <Sprite name="game-kado12-simpul-sisi" className={g.loopArt} />
          </span>
          <span className={g.knot}>
            <Sprite name="game-kado12-simpul" className={g.knotArt} />
            <Face mood={mood} />
          </span>
        </button>
        {line ? (
          <div key={line} className={g.bubble} role="status">
            {line}
          </div>
        ) : null}
        <TapCue target={btn} show={pulls === 0 && st === 'tied'} delay={1300} />
      </div>
    </MiniGame>
  );
}
