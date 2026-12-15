// Question generators: 10 categories x 10 levels, difficulty rises inside each category.

export interface Question {
  text: string;
  answer: number;
}

export interface Category {
  name: string;
  /** Seconds on the bomb at difficulty 0 and difficulty 9. */
  time: [number, number];
  make: (difficulty: number) => Question;
}

const rand = (min: number, max: number): number =>
  Math.floor(Math.random() * (max - min + 1)) + min;
const pick = <T>(items: readonly T[]): T => items[rand(0, items.length - 1)];

const arithmetic: Category = {
  name: "ARITHMETIC",
  time: [12, 9],
  make(d) {
    if (d < 3) {
      const a = rand(2, 10 + d * 10);
      const b = rand(2, 10 + d * 10);
      return Math.random() < 0.5 || a < b
        ? { text: `${a} + ${b}`, answer: a + b }
        : { text: `${a} - ${b}`, answer: a - b };
    }
    if (d < 6) {
      const a = rand(2, 6 + d);
      const b = rand(2, 9 + d);
      return { text: `${a} x ${b}`, answer: a * b };
    }
    const a = rand(2, 12);
    const b = rand(2, 9);
    const c = rand(2, 9);
    if (d < 8) return { text: `${a} + ${b} x ${c}`, answer: a + b * c };
    const e = rand(1, 9);
    const minus = rand(1, b * c);
    return { text: `${b} x ${c} - ${minus} + ${e}`, answer: b * c - minus + e };
  },
};

const fractions: Category = {
  name: "FRACTIONS",
  time: [18, 13],
  make(d) {
    if (d < 3) {
      const den = pick([2, 4, 5, 8, 10]);
      const a = rand(1, den - 1);
      const b = rand(1, den - 1);
      return { text: `${a}/${den} + ${b}/${den}`, answer: (a + b) / den };
    }
    if (d < 6) {
      const den = pick([2, 3, 4, 5, 10]);
      const num = rand(1, den - 1);
      const whole = den * rand(2, 4 + d);
      return { text: `${num}/${den} OF ${whole}`, answer: (num / den) * whole };
    }
    const pairs: [number, number][] = [
      [2, 4],
      [3, 6],
      [2, 6],
      [4, 8],
      [3, 9],
      [5, 10],
      [2, 3],
      [3, 4],
    ];
    const [p, q] = pick(pairs);
    const a = rand(1, p - 1);
    const b = rand(1, q - 1);
    if (d < 8) return { text: `${a}/${p} + ${b}/${q}`, answer: a / p + b / q };
    const big = Math.max(a / p, b / q);
    const small = Math.min(a / p, b / q);
    const [bigText, smallText] =
      a / p >= b / q ? [`${a}/${p}`, `${b}/${q}`] : [`${b}/${q}`, `${a}/${p}`];
    return { text: `${bigText} - ${smallText}`, answer: big - small };
  },
};

const percentages: Category = {
  name: "PERCENTAGES",
  time: [16, 12],
  make(d) {
    if (d < 3) {
      const p = pick([10, 25, 50, 20]);
      const whole = rand(1, 10) * 20;
      return { text: `${p}% OF ${whole}`, answer: (p / 100) * whole };
    }
    if (d < 6) {
      const whole = pick([20, 40, 50, 80, 200]);
      const part = (whole * pick([5, 10, 20, 25, 40, 75])) / 100;
      return {
        text: `${part} IS ?% OF ${whole}`,
        answer: (part / whole) * 100,
      };
    }
    const price = rand(2, 20) * 10;
    const off = pick([10, 20, 25, 50]);
    if (d < 8)
      return {
        text: `${price} - ${off}% OFF`,
        answer: price * (1 - off / 100),
      };
    const up = pick([10, 20, 50]);
    return { text: `${price} + ${up}% TAX`, answer: price * (1 + up / 100) };
  },
};

