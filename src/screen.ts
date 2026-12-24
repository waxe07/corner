/** The fixed parts of a channel: title bar, the panel of a subscriber, status bar. Sizes for a 402 x 874 screen, Telegram iOS 4334a02. */
import wallUrl from '../assets/wallpaper.webp';
import { Glass, type GlassOptions } from './glass';
import { ICONS } from './icons';
import { IMAGES } from './images';
import { CHANNEL } from './posts';

export const el = (cls: string, parent: Element, html = '') => {
  const node = document.createElement('div');
  node.className = cls; node.innerHTML = html;
  parent.append(node);
  return node;
};
export const move = (node: HTMLElement, x: number, y: number) => { node.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px)`; };
export const GLASS: GlassOptions = { blur: 3.5, bezel: 14, thickness: 17, detail: 2, tint: 'rgb(72 72 72 / .5)', saturate: 1.15, shadow: 0.08 };
const panel = (parent: Element, x: number, y: number, w: number, h: number) => {
  const glass = new Glass(parent, GLASS);
  glass.setShape({ x, y, w, h, r: h / 2 });
  return glass;
};
const icon = (parent: Element, html: string, x: number, y: number, size: number) => { const n = el('label', parent, html); n.style.width = n.style.height = `${size}px`; move(n, x, y); return n; };

/** Returns the layer for the history: it lies between the wallpaper and everything else. */
export function screen(phone: Element) {
  el('wall', phone).style.backgroundImage = `url(${wallUrl})`;
  const list = el('list', phone);
  el('edge top', phone); el('edge bottom', phone);
  // ChatChannelSubscriberInputPanelNode: gifts, the only action of a subscriber in the middle, search
  panel(phone, 26, 806, 40, 40); icon(phone, ICONS.gift, 26, 806, 40);
  panel(phone, 118.5, 806, 165, 40); move(el('label mute', phone, 'Mute'), 118.5, 806);
  panel(phone, 336, 806, 40, 40); icon(phone, ICONS.search, 336, 806, 40);
  panel(phone, 16, 64, 44, 44); icon(phone, ICONS.back, 16, 64, 44);
  const title = el('label title', phone, '<div></div><small></small>');
  title.firstElementChild!.textContent = CHANNEL.name; title.lastElementChild!.textContent = CHANNEL.status;
  const wide = Math.max(118, title.offsetWidth + 48), glass = panel(phone, (402 - wide) / 2, 64, wide, 44);
  title.before(glass.root);
  title.style.width = `${wide}px`; move(title, (402 - wide) / 2, 64);
  panel(phone, 342, 64, 44, 44);
  const face = el('face', phone); face.style.backgroundImage = `url(${IMAGES[CHANNEL.avatar]})`; move(face, 345, 67);
  el('island', phone); el('clock', phone, '9:41'); el('system', phone, ICONS.system);
  return list;
}
