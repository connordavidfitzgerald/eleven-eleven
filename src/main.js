import gsap from 'gsap';
import { SplitText } from 'gsap/SplitText';
import './style.css';
import { titleLetters } from './paths.js';
import { wishes, ui, LANGS } from './data.js';

gsap.registerPlugin(SplitText);

/*
  Eleven Wishes: Baillat Studio, 11 years.
  Built from the Figma section "Section 1" (frames INTRO ×2, LANDING ×6), 1512 × 982.

  1. Intro      local time types in, then fast-forwards to 11:11.
  2. Landing 1  the room turns white, the 1s settle above "Eleven Wishes", the invitation and "Play"
                (which follows the cursor) rise in. A click plays.
  3. Landing 2  the clock shrinks to the corner and the motto comes in; after a beat it lifts out letter by letter, then the 1s roll up.
  4. Pattern  grey background; "Eleven Wishes" types in and fans out into a column, streams out as the act 2 sets stream in, then a turned set tiles out across it.
  5. Cards    the eleven cards appear one by one, then the oracle guide card.
  6. Guide    the guide card opens into a two-page book, 4 entries a page.
*/

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(pointer: fine)').matches;

const W = 1512;
const H = 982;
const NIGHT = '#0f0f0f';
const GREY = '#bbb8be';
const INK = '#444741';

const $ = (selector) => document.querySelector(selector);
// The window size. Not innerWidth / innerHeight: a mobile browser reports those for its zoomed-out layout
// viewport whenever anything overflows, which would size the whole layout for a page several times too wide.
const viewW = () => document.documentElement.clientWidth;
const viewH = () => document.documentElement.clientHeight;
const root = document.documentElement;
const stage = $('#stage');
const chrome = $('#chrome');
const clockEl = $('#clock');
const colon = $('#colon');
const dots = [...colon.querySelectorAll('.dot')];
const title = $('#title');
const lede = $('#lede');
const motto = $('#motto');
const playHit = $('#play-hit');
const playEl = $('#play');
const playWord = playEl.querySelector('.play-word');
const brand = $('#brand');
const tableEl = $('#table');
const book = $('#book');
const pageLeft = $('#page-left');
const pageRight = $('#page-right');
const cover = $('#cover');
const coverBtn = $('#cover-btn');
const coverBack = cover.querySelector('.leaf-back');
const turner = $('#turner');
const turnerFront = turner.querySelector('.leaf-front');
const turnerBack = turner.querySelector('.leaf-back');
const guideNav = $('#guide-nav');
const prevBtn = $('#g-prev');
const nextBtn = $('#g-next');
const countEl = $('#g-count');
const closeBtn = $('#g-close');
const canvas = $('#pattern');
const ctx = canvas.getContext('2d');

// ================================================================ Stage fit
// Two layouts. Desktop: the 1512 × 982 Figma frame, scaled to fit ("contain"). Mobile (any portrait
// window): the 393-wide Figma phone frames, scaled to the window's width, as tall as the window.
// view.w / view.h: the stage in its own units. view.ps / pcx / pcy: the pattern's scale (px per
// pattern unit) and centre, in viewport px.
const MOBILE_W = 393;
const view = { mobile: false, w: W, h: H, s: 1, ox: 0, oy: 0, dpr: 1, ps: 1, pcx: 0, pcy: 0 };
// The guide is a two-page book when there is room for it, else a strip of panels to swipe through.
// A card zooms in to be read when it is small on screen.
const guideStrip = () => view.mobile || view.s < 0.55;
const cardZooms = () => view.mobile || table.h * view.s < 230;

function fit() {
  const w = viewW();
  const h = viewH();
  const wasMobile = view.mobile;
  view.mobile = w / h < 0.8;
  if (view.mobile) {
    view.s = w / MOBILE_W;
    view.w = MOBILE_W;
    view.h = h / view.s;
    view.ox = 0;
    view.oy = 0;
    // The pattern is the desktop one, scaled so act 1's "Eleven Wishes" fits between the margins (as it
    // nearly does on desktop): every act keeps the desktop proportions, just smaller.
    view.ps = (w - 2 * GRID.margin) / (TITLE.w * COLUMN.scale);
    view.pcx = w / 2;
    view.pcy = h / 2;
  } else {
    view.s = Math.min(w / W, h / H);
    view.w = W;
    view.h = H;
    view.ox = (w - W * view.s) / 2;
    view.oy = (h - H * view.s) / 2;
    view.ps = view.s;
    view.pcx = view.ox + (W / 2) * view.s;
    view.pcy = view.oy + (H / 2) * view.s;
  }
  // The pattern canvas at the screen's full pixel density, up to 3 (an iPhone is 3×): capped at 2, a phone
  // drew it at two thirds of its pixels and the browser enlarged it, so "Eleven Wishes" came out soft.
  view.dpr = Math.min(window.devicePixelRatio || 1, 3);
  canvas.width = Math.round(w * view.dpr);
  canvas.height = Math.round(h * view.dpr);
  root.classList.toggle('is-mobile', view.mobile);
  root.style.setProperty('--s', String(view.s));
  root.style.setProperty('--ox', `${view.ox}px`);
  root.style.setProperty('--oy', `${view.oy}px`);
  root.style.setProperty('--sw', `${view.w}px`);
  root.style.setProperty('--sh', `${view.h}px`);
  root.style.setProperty('--u', String(w / W));
  if (wasMobile !== view.mobile) refreshCursorWord();
  layoutClock();
  layoutLanding();
  layoutTable();
  layoutGuide();
  if (pattern.active) drawPattern();
}

// ================================================================ Clock
// ES Quarz Tall at 660 px. Advance widths (font units) at TALL 186.
// The clock lives outside the stage, in viewport px, so the LANDING layout can sit on the 8-column grid.
const FONT_SIZE = 660;
const UNIT = FONT_SIZE / 1000;
const TRACK = 0.07 * FONT_SIZE; // letter-spacing 7 %
const ADVANCE = [403, 342, 410, 379, 386, 391, 376, 342, 407, 369];
const ONE = ADVANCE[1] * UNIT; // every slot is as wide as a "1"
// The TALL axis only stretches the digits upward from the baseline: widths never change.
// Height of a "1" in font units = 635 at TALL 100, + 6.35 per step (1181 at 186, Figma's value).
const TALL_FIGMA = 186;
const inkHeight = (tall) => (635 + (tall - 100) * 6.35) * UNIT; // px at 660 px
const SLOT_TOP = 30; // frame y of a slot's top edge: 80 above Figma's 110, so the tallest digits have room on top (the 6 reaches up to y 125)
const SLOT_BASELINE = 933.7 - SLOT_TOP; // the INTRO baseline, measured from the slot top
// A slot is SLOT_PAD wider than a "1" on each side, for the outer digits (aligned to the margins) that
// are wider than a 1: the reel sits SLOT_PAD in, so a slot is placed SLOT_PAD × scale left of its digit.
const SLOT_PAD = 60;
const PITCH = 1000; // reel spacing: one digit leaves the slot entirely before the next one arrives
// INTRO frame at 11:11: "11" centred on x 318, "11" ending at x 1465, 7 % tracking.
const INTRO_X = [318 - ONE - TRACK / 2, 318 + TRACK / 2, 1465 - 2 * ONE - TRACK, 1465 - ONE];
const COLON_INTRO = { x: 715.58, y: 384.8, h: 394.21 };
// INTRO, fitted to the margins: the first 1 starts on the left margin, the last ends on the right one.
const INTRO_REL = INTRO_X.map((x) => x - INTRO_X[0]);
const INTRO_W = INTRO_REL[3] + ONE;
const COLON_REL_X = COLON_INTRO.x - INTRO_X[0];
const COLON_CENTRE = (933.7 - (COLON_INTRO.y + COLON_INTRO.h / 2)) / inkHeight(TALL_FIGMA); // above the baseline, × digit height
const HEADER_CLEAR = 58; // the digits stay below the header line (20 + 18 + 20)
// LANDING 1 and 2 (Figma, 1512 wide; every x scales with the viewport width, u = vw / 1512).
// The 1s' ink fills their advance, so a slot's x is the ink left of its 1.
const DIGIT = inkHeight(TALL_FIGMA); // ink height of a 1 at 660 px, TALL 186
const COLON_LANDING = 0.44; // colon centre above the baseline, × digit height (both landing frames)
const L1 = {
  inkLeft: 30.45, // Figma position; on screen the clock is fitted to grid columns 1–5 (landing1Layout)
  offsets: [0, 202.46, 505.34, 707.79],
  inkH: 454.72,
  colonX: 437.77,
  colonW: 43.38,
  titleBaseline: 11.8, // above the bottom margin
  clockGap: 242.99, // title baseline → clock baseline
  ledeCol: 6, // the invitation starts on column 6; its last line sits on the clock's baseline
  ledeW: 477,
};
// The 1s' ink width in LANDING 1 (Figma px): first 1's left edge to the last 1's right edge.
const L1_CLOCK_W = L1.offsets[3] + ONE * (L1.inkH / DIGIT);
const L2 = {
  inkLeft: 30.45,
  offsets: [0, 82.61, 206.19, 288.79],
  top: 78, // ink top of the 1s, 20 below the header
  inkH: 185.53,
  colonX: 196.64,
  colonW: 17.7,
  mottoCol: 4, // Figma x 517; on screen the motto starts on column 4, the 1s fill columns 1–2
  mottoDy: 2.77, // motto box top, below the 1s' ink top
};
const L2_CLOCK_W = L2.offsets[3] + ONE * (L2.inkH / DIGIT);
const NM = { ascent: 0.958, descent: 0.242 }; // PP Neue Montreal: baseline at 0.858 em in a line-height 1 box
const GRID = { margin: 20, gutter: 20, columns: 8 };
// The 8-column grid in viewport px (the same one as the header's tag): left edge of column n, and
// the right edge of column n.
function grid(vw = viewW()) {
  const { margin, gutter, columns } = GRID;
  const col = (vw - 2 * margin - (columns - 1) * gutter) / columns;
  const left = (n) => margin + (n - 1) * (col + gutter);
  return { left, right: (n) => left(n) + col };
}
// "Eleven Wishes" ink, in em: measured from the font, so the title can be fitted margin to margin.
const TITLE_TEXT = title.textContent;
const measureCtx = document.createElement('canvas').getContext('2d');
function titleInk() {
  measureCtx.font = '100px "PP Neue Montreal"';
  const m = measureCtx.measureText(TITLE_TEXT);
  return { left: m.actualBoundingBoxLeft / 100, width: (m.actualBoundingBoxLeft + m.actualBoundingBoxRight) / 100, advance: m.width / 100 };
}

const slots = Array.from({ length: 4 }, () => {
  const el = document.createElement('div');
  el.className = 'slot';
  const reel = document.createElement('div');
  reel.className = 'reel';
  const a = document.createElement('span');
  const b = document.createElement('span');
  a.className = b.className = 'glyph';
  reel.append(a, b);
  el.append(reel);
  clockEl.append(el);
  return { el, reel, glyphs: [a, b], chars: ['', ''], index: clockEl.querySelectorAll('.slot').length - 1 };
});
gsap.set([...slots.map((s) => s.el), colon], { transformOrigin: '0 0' });

const pad = (n) => String(n).padStart(2, '0');
const smoothstep = (t) => t * t * (3 - 2 * t);

// The two halves of the clock count separately, like two odometers: { h: 20.4 } is "20" a
// little way into rolling to "21". Each slot holds two glyphs a PITCH apart; the one rolling out
// and the one rolling in never share the slot.
const time = { h: 0, m: 0 };

// The outer digits hug the margins (first one aligned left, last one right), the inner two are centred.
const ALIGN = [0, 0.5, 0.5, 1];

function setGlyph(slot, i, ch, y) {
  const glyph = slot.glyphs[i];
  if (slot.chars[i] !== ch) {
    slot.chars[i] = ch;
    glyph.textContent = ch;
  }
  const x = (ONE - ADVANCE[Number(ch)] * UNIT) * ALIGN[slot.index];
  glyph.style.transform = `translate(${x}px, ${y}px)`;
  // A glyph a whole PITCH away (the next digit, waiting below) is out of the slot: don't paint it at all.
  // Safari let a sliver of it show under the clock; the slot's clip alone isn't relied on.
  const away = Math.abs(y) >= PITCH;
  if (glyph.away !== away) {
    glyph.away = away;
    glyph.style.visibility = away ? 'hidden' : '';
  }
}

function renderClock() {
  const hBase = Math.floor(time.h);
  const mBase = Math.floor(time.m);
  const now = pad(((hBase % 24) + 24) % 24) + pad(((mBase % 60) + 60) % 60);
  const next = pad((((hBase + 1) % 24) + 24) % 24) + pad((((mBase + 1) % 60) + 60) % 60);
  const progress = [time.h - hBase, time.h - hBase, time.m - mBase, time.m - mBase].map(smoothstep);
  slots.forEach((slot, i) => {
    const f = progress[i];
    if (now[i] === next[i] || f === 0) {
      setGlyph(slot, 0, now[i], 0);
      setGlyph(slot, 1, next[i], PITCH);
    } else {
      setGlyph(slot, 0, now[i], -f * PITCH);
      setGlyph(slot, 1, next[i], (1 - f) * PITCH);
    }
  });
}

