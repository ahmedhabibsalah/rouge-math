// Pixel sprites defined as character grids, baked once into offscreen canvases.
// K = black, D = dark gray, G = gray, L = light gray, W = white, . = transparent

const PALETTE: Record<string, string> = {
  K: "#000000",
  D: "#373737",
  G: "#7d7d7d",
  L: "#c3c3c3",
  W: "#ffffff",
};

export type Sprite = HTMLCanvasElement;

export function bake(
  rows: string[],
  palette: Record<string, string> = PALETTE,
): Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = rows[0].length;
  canvas.height = rows.length;
  const ctx = canvas.getContext("2d")!;
  rows.forEach((row, y) =>
    [...row].forEach((char, x) => {
      const color = palette[char];
      if (!color) return;
      ctx.fillStyle = color;
      ctx.fillRect(x, y, 1, 1);
    }),
  );
  return canvas;
}

export const FACES = {
  smile: [
    "GGGGGGGGGGGG",
    "GWWWWWWWWWWG",
    "GWWWWWWWWWWG",
    "GWKKWWWWKKWG",
    "GWKKWWWWKKWG",
    "GWWWWWWWWWWG",
    "GWWWWWWWWWWG",
    "GWWKWWWWKWWG",
    "GWWWKKKKWWWG",
    "GWWWWWWWWWWG",
    "GWWWWWWWWWWG",
    "GGGGGGGGGGGG",
  ],
  blink: [
    "GGGGGGGGGGGG",
    "GWWWWWWWWWWG",
    "GWWWWWWWWWWG",
    "GWWWWWWWWWWG",
    "GWKKWWWWKKWG",
    "GWWWWWWWWWWG",
    "GWWWWWWWWWWG",
    "GWWKWWWWKWWG",
    "GWWWKKKKWWWG",
    "GWWWWWWWWWWG",
    "GWWWWWWWWWWG",
    "GGGGGGGGGGGG",
  ],
  shock: [
    "GGGGGGGGGGGG",
    "GWWWWWWWWWWG",
    "GWKKKWWKKKWG",
    "GWKWKWWKWKWG",
    "GWKKKWWKKKWG",
    "GWWWWWWWWWWG",
    "GWWWWKKWWWWG",
    "GWWWKWWKWWWG",
    "GWWWKWWKWWWG",
    "GWWWWKKWWWWG",
    "GWWWWWWWWWWG",
    "GGGGGGGGGGGG",
  ],
  dead: [
    "GGGGGGGGGGGG",
    "GWWWWWWWWWWG",
    "GWKWKWWKWKWG",
    "GWWKWWWWKWWG",
    "GWKWKWWKWKWG",
    "GWWWWWWWWWWG",
    "GWWWWWWWWWWG",
    "GWWKKKKKKWWG",
    "GWWWWWGGWWWG",
    "GWWWWWGGWWWG",
    "GWWWWWWWWWWG",
    "GGGGGGGGGGGG",
  ],
};

export type FaceName = keyof typeof FACES;

export const BOMB = [
  ".......W.W..",
  "........W...",
  ".......LL...",
  "....WWWWWW..",
  "...WDDDDDDW.",
  "..WDLLDDDDDW",
  "..WDLDDDDDDW",
  "..WDDDDDDDDW",
  "..WDDDDDDDDW",
  "...WDDDDDDW.",
  "....WWWWWW..",
  "............",
];

export const HEART = [
  ".WW..WW.",
  "WLLWWLLW",
  "WLLLLLLW",
  "WLLLLLLW",
  ".WLLLLW.",
  "..WLLW..",
  "...WW...",
  "........",
];

export const COIN = [
  "..WWWW..",
  ".WLLLLW.",
  "WLLWWLLW",
  "WLLWLLLW",
  "WLLWLLLW",
  "WLLWWLLW",
  ".WLLLLW.",
  "..WWWW..",
];

export const STORE = [
  ".WWWWWWWWWW.",
  "WLWLWLWLWLWW",
  "WWLWLWLWLWLW",
  ".WWWWWWWWWW.",
  ".W........W.",
  ".W.WWW..W.W.",
  ".W.W.W....W.",
  ".W.W.W....W.",
  ".W.W.W....W.",
  ".WWWWWWWWWW.",
  "............",
  "............",
];

export const COIN_STACK = [
  "..WWWW..",
  ".WLLLLW.",
  "..WWWW..",
  ".WLLLLW.",
  "..WWWW..",
  ".WLLLLW.",
  "..WWWW..",
  "........",
];

export const SKIP = [
  "........",
  "W...W...",
  "WW..WW..",
  "WWW.WWW.",
  "WWW.WWW.",
  "WW..WW..",
  "W...W...",
  "........",
];
export const TROPHY = [
  "WWWWWWWW",
  "WLLLLLLW",
  ".WLLLLW.",
  ".WLLLLW.",
  "..WLLW..",
  "...WW...",
  "..WWWW..",
  ".WWWWWW.",
];
export const SPEAKER_ON = [
  "...W....",
  "..WW..W.",
  "WWWW.W.W",
  "WWWW.W.W",
  "WWWW.W.W",
  "..WW..W.",
  "...W....",
  "........",
];

export const SPEAKER_OFF = [
  "...W....",
  "..WW....",
  "WWWW.W.W",
  "WWWW..W.",
  "WWWW.W.W",
  "..WW....",
  "...W....",
  "........",
];

export const PAUSE = [
  "........",
  ".WW..WW.",
  ".WW..WW.",
  ".WW..WW.",
  ".WW..WW.",
  ".WW..WW.",
  ".WW..WW.",
  "........",
];
/** Recolors a sprite's light pixels with `color`, keeping dark details and transparency. */
export function tint(sprite: Sprite, color: string): Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = sprite.width;
  canvas.height = sprite.height;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(sprite, 0, 0);
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.globalCompositeOperation = "destination-in";
  ctx.drawImage(sprite, 0, 0);
  return canvas;
}

/** Same sprite in dim grays, used while the store is disabled. */
export const DIM_PALETTE: Record<string, string> = {
  ...PALETTE,
  W: "#5a5a5a",
  L: "#373737",
};
