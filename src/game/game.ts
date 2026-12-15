import { Cube } from "./cube";
import {
  ACHIEVEMENTS,
  AchievementId,
  earnedAchievements,
} from "./achievements";
import { Progress } from "./progress";
import {
  POWER_UPS,
  PowerUpId,
  StoreHit,
  StorePanel,
  anyAffordable,
  canBuy,
} from "./store";
import {
  Question,
  TOTAL_LEVELS,
  categoryFor,
  displayText,
  isCorrect,
  questionFor,
  timeFor,
} from "./questions";
import { Sound } from "../audio/sound";
import { AnswerInput } from "../ui/answerInput";
import { Menu } from "../ui/menu";
import { COLORS, Screen, VIEW_H, VIEW_W } from "../render/screen";
import {
  BOMB,
  COIN,
  DIM_PALETTE,
  HEART,
  PAUSE,
  SPEAKER_OFF,
  SPEAKER_ON,
  STORE,
  Sprite,
  TROPHY,
  bake,
} from "../render/sprites";

const START_LIVES = 1;
const WRONG_PENALTY = 0.15; // share of the level's full time
const CLEAR_DELAY = 0.7;
const DEATH_DELAY = 1.8;
const POPUP_TIME = 3;
const TICK_FROM = 0.3; // fuse share left when the warning tick starts

const BAR = { x: 16, y: 10, w: 266, h: 8 };
const BOMB_POS = { x: 286, y: 2 };
const LEDGE = { x: 28, y: 116, w: 40, h: 4 };
const SPIKE_Y = 140;
const SPIKE_W = 10;
const STORE_ICON = { x: 288, y: 30, w: 24, h: 20 };
const SOUND_ICON = { x: 252, y: 22, w: 12, h: 12 };
const PAUSE_ICON = { x: 266, y: 22, w: 12, h: 12 };

type State =
  | "menu"
  | "achievements"
  | "playing"
  | "paused"
  | "store"
  | "cleared"
  | "dying"
  | "gameover"
  | "victory";

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const inside = (box: Box, { x, y }: { x: number; y: number }) =>
  x >= box.x && x < box.x + box.w && y >= box.y && y < box.y + box.h;

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  size: number;
  color: string;
}

interface FloatText {
  text: string;
  x: number;
  y: number;
  life: number;
}

interface Point {
  x: number;
  y: number;
}

export class Game {
  private state: State = "menu";
  private level = 1;
  private lives = START_LIVES;
  private coins = 0;
  private coinsPerLevel = 1;
  private question: Question = { text: "", answer: 0 };
  private timeMax = 1;
  private timeLeft = 1;
  private stateTimer = 0;
  private shakeTime = 0;
  private shakePower = 0;
  private flash = 0;
  private ledgeDrop = 0;
  private ledgeVelocity = 0;
  private clock = 0;
  private lastTick = -1;
  private owned = new Set<PowerUpId>();
  private storeWasEnabled = false;
  private notifyTime = 0;
  private storeHover: StoreHit = null;
  private pointer: Point = { x: -1, y: -1 };
  private popups: { id: AchievementId; time: number }[] = [];
  private particles: Particle[] = [];
  private floats: FloatText[] = [];

  private readonly cube = new Cube(LEDGE.x + LEDGE.w / 2, LEDGE.y, SPIKE_Y);
  private readonly input: AnswerInput;
  private readonly store = new StorePanel();
  private readonly progress = new Progress();
  private readonly sound = new Sound(this.progress.soundOn);
  private readonly menu: Menu;
  private readonly pauseMenu: Menu;
  private readonly sprites: Record<
    | "bomb"
    | "heart"
    | "coin"
    | "storeOn"
    | "storeOff"
    | "trophy"
    | "trophyOff"
    | "soundOn"
    | "soundOff"
    | "pause",
    Sprite
  >;