// Layouts, in viewport px.
let clockMode = 'intro'; // intro | moving | landing1 | landing2 | gone

// INTRO: the width fills the space between the margins; TALL then stretches or shortens the
// digits so they reach from below the header down to the bottom margin.
function introLayout() {
  const vw = viewW();
  const vh = viewH();
  const { margin } = GRID;
  const room = vh - margin - HEADER_CLEAR;
  let k = (vw - 2 * margin) / INTRO_W;
  let tall = 100 + (room / k / UNIT - 635) / 6.35;
  if (tall < 100) {
    // A very wide, short window: shortest digits, and the clock narrower than the margins.
    tall = 100;
    k = room / inkHeight(100);
  }
  tall = Math.min(TALL_FIGMA, tall);
  const left = (vw - INTRO_W * k) / 2;
  const baseline = vh - margin - 10;
  const digitH = inkHeight(tall) * k;
  const colonH = COLON_INTRO.h * (inkHeight(tall) / inkHeight(TALL_FIGMA));
  return {
    tall,
    slots: INTRO_REL.map((dx) => ({ x: left + (dx - SLOT_PAD) * k, y: baseline - SLOT_BASELINE * k, scale: k })),
    colon: { x: left + COLON_REL_X * k, y: baseline - COLON_CENTRE * digitH - (colonH * k) / 2, scale: k, height: colonH },
  };
}

// A landing clock: ink left of the first 1, baseline, digit scale; TALL shortens the digits when the room is short.
function clockAt({ left, baseline, scale, offsets, colonX, colonScale, tall = TALL_FIGMA }) {
  const digitH = inkHeight(tall) * scale;
  const colonH = COLON_INTRO.h * (inkHeight(tall) / DIGIT);
  return {
    tall,
    slots: offsets.map((dx) => ({ x: left + dx - SLOT_PAD * scale, y: baseline - SLOT_BASELINE * scale, scale })),
    colon: { x: colonX, y: baseline - COLON_LANDING * digitH - (colonH * colonScale) / 2, scale: colonScale, height: colonH },
  };
}

// The title fitted margin to margin, its baseline at `baseline`.
function titleAt(baseline, size) {
  const ink = titleInk();
  return {
    size,
    // The title box is centred on the viewport; this shift centres its ink instead (the side bearings differ).
    shift: ((ink.advance - ink.width) / 2 + ink.left) * size,
    top: baseline - (NM.ascent - (NM.ascent + NM.descent - 1) / 2) * size,
  };
}
const titleFit = (vw) => (vw - 2 * GRID.margin) / titleInk().width;

// Mobile LANDING 1 (Figma 33:65706, 393 × 852): the invitation at the top, under the header; the 1s small
// in the middle of the screen; "Eleven Wishes" margin to margin along the bottom.
const M1 = { clockW: 169.1, ledeTop: 76, titleBottom: 34.3 };
// Mobile LANDING 2 (Figma 33:65741): the 1s margin to margin at the top, the motto along the bottom.
const M2 = { inkLeft: 23.3, top: 76, mottoLeft: 24.4, mottoSize: 42.33, mottoBottom: 26.5 };

function mobileLanding1Layout() {
  const vw = viewW();
  const vh = viewH();
  const { margin } = GRID;
  const titleSize = titleFit(vw);
  const titleBaseline = vh - M1.titleBottom;
  // The 1s in the middle, as wide as in the frame (scaled with the width), never into the invitation or the title.
  const ratio = L1.inkH / L1_CLOCK_W; // ink height / ink width
  const room = titleBaseline - titleSize - (M1.ledeTop + 120);
  const clockW = Math.max(60, Math.min(M1.clockW * (vw / MOBILE_W), room / ratio));
  const k = clockW / L1_CLOCK_W;
  const inkH = clockW * ratio;
  const left = (vw - clockW) / 2;
  const baseline = vh / 2 + inkH / 2;
  return {
    clock: clockAt({
      left,
      baseline,
      scale: (L1.inkH / DIGIT) * k,
      offsets: L1.offsets.map((d) => d * k),
      colonX: left + (L1.colonX - L1.inkLeft) * k,
      colonScale: (L1.colonW / 80.84) * k,
    }),
    title: titleAt(titleBaseline, titleSize),
    lede: { left: margin, width: vw - 2 * margin, top: M1.ledeTop },
  };
}

function mobileLanding2Layout() {
  const vw = viewW();
  const vh = viewH();
  // The motto: the frame's size, smaller if the longest line (in either language) would not fit.
  const mottoSize = Math.min(M2.mottoSize * (vw / MOBILE_W), (vw - M2.mottoLeft - GRID.margin) / mottoWidthEm());
  const mottoTop = vh - M2.mottoBottom - 2 * mottoSize;
  // The 1s run margin to margin, unless that would bring them down onto the motto.
  const k = Math.min((vw - 2 * M2.inkLeft) / L2_CLOCK_W, (mottoTop - 60 - M2.top) / L2.inkH);
  const clockW = L2_CLOCK_W * k;
  const left = (vw - clockW) / 2;
  return {
    clock: clockAt({
      left,
      baseline: M2.top + L2.inkH * k,
      scale: (L2.inkH / DIGIT) * k,
      offsets: L2.offsets.map((d) => d * k),
      colonX: left + (L2.colonX - L2.inkLeft) * k,
      colonScale: (L2.colonW / 80.84) * k,
    }),
    motto: { left: M2.mottoLeft, top: mottoTop, size: mottoSize },
  };
}

// The widest motto line, in em, across both languages.
let mottoEm = 0;
function mottoWidthEm() {
  if (mottoEm) return mottoEm;
  measureCtx.font = '100px "PP Neue Montreal"';
  const lines = LANGS.flatMap((l) => ui[l].motto);
  const em = Math.max(...lines.map((t) => measureCtx.measureText(t).width)) / 100;
  if (document.fonts.check('100px "PP Neue Montreal"')) mottoEm = em; // cache only the real font's measure
  return em;
}

// LANDING 1: "Eleven Wishes" across the bottom, the 1s above it, the invitation to their right.
function landing1Layout() {
  if (view.mobile) return mobileLanding1Layout();
  const vw = viewW();
  const vh = viewH();
  const { margin } = GRID;
  // Narrow the whole frame only if even the shortest digits cannot fit between the header and the title.
  const u = Math.min(vw / W, (vh - margin - HEADER_CLEAR - 20) / (L1.titleBaseline + L1.clockGap + (inkHeight(100) * L1.inkH) / DIGIT));
  const titleBaseline = vh - margin - L1.titleBaseline * u;
  const baseline = titleBaseline - L1.clockGap * u;
  const room = baseline - HEADER_CLEAR - 20;
  const g = grid(vw);
  // The 1s run from the left margin to the right edge of column 5: k scales the Figma clock to that
  // width, unless even the shortest digits would then be too tall for the room.
  const k = Math.min((g.right(5) - margin) / L1_CLOCK_W, room / ((inkHeight(100) * L1.inkH) / DIGIT));
  const scale = (L1.inkH / DIGIT) * k;
  let tall = TALL_FIGMA;
  if (DIGIT * scale > room) tall = gsap.utils.clamp(100, TALL_FIGMA, 100 + (room / scale / UNIT - 635) / 6.35);
  // The title's ink runs from margin to margin (narrower, centred, only when the room is short).
  const ink = titleInk();
  const titleSize = ((vw - 2 * margin) / ink.width) * Math.min(1, (u * W) / vw);
  // The title box is centred on the viewport; this shift centres its ink instead (the side bearings differ).
  const titleShift = ((ink.advance - ink.width) / 2 + ink.left) * titleSize;
  const ledeLeft = g.left(L1.ledeCol);
  return {
    clock: clockAt({
      left: margin,
      baseline,
      scale,
      offsets: L1.offsets.map((d) => d * k),
      colonX: margin + (L1.colonX - L1.inkLeft) * k,
      colonScale: (L1.colonW / 80.84) * k,
      tall,
    }),
    title: { size: titleSize, shift: titleShift, top: titleBaseline - (NM.ascent - (NM.ascent + NM.descent - 1) / 2) * titleSize },
    lede: { left: ledeLeft, width: Math.max(220, Math.min(L1.ledeW, vw - margin - ledeLeft)), bottom: baseline },
  };
}

// LANDING 2: the 1s small in the top left corner, the motto beside them.
function landing2Layout() {
  if (view.mobile) return mobileLanding2Layout();
  const u = viewW() / W;
  const { margin } = GRID;
  const g = grid();
  // The 1s run from the left margin to the right edge of column 2 (in Figma they end there too).
  const k = (g.right(2) - margin) / L2_CLOCK_W;
  const scale = (L2.inkH / DIGIT) * k;
  return {
    clock: clockAt({
      left: margin,
      baseline: L2.top + L2.inkH * k,
      scale,
      offsets: L2.offsets.map((d) => d * k),
      colonX: margin + (L2.colonX - L2.inkLeft) * k,
      colonScale: (L2.colonW / 80.84) * k,
    }),
    motto: { left: g.left(L2.mottoCol), top: L2.top + L2.mottoDy * k, size: 90 * u },
  };
}

function applyLayout(layout) {
  layout.slots.forEach((p, i) => gsap.set(slots[i].el, p));
  gsap.set(colon, layout.colon);
  gsap.set(clockEl, { '--tall': layout.tall });
}

function layoutClock() {
  if (clockMode === 'intro') applyLayout(introLayout());
  else if (clockMode === 'landing1') applyLayout(landing1Layout().clock);
  else if (clockMode === 'landing2') applyLayout(landing2Layout().clock);
}

// Title, invitation, motto and the resting place of "Play": cheap, so they follow every resize.
function layoutLanding() {
  const l1 = landing1Layout();
  title.style.top = `${l1.title.top}px`;
  title.style.fontSize = `${l1.title.size}px`;
  title.style.left = `${l1.title.shift}px`;
  lede.style.left = `${l1.lede.left}px`;
  lede.style.width = `${l1.lede.width}px`;
  // New lines whenever the width or the layout changes (the invitation is split into lines; see splitLede).
  if (ledeReady && (ledeSplitFor.width !== l1.lede.width || ledeSplitFor.mobile !== view.mobile)) splitLede();
  const ledeTop = l1.lede.top ?? l1.lede.bottom - lede.offsetHeight;
  lede.style.top = `${ledeTop}px`;
  const l2 = landing2Layout();
  motto.style.left = `${l2.motto.left}px`;
  motto.style.top = `${l2.motto.top}px`;
  motto.style.fontSize = `${l2.motto.size}px`;
  // "Play" and the question: 40 px at 1512 (between the 18 px header and the 90 px motto); on a phone a size
  // that reads, never wider than the screen.
  const vw = viewW();
  root.style.setProperty('--play-size', `${view.mobile ? Math.min(26 * (vw / MOBILE_W), (vw - 2 * GRID.margin) / cursorWordsEm()) : 40 * (vw / W)}px`);
  // Where "Play" rests before the pointer moves (and on touch), and where the question shows on touch: the
  // empty space above the invitation; on a phone the middle of the screen, between the 1s and the motto.
  if (view.mobile) {
    const clockBottom = l2.clock.slots[0].y + SLOT_BASELINE * l2.clock.slots[0].scale; // the 1s' baseline
    playHome.x = vw / 2;
    playHome.y = (clockBottom + l2.motto.top) / 2;
  } else {
    playHome.x = l1.lede.left + l1.lede.width / 2;
    playHome.y = (HEADER_CLEAR + ledeTop) / 2;
  }
  if (!follow.on) gsap.set(playEl, cursorWord === 'question' ? questionHome() : playHome);
}

// The widest of "Play" and the question, in em, across both languages.
function cursorWordsEm() {
  measureCtx.font = '100px "PP Neue Montreal"';
  return Math.max(...LANGS.flatMap((l) => [ui[l].play, ui[l].question]).map((t) => measureCtx.measureText(t).width)) / 100;
}

// The invitation, split into masked lines. On a phone it also says "Press anywhere to begin.".
// The lines don't carry their own tweens: line i rises by the CSS variable --l<i> on the invitation
// (ledeTo), so a fresh split (a new width, a rotated phone) keeps its place in any timeline, even mid-tween.
const LEDE_LINES = 12; // more lines than the invitation ever has; any extra share the last variable
let ledeReady = false;
let ledeSplits = [];
const ledeSplitFor = { width: -1, mobile: null };
function ledeWidth() {
  return parseFloat(lede.style.width) || lede.offsetWidth;
}
function splitLede() {
  ledeSplits.forEach((s) => s.revert());
  lede.innerHTML = LANGS.map((l) => `<span class="l10n" lang="${l}"><span class="lede-p">${ui[l].lede}</span>${
    view.mobile ? `<span class="lede-p lede-press">${ui[l].press}</span>` : ''}</span>`).join('');
  ledeSplits = [];
  for (const span of lede.children) {
    let i = 0;
    for (const p of span.querySelectorAll('.lede-p')) {
      const split = SplitText.create(p, { type: 'lines', mask: 'lines', linesClass: 'lede-line' });
      split.lines.forEach((line) => {
        line.style.translate = `0 calc(var(--l${Math.min(i++, LEDE_LINES - 1)}, 105) * 1%)`;
      });
      ledeSplits.push(split);
    }
  }
  ledeSplitFor.width = ledeWidth();
  ledeSplitFor.mobile = view.mobile;
}
// Tweens the invitation's lines to yPercent `value`, line by line `each` seconds apart.
function ledeTo(tl, value, at, { duration, ease, each }) {
  for (let i = 0; i < LEDE_LINES; i++) tl.to(lede, { [`--l${i}`]: value, duration, ease }, i === 0 ? at : `<${each}`);
  return tl;
}

