/**
 * Corners: which posts are folded and the button that brings you back.
 * A fold is a part of its post and goes away with it. In the same measure in which the post leaves the screen a drop comes off the button
 * "scroll to the end" (the place of mentions and reactions in ChatHistoryNavigationButtons): the post in small, with the same folded edge.
 * The post comes back and the drop goes back into the button. All of it follows the scrolling, there is nothing to play.
 */
import { FLOOR, TOP, type Feed, type Item } from './feed';
import { fold, FoldArt, trace, type Folded, type Point } from './fold';
import { Glass } from './glass';
import { ICONS } from './icons';
import { IMAGES } from './images';
import { clamp, part, rubber, Spring, SPRINGS } from './motion';
import { el, GLASS } from './screen';

export const LEG = 30;                                   // a folded corner: both sides, pt
const KEEP = 46;                                         // a pull after which the corner stays folded
const PRESSED = 2.2, HELD = 10;                          // radius of the bend: pressed flat, in the hand
const LEAVING = 150;                                    // the last points of a post on the screen: the drop grows over them
const PAPER = { stiffness: 300, damping: 24 };
const PRESS = { stiffness: 420, damping: 24 }, OPEN = { stiffness: 230, damping: 15 };
const SPOT = { x: 336, y: 754, size: 40, gap: 12 };      // ChatHistoryNavigationButtons.swift

export class Corner {
  readonly x = new Spring(0, PRESS); readonly y = new Spring(0, PRESS);
  readonly roll = new Spring(HELD, SPRINGS.native);
  readonly ink = new Spring(0, SPRINGS.native);
  kept = false; held = false;
  /** How much of the post has left the screen: 0 - it is here, 1 - it is gone. */
  gone = 0;
  /** Where the history stood when the corner was folded. */
  place = 0; order = 0;
  readonly points: Point[];
  readonly at: Point;
  readonly art: FoldArt;
  constructor(readonly item: Item) {
    this.at = [item.w, 0];
    this.points = trace(item.outline, this.at);
    this.art = new FoldArt(item.node);
    for (const s of [this.x, this.y]) s.unit = 20;
  }
  get pull() { return Math.hypot(this.x.value, this.y.value); }
  get resting() { return [this.x, this.y, this.roll, this.ink].every((s) => s.resting); }
  remove() { this.art.root.remove(); this.item.sheet.style.clipPath = `path("${this.item.outline}")`; }
}

/**
 * What the button shows: a round piece of the post with a folded edge, so you see where it leads. The edge is folded by the same paper
 * as the post. A post without a picture shows its lines.
 */
class Mini {
  root: HTMLElement; private sheet: HTMLElement; private art: FoldArt; private item?: Item;
  private static readonly R = 19;
  private static readonly EDGE: Point = [20 + 19 * Math.SQRT1_2, 20 - 19 * Math.SQRT1_2];
  private readonly points: Point[];
  /** 0 - flat, 1 - folded. */
  readonly bend = new Spring(0, { stiffness: 330, damping: 17 });
  constructor(parent: Element) {
    this.root = el('label nav', parent); this.sheet = el('mini', this.root); this.art = new FoldArt(this.root);
    const r = Mini.R;
    this.points = trace(`M20 ${20 - r}A${r} ${r} 0 0 1 20 ${20 + r}A${r} ${r} 0 0 1 20 ${20 - r}Z`, Mini.EDGE);
  }
  set(item: Item) {
    if (item === this.item) return;
    this.item = item;
    const { photo } = item.post;
    this.sheet.innerHTML = photo ? '' : '<svg width="40" height="40" viewBox="0 0 40 40" stroke="#fff" stroke-width="2" stroke-linecap="round"><path d="M11 16.500h13M11 21.500h18M11 26.500h11"/></svg>';
    this.sheet.style.backgroundImage = photo ? `url(${IMAGES[photo]})` : '';
  }
  draw() {
    const pull = 11.5 * this.bend.value, f = fold(this.points, Mini.EDGE, { tx: -Math.abs(pull), ty: Math.abs(pull), r: 1.5 });
    this.sheet.style.clipPath = f ? `path("${f.front}")` : 'circle(19px at 20px 20px)';
    this.art.root.style.display = f ? '' : 'none';
    if (f) this.art.draw(f, 1.5, 1);
  }
}

