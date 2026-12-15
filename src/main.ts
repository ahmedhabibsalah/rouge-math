import "@fontsource/press-start-2p/latin-400.css";
import "./style.css";
import { Game } from "./game/game";
import { Screen } from "./render/screen";
import { TOTAL_LEVELS } from "./game/questions";

const stage = document.getElementById("stage")!;
const screen = new Screen(stage);

// Dev helper: ?level=42 starts the run at level 42.
const requested = Number(new URLSearchParams(location.search).get("level"));
const startLevel =
  Number.isInteger(requested) && requested >= 1 && requested <= TOTAL_LEVELS
    ? requested
    : 1;

const game = new Game(screen, stage, startLevel);
if (import.meta.env.DEV) Object.assign(window, { game });

let last = performance.now();
function frame(now: number): void {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.update(dt);
  game.draw();
  requestAnimationFrame(frame);
}

// Wait for the pixel font so the first frames don't render in a fallback font.
document.fonts
  .load('8px "Press Start 2P"')
  .finally(() => requestAnimationFrame(frame));
