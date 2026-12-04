// When the hero canvas draws. Pure, so it is tested without a browser; the component only wires events to it.

/** About 30 frames a second, like the artifact. */
export const FPS = 30;

/** The still frame for reduced motion: a moment where the idle pose is neutral. */
export const STILL_T = 0.37;

export interface Visibility {
  /** The canvas is on screen (IntersectionObserver). */
  onScreen: boolean;
  /** The tab is in the foreground. */
  tabVisible: boolean;
  /** `prefers-reduced-motion: reduce`. */
  reducedMotion: boolean;
}

/** Run the animation loop only while someone can see it and has not asked for less motion. */
export function shouldAnimate(v: Visibility): boolean {
  return v.onScreen && v.tabVisible && !v.reducedMotion;
}

/** Draw a still frame (once, and again when the props change) while the loop is off but the canvas is shown. */
export function shouldDrawStill(v: Visibility): boolean {
  return v.onScreen && v.tabVisible && v.reducedMotion;
}

/** Is the next frame due? `last` is the time of the previous frame in seconds, or null before the first. */
export function frameDue(now: number, last: number | null, fps: number = FPS): boolean {
  return last === null || now - last >= 1 / fps - 1e-6;
}
