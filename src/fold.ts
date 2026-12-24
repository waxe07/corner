/**
 * A corner of paper. The sheet does not break along a line, it goes round a roller: everything past the crease first climbs a cylinder
 * of radius R and then lies on its back above the sheet. Paper does not stretch, so a point at a distance d from the crease goes to
 *   R sin(d / R)   while it is on the roller,
 *   pi R - d       after it.
 * That gives two outlines: what is left of the front and what is seen of the back.
 */
export type Point = [number, number];
export type Bend = { tx: number; ty: number; r: number };
export type Folded = {
  front: string; back: string;
  /** Unit vector from the tip to the corner, and the lines across it: where the roller ends and where the tip lies. */
  nx: number; ny: number; ridge: Point; tip: Point; crease: Point; height: number;
};

/** Points of an outline: dense next to the corner, sparse along the straight sides far from it. */
export function trace(path: string, corner: Point, near = 230): Point[] {
  const node = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  node.setAttribute('d', path);
  const total = node.getTotalLength(), all: Point[] = [], out: Point[] = [];
  for (let s = 0; s < total; s += 1.5) { const p = node.getPointAtLength(s); all.push([p.x, p.y]); }
  all.forEach((p, i) => {
    const a = all[(i || all.length) - 1], b = all[(i + 1) % all.length];
    const bent = Math.abs((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0])) > 0.004;
    if (bent || Math.hypot(p[0] - corner[0], p[1] - corner[1]) < near) out.push(p);
  });
  return out;
}

/** The part of a polygon where d is below the limit (or above it). */
function cut(points: Point[], d: (p: Point) => number, limit: number, below: boolean) {
  const out: Point[] = [], side = (v: number) => (below ? limit - v : v - limit);
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length], da = side(d(a)), db = side(d(b));
    if (da >= 0) out.push(a);
    if (da >= 0 !== db >= 0) {
      // The cut itself is also sampled: it lies on the roller and has to stay a smooth line.
      const t = da / (da - db);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out;
}
const toPath = (points: Point[]) => {
  let s = '';
  for (let i = 0; i < points.length; i++) s += (i ? 'L' : 'M') + points[i][0].toFixed(2) + ' ' + points[i][1].toFixed(2);
  return s ? s + 'Z' : 'M0 0Z';
};

/** How far a point that lies h above the sheet is seen from its place. Zero - we look straight down. The film sets it from its camera. */
const view = (): Point => (window as any).__view ?? [0, 0];

/** The corner is pulled by (tx, ty). Returns undefined while the sheet is flat. */
export function fold(points: Point[], corner: Point, { tx, ty, r }: Bend): Folded | undefined {
  const pull = Math.hypot(tx, ty);
  if (pull < 0.35) return undefined;
  const nx = -tx / pull, ny = -ty / pull, half = Math.PI * r;
  // The distance from the crease to the corner that moves the corner exactly by the pull.
  let reach = (pull + half) / 2;
  if (pull < half) { let lo = 0, hi = half; for (let i = 0; i < 30; i++) { reach = (lo + hi) / 2; if (reach - r * Math.sin(reach / r) < pull) lo = reach; else hi = reach; } }
  const cx = corner[0] - nx * reach, cy = corner[1] - ny * reach, [vx, vy] = view();
  const d = (p: Point) => (p[0] - cx) * nx + (p[1] - cy) * ny;
  const place = (p: Point): Point => {
    const v = d(p);
    if (v <= 0) return p;
    const s = v < half ? r * Math.sin(v / r) : half - v, z = v < half ? r * (1 - Math.cos(v / r)) : 2 * r;
    return [p[0] + nx * (s - v) + vx * z, p[1] + ny * (s - v) + vy * z];
  };
  const top = half / 2, far = reach < half ? r * Math.sin(reach / r) : half - reach, up = 2 * r;
  return {
    front: toPath(cut(points, d, top, true).map(place)),
    back: reach > top ? toPath(cut(points, d, top, false).map(place)) : '',
    nx, ny, crease: [cx, cy], ridge: [cx + nx * r + vx * r, cy + ny * r + vy * r], tip: [cx + nx * far + vx * up, cy + ny * far + vy * up], height: up,
  };
}

