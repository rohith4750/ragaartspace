/**
 * Draws a muggu, the rice flour pattern at a Telugu doorstep. It starts as a grid of dots. Then
 * one line weaves around every dot, until it is back where it began.
 */

type Point = [x: number, y: number];

export interface Muggu {
  /** The line, as an SVG path. */
  line: string;
  dots: Point[];
  /** How far the drawing reaches from its centre, which is at 0, 0. */
  reach: number;
}

/** The distance between two dots. */
const CELL = 100;

// Up, right, down, left. One more is a quarter turn clockwise.
const SIDES: Point[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];

/** Which places have a dot, by their distance from the centre. */
interface Shape {
  size: number;
  hasDot: (x: number, y: number) => boolean;
}

const LARGE: Shape[] = [
  { size: 5, hasDot: (x, y) => x + y <= 5 },
  { size: 4, hasDot: (x, y) => x * x + y * y <= 17 },
  { size: 5, hasDot: (x, y) => Math.max(x, y) <= 5 && Math.min(x, y) <= 2 && x + y <= 6 },
];

const SMALL: Shape[] = [
  { size: 3, hasDot: (x, y) => x + y <= 3 },
  { size: 2, hasDot: (x, y) => x + y <= 3 },
];

/** Random numbers from 0 to 1. The same seed always gives the same ones (mulberry32). */
function seededRandom(seed: number) {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The same seed always gives the same muggu. */
export function drawMuggu(seed: number, isSmall = false): Muggu {
  const random = seededRandom(seed);
  const shapes = isSmall ? SMALL : LARGE;

  // Most tries need several lines. About one in fifteen can be drawn in one line.
  for (;;) {
    const { size, hasDot } = shapes[Math.floor(random() * shapes.length)];
    const isMirrored = random() < 0.5;
    const wallChance = 0.05 + random() * 0.3;

    // Between two dots the line either crosses over, or meets a wall and turns back. Walls that
    // are the same on every side make the pattern even.
    const walls = new Map<string, boolean>();
    const hasWall = (x: number, y: number) => {
      const key = isMirrored
        ? `${Math.abs(x)},${Math.abs(y)}`
        : [[x, y], [-y, x], [-x, -y], [y, -x]].map(String).sort()[0];
      if (!walls.has(key)) walls.set(key, random() < wallChance);
      return walls.get(key)!;
    };
    const isDot = (x: number, y: number) => hasDot(Math.abs(x), Math.abs(y));
    const isOpen = ([x, y]: Point, side: number) => {
      const [dx, dy] = SIDES[side];
      return isDot(x + dx, y + dy) && !hasWall(x + dx / 2, y + dy / 2);
    };

    const dots: Point[] = [];
    for (let y = -size; y <= size; y++) {
      for (let x = -size; x <= size; x++) if (isDot(x, y)) dots.push([x, y]);
    }

    // Follow the line, a quarter of the way around a dot at a time.
    const curves: string[] = [];
    let dot = dots[0];
    let from = 0;
    let turn = 1;
    do {
      const to = (from + turn + 4) % 4;
      curves.push(curve(dot, from, to, isOpen(dot, from), isOpen(dot, to)));
      if (isOpen(dot, to)) {
        // Cross over to the next dot, and go around that one the other way.
        dot = [dot[0] + SIDES[to][0], dot[1] + SIDES[to][1]];
        from = (to + 2) % 4;
        turn = -turn;
      } else {
        from = to;
      }
    } while (dot[0] !== dots[0][0] || dot[1] !== dots[0][1] || from !== 0 || turn !== 1);

    if (curves.length === dots.length * 4) {
      const start = curves[0].split('C')[0];
      return {
        line: start + curves.map((text) => text.slice(text.indexOf('C'))).join('') + 'Z',
        dots: dots.map(([x, y]) => [x * CELL, y * CELL]),
        reach: (size + 0.75) * CELL,
      };
    }
  }
}

/** A quarter of the way around a dot, from the middle of one side to the middle of the next. */
function curve([x, y]: Point, from: number, to: number, isStartOpen: boolean, isEndOpen: boolean) {
  const [ax, ay] = SIDES[from];
  const [bx, by] = SIDES[to];
  // Where the line crosses over it runs diagonally, and along a wall it runs straight.
  const diagonal: Point = [(bx - ax) * Math.SQRT1_2, (by - ay) * Math.SQRT1_2];
  const [startX, startY] = isStartOpen ? diagonal : [bx, by];
  const [endX, endY] = isEndOpen ? diagonal : [-ax, -ay];
  const bend = isStartOpen && isEndOpen ? 0.236 : isStartOpen || isEndOpen ? 0.3 : 0.276;

  const start: Point = [x + ax / 2, y + ay / 2];
  const end: Point = [x + bx / 2, y + by / 2];
  const point = ([px, py]: Point) => `${Math.round(px * CELL)} ${Math.round(py * CELL)}`;
  return (
    `M${point(start)}` +
    `C${point([start[0] + startX * bend, start[1] + startY * bend])} ` +
    `${point([end[0] - endX * bend, end[1] - endY * bend])} ${point(end)}`
  );
}