// Fly the clock to a layout, the 1s slightly one after another.
function flyClock(to, duration, mode) {
  clockMode = 'moving';
  const tl = gsap.timeline({ onComplete: () => { clockMode = mode; layoutClock(); } });
  to.slots.forEach((p, i) => tl.to(slots[i].el, { ...p, duration, ease: 'power3.inOut' }, i * 0.06));
  tl.to(colon, { ...to.colon, duration, ease: 'power3.inOut' }, 0.1)
    .to(clockEl, { '--tall': to.tall, duration, ease: 'power3.inOut' }, 0);
  return tl;
}

// ================================================================ Pattern (canvas)
// "Eleven Wishes" drawn white in Difference mode over the grey. The final pattern (Figma frame 4,
// Group 29) is a kaleidoscope: a column of titles and its mirror image about the frame's vertical
// centre line, plus the same pair turned 90°. The build follows the Baillat 11-year promo intro, in
// two acts that hand over without a cut:
//   Act 1  "Eleven Wishes" types in; its rows fan out into a column that scrolls.
//   Handoff  act 2's turning, zooming camera picks the column up where it is, and it streams out along
//            its rows as act 2's sets stream in.
//   Act 2  the four sets of the final pattern slide in along their rows, the column from below, its
//          mirror image from above, the turned pair from either side, while the whole field turns
//          from a diagonal to level and zooms out, settling on the final pattern.
const letterPaths = titleLetters.map((d) => new Path2D(d));
const titlePaths = letterPaths.map((_, i) => {
  const path = new Path2D();
  for (let k = 0; k <= i; k++) path.addPath(letterPaths[k]);
  return path;
});
const TITLE = { w: 807.56, h: 429.54 };
// Act 1 opens on the same Figma "Eleven Wishes" title as act 2, in a pair of its own (see pairs[0]).
const INTRO_LETTERS = titleLetters.length;

const pattern = {
  active: false,
  drift: 0, // px the rows have slid along their set
  speed: 0, // drift speed, px/s
  zoom: 1, // whole pattern scale around the stage centre (the guide makes it denser)
  lateral: 0, // 0–1, extra copies beside each set, so the pattern fills the screen when zoomed out
  rot: 0, // whole pattern rotation, degrees (act 2 starts on a diagonal)
};

const COLUMN = { scale: 1.157, gap: 238.4, open: 434.8 }; // open: centre → x 1190.8, the right column in Figma
const ROWS = 10;
const LATERAL = 1818; // the width a column and its mirror cover together
const LATERALS = [0, -1, 1];
// A set is out of the picture while its shift is OFF (every row culled, so it costs nothing).
const OFF = 1e5;
const pairs = [
  // Act 1: "Eleven Wishes", a column of its own, so it can stay on screen through the handoff while act 2
  // builds. drift: its own scroll (the act 2 sets use pattern.drift). rot / scale: its place in the act 2
  // field; at the handoff they are set to the inverse of the act 2 camera, so on screen nothing jumps
  // and from there it turns and zooms with the field as it streams out along its rows.
  { a: 1, rot: 0, turn: 1, scale: 1, spread: 0, open: 0, shift: [0, OFF], letters: 0, drift: 0, intro: true, even: [false, true] },
  // The column and its mirror image. spread: rows fanned out (0 = stacked on the title). open: the two slid
  // apart (0 = both on the centre). shift: per side [set, mirror image], how far the set sits along its rows
  // (act 2 slides it in from there). letters: how much of the title is typed. intro: the act 1 column (not pixel-snapped, no lateral copies).
  { a: 1, rot: 0, turn: 1, spread: 1, open: 1, shift: [OFF, OFF], letters: 12, even: [false, true] },
  // The same pair turned 90°: only in act 2.
  { a: 1, rot: 90, turn: 1, spread: 1, open: 1, shift: [OFF, OFF], letters: 12, even: [true, true] },
];

// All 2 × ROWS + 1 rows start stacked on the title (an odd count, so in Difference mode the stack
// reads as one title) and fan out together: row k sits at k × gap × spread.

// The title is rendered once into a bitmap at screen resolution, then stamped: about 80 copies of a
// 12-letter vector path a frame were too slow to fill in Difference mode at the bloom's peak.
// It is rendered at the current zoom (re-rendered while the zoom moves: one fill a frame), so a copy
// is stamped 1:1 and never resampled.
// Each pair keeps its own sprite: during the handoff act 1's column and the act 2 sets are both on screen, at different scales.
function titleSprite(pair, letters) {
  const intro = pair.intro;
  const sprite = (pair.sprite ||= { canvas: document.createElement('canvas'), key: '', k: 1, pad: 4 });
  const k = COLUMN.scale * view.ps * view.dpr * pattern.zoom * (pair.scale ?? 1); // device px per title unit
  const key = `${intro ? 'intro' : 'title'}|${letters}|${k}`;
  if (sprite.key !== key) {
    const { canvas: c, pad } = sprite;
    c.width = Math.ceil(TITLE.w * k) + pad * 2;
    c.height = Math.ceil(TITLE.h * k) + pad * 2;
    const g = c.getContext('2d');
    g.setTransform(k, 0, 0, k, pad, pad);
    g.fillStyle = '#fff';
    g.fill(titlePaths[letters - 1]);
    sprite.key = key;
    sprite.k = k;
  }
  return sprite;
}

function drawColumn(pair, letters) {
  const w = TITLE.w * COLUMN.scale;
  const h = TITLE.h * COLUMN.scale;
  // The rows only wrap round by a whole gap once they are fully spread: while they fan out (spread < 1) a
  // wrap would jump the whole column by a gap that no longer matches the row spacing (the glitch
  // halfway through act 1's fan-out). ±ROWS rows cover act 1's drift without wrapping.
  const drift = pair.drift ?? pattern.drift;
  const slide = pair.spread >= 1 ? ((drift % COLUMN.gap) + COLUMN.gap) % COLUMN.gap : drift;
  const x = pair.open * COLUMN.open;
  const img = titleSprite(pair, letters);
  const unit = COLUMN.scale / img.k; // stage units per sprite px
  const sw = img.canvas.width * unit;
  const sh = img.canvas.height * unit;
  const inset = img.pad * unit;
  // Copies wholly outside the circle around the visible area are skipped, whatever their rotation.
  const reach = Math.hypot(viewW(), viewH()) / 2 / view.ps / pattern.zoom;
  for (const side of [1, -1]) {
    const even = pair.even[side === 1 ? 0 : 1];
    const shift = pair.shift[side === 1 ? 0 : 1];
    if (Math.abs(shift) >= OFF) continue;
    if (even && pair.spread <= 0) continue; // stacked, it cancels out: skip it, edges and all
    // While the pair turns into place (turn 0 → 1), it and its mirror image turn in opposite directions,
    // from 0° and 180° to pair.rot, so the two sweep through both diagonals symmetrically.
    const angle = side === 1 ? pair.rot * pair.turn : 180 - (180 - pair.rot) * pair.turn;
    ctx.save();
    ctx.rotate((angle * Math.PI) / 180);
    if (pair.scale !== undefined && pair.scale !== 1) ctx.scale(pair.scale, pair.scale);
    ctx.scale(side, 1); // the mirror image is the column reflected about the vertical centre line
    for (const lat of LATERALS) {
      const latAlpha = lat === 0 ? 1 : pair.intro ? 0 : pattern.lateral;
      if (latAlpha <= 0) continue;
      ctx.globalAlpha = pair.a * latAlpha;
      for (let k = -ROWS; k <= ROWS; k++) {
        // An even set leaves out one row (−ROWS, far off screen), so it is stacked on the centre exactly
        // like the column, and spread its rows sit on the same whole steps.
        if (even && k === -ROWS) continue;
        const y = k * COLUMN.gap * pair.spread + slide + shift;
        if (Math.abs(y) - h / 2 > reach) continue;
        stamp(img.canvas, x + lat * LATERAL - w / 2 - inset, y - h / 2 - inset, sw, sh, !pair.intro);
      }
    }
    ctx.restore();
  }
}

// Draws the sprite at (x, y, w, h) in the current space. When that space is level or a quarter turn
// (the sprite then maps 1:1 onto device px), the copy is snapped to whole device pixels: a copy at
// a fractional position is filtered across two pixels and its edges go soft. A copy at any other
// angle (the field turning in act 2) is drawn as it is, and so is every copy of act 1: its rows move at
// different speeds (some slow down, stop and turn back as the fan-out and the drift cross), and a slow
// row snapped to whole pixels steps instead of gliding.
function stamp(img, x, y, w, h, snap = true) {
  const m = ctx.getTransform();
  const sx = w / img.width;
  const sy = h / img.height;
  const a = m.a * sx, b = m.b * sx, c = m.c * sy, d = m.d * sy;
  const ra = Math.round(a), rb = Math.round(b), rc = Math.round(c), rd = Math.round(d);
  const eps = 1e-4;
  if (snap && Math.abs(a - ra) < eps && Math.abs(b - rb) < eps && Math.abs(c - rc) < eps && Math.abs(d - rd) < eps
    && Math.abs(ra * rd - rb * rc) === 1) {
    ctx.save();
    ctx.setTransform(ra, rb, rc, rd, Math.round(m.a * x + m.c * y + m.e), Math.round(m.b * x + m.d * y + m.f));
    ctx.drawImage(img, 0, 0);
    ctx.restore();
  } else {
    ctx.drawImage(img, x, y, w, h);
  }
}

function drawPattern() {
  const { ps, pcx, pcy, dpr } = view;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.fillStyle = GREY;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Pattern units around its centre (the stage centre on desktop, the screen centre on a phone).
  ctx.setTransform(dpr * ps, 0, 0, dpr * ps, dpr * pcx, dpr * pcy);
  ctx.scale(pattern.zoom, pattern.zoom);
  ctx.rotate((pattern.rot * Math.PI) / 180);
  ctx.globalCompositeOperation = 'difference';
  ctx.fillStyle = '#fff';
  for (const pair of pairs) {
    if (pair.a <= 0 || pair.letters <= 0) continue;
    drawColumn(pair, Math.min(pair.intro ? INTRO_LETTERS : TITLE_LETTERS, Math.ceil(pair.letters)));
  }
}

gsap.ticker.add((time, deltaMs) => {
  if (!pattern.active) return;
  pattern.drift += (pattern.speed * deltaMs) / 1000;
  drawPattern();
});

// ================================================================ Cards
// Rows of 4 / 3 / 4 that fill the frame from the top margin (y 20) to the bottom margin (y 962).
// The card keeps the Figma component's 244 × 325 proportions, so it is 229.7 × 306, with 12 px gaps.
const CARD_H = 306;
const CARD_W = CARD_H * 244 / 325;
const CARD_GAP = 12;
const MARGIN = 20;
const DESKTOP_SLOTS = [4, 3, 4].flatMap((n, row) => {
  const left = (W - (n * CARD_W + (n - 1) * CARD_GAP)) / 2;
  return Array.from({ length: n }, (_, col) => [left + col * (CARD_W + CARD_GAP), MARGIN + row * (CARD_H + CARD_GAP)]);
});
// The guide card on the desktop table: bottom right, 165.65 wide.
const DESKTOP_COVER = { x: 1325, y: 729, w: 165.65 };

// Mobile CARD LAYOUT (Figma 33:57249): three columns between the 20 px margins, 9.7 px gaps, four rows
// centred on the screen; the guide card takes the twelfth slot (bottom right), at the size of a card.
// On a short screen the grid shrinks to fit between the header and the bottom margin, centred.
const M_GAP = 9.7;
const M_TOP = 56; // below the header
function mobileTable() {
  const { w, h } = view;
  let cw = (w - 2 * MARGIN - 2 * M_GAP) / 3;
  let ch = (cw * 325) / 244;
  const room = h - M_TOP - MARGIN;
  if (4 * ch + 3 * M_GAP > room) {
    ch = (room - 3 * M_GAP) / 4;
    cw = (ch * 244) / 325;
  }
  const gridW = 3 * cw + 2 * M_GAP;
  const gridH = 4 * ch + 3 * M_GAP;
  const left = (w - gridW) / 2;
  const top = Math.max(M_TOP, (h - gridH) / 2);
  const slots = Array.from({ length: 12 }, (_, i) => [left + (i % 3) * (cw + M_GAP), top + Math.floor(i / 3) * (ch + M_GAP)]);
  return { w: cw, h: ch, slots: slots.slice(0, 11), cover: { x: slots[11][0], y: slots[11][1], w: cw } };
}

// The card size, the slots and the guide card's place on the table, for the current layout.
let table = { w: CARD_W, h: CARD_H, slots: DESKTOP_SLOTS, cover: DESKTOP_COVER };
// Symmetric pairs (below, above), so the echo stack is centred on the main text.
const ECHO_OFFSETS = [26.9, -26.9, 53.8, -53.8, 80.7, -80.7];

