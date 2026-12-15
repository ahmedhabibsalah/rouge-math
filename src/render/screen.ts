// Low-resolution canvas, scaled up by a whole number for crisp pixels.

export const VIEW_W = 320;
export const VIEW_H = 180;
export const FONT = '"Press Start 2P"';

export const COLORS = {
  black: "#000000",
  dark: "#373737",
  gray: "#7d7d7d",
  light: "#c3c3c3",
  white: "#ffffff",
};

export class Screen {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  scale = 1;

  constructor(private readonly stage: HTMLElement) {
    this.canvas = document.createElement("canvas");
    this.canvas.width = VIEW_W;
    this.canvas.height = VIEW_H;
    stage.prepend(this.canvas);
    this.ctx = this.canvas.getContext("2d")!;
    this.ctx.imageSmoothingEnabled = false;
    window.addEventListener("resize", () => this.fit());
    this.fit();
  }

  fit(): void {
    this.scale = Math.max(
      1,
      Math.floor(
        Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H),
      ),
    );
    this.stage.style.setProperty("--scale", String(this.scale));
    this.stage.style.width = `${VIEW_W * this.scale}px`;
    this.stage.style.height = `${VIEW_H * this.scale}px`;
  }

  clear(): void {
    this.ctx.fillStyle = COLORS.black;
    this.ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  text(
    value: string,
    x: number,
    y: number,
    { size = 8, color = COLORS.white, align = "left" as CanvasTextAlign } = {},
  ): void {
    const ctx = this.ctx;
    ctx.font = `${size}px ${FONT}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.fillText(value, Math.round(x), Math.round(y));
  }

  rect(x: number, y: number, w: number, h: number, color: string): void {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(Math.round(x), Math.round(y), w, h);
  }

  sprite(image: CanvasImageSource, x: number, y: number, scale = 1): void {
    const source = image as HTMLCanvasElement;
    this.ctx.drawImage(
      source,
      Math.round(x),
      Math.round(y),
      source.width * scale,
      source.height * scale,
    );
  }
}
