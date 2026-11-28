"use client";

import { useEffect, useRef } from "react";
import { mulberry32 } from "../lib/pricing";

/**
 * Night meadow backdrop. The scene is a single still image; two sparse star
 * layers are painted once and cross-fade in CSS so the sky twinkles without
 * any per-frame work.
 */
export default function Background() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layers = Array.from(root.current!.querySelectorAll("canvas"));
    let timer = 0;
    const build = () => {
      const W = window.innerWidth;
      const H = window.innerHeight;
      const rnd = mulberry32(20261009);
      layers.forEach((c) => {
        c.width = W;
        c.height = H;
        const g = c.getContext("2d")!;
        const count = Math.round((W * H) / 9000);
        for (let i = 0; i < count; i++) {
          g.globalAlpha = 0.25 + rnd() * 0.55;
          g.fillStyle = "#cfe0ff";
          g.beginPath();
          g.arc(rnd() * W, Math.pow(rnd(), 1.2) * H * 0.62, 0.4 + rnd() * 0.55, 0, Math.PI * 2);
          g.fill();
        }
      });
    };
    const onResize = () => {
      clearTimeout(timer);
      timer = window.setTimeout(build, 200);
    };
    build();
    window.addEventListener("resize", onResize);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <div ref={root} className="bg" aria-hidden="true">
      <div className="bg-plate" />
      <canvas className="bg-layer twinkle" />
      <canvas className="bg-layer twinkle late" />
    </div>
  );
}
