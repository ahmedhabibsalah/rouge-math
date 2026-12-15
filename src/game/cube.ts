import { FACES, FaceName, Sprite, bake, tint } from "../render/sprites";

const SIZE = 24;
const FLIP_TIME = 0.6;
const FLIP_HEIGHT = 22;
const GRAVITY = 520;

type CubeState = "idle" | "flip" | "falling" | "dead" | "dropping-in";

export class Cube {
  x: number;
  /** y of the cube's bottom edge. */
  y: number;
  private state: CubeState = "idle";
  private time = 0;
  private nextFlip = 3;
  private nextBlink = 2;
  private hurtTime = 0;
  private squashTime = 0;
  private velocityY = 0;
  private tilt = 0;
  /** Set by the rainbow power-up: the only color in the game. */
  rainbow = false;
  private readonly faces: Record<FaceName, Sprite>;

  constructor(
    x: number,
    private readonly groundY: number,
    private readonly spikeY: number,
  ) {
    this.x = x;
    this.y = groundY;
    this.faces = Object.fromEntries(
      Object.entries(FACES).map(([name, rows]) => [name, bake(rows)]),
    ) as Record<FaceName, Sprite>;
  }

  get isBusy(): boolean {
    return this.state !== "idle";
  }

  get isDead(): boolean {
    return this.state === "dead" || this.state === "falling";
  }

  flip(): void {
    if (this.isDead) return;
    this.state = "flip";
    this.time = 0;
  }

  hurt(): void {
    this.hurtTime = 0.45;
  }

  die(): void {
    this.state = "falling";
    this.velocityY = -120;
    this.tilt = 0;
  }

  respawn(): void {
    this.state = "dropping-in";
    this.y = -SIZE;
    this.velocityY = 0;
    this.tilt = 0;
  }

  update(dt: number): void {
    this.time += dt;
    this.hurtTime = Math.max(0, this.hurtTime - dt);
    this.squashTime = Math.max(0, this.squashTime - dt);
    this.nextBlink -= dt;
    if (this.nextBlink < -0.15) this.nextBlink = 1.5 + Math.random() * 2.5;

    switch (this.state) {
      case "idle":
        this.nextFlip -= dt;
        if (this.nextFlip <= 0) {
          this.flip();
          this.nextFlip = 3.5 + Math.random() * 2;
        }
        break;
      case "flip":
        if (this.time >= FLIP_TIME) this.land();
        break;
      case "falling":
        this.velocityY += GRAVITY * dt;
        this.y += this.velocityY * dt;
        this.tilt = Math.min(this.tilt + dt * 4, 0.35);
        if (this.y >= this.spikeY + 4) {
          this.y = this.spikeY + 4;
          this.state = "dead";
        }
        break;
      case "dropping-in":
        this.velocityY += GRAVITY * dt;
        this.y += this.velocityY * dt;
        if (this.y >= this.groundY) this.land();
        break;
      case "dead":
        break;
    }
  }

  private land(): void {
    this.state = "idle";
    this.y = this.groundY;
    this.velocityY = 0;
    this.squashTime = 0.12;
  }

  private face(): FaceName {
    if (this.isDead) return "dead";
    if (
      this.state === "flip" ||
      this.state === "dropping-in" ||
      this.hurtTime > 0
    )
      return "shock";
    return this.nextBlink < 0 ? "blink" : "smile";
  }

  draw(ctx: CanvasRenderingContext2D): void {
    let lift = 0;
    let angle = this.tilt;
    if (this.state === "flip") {
      const t = this.time / FLIP_TIME;
      lift = Math.sin(Math.PI * t) * FLIP_HEIGHT;
      angle = t * Math.PI * 2;
    }
    const squash = this.squashTime > 0 ? 0.15 : 0;
    ctx.save();
    ctx.translate(Math.round(this.x), Math.round(this.y - SIZE / 2 - lift));
    ctx.rotate(angle);
    ctx.scale(1 + squash, 1 - squash);
    const face = this.faces[this.face()];
    const sprite = this.rainbow
      ? tint(face, `hsl(${(this.time * 140) % 360}, 90%, 60%)`)
      : face;
    ctx.drawImage(
      sprite,
      -SIZE / 2,
      -SIZE / 2 + (squash * SIZE) / 2,
      SIZE,
      SIZE,
    );
    ctx.restore();
  }
}
