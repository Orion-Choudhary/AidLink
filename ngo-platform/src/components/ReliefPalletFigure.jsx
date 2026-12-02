import React, { useEffect, useRef, useState } from 'react';
import HL from '../lib/hairlineKernel';

const {
  Cam, clamp, facing, fit, flatDot, mk, place, pointer,
  proj, put, reflect, register, rings, prism, seg, solid, unproj,
  tdone, tset, tval, tween, disposer,
} = HL;

const COLS = 3, ROWS = 2, CW = 32, CD = 32, GAP = 9;
const PAL_W = COLS * CW + (COLS - 1) * GAP + 14;
const PAL_D = ROWS * CD + (ROWS - 1) * GAP + 14;
const RAIL_H = 4.5, DECK_H = 7.5;
const REST_H = [13, 22, 15, 20, 30, 11];
const HERO_IDX = 4;

function mountReliefPallet({ stage, svg, onRead }, liftValue = 13) {
  const bag = disposer();
  let liftAmt = liftValue;
  const maxLift = 20;

  const C = Cam(45, 0.5, 1.82);
  const corners = [
    [-7, -7, 0], [PAL_W - 7, PAL_D - 7, 0], [PAL_W - 7, -7, 0], [-7, PAL_D - 7, 0],
    [-7, -7, DECK_H + 30 + maxLift], [PAL_W - 7, PAL_D - 7, DECK_H + 30 + maxLift],
  ];
  fit(C, corners, 200, 166);
  const P = proj(C), front = facing(C);

  const g = mk('g', {}, svg);
  const [palR] = rings(-7, -7, PAL_W - 7, PAL_D - 7, 5, 1.4);
  reflect(svg, g, P, front, palR, 0, 14);

  for (const ry of [0, PAL_D - 20]) {
    const [rRing, rIn] = rings(-6, ry - 6, PAL_W - 8, ry + 8, 2.8, 0.9);
    put(solid(g), prism(P, front, rRing, rIn, 0, RAIL_H));
  }

  const slatW = (PAL_W - 12) / 3;
  for (let s = 0; s < 3; s++) {
    const sx0 = -5 + s * (slatW + 4);
    const [sRing, sIn] = rings(sx0, -7, sx0 + slatW, PAL_D - 7, 2.4, 0.8);
    put(solid(g), prism(P, front, sRing, sIn, RAIL_H, DECK_H));
  }

  const crates = [];
  const order = [];
  for (let d = 0; d <= (COLS - 1) + (ROWS - 1); d++) {
    for (let col = 0; col < COLS; col++) {
      const row = d - col;
      if (row < 0 || row >= ROWS) continue;
      order.push({ col, row, idx: row * COLS + col });
    }
  }

  for (const { col, row, idx } of order) {
    const x0 = col * (CW + GAP), y0 = row * (CD + GAP);
    const x1 = x0 + CW, y1 = y0 + CD;
    const [ring, inner] = rings(x0, y0, x1, y1, 4.5, 1.5);
    const grp = mk('g', {}, g);
    const box = solid(grp);
    const straps = mk('path', { class: 'nf lo' }, grp);
    const dots = [];
    for (let k = 0; k < 4; k++) {
      dots.push(flatDot(grp, C, 0.85, 'dot ' + (k === idx % 4 ? 'm' : 'off')));
    }
    const restH = REST_H[idx];
    crates.push({
      idx, num: idx + 1, col, row, x0, y0, x1, y1,
      restH, ring, inner, box, straps, dots,
      z: tween(DECK_H), h: tween(restH), drawnZ: NaN, drawnH: NaN,
    });
  }

  function drawCrate(c, now) {
    const curZ = tval(c.z, now);
    const curH = tval(c.h, now);
    if (curZ === c.drawnZ && curH === c.drawnH) return;
    c.drawnZ = curZ;
    c.drawnH = curH;
    const topZ = curZ + curH;
    put(c.box, prism(P, front, c.ring, c.inner, curZ, topZ));
    const s1 = seg(P(c.x0 + 8.5, c.y0 + 3, topZ), P(c.x0 + 8.5, c.y1 - 3, topZ));
    const s2 = seg(P(c.x1 - 8.5, c.y0 + 3, topZ), P(c.x1 - 8.5, c.y1 - 3, topZ));
    c.straps.setAttribute('d', s1 + s2);
    const cx = c.x0 + CW / 2, cy = c.y0 + CD / 2;
    c.dots.forEach((el, k) => {
      const dx = (k % 2 - 0.5) * 4.6, dy = (Math.floor(k / 2) - 0.5) * 4.6;
      place(el, P(cx + dx, cy + dy, topZ));
    });
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const c of crates) {
      drawCrate(c, now);
      if (!tdone(c.z, now) || !tdone(c.h, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  const frontToBack = [...crates].reverse();
  function hit([sx, sy]) {
    for (const c of frontToBack) {
      const [wx, wy] = unproj(C, sx, sy, DECK_H + c.restH);
      if (wx >= c.x0 - 2 && wx <= c.x1 + 2 && wy >= c.y0 - 2 && wy <= c.y1 + 2) {
        return c.idx;
      }
    }
    return -1;
  }

  let active = -1;
  function applyFocus(nextIdx) {
    if (nextIdx === active) return;
    const now = performance.now();
    const prevIdx = active;
    active = nextIdx;
    const pivot = crates.find((c) => c.idx === (nextIdx >= 0 ? nextIdx : prevIdx));

    for (const c of crates) {
      const dist = pivot ? Math.abs(c.col - pivot.col) + Math.abs(c.row - pivot.row) : 0;
      const delay = dist * 42;
      const isChosen = c.idx === nextIdx;
      const isHero = nextIdx < 0 && c.idx === HERO_IDX;
      const targetZ = nextIdx < 0 ? DECK_H : isChosen ? DECK_H + liftAmt : DECK_H;
      const targetH = nextIdx < 0 ? c.restH : isChosen ? c.restH : clamp(c.restH - 2.5, 7, 32);

      tset(c.z, targetZ, now, delay);
      tset(c.h, targetH, now, delay);
      c.box.sil.classList.toggle('hi', isChosen || isHero);
      c.dots.forEach((dotEl, k) => {
        const isMark = k === c.idx % 4;
        dotEl.setAttribute('class', 'dot ' + (isChosen && isMark ? '' : isMark ? 'm' : 'off'));
      });
    }

    onRead(nextIdx < 0 ? 'rest' : 'kit ' + String(nextIdx + 1).padStart(2, '0'));
    B.wake();
  }

  for (const c of crates) {
    drawCrate(c, performance.now());
    const isHero = c.idx === HERO_IDX;
    c.box.sil.classList.toggle('hi', isHero);
  }
  onRead('rest');

  bag.add(pointer(stage, { move: (p) => applyFocus(hit(p)), leave: () => applyFocus(-1) }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => {
      liftAmt = v;
      if (active >= 0) {
        const now = performance.now();
        const chosen = crates.find((c) => c.idx === active);
        if (chosen) tset(chosen.z, DECK_H + liftAmt, now, 0);
        B.wake();
      }
    },
    destroy: bag.dispose,
  };
}

export default function ReliefPalletFigure({
  className = '',
  showReadout = false,
  intensity = 13,
}) {
  const stageRef = useRef(null);
  const [readout, setReadout] = useState('rest');

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    HL.inject(document);
    stage.setAttribute('data-hairline', 'relief-pallet');
    stage.setAttribute(
      'aria-label',
      'Interactive isometric relief supply pallet illustration'
    );
    const svg = mk('svg', { viewBox: '0 0 400 320', 'aria-hidden': 'true' }, stage);
    const api = mountReliefPallet({ stage, svg, onRead: setReadout }, intensity);

    return () => {
      api?.destroy?.();
    };
  }, [intensity]);

  return (
    <div
      className={`relative select-none ${className}`}
      style={{
        '--hairline-plate': '#ffffff',
        '--hairline-hi': '#0e632d',
        '--hairline-edge': '#64748b',
        '--hairline-mid': '#94a3b8',
        '--hairline-lo': '#cbd5e1',
        '--hairline-stroke': '1.05',
      }}
    >
      <div ref={stageRef} className="w-full" />
      {showReadout && (
        <span
          className="pointer-events-none absolute top-2 right-2 font-mono text-[10px] tracking-wide px-1.5 py-0.5 rounded bg-slate-50 border border-slate-200 text-slate-600"
          aria-live="polite"
        >
          {readout}
        </span>
      )}
    </div>
  );
}
