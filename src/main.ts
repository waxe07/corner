/**
 * A channel in Telegram for iOS where posts have corners, like pages: pull the upper right corner of a post and it stays folded.
 *
 * The gesture takes nothing away. It starts only on the corner itself (46 pt) and only downwards to the left, across the sheet.
 * A vertical move from the same place is still scrolling.
 */
import { Corners, type Corner } from './corners';
import { Feed, FLOOR, H, W } from './feed';
import { settled } from './glass';
import { clamp, Spring, Tracker } from './motion';
import { POSTS } from './posts';
import { screen } from './screen';

if (/iPhone|iPad|Macintosh/.test(navigator.userAgent)) document.body.classList.add('apple');
const phone = document.getElementById('phone')!;
let feed: Feed, corners: Corners;

async function start() {
  await document.fonts?.ready;
  const list = screen(phone);
  feed = new Feed(list, POSTS);
  // The buttons go under the title bar and above the history.
  corners = new Corners(phone, feed);
  const long = feed.items.find((it) => it.post.title)!;
  feed.scroll.place(clamp(long.y - 52, 0, feed.scroll.max));
  listen(); fit(); wake();
  Object.assign(window, { __settled: settled, __scene: { feed, corners, long, get running() { return running; } }, __ready: true });
}

function frame(dt: number) { feed.step(dt); corners.step(dt); draw(); }
function draw() { feed.draw(); corners.draw(); }

// ---------- gestures ----------
type Grab = { kind: 'scroll' | 'corner' | 'fold' | 'button' | 'down' | 'idle'; x: number; y: number; at: [number, number]; from: [number, number]; place: number; moved: boolean; corner?: Corner; down: Tracker };
let grab: Grab | undefined;
const local = (e: PointerEvent): [number, number] => { const b = phone.getBoundingClientRect(), k = b.width / W; return [(e.clientX - b.left) / k, (e.clientY - b.top) / k]; };

function listen() {
  phone.addEventListener('pointerdown', (e) => {
    if (grab) return;
    const [x, y] = local(e);
    phone.setPointerCapture(e.pointerId);
    const g: Grab = grab = { kind: 'idle', x, y, at: [x, y], from: [0, 0], place: feed.scroll.value, moved: false, down: new Tracker() };
    g.down.reset(y, performance.now());
    if (corners.onButton(x, y)) { g.kind = 'button'; corners.press.to(1); }
    else if (corners.onDown(x, y)) g.kind = 'down';
    else if (y > 108 && y < FLOOR + 6) {
      const moving = feed.scroll.speed > 60, item = moving ? undefined : corners.under(x, y);
      feed.scroll.grab();
      g.kind = item ? 'corner' : 'scroll';
      if (item) { g.corner = corners.touch(item); g.from = [g.corner.x.target, g.corner.y.target]; }
    }
    wake();
  });
  phone.addEventListener('pointermove', (e) => {
    if (!grab) return;
    const g = grab, [x, y] = local(e), dx = x - g.x, dy = y - g.y;
    g.down.push(y, performance.now()); g.at = [x, y];
    if (g.kind === 'corner' && Math.hypot(dx, dy) > 6) {
      g.moved = true;
      // Across the sheet - the corner, along it - scrolling. A corner that is already folded goes anywhere with the finger.
      if (g.corner!.kept || (dx < 0 && dy > 0 && Math.abs(dx) > 0.24 * dy && dy > 0.2 * Math.abs(dx))) g.kind = 'fold';
      else { corners.open(g.corner!); g.kind = 'scroll'; g.y = y; }
    }
    if (g.kind === 'fold') corners.drag(g.corner!, g.from[0] + dx, g.from[1] + dy);
    else if (g.kind === 'scroll') { feed.scroll.drag(g.y - y); g.y = y; }
    wake();
  });
  const finish = () => {
    if (!grab) return;
    const g = grab, v = g.down.velocity(performance.now());
    grab = undefined;
    corners.press.to(0);
    if (g.kind === 'scroll') feed.scroll.release(-v);
    else if (g.kind === 'corner' || g.kind === 'fold') {
      feed.scroll.release(0);
      if (g.kind === 'fold') corners.release(g.corner!, g.place); else corners.open(g.corner!);     // a tap on a folded corner straightens it
    } else if (g.kind === 'button' && Math.hypot(g.at[0] - g.x, g.at[1] - g.y) < 30) corners.back();
    else if (g.kind === 'down') feed.scroll.glide(feed.scroll.max, 0, { stiffness: 92, damping: 19.2 });
    wake();
  };
  phone.addEventListener('pointerup', finish);
  phone.addEventListener('pointercancel', finish);
}

// ---------- the loop runs only while something moves ----------
let running = false, last = 0;
function wake() {
  if (running || !corners) return;
  running = true; last = 0;
  requestAnimationFrame(loop);
}
function loop(now: number) {
  frame(last ? Math.min((now - last) / 1000, 1 / 24) : 1 / 60);
  last = now;
  if (grab || !feed.scroll.resting || !corners.resting) requestAnimationFrame(loop); else running = false;
}

/** On a computer - a phone in a frame, on a phone - the whole screen. */
function fit() {
  const w = innerWidth, h = innerHeight, bare = new URLSearchParams(location.search).has('bare');
  const wide = !bare && w > 520, k = bare ? 1 : wide ? Math.min(1.15, (h - 60) / (H + 24)) : Math.min(w / W, h / H);
  document.body.classList.toggle('framed', wide);
  phone.style.transform = k === 1 ? '' : `scale(${k})`;
}
addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('resize', () => { fit(); wake(); });
start();
