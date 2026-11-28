import type { Asset } from "../lib/pricing";

type P = { size?: number; className?: string };

export function Logo({ size = 20, className }: P) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M11.200 2.700a1.700 1.700 0 0 1 1.600 0l6.600 3.700c.5.300.900.900.900 1.500v8.200c0 .600-.300 1.200-.900 1.500l-6.600 3.700a1.700 1.700 0 0 1-1.600 0l-6.600-3.700a1.700 1.700 0 0 1-.9-1.500V7.900c0-.600.400-1.200.900-1.500l6.600-3.700Z"
        stroke="currentColor"
        strokeWidth="1.800"
        strokeLinejoin="round"
      />
      <path
        d="M8.300 4.700 16.200 9.200v9.300M5 7.300l7.500 4.300v9M4.300 16.400l7.900-4.600"
        stroke="currentColor"
        strokeWidth="1.700"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function EnterKey({ size = 15 }: P) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true">
      <rect width="16" height="16" rx="4.2" fill="#15161a" />
      <path
        d="M11 4.6v3.6a1.4 1.4 0 0 1-1.4 1.4H5.4m0 0 1.9-1.9M5.4 9.6l1.9 1.9"
        stroke="#f1eee7"
        strokeWidth="1.5"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Arrow({ size = 14, dir = "left" }: P & { dir?: "left" | "up" | "down" }) {
  const rot = dir === "left" ? 0 : dir === "up" ? 90 : -90;
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{ transform: `rotate(${rot}deg)` }} aria-hidden="true">
      <path d="M13 8H3.5m0 0L7.6 3.9M3.5 8l4.1 4.1" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Info({ size = 13 }: P) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="6.2" stroke="currentColor" strokeWidth="1.4" />
      <path d="M8 7.2v4M8 4.9v.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function Apple({ size = 13 }: P) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M16.6 12.7c0-2.3 1.9-3.4 2-3.5-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.1-2.8.9-3.5.9-.7 0-1.8-.8-3-.8-1.5 0-3 .9-3.800 2.300-1.600 2.800-.4 7 1.200 9.300.8 1.100 1.700 2.400 2.900 2.300 1.200 0 1.600-.7 3-.7s1.800.7 3 .7 2-1.100 2.800-2.300c.9-1.300 1.200-2.500 1.300-2.600-.1 0-2.500-1-2.500-3.800ZM14.300 5.800c.6-.800 1.100-1.900.9-3-1 0-2.100.6-2.800 1.400-.6.700-1.100 1.800-1 2.900 1.100.100 2.200-.500 2.900-1.300Z" />
    </svg>
  );
}

export function Play({ size = 13 }: P) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 3.300v17.400l9-8.700-9-8.700Z" fill="#3b82f6" />
      <path d="m4 3.300 12.200 6.300L13 12 4 3.300Z" fill="#22c55e" />
      <path d="m4 20.700 12.200-6.300L13 12l-9 8.700Z" fill="#ef4444" />
      <path d="m16.200 9.600 4 2.100c.5.300.5.900 0 1.200l-4 1.500L13 12l3.200-2.400Z" fill="#f5b82e" />
    </svg>
  );
}

export function XLogo({ size = 13 }: P) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M17.800 3h3.100l-6.800 7.700L22 21h-6.200l-4.900-6.300L5.300 21H2.200l7.200-8.300L1.800 3h6.400l4.400 5.800L17.800 3Zm-1.100 16.200h1.700L7.200 4.700H5.400l11.300 14.500Z" />
    </svg>
  );
}

export function Discord({ size = 15 }: P) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M19.600 5.600A17 17 0 0 0 15.400 4.300l-.5 1.100a15.700 15.700 0 0 0-5.800 0l-.5-1.100a17 17 0 0 0-4.200 1.300C1.700 9.700 1 13.600 1.300 17.500a17 17 0 0 0 5.200 2.600l1.100-1.800c-.6-.2-1.200-.5-1.700-.8l.4-.3a12.200 12.200 0 0 0 11.400 0l.4.300c-.5.300-1.100.6-1.700.8l1.100 1.800a17 17 0 0 0 5.200-2.600c.4-4.500-.700-8.400-3.100-11.900ZM8.700 15.100c-1 0-1.900-.9-1.900-2.100s.8-2.100 1.900-2.100 1.900 1 1.900 2.100-.8 2.100-1.900 2.100Zm6.600 0c-1 0-1.900-.9-1.900-2.100s.8-2.100 1.900-2.100 1.900 1 1.900 2.100-.8 2.100-1.900 2.100Z" />
    </svg>
  );
}