// ================================================================ Language
// ?lang=fr|en, else the visitor's last choice, else the browser's language. The EN / FR toggle
// switches live (setLang, at the end of this file).
const LANG_KEY = 'eleven-wishes-lang';
const pickLang = (value) => (value && value.toLowerCase().startsWith('fr') ? 'fr' : value && value.toLowerCase().startsWith('en') ? 'en' : null);
let lang = pickLang(new URLSearchParams(location.search).get('lang'))
  || pickLang((() => { try { return localStorage.getItem(LANG_KEY); } catch { return null; } })())
  || pickLang(navigator.language)
  || 'en';
let T = ui[lang];
root.lang = lang;
const copyOf = (wish) => wish[lang];


const cards = wishes.map((wish, i) => {
  const el = document.createElement('div');
  el.className = 'card';
  el.style.zIndex = String(20 - i);
  el.innerHTML = `<span class="card-lift">
      <span class="card-wiggle"><span class="card-inner"><span class="card-flip">
        <span class="face face-art">
          <img src="/assets/cards/card-back.svg" alt="" />
          <img class="photo" src="${wish.photo}" alt="" loading="lazy" />
        </span>
        <span class="face face-wish" aria-hidden="true">
          <span class="wish"><span class="wish-text"></span></span>
          ${ECHO_OFFSETS.map(() => '<span class="wish echo"><span class="wish-text"></span></span>').join('')}
          <span class="quote"><span class="quote-text"></span></span>
        </span>
      </span></span></span>
      <button class="card-hit" type="button" tabindex="-1"></button>
      <button class="card-more" type="button" tabindex="-1"></button>
    </span>`;
  tableEl.append(el);
  gsap.set(el.querySelector('.card-more'), { xPercent: -50, transformOrigin: '50% 100%' }); // centred on the card
  const face = el.querySelector('.face-wish');
  return {
    el,
    wish,
    index: i,
    state: 'idle', // idle → image (a click on an image replays the reveal)
    busy: false,
    langPending: false, // the language changed mid-animation: re-render when it ends
    wiggle: el.querySelector('.card-wiggle'),
    flip: el.querySelector('.card-flip'),
    face,
    title: el.querySelector('.wish:not(.echo) .wish-text'),
    echoes: [...el.querySelectorAll('.echo')],
    echoTexts: [...el.querySelectorAll('.echo .wish-text')],
    quote: el.querySelector('.quote-text'),
    hit: el.querySelector('.card-hit'),
    more: el.querySelector('.card-more'),
    photo: el.querySelector('.photo'),
  };
});

// The quote matches the 18 px header on screen: the card face is drawn at 244 × 325 and scaled by CARD_H / 325.
const QUOTE_SIZE = 18 / (CARD_H / 325);

// Writes the card's copy in the current language, shrinks the title and quote until they fit the face,
// and splits them into lines. Fresh lines carry no transforms, which is right for every resting state.
function renderCardText(card) {
  const { title: wishTitle, quote } = copyOf(card.wish);
  const n = card.index + 1;
  card.title.textContent = wishTitle;
  card.echoTexts.forEach((el) => { el.textContent = wishTitle; });
  card.quote.textContent = T.quote(quote);
  card.more.textContent = T.readMore;
  card.hit.setAttribute('aria-label', card.state === 'idle' ? T.cardDown(n) : `${T.card(n)}: ${wishTitle}. ${quote}`);
  const fit = (prop, el, box, from, to) => {
    for (let size = from; size >= to; size -= 1) {
      card.face.style.setProperty(prop, `${size}px`);
      if (el.scrollWidth <= el.clientWidth && el.offsetHeight <= box.clientHeight) return; // no word wider than the box, no overflow below
    }
  };
  // Fits, splits, then checks the split: a line is set nowrap, so one measured wider than the box (the
  // font measured differently, a rounding in Safari) would run off the card. Then a size smaller.
  const fitAndSplit = (prop, el, from, to) => {
    const text = el.textContent;
    let size = from;
    for (;;) {
      fit(prop, el, el.parentElement, size, to);
      size = parseFloat(card.face.style.getPropertyValue(prop));
      const lines = splitLines(el);
      if (size <= to || lines.every((line) => line.scrollWidth <= el.clientWidth + 0.5)) return lines;
      el.textContent = text;
      size -= 1;
    }
  };
  card.titleLines = fitAndSplit('--wish-size', card.title, 34, 18);
  card.quoteLines = fitAndSplit('--quote-size', card.quote, QUOTE_SIZE, 12);
}

// Re-fits every card's copy (a language switch, a late font). A card mid-reveal waits until it ends.
function rerenderCards() {
  cards.forEach((card) => {
    if (card.busy) card.langPending = true;
    else renderCardText(card);
  });
}

// Masked lines for the card text. SplitText finds lines from on-screen positions, which the card's
// mirrored face (rotateY 180°) and its hover tilt distort, so the cards group words by offsetTop:
// layout positions, untouched by transforms. Returns the inner line elements, ready to move.
function splitLines(el) {
  // Split on plain spaces only: \s would also split at the no-break spaces inside « ».
  const words = el.textContent.trim().split(/[ \t\n]+/).map((word) => {
    const span = document.createElement('span');
    span.textContent = `${word} `;
    return span;
  });
  el.replaceChildren(...words);
  const rows = [];
  for (const word of words) {
    const row = rows.at(-1);
    if (row && Math.abs(row.top - word.offsetTop) < 2) row.words.push(word.textContent);
    else rows.push({ top: word.offsetTop, words: [word.textContent] });
  }
  const lines = rows.map((row) => {
    const mask = document.createElement('div');
    mask.className = 'line-mask';
    const line = document.createElement('div');
    line.className = 'line';
    line.textContent = row.words.join('').trimEnd();
    mask.append(line);
    return mask;
  });
  el.replaceChildren(...lines);
  return lines.map((mask) => mask.firstChild);
}

// Seconds the quote stays up before the card turns to its photo: long enough to read it.
const readTime = (text) => 1.5 + text.length * 0.04;

