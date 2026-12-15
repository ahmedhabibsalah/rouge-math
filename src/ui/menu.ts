import { COLORS, Screen, VIEW_W } from "../render/screen";

export interface MenuItem {
  label: () => string;
  action: () => void;
}

const BUTTON_W = 172;
const BUTTON_H = 16;
const GAP = 4;

/** A vertical list of pixel buttons, driven by arrow keys + Enter or the mouse. */
export class Menu {
  selected = 0;

  constructor(
    private readonly items: MenuItem[],
    private readonly top: number,
  ) {}

  private box(index: number) {
    return {
      x: (VIEW_W - BUTTON_W) / 2,
      y: this.top + index * (BUTTON_H + GAP),
      w: BUTTON_W,
      h: BUTTON_H,
    };
  }

  hitTest(x: number, y: number): number {
    return this.items.findIndex((_, i) => {
      const b = this.box(i);
      return x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h;
    });
  }

  move(delta: number): void {
    this.selected =
      (this.selected + delta + this.items.length) % this.items.length;
  }

  activate(index = this.selected): void {
    this.items[index]?.action();
  }

  draw(screen: Screen): void {
    this.items.forEach((item, i) => {
      const b = this.box(i);
      const active = i === this.selected;
      screen.rect(b.x, b.y, b.w, b.h, COLORS.white);
      screen.rect(
        b.x + 2,
        b.y + 2,
        b.w - 4,
        b.h - 4,
        active ? COLORS.white : COLORS.black,
      );
      screen.text(item.label(), VIEW_W / 2, b.y + b.h / 2 + 1, {
        color: active ? COLORS.black : COLORS.white,
        align: "center",
      });
    });
  }
}