export function Copy({ size = 12 }: P) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="5.200" y="5.200" width="8.300" height="8.300" rx="2" stroke="currentColor" strokeWidth="1.4" />
      <path d="M10.800 2.800H4.600A1.800 1.800 0 0 0 2.800 4.600v6.200" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export function Share({ size = 13 }: P) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M8 10V2.600m0 0L5.300 5.300M8 2.600l2.700 2.700M3 9.500v2.300A1.200 1.200 0 0 0 4.200 13h7.600a1.200 1.200 0 0 0 1.200-1.200V9.500" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Redo({ size = 13 }: P) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M13 8a5 5 0 1 1-1.500-3.600M13 2.800v2.900h-2.900" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="m6.300 9.700 3.200-3.200" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function EventIcon({ kind, size = 16 }: P & { kind: string }) {
  const common = { width: size, height: size, viewBox: "0 0 16 16", fill: "currentColor" } as const;
  if (kind === "bank")
    return (
      <svg {...common} aria-hidden="true">
        <path d="M8 1.500 1.800 5v1.300h12.400V5L8 1.500ZM3.200 7.300h1.900v4.400H3.200V7.300Zm3.850 0h1.900v4.400h-1.900V7.300Zm3.850 0h1.900v4.400h-1.900V7.300ZM1.800 12.700h12.400v1.800H1.800v-1.800Z" />
      </svg>
    );
  if (kind === "chart")
    return (
      <svg {...common} aria-hidden="true">
        <rect x="2.200" y="8" width="1.700" height="5.500" rx=".5" />
        <rect x="5.600" y="4.500" width="1.700" height="9" rx=".5" />
        <rect x="9" y="6.500" width="1.700" height="7" rx=".5" />
        <rect x="12.400" y="9" width="1.700" height="4.500" rx=".5" />
      </svg>
    );
  if (kind === "doc")
    return (
      <svg {...common} aria-hidden="true">
        <path d="M4.200 1.500h5l3.600 3.600v8a1.400 1.400 0 0 1-1.400 1.400H4.200a1.400 1.400 0 0 1-1.400-1.400V2.900a1.400 1.400 0 0 1 1.400-1.400Zm1.300 7.100v1.200h5V8.600h-5Zm0 2.600v1.200h3.400v-1.200H5.500Z" />
      </svg>
    );
  if (kind === "flag")
    return (
      <svg {...common} aria-hidden="true">
        <path d="M3 1.800h1.500v.7h8.300l-1.700 3.200 1.700 3.200H4.500v5.300H3V1.800Z" />
      </svg>
    );
  return (
    <svg {...common} aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M4.300 1.800h7.400a2.500 2.500 0 0 1 2.500 2.500v7.400a2.500 2.500 0 0 1-2.500 2.500H4.300a2.500 2.500 0 0 1-2.500-2.500V4.300a2.500 2.500 0 0 1 2.500-2.500ZM8 4.200a3.800 3.800 0 1 0 0 7.600 3.800 3.800 0 0 0 0-7.600Zm.6 1.600v2l1.500.9-.6 1-2.100-1.300V5.800h1.200Z"
      />
    </svg>
  );
}

export function AssetIcon({ asset, size = 20 }: { asset: Asset; size?: number }) {
  if (asset.ticker === "HYPE") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="12" fill="#0a2a2a" />
        <path
          d="M4.200 7.600c0-.900.900-1.400 1.700-1L12 10.200l6.100-3.600c.800-.400 1.700.100 1.700 1v8.800c0 .900-.900 1.400-1.700 1L12 13.800l-6.100 3.600c-.800.400-1.700-.100-1.700-1V7.600Z"
          fill="#97fce4"
          stroke="#97fce4"
          strokeWidth="1.600"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <span
      className="asset-ico"
      style={{ width: size, height: size, background: asset.color, fontSize: size * 0.56 }}
      aria-hidden="true"
    >
      {asset.glyph}
    </span>
  );
}
