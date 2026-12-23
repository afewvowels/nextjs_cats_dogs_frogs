"use client";
import { useEffect, useRef } from "react";
import { drawArt } from "@/lib/art";

/** One dot of dither per CSS pixel, so the pattern stays even at any size. */
export default function CardArt({ id, className }: { id: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let last = "";
    const draw = () => {
      const w = Math.round(el.clientWidth), h = Math.round(el.clientHeight), key = `${w}x${h}`;
      if (w && h && key !== last) { last = key; drawArt(el, id, w, h); }
    };
    draw();
    // The bark is lettering, so draw it again once its font is in.
    if (id === "big-bark") document.fonts.load("21px 'Magic Pixel'").then(() => { last = ""; draw(); }, () => {});
    const ro = new ResizeObserver(draw);
    ro.observe(el);
    return () => ro.disconnect();
  }, [id]);
  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
