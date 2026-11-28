"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, PointerEvent as RPointerEvent, WheelEvent as RWheelEvent } from "react";
import Background from "./Background";
import {
  Apple, Arrow, AssetIcon, Copy, Discord, EnterKey, EventIcon, Info, Logo, Play, Redo, Share, XLogo,
} from "./icons";
import {
  AMOUNTS, AMOUNT_LABELS, ASSETS, DAY, DEFAULT_AMOUNT, DEFAULT_ASSET, EVENTS, MAX_DAYS, TODAY,
  dateAt, money, money3, mulberry32, quote, strikes, whole,
} from "../lib/pricing";

type Side = "call" | "put";

// UI is laid out for a 1280×720 stage and zoomed to fit; drags divide by this.
let UI_SCALE = 1;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/* ------------------------------------------------------------------ */
/* Picker: a springy index selector driven by wheel, drag and keys     */
/* ------------------------------------------------------------------ */

function usePicker(count: number, index: number, setIndex: (i: number) => void, px: number, axis: "x" | "y", from = index) {
  const [pos, setPos] = useState(from);
  const st = useRef({ pos: from, vel: 0, target: index, drag: false, start: 0, startPos: 0, raf: 0, acc: 0, moved: false });
  const setRef = useRef(setIndex);
  const countRef = useRef(count);

  useEffect(() => {
    setRef.current = setIndex;
    countRef.current = count;
  }, [setIndex, count]);

  const kick = useCallback(() => {
    const s = st.current;
    if (s.raf) return;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000);
      last = now;
      if (!s.drag) {
        const a = (s.target - s.pos) * 190 - s.vel * 23;
        s.vel += a * dt;
        s.pos += s.vel * dt;
        if (Math.abs(s.target - s.pos) < 0.002 && Math.abs(s.vel) < 0.02) {
          s.pos = s.target;
          s.vel = 0;
          s.raf = 0;
          setPos(s.pos);
          return;
        }
      }
      setPos(s.pos);
      s.raf = requestAnimationFrame(tick);
    };
    s.raf = requestAnimationFrame(tick);
  }, []);

  useEffect(() => {
    st.current.target = index;
    kick();
  }, [index, kick]);

  useEffect(() => {
    const s = st.current;
    return () => {
      cancelAnimationFrame(s.raf);
      s.raf = 0;
    };
  }, []);

  const handlers = useMemo(() => {
    const lim = (v: number) => clamp(v, 0, countRef.current - 1);
    return {
      onPointerDown(e: RPointerEvent<HTMLElement>) {
        const s = st.current;
        s.drag = true;
        s.moved = false;
        s.start = axis === "x" ? e.clientX : e.clientY;
        s.startPos = s.pos;
        s.vel = 0;
        e.currentTarget.setPointerCapture(e.pointerId);
        kick();
      },
      onPointerMove(e: RPointerEvent<HTMLElement>) {
        const s = st.current;
        if (!s.drag) return;
        const d = ((axis === "x" ? e.clientX : e.clientY) - s.start) / UI_SCALE;
        if (Math.abs(d) > 4) s.moved = true;
        s.pos = clamp(s.startPos - d / px, -0.35, countRef.current - 0.65);
        const r = lim(Math.round(s.pos));
        if (r !== s.target) {
          s.target = r;
          setRef.current(r);
        }
      },
      onPointerUp() {
        const s = st.current;
        if (!s.drag) return;
        s.drag = false;
        s.target = lim(Math.round(s.pos));
        setRef.current(s.target);
        kick();
      },
      onWheel(e: RWheelEvent<HTMLElement>) {
        const s = st.current;
        const d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
        s.acc += d;
        const n = Math.trunc(s.acc / 36);
        if (!n) return;
        s.acc -= n * 36;
        const t = lim(s.target + n);
        if (t !== s.target) {
          s.target = t;
          setRef.current(t);
          kick();
        }
      },
    };
  }, [axis, px, kick]);

  const wasDrag = useCallback(() => st.current.moved, []);
  return { pos, handlers, wasDrag };
}

/* ------------------------------------------------------------------ */
/* Small shared pieces                                                 */
/* ------------------------------------------------------------------ */

