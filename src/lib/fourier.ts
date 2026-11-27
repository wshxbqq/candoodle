export const ORDERS = [1, 2, 4, 8, 16, 24, 48, 96, 192] as const;
export const SAMPLE_COUNT = 4096;

const TAU = 2 * Math.PI;
const COS = Float64Array.from({ length: SAMPLE_COUNT }, (_, i) => Math.cos((TAU * i) / SAMPLE_COUNT));
const SIN = Float64Array.from({ length: SAMPLE_COUNT }, (_, i) => Math.sin((TAU * i) / SAMPLE_COUNT));

export type Point = [number, number];
export type Stroke = Point[];

export interface Term {
  ax: number;
  bx: number;
  ay: number;
  by: number;
  rx: number;
  ry: number;
}

export interface Level {
  order: number;
  x: Float64Array;
  y: Float64Array;
  error: number;
}

export interface FourierModel {
  samples: [number, number, number][];
  mean: [number, number];
  terms: Term[];
  levels: Level[];
}

function dist(a: Point, b: Point) {
  return Math.hypot(b[0] - a[0], b[1] - a[1]);
}

/** Nearest-neighbour routing so the pen spends little time flying between strokes. */
export function sampleRoute(strokes: Stroke[]) {
  const pending = strokes.slice(1);
  const route: Stroke[] = [strokes[0]];
  while (pending.length) {
    const pen = route[route.length - 1][route[route.length - 1].length - 1];
    let best = Infinity;
    let next = 0;
    let reverse = false;
    pending.forEach((stroke, i) => {
      for (const flip of [false, true]) {
        const gap = dist(pen, flip ? stroke[stroke.length - 1] : stroke[0]);
        if (gap < best) {
          best = gap;
          next = i;
          reverse = flip;
        }
      }
    });
    const [stroke] = pending.splice(next, 1);
    route.push(reverse ? stroke.slice().reverse() : stroke);
  }

  const segments: { a: Point; b: Point; start: number; step: number; stroke: number }[] = [];
  let length = 0;
  let previous = route[0][0];
  function append(point: Point, stroke: number) {
    const step = dist(previous, point);
    if (step) {
      segments.push({ a: previous, b: point, start: length, step, stroke });
      length += step;
    }
    previous = point;
  }
  route.forEach((stroke, i) => {
    append(stroke[0], -1);
    stroke.slice(1).forEach((p) => append(p, i));
  });
  append(route[0][0], -1);

  let index = 0;
  return Array.from({ length: SAMPLE_COUNT }, (_, i) => {
    const s = (i * length) / SAMPLE_COUNT;
    while (index + 1 < segments.length && segments[index + 1].start <= s) index++;
    const { a, b, start, step, stroke } = segments[index];
    const t = (s - start) / step;
    return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), stroke] as [number, number, number];
  });
}

export function transform(strokes: Stroke[]): FourierModel {
  const samples = sampleRoute(strokes);
  const mean: [number, number] = [0, 0];
  for (const [x, y] of samples) {
    mean[0] += x / SAMPLE_COUNT;
    mean[1] += y / SAMPLE_COUNT;
  }
  const energy = samples.reduce(
    (v, [x, y]) => v + (x - mean[0]) ** 2 + (y - mean[1]) ** 2,
    0,
  );
  const xs = new Float64Array(SAMPLE_COUNT).fill(mean[0]);
  const ys = new Float64Array(SAMPLE_COUNT).fill(mean[1]);
  const terms: Term[] = [];
  const levels: Level[] = [];
  const maxOrder = ORDERS[ORDERS.length - 1];

  for (let k = 1; k <= maxOrder; k++) {
    let ax = 0;
    let bx = 0;
    let ay = 0;
    let by = 0;
    for (let i = 0; i < SAMPLE_COUNT; i++) {
      const phase = (i * k) % SAMPLE_COUNT;
      const [x, y] = samples[i];
      ax += x * COS[phase];
      bx += x * SIN[phase];
      ay += y * COS[phase];
      by += y * SIN[phase];
    }
    ax *= 2 / SAMPLE_COUNT;
    bx *= 2 / SAMPLE_COUNT;
    ay *= 2 / SAMPLE_COUNT;
    by *= 2 / SAMPLE_COUNT;
    terms.push({ ax, bx, ay, by, rx: Math.hypot(ax, bx), ry: Math.hypot(ay, by) });
    for (let i = 0; i < SAMPLE_COUNT; i++) {
      const phase = (i * k) % SAMPLE_COUNT;
      xs[i] += ax * COS[phase] + bx * SIN[phase];
      ys[i] += ay * COS[phase] + by * SIN[phase];
    }
    if ((ORDERS as readonly number[]).includes(k)) {
      const residual = samples.reduce(
        (v, [x, y], i) => v + (x - xs[i]) ** 2 + (y - ys[i]) ** 2,
        0,
      );
      levels.push({ order: k, x: xs.slice(), y: ys.slice(), error: (100 * Math.sqrt(residual / energy)) || 0 });
    }
  }
  return { samples, mean, terms, levels };
}