const powers: Category = {
  name: "POWERS",
  time: [15, 11],
  make(d) {
    if (d < 3) {
      const base = rand(2, 5 + d);
      return { text: `${base}^2`, answer: base ** 2 };
    }
    if (d < 5) {
      const root = rand(2, 9 + d * 2);
      return { text: `SQRT(${root * root})`, answer: root };
    }
    if (d < 7) {
      const base = pick([2, 3, 4, 5, 10]);
      const exp = base === 2 ? rand(3, 7) : base === 10 ? rand(2, 4) : 3;
      return { text: `${base}^${exp}`, answer: base ** exp };
    }
    const a = rand(2, 9);
    const b = rand(2, 5);
    if (d < 9) return { text: `${a}^2 + ${b}^3`, answer: a ** 2 + b ** 3 };
    const cube = rand(2, 6);
    return { text: `CBRT(${cube ** 3}) x ${a}`, answer: cube * a };
  },
};

const sequences: Category = {
  name: "SEQUENCES",
  time: [18, 13],
  make(d) {
    const show = (items: number[]) => `${items.join(", ")}, ?`;
    if (d < 3) {
      const step =
        rand(2, 5 + d * 2) * (d === 2 && Math.random() < 0.5 ? -1 : 1);
      const start = step < 0 ? rand(40, 60) : rand(1, 20);
      const items = [0, 1, 2, 3].map((i) => start + i * step);
      return { text: show(items), answer: start + 4 * step };
    }
    if (d < 6) {
      const start = rand(1, 5);
      const ratio = rand(2, 3);
      const items = [0, 1, 2, 3].map((i) => start * ratio ** i);
      return { text: show(items), answer: start * ratio ** 4 };
    }
    if (d < 8) {
      const offset = rand(0, 4);
      const items = [1, 2, 3, 4].map((i) => (i + offset) ** 2);
      return { text: show(items), answer: (5 + offset) ** 2 };
    }
    const items = [rand(1, 5), rand(1, 5)];
    while (items.length < 5)
      items.push(items[items.length - 1] + items[items.length - 2]);
    return { text: show(items), answer: items[3] + items[4] };
  },
};

const algebra: Category = {
  name: "ALGEBRA",
  time: [18, 14],
  make(d) {
    const x = rand(2, 9 + d);
    if (d < 2) {
      const b = rand(2, 20);
      return { text: `X + ${b} = ${x + b}`, answer: x };
    }
    if (d < 4) {
      const a = rand(2, 9);
      return { text: `${a}X = ${a * x}`, answer: x };
    }
    if (d < 7) {
      const a = rand(2, 6);
      const b = rand(1, 15);
      return { text: `${a}X + ${b} = ${a * x + b}`, answer: x };
    }
    if (d < 9) {
      const a = rand(2, 5);
      const b = rand(1, x - 1);
      return { text: `${a}(X - ${b}) = ${a * (x - b)}`, answer: x };
    }
    const a = rand(2, 5);
    const b = rand(1, 9);
    return { text: `X/${a} + ${b} = ${x + b}`, answer: x * a };
  },
};

const geometry: Category = {
  name: "GEOMETRY",
  time: [20, 15],
  make(d) {
    if (d < 2) {
      const w = rand(2, 12);
      const h = rand(2, 12);
      return { text: `RECTANGLE ${w}X${h}: AREA?`, answer: w * h };
    }
    if (d < 4) {
      const side = rand(3, 25);
      return { text: `SQUARE SIDE ${side}: PERIMETER?`, answer: side * 4 };
    }
    if (d < 6) {
      const a = rand(30, 80);
      const b = rand(30, 80);
      return {
        text: `TRIANGLE ANGLES ${a}, ${b}: THIRD?`,
        answer: 180 - a - b,
      };
    }
    if (d < 8) {
      const base = rand(2, 10) * 2;
      const height = rand(3, 12);
      return {
        text: `TRIANGLE BASE ${base} HEIGHT ${height}: AREA?`,
        answer: (base * height) / 2,
      };
    }
    const [a, b, c] = pick([
      [3, 4, 5],
      [6, 8, 10],
      [5, 12, 13],
      [8, 15, 17],
      [9, 12, 15],
    ]);
    return { text: `RIGHT TRIANGLE ${a},${b}: HYPOTENUSE?`, answer: c };
  },
};

