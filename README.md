# Corner: fold a post like a page

Pull the upper right corner of a post and it stays folded. Read on, scroll as far as you like, then tap the button with that
post in small: you are back at the same line.

[![A corner being folded, the button with the folded post, back at the post](Media/preview.jpg)](Media/demo.mp4)

* [Media/demo.mp4](Media/demo.mp4): the concept (1080×1080, 60 fps, loops)
* [Media/calm.mp4](Media/calm.mp4): the same story with an almost still camera
* [Media/interface.mp4](Media/interface.mp4): a plain screen recording, without the 3D phone

## Why

You start a long post in a channel, something distracts you, and by the evening there are twenty new posts under it. Only admins
can pin in a channel, "Saved Messages" keeps a copy away from its place, and the last position is lost as soon as you scroll.
[Bookmarks in channels](https://bugs.telegram.org/c/34) have been asked for since 2019.

* **Pull the corner** down and to the left. The paper bends after the finger. When its back turns blue, you can let go.
* **Scroll away**: as the post leaves the screen, a drop comes off the "scroll to the end" button. Inside is the same post in small,
  with the same folded edge, so you see where it leads. Scroll back, and the drop goes back in.
* **Tap the drop**: the history goes back to the place where you folded the corner.
* **Tap the corner** or push it back, and the post is flat again.
* **Several corners**: the drop counts them and goes through them from the last one.

Only you see your corners.

## Try it

Download [prototype.html](prototype.html) and open it in Chrome or Edge, on a computer or on Android. One file, works offline.
Any post in the channel can be folded.

Build it yourself (Node 18+):

```sh
npm install
node build.mjs      # dist/corner.html
```

## Status

This is a **working standalone prototype** in TypeScript: every gesture and animation in the videos runs from this code.
It is not wired into a Telegram client yet, that would be the next step.

## How it could plug into Telegram iOS

The prototype follows the metrics and behaviour of the official sources (`4334a025cfdf`, 30 Nov 2026).

| Step | What is already there |
|---|---|
| The button | `ChatHistoryNavigationButtons`: mentions, reactions and poll votes already stand there one above another and move when one of them goes. A corner is one more type |
| The place in the history | `ChatInterfaceHistoryScrollState`: a message index and an offset inside it, exactly what a corner has to remember |
| Going back | The same scroll to a message that a tap on a reply uses |
| The drop | `GlassBackgroundContainerView`: shapes in one container merge when they come close (`UIGlassContainerEffect.spacing`) |
| The fold | One outline and a formula: `src/fold.ts` gives two paths, for a mask and for a shape layer |

**The gesture.** It starts only on the corner (46 pt) and only across the sheet, down and to the left. A vertical move from the same
place is still scrolling, a hold still opens the menu of the message.

**What is open.** Corners live on one device here. To see them on all devices, the server has to keep them. A post that is higher than
the screen can be folded only where its corner is seen.

## Repository

| Path | What |
|---|---|
| `src/fold.ts` | The paper: a sheet goes round a roller, what is left of the front, what is seen of the back, light and shadow |
| `src/corners.ts` | Which posts are folded, the drop that comes off the button and brings you back |
| `src/main.ts` | Gestures |
| `src/feed.ts` | Channel history: post shape, photos, dates, views |
| `src/screen.ts` | Title bar, the panel of a subscriber, status bar |
| `src/liquid.ts`, `src/glass.ts` | Glass: distance field, merging drops, refraction map, rim |
| `src/motion.ts` | Exact springs, finger velocity, scrolling with inertia |
| `src/posts.ts` | The posts in the prototype |

## Good to know

* No libraries. The render loop sleeps when nothing moves.
* Refraction needs Chromium. Safari and Firefox show the same glass with blur only. The fold itself is a mask and a few SVG paths.
* The channel and its posts are made up. Photo authors are in [PHOTOS.md](PHOTOS.md).
* The bubble shape is ported from Telegram iOS, the icons and the chat pattern come from its resources, so the code is under
  [GPL-2.0](LICENSE).

Concept and design: [@waxe07](https://t.me/waxe07)