function showMore(card, tl, at) {
  tl.fromTo(card.more, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power3.out' }, at)
    .add(() => { card.more.tabIndex = 0; });
}
function hideMore(card, tl, at) {
  tl.add(() => { card.more.tabIndex = -1; }, at)
    .to(card.more, { autoAlpha: 0, y: 8, duration: 0.3, ease: 'power2.in' }, '<');
}
// Flip 2 → Image: the card turns over and the photo replaces the back art while it is edge-on.
function flipToImage(card, tl, at) {
  tl.to(card.flip, { rotationY: 360, duration: 0.9, ease: 'power3.inOut' }, at)
    .set(card.photo, { autoAlpha: 1 }, '<0.45')
    .set(card.flip, { rotationY: 0 });
}

// ---------------------------------------------------------------- Zoom (small cards)
// A card too small on screen to read (on a phone, or a small window) first comes forward to the middle
// of the screen, plays its reveal there at a size that reads, then goes back to its slot showing its
// photo (Figma "CARD ZOOM IN" 33:59424: margin to margin, centred). While it is forward, a tap anywhere
// fast-forwards the reveal to the photo; "Read more" still opens the guide.
const ZOOM_IN = 0.8; // seconds
const shade = document.createElement('button');
shade.type = 'button';
shade.className = 'table-shade';
shade.tabIndex = -1;
shade.setAttribute('aria-hidden', 'true');
tableEl.append(shade);
let zoomed = null; // the card that is forward, if any

// The card's transform when it is forward: as wide as the margins allow and as tall as the screen allows
// below the header, centred on the screen. In stage units, from its slot.
function zoomTarget(card) {
  const vw = viewW();
  const vh = viewH();
  const { s, ox, oy } = view;
  const px = Math.min((vw - 2 * MARGIN) * (325 / 244), vh - 2 * M_TOP, 640); // height on screen
  const scale = px / (table.h * s);
  const [left, top] = table.slots[card.index];
  return {
    x: (vw / 2 - ox) / s - (table.w * scale) / 2 - left,
    y: (vh / 2 - oy) / s - (table.h * scale) / 2 - top,
    scale,
  };
}

// A card brought forward is scaled up as a whole, and Safari draws its small "Read more" at the size it
// has in the card, then enlarges that: blurry. So "Read more" is set at its size on screen (--more-zoom:
// the card's zoom × the stage scale, for its font size in style.css) and scaled back down into the card
// here, and stays sharp. GSAP owns its transform (centring, the nudge, this scale): it would fold CSS
// translate / scale into its own transform once and freeze them.
function setMoreZoom(card, zoom = zoomTarget(card).scale * view.s) {
  if (zoom === 1) card.el.style.removeProperty('--more-zoom');
  else card.el.style.setProperty('--more-zoom', String(zoom));
  gsap.set(card.more, { scale: 1 / zoom });
}

function setZoomed(card) {
  zoomed = card;
  tableEl.classList.toggle('is-zoomed', !!card);
  shade.style.pointerEvents = card ? 'auto' : 'none';
  cards.forEach((c) => {
    c.el.classList.toggle('is-zoomed', c === card);
    c.el.style.zIndex = String(c === card ? 60 : 20 - c.index);
  });
}

// While a card is forward, a tap fast-forwards its reveal to the photo (then it goes back to its slot).
function hurryReveal(card) {
  const tl = card.tl;
  if (!tl || card.hurrying || tl.time() >= tl.labels.photo - 0.05) return;
  card.hurrying = true;
  tl.pause();
  card.hurryTween = gsap.to(tl, {
    time: tl.labels.photo,
    duration: 0.5,
    ease: 'power1.inOut',
    onComplete: () => {
      card.hurrying = false;
      card.hurryTween = null;
      tl.play();
    },
  });
}

// Stops a reveal where it is and leaves the card at rest in its slot, showing its photo (used when "Read
// more" opens the guide from a card that is forward: it fades out in place first).
function settleCard(card, fade) {
  card.hurryTween?.kill();
  card.tl?.kill();
  card.tl = card.hurryTween = null;
  card.hurrying = false;
  const reset = () => {
    gsap.set(card.el, { x: 0, y: 0, scale: 1 });
    gsap.set(card.flip, { rotationY: 0 });
    gsap.set(card.photo, { autoAlpha: 1 });
    gsap.set([card.more, card.quote.parentElement], { autoAlpha: 0 });
    card.more.tabIndex = -1;
    setMoreZoom(card, 1);
    card.busy = false;
    if (zoomed === card) setZoomed(null);
    if (card.langPending) {
      card.langPending = false;
      renderCardText(card);
    }
  };
  if (fade) return gsap.to(card.el, { autoAlpha: 0, duration: 0.35, ease: 'power2.in', onComplete: reset });
  reset();
  return null;
}

shade.addEventListener('click', () => { if (zoomed) hurryReveal(zoomed); });

// idle or image → main text → quote + "Read more" → photo. A card already turned to its photo
// plays the whole reveal again when it is clicked. A small card plays it forward (see Zoom).
function revealCard(card) {
  if (!tableEl.classList.contains('is-live')) return;
  if (card.busy) {
    if (card === zoomed) hurryReveal(card);
    return;
  }
  if (zoomed) return;
  card.busy = true;
  const zoom = cardZooms();
  const tl = gsap.timeline({
    onComplete: () => {
      card.busy = false;
      card.tl = null;
      if (card.langPending) {
        card.langPending = false;
        renderCardText(card);
      }
    },
  });
  card.tl = tl;

  const { quote } = copyOf(card.wish);
  const { titleLines, quoteLines } = card; // split ahead of time, in renderCardText
  const quoteBox = card.quote.parentElement;
  // Back to the Wish state on the hidden face: the main text in place, echoes and quote away.
  gsap.set(card.title.parentElement, { autoAlpha: 1, filter: 'blur(0px)' });
  gsap.set(titleLines, { yPercent: 0 });
  gsap.set(card.echoes, { y: 0, autoAlpha: 0, filter: 'blur(0px)' });
  gsap.set(quoteBox, { autoAlpha: 0 });
  gsap.set(quoteLines, { yPercent: 110 });
  gsap.set(card.more, { autoAlpha: 0 });

  // 0. A small card comes forward first; it starts to turn over as it arrives.
  if (zoom) {
    setZoomed(card);
    setMoreZoom(card);
    tl.to(card.el, {
      x: () => zoomTarget(card).x,
      y: () => zoomTarget(card).y,
      scale: () => zoomTarget(card).scale,
      duration: ZOOM_IN,
      ease: 'expo.inOut',
    }, 0);
  }
  // 1. Figma states Flip 1 → Wish → Echo 1–3: the main text, echoed.
  tl.to(card.flip, { rotationY: 180, duration: 0.9, ease: 'power3.inOut' }, zoom ? ZOOM_IN - 0.35 : 0)
    .fromTo(card.echoes,
      { y: 0, autoAlpha: 0 },
      { y: (i) => ECHO_OFFSETS[i], autoAlpha: 1, duration: 0.6, ease: 'power3.out', stagger: 0.04 },
      '+=1')
    // The echoes dissolve where they stand (fade + blur), outermost first, rather than collapsing back.
    .to(card.echoes, { autoAlpha: 0, filter: 'blur(6px)', duration: 0.5, ease: 'power2.out', stagger: { each: 0.03, from: 'end' } }, '+=0.5')
    // 2. The main text dissolves the same way, last of all (no rise out); then the quote rises in, with "Read more".
    .to(card.title.parentElement, { autoAlpha: 0, filter: 'blur(6px)', duration: 0.5, ease: 'power2.out' }, '<0.15')
    .set(quoteBox, { autoAlpha: 1 })
    .to(quoteLines, { yPercent: 0, duration: 0.8, ease: 'power3.out', stagger: 0.07 }, '+=0.1');
  showMore(card, tl, '-=0.35');
  // 3. A pause to read, then the photo.
  tl.addLabel('photo', `+=${readTime(quote)}`);
  hideMore(card, tl, 'photo');
  flipToImage(card, tl, '+=0.05');
  // 4. A small card goes back to its slot, showing its photo.
  if (zoom) {
    tl.addLabel('zoomOut', '+=0.6')
      .to(card.el, { x: 0, y: 0, scale: 1, duration: 0.75, ease: 'expo.inOut' }, 'zoomOut')
      .add(() => setZoomed(null));
  }

  card.state = 'image';
  card.el.classList.add('is-revealed');
  card.hit.setAttribute('aria-label', `${T.card(card.index + 1)}: ${copyOf(card.wish).title}. ${quote}`);
}

cards.forEach((card) => {
  gsap.set(card.el, { transformOrigin: '0 0' });
  card.hit.addEventListener('click', () => revealCard(card));
  card.more.addEventListener('click', (e) => {
    e.stopPropagation();
    openGuide(card.index);
  });
});

// Places the cards and the guide card for the current layout (fit). A card that is forward follows the
// new size of the screen.
let coverOnTable = true; // the book's cover leaf sits on the table (false while the book is open)
function layoutTable() {
  table = view.mobile ? mobileTable() : { w: CARD_W, h: CARD_H, slots: DESKTOP_SLOTS, cover: DESKTOP_COVER };
  root.style.setProperty('--card-scale', String(table.h / 325));
  cards.forEach((c) => {
    c.el.style.left = `${table.slots[c.index][0]}px`;
    c.el.style.top = `${table.slots[c.index][1]}px`;
  });
  if (coverOnTable) gsap.set(cover, coverTable());
  const tl = zoomed?.tl;
  if (tl && !zoomed.hurrying && tl.time() >= ZOOM_IN && tl.time() < tl.labels.zoomOut) {
    gsap.set(zoomed.el, zoomTarget(zoomed));
    setMoreZoom(zoomed);
  }
}

// Idle: every few seconds one face-down card nudges (Figma states Nudge L / Nudge R).
let nudgeCall = null;
function scheduleNudge() {
  if (reducedMotion) return;
  nudgeCall = gsap.delayedCall(gsap.utils.random(1.6, 3.2), () => {
    const idle = cards.filter((c) => c.state === 'idle' && !c.busy && !c.el.matches(':hover'));
    const card = idle[Math.floor(Math.random() * idle.length)];
    if (card) {
      const dir = Math.random() < 0.5 ? -1 : 1;
      gsap.timeline()
        .to(card.wiggle, { rotation: 2.3 * dir, x: -4 * dir, duration: 0.14, ease: 'power2.out' })
        .to(card.wiggle, { rotation: -2.3 * dir, x: 4 * dir, duration: 0.18, ease: 'sine.inOut' })
        .to(card.wiggle, { rotation: 1.1 * dir, x: -2 * dir, duration: 0.16, ease: 'sine.inOut' })
        .to(card.wiggle, { rotation: 0, x: 0, duration: 0.4, ease: 'power2.out' });
    }
    scheduleNudge();
  });
}
function stopNudges() {
  nudgeCall?.kill();
  nudgeCall = null;
}

function setTableLive(live) {
  tableEl.classList.toggle('is-live', live);
  book.classList.toggle('is-table', live);
  cards.forEach((c) => {
    c.hit.tabIndex = live ? 0 : -1;
    c.more.tabIndex = -1; // "Read more" is only reachable while a reveal shows it
  });
  coverBtn.tabIndex = live ? 0 : -1;
  stopNudges();
  if (live) scheduleNudge();
}

// The cards leave the table as the guide opens. A card that is forward fades out where it is.
function clearTable(tl) {
  const forward = zoomed;
  if (forward) tl.add(settleCard(forward, true), 0);
  tl.to(cards.filter((c) => c !== forward).map((c) => c.el), { y: 40, autoAlpha: 0, duration: 0.4, ease: 'power2.in', stagger: { each: 0.015, from: 'random' } }, 0);
}

// ================================================================ Oracle guide
// Two forms. Book: two pages side by side that turn (desktop). Strip: one panel per entry, joined
// like a fold-out brochure, swiped through (phones, small windows). guideKind is the form open now.
// Figma frame "LANDING" (28:46060): two 610 × 812 pages, the left at x 146 and the right at 756, top 85.
// The cover leaf sits on the right page. On the table it is the guide card (DESKTOP_COVER, or the twelfth
// slot on a phone); opening, it lifts straight onto the right page (x 0, scale 1) and swings open from the spine.
const coverTable = () => ({ x: table.cover.x - 756, y: table.cover.y - 85, scale: table.cover.w / 610 });
const PER_PAGE = 2;
const pages = Math.ceil(wishes.length / PER_PAGE) % 2 ? Math.ceil(wishes.length / PER_PAGE) + 1 : Math.ceil(wishes.length / PER_PAGE);
const spreads = pages / 2;
let spread = 0;
let guideOpen = false;
let guideBusy = false;
let guideKind = 'book'; // book | strip

// An entry: photo, title, quote and reading (Figma "Card 24").
function entryHTML(w, n) {
  const c = copyOf(w);
  return `<article class="entry" data-card="${n - 1}">
    <span class="entry-photo"><img src="${w.photo}" alt="" loading="lazy" draggable="false" /></span>
    <h3 class="entry-title">${c.title}</h3>
    <p class="entry-quote">${T.quote(c.quote)}</p>
    <p class="entry-text">${c.text}</p>
  </article>`;
}

// A page: two entries side by side. Even pages are left-hand pages, with the "Baillat Studio" marks
// down their outer (left) edge; odd pages carry them on the right.
function sheetHTML(page) {
  const entries = wishes.slice(page * PER_PAGE, page * PER_PAGE + PER_PAGE);
  const side = page % 2 ? 'right' : 'left';
  return `<div class="sheet">
    <img class="sheet-art" src="/assets/cards/guide-page-${side}.svg" alt="" />
    <div class="entries">
    ${entries.map((w, j) => entryHTML(w, page * PER_PAGE + j + 1)).join('')}
    </div>
  </div>`;
}
const fill = (el, page) => { el.innerHTML = page < pages ? sheetHTML(page) : ''; };
const entriesOf = (el) => [...el.querySelectorAll('.entry')];

function updateNav() {
  if (guideKind === 'strip') {
    countEl.textContent = T.entry(strip.at + 1, wishes.length);
    return;
  }
  countEl.textContent = `${spread * 2 + 1}–${spread * 2 + 2} / ${pages}`;
  prevBtn.disabled = spread === 0;
  nextBtn.disabled = spread === spreads - 1;
}
function setTurnable(on) {
  book.classList.toggle('is-open', on);
  prevBtn.tabIndex = nextBtn.tabIndex = on ? 0 : -1;
}

gsap.set(turner, { rotationY: 0 });

function showGuideNav(tl, at) {
  tl.add(() => {
    updateNav();
    guideNav.hidden = false;
    closeBtn.hidden = false;
  }, at)
    .fromTo([guideNav, closeBtn], { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power3.out' }, at);
}

// Opens on the entry for card `index` (from a card's "Read more"), or on the first one.
function openGuide(index = 0) {
  if (guideOpen || guideBusy) return;
  if (guideStrip()) openStrip(index);
  else openBook(index);
}
function closeGuide() {
  if (!guideOpen || guideBusy) return;
  if (guideKind === 'strip') closeStrip();
  else closeBook();
}

// Once an open, a close or a page turn ends: catch up with a layout change made meanwhile.
function guideSettled() {
  guideBusy = false;
  if (guideOpen) layoutGuide();
  if (guideOpen && guideKind === 'book') {
    if (nextBtn.matches(':hover')) peekStart(1);
    else if (prevBtn.matches(':hover')) peekStart(-1);
  }
}

// ---------------------------------------------------------------- Book
function openBook(index) {
  guideOpen = true;
  guideBusy = true;
  guideKind = 'book';
  coverOnTable = false;
  spread = Math.floor(Math.floor(index / PER_PAGE) / 2);
  setTableLive(false);
  fill(coverBack, spread * 2);
  fill(pageRight, spread * 2 + 1);
  const rightEntries = entriesOf(pageRight);
  gsap.set(rightEntries, { autoAlpha: 0, y: 14 });

  const tl = gsap.timeline({
    onComplete: () => {
      fill(pageLeft, spread * 2);
      gsap.set(pageLeft, { autoAlpha: 1 });
      gsap.set(cover, { autoAlpha: 0 });
      setTurnable(true);
      nextBtn.focus({ preventScroll: true });
      guideSettled();
    },
  });
  // One gesture, about 1.8 s: the cards drop away as the guide card lifts straight off the table onto
  // the right-hand page (no stop in the centre), and the cover swings open the moment it lands.
  clearTable(tl);
  tl.to(pattern, { lateral: 1, zoom: () => guideZoom(), duration: 1.5, ease: 'power3.inOut' }, 0)
    .to(cover, { x: 0, y: 0, scale: 1, duration: 0.85, ease: 'expo.inOut' }, 0.1)
    .set(pageRight, { autoAlpha: 1 }, 0.9)
    .to(cover, { rotationY: -180, duration: 0.9, ease: 'power3.inOut' }, 0.9)
    .to(rightEntries, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power3.out', stagger: 0.05 }, 1.3);
  showGuideNav(tl, 1.45);
}

// ---------------------------------------------------------------- Page-turn hint
// On a mouse, hovering a page lifts it a few degrees off the spine, the start of a turn, so the next
// page shows beneath its edge. It is the real turning leaf (set up as turnPage would), so a click
// carries straight on from the lift.
const PEEK_ANGLE = 9;
const peek = { dir: 0, tween: null };
// Sets up the turning leaf and the page beneath it for a turn in `dir` (as turnPage needs them).
function stageTurn(dir) {
  const forward = dir > 0;
  const target = spread + dir;
  fill(turnerFront, forward ? spread * 2 + 1 : target * 2 + 1);
  fill(turnerBack, forward ? target * 2 : spread * 2);
  fill(forward ? pageRight : pageLeft, forward ? target * 2 + 1 : target * 2);
  gsap.set(turner, { rotationY: forward ? 0 : -180, '--lift': 0, autoAlpha: 1 });
}
const canPeek = (dir) => !reducedMotion && guideOpen && !guideBusy && guideKind === 'book'
  && spread + dir >= 0 && spread + dir < spreads;
function peekStart(dir) {
  if (!canPeek(dir)) return;
  if (peek.dir !== dir) {
    peekEnd(true);
    stageTurn(dir);
    peek.dir = dir;
  }
  peek.tween?.kill();
  const rest = dir > 0 ? 0 : -180;
  peek.tween = gsap.to(turner, { rotationY: rest - dir * PEEK_ANGLE, '--lift': 1, duration: 0.7, ease: 'power3.out' });
}
// Lays the page back down; once it is flat, the spread is put back as it was.
function peekEnd(now = false) {
  if (!peek.dir) return;
  const dir = peek.dir;
  peek.tween?.kill();
  const restore = () => {
    peek.dir = 0;
    peek.tween = null;
    if (dir > 0) fill(pageRight, spread * 2 + 1);
    else fill(pageLeft, spread * 2);
    gsap.set(turner, { autoAlpha: 0, '--lift': 0 });
  };
  if (now) { restore(); return; }
  peek.tween = gsap.to(turner, { rotationY: dir > 0 ? 0 : -180, '--lift': 0, duration: 0.45, ease: 'power2.inOut', onComplete: restore });
}

function turnPage(dir) {
  if (!guideOpen || guideBusy || guideKind !== 'book') return;
  const target = spread + dir;
  if (target < 0 || target >= spreads) return;
  guideBusy = true;
  const tl = gsap.timeline({ onComplete: guideSettled });

  // Forward: the right page lifts and turns over onto the left; the next spread lies beneath it.
  // Back: the left page turns back over onto the right. From a hover lift it carries on from there,
  // and the page beneath is already showing, so it doesn't fade in again.
  const forward = dir > 0;
  const lifted = peek.dir === dir;
  if (lifted) {
    peek.tween?.kill();
    peek.dir = 0;
    peek.tween = null;
  } else {
    peekEnd(true);
    stageTurn(dir);
  }
  const incoming = lifted ? [] : entriesOf(forward ? pageRight : pageLeft);
  tl.to(turner, { rotationY: forward ? -180 : 0, '--lift': 0, duration: lifted ? 1 : 1.1, ease: lifted ? 'power2.out' : 'power2.inOut' })
    .add(() => {
      if (forward) fill(pageLeft, target * 2);
      else fill(pageRight, target * 2 + 1);
      gsap.set(turner, { autoAlpha: 0 });
    });
  if (incoming.length) {
    tl.fromTo(incoming, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power3.out', stagger: 0.06 }, 0.35);
  }
  spread = target;
  updateNav();
}

function closeBook() {
  peekEnd(true);
  guideBusy = true;
  setTurnable(false);
  fill(coverBack, spread * 2);
  const tl = gsap.timeline({
    onComplete: () => {
      guideOpen = false;
      coverOnTable = true;
      guideNav.hidden = true;
      closeBtn.hidden = true;
      setTableLive(true);
      coverBtn.focus({ preventScroll: true });
      guideSettled();
    },
  });
  // The open in reverse: the cover swings shut, drops straight back to its spot on the table, and the
  // cards are dealt back in a quicker pass than the first deal.
  tl.to([guideNav, closeBtn], { autoAlpha: 0, y: 10, duration: 0.2, ease: 'power2.in' }, 0)
    .set(cover, { autoAlpha: 1, rotationY: -180 }, 0.05)
    .set(pageLeft, { autoAlpha: 0 }, 0.05)
    .to(cover, { rotationY: 0, duration: 0.8, ease: 'power3.inOut' }, 0.05)
    .set(pageRight, { autoAlpha: 0 }, 0.85)
    .to(cover, { x: () => coverTable().x, y: () => coverTable().y, scale: () => coverTable().scale, duration: 0.8, ease: 'expo.inOut' }, 0.85)
    .to(pattern, { zoom: () => finalZoom(), duration: 1.4, ease: 'power3.inOut' }, 0.5)
    .add(dealCards({ stagger: 0.05, duration: 0.6 }), 1.2);
}

// ---------------------------------------------------------------- Strip (fold-out brochure)
// Each entry is a panel (half a 610 × 812 guide page, the entry centred in it), and the panels are
// joined edge to edge into one long fold-out. The panel in the middle of the screen lies flat;
// the ones either side fold away from it, more the further out they are, like a brochure held open, and
// a swipe slides the whole fold-out along. Opening, the guide card flies to the middle of the screen and
// turns edge-on; the fold-out, folded flat as a zig-zag behind it, carries the turn on and unfolds.
const brochure = $('#brochure');
const bCover = $('#b-cover');
bCover.innerHTML = coverBtn.innerHTML;
const PANEL = { w: 305, h: 812 };
const FOLD = 40; // degrees: how far the panels fold away at the sides
const strip = {
  pos: 0, // the panel in the middle of the screen (fractional while it moves)
  at: 0, // the panel it is on, or heading for
  f: 1, // 1 = folded flat (a zig-zag, edge-on), 0 = open
  live: false, // open and swipeable
  panels: [],
  tween: null,
  drag: null,
  wheel: null,
};

// A panel: one entry, centred, so every reading has the same gap to the next. No page marks: the panels
// run on as one surface.
function panelHTML(k) {
  return `<div class="panel-entry">${entryHTML(wishes[k], k + 1)}</div>`;
}
function buildStrip() {
  if (!strip.panels.length) {
    strip.panels = wishes.map((_, k) => {
      const el = document.createElement('div');
      el.className = 'panel';
      el.dataset.i = String(k);
      brochure.append(el);
      return el;
    });
  }
  strip.panels.forEach((el, k) => { el.innerHTML = panelHTML(k); });
}

// The panel size and where the row of panels sits: as big as fits between the header and the page count,
// leaving at least 48 px of the panels either side in view.
function stripMetrics() {
  const vw = viewW();
  const vh = viewH();
  const top = 56;
  const bottom = 52;
  const ps = Math.min((vw - 2 * 48) / PANEL.w, (vh - top - bottom) / PANEL.h, 1.25);
  const h = PANEL.h * ps;
  // The guide card in the middle of the screen, before it turns: as tall as a panel, or less, to stay
  // within the margins.
  const cover = Math.min(h, ((vw - 2 * GRID.margin) * PANEL.h) / 610) / PANEL.h;
  return { ps, w: PANEL.w * ps, h, cx: vw / 2, top: top + (vh - top - bottom - h) / 2, cover };
}

const RAD = Math.PI / 180;
function renderStrip() {
  const n = strip.panels.length;
  if (!n) return;
  const m = stripMetrics();
  const vw = viewW();
  // Open, a panel folds away from the middle by its distance from it (the middle one lies flat). Folded,
  // the panels zig-zag at ±90°, so the whole fold-out is edge-on, a single line in the middle of the screen.
  const angle = strip.panels.map((_, i) => {
    const d = i - strip.pos;
    const open = Math.sign(d) * FOLD * smoothstep(gsap.utils.clamp(0, 1, (Math.abs(d) - 0.25) / 1.25));
    const folded = i % 2 ? -90 : 90;
    return open + (folded - open) * strip.f;
  });
  // Each panel hangs from the right edge of the one before it (its left edge, in x and depth).
  const xs = [0];
  const zs = [0];
  for (let i = 0; i < n - 1; i++) {
    xs.push(xs[i] + m.w * Math.cos(angle[i] * RAD));
    zs.push(zs[i] - m.w * Math.sin(angle[i] * RAD));
  }
  const mid = (i) => [xs[i] + (m.w / 2) * Math.cos(angle[i] * RAD), zs[i] - (m.w / 2) * Math.sin(angle[i] * RAD)];
  // The middle of panel `pos` (between two panels' middles while it moves) sits in the middle of the
  // screen, at depth 0. Past either end, the fold-out stretches on (the rubber band of a drag).
  const p = gsap.utils.clamp(0, n - 1, strip.pos);
  const i0 = Math.floor(p);
  const i1 = Math.min(n - 1, i0 + 1);
  const t = p - i0;
  const [x0, z0] = mid(i0);
  const [x1, z1] = mid(i1);
  const ax = x0 + (x1 - x0) * t + (strip.pos - p) * m.w;
  const az = z0 + (z1 - z0) * t;
  strip.panels.forEach((el, i) => {
    const x = m.cx + xs[i] - ax;
    const z = zs[i] - az;
    const x2 = x + m.w * Math.cos(angle[i] * RAD);
    const show = strip.f < 0.999 && Math.max(x, x2) > -40 && Math.min(x, x2) < vw + 40;
    el.style.visibility = show ? 'visible' : 'hidden';
    if (show) el.style.transform = `translate3d(${x}px, ${m.top}px, ${z}px) rotateY(${angle[i]}deg) scale(${m.ps})`;
  });
}

// Slides to panel `i`, at a pace that suits the distance.
function stripTo(i, { duration } = {}) {
  const n = strip.panels.length;
  const target = gsap.utils.clamp(0, n - 1, Math.round(i));
  strip.at = target;
  updateNav();
  strip.panels.forEach((el, k) => el.setAttribute('aria-hidden', String(k !== target)));
  strip.tween?.kill();
  strip.tween = gsap.to(strip, {
    pos: target,
    duration: duration ?? gsap.utils.clamp(0.45, 0.9, 0.4 + 0.12 * Math.abs(target - strip.pos)),
    ease: 'power3.out',
    onUpdate: renderStrip,
  });
}

function openStrip(index) {
  guideOpen = true;
  guideBusy = true;
  guideKind = 'strip';
  setTableLive(false);
  buildStrip();
  strip.pos = strip.at = index;
  strip.f = 1;
  strip.panels.forEach((el, k) => el.setAttribute('aria-hidden', String(k !== index)));
  renderStrip();
  const m = stripMetrics();
  // The guide card's place on screen (lifted, if the pointer is on it), and the turn that hands over to
  // the panel in the middle: the cover turns on the way the panel turns in.
  const from = coverBtn.getBoundingClientRect();
  const turn = index % 2 ? 90 : -90;
  gsap.set(bCover, { x: from.left + from.width / 2 - 305, y: from.top + from.height / 2 - 406, scale: from.width / 610, rotationY: 0, autoAlpha: 1 });
  gsap.set(cover, { autoAlpha: 0 });
  brochure.hidden = false;

  const tl = gsap.timeline({
    onComplete: () => {
      strip.live = true;
      closeBtn.focus({ preventScroll: true });
      guideSettled();
    },
  });
  clearTable(tl);
  tl.to(pattern, { lateral: 1, zoom: () => guideZoom(), duration: 1.5, ease: 'power3.inOut' }, 0)
    // The guide card flies to the middle of the screen…
    .to(bCover, { x: m.cx - 305, y: m.top + m.h / 2 - 406, scale: m.cover, duration: 0.85, ease: 'expo.inOut' }, 0.1)
    // …turns edge-on, drawing out to the height of a panel as it turns…
    .to(bCover, { rotationY: turn, scaleY: m.ps, duration: 0.35, ease: 'power2.in' }, 0.9)
    .set(bCover, { autoAlpha: 0 }, 1.25)
    // …and the fold-out carries the turn on and opens out from the middle.
    .to(strip, { f: 0, duration: 1.3, ease: 'power3.out', onUpdate: renderStrip }, 1.25);
  showGuideNav(tl, 1.85);
}

function closeStrip() {
  guideBusy = true;
  strip.live = false;
  strip.drag = null;
  strip.tween?.kill();
  const at = gsap.utils.clamp(0, strip.panels.length - 1, Math.round(strip.pos));
  const turn = at % 2 ? 90 : -90;
  const m = stripMetrics();
  const tl = gsap.timeline({
    onComplete: () => {
      guideOpen = false;
      brochure.hidden = true;
      guideNav.hidden = true;
      closeBtn.hidden = true;
      setTableLive(true);
      coverBtn.focus({ preventScroll: true });
      guideSettled();
    },
  });
  // The open in reverse: the fold-out folds back up into a line, the guide card turns back from it and
  // flies back to its place on the table, and the cards are dealt back.
  const home = () => {
    const ct = coverTable();
    const w = 610 * ct.scale * view.s;
    return {
      x: view.ox + view.s * (756 + ct.x) + w / 2 - 305,
      y: view.oy + view.s * (85 + ct.y) + (w * (PANEL.h / 610)) / 2 - 406,
      scale: w / 610,
    };
  };
  tl.to([guideNav, closeBtn], { autoAlpha: 0, y: 10, duration: 0.2, ease: 'power2.in' }, 0)
    .to(strip, { pos: at, duration: 0.3, ease: 'power2.out', onUpdate: renderStrip }, 0)
    .to(strip, { f: 1, duration: 0.6, ease: 'power3.in', onUpdate: renderStrip }, 0.05)
    .set(bCover, { x: m.cx - 305, y: m.top + m.h / 2 - 406, scaleX: m.cover, scaleY: m.ps, rotationY: turn, autoAlpha: 1 }, 0.65)
    .to(bCover, { rotationY: 0, scaleY: m.cover, duration: 0.35, ease: 'power2.out' }, 0.65)
    .to(bCover, { x: () => home().x, y: () => home().y, scale: () => home().scale, duration: 0.8, ease: 'expo.inOut' }, 1)
    .set(cover, { autoAlpha: 1 }, 1.8)
    .set(bCover, { autoAlpha: 0 }, 1.8)
    .to(pattern, { zoom: () => finalZoom(), duration: 1.4, ease: 'power3.inOut' }, 0.5)
    .add(dealCards({ stagger: 0.05, duration: 0.6 }), 1.3);
}

// Swipe (touch, pen or mouse drag), wheel or trackpad, arrow keys, or a tap on a panel at the side.
// A tap off the panels closes the guide, like a click off the book.
const swipe = { lastX: 0, lastT: 0, v: 0 };
brochure.addEventListener('pointerdown', (e) => {
  if (!strip.live || strip.drag || (e.pointerType === 'mouse' && e.button !== 0)) return;
  strip.tween?.kill();
  strip.drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, pos0: strip.pos, moved: false, target: e.target };
  swipe.lastX = e.clientX;
  swipe.lastT = performance.now();
  swipe.v = 0;
  try { brochure.setPointerCapture(e.pointerId); } catch { /* the pointer is already gone */ }
});
brochure.addEventListener('pointermove', (e) => {
  const drag = strip.drag;
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x0;
  if (!drag.moved && Math.hypot(dx, e.clientY - drag.y0) > 8) drag.moved = true;
  if (!drag.moved) return;
  const now = performance.now();
  const dt = Math.max(1, now - swipe.lastT);
  swipe.v = swipe.v * 0.6 + ((e.clientX - swipe.lastX) / dt) * 0.4; // px/ms, smoothed
  swipe.lastX = e.clientX;
  swipe.lastT = now;
  const n = strip.panels.length;
  let p = drag.pos0 - dx / stripMetrics().w;
  // Past the first or the last panel the fold-out gives, less and less.
  const rubber = (over) => (1 - 1 / (over * 0.6 + 1)) / 0.6 * 0.5;
  if (p < 0) p = -rubber(-p);
  else if (p > n - 1) p = n - 1 + rubber(p - (n - 1));
  strip.pos = p;
  const near = gsap.utils.clamp(0, n - 1, Math.round(p));
  if (near !== strip.at) {
    strip.at = near;
    updateNav();
  }
  renderStrip();
});
function endDrag(e, cancelled) {
  const drag = strip.drag;
  if (!drag || e.pointerId !== drag.id) return;
  strip.drag = null;
  if (!drag.moved) {
    if (cancelled) return;
    const panel = drag.target.closest?.('.panel');
    if (!panel) closeGuide();
    else if (Number(panel.dataset.i) !== strip.at) stripTo(Number(panel.dataset.i));
    return;
  }
  // A flick carries on to the next panel (or a few, if fast); a slow drag settles on the nearest.
  const stale = performance.now() - swipe.lastT > 90;
  const v = stale || cancelled ? 0 : swipe.v; // px/ms
  const throwBy = (-v * 220) / stripMetrics().w; // panels
  let target = Math.round(strip.pos + throwBy);
  if (Math.abs(v) > 0.25 && target === Math.round(drag.pos0)) target += v < 0 ? 1 : -1;
  target = gsap.utils.clamp(Math.round(drag.pos0) - 3, Math.round(drag.pos0) + 3, target);
  stripTo(target);
}
brochure.addEventListener('pointerup', (e) => endDrag(e, false));
brochure.addEventListener('pointercancel', (e) => endDrag(e, true));
brochure.addEventListener('lostpointercapture', (e) => endDrag(e, true));
brochure.addEventListener('wheel', (e) => {
  if (!strip.live) return;
  e.preventDefault();
  const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
  const n = strip.panels.length;
  strip.tween?.kill();
  strip.pos = gsap.utils.clamp(-0.15, n - 1 + 0.15, strip.pos + delta / stripMetrics().w / (e.deltaMode ? 0.05 : 1));
  renderStrip();
  strip.wheel?.kill();
  strip.wheel = gsap.delayedCall(0.12, () => stripTo(strip.pos));
}, { passive: false });
brochure.addEventListener('dragstart', (e) => e.preventDefault());

// ---------------------------------------------------------------- Layout changes
// A resize while the guide is open (fit): the strip follows the new size, and if the window crosses
// from one form to the other (a tablet turned, a window resized) the guide switches form in place, on
// the same entry. Mid-animation, the switch waits for the animation to end (guideSettled).
function layoutGuide() {
  if (!guideOpen || guideBusy) return;
  if (guideStrip() && guideKind === 'book') peekEnd(true);
  const want = guideStrip() ? 'strip' : 'book';
  if (want === guideKind) {
    if (guideKind === 'strip') renderStrip();
    return;
  }
  if (want === 'strip') {
    // Book → strip, on the first entry of the spread.
    setTurnable(false);
    gsap.set([pageLeft, pageRight, turner], { autoAlpha: 0 });
    coverOnTable = true;
    gsap.set(cover, { ...coverTable(), rotationY: 0, autoAlpha: 0 });
    guideKind = 'strip';
    buildStrip();
    strip.pos = strip.at = spread * 2 * PER_PAGE;
    strip.f = 0;
    strip.panels.forEach((el, k) => el.setAttribute('aria-hidden', String(k !== strip.at)));
    brochure.hidden = false;
    strip.live = true;
    renderStrip();
  } else {
    // Strip → book, on the spread holding the entry.
    strip.live = false;
    strip.drag = null;
    strip.tween?.kill();
    brochure.hidden = true;
    guideKind = 'book';
    spread = Math.floor(Math.floor(strip.at / PER_PAGE) / 2);
    fill(pageLeft, spread * 2);
    fill(pageRight, spread * 2 + 1);
    gsap.set([pageLeft, pageRight], { autoAlpha: 1 });
    coverOnTable = false;
    gsap.set(cover, { x: 0, y: 0, scale: 1, rotationY: -180, autoAlpha: 0 });
    setTurnable(true);
  }
  updateNav();
}

coverBtn.addEventListener('click', () => openGuide(0));
nextBtn.addEventListener('click', () => turnPage(1));
prevBtn.addEventListener('click', () => turnPage(-1));
[[nextBtn, 1], [prevBtn, -1]].forEach(([btn, dir]) => {
  btn.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') peekStart(dir); });
  btn.addEventListener('pointerleave', () => { if (peek.dir === dir) peekEnd(); });
});
closeBtn.addEventListener('click', closeGuide);
// A click anywhere off the open book closes it. Tested by position, not target, so a click on a
// disabled turn button (first or last page) still counts as on the book. The header, page count
// and Close keep their own clicks. (The strip handles its own taps.)
window.addEventListener('click', (e) => {
  if (!guideOpen || guideBusy || guideKind !== 'book' || !book.classList.contains('is-open')) return;
  if (e.target.closest('.guide-nav, .g-close, .chrome')) return;
  const r = book.getBoundingClientRect();
  if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) return;
  closeGuide();
});
window.addEventListener('keydown', (e) => {
  if (!guideOpen) return;
  if (e.key === 'Escape') closeGuide();
  else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    const dir = e.key === 'ArrowRight' ? 1 : -1;
    if (guideKind === 'strip') { if (strip.live) stripTo(strip.at + dir); }
    else turnPage(dir);
  }
});

// ================================================================ "Play" (LANDING 1)
// On a mouse or trackpad "Play" stands in for the cursor and trails it; on touch it rests in the centre.
const playHome = { x: 0, y: 0 };
const follow = { on: false, seen: false };
const pointer = { x: 0, y: 0 };
gsap.set(playEl, { xPercent: -50, yPercent: -50 });
gsap.set(playWord, { yPercent: 130 });
const quickX = gsap.quickTo(playEl, 'x', { duration: 0.55, ease: 'power3.out' });
const playY = gsap.quickTo(playEl, 'y', { duration: 0.55, ease: 'power3.out' });
// The word is centred on the pointer, but kept 20 px inside the window so the longer
// "Ask the Universe something" never runs off the side.
const playX = (x) => {
  const half = playEl.offsetWidth / 2;
  quickX(Math.min(Math.max(x, 20 + half), viewW() - 20 - half));
};
window.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
  pointer.x = e.clientX;
  pointer.y = e.clientY;
  follow.seen = true;
  if (follow.on) {
    playX(pointer.x);
    playY(pointer.y);
  }
});