export class Corners {
  readonly list: Corner[] = [];
  /** The drop: 0 - inside the button below, 1 - on its own place. */
  readonly drop = new Spring(0, { stiffness: 170, damping: 19 });
  readonly down = new Spring(1, SPRINGS.liquid); readonly press = new Spring(0, SPRINGS.touch);
  private glass: Glass; private mini: Mini; private arrow: HTMLElement; private count: HTMLElement;
  private orders = 0;

  constructor(root: Element, private feed: Feed) {
    this.glass = new Glass(root, GLASS);
    this.mini = new Mini(root);
    this.arrow = el('label nav', root, ICONS.down);
    this.count = el('count', root);
  }
  get resting() { return [this.drop, this.down, this.press, this.mini.bend].every((s) => s.resting) && this.list.every((c) => c.resting && (c.kept || c.held)); }
  /** Folded posts that are out of sight, the last one first. */
  get away() { return this.list.filter((c) => c.kept && c.gone > 0.5).sort((a, b) => b.order - a.order); }
  private get dropY() { return SPOT.y - this.drop.value * this.down.value * (SPOT.size + SPOT.gap); }

  /** The post whose corner is under the finger. */
  under(x: number, y: number) {
    return this.feed.items.find((it) => { const cx = it.x + it.w, cy = this.feed.screenY(it.y); return cy > 84 && x > cx - 46 && x < cx + 14 && y > cy - 16 && y < cy + 46; });
  }
  onButton(x: number, y: number) { return this.drop.target > 0.5 && Math.hypot(x - SPOT.x - 20, y - this.dropY - 20) < 26; }
  onDown(x: number, y: number) { return this.down.target === 1 && Math.hypot(x - SPOT.x - 20, y - SPOT.y - 20) < 26; }

  /** A finger on the corner: it comes off the wallpaper a little and shows that it can be pulled. */
  touch(item: Item) {
    let c = this.list.find((v) => v.item === item);
    if (!c) { c = new Corner(item); this.list.push(c); }
    c.held = true;
    if (!c.kept) { c.x.to(-11, SPRINGS.touch); c.y.to(11, SPRINGS.touch); c.roll.set(8); }
    return c;
  }
  drag(c: Corner, tx: number, ty: number) {
    const pull = Math.hypot(tx, ty), angle = clamp(Math.atan2(Math.max(0.01, ty), Math.max(0.01, -tx)), 0.26, 1.31), far = pull > 150 ? 150 + rubber(pull - 150, 120) : pull;
    const hand = { stiffness: 2600, damping: 98 };
    c.x.to(-Math.cos(angle) * far, hand); c.y.to(Math.sin(angle) * far, hand);
    c.roll.to(HELD, SPRINGS.native);
    const ready = pull > KEEP ? 1 : 0;
    if (c.ink.target !== ready) { c.ink.to(ready); navigator.vibrate?.(8); }
  }
  release(c: Corner, place: number) { if (c.ink.target === 1) this.keep(c, place); else this.open(c); }
  keep(c: Corner, place: number) {
    if (!c.kept) c.place = place;
    c.held = false; c.kept = true; c.order = ++this.orders;
    c.x.to(-LEG, PRESS); c.y.to(LEG, PRESS); c.roll.to(PRESSED, PAPER); c.ink.to(1);
  }
  open(c: Corner) { c.held = false; c.kept = false; c.x.to(0, OPEN); c.y.to(0, OPEN); c.roll.to(HELD, SPRINGS.native); }

  /** Back to the last folded post. The next tap goes to the one before it. */
  back() {
    const c = this.away[0];
    if (!c) return;
    c.order = -(++this.orders);
    this.feed.scroll.glide(c.place, 0, { stiffness: 92, damping: 19.2 });
  }

