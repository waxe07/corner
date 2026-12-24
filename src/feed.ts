/**
 * Channel history: posts with photos, dates, views. Sizes and the bubble outline come from the Telegram iOS sources, commit 4334a02
 * (ChatMessageBubbleImages, ChatMessageItemCommon, ChatMessageDateAndStatusNode, ChatMessageShareButton).
 */
import viewsUrl from '../assets/views.png';
import { ICONS } from './icons';
import { IMAGES } from './images';
import { clamp, Scroller } from './motion';
import type { Post } from './posts';

export const W = 402, H = 874;
export const TOP = 122, FLOOR = 795;                     // the history lies between the title bar and the panel
const EDGE = 9, RADIUS = 16;                             // screen edge to bubble body, corner radius
const MAX = W - 36 - EDGE - 10;                          // the widest post: 10 pt less because of the share button
const PHOTO = 300, LINE = 22.4;

export type Item = { post: Post; x: number; y: number; w: number; h: number; node: HTMLElement; sheet: HTMLElement; outline: string };

/** Outline of a post. The tail sticks out by 4.8 pt at the bottom left. */
function postPath(w: number, h: number) {
  const r = RADIUS, f = (n: number) => n.toFixed(2), arc = (x: number, y: number) => `A${r} ${r} 0 0 1 ${f(x)} ${f(y)}`;
  return `M${r} 0H${f(w - r)}${arc(w, r)}V${f(h - r)}${arc(w - r, h)}H16A16 16 0 0 1 6.5 ${f(h - 2.76)}Q3.2 ${f(h)} -4.8 ${f(h)}A11.5 10.5 0 0 0 0 ${f(h - 8.5)}V${r}${arc(r, 0)}Z`;
}

const div = (cls: string, parent: Element, html = '') => {
  const n = document.createElement('div');
  n.className = cls; n.innerHTML = html;
  parent.append(n);
  return n;
};

export class Feed {
  items: Item[] = [];
  private days: { y: number; node: HTMLElement }[] = [];
  private height = 0;
  readonly scroll = new Scroller();

  constructor(private list: HTMLElement, posts: Post[]) {
    posts.forEach((p, i) => this.build(p, posts[i - 1]));
    this.scroll.max = this.height + 6 - (FLOOR - TOP);
  }

  /** Feed coordinates to the screen. */
  screenY(y: number) { return TOP + y - this.scroll.value; }

  private build(post: Post, before?: Post) {
    let y = this.height;
    if (before?.day !== post.day) {
      const node = div('day', this.list, `<span>${post.day}</span>`);
      y += 6;
      this.days.push({ y, node });
      y += 34 + 4;
    } else y += 6.7;
    // The sheet is the post itself and the only part that can be folded: the share button stays outside.
    const node = div('post', this.list), sheet = div('sheet', node), status = `<span class="time"><img src="${viewsUrl}" width="12.67" height="8.67" alt="">${post.views} ${post.time}</span>`;
    let w = 0, h = 0;
    if (post.photo) {
      const media = div('photo', sheet);
      media.style.cssText = `width:${PHOTO}px;height:${post.tall}px;background-image:url(${IMAGES[post.photo]})`;
      w = PHOTO + 2; h = post.tall! + 1;
    }
    if (post.text) {
      const text = div('text', sheet);
      if (post.title) div('', text).append(Object.assign(document.createElement('b'), { textContent: `${post.title}\n\n` }));
      const body = document.createElement('span'), gap = document.createElement('u');
      body.textContent = post.text;
      if (post.title) { const p = text.firstElementChild!; p.replaceWith(...p.childNodes); }
      text.append(body, gap);
      text.style.maxWidth = `${(w || MAX) - 22}px`;
      text.style.top = `${h + 5.5}px`;
      if (!w) w = Math.ceil(text.offsetWidth * 3) / 3 + 22;
      h += Math.round(text.offsetHeight / LINE) * LINE + 10.6;
      div('stamp', sheet, status);
    } else div('chip', sheet, status);
    const outline = postPath(w, h);
    node.style.width = sheet.style.width = `${w}px`; node.style.height = sheet.style.height = `${h}px`;
    sheet.style.clipPath = `path("${outline}")`;
    const share = div('share', node, ICONS.share);
    share.style.left = `${w + 8}px`;
    this.items.push({ post, x: EDGE, y, w, h, node, sheet, outline });
    this.height = y + h;
  }

  step(dt: number) { this.scroll.step(dt); }

  draw() {
    for (const it of this.items) {
      const y = this.screenY(it.y), seen = y < H + 40 && y + it.h > -40;
      it.node.style.visibility = seen ? '' : 'hidden';
      if (seen) it.node.style.transform = `translate(${it.x}px,${y.toFixed(2)}px)`;
    }
    this.days.forEach((d, i) => {
      const y = this.screenY(d.y), next = this.days[i + 1], limit = next ? this.screenY(next.y) - 34 : 1e6, stuck = y < 112;
      d.node.style.transform = `translate(0,${(stuck ? Math.min(112, limit) : y).toFixed(2)}px)`;
      // A date that has gone under the title bar shows itself only while the history is moving.
      d.node.style.opacity = stuck ? '0' : String(clamp((y - 112) / 14));
    });
  }
}