// What the cursor word says: "Play" on LANDING 1, then the question from the moment the 11:11
// starts to leave until the pattern starts.
let cursorWord = 'play';
const cursorText = () => (cursorWord === 'question' ? T.question : T.play);

// Where the question shows when it doesn't follow a pointer. On a phone the middle of the screen: the 1s
// and the motto it would sit between have left by then. Elsewhere where "Play" rested.
const questionHome = () => (view.mobile ? { x: viewW() / 2, y: viewH() / 2 } : { x: playHome.x, y: playHome.y });

// Once "Play" has lifted out of its mask, "Ask the Universe something" rises into the same mask,
// the way "Play" came in, and carries on following the pointer (on touch it stays where "Play" rested).
// In Difference mode it reads black on white and stays legible over the pattern.
function showQuestion() {
  cursorWord = 'question';
  playWord.textContent = cursorText();
  playEl.classList.add('is-question');
  // On a phone "Play" was never shown: the question is the first word to appear here.
  gsap.set(playEl, { autoAlpha: 1 });
  const home = questionHome();
  if (!follow.on) gsap.set(playEl, home);
  // Re-clamp to the wider word so it doesn't open off the side of the window.
  playX(follow.on && follow.seen ? pointer.x : home.x);
  return gsap.fromTo(playWord, { yPercent: 130 }, { yPercent: 0, duration: 1.1, ease: 'power4.out' });
}

