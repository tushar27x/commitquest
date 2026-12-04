// Ported from the Hero Roster v2 artifact (docs: spec 005). Colours are packed ABGR for a Uint32Array frame buffer.
export const UW = 48, UH = 64, D = 2, PW = 96, PH = 128;

export function pack(r: number, g: number, b: number, a: number) { return (((a << 24) | (b << 16) | (g << 8) | r) >>> 0); }
export function P(h: string, a?: number) { const n = parseInt(h.slice(1), 16); return pack((n >> 16) & 255, (n >> 8) & 255, n & 255, a == null ? 255 : a); }
export function unpack(c: number) { return [c & 255, (c >> 8) & 255, (c >> 16) & 255, (c >>> 24) & 255]; }
export function R(arr: string[]) { return arr.map((h: string) => P(h)); }

// ---- ramps: [shadow, base, light, highlight] ----
export const SKIN = R(['#b06a46', '#dca070', '#f2c392', '#ffe5c0']);
export const TAN = R(['#8e4a2c', '#c07a4c', '#e0a070', '#f6c898']);
export const PALE = R(['#a8806a', '#d9b090', '#f0cfb2', '#fff0dc']);
export const ROBE = R(['#6f2a1c', '#c8601f', '#ee9a44', '#ffcc78']);
export const CREAM = R(['#a39580', '#d6c9ae', '#f0e5cc', '#fffaf0']);
export const SASH = R(['#43121e', '#85282c', '#b94838', '#e87a58']);
export const WOOD = R(['#38200f', '#6a3f21', '#96653a', '#c79258']);
export const GOLD = R(['#86560f', '#d99a1e', '#f5c542', '#fff1a6']);
export const BEAD = R(['#26120a', '#48250f', '#744120', '#b87030']);
export const BAND = R(['#3a0f1a', '#7c1f2a', '#aa3a38', '#d86a50']);
export const SWEAT = R(['#3e78b8', '#5d9ad6', '#9cc7ee', '#e0f1ff']);
export const STEEL = R(['#323a4e', '#76849c', '#b4c2d8', '#f0f6ff']);
export const BLUE = R(['#17285e', '#2a50a8', '#5486e2', '#a0c0ff']);
export const RED = R(['#4a0f14', '#9c1c24', '#d4402e', '#ff7a5a']);
export const LEATHER = R(['#2a180c', '#573620', '#85582f', '#b8824a']);
export const FUR = R(['#45301f', '#7a5a3c', '#a98258', '#dcbf90']);
export const HAIR_O = R(['#6e2410', '#c24418', '#ee7a2c', '#ffb860']);
export const PURPLE = R(['#241654', '#4a3598', '#7a60d6', '#b8a4ff']);
export const WHITE = R(['#7e84a4', '#c4c9de', '#eaecfa', '#ffffff']);
export const TEAL = R(['#0f423f', '#1c8078', '#3cbfb2', '#8cf2e2']);
export const MAGENTA = R(['#44102c', '#a02a56', '#d84e7e', '#ff94b4']);
export const NIGHT = R(['#0e1412', '#222f28', '#3c5144', '#648670']);
export const GREYSH = R(['#262d3a', '#4e5a70', '#7c88a2', '#aab6d0']);
export const PANTS = R(['#241a1c', '#44343a', '#665056', '#8a7078']);
export const APRON = R(['#4e220e', '#a05420', '#d4843a', '#f6b866']);
export const MUSTARD = R(['#4e3a0c', '#957420', '#d0a838', '#f4d870']);
export const CRYSTAL = R(['#3a2a8a', '#7a5af0', '#b8a0ff', '#f4ecff']);
export const CYAN = R(['#0e4a5c', '#1fa0c0', '#5ee0f4', '#d4faff']);
export const HOLY = R(['#7a5a10', '#e0b030', '#fcdc6a', '#fffbe0']);
export const EYE = P('#241410'), BROW = P('#4a2a1c'), MOUTH = P('#7a3424'), BLUSH = P('#e9907a');
export const RIM_ROBE = P('#86cdd6');
export const OUTLINE = P('#120b12');
export const TUNIC = R(['#3a3028', '#6b5d4c', '#968468', '#c2ae8c']);
export const APPR = R(['#14224e', '#274a9a', '#4a7ad8', '#92b8ff']);
export const SLATE = R(['#222c44', '#3f5078', '#6478a8', '#98acd8']);
export const MANTLE = R(['#0f2a3e', '#1a5a80', '#2f8cb8', '#6cc4e8']);
export const CELEST = R(['#0c0f33', '#1c2370', '#4640b8', '#9a8cff']);
export const BG_ALPHA_SHADOW = P('#05040a', 150);

export const BAYER = [[0, 0.5], [0.75, 0.25]];

export function hsh(i: number) { const v = Math.sin(i * 12.9898 + 1.7) * 43758.5453; return v - Math.floor(v); }