/** Text whose changed characters roll in from below. */
function Roll({ text, className }: { text: string; className?: string }) {
  // keeps the previous text so replaced characters can slide out as new ones slide in
  const [st, setSt] = useState({ cur: text, prev: "", n: 0 });
  if (st.cur !== text) setSt({ cur: text, prev: st.cur, n: st.n + 1 });
  const shift = st.prev.length - text.length; // align from the right when lengths differ
  return (
    <span className={`roll ${className ?? ""}`} aria-label={text}>
      {text.split("").map((ch, i) => {
        const old = st.prev[i + (shift > 0 ? shift : 0)] ?? "";
        const changed = st.n > 0 && old !== ch;
        return (
          <span key={i} className="roll-cell" aria-hidden="true">
            <span key={`in-${ch}-${changed ? st.n : 0}`} className={changed ? "roll-ch in" : "roll-ch"}>
              {ch === " " ? "\u00a0" : ch}
            </span>
            {changed && old && old !== " " && (
              <span key={`out-${st.n}`} className="roll-ch out">
                {old}
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}

function useNarrow<T>(value: T) {
  // remembers the previous value for exit animations
  const [state, setState] = useState<{ cur: T; prev: T | null }>({ cur: value, prev: null });
  if (state.cur !== value) setState({ cur: value, prev: state.cur });
  useEffect(() => {
    if (state.prev === null) return;
    const t = setTimeout(() => setState((s) => ({ ...s, prev: null })), 340);
    return () => clearTimeout(t);
  }, [state]);
  return state;
}

/* ------------------------------------------------------------------ */
/* Step 1 — asset wheel                                                */
/* ------------------------------------------------------------------ */

function AssetStep({
  index, setIndex, prices, intro,
}: { index: number; setIndex: (i: number) => void; prices: number[]; intro: boolean }) {
  const { pos, handlers, wasDrag } = usePicker(ASSETS.length, index, setIndex, 81, "y", intro ? Math.max(0, index - 3) : index);
  return (
    <div className="asset-step">
      <div className="wheel asset-wheel" {...handlers} onPointerCancel={handlers.onPointerUp}>
        {/* the selection pill is fixed; rows scroll through it */}
        <span className="asset-row" style={{ pointerEvents: "none" }} aria-hidden="true">
          <span className="asset-pill" />
          {ASSETS.map((a, i) => {
            const d = i - pos;
            if (Math.abs(d) >= 1) return null;
            return (
              <span
                key={a.ticker}
                className="asset-price"
                style={{ position: "absolute", right: 22, opacity: 1 - Math.abs(d), transform: `translateY(${d * 16}px)` }}
              >
                <Roll text={money(prices[i], a.price)} />
              </span>
            );
          })}
        </span>
        {ASSETS.map((a, i) => {
          const d = i - pos;
          const ad = Math.abs(d);
          if (ad > 2.7) return null;
          const sel = clamp(1 - ad, 0, 1);
          const style: CSSProperties = {
            transform: `translate(${-ad * ad * 2}px, ${d * 81}px) rotate(${d * 7.5}deg)`,
            opacity: clamp(1 - Math.min(1, ad) * 0.55 - Math.max(0, ad - 1) * 0.25, 0, 1),
            filter: ad > 1.5 ? `blur(${Math.min(1.2, (ad - 1.5) * 1.2)}px)` : undefined,
            zIndex: 10 - Math.round(ad),
          };
          return (
            <button
              key={a.ticker}
              type="button"
              className="asset-row"
              style={style}
              tabIndex={-1}
              onClick={() => {
                if (!wasDrag()) setIndex(i);
              }}
            >
              <span className="asset-main" style={{ transform: `translateX(${sel * 12}px) scale(${0.84 + sel * 0.16})` }}>
                <AssetIcon asset={a} size={20} />
                <span className="asset-name">{a.name}</span>
                <span className="asset-ticker">{a.ticker}</span>
              </span>
            </button>
          );
        })}
      </div>
      <p className="hint">
        <i className="live-dot" /> Live prices · scroll, drag or type a name
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Step 2 — up or down                                                 */
/* ------------------------------------------------------------------ */

function SideStep({ name, side, pick }: { name: string; side: Side | null; pick: (s: Side) => void }) {
  return (
    <div className="side-wrap">
      <button
        type="button"
        className={`side-card up ${side === "call" ? "on" : ""} ${side === "put" ? "off" : ""}`}
        onClick={() => pick("call")}
      >
        <span className="side-plot">
        <svg className="side-chart" viewBox="0 0 257 100" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="gUp" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#2f9e62" stopOpacity=".95" />
              <stop offset="1" stopColor="#14402e" stopOpacity=".35" />
            </linearGradient>
          </defs>
          <path d="M0 68H138L206 0H257V100H0Z" fill="url(#gUp)" />
          <path d="M0 68H138L206 0" fill="none" stroke="#54f08e" strokeWidth="2.4" vectorEffect="non-scaling-stroke" />
        </svg>
        <i className="side-dot" style={{ left: "53.7%", top: "68%" }} />
        </span>
        <span className="side-label">
          <i className="side-ico"><Arrow dir="up" size={13} /></i>
          <span>
            <b>{name} will go up</b>
            <small>Call Option</small>
          </span>
          <kbd>1</kbd>
        </span>
      </button>
      <button
        type="button"
        className={`side-card down ${side === "put" ? "on" : ""} ${side === "call" ? "off" : ""}`}
        onClick={() => pick("put")}
      >
        <span className="side-plot">
        <svg className="side-chart" viewBox="0 0 257 100" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="gDown" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#8f2b35" stopOpacity=".95" />
              <stop offset="1" stopColor="#4a1a20" stopOpacity=".3" />
            </linearGradient>
          </defs>
          <path d="M0 0H72L138 68H257V100H0Z" fill="url(#gDown)" />
          <path d="M72 0 138 68H257" fill="none" stroke="#f0505a" strokeWidth="2.4" vectorEffect="non-scaling-stroke" />
        </svg>
        <i className="side-dot" style={{ left: "53.7%", top: "68%" }} />
        </span>
        <span className="side-label">
          <i className="side-ico"><Arrow dir="down" size={13} /></i>
          <span>
            <b>{name} will go down</b>
            <small>Put Option</small>
          </span>
          <kbd>2</kbd>
        </span>
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Step 3 — price level                                                */
/* ------------------------------------------------------------------ */

function PriceStep({
  ladder, index, setIndex, spot, base, side, days, name,
}: {
  ladder: number[]; index: number; setIndex: (i: number) => void; spot: number; base: number;
  side: Side; days: number; name: string;
}) {
  const { pos, handlers, wasDrag } = usePicker(ladder.length, index, setIndex, 86, "y");
  const strike = ladder[index];
  const q = quote(spot, strike, days, side);
  const pct = Math.round(Math.abs(strike / base - 1) * 100);
  const frac = pos - Math.round(pos);
  const d = dateAt(days);
  return (
    <div className="price-step">
      <div className="wheel price-wheel" {...handlers} onPointerCancel={handlers.onPointerUp}>
        <svg className="dial" width="60" height="232" viewBox="0 0 60 232" aria-hidden="true">
          <defs>
            <linearGradient id="dialG" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fff" stopOpacity="0" />
              <stop offset=".5" stopColor="#fff" stopOpacity=".5" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d="M6 4C46 60 46 172 6 228" fill="none" stroke="url(#dialG)" strokeWidth="1.3" />
          <path transform={`translate(24 ${108 - frac * 26})`} d="M5 0h13.500a3 3 0 0 1 2.200 1l4.300 5a3 3 0 0 1 0 4l-4.300 5a3 3 0 0 1-2.200 1H5a5 5 0 0 1-5-5V5a5 5 0 0 1 5-5Z" fill="#f4f1ea" />
        </svg>
        <div className="price-card">
          <span className="price-cap">
            Price Level <Info size={13} />
          </span>
          <span className={`price-pct ${side}`}>
            <Roll text={`${side === "call" ? "+" : "-"}${pct}%`} /> {side === "call" ? "Increase" : "Decrease"}
          </span>
        </div>
        {ladder.map((k, i) => {
          const dd = i - pos;
          const ad = Math.abs(dd);
          if (ad > 2.4) return null;
          const sel = clamp(1 - ad, 0, 1);
          return (
            <button
              key={k}
              type="button"
              tabIndex={-1}
              className="price-row"
              style={{
                transform: `translateY(${dd * 86 + (1 - sel) * Math.sign(dd) * 0}px) scale(${0.68 + sel * 0.32})`,
                opacity: clamp(sel + (1 - sel) * (0.36 - Math.max(0, ad - 1) * 0.3), 0, 1),
                filter: ad > 0.5 ? `blur(${Math.min(2.4, (ad - 0.4) * 1.3)}px)` : undefined,
              }}
              onClick={() => {
                if (!wasDrag()) setIndex(i);
              }}
            >
              {money(k, base)}
            </button>
          );
        })}
      </div>
      <div className="info-card">
        <div className="info-row">
          <span>Option Price</span>
          <b className="tag blue"><Roll text={money3(q.premium)} /></b>
        </div>
        <div className="info-row">
          <span>Breakeven Price</span>
          <b className="tag blue"><Roll text={money(q.breakeven, base)} /></b>
        </div>
        <div className="info-row">
          <span>From Current Price</span>
          <b className="tag">
            <Roll text={`${q.breakeven >= spot ? "+" : "-"}${money(q.breakeven - spot, base)}`} />
          </b>
        </div>
        <p className="info-note">
          {name} must be {side === "call" ? "above" : "below"} {money(q.breakeven, base)} by {d.monthLong} {d.day} (8am UTC) to
          profit.
        </p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Step 4 — date timeline                                              */
/* ------------------------------------------------------------------ */

const DAY_PX = 12;
const ARC = 0.000185;

function DateStep({
  days, setDays, premium, chance,
}: { days: number; setDays: (d: number) => void; premium: number; chance: number }) {
  const setIdx = useCallback((i: number) => setDays(i + 1), [setDays]);
  const { pos, handlers } = usePicker(MAX_DAYS, days - 1, setIdx, DAY_PX, "x");
  const [editing, setEditing] = useState(false);
  const d = dateAt(days);
  const centre = pos + 1; // day number under the needle
  const from = Math.max(0, Math.floor(centre - 58));
  const to = Math.min(MAX_DAYS + 20, Math.ceil(centre + 58));
  const ticks = [];
  for (let n = from; n <= to; n++) {
    const x = (n - centre) * DAY_PX;
    const y = -ARC * x * x;
    const rot = Math.atan(-2 * ARC * x);
    const info = dateAt(n);
    const month = info.day === 1;
    const week = info.dow === 1;
    const fade = clamp(1 - Math.pow(Math.abs(x) / 670, 2.2), 0, 1);
    const near = clamp(1 - Math.abs(x) / 90, 0, 1);
    ticks.push(
      <i
        key={n}
        className={`tick ${month ? "month" : week ? "week" : ""}`}
        style={{
          transform: `translate(${x}px, ${y}px) rotate(${rot}rad)`,
          opacity: fade * (month ? 0.95 : 0.6 + near * 0.4) * (n > MAX_DAYS || n < 0 ? 0.35 : 1),
        }}
      >
        {month && <em>{info.month === 0 ? info.year : info.monthShort}</em>}
      </i>,
    );
  }
  const iso = new Date(TODAY + days * DAY).toISOString().slice(0, 10);
  return (
    <div className="date-step">
      <div className="date-big">
        {editing ? (
          <input
            type="date"
            className="date-input"
            autoFocus
            defaultValue={iso}
            min={new Date(TODAY + DAY).toISOString().slice(0, 10)}
            max={new Date(TODAY + MAX_DAYS * DAY).toISOString().slice(0, 10)}
            onChange={(e) => {
              const t = Date.parse(e.target.value);
              if (!Number.isNaN(t)) setDays(clamp(Math.round((t - TODAY) / DAY), 1, MAX_DAYS));
            }}
            onBlur={() => setEditing(false)}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === "Enter" || e.key === "Escape") setEditing(false);
            }}
          />
        ) : (
          <button type="button" className="date-btn" onClick={() => setEditing(true)}>
            <Roll text={`${d.weekday}, ${d.short}`} />
          </button>
        )}
      </div>
      <p className="date-meta">
        in <b><Roll text={String(days)} /></b> {days === 1 ? "day" : "days"} <i>•</i>{" "}
        <b><Roll text={money3(premium)} /></b> <span className="dot-u">per option</span> <i>•</i>{" "}
        <b><Roll text={`${Math.round(chance * 100)}%`} /></b> <span className="dot-u">chance</span>
      </p>
      <div className="timeline" {...handlers} onPointerCancel={handlers.onPointerUp}>
        <div className="tl-origin">
          {ticks}
          {EVENTS.map((ev) => {
            const x = (ev.day - centre) * DAY_PX;
            if (Math.abs(x) > 680) return null;
            const y = -ARC * x * x;
            const rot = Math.atan(-2 * ARC * x);
            const fade = clamp(1 - Math.pow(Math.abs(x) / 670, 2.2), 0, 1);
            const near = clamp(1 - Math.abs(x) / 40, 0, 1);
            return (
              <span
                key={ev.day}
                className={`tl-event ${Math.abs(ev.day - centre) < 0.5 ? "hit" : ""}`}
                style={{ transform: `translate(${x}px, ${y}px) rotate(${rot}rad)`, opacity: fade * (0.42 + near * 0.58) }}
              >
                <EventIcon kind={ev.kind} size={17} />
                <small style={{ opacity: clamp(1 - Math.abs(ev.day - centre) / 3.5, 0, 1) }}>{ev.label}</small>
              </span>
            );
          })}
        </div>
        <i className="needle" />
      </div>
      <p className="hint plain">Drag or scroll the timeline. Click the date to type one.</p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Step 5 — amount + payout simulator                                  */
/* ------------------------------------------------------------------ */

const AMT_PX = 13.75;
const ARC_AMT = 0.00009;

function AmountStep({
  index, setIndex, spot, strike, side, premium, breakeven, ticker, expiry, base,
}: {
  index: number; setIndex: (i: number) => void; spot: number; strike: number; side: Side;
  premium: number; breakeven: number; ticker: string; expiry: string; base: number;
}) {
  const { pos, handlers } = usePicker(AMOUNTS.length, index, setIndex, AMT_PX, "x");
  const amount = AMOUNTS[index];
  const n = amount / premium;

  // payout simulator
  const lo = side === "call" ? base * 0.7 : base * 0.44;
  const hi = side === "call" ? base * 1.56 : base * 1.3;
  const [hover, setHover] = useState<number | null>(null);
  const at = clamp(hover ?? breakeven + (side === "call" ? 1 : -1) * base * 0.0275, lo, hi);
  const payoff = (p: number) => n * Math.max(0, side === "call" ? p - strike : strike - p);
  const ret = payoff(at);
  const profit = ret - amount;
  const X0 = 8;
  const X1 = 502;
  const TOP = 12;
  const ZERO = 50;
  const BOT = 66;
  const best = payoff(side === "call" ? hi : lo) - amount;
  const scale = Math.min((ZERO - TOP) / Math.max(best, 1), (BOT - ZERO) / amount);
  const px = (p: number) => X0 + ((p - lo) / (hi - lo)) * (X1 - X0);
  const py = (p: number) => ZERO - (payoff(p) - amount) * scale;
  const line = side === "call"
    ? `M${px(lo)} ${py(lo)}L${px(strike)} ${py(strike)}L${px(hi)} ${py(hi)}`
    : `M${px(lo)} ${py(lo)}L${px(strike)} ${py(strike)}L${px(hi)} ${py(hi)}`;
  const bx = px(breakeven);
  const profitArea = side === "call"
    ? `M${bx} ${ZERO}L${px(hi)} ${py(hi)}L${px(hi)} ${ZERO}Z`
    : `M${bx} ${ZERO}L${px(lo)} ${py(lo)}L${px(lo)} ${ZERO}Z`;
  const lossArea = side === "call"
    ? `M${px(lo)} ${ZERO}L${bx} ${ZERO}L${px(strike)} ${py(strike)}L${px(lo)} ${py(lo)}Z`
    : `M${px(hi)} ${ZERO}L${bx} ${ZERO}L${px(strike)} ${py(strike)}L${px(hi)} ${py(hi)}Z`;

  const onMove = (e: RPointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const f = clamp(((e.clientX - r.left) / r.width) * 510, X0, X1);
    setHover(lo + ((f - X0) / (X1 - X0)) * (hi - lo));
  };

  const from = Math.max(0, Math.floor(pos - 50));
  const to = Math.min(AMOUNTS.length - 1, Math.ceil(pos + 50));
  const ticks = [];
  for (let i = from; i <= to; i++) {
    const v = AMOUNTS[i];
    const x = (i - pos) * AMT_PX;
    const y = -ARC_AMT * x * x;
    const rot = Math.atan(-2 * ARC_AMT * x);
    const major = AMOUNT_LABELS.includes(v);
    const mid = !major && v % 50 === 0;
    const fade = clamp(1 - Math.pow(Math.abs(x) / 640, 2.4), 0, 1);
    const near = clamp(1 - Math.abs(x) / 80, 0, 1);
    ticks.push(
      <i
        key={v}
        className={`tick amt ${major ? "month" : mid ? "week" : ""}`}
        style={{
          transform: `translate(${x}px, ${y}px) rotate(${rot}rad)`,
          opacity: fade * (major ? 0.95 : 0.6 + near * 0.4),
        }}
      >
        {major && <em>{whole(v)}</em>}
      </i>,
    );
  }

  return (
    <div className="amount-step">
      <div className="amount-big"><Roll text={whole(amount)} /></div>
      <p className="amount-meta">
        buys <b><Roll text={n >= 100 ? n.toFixed(1) : n.toFixed(2)} /></b> {ticker} {side} options ·{" "}
        <u>max loss</u> <b><Roll text={whole(amount)} /></b>
      </p>
      <div className="timeline amount-ruler" {...handlers} onPointerCancel={handlers.onPointerUp}>
        <div className="tl-origin">{ticks}</div>
        <i className="needle" />
      </div>
      <div className="sim-card">
        <div className="sim-head">
          <b>Payout simulator <Info size={12} /></b>
          <span>
            {ticker} at <strong><Roll text={money(at, base)} /></strong> on {expiry}
          </span>
        </div>
        <svg
          className="sim-chart"
          viewBox="0 0 510 88"
          style={{ cursor: "ew-resize" }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            onMove(e);
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) onMove(e);
          }}
        >
          <defs>
            <linearGradient id="simG" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#35c463" stopOpacity=".55" />
              <stop offset="1" stopColor="#35c463" stopOpacity=".06" />
            </linearGradient>
            <pattern id="hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="2" height="4" fill="#e5484d" opacity=".5" />
            </pattern>
            <clipPath id="clipLoss">
              <rect x={side === "call" ? 0 : bx} y="0" width={side === "call" ? bx : 510 - bx} height="100" />
            </clipPath>
            <clipPath id="clipWin">
              <rect x={side === "call" ? bx : 0} y="0" width={side === "call" ? 510 - bx : bx} height="100" />
            </clipPath>
          </defs>
          <path d={lossArea} fill="#e5484d" opacity=".2" />
          <path d={profitArea} fill="url(#simG)" />
          <line x1={X0} x2={X1} y1={ZERO} y2={ZERO} className="sim-zero" />
          <line x1={px(spot)} x2={px(spot)} y1={ZERO - 30} y2={BOT + 6} className="sim-mark" />
          <line x1={bx} x2={bx} y1={ZERO - 30} y2={BOT + 6} className="sim-mark win" />
          <path d={line} className="sim-line loss" clipPath="url(#clipLoss)" />
          <path d={line} className="sim-line win" clipPath="url(#clipWin)" />
          <text x={X0 + 2} y={ZERO - 5} className="sim-txt">Profit</text>
          <text x={X1 - 2} y={ZERO + 11} className="sim-txt" textAnchor="end">Loss</text>
          <text x={px(spot)} y={84} className="sim-txt" textAnchor="middle">Now</text>
          <text x={bx} y={84} className="sim-txt" textAnchor="middle">Breakeven</text>
          <g className="sim-cursor" style={{ transform: `translate(${px(at)}px, ${py(at)}px)` }}>
            <line x1="0" x2="0" y1={-py(at) + 8} y2="-7" className="sim-stem" />
            <circle r="6" className={profit >= 0 ? "win" : "loss"} />
          </g>
        </svg>
        <div className="sim-foot">
          <span>
            Your return would be
            <small className={profit >= 0 ? "win" : "loss"}>
              <Roll text={`${profit >= 0 ? "+" : "-"}${whole(Math.abs(profit))}`} /> {profit >= 0 ? "profit" : "loss"}
            </small>
          </span>
          <b className="ret-pill">
            <Roll text={whole(ret)} />
            <em><Roll text={`${(ret / amount).toFixed(1)}×`} /></em>
          </b>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Step 6 — printed ticket                                             */
/* ------------------------------------------------------------------ */

function FakeQR({ seed }: { seed: number }) {
  const cells = useMemo(() => {
    const N = 25;
    const rnd = mulberry32(seed);
    const out: string[] = [];
    const finder = (r: number, c: number) => {
      const inBox = (br: number, bc: number) => r >= br && r < br + 7 && c >= bc && c < bc + 7;
      return inBox(0, 0) || inBox(0, N - 7) || inBox(N - 7, 0);
    };
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const quiet =
          (r < 8 && c < 8) || (r < 8 && c >= N - 8) || (r >= N - 8 && c < 8) || (r > 9 && r < 15 && c > 9 && c < 15);
        const on = !finder(r, c) && !quiet && rnd() > 0.52;
        if (on) out.push(`M${c} ${r}h1v1h-1z`);
      }
    }
    return out.join("");
  }, [seed]);
  const eye = (x: number, y: number) => (
    <g key={`${x}-${y}`}>
      <rect x={x + 0.6} y={y + 0.6} width="5.8" height="5.8" rx="1.9" fill="none" stroke="#111" strokeWidth="1.2" />
      <rect x={x + 2.2} y={y + 2.2} width="2.6" height="2.6" rx="1" fill="#111" />
    </g>
  );
  return (
    <svg viewBox="-1.5 -1.5 28 28" className="qr" aria-label="Decorative QR code">
      <path d={cells} fill="#111" />
      {eye(0, 0)}
      {eye(18, 0)}
      {eye(0, 18)}
      <g transform="translate(10.3 10.3) scale(0.18)" color="#111">
        <path d="M12 2.2 20.5 7v10L12 21.8 3.5 17V7L12 2.2Z" stroke="currentColor" strokeWidth="2.2" fill="none" strokeLinejoin="round" />
        <path d="M7.200 9.100 12 6.400l4.800 2.700v5.600M7.400 12.600l4.400-2.500 2.200 1.300v5.200" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
      </g>
    </svg>
  );
}

type TicketData = {
  ticker: string; side: Side; strike: string; dateLong: string; slash: string; cost: string; size: string;
  breakeven: string; options: string; chance: string; days: number; ref: string; seed: number;
};

function TicketStep({
  data, asset, onEdit, onNew,
}: { data: TicketData; asset: (typeof ASSETS)[number]; onEdit: () => void; onNew: () => void }) {
  const [ready, setReady] = useState(false);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setReady(true), 2750);
    return () => clearTimeout(t);
  }, []);
  const title = `${data.ticker} ${data.strike} ${data.side === "call" ? "Call" : "Put"} ${data.slash}`;
  const share = async () => {
    const text = `I think ${data.ticker} will be ${data.side === "call" ? "above" : "below"} ${data.strike} by ${data.dateLong}.`;
    try {
      if (navigator.share) await navigator.share({ title, text });
      else {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1600);
      }
    } catch {
      /* dismissed */
    }
  };
  return (
    <div className="ticket-step">
      <div className="printer">
        <div className="slot">
          <span className={`slot-status ${ready ? "ready" : ""}`}>
            <i />
            <span key={String(ready)} className="blur-in">{ready ? "Your ticket is ready" : "Printing your ticket…"}</span>
          </span>
          <Logo size={15} className="slot-logo" />
        </div>
        <div className="paper-clip">
          <div className="paper">
            <h3>{title}</h3>
            <div className="paper-sentence">
              <span>You’re betting that</span>
              <b className="chip-l"><AssetIcon asset={asset} size={17} /> {data.ticker}</b>
              <span>will be</span>
              <b className="chip-l">
                <i className={`mini-ico ${data.side}`}><Arrow dir={data.side === "call" ? "up" : "down"} size={10} /></i>
                {data.side === "call" ? "above" : "below"}
              </b>
              <b className="chip-l">{data.strike}</b>
              <span>by</span>
              <b className="chip-l">{data.dateLong}</b>
            </div>
            <div className="perf"><Logo size={18} /></div>
            <dl className="paper-grid">
              <div><dt>Cost</dt><dd>{data.cost}</dd></div>
              <div><dt>Size</dt><dd>{data.size}</dd></div>
              <div><dt>Breakeven</dt><dd>{data.breakeven}</dd></div>
              <div><dt>Options</dt><dd>{data.options}</dd></div>
              <div><dt>Chance</dt><dd>{data.chance}</dd></div>
              <div><dt>Countdown</dt><dd><i className="amber" /> {data.days} Days</dd></div>
            </dl>
            <div className="scan">
              <span className="qr-box"><FakeQR seed={data.seed} /></span>
              <span className="scan-copy">
                <b>Scan to place your trade</b>
                <span><i>1</i> Open your <em>phone camera</em></span>
                <span><i>2</i> Confirm it in the <em>Dream app</em></span>
              </span>
            </div>
            <p className="paper-foot">
              Ref {data.ref}
              <br />
              Indicative pricing · Confirm in Dream
            </p>
          </div>
        </div>
      </div>
      <div className={`ticket-actions ${ready ? "show" : ""}`}>
        <button type="button" className="act primary">Open in Dream <Logo size={13} /></button>
        <button type="button" className="act"><XLogo size={11} /> Post</button>
        <button type="button" className="act" onClick={share}><Share size={12} /> {copied ? "Copied" : "Share"}</button>
        <button type="button" className="act" onClick={onEdit}><Redo size={12} /> Edit</button>
        <button type="button" className="act" onClick={onNew}>New ticket</button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* App shell                                                           */
/* ------------------------------------------------------------------ */

const TITLES = (name: string) => [
  "What do you want to trade?",
  "What’s your prediction?",
  `Where will ${name} be?`,
  "How soon do you think this happens?",
  "How much do you want to put in?",
  "",
];

export default function Dream() {
  const [step, setStep] = useState(0);
  const [assetIdx, setAssetIdx] = useState(DEFAULT_ASSET);
  const [side, setSide] = useState<Side | null>(null);
  const [strikeIdx, setStrikeIdx] = useState(3);
  const [days, setDays] = useState(30);
  const [amountIdx, setAmountIdx] = useState(DEFAULT_AMOUNT);
  const [drift, setDrift] = useState<number[]>(() => ASSETS.map(() => 1));
  const [scale, setScale] = useState(1);
  const typed = useRef({ buf: "", at: 0 });
  const [visited, setVisited] = useState(false);
  if (step > 0 && !visited) setVisited(true);

  const asset = ASSETS[assetIdx];
  const prices = useMemo(() => ASSETS.map((a, i) => a.price * drift[i]), [drift]);
  const spot = prices[assetIdx];
  const eff: Side = side ?? "call";
  const ladder = useMemo(() => strikes(asset.price, eff), [asset.price, eff]);
  const strike = ladder[Math.min(strikeIdx, ladder.length - 1)];
  const q = quote(spot, strike, days, eff);
  const amount = AMOUNTS[amountIdx];
  const d = dateAt(days);

  // fit the 1280×720 layout to the window
  useEffect(() => {
    const fit = () => {
      const s = clamp(Math.min(window.innerWidth / 1280, window.innerHeight / 720), 0, 1.5);
      const narrow = clamp(Math.min(window.innerWidth / 660, window.innerHeight / 720), 0.45, 1);
      const next = Math.max(s, narrow);
      UI_SCALE = next;
      setScale(next);
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  // live prices: a tiny random walk, paused once the ticket is printed
  useEffect(() => {
    if (step === 5) return;
    const id = setInterval(() => {
      setDrift((prev) => prev.map((v) => clamp(v * (1 + (Math.random() - 0.5) * 0.0009), 0.994, 1.006)));
    }, 1400);
    return () => clearInterval(id);
  }, [step]);

  const canNext = step !== 1 || side !== null;
  const next = useCallback(() => {
    setStep((s) => (s === 1 && side === null ? s : Math.min(5, s + 1)));
  }, [side]);
  const back = useCallback(() => setStep((s) => Math.max(0, s - 1)), []);
  const pickAsset = useCallback((i: number) => {
    setAssetIdx(i);
    setStrikeIdx(3);
  }, []);
  const pickSide = useCallback((s: Side) => {
    setSide(s);
    setStrikeIdx(3);
  }, []);
  const reset = () => {
    setStep(0);
    setSide(null);
    setStrikeIdx(3);
    setDays(30);
    setAmountIdx(DEFAULT_AMOUNT);
  };

  // keyboard
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key;
      if (k === "Enter") {
        if (step < 5) {
          e.preventDefault();
          next();
        }
        return;
      }
      if (k === "Escape" || (k === "Backspace" && step !== 0)) {
        back();
        return;
      }
      const dv = k === "ArrowDown" || k === "ArrowRight" ? 1 : k === "ArrowUp" || k === "ArrowLeft" ? -1 : 0;
      if (dv) {
        e.preventDefault();
        if (step === 0) pickAsset(clamp(assetIdx + dv, 0, ASSETS.length - 1));
        else if (step === 1) pickSide(dv < 0 ? "call" : "put");
        else if (step === 2) setStrikeIdx((i) => clamp(i + dv, 0, ladder.length - 1));
        else if (step === 3) setDays((v) => clamp(v + dv * (e.shiftKey ? 7 : 1), 1, MAX_DAYS));
        else if (step === 4) setAmountIdx((i) => clamp(i + dv, 0, AMOUNTS.length - 1));
        return;
      }
      if (step === 1 && (k === "1" || k === "2")) {
        pickSide(k === "1" ? "call" : "put");
        return;
      }
      if (step === 0 && /^[a-z]$/i.test(k)) {
        const now = performance.now();
        const t = typed.current;
        t.buf = now - t.at > 900 ? k.toLowerCase() : t.buf + k.toLowerCase();
        t.at = now;
        const hit = ASSETS.findIndex(
          (a) => a.name.toLowerCase().startsWith(t.buf) || a.ticker.toLowerCase().startsWith(t.buf),
        );
        if (hit >= 0) pickAsset(hit);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step, assetIdx, ladder.length, next, back, pickAsset, pickSide]);

  const subtitles = [
    "Pick an asset. Prices update live.",
    `${asset.name} is currently at ${money(spot, asset.price)}`,
    `Pick the price level you think ${asset.ticker} will ${eff === "call" ? "rise above" : "fall below"}.`,
    `${asset.name} ${eff === "call" ? "above" : "below"} ${money(strike, asset.price)}`,
    "You can never lose more than you put in.",
    "",
  ];
  const titles = TITLES(asset.name);

  const options = amount / q.premium;
  const ticket: TicketData = {
    ticker: asset.ticker,
    side: eff,
    strike: money(strike, asset.price),
    dateLong: d.long,
    slash: d.slash,
    cost: whole(amount),
    size: whole(options * spot),
    breakeven: money(q.breakeven, asset.price),
    options: options >= 100 ? options.toFixed(1) : options.toFixed(3),
    chance: `${Math.round(q.chance * 100)}%`,
    days,
    ref: `DRM-${String(d.month + 1).padStart(2, "0")}${String(d.day).padStart(2, "0")}-${(
      (assetIdx * 7919 + Math.round(strike * 100) * 31 + amount * 17 + days) % 1679616
    )
      .toString(36)
      .toUpperCase()
      .padStart(4, "0")}R`,
    seed: assetIdx * 1000 + Math.round(strike) + days * 13 + amount,
  };

  const shown = useNarrow(step);

  const renderStep = (n: number, leaving = false) => {
    switch (n) {
      case 0:
        return <AssetStep index={assetIdx} setIndex={pickAsset} prices={prices} intro={!leaving && !visited} />;
      case 1:
        return <SideStep name={asset.name} side={side} pick={pickSide} />;
      case 2:
        return (
          <PriceStep
            ladder={ladder} index={Math.min(strikeIdx, ladder.length - 1)} setIndex={setStrikeIdx}
            spot={spot} base={asset.price} side={eff} days={days} name={asset.name}
          />
        );
      case 3:
        return <DateStep days={days} setDays={setDays} premium={q.premium} chance={q.chance} />;
      case 4:
        return (
          <AmountStep
            index={amountIdx} setIndex={setAmountIdx} spot={spot} strike={strike} side={eff}
            premium={q.premium} breakeven={q.breakeven} ticker={asset.ticker} expiry={d.short} base={asset.price}
          />
        );
      default:
        return <TicketStep data={ticket} asset={asset} onEdit={() => setStep(4)} onNew={reset} />;
    }
  };

  // sentence chips
  const slots: { key: string; filled: boolean; node: React.ReactNode }[] = [
    { key: "asset", filled: true, node: <><AssetIcon asset={asset} size={15} /> {asset.ticker}</> },
    {
      key: "side",
      filled: side !== null,
      node: <><Arrow dir={eff === "call" ? "up" : "down"} size={12} /> {eff === "call" ? "above" : "below"}</>,
    },
    { key: "strike", filled: step >= 2, node: <Roll text={money(strike, asset.price)} /> },
    { key: "date", filled: step >= 3, node: <Roll text={d.short} /> },
    { key: "amount", filled: step >= 4, node: <Roll text={whole(amount)} /> },
  ];
  const words = ["I think", "will be", "", "by", "with"];

  return (
    <main className="app">
      <Background />
      <div className="ui" style={{ zoom: scale }}>
        <header className="top">
          <a className="brand" href="#" onClick={(e) => { e.preventDefault(); reset(); }}>
            <Logo size={21} /> Dream
          </a>
          <nav className="dots" aria-label="Progress">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <button
                key={i}
                type="button"
                aria-label={`Step ${i + 1}`}
                aria-current={i === step}
                className={i === step ? "on" : i < step ? "done" : ""}
                onClick={() => i < step && setStep(i)}
                tabIndex={i < step ? 0 : -1}
              />
            ))}
          </nav>
          <div className="download">
            <span>Download</span>
            <button type="button" aria-label="Download for iOS"><Apple size={13} /></button>
            <button type="button" aria-label="Download for Android"><Play size={13} /></button>
          </div>
        </header>

        <section className={`lead ${step === 5 ? "gone" : ""}`}>
          <div className="headline">
            {shown.prev !== null && shown.prev < 5 && (
              <div className="head-item leaving" key={`p${shown.prev}`}>
                <h1>{titles[shown.prev]}</h1>
                <p>{subtitles[shown.prev]}</p>
              </div>
            )}
            {step < 5 && (
              <div className="head-item entering" key={`c${step}`}>
                <h1>{titles[step]}</h1>
                <p>{subtitles[step]}</p>
              </div>
            )}
          </div>
          <div className="sentence">
            {slots.map((s, i) => (
              <span className="sent-part" key={s.key}>
                {words[i] && <span className="word">{words[i]}</span>}
                {s.filled ? (
                  <button
                    type="button"
                    className={`chip ${i === step ? "current" : ""}`}
                    onClick={() => i !== step && setStep(i)}
                  >
                    {s.node}
                  </button>
                ) : (
                  <span className={`chip empty ${i === step ? "current" : ""}`} />
                )}
              </span>
            ))}
          </div>
        </section>

        <section className={`stage s${step}`}>
          {shown.prev !== null && (
            <div className="stage-item leaving" key={`p${shown.prev}`} inert>
              {renderStep(shown.prev, true)}
            </div>
          )}
          <div className="stage-item entering" key={`c${step}`}>
            {renderStep(step)}
          </div>
        </section>

        <div className={`bar ${step === 5 ? "gone" : ""} ${step > 0 ? "with-back" : ""}`}>
          <button type="button" className="back" onClick={back} aria-label="Back" tabIndex={step > 0 ? 0 : -1}>
            <Arrow size={18} />
          </button>
          <button type="button" className={`cta ${canNext ? "" : "idle"}`} onClick={next} disabled={!canNext}>
            <span key={step === 4 ? "print" : canNext ? "go" : "pick"} className="blur-in">
              {step === 4 ? "Print my ticket" : canNext ? "Continue" : "Pick a side"}
            </span>
            {canNext && <EnterKey size={15} />}
          </button>
        </div>

        <footer className="foot">
          <span>© 2026 Not A Dream Inc.</span>
          <span className="foot-links">
            <a href="#" aria-label="X"><XLogo size={13} /></a>
            <a href="#" aria-label="Discord"><Discord size={16} /></a>
            <a href="#">Mail <Copy size={12} /></a>
          </span>
        </footer>
      </div>
    </main>
  );
}
