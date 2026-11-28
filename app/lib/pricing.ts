// Deterministic helpers + toy option pricing used by the trade wizard.
// Everything here is pure so it is safe to call during render.

export type Asset = {
  name: string;
  ticker: string;
  price: number;
  color: string;
  glyph: string;
};

export const ASSETS: Asset[] = [
  { name: "Bitcoin", ticker: "BTC", price: 118420.5, color: "#f7931a", glyph: "₿" },
  { name: "Ethereum", ticker: "ETH", price: 4312.18, color: "#8a92b2", glyph: "Ξ" },
  { name: "Solana", ticker: "SOL", price: 214.37, color: "#9b6bff", glyph: "S" },
  { name: "XRP", ticker: "XRP", price: 2.91, color: "#c9ced6", glyph: "✕" },
  { name: "Dogecoin", ticker: "DOGE", price: 0.2614, color: "#c8a23c", glyph: "Ð" },
  { name: "Hyperliquid", ticker: "HYPE", price: 84.96, color: "#97fce4", glyph: "" },
  { name: "Chainlink", ticker: "LINK", price: 23.48, color: "#6d8df7", glyph: "⬡" },
  { name: "Avalanche", ticker: "AVAX", price: 31.72, color: "#e84142", glyph: "A" },
  { name: "Sui", ticker: "SUI", price: 3.87, color: "#6fbcf0", glyph: "S" },
  { name: "Cardano", ticker: "ADA", price: 0.842, color: "#3468d1", glyph: "₳" },
];

export const DEFAULT_ASSET = 5;

// "Today" is pinned so server and client render the same thing.
export const TODAY = Date.UTC(2026, 9, 9);
export const DAY = 86400000;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function dateAt(days: number) {
  const d = new Date(TODAY + days * DAY);
  const m = d.getUTCMonth();
  return {
    day: d.getUTCDate(),
    month: m,
    year: d.getUTCFullYear(),
    weekday: WEEKDAYS[d.getUTCDay()],
    dow: d.getUTCDay(),
    short: `${MONTHS[m]} ${d.getUTCDate()}`,
    monthShort: MONTHS[m],
    long: `${MONTHS_LONG[m]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`,
    monthLong: MONTHS_LONG[m],
    slash: `${m + 1}/${d.getUTCDate()}`,
  };
}

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function cdf(x: number) {
  // Abramowitz–Stegun approximation of the normal CDF
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const d = 0.3989423 * Math.exp((-x * x) / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return x > 0 ? 1 - p : p;
}

const VOL = 1.0;

export function quote(spot: number, strike: number, days: number, side: "call" | "put") {
  const T = Math.max(days, 0.5) / 365;
  const sd = VOL * Math.sqrt(T);
  const d1 = Math.log(spot / strike) / sd + sd / 2;
  const d2 = d1 - sd;
  const call = spot * cdf(d1) - strike * cdf(d2);
  if (side === "call") {
    return { premium: call, chance: cdf(d2), breakeven: strike + call };
  }
  const put = call - spot + strike;
  return { premium: put, chance: cdf(-d2), breakeven: strike - put };
}

// Strike ladder around the spot price, in "nice" increments.
export function strikes(spot: number, side: "call" | "put") {
  const pct = [3, 5, 7, 9, 12, 13, 15, 18, 20, 24, 29, 35, 41, 47, 53, 65, 77];
  const out: number[] = [];
  const step = niceStep(spot);
  for (const p of pct) {
    const raw = side === "call" ? spot * (1 + p / 100) : spot * (1 - p / 100);
    const k = Number((Math.round(raw / step) * step).toFixed(4));
    if (k > 0 && !out.includes(k)) out.push(k);
  }
  return out;
}

function niceStep(spot: number) {
  if (spot >= 20000) return 500;
  if (spot >= 2000) return 50;
  if (spot >= 200) return 5;
  if (spot >= 20) return 1;
  if (spot >= 2) return 0.05;
  if (spot >= 0.2) return 0.005;
  return 0.0005;
}

export function money(v: number, spot?: number) {
  const ref = spot ?? v;
  const digits = ref >= 2 ? 2 : ref >= 0.2 ? 3 : 4;
  return (
    "$" +
    Math.abs(v).toLocaleString("en-US", {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    })
  );
}

export function money3(v: number) {
  return "$" + v.toLocaleString("en-US", { minimumFractionDigits: 3, maximumFractionDigits: 3 });
}

export function whole(v: number) {
  return "$" + Math.round(v).toLocaleString("en-US");
}

// Amount ruler: $5 steps to $100, $10 to $500, $25 to $1000, $100 to $5000.
export const AMOUNTS: number[] = (() => {
  const a: number[] = [];
  for (let v = 10; v < 100; v += 5) a.push(v);
  for (let v = 100; v < 500; v += 10) a.push(v);
  for (let v = 500; v < 1000; v += 25) a.push(v);
  for (let v = 1000; v <= 5000; v += 100) a.push(v);
  return a;
})();
export const AMOUNT_LABELS = [10, 25, 50, 100, 250, 500, 1000, 2500, 5000];
export const DEFAULT_AMOUNT = AMOUNTS.indexOf(100);

export type TimelineEvent = { day: number; kind: "bank" | "chart" | "doc" | "flag" | "clock"; label: string };

export const EVENTS: TimelineEvent[] = [
  { day: 0, kind: "clock", label: "Today" },
  { day: 18, kind: "bank", label: "Fed decision" },
  { day: 28, kind: "chart", label: "US jobs report" },
  { day: 49, kind: "doc", label: "Options expiry" },
  { day: 56, kind: "chart", label: "US jobs report" },
  { day: 61, kind: "bank", label: "Fed decision" },
  { day: 77, kind: "flag", label: "Holiday" },
  { day: 91, kind: "chart", label: "US jobs report" },
  { day: 110, kind: "bank", label: "Fed decision" },
  { day: 140, kind: "doc", label: "Options expiry" },
];

export const MAX_DAYS = 180;