  step(dt: number) {
    const speed = this.feed.scroll.speed;
    let out = 0;
    for (const c of this.list) {
      const y = this.feed.screenY(c.item.y), h = c.item.h, seen = Math.min(y + h, FLOOR) - Math.max(y, TOP);
      c.gone = c.kept ? 1 - clamp(seen / Math.min(h, LEAVING)) : 0;
      out = Math.max(out, c.gone);
      // On the move the air gets under the fold: it swells and lies down again when the history stops.
      if (c.kept && !c.held) c.roll.to(PRESSED + Math.min(6.5, speed / 420), PAPER);
      for (const s of [c.x, c.y, c.roll, c.ink]) s.step(dt);
    }
    for (const c of this.list.filter((v) => !v.kept && !v.held && v.pull < 0.4 && Math.hypot(v.x.velocity, v.y.velocity) < 12)) { c.remove(); this.list.splice(this.list.indexOf(c), 1); }
    if (this.drop.target !== out) this.drop.to(out);
    const end = this.feed.scroll.max - this.feed.scroll.value < 60 ? 0 : 1;
    if (this.down.target !== end) this.down.to(end);
    // The edge folds when the drop has come off.
    const loose = this.drop.value > 0.72 ? 1 : 0;
    if (this.mini.bend.target !== loose) this.mini.bend.to(loose);
    for (const s of [this.drop, this.down, this.press, this.mini.bend]) s.step(dt);
  }

  draw() {
    const { size } = SPOT, cx = SPOT.x + 20, u = this.drop.value, v = this.down.value, y = this.dropY + 20;
    // One piece of glass: the drop swells on the button, stretches the neck and comes off.
    const s = size * (0.55 + 0.45 * part(u, 0, 0.8) + 0.12 * this.press.value) * (v > 0.5 ? 1 : part(u, 0, 0.6)), d = size * Math.max(0, v), shapes = [];
    if (d > 2) shapes.push({ x: cx - d / 2, y: SPOT.y + 20 - d / 2, w: d, h: d, r: d / 2 });
    if (u > 0.01 && s > 2) shapes.push({ x: cx - s / 2, y: y - s / 2, w: s, h: s, r: s / 2 });
    this.glass.fade(shapes.length ? 1 : 0);
    if (shapes.length) this.glass.setShapes(shapes, shapes.length > 1 ? 30 * (1 - part(u, 0.72, 1)) : 0, { x: SPOT.x - 14, y: SPOT.y - size - SPOT.gap - 16, w: size + 28, h: size * 2 + SPOT.gap + 30 });
    this.arrow.style.opacity = clamp(v).toFixed(3);
    this.arrow.style.transform = `translate(${SPOT.x}px,${SPOT.y}px) scale(${(0.2 + 0.8 * v).toFixed(4)})`;
    const away = this.away, last = away[0], inside = part(u, 0.3, 0.8);
    if (last) this.mini.set(last.item);
    this.mini.root.style.visibility = inside > 0.004 ? '' : 'hidden';
    this.mini.root.style.opacity = inside.toFixed(3);
    this.mini.root.style.transform = `translate(${SPOT.x}px,${(y - 20).toFixed(2)}px) scale(${(s / size * (0.8 + 0.2 * inside)).toFixed(4)})`;
    this.mini.draw();
    this.count.style.display = away.length > 1 ? '' : 'none';
    if (away.length > 1) { this.count.textContent = String(away.length); this.count.style.transform = `translate(${SPOT.x + 10}px,${(y + 7).toFixed(2)}px)`; }
    for (const c of this.list) {
      const { item } = c, r = Math.max(1.2, c.roll.value);
      let { value: tx } = c.x, { value: ty } = c.y;
      if (tx > 0 || ty < 0) { tx = -Math.abs(tx) * 0.7; ty = Math.abs(ty) * 0.7; }        // past flat it bends up again, a little less
      const f: Folded | undefined = fold(c.points, c.at, { tx, ty, r });
      item.sheet.style.clipPath = `path("${f ? f.front : item.outline}")`;
      c.art.root.style.display = f ? '' : 'none';
      if (f) c.art.draw(f, r, c.ink.value);
    }
  }
}