const ratios: Category = {
  name: "RATIOS",
  time: [20, 15],
  make(d) {
    if (d < 3) {
      const a = rand(1, 5);
      const b = rand(2, 7);
      const k = rand(2, 6);
      return { text: `${a}:${b} = ${a * k}:?`, answer: b * k };
    }
    if (d < 6) {
      const speed = rand(2, 12) * 10;
      const hours = rand(2, 5);
      return {
        text: `${speed} KM/H FOR ${hours}H: KM?`,
        answer: speed * hours,
      };
    }
    const a = rand(1, 4);
    const b = rand(a + 1, 7);
    const total = (a + b) * rand(2, 8);
    if (d < 8)
      return {
        text: `SPLIT ${total} AS ${a}:${b}: BIG PART?`,
        answer: (total / (a + b)) * b,
      };
    const workers = rand(2, 6);
    const days = rand(2, 6) * 2;
    const more = workers * 2;
    return {
      text: `${workers} WORKERS ${days} DAYS. ${more} WORKERS?`,
      answer: (workers * days) / more,
    };
  },
};

const probability: Category = {
  name: "PROBABILITY",
  time: [20, 15],
  make(d) {
    if (d < 3) {
      const event = pick([
        { text: "DIE: P(6)?", answer: 1 / 6 },
        { text: "DIE: P(EVEN)?", answer: 1 / 2 },
        { text: "COIN: P(HEADS)?", answer: 1 / 2 },
        { text: "DIE: P(>4)?", answer: 2 / 6 },
      ]);
      return event;
    }
    if (d < 6) {
      const red = rand(1, 6);
      const blue = rand(1, 6);
      return {
        text: `${red} RED ${blue} BLUE: P(RED)?`,
        answer: red / (red + blue),
      };
    }
    if (d < 8) {
      const flips = rand(2, 3);
      return { text: `${flips} COINS: P(ALL HEADS)?`, answer: 1 / 2 ** flips };
    }
    const sum = pick([2, 3, 7, 11, 12]);
    const ways: Record<number, number> = { 2: 1, 3: 2, 7: 6, 11: 2, 12: 1 };
    return { text: `2 DICE: P(SUM ${sum})?`, answer: ways[sum] / 36 };
  },
};

const pool = [
  arithmetic,
  fractions,
  percentages,
  powers,
  sequences,
  algebra,
  geometry,
  ratios,
  probability,
];

const mixed: Category = {
  name: "MIXED",
  time: [16, 12],
  make(d) {
    return pick(pool).make(Math.min(9, 6 + Math.floor(d / 3)));
  },
};

export const CATEGORIES: Category[] = [...pool, mixed];

/** Global time multiplier: raise it to make every level easier. */
export const TIME_SCALE = 1.3;

export const TOTAL_LEVELS = CATEGORIES.length * 10;

export function categoryFor(level: number): Category {
  return CATEGORIES[Math.floor((level - 1) / 10)];
}

export function difficultyFor(level: number): number {
  return (level - 1) % 10;
}

export function timeFor(level: number): number {
  const [start, end] = categoryFor(level).time;
  return (start + ((end - start) * difficultyFor(level)) / 9) * TIME_SCALE;
}

export function questionFor(level: number): Question {
  return categoryFor(level).make(difficultyFor(level));
}

/** Word questions end with "?", equations to solve get "SOLVE:", sums get " = ?". */
export function displayText(question: Question): string {
  if (question.text.endsWith("?")) return question.text;
  if (question.text.includes("=")) return `SOLVE: ${question.text}`;
  return `${question.text} = ?`;
}

/** Accepts "12", "-3", "0.5", "3/4", "x = 5", "25%". */
export function parseAnswer(raw: string): number | null {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/^x\s*=\s*/, "")
    .replace(/%$/, "")
    .replace(/\s+/g, "");
  if (cleaned === "") return null;
  const fraction = cleaned.match(/^(-?\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/);
  if (fraction) {
    const den = Number(fraction[2]);
    return den === 0 ? null : Number(fraction[1]) / den;
  }
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}

export function isCorrect(raw: string, answer: number): boolean {
  const value = parseAnswer(raw);
  if (value === null) return false;
  // Allows decimals rounded to 2 places (e.g. 1/3 typed as 0.33).
  return Math.abs(value - answer) < 0.006;
}