export function walkChains(
  model: FourierModel,
  n: number,
  tick: number,
  left: number,
  top: number,
  visit?: (axis: 0 | 1, x: number, y: number, r: number, nx: number, ny: number) => void,
) {
  let x = model.mean[0];
  let u = top;
  let v = left;
  let y = model.mean[1];
  for (let k = 1; k <= n; k++) {
    const phase = (k * tick) % SAMPLE_COUNT;
    const c = COS[phase];
    const s = SIN[phase];
    const { ax, bx, ay, by, rx, ry } = model.terms[k - 1];
    const nx = x + ax * c + bx * s;
    const nu = u + ax * s - bx * c;
    const nv = v + by * c - ay * s;
    const ny = y + ay * c + by * s;
    if (visit) {
      visit(0, x, u, rx, nx, nu);
      visit(1, v, y, ry, nv, ny);
    }
    x = nx;
    u = nu;
    v = nv;
    y = ny;
  }
  return { x, y, upperY: u, leftX: v };
}

/** Parse `<polyline points="...">` from a normalized SVG document. */
export function parseStrokes(svg: string): Stroke[] {
  const strokes: Stroke[] = [];
  const re = /<polyline[^>]*?points\s*=\s*"([^"]+)"/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(svg))) {
    const pts = m[1]
      .trim()
      .split(/\s+/)
      .map((pair) => {
        const [x, y] = pair.split(",").map(Number);
        return [x, y] as Point;
      })
      .filter((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]));
    if (pts.length > 1) strokes.push(pts);
  }
  if (!strokes.length) {
    // Fallback: accept <point x=".." y=".."> sequences inside <polyline>
    const alt = /<polyline[^>]*>([\s\S]*?)<\/polyline>/gi;
    while ((m = alt.exec(svg))) {
      const pts = [...m[1].matchAll(/<point[^>]*x\s*=\s*"([-\d.]+)"[^>]*y\s*=\s*"([-\d.]+)"/gi)].map(
        (p) => [Number(p[1]), Number(p[2])] as Point,
      );
      if (pts.length > 1) strokes.push(pts);
    }
  }
  return strokes;
}

export function bbox(strokes: Stroke[]) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const stroke of strokes) {
    for (const [x, y] of stroke) {
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
  }
  return { minX, minY, maxX, maxY };
}

/** Fit parsed strokes into a 400×400 box, preserving aspect ratio. */
export function normalizeStrokes(strokes: Stroke[]): Stroke[] {
  const box = bbox(strokes);
  const w = box.maxX - box.minX || 1;
  const h = box.maxY - box.minY || 1;
  const scale = 400 / Math.max(w, h);
  const ox = (400 - w * scale) / 2;
  const oy = (400 - h * scale) / 2;
  return strokes.map((s) =>
    s.map(
      ([x, y]) =>
        [(x - box.minX) * scale + ox, (y - box.minY) * scale + oy] as [number, number],
    ),
  );
}