// As the pattern starts the question lifts out and the real cursor comes back.
function hideQuestion() {
  if (cursorWord !== 'question') return;
  cursorWord = 'done';
  gsap.to(playWord, {
    yPercent: -130,
    overwrite: true, // it may still be rising in
    duration: 0.6,
    ease: 'power3.in',
    onComplete: () => {
      follow.on = false;
      document.body.classList.remove('is-playing');
      gsap.set(playEl, { autoAlpha: 0 });
      playEl.classList.remove('is-question');
    },
  });
}

// On a touch phone the invitation ends "Press anywhere to begin.", so "Play" is not shown.
const playShows = () => finePointer || !view.mobile;
let playUp = false; // "Play" has risen in (LANDING 1)

function showPlay() {
  playUp = true;
  const start = finePointer && follow.seen ? pointer : playHome;
  gsap.set(playEl, { x: start.x, y: start.y, autoAlpha: playShows() ? 1 : 0 });
  return gsap.to(playWord, { yPercent: 0, duration: 1.1, ease: 'power4.out' });
}

// The layout changed (a phone turned, a window resized across the breakpoint) while "Play" is up.
function refreshCursorWord() {
  if (playUp && cursorWord === 'play' && !playHit.hidden) gsap.set(playEl, { autoAlpha: playShows() ? 1 : 0 });
}

function enablePlay() {
  playHit.hidden = false;
  if (finePointer) {
    follow.on = true;
    // Catch up with a pointer that moved while "Play" was rising in.
    if (follow.seen) {
      playX(pointer.x);
      playY(pointer.y);
    }
    document.body.classList.add('is-playing');
  }
}

// ================================================================ Sequence
let phase = 'intro'; // intro | landing1 | landing2 | pattern
let titleSplit = null;
let mottoSplit = null;

function introTimeline() {
  const now = new Date();
  const h0 = now.getHours();
  const m0 = now.getMinutes();
  // Each half takes the short way forward to 11: e.g. 20 → 23 → 00 → 11, and 45 → 59 → 00 → 11.
  const dh = (11 - h0 + 24) % 24;
  const dm = (11 - m0 + 60) % 60;
  time.h = h0;
  time.m = m0;
  renderClock();
  clockMode = 'intro';
  layoutClock();

  const tl = gsap.timeline();

  // INTRO: type rises into place.
  tl.from([chrome.querySelector('.brand'), chrome.querySelector('.lang')],
    { autoAlpha: 0, y: -10, duration: 0.9, ease: 'power3.out', stagger: 0.08 }, 0.1)
    .from(slots.map((s) => s.reel), { y: PITCH, duration: 1.4, ease: 'power4.out', stagger: 0.09 }, 0)
    .from(dots, { scale: 0, transformOrigin: '50% 50%', duration: 0.8, ease: 'back.out(1.7)', stagger: 0.1 }, 0.35);

  // After a beat, fast-forward to 11:11.
  const rollTime = (steps) => (reducedMotion ? 0.01 : gsap.utils.clamp(0.9, 3.2, 0.5 + steps * 0.1));
  tl.addLabel('count', '+=1.1');
  if (dh > 0) tl.to(time, { h: h0 + dh, duration: rollTime(dh), ease: 'power2.inOut', onUpdate: renderClock }, 'count');
  if (dm > 0) tl.to(time, { m: m0 + dm, duration: rollTime(dm), ease: 'power2.inOut', onUpdate: renderClock }, 'count');

  // → LANDING 1: the room turns white, the 1s settle above the title, the title and the invitation rise in.
  tl.addLabel('landing', '+=0.7')
    .add(() => {
      phase = 'landing1';
      // The target depends on the window size at this moment.
      flyClock(landing1Layout().clock, 1.6, 'landing1');
    }, 'landing')
    .to('body', { backgroundColor: '#ffffff', duration: 1.3, ease: 'power2.inOut' }, 'landing')
    .to([clockEl, chrome], { color: '#000', duration: 1.3, ease: 'power2.inOut' }, 'landing')
    .set(title, { autoAlpha: 1 }, 'landing+=0.6')
    .to(titleSplit.chars, { yPercent: 0, duration: 1.3, ease: 'power4.out', stagger: 0.04 }, 'landing+=0.6')
    .set(lede, { autoAlpha: 1 }, 'landing+=1.2');
  ledeTo(tl, 0, 'landing+=1.2', { duration: 1.1, ease: 'power4.out', each: 0.09 })
    // "Play" rises in with the invitation and starts following the pointer; a click plays (play()).
    .add(showPlay, 'landing+=1.9')
    .addLabel('read', 'landing+=2.3')
    .add(enablePlay, 'read');
  return tl;
}

// Each card already sits in its slot; they rise in one by one. Used for the first deal and again
// when the guide closes.
function dealCards({ stagger = 0.12, duration = 0.8 } = {}) {
  const els = cards.map((c) => c.el);
  return gsap.fromTo(els,
    { x: 0, y: 24, scale: 1, rotation: 0, autoAlpha: 0 },
    { y: 0, autoAlpha: 1, duration, ease: 'power3.out', stagger, immediateRender: false });
}

