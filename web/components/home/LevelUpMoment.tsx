"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { HeroArt } from "@/components/art/HeroArt";
import { drawLevelUpEffects, EFFECT_HEIGHT, EFFECT_WIDTH, GEAR_SWAP_MS } from "@/lib/hero-canvas/level-up-fx";
import { celebrationDuration, type LevelUpCelebration } from "@/lib/level-up";

const motionQuery = "(prefers-reduced-motion: reduce)";

function subscribeMotion(update: () => void) {
  const preference = window.matchMedia(motionQuery);
  preference.addEventListener("change", update);
  return () => preference.removeEventListener("change", update);
}

export function LevelUpMoment({ celebration }: { celebration?: LevelUpCelebration }) {
  return (
    <div role="status" aria-atomic="true" className="pointer-events-none absolute inset-x-4 top-[16%] z-10 flex justify-center text-center">
      {celebration && (
        <div className="max-w-full bg-night/95 px-3 py-2 text-bone shadow-px">
          <p className="font-display text-[11px] text-gold md:text-[15px]">LEVEL UP! · LV {celebration.level}</p>
          {celebration.items.length > 0 && (
            <p className="break-words text-lg leading-tight md:text-xl">
              NEW: {celebration.items.map((item) => item.name).join(" · ")}
            </p>
          )}
          <p aria-hidden className="mt-1 hidden text-lg leading-none text-muted motion-safe:block">Look how far we’ve come.</p>
        </div>
      )}
    </div>
  );
}

export function LevelUpArt({ celebration, level, scale }: { celebration: LevelUpCelebration; level: number; scale: 1 | 2 }) {
  const reduced = useSyncExternalStore(subscribeMotion, () => window.matchMedia(motionQuery).matches, () => true);
  if (reduced) return <HeroArt archetype={celebration.archetype} level={level} scale={scale} />;
  return <AnimatedLevelUpArt celebration={celebration} level={level} scale={scale} />;
}

function AnimatedLevelUpArt({ celebration, level, scale }: { celebration: LevelUpCelebration; level: number; scale: 1 | 2 }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    const swap = window.setTimeout(() => setRevealed(true), GEAR_SWAP_MS);
    if (!ctx) return () => window.clearTimeout(swap);

    const start = performance.now();
    const duration = celebrationDuration(celebration);
    let frame = 0;
    const tick = (now: number) => {
      const elapsed = now - start;
      if (elapsed >= duration) {
        ctx.clearRect(0, 0, EFFECT_WIDTH, EFFECT_HEIGHT);
        return;
      }
      if (document.visibilityState === "visible") drawLevelUpEffects(ctx, elapsed / 1000, celebration);
      frame = requestAnimationFrame(tick);
    };
    drawLevelUpEffects(ctx, 0, celebration);
    frame = requestAnimationFrame(tick);
    return () => {
      window.clearTimeout(swap);
      cancelAnimationFrame(frame);
    };
  }, [celebration]);

  const gearLevel = celebration.items.length > 0 && !revealed ? celebration.previousPeak : level;
  return (
    <>
      <div className="level-up-hop">
        <HeroArt archetype={celebration.archetype} level={gearLevel} scale={scale} />
      </div>
      <canvas
        ref={canvas}
        aria-hidden
        data-level-up-effects={celebration.archetype}
        className="pointer-events-none absolute [image-rendering:pixelated]"
        width={EFFECT_WIDTH}
        height={EFFECT_HEIGHT}
        style={{ left: -24 * scale, top: -16 * scale, width: EFFECT_WIDTH * scale, height: EFFECT_HEIGHT * scale }}
      />
    </>
  );
}