  constructor(
    private readonly screen: Screen,
    stage: HTMLElement,
    private readonly startLevel = 1,
  ) {
    this.input = new AnswerInput(stage, (value) => this.submit(value));
    this.input.hide();
    this.sprites = {
      bomb: bake(BOMB),
      heart: bake(HEART),
      coin: bake(COIN),
      storeOn: bake(STORE),
      storeOff: bake(STORE, DIM_PALETTE),
      trophy: bake(TROPHY),
      trophyOff: bake(TROPHY, DIM_PALETTE),
      soundOn: bake(SPEAKER_ON),
      soundOff: bake(SPEAKER_OFF, DIM_PALETTE),
      pause: bake(PAUSE),
    };
    this.menu = new Menu(
      [
        { label: () => "START", action: () => this.start() },
        {
          label: () =>
            `ACHIEVEMENTS ${this.progress.unlockedCount}/${ACHIEVEMENTS.length}`,
          action: () => {
            this.state = "achievements";
            this.popups = []; // they're listed on this screen anyway
          },
        },
        {
          label: () => `SOUND: ${this.sound.enabled ? "ON" : "OFF"}`,
          action: () => this.toggleSound(),
        },
      ],
      74,
    );
    this.pauseMenu = new Menu(
      [
        { label: () => "RESUME", action: () => this.resume() },
        {
          label: () => `SOUND: ${this.sound.enabled ? "ON" : "OFF"}`,
          action: () => this.toggleSound(),
        },
        { label: () => "QUIT TO MENU", action: () => this.quit() },
      ],
      74,
    );
    window.addEventListener("keydown", (event) => this.onKey(event));
    // Leaving the tab or window pauses and hides the question, so a tab preview can't be used to cheat.
    window.addEventListener("blur", () => this.autoPause());
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) this.autoPause();
    });
    screen.canvas.addEventListener("pointermove", (event) =>
      this.onPointerMove(this.toView(event)),
    );
    screen.canvas.addEventListener("pointerdown", (event) => {
      this.sound.unlock();
      this.click(this.toView(event));
    });
  }

  // ---------- input ----------

  private onKey(event: KeyboardEvent): void {
    this.sound.unlock();
    const { key } = event;
    if (this.state === "menu") {
      if (key === "ArrowUp" || key === "w") this.moveMenu(-1);
      if (key === "ArrowDown" || key === "s") this.moveMenu(1);
      if (key === "Enter") this.menu.activate();
    } else if (this.state === "achievements") {
      if (key === "Enter" || key === "Escape" || key === "Backspace")
        this.toMenu();
    } else if (this.state === "gameover" || this.state === "victory") {
      if (key === "Enter") this.toMenu();
    } else if (this.state === "store" && key === "Escape") {
      this.closeStore();
    } else if (this.state === "playing" && key === "Escape") {
      this.pause();
    } else if (this.state === "paused") {
      if (key === "Escape") this.resume();
      if (key === "ArrowUp" || key === "w") this.movePauseMenu(-1);
      if (key === "ArrowDown" || key === "s") this.movePauseMenu(1);
      if (key === "Enter") this.pauseMenu.activate();
    }
  }

  private movePauseMenu(delta: number): void {
    this.pauseMenu.move(delta);
    this.sound.play("select");
  }

  private moveMenu(delta: number): void {
    this.menu.move(delta);
    this.sound.play("select");
  }

  private onPointerMove(point: Point): void {
    this.pointer = point;
    this.storeHover =
      this.state === "store" ? this.store.hitTest(point.x, point.y) : null;
    if (this.state === "menu") {
      const index = this.menu.hitTest(point.x, point.y);
      if (index >= 0 && index !== this.menu.selected)
        this.moveMenu(index - this.menu.selected);
    }
    if (this.state === "paused") {
      const index = this.pauseMenu.hitTest(point.x, point.y);
      if (index >= 0 && index !== this.pauseMenu.selected)
        this.movePauseMenu(index - this.pauseMenu.selected);
    }
    this.screen.canvas.style.cursor = this.isClickable()
      ? "pointer"
      : "default";
  }

  private toView(event: PointerEvent): Point {
    return {
      x: event.offsetX / this.screen.scale,
      y: event.offsetY / this.screen.scale,
    };
  }

  private onStoreIcon(point: Point): boolean {
    return inside(STORE_ICON, point);
  }

  /** The speaker and pause icons in the HUD, clickable while playing. */
  private onHudIcon(point: Point): "sound" | "pause" | null {
    if (inside(SOUND_ICON, point)) return "sound";
    if (inside(PAUSE_ICON, point) && this.state === "playing") return "pause";
    return null;
  }

  private get storeEnabled(): boolean {
    return anyAffordable(this.coins, this.owned);
  }

  private isClickable(): boolean {
    switch (this.state) {
      case "menu":
        return this.menu.hitTest(this.pointer.x, this.pointer.y) >= 0;
      case "achievements":
      case "gameover":
      case "victory":
        return true;
      case "paused":
        return this.pauseMenu.hitTest(this.pointer.x, this.pointer.y) >= 0;
      case "store":
        return this.storeHover !== null && this.storeHover !== "panel";
      case "playing":
        return (
          (this.storeEnabled && this.onStoreIcon(this.pointer)) ||
          this.onHudIcon(this.pointer) !== null
        );
      default:
        return false;
    }
  }

  private click(point: Point): void {
    switch (this.state) {
      case "menu": {
        const index = this.menu.hitTest(point.x, point.y);
        if (index >= 0) this.menu.activate(index);
        return;
      }
      case "achievements":
      case "gameover":
      case "victory":
        this.toMenu();
        return;
      case "paused": {
        const index = this.pauseMenu.hitTest(point.x, point.y);
        if (index >= 0) this.pauseMenu.activate(index);
        return;
      }
      case "playing": {
        const icon = this.onHudIcon(point);
        if (icon === "sound") this.toggleSound();
        else if (icon === "pause") this.pause();
        else if (this.storeEnabled && this.onStoreIcon(point)) this.openStore();
        return;
      }
      case "store": {
        const hit = this.store.hitTest(point.x, point.y);
        if (hit === "close" || hit === null) this.closeStore();
        else if (hit !== "panel") this.buy(hit);
        return;
      }
      default:
    }
  }

  // ---------- flow ----------

  private toggleSound(): void {
    this.sound.setEnabled(!this.sound.enabled);
    this.progress.soundOn = this.sound.enabled;
    this.sound.play("select");
    if (this.sound.enabled && this.state === "playing") this.sound.startMusic();
  }

  private pause(): void {
    if (this.state !== "playing") return;
    this.state = "paused";
    this.pauseMenu.selected = 0;
    this.input.hide();
    this.sound.stopMusic();
  }

  private autoPause(): void {
    if (this.state !== "playing") return;
    this.pause();
    this.draw(); // repaint now, before the browser snapshots the tab
  }

  private resume(): void {
    this.state = "playing";
    this.input.show();
    this.sound.startMusic();
  }

  private quit(): void {
    this.progress.recordLevel(this.level);
    this.toMenu();
  }

  private toMenu(): void {
    this.state = "menu";
    this.input.hide();
    this.sound.stopMusic();
    this.ledgeDrop = 0;
    if (this.cube.isDead) this.cube.respawn();
  }

  private start(): void {
    this.level = this.startLevel;
    this.lives = START_LIVES;
    this.coins = 0;
    this.coinsPerLevel = 1;
    this.owned = new Set();
    this.storeWasEnabled = false;
    this.cube.rainbow = false;
    this.particles = [];
    this.floats = [];
    this.popups = [];
    this.ledgeDrop = 0;
    this.cube.respawn();
    this.sound.startMusic();
    this.newQuestion();
  }

  private newQuestion(): void {
    this.question = questionFor(this.level);
    this.timeMax = timeFor(this.level);
    this.timeLeft = this.timeMax;
    this.lastTick = -1;
    this.state = "playing";
    this.input.show();
  }

  private openStore(): void {
    this.state = "store";
    this.input.hide();
    this.sound.play("select");
  }

  private closeStore(): void {
    this.state = "playing";
    this.storeHover = null;
    this.input.show();
  }

  private buy(id: PowerUpId): void {
    const powerUp = POWER_UPS.find((p) => p.id === id)!;
    if (!canBuy(powerUp, this.coins, this.owned)) return;
    this.coins -= powerUp.price;
    this.owned.add(id);
    if (id === "life") this.lives += 1;
    if (id === "double") this.coinsPerLevel = 2;
    if (id === "rainbow") this.cube.rainbow = true;
    this.cube.flip();
    this.sound.play("buy");
  }

  private submit(value: string): void {
    if (this.state !== "playing") return;
    if (isCorrect(value, this.question.answer)) {
      this.coins += this.coinsPerLevel;
      this.floats.push({
        text: `+${this.coinsPerLevel}`,
        x: 76,
        y: 28,
        life: 0.9,
      });
      this.cube.flip();
      this.input.clear();
      this.sound.play("correct");
      this.sound.play("coin");
      this.state = "cleared";
      this.stateTimer = CLEAR_DELAY;
      return;
    }
    this.input.clear();
    this.input.shake();
    this.cube.hurt();
    this.shake(0.25, 2);
    this.sound.play("wrong");
    this.timeLeft -= this.timeMax * WRONG_PENALTY;
    if (this.timeLeft <= 0) this.explode();
  }

  private explode(): void {
    this.timeLeft = 0;
    this.state = "dying";
    this.stateTimer = DEATH_DELAY;
    this.input.hide();
    this.shake(0.5, 4);
    this.flash = 0.1;
    this.cube.die();
    this.ledgeVelocity = 0;
    this.sound.stopMusic();
    this.sound.play("explode");
    const cx = BOMB_POS.x + 12;
    const cy = BOMB_POS.y + 14;
    for (let i = 0; i < 40; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 40 + Math.random() * 120;
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        life: 0.5 + Math.random() * 0.6,
        size: Math.random() < 0.3 ? 3 : 2,
        color: Math.random() < 0.5 ? COLORS.white : COLORS.light,
      });
    }
  }

  private shake(time: number, power: number): void {
    this.shakeTime = time;
    this.shakePower = power;
  }

  private nextLevel(): void {
    if (this.level >= TOTAL_LEVELS) {
      this.win();
      return;
    }
    // Skip mode jumps two levels, but the final level is always played.
    const step = this.owned.has("skip") ? 2 : 1;
    this.level = Math.min(this.level + step, TOTAL_LEVELS);
    this.newQuestion();
  }

  private win(): void {
    this.state = "victory";
    this.input.hide();
    this.sound.stopMusic();
    this.sound.play("win");
    this.progress.recordLevel(this.level);
    const earned = earnedAchievements({
      won: true,
      lives: this.lives,
      coins: this.coins,
      boughtSkip: this.owned.has("skip"),
    });
    this.popups = this.progress
      .unlock(earned)
      .map((id) => ({ id, time: POPUP_TIME }));
    if (this.popups.length)
      setTimeout(() => this.sound.play("achievement"), 900);
  }

  private afterDeath(): void {
    this.lives -= 1;
    if (this.lives <= 0) {
      this.state = "gameover";
      this.progress.recordLevel(this.level);
      return;
    }
    this.ledgeDrop = 0;
    this.cube.respawn();
    this.sound.startMusic();
    this.newQuestion();
  }

  // ---------- update ----------

  update(dt: number): void {
    this.clock += dt;
    this.shakeTime = Math.max(0, this.shakeTime - dt);
    this.flash = Math.max(0, this.flash - dt);
    this.notifyTime = Math.max(0, this.notifyTime - dt);
    const enabled = this.storeEnabled;
    if (enabled && !this.storeWasEnabled && this.state === "playing")
      this.notifyTime = 1.5;
    this.storeWasEnabled = enabled;
    this.cube.update(dt);
    this.updateEffects(dt);

    if (this.state === "playing") {
      this.timeLeft -= dt;
      this.tickWarning();
      if (this.timeLeft <= 0) this.explode();
    } else if (this.state === "cleared") {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) this.nextLevel();
    } else if (this.state === "dying") {
      this.ledgeVelocity += 400 * dt;
      this.ledgeDrop += this.ledgeVelocity * dt;
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) this.afterDeath();
    }
  }

  /** Ticks twice a second once the fuse is short. */
  private tickWarning(): void {
    if (this.timeLeft / this.timeMax > TICK_FROM) return;
    const tick = Math.floor(this.timeLeft * 2);
    if (tick !== this.lastTick) {
      this.lastTick = tick;
      this.sound.play("tick");
    }
  }

  private updateEffects(dt: number): void {
    for (const p of this.particles) {
      p.vy += 300 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const f of this.floats) {
      f.y -= 20 * dt;
      f.life -= dt;
    }
    this.floats = this.floats.filter((f) => f.life > 0);
    if (this.popups.length) {
      this.popups[0].time -= dt;
      if (this.popups[0].time <= 0) this.popups.shift();
    }
  }

  // ---------- drawing ----------

  draw(): void {
    const { ctx } = this.screen;
    this.screen.clear();
    ctx.save();
    if (this.shakeTime > 0) {
      const power = this.shakePower * Math.min(1, this.shakeTime * 4);
      ctx.translate(
        Math.round((Math.random() - 0.5) * power * 2),
        Math.round((Math.random() - 0.5) * power * 2),
      );
    }

    if (this.state === "menu") {
      this.drawMenu();
    } else if (this.state === "achievements") {
      this.drawAchievements();
    } else {
      this.drawWorld();
      if (this.state === "gameover")
        this.drawOverlay("GAME OVER", `YOU REACHED LEVEL ${this.level}`);
      if (this.state === "victory")
        this.drawOverlay("YOU WIN!", `ALL ${TOTAL_LEVELS} LEVELS SOLVED`);
      if (this.state === "store")
        this.store.draw(
          this.screen,
          this.coins,
          this.owned,
          this.storeHover,
          this.clock,
        );
      if (this.state === "paused") this.drawPause();
    }
    this.drawPopup();
    ctx.restore();

    if (this.flash > 0) this.screen.rect(0, 0, VIEW_W, VIEW_H, COLORS.white);
  }

  private drawMenu(): void {
    this.screen.text("ROGUE MATH", VIEW_W / 2, 32, {
      size: 24,
      align: "center",
    });
    this.screen.text("BEAT THE BOMB. DO THE MATH.", VIEW_W / 2, 54, {
      color: COLORS.gray,
      align: "center",
    });
    this.menu.draw(this.screen);
    this.drawLedge();
    this.cube.draw(this.screen.ctx);
    this.drawSpikes();
    const best = this.progress.bestLevel;
    this.screen.text(
      best ? `BEST: LEVEL ${best}` : "ARROWS + ENTER",
      VIEW_W / 2,
      166,
      {
        color: COLORS.gray,
        align: "center",
      },
    );
  }

  private drawAchievements(): void {
    this.screen.text("ACHIEVEMENTS", VIEW_W / 2, 20, {
      size: 16,
      align: "center",
    });
    ACHIEVEMENTS.forEach((achievement, i) => {
      const unlocked = this.progress.has(achievement.id);
      const y = 40 + i * 34;
      this.screen.rect(30, y, 260, 28, unlocked ? COLORS.white : COLORS.dark);
      this.screen.rect(32, y + 2, 256, 24, COLORS.black);
      this.screen.sprite(
        unlocked ? this.sprites.trophy : this.sprites.trophyOff,
        40,
        y + 6,
        2,
      );
      this.screen.text(achievement.name, 64, y + 10, {
        color: unlocked ? COLORS.white : COLORS.gray,
      });
      this.screen.text(achievement.description, 64, y + 20, {
        color: COLORS.gray,
      });
    });
    this.screen.text("ENTER / ESC TO GO BACK", VIEW_W / 2, 166, {
      color: COLORS.gray,
      align: "center",
    });
  }

  private drawPause(): void {
    this.screen.rect(62, 36, 196, 104, COLORS.white);
    this.screen.rect(64, 38, 192, 100, COLORS.black);
    this.screen.text("PAUSED", VIEW_W / 2, 56, { size: 16, align: "center" });
    this.pauseMenu.draw(this.screen);
  }

  private drawPopup(): void {
    const popup = this.popups[0];
    if (!popup) return;
    const achievement = ACHIEVEMENTS.find((a) => a.id === popup.id)!;
    // Slides down, waits, slides back up.
    const shown = POPUP_TIME - popup.time;
    const slide = Math.min(1, shown * 4, popup.time * 4);
    const y = Math.round(-28 + slide * 32);
    this.screen.rect(70, y, 180, 24, COLORS.white);
    this.screen.rect(72, y + 2, 176, 20, COLORS.black);
    this.screen.sprite(this.sprites.trophy, 78, y + 4, 2);
    this.screen.text("UNLOCKED!", 100, y + 8, { color: COLORS.gray });
    this.screen.text(achievement.name, 100, y + 17);
  }

  private drawOverlay(title: string, detail: string): void {
    this.screen.rect(60, 40, 200, 80, COLORS.black);
    this.screen.rect(60, 40, 200, 2, COLORS.white);
    this.screen.rect(60, 118, 200, 2, COLORS.white);
    this.screen.rect(60, 40, 2, 80, COLORS.white);
    this.screen.rect(258, 40, 2, 80, COLORS.white);
    this.screen.text(title, VIEW_W / 2, 64, { size: 16, align: "center" });
    this.screen.text(detail, VIEW_W / 2, 88, {
      color: COLORS.gray,
      align: "center",
    });
    if (Math.floor(this.clock * 2) % 2 === 0) {
      this.screen.text("PRESS ENTER", VIEW_W / 2, 106, { align: "center" });
    }
  }

  private drawWorld(): void {
    this.drawBombBar();
    this.drawHud();
    this.drawQuestion();
    this.drawLedge();
    this.cube.draw(this.screen.ctx);
    this.drawSpikes();
    this.drawFooter();
    for (const p of this.particles)
      this.screen.rect(p.x, p.y, p.size, p.size, p.color);
    for (const f of this.floats)
      this.screen.text(f.text, f.x, f.y, { color: COLORS.white });
  }

  private drawBombBar(): void {
    const { x, y, w, h } = BAR;
    const ratio = Math.max(0, this.timeLeft / this.timeMax);
    const fuseStart = Math.round(x + w * (1 - ratio));
    // Outline
    this.screen.rect(x, y, w, 1, COLORS.dark);
    this.screen.rect(x, y + h - 1, w, 1, COLORS.dark);
    this.screen.rect(x, y, 1, h, COLORS.dark);
    // Remaining fuse, hatched like the sketch
    const ctx = this.screen.ctx;
    for (let px = fuseStart; px < x + w; px++) {
      for (let py = y + 1; py < y + h - 1; py++) {
        ctx.fillStyle = (px + py) % 4 < 2 ? COLORS.white : COLORS.gray;
        ctx.fillRect(px, py, 1, 1);
      }
    }
    // Spark at the burning end
    if (ratio > 0 && this.state === "playing") {
      const flicker = Math.floor(this.clock * 20) % 2 === 0;
      this.screen.rect(
        fuseStart - 2,
        y + 1,
        3,
        h - 2,
        flicker ? COLORS.white : COLORS.light,
      );
      this.screen.rect(
        fuseStart - 3 - Math.random() * 3,
        y - 2 + Math.random() * 3,
        1,
        1,
        COLORS.white,
      );
    }
    // Bomb blinks when time is almost up
    const danger =
      ratio < 0.25 &&
      this.state === "playing" &&
      Math.floor(this.clock * 8) % 2 === 0;
    const exploded = this.state === "dying" || this.state === "gameover";
    if (!exploded)
      this.screen.sprite(
        this.sprites.bomb,
        BOMB_POS.x,
        BOMB_POS.y + (danger ? -1 : 0),
        2,
      );
  }

  private drawHud(): void {
    this.screen.sprite(this.sprites.heart, 16, 24);
    this.screen.text(String(this.lives), 28, 28);
    this.screen.sprite(this.sprites.coin, 50, 24);
    this.screen.text(String(this.coins), 62, 28);
    this.screen.sprite(
      this.sound.enabled ? this.sprites.soundOn : this.sprites.soundOff,
      SOUND_ICON.x + 2,
      SOUND_ICON.y + 2,
    );
    this.screen.sprite(this.sprites.pause, PAUSE_ICON.x + 2, PAUSE_ICON.y + 2);
    this.drawStoreIcon();
  }

  private drawStoreIcon(): void {
    const { x, y } = STORE_ICON;
    if (!this.storeEnabled || this.state === "store") {
      this.screen.sprite(
        this.state === "store" ? this.sprites.storeOn : this.sprites.storeOff,
        x,
        y,
        2,
      );
      return;
    }
    // Enabled: a bouncy "!" burst when it unlocks, then a gentle hop every two seconds.
    const burst = this.notifyTime > 0;
    const hop = burst
      ? Math.abs(Math.sin(this.clock * 12)) * 4
      : Math.max(0, Math.sin(this.clock * Math.PI)) ** 8 * 2;
    this.screen.sprite(this.sprites.storeOn, x, y - Math.round(hop), 2);
    if (burst || Math.floor(this.clock * 2) % 2 === 0) {
      this.screen.text("!", x - 6, y + 12 - Math.round(hop), {
        align: "center",
      });
    }
  }

  private drawQuestion(): void {
    const hidden = this.state === "store" || this.state === "paused";
    const text = hidden ? "? ? ?" : displayText(this.question);
    const size = text.length <= 14 ? 16 : 8;
    this.screen.text(text, VIEW_W / 2, 56, { size, align: "center" });
  }

  private drawLedge(): void {
    const y = LEDGE.y + this.ledgeDrop;
    this.screen.rect(LEDGE.x, y, LEDGE.w, 1, COLORS.white);
    this.screen.rect(LEDGE.x, y + 1, LEDGE.w, LEDGE.h - 1, COLORS.gray);
  }

  private drawSpikes(): void {
    const ctx = this.screen.ctx;
    for (let sx = 0; sx < VIEW_W; sx += SPIKE_W) {
      for (let row = 0; row < 10; row++) {
        const half = Math.floor((row * SPIKE_W) / 20);
        ctx.fillStyle = row === 0 ? COLORS.white : COLORS.gray;
        ctx.fillRect(
          sx + SPIKE_W / 2 - half - 1,
          SPIKE_Y + row,
          half * 2 + 1,
          1,
        );
        ctx.fillStyle = COLORS.light;
        ctx.fillRect(sx + SPIKE_W / 2 - half - 1, SPIKE_Y + row, 1, 1);
      }
    }
    this.screen.rect(0, SPIKE_Y + 10, VIEW_W, 3, COLORS.dark);
  }

  private drawFooter(): void {
    this.screen.text(`LEVEL ${this.level}`, 64, 166, { align: "center" });
    this.screen.text(categoryFor(this.level).name, 200, 166, {
      color: COLORS.light,
      align: "center",
    });
  }
}
