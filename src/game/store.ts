import { COLORS, Screen } from "../render/screen";
import {
  COIN,
  COIN_STACK,
  FACES,
  HEART,
  SKIP,
  Sprite,
  bake,
  tint,
} from "../render/sprites";

export type PowerUpId = "life" | "double" | "skip" | "rainbow";

export interface PowerUp {
  id: PowerUpId;
  name: string;
  hint: string;
  price: number;
  /** One purchase per run. */
  once: boolean;
}

export const POWER_UPS: PowerUp[] = [
  { id: "life", name: "+1", hint: "LIFE", price: 5, once: false }, // TODO: back to 10 before release
  { id: "double", name: "X2", hint: "COINS", price: 20, once: true },
  { id: "skip", name: "SKIP", hint: "1,3,5", price: 40, once: true },
  { id: "rainbow", name: "RGB", hint: "FLEX", price: 60, once: true },
];

export function canBuy(
  powerUp: PowerUp,
  coins: number,
  owned: ReadonlySet<PowerUpId>,
): boolean {
  return coins >= powerUp.price && !(powerUp.once && owned.has(powerUp.id));
}

export function anyAffordable(
  coins: number,
  owned: ReadonlySet<PowerUpId>,
): boolean {
  return POWER_UPS.some((p) => canBuy(p, coins, owned));
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const PANEL: Box = { x: 36, y: 24, w: 248, h: 132 };
const CARD_W = 56;
const CARD_H = 80;
const CARD_GAP = 4;
const CLOSE: Box = { x: PANEL.x + PANEL.w - 18, y: PANEL.y + 6, w: 12, h: 12 };

const inside = (box: Box, x: number, y: number) =>
  x >= box.x && x < box.x + box.w && y >= box.y && y < box.y + box.h;

function cardBox(index: number): Box {
  const totalW = POWER_UPS.length * CARD_W + (POWER_UPS.length - 1) * CARD_GAP;
  const startX = PANEL.x + (PANEL.w - totalW) / 2;
  return {
    x: startX + index * (CARD_W + CARD_GAP),
    y: PANEL.y + 30,
    w: CARD_W,
    h: CARD_H,
  };
}

export type StoreHit = PowerUpId | "close" | "panel" | null;

/** The store overlay: four power-up cards, opened from the store icon. */
export class StorePanel {
  private readonly icons: Record<PowerUpId, Sprite>;
  private readonly coin: Sprite;

  constructor() {
    this.icons = {
      life: bake(HEART),
      double: bake(COIN_STACK),
      skip: bake(SKIP),
      rainbow: bake(FACES.smile),
    };
    this.coin = bake(COIN);
  }

  hitTest(x: number, y: number): StoreHit {
    if (inside(CLOSE, x, y)) return "close";
    const index = POWER_UPS.findIndex((_, i) => inside(cardBox(i), x, y));
    if (index >= 0) return POWER_UPS[index].id;
    return inside(PANEL, x, y) ? "panel" : null;
  }

  draw(
    screen: Screen,
    coins: number,
    owned: ReadonlySet<PowerUpId>,
    hover: StoreHit,
    clock: number,
  ): void {
    const { x, y, w, h } = PANEL;
    screen.rect(x, y, w, h, COLORS.white);
    screen.rect(x + 2, y + 2, w - 4, h - 4, COLORS.black);
    screen.text("STORE", x + 10, y + 13);
    screen.sprite(this.coin, x + w - 74, y + 9);
    screen.text(String(coins), x + w - 62, y + 13);
    screen.text("X", CLOSE.x + 6, CLOSE.y + 6, {
      color: hover === "close" ? COLORS.white : COLORS.gray,
      align: "center",
    });

    POWER_UPS.forEach((powerUp, index) => {
      const box = cardBox(index);
      const sold = powerUp.once && owned.has(powerUp.id);
      const affordable = canBuy(powerUp, coins, owned);
      const hovered = hover === powerUp.id && affordable;
      screen.rect(
        box.x,
        box.y,
        box.w,
        box.h,
        affordable ? COLORS.white : COLORS.dark,
      );
      screen.rect(
        box.x + 2,
        box.y + 2,
        box.w - 4,
        box.h - 4,
        hovered ? COLORS.dark : COLORS.black,
      );

      const center = box.x + box.w / 2;
      let icon = this.icons[powerUp.id];
      if (powerUp.id === "rainbow")
        icon = tint(icon, `hsl(${(clock * 140) % 360}, 90%, 60%)`);
      const scale = icon.width === 8 ? 2 : 1;
      const iconY = box.y + 8 + (hovered ? -1 : 0) + (icon.width === 8 ? 0 : 2);
      screen.sprite(icon, center - (icon.width * scale) / 2, iconY, scale);

      const textColor = sold || !affordable ? COLORS.gray : COLORS.white;
      screen.text(powerUp.name, center, box.y + 36, {
        color: textColor,
        align: "center",
      });
      screen.text(powerUp.hint, center, box.y + 48, {
        color: COLORS.gray,
        align: "center",
      });
      if (sold) {
        screen.text("SOLD", center, box.y + 66, {
          color: COLORS.gray,
          align: "center",
        });
      } else {
        screen.text(String(powerUp.price), center + 5, box.y + 66, {
          color: textColor,
          align: "center",
        });
        screen.sprite(
          this.coin,
          center - 5 - String(powerUp.price).length * 4,
          box.y + 62,
        );
      }
    });

    screen.text("ESC TO CLOSE - TIMER PAUSED", x + w / 2, y + h - 12, {
      color: COLORS.gray,
      align: "center",
    });
  }
}
