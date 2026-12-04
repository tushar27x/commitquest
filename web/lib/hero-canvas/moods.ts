// Moods and the shared animation rig. The level-up moment (#92) is not part of this renderer.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type MoodDef = Record<string, any>;
export const MOODS: Record<string, MoodDef> = {
  happy:    { label: 'HAPPY',    br: 2.2,  amp: 1.0,  hop: 0.9, slump: 0,   headDrop: 0,   desat: 0,    eyes: 'open',   brow: 'up',    mouth: 'smile', orb: 1.25, blush: true,  sparkle: true },
  okay:     { label: 'OKAY',     br: 1.9,  amp: 0.8,  hop: 0,   slump: 0,   headDrop: 0,   desat: 0,    eyes: 'open',   brow: 'flat',  mouth: 'soft',  orb: 1.0 },
  weak:     { label: 'WEAK',     br: 1.3,  amp: 0.55, hop: 0,   slump: 1.3, headDrop: 0.8, desat: 0.38, eyes: 'half',   brow: 'worry', mouth: 'frown', orb: 0.4, sweat: true },
  hungry:   { label: 'HUNGRY',   br: 2.0,  amp: 0.9,  hop: 0,   slump: 0.4, headDrop: 0.3, desat: 0.1,  eyes: 'open',   brow: 'worry', mouth: 'flat',  orb: 0.7, bubble: true, shake: true },
  sleeping: { label: 'SLEEPING', br: 0.95, amp: 0.7,  hop: 0,   slump: 1.2, headDrop: 2.0, desat: 0.1,  eyes: 'closed', brow: 'flat',  mouth: 'o',     orb: 0.35, zzz: true },
  pumped:   { label: 'PUMPED',       br: 2.8, amp: 1.2, hop: 1.7, slump: 0,   headDrop: 0,   desat: 0,    eyes: 'star',   brow: 'up',   mouth: 'smile', orb: 1.45, blush: true, speed: true, sparkle: true },
  onfire:   { label: 'ON FIRE',      br: 2.5, amp: 1.1, hop: 0.6, slump: 0,   headDrop: 0,   desat: 0,    eyes: 'open',   brow: 'up',   mouth: 'smile', orb: 1.5, flame: true, tremble: true },
  nightowl: { label: 'NIGHT OWL',    br: 1.2, amp: 0.6, hop: 0,   slump: 0.9, headDrop: 0.9, desat: 0.12, eyes: 'half',   brow: 'flat', mouth: 'soft',  orb: 0.7, bags: true, moon: true, coffee: true },
  welcome:  { label: 'WELCOME BACK', br: 2.2, amp: 1.0, hop: 1.1, slump: 0,   headDrop: 0,   desat: 0,    eyes: 'open',   brow: 'up',   mouth: 'smile', orb: 1.1, blush: true, hi: true, hearts: true },
  proud:    { label: 'PROUD',        br: 1.7, amp: 0.9, hop: 0.3, slump: 0,   headDrop: 0,   desat: 0,    eyes: 'open',   brow: 'up',   mouth: 'smile', orb: 1.35, blush: true, crown: true, confetti: true },
  relaxed:  { label: 'RELAXED',      br: 1.0, amp: 0.6, hop: 0,   slump: 0.9, headDrop: 0.5, desat: 0,    eyes: 'happy',  brow: 'flat', mouth: 'smile', orb: 0.8, blush: true, tea: true, leaves: true, cushion: true }
};

export function makeRig(t: number, mood: string) {
  const M = MOODS[mood], w = t * M.br, b = Math.sin(w);
  const luHop = 0;
  const hop = (M.hop ? -Math.abs(Math.sin(t * 3.1)) * M.hop : 0) + luHop;
  const shk = M.tremble ? Math.sin(t * 70) * 0.28 : (M.shake && (t % 3.4) < 0.45 ? Math.sin(t * 60) * 0.35 : 0);
  const by = b * 0.55 * M.amp + M.slump + hop;
  return {
    t, M, w, b, hop, bx: shk, by,
    hy: by + Math.sin(w - 0.8) * 0.5 * M.amp + M.headDrop,
    cb: b * 0.35 * M.amp,
    sx1: Math.sin(t * 1.9) * 0.9, sx2: Math.sin(t * 1.9 - 0.7) * 1.2, sx3: Math.sin(t * 1.9 - 1.4) * 1.5,
    blink: (t % 3.9) < 0.13,
    eyeDx: Math.round(Math.sin(t * 0.55) * 2) / 2,
    pulse: 0.5 + 0.5 * Math.sin(t * 3.2),
    sing: (mood === 'happy' || mood === 'okay') && (t % 5.5) < 1.9
  };
}

export type Rig = ReturnType<typeof makeRig> & { head?: unknown; hxx?: number; hcy?: number };