function dealTimeline() {
  gsap.set(cards.map((c) => c.el), { x: 0, y: 24, scale: 1, rotation: 0, autoAlpha: 0 });
  // The cards appear one by one, then the guide card joins them. The leaf stays put on the table (it
  // follows the layout: layoutTable); its face rises in, 24 stage px, in the leaf's own units.
  const tl = gsap.timeline({ onComplete: () => setTableLive(true) });
  tl.add(dealCards())
    .set(cover, { autoAlpha: 1 }, '-=0.68')
    .fromTo(coverBtn, { autoAlpha: 0, y: () => 24 / coverTable().scale }, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out' }, '<');
  return tl;
}

// LANDING 1 → LANDING 2 → pattern. "Play", the title and the invitation lift away, the 1s shrink
// into the corner and the motto rises in; after a beat to read, the motto and the 1s lift out of
// their masks and the pattern takes over.
function play() {
  if (playHit.hidden) return;
  playHit.hidden = true;
  phase = 'landing2';

  // Each motto line exits letter by letter from its end, up out of its own line mask, then the
  // 1s roll up out of their slots, last digit first.
  const mottoRows = [0, 1].map((k) => [...motto.children].flatMap((el) => {
    const line = el.querySelectorAll('.m-line')[k];
    return line ? [...line.querySelectorAll('.m-char')] : [];
  }));
  const exitChars = { yPercent: -140, duration: 0.5, ease: 'power3.in', stagger: { each: 0.015, from: 'end' } };

  gsap.timeline()
    // "Play" lifts out of its mask; the question rises into it as the 11:11 leaves (clockOut) and
    // keeps following the pointer.
    .to(playWord, { yPercent: -130, duration: 0.6, ease: 'power3.in' }, 0)
    .to(titleSplit.chars, { yPercent: -105, duration: 0.8, ease: 'power3.in', stagger: 0.025 }, 0)
    .add(ledeTo(gsap.timeline(), -105, 0, { duration: 0.6, ease: 'power3.in', each: 0.05 }), 0)
    .add(() => flyClock(landing2Layout().clock, 1.5, 'landing2'), 0.35)
    .set([title, lede], { autoAlpha: 0 }, 1.1)
    .set(motto, { autoAlpha: 1 }, 1.1)
    .to(mottoSplit.lines, { yPercent: 0, duration: 0.9, ease: 'power4.out', stagger: 0.08 }, 1.1)
    // LANDING 2 → pattern, on its own after a beat to read the motto.
    .addLabel('exit', reducedMotion ? '+=0' : '+=0.6')
    .to(mottoRows[0], exitChars, 'exit')
    .to(mottoRows[1], exitChars, 'exit+=0.25')
    .addLabel('clockOut', 'exit+=0.45')
    .add(showQuestion, 'clockOut+=0.3')
    // Each reel's second glyph (the next digit, a PITCH below) would roll into the slot: hide it first.
    .set(slots.map((s) => s.glyphs[1]), { autoAlpha: 0 }, 'clockOut')
    .to(slots.map((s) => s.reel).reverse(), { y: -PITCH, duration: 0.5, ease: 'power3.in', stagger: 0.05 }, 'clockOut')
    .to([...dots].reverse(), { scale: 0, transformOrigin: '50% 50%', duration: 0.35, ease: 'power2.in', stagger: 0.05 }, 'clockOut+=0.05')
    .add(() => {
      clockMode = 'gone';
      gsap.set([motto, clockEl], { autoAlpha: 0 });
    }, 'clockOut+=0.7')
    // The question lifts out the way "Play" did, just before the pattern starts.
    .add(hideQuestion, 'clockOut+=2.3')
    // A slight beat after the question starts lifting out, then the grey and the pattern.
    .add(release, 'clockOut+=2.6');
}

// Seconds after the fan-out starts that act 2 takes over: early, while the column still scrolls.
const CUT_AT = 1;
// The act 2 camera's starting zoom (it zooms out from here to finalZoom()).
const ACT2_ZOOM = 1.8;
// The pattern's resting scale behind the cards (1 = Figma frame 4); below 1 the field is zoomed out.
const FINAL_ZOOM = 1;
// On a phone the pattern settles closer in (the desktop pattern is fitted to the narrow screen, so at
// FINAL_ZOOM it would read as a fine texture). The guide zooms out from there by the same ratio as on desktop.
const MOBILE_FINAL_ZOOM = 1.5;
const finalZoom = () => (view.mobile ? MOBILE_FINAL_ZOOM : FINAL_ZOOM);
const guideZoom = () => finalZoom() * 0.75;
// Act 1's zoom: 1 on desktop (the title as in Figma); on a narrow screen the title is fitted between the margins.
const act1Zoom = () => Math.min(1, (viewW() - 2 * GRID.margin) / (TITLE.w * COLUMN.scale * view.ps));
const TITLE_LETTERS = 12;
// How far the titles delete during act 2's turn: 1 keeps the "E" on screen, 0 clears the field for a beat.
const ERASE_TO = 4;

// LANDING 2 → pattern: the room turns grey, the pattern builds.
function release() {
  phase = 'pattern';
  const [intro, column, turned] = pairs;
  const zoom1 = act1Zoom();
  pattern.zoom = zoom1;

  const tl = gsap.timeline();
  tl.addLabel('p', 0)
    .to('body', { backgroundColor: GREY, duration: 0.8, ease: 'power2.inOut' }, 'p')
    .to(chrome, { color: INK, duration: 1, ease: 'power2.inOut' }, 'p')
    .add(() => {
      // White in Difference over grey = INK: the swap is invisible, but from here on the chrome reads over the pattern.
      chrome.classList.add('is-difference');
      gsap.set(canvas, { autoAlpha: 1 });
      pattern.active = true;
    }, 'p+=0.8')
    .fromTo(chrome.querySelector('.tag-landing'), { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out' }, 'p+=0.8')
    // ACT 1. "Eleven Wishes" types in, then a beat (1.3 s) to read it.
    .to(intro, { letters: INTRO_LETTERS, duration: 0.9, ease: `steps(${INTRO_LETTERS})` }, 'p+=0.8')
    // Its rows fan out into a column, which scrolls down as it grows. Both run past the handoff on
    // easing-out curves, so act 1 never stops dead: the fan-out settles as act 2 takes over.
    .addLabel('fan', 'p+=2.8')
    .to(intro, { spread: 1, duration: 1.6, ease: 'power2.out' }, 'fan')
    .to(intro, { drift: COLUMN.gap * 3, duration: 2.4, ease: 'power2.out' }, 'fan')
    // HANDOFF to act 2, with no cut. The act 2 camera starts turned to a diagonal and zoomed in, and
    // "Eleven Wishes" is given the inverse of that (turned back 90°, scaled by 1 / 1.8), so it doesn't
    // move on screen. From there it rides the act 2 camera, turning and zooming out with the field,
    // while it speeds up along its rows and streams out the bottom as the act 2 sets slide in.
    .addLabel('cut', `fan+=${CUT_AT}`)
    .set(pattern, { zoom: ACT2_ZOOM, rot: -90, lateral: 1, drift: 0 }, 'cut')
    .set(intro, { rot: 90, scale: zoom1 / ACT2_ZOOM }, 'cut')
    .to(intro.shift, { 0: 3600, duration: 1.5, ease: 'power2.in' }, 'cut')
    .set(intro, { a: 0 }, 'cut+=1.5')
    .addLabel('act2', 'cut');
  // The sets slide in along their rows one after another, so the field builds up layer by layer: the
  // column from below, its mirror image from above, then the turned pair from either side. Meanwhile
  // the field turns level and zooms out.
  [[column, 0, 3000], [column, 1, -3000], [turned, 0, 3000], [turned, 1, -3000]].forEach(([pair, side, from], i) => {
    tl.fromTo(pair.shift, { [side]: from }, { [side]: 0, duration: 1.8, ease: 'power2.out', immediateRender: false}, `act2+=${i * 0.055}`);
  });
  // The turn eases in gently from the handoff, then spends its last stretch slowly settling to level
  // (power3.out run through sine.in: a soft start, about 90% turned by 70% of the way, then a long tail).
  const turnOut = gsap.parseEase('power4.out');
  const turnIn = gsap.parseEase('sine.in');
  tl.to(pattern, { rot: 0, duration: 2.6, ease: (t) => turnOut(turnIn(t)) }, 'act2')
    .to(pattern, { zoom: () => finalZoom(), duration: 2, ease: 'power1.inOut' }, 'act2')
    .addLabel('settled'); // every set has slid in and the field is level
  // While the field turns, every title deletes itself a letter at a time, down to the first letter
  // (ERASE_TO), then types itself back out, both inside the 2.4 s turn.
  const erase = TITLE_LETTERS - ERASE_TO;
  // The cards are dealt as the pattern settles.
  tl.add(dealTimeline(), 'act2+=2');
  // The drift picks up while the field is still turning and zooming, so the turn hands straight over to
  // the drift: by the time the field is level it is already about halfway to cruising speed, and the
  // motion never comes to a stop in between.
  if (!reducedMotion) tl.to(pattern, { speed: 22, duration: 2.6, ease: 'sine.inOut' }, 'act2+=0.8');
  return tl;
}

playHit.addEventListener('click', play);
// Keyboard: Enter or Space plays from LANDING 1 wherever the focus is.
window.addEventListener('keydown', (e) => {
  if (phase === 'landing1' && !playHit.hidden && (e.key === 'Enter' || e.key === ' ') && e.target === document.body) {
    e.preventDefault();
    play();
  }
});

// ================================================================ Boot
async function boot() {
  fit();
  window.addEventListener('resize', fit);
  const fonts = Promise.all([
    document.fonts.load(`${FONT_SIZE}px "Quarz Tall"`, '0123456789'),
    document.fonts.load('18px "PP Neue Montreal"'),
  ]);
  const fontsLate = await Promise.race([fonts.then(() => false), new Promise((r) => setTimeout(r, 2500, true))]);
  // On a slow connection (a phone) the page starts before Neue Montreal arrives, and the cards' lines
  // were fitted in the fallback font: Neue Montreal is wider, and the fixed lines ran off the card's
  // right edge. Fit them again once it is in.
  // The invitation's lines too (a fresh split keeps its place in any timeline: see splitLede).
  if (fontsLate) fonts.then(() => {
    rerenderCards();
    splitLede();
    layoutLanding();
  });

  // The invitation and the motto hold both languages, stacked; only the current one shows
  // (style.css). Both are split and animated, so the toggle works at any point of the intro.
  motto.innerHTML = LANGS.map((l) => `<span class="l10n" lang="${l}">${ui[l].motto.join('<br />')}</span>`).join('');
  applyLang();

  titleSplit = SplitText.create(title, { type: 'chars', mask: 'chars' });
  ledeReady = true;
  splitLede();
  gsap.set(lede, Object.fromEntries(Array.from({ length: LEDE_LINES }, (_, i) => [`--l${i}`, 105])));
  mottoSplit = SplitText.create([...motto.children], { type: 'lines,chars', mask: 'lines', linesClass: 'm-line', charsClass: 'm-char' });
  gsap.set(titleSplit.chars, { yPercent: 105 });
  gsap.set(mottoSplit.lines, { yPercent: 105 });
  layoutLanding(); // the invitation's height is known once it is split
  gsap.set(document.body, { backgroundColor: NIGHT });
  gsap.set(cards.map((c) => c.el), { autoAlpha: 0 });
  cards.forEach(renderCardText);

  // Dev only: ?debug=pattern&t=2 opens the pattern build paused at t seconds (to review it frame by frame).
  const debug = import.meta.env.DEV && new URLSearchParams(location.search);
  if (debug && debug.get('debug') === 'pattern') {
    root.classList.add('is-ready');
    gsap.set(chrome.querySelector('.brand'), { color: '#000' });
    gsap.set('body', { backgroundColor: '#fff' });
    const tl = release();
    gsap.set([clockEl, colon], { autoAlpha: 0 });
    if (debug.has('t')) tl.seek(Number(debug.get('t')), false).pause();
    window.__tl = tl;
    return;
  }

  const intro = introTimeline();
  root.classList.add('is-ready');

  // A click or key during the clock count does nothing. Once LANDING 1 is up (even while the invitation is
  // still rising in), the rise finishes quickly and "Play" takes over.
  let skipping = false;
  const hurry = (e) => {
    if (e.target.closest?.('.lang, .brand') || !intro.isActive() || skipping) return;
    const t = intro.time();
    const { landing, read } = intro.labels;
    if (t < landing) return; // the clock counts to 11:11 at its own pace
    if (t < read) {
      skipping = true;
      intro.pause();
      gsap.to(intro, {
        time: read,
        duration: 0.5,
        ease: 'power2.out',
        onComplete: () => { skipping = false; },
      });
    }
  };
  window.addEventListener('pointerdown', hurry);
  window.addEventListener('keydown', hurry);
}

// ================================================================ Language toggle
const langButtons = [...document.querySelectorAll('.lang button')];

// Everything outside the cards and the guide pages: the page language, the toggle, labels and short strings.
function applyLang() {
  root.lang = lang;
  langButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
  playWord.textContent = cursorText();
  playHit.setAttribute('aria-label', T.playLabel);
  coverBtn.setAttribute('aria-label', T.openGuide);
  guideNav.setAttribute('aria-label', T.guidePages);
  prevBtn.setAttribute('aria-label', T.prev);
  nextBtn.setAttribute('aria-label', T.next);
  closeBtn.textContent = T.close;
  chrome.querySelector('.lang').setAttribute('aria-label', T.language);
}

// Guide pages on show are re-filled once the book is still.
function refreshGuide() {
  if (!guideOpen) return;
  if (guideBusy) {
    gsap.delayedCall(0.2, refreshGuide);
    return;
  }
  if (guideKind === 'strip') {
    buildStrip();
    updateNav();
    return;
  }
  peekEnd(true);
  fill(pageLeft, spread * 2);
  fill(pageRight, spread * 2 + 1);
}

function setLang(next) {
  if (next === lang) return;
  lang = next;
  T = ui[lang];
  try { localStorage.setItem(LANG_KEY, lang); } catch { /* private mode */ }
  const url = new URL(location.href);
  if (url.searchParams.has('lang')) {
    url.searchParams.set('lang', lang);
    history.replaceState(null, '', url);
  }
  applyLang();
  rerenderCards();
  refreshGuide();
}

langButtons.forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));

// "Baillat Studio" starts the whole thing over, like a refresh (the link's href is the fallback).
brand.addEventListener('click', (e) => {
  e.preventDefault();
  location.reload();
});

boot();
