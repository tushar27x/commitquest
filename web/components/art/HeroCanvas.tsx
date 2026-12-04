"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import type { Archetype, Mood } from "@/lib/api/types";
import { FRAME_H, FRAME_W, createEngine, renderFrame, renderMoodOf, type Engine } from "@/lib/hero-canvas/render";
import { FPS, STILL_T, frameDue, shouldAnimate, shouldDrawStill, type Visibility } from "@/lib/hero-canvas/playback";

export interface HeroCanvasProps {
  archetype: Archetype;
  /** The PEAK level: gear follows it, so a level-down keeps the items (#81). */
  level: number;
  /** FAINTED is not drawn here (see `HeroArt`); it falls back to OKAY. */
  mood?: Mood;
  /** Integer scale: ×1 (96×128), ×2 (192×256) or ×3 (288×384). */
  scale?: 1 | 2 | 3;
  /** Accessible name. Without one the canvas is decorative and hidden from assistive tech. */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

/** A hero drawn by code with the gear of its peak level (spec 005). Same size and look rules as `HeroSprite`. */
export function HeroCanvas({ archetype, level, mood = "OKAY", scale = 1, label, className = "", style }: HeroCanvasProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<Engine | null>(null);
  const renderMood = renderMoodOf(mood) ?? "okay";

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const eng = (engine.current ??= createEngine());
    const image = ctx.createImageData(FRAME_W, FRAME_H);
    const pixels = new Uint32Array(image.data.buffer);
    const reduce = typeof window.matchMedia === "function" ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
    const state: Visibility = { onScreen: true, tabVisible: document.visibilityState !== "hidden", reducedMotion: reduce?.matches ?? false };
    const origin = performance.now();
    let raf = 0;
    let last: number | null = null;

    const draw = (t: number) => {
      // The hungry bubble is HTML on Home, so the canvas leaves it out.
      renderFrame(eng, archetype, t, renderMood, level);
      pixels.set(eng.buf);
      ctx.putImageData(image, 0, 0);
    };
    const tick = (ms: number) => {
      raf = 0;
      if (!shouldAnimate(state)) return;
      const now = (ms - origin) / 1000;
      if (frameDue(now, last, FPS)) {
        last = now;
        draw(now);
      }
      raf = requestAnimationFrame(tick);
    };
    const update = () => {
      if (shouldAnimate(state)) {
        if (!raf) raf = requestAnimationFrame(tick);
      } else {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        if (shouldDrawStill(state)) draw(STILL_T);
      }
    };

    const observer = typeof IntersectionObserver === "function" ? new IntersectionObserver((entries) => {
      state.onScreen = entries[entries.length - 1].isIntersecting;
      update();
    }) : null;
    observer?.observe(el);
    const onVisibility = () => {
      state.tabVisible = document.visibilityState !== "hidden";
      update();
    };
    const onMotion = () => {
      state.reducedMotion = reduce?.matches ?? false;
      update();
    };
    document.addEventListener("visibilitychange", onVisibility);
    reduce?.addEventListener("change", onMotion);
    draw(state.reducedMotion ? STILL_T : 0);
    update();
    return () => {
      if (raf) cancelAnimationFrame(raf);
      observer?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      reduce?.removeEventListener("change", onMotion);
    };
  }, [archetype, level, renderMood]);

  const a11y = label ? { role: "img", "aria-label": label } : { "aria-hidden": true };
  return (
    <canvas
      {...a11y}
      ref={canvas}
      width={FRAME_W}
      height={FRAME_H}
      className={`hero-canvas ${className}`}
      style={{ display: "block", flexShrink: 0, width: FRAME_W * scale, height: FRAME_H * scale, imageRendering: "pixelated", ...style }}
    />
  );
}