const NS = 'http://www.w3.org/2000/svg';
const svg = (tag: string, attrs: Record<string, string | number>, parent: Element) => {
  const node = document.createElementNS(NS, tag);
  for (const name in attrs) node.setAttribute(name, String(attrs[name]));
  parent.append(node);
  return node;
};
let ids = 0;
const PAPER = [232, 235, 241], ACCENT = [62, 136, 247];

/** The folded corner as a picture: a shadow on the sheet, light on the bend, the back of the paper. */
export class FoldArt {
  root: SVGElement;
  private shadow: SVGElement; private bend: SVGElement; private back: SVGElement; private light: SVGElement; private edge: SVGElement;
  private across: SVGElement[];
  constructor(parent: Element) {
    const id = `fold${++ids}`, root = svg('svg', { class: 'fold', width: 1, height: 1 }, parent), defs = svg('defs', {}, root);
    const ramp = (name: string, stops: [number, string, number][]) => {
      const g = svg('linearGradient', { id: id + name, gradientUnits: 'userSpaceOnUse' }, defs);
      for (const [at, color, alpha] of stops) svg('stop', { offset: at, 'stop-color': color, 'stop-opacity': alpha }, g);
      return g;
    };
    // Light falls from above and a little from the left: the roller is dark where it turns over, bright on its upper back.
    this.across = [
      ramp('a', [[0, '#fff', 0], [0.55, '#fff', 0.16], [0.8, '#fff', 0.05], [1, '#000', 0.3]]),
      ramp('b', [[0, '#000', 0.42], [0.1, '#000', 0.12], [0.3, '#fff', 0.34], [0.62, '#fff', 0.1], [1, '#000', 0.05]]),
      ramp('c', [[0, '#fff', 0.12], [1, '#000', 0.16]]),
    ];
    this.root = root;
    this.shadow = svg('path', { fill: '#000' }, root);
    this.bend = svg('path', { fill: `url(#${id}a)` }, root);
    this.back = svg('path', {}, root);
    svg('path', { class: 'body', fill: `url(#${id}c)` }, root);
    this.light = svg('path', { fill: `url(#${id}b)` }, root);
    this.edge = svg('path', { fill: 'none', stroke: '#fff', 'stroke-opacity': 0.38, 'stroke-width': 0.6 }, root);
  }

  /** ink: 0 - the back is plain paper, 1 - it has taken the colour of a mark. */
  draw(f: Folded, r: number, ink: number) {
    const { nx, ny, crease, ridge, tip, height } = f, set = (g: SVGElement, a: Point, b: Point) => { g.setAttribute('x1', a[0].toFixed(2)); g.setAttribute('y1', a[1].toFixed(2)); g.setAttribute('x2', b[0].toFixed(2)); g.setAttribute('y2', b[1].toFixed(2)); };
    set(this.across[0], [crease[0] - nx * r * 2.6, crease[1] - ny * r * 2.6], [crease[0] + nx * r, crease[1] + ny * r]);
    set(this.across[1], ridge, [ridge[0] - nx * r * 2.4, ridge[1] - ny * r * 2.4]);
    set(this.across[2], [crease[0], crease[1]], tip);
    this.bend.setAttribute('d', f.front);
    const body = this.root.querySelector('.body')!;
    for (const node of [this.shadow, this.back, body, this.light, this.edge]) node.setAttribute('d', f.back || 'M0 0Z');
    this.back.setAttribute('fill', `rgb(${PAPER.map((v, i) => Math.round(v + (ACCENT[i] - v) * ink)).join()})`);
    this.shadow.setAttribute('transform', `translate(${(-0.12 * height).toFixed(2)} ${(1 + 0.42 * height).toFixed(2)})`);
    this.shadow.style.filter = `blur(${(1.6 + 0.42 * height).toFixed(2)}px)`;
    this.shadow.setAttribute('opacity', (0.34 + 0.2 * Math.min(1, 6 / (height + 1))).toFixed(3));
  }
}
