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
  2. Landing 1  the room turns white, the 1s settle above "Eleven Wishes", the invitation rises in.
  3. Landing 2  after a beat to read, the clock shrinks to the corner, the motto and "Play" (which follows the cursor) come in.
  4. Landing 3  "Ask the Universe something", with a blinking caret; Enter sends the question off.
  5. Pattern  grey background; "Eleven Wishes" tiles into a column, then a turned set tiles out across it.
  6. Cards    eleven cards are dealt from a deck; the tarot guide card slides in.
  7. Guide    the guide card opens into a two-page book, 4 entries a page.
*/

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(pointer: fine)').matches;

const W = 1512;
const H = 982;
const NIGHT = '#0f0f0f';
const GREY = '#bbb8be';
const INK = '#444741';

const $ = (selector) => document.querySelector(selector);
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
const askForm = $('#ask');
const askLine = askForm.querySelector('.ask-line');
const askText = $('#ask-text');
const askCaret = $('#ask-caret');
const askInput = $('#ask-input');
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
const view = { s: 1, ox: 0, oy: 0, dpr: 1 };

function fit() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  view.s = Math.min(w / W, h / H);
  view.ox = (w - W * view.s) / 2;
  view.oy = (h - H * view.s) / 2;
  view.dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(w * view.dpr);
  canvas.height = Math.round(h * view.dpr);
  root.style.setProperty('--s', String(view.s));
  root.style.setProperty('--ox', `${view.ox}px`);
  root.style.setProperty('--oy', `${view.oy}px`);
  root.style.setProperty('--u', String(w / W));
  layoutClock();
  layoutLanding();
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
const SLOT_TOP = 110; // frame y of a slot's top edge (the 6 reaches up to y 125)
const SLOT_BASELINE = 933.7 - SLOT_TOP; // the INTRO baseline, measured from the slot top
const PITCH = 900; // reel spacing: one digit leaves the slot entirely before the next one arrives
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
  inkLeft: 30.45, // the first 1 lines up with the E of "Eleven Wishes"
  offsets: [0, 202.46, 505.34, 707.79],
  inkH: 454.72,
  colonX: 437.77,
  colonW: 43.38,
  titleBaseline: 11.8, // above the bottom margin
  clockGap: 242.99, // title baseline → clock baseline
  ledeX: 930, // its last line sits on the clock's baseline
  ledeW: 477,
};
const L2 = {
  inkLeft: 30.45,
  offsets: [0, 82.61, 206.19, 288.79],
  top: 78, // ink top of the 1s, 20 below the header
  inkH: 185.53,
  colonX: 196.64,
  colonW: 17.7,
  mottoX: 517,
  mottoDy: 2.77, // motto box top, below the 1s' ink top
};
const NM = { ascent: 0.958, descent: 0.242 }; // PP Neue Montreal: baseline at 0.858 em in a line-height 1 box
const GRID = { margin: 20, gutter: 20, columns: 8 };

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
  const vw = window.innerWidth;
  const vh = window.innerHeight;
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
  const baseline = vh - margin;
  const digitH = inkHeight(tall) * k;
  const colonH = COLON_INTRO.h * (inkHeight(tall) / inkHeight(TALL_FIGMA));
  return {
    tall,
    slots: INTRO_REL.map((dx) => ({ x: left + dx * k, y: baseline - SLOT_BASELINE * k, scale: k })),
    colon: { x: left + COLON_REL_X * k, y: baseline - COLON_CENTRE * digitH - (colonH * k) / 2, scale: k, height: colonH },
  };
}

// A landing clock: ink left of the first 1, baseline, digit scale; TALL shortens the digits when the room is short.
function clockAt({ left, baseline, scale, offsets, colonX, colonScale, tall = TALL_FIGMA }) {
  const digitH = inkHeight(tall) * scale;
  const colonH = COLON_INTRO.h * (inkHeight(tall) / DIGIT);
  return {
    tall,
    slots: offsets.map((dx) => ({ x: left + dx, y: baseline - SLOT_BASELINE * scale, scale })),
    colon: { x: colonX, y: baseline - COLON_LANDING * digitH - (colonH * colonScale) / 2, scale: colonScale, height: colonH },
  };
}

// LANDING 1: "Eleven Wishes" across the bottom, the 1s above it, the invitation to their right.
function landing1Layout() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const { margin } = GRID;
  // Narrow the whole frame only if even the shortest digits cannot fit between the header and the title.
  const u = Math.min(vw / W, (vh - margin - HEADER_CLEAR - 20) / (L1.titleBaseline + L1.clockGap + (inkHeight(100) * L1.inkH) / DIGIT));
  const ox = (vw - W * u) / 2;
  const titleBaseline = vh - margin - L1.titleBaseline * u;
  const baseline = titleBaseline - L1.clockGap * u;
  const scale = (L1.inkH / DIGIT) * u;
  const room = baseline - HEADER_CLEAR - 20;
  let tall = TALL_FIGMA;
  if (DIGIT * scale > room) tall = gsap.utils.clamp(100, TALL_FIGMA, 100 + (room / scale / UNIT - 635) / 6.35);
  const titleSize = 237.16 * u;
  const ledeLeft = ox + L1.ledeX * u;
  return {
    clock: clockAt({
      left: ox + L1.inkLeft * u,
      baseline,
      scale,
      offsets: L1.offsets.map((d) => d * u),
      colonX: ox + L1.colonX * u,
      colonScale: (L1.colonW / 80.84) * u,
      tall,
    }),
    title: { size: titleSize, top: titleBaseline - (NM.ascent - (NM.ascent + NM.descent - 1) / 2) * titleSize },
    lede: { left: ledeLeft, width: Math.max(220, Math.min(L1.ledeW, vw - margin - ledeLeft)), bottom: baseline },
  };
}

// LANDING 2: the 1s small in the top left corner, the motto beside them; "Play" follows the pointer.
function landing2Layout() {
  const u = window.innerWidth / W;
  const scale = (L2.inkH / DIGIT) * u;
  return {
    clock: clockAt({
      left: L2.inkLeft * u,
      baseline: L2.top + L2.inkH * u,
      scale,
      offsets: L2.offsets.map((d) => d * u),
      colonX: L2.colonX * u,
      colonScale: (L2.colonW / 80.84) * u,
    }),
    motto: { left: L2.mottoX * u, top: L2.top + L2.mottoDy * u },
    // Where "Play" rests before the pointer moves (and on touch): the Figma box centre
    play: { x: window.innerWidth / 2 + 16.6 * u, y: window.innerHeight / 2 + 73.1 * u },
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
  lede.style.left = `${l1.lede.left}px`;
  lede.style.width = `${l1.lede.width}px`;
  lede.style.top = `${l1.lede.bottom - lede.offsetHeight}px`;
  const l2 = landing2Layout();
  motto.style.left = `${l2.motto.left}px`;
  motto.style.top = `${l2.motto.top}px`;
  playHome.x = l2.play.x;
  playHome.y = l2.play.y;
  if (!follow.on) gsap.set(playEl, playHome);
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
// centre line, plus the same pair turned 90°. It is built in that order:
//   1. the title types in, then a beat;
//   2. the rows fan out from behind it, up and down (the column);
//   3. the column opens like a book into itself and its mirror image, and at the same time
//   4. the same pair, already turned 90°, opens from the middle towards the top and bottom.
const letterPaths = titleLetters.map((d) => new Path2D(d));
const titlePaths = letterPaths.map((_, i) => {
  const path = new Path2D();
  for (let k = 0; k <= i; k++) path.addPath(letterPaths[k]);
  return path;
});
const TITLE = { w: 807.56, h: 429.54 };

const pattern = {
  active: false,
  letters: 0, // 0–12, how much of the title is drawn
  drift: 0, // px the rows have slid along their set
  speed: 0, // drift speed, px/s
  zoom: 1, // whole pattern scale around the stage centre (the guide makes it denser)
  lateral: 0, // 0–1, extra copies beside each set, so the pattern fills the screen when zoomed out
};

const CENTRE = { x: W / 2, y: H / 2 };
const COLUMN = { scale: 1.157, gap: 238.4, open: 434.8 }; // open: centre → x 1190.8, the right column in Figma
const ROWS = 10;
const LATERAL = 1818; // the width a column and its mirror cover together
const LATERALS = [0, -1, 1];
const pairs = [
  // The column that is built step by step: spread (rows), mirror (its mirror image), open (book opening).
  { a: 1, rot: 0, spread: 0, mirror: 0, open: 0 },
  // The same pair turned 90°: its rows already span the screen, it opens towards the top and bottom.
  { a: 0, rot: 90, spread: 1, mirror: 0, open: 0 },
];

// All 2 × ROWS + 1 rows start stacked on the title (an odd count, so in Difference mode the stack
// reads as one title) and fan out together: row k sits at k × gap × spread.

function drawColumn(pair, path) {
  const w = TITLE.w * COLUMN.scale;
  const h = TITLE.h * COLUMN.scale;
  const slide = ((pattern.drift % COLUMN.gap) + COLUMN.gap) % COLUMN.gap;
  const sides = pair.mirror > 0 ? [1, -1] : [1];
  for (const side of sides) {
    ctx.save();
    ctx.scale(side, 1); // the mirror image, about the vertical centre line
    for (const lat of LATERALS) {
      const latAlpha = lat === 0 ? 1 : pattern.lateral;
      if (latAlpha <= 0) continue;
      const alpha = pair.a * latAlpha * (side === 1 ? 1 : pair.mirror);
      if (alpha <= 0) continue;
      ctx.globalAlpha = alpha;
      for (let k = -ROWS; k <= ROWS; k++) {
        ctx.save();
        ctx.translate(pair.open * COLUMN.open + lat * LATERAL - w / 2, k * COLUMN.gap * pair.spread + slide - h / 2);
        ctx.scale(COLUMN.scale, COLUMN.scale);
        ctx.fill(path);
        ctx.restore();
      }
    }
    ctx.restore();
  }
}

function drawPattern() {
  const { s, ox, oy, dpr } = view;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.fillStyle = GREY;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (pattern.letters <= 0) return;

  ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy);
  ctx.translate(CENTRE.x, CENTRE.y);
  ctx.scale(pattern.zoom, pattern.zoom);
  ctx.globalCompositeOperation = 'difference';
  ctx.fillStyle = '#fff';
  const path = titlePaths[Math.min(12, Math.ceil(pattern.letters)) - 1];
  for (const pair of pairs) {
    if (pair.a <= 0) continue;
    ctx.save();
    ctx.rotate((pair.rot * Math.PI) / 180);
    drawColumn(pair, path);
    ctx.restore();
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
const SLOTS = [4, 3, 4].flatMap((n, row) => {
  const left = (W - (n * CARD_W + (n - 1) * CARD_GAP)) / 2;
  return Array.from({ length: n }, (_, col) => [left + col * (CARD_W + CARD_GAP), MARGIN + row * (CARD_H + CARD_GAP)]);
});
const DECK = { x: (W - CARD_W) / 2, y: (H - CARD_H) / 2 }; // the deck sits in the centre of the frame
const DECK_TILT = [-3, 2, -1.5, 3.5, -2.5, 1, -4, 2.5, -1, 3, -2];
const ECHO_OFFSETS = [26.9, -26.9, 53.8, -53.8, 80.7];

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

root.style.setProperty('--card-scale', String(CARD_H / 325));

const cards = wishes.map((wish, i) => {
  const el = document.createElement('div');
  el.className = 'card';
  el.style.left = `${SLOTS[i][0]}px`;
  el.style.top = `${SLOTS[i][1]}px`;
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
  const face = el.querySelector('.face-wish');
  return {
    el,
    wish,
    index: i,
    state: 'idle', // idle → image ⇄ quote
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
  fit('--wish-size', card.title, card.title.parentElement, 34, 18);
  fit('--quote-size', card.quote, card.quote.parentElement, QUOTE_SIZE, 12);
  card.titleLines = splitLines(card.title);
  card.quoteLines = splitLines(card.quote);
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
const readTime = (text) => 2.5 + text.length * 0.04;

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

// idle → (main text → quote + "Read more" → photo) → image ⇄ quote
function revealCard(card) {
  if (card.busy || !tableEl.classList.contains('is-live')) return;
  card.busy = true;
  const tl = gsap.timeline({
    onComplete: () => {
      card.busy = false;
      if (card.langPending) {
        card.langPending = false;
        renderCardText(card);
      }
    },
  });

  if (card.state === 'image') {
    tl.to(card.flip, { rotationY: 180, duration: 0.8, ease: 'power3.inOut' });
    showMore(card, tl, '-=0.2');
    card.state = 'quote';
    return;
  }
  if (card.state === 'quote') {
    hideMore(card, tl, 0);
    flipToImage(card, tl, 0.1);
    card.state = 'image';
    return;
  }

  const { quote } = copyOf(card.wish);
  const { titleLines, quoteLines } = card; // split ahead of time, in renderCardText
  const quoteBox = card.quote.parentElement;
  gsap.set(quoteBox, { autoAlpha: 0 });
  gsap.set(quoteLines, { yPercent: 110 });

  // 1. Figma states Flip 1 → Wish → Echo 1–3: the main text, echoed.
  tl.to(card.flip, { rotationY: 180, duration: 0.9, ease: 'power3.inOut' })
    .fromTo(card.echoes,
      { y: 0, autoAlpha: 0 },
      { y: (i) => ECHO_OFFSETS[i], autoAlpha: 1, duration: 1, ease: 'power3.out', stagger: 0.07 },
      '+=0.35')
    .to(card.echoes, { y: 0, autoAlpha: 0, duration: 0.6, ease: 'power3.in', stagger: { each: 0.05, from: 'end' } }, '+=0.9')
    // 2. The main text rises out; only then does the quote rise in, with "Read more".
    .to(titleLines, { yPercent: -110, duration: 0.6, ease: 'power3.in', stagger: 0.05 }, '+=0.6')
    .set(card.title.parentElement, { autoAlpha: 0 })
    .set(quoteBox, { autoAlpha: 1 })
    .to(quoteLines, { yPercent: 0, duration: 0.8, ease: 'power3.out', stagger: 0.07 }, '+=0.1');
  showMore(card, tl, '-=0.35');
  // 3. A pause to read, then the photo.
  hideMore(card, tl, `+=${readTime(quote)}`);
  flipToImage(card, tl, '+=0.05');

  card.state = 'image';
  card.el.classList.add('is-revealed');
  card.hit.setAttribute('aria-label', `${T.card(card.index + 1)}: ${copyOf(card.wish).title}. ${quote}`);
}

cards.forEach((card) => {
  card.hit.addEventListener('click', () => revealCard(card));
  card.more.addEventListener('click', () => openGuide(card.index));
});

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
    c.more.tabIndex = live && c.state === 'quote' && !c.busy ? 0 : -1;
  });
  coverBtn.tabIndex = live ? 0 : -1;
  if (live) scheduleNudge();
  else stopNudges();
}

// ================================================================ Tarot guide book
// The cover leaf sits on the right page (x 758 in the frame). On the table it is the small card at
// 1325, 729 (scale 166 / 544); closed in the centre it is at x 484 (frame "LANDING", guide).
const COVER_TABLE = { x: 1325 - 758, y: 729 - 133, scale: 165.65 / 544 };
const COVER_CENTRE = { x: 484 - 758, y: 0, scale: 1 };
const PER_PAGE = 4;
const pages = Math.ceil(wishes.length / PER_PAGE) % 2 ? Math.ceil(wishes.length / PER_PAGE) + 1 : Math.ceil(wishes.length / PER_PAGE);
const spreads = pages / 2;
let spread = 0;
let guideOpen = false;
let guideBusy = false;

function sheetHTML(page) {
  const entries = wishes.slice(page * PER_PAGE, page * PER_PAGE + PER_PAGE);
  return `<div class="sheet">
    <img class="sheet-art" src="/assets/cards/guide-page.svg" alt="" />
    <div class="entries">
    ${entries.map((w, j) => {
      const n = page * PER_PAGE + j + 1;
      const c = copyOf(w);
      return `<article class="entry" data-card="${n - 1}">
        <span class="entry-num">${n}</span>
        <span class="entry-side">
          <h3 class="entry-title">${c.title}</h3>
          <span class="entry-thumb"><img src="${w.photo}" alt="" loading="lazy" /></span>
        </span>
        <p class="entry-text">${c.text}</p>
      </article>`;
    }).join('')}
    </div>
  </div>`;
}
const fill = (el, page) => { el.innerHTML = page < pages ? sheetHTML(page) : ''; };
const entriesOf = (el) => [...el.querySelectorAll('.entry')];

function updateNav() {
  countEl.textContent = `${spread * 2 + 1}–${spread * 2 + 2} / ${pages}`;
  prevBtn.disabled = spread === 0;
  nextBtn.disabled = spread === spreads - 1;
}

gsap.set(cover, { ...COVER_TABLE });
gsap.set(turner, { rotationY: 0 });

// Opens on the spread holding card `index` (from a card's "Read more"), or on the first one.
function openGuide(index = 0) {
  if (guideOpen || guideBusy) return;
  guideOpen = true;
  guideBusy = true;
  spread = Math.floor(Math.floor(index / PER_PAGE) / 2);
  setTableLive(false);
  fill(coverBack, spread * 2);
  fill(pageRight, spread * 2 + 1);
  const rightEntries = entriesOf(pageRight);
  gsap.set(rightEntries, { autoAlpha: 0, y: 14 });

  const tl = gsap.timeline({
    onComplete: () => {
      guideBusy = false;
      fill(pageLeft, spread * 2);
      gsap.set(pageLeft, { autoAlpha: 1 });
      gsap.set(cover, { autoAlpha: 0 });
      nextBtn.focus({ preventScroll: true });
    },
  });
  tl.to(cards.map((c) => c.el), { y: 60, autoAlpha: 0, duration: 0.6, ease: 'power2.in', stagger: { each: 0.03, from: 'random' } }, 0)
    .to(pattern, { lateral: 1, duration: 1.4, ease: 'power2.inOut' }, 0)
    .to(pattern, { zoom: 0.6, duration: 2, ease: 'power3.inOut' }, 0)
    .to(cover, { ...COVER_CENTRE, duration: 1.1, ease: 'power3.inOut' }, 0.2)
    .to(cover, { x: 0, duration: 0.8, ease: 'power3.inOut' }, '+=0.25')
    .set(pageRight, { autoAlpha: 1 })
    .to(cover, { rotationY: -180, duration: 1.3, ease: 'power2.inOut' })
    .to(rightEntries, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.07 }, '-=0.6')
    .add(() => {
      updateNav();
      guideNav.hidden = false;
      closeBtn.hidden = false;
    }, '-=0.4')
    .fromTo([guideNav, closeBtn], { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power3.out' }, '<');
}

function turnPage(dir) {
  if (!guideOpen || guideBusy) return;
  const target = spread + dir;
  if (target < 0 || target >= spreads) return;
  guideBusy = true;
  const tl = gsap.timeline({ onComplete: () => { guideBusy = false; } });

  // Forward: the right page lifts and turns over onto the left; the next spread lies beneath it.
  // Back: the left page turns back over onto the right.
  const forward = dir > 0;
  fill(turnerFront, forward ? spread * 2 + 1 : target * 2 + 1);
  fill(turnerBack, forward ? target * 2 : spread * 2);
  const under = forward ? pageRight : pageLeft;
  fill(under, forward ? target * 2 + 1 : target * 2);
  gsap.set(turner, { rotationY: forward ? 0 : -180, autoAlpha: 1 });
  const incoming = entriesOf(under);
  tl.to(turner, { rotationY: forward ? -180 : 0, duration: 1.1, ease: 'power2.inOut' })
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

function closeGuide() {
  if (!guideOpen || guideBusy) return;
  guideBusy = true;
  fill(coverBack, spread * 2);
  const tl = gsap.timeline({
    onComplete: () => {
      guideBusy = false;
      guideOpen = false;
      guideNav.hidden = true;
      closeBtn.hidden = true;
      setTableLive(true);
      coverBtn.focus({ preventScroll: true });
    },
  });
  tl.to([guideNav, closeBtn], { autoAlpha: 0, y: 10, duration: 0.3, ease: 'power2.in' }, 0)
    .set(cover, { autoAlpha: 1, rotationY: -180 }, 0.1)
    .set(pageLeft, { autoAlpha: 0 }, 0.1)
    .to(cover, { rotationY: 0, duration: 1.2, ease: 'power2.inOut' }, 0.1)
    .set(pageRight, { autoAlpha: 0 })
    .to(cover, { ...COVER_CENTRE, duration: 0.7, ease: 'power3.inOut' }, '+=0.1')
    .to(cover, { ...COVER_TABLE, duration: 1, ease: 'power3.inOut' }, '+=0.2')
    .to(pattern, { zoom: 1, lateral: 0, duration: 1.8, ease: 'power3.inOut' }, '<-0.4')
    .to(cards.map((c) => c.el), { y: 0, autoAlpha: 1, duration: 0.8, ease: 'power3.out', stagger: { each: 0.04, from: 'random' } }, '-=0.5');
}

coverBtn.addEventListener('click', () => openGuide(0));
nextBtn.addEventListener('click', () => turnPage(1));
prevBtn.addEventListener('click', () => turnPage(-1));
closeBtn.addEventListener('click', closeGuide);
window.addEventListener('keydown', (e) => {
  if (!guideOpen) return;
  if (e.key === 'Escape') closeGuide();
  else if (e.key === 'ArrowRight') turnPage(1);
  else if (e.key === 'ArrowLeft') turnPage(-1);
});

// ================================================================ "Play" (LANDING 2)
// On a mouse or trackpad "Play" stands in for the cursor and trails it; on touch it rests in the centre.
const playHome = { x: 0, y: 0 };
const follow = { on: false, seen: false };
const pointer = { x: 0, y: 0 };
gsap.set(playEl, { xPercent: -50, yPercent: -50 });
gsap.set(playWord, { yPercent: 130 });
const playX = gsap.quickTo(playEl, 'x', { duration: 0.55, ease: 'power3.out' });
const playY = gsap.quickTo(playEl, 'y', { duration: 0.55, ease: 'power3.out' });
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

function showPlay() {
  const start = finePointer && follow.seen ? pointer : playHome;
  gsap.set(playEl, { x: start.x, y: start.y, autoAlpha: 1 });
  return gsap.to(playWord, { yPercent: 0, duration: 1.1, ease: 'power4.out' });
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
  phase = 'landing2';
}

// ================================================================ The question (LANDING 3)
let question = '';
let askReady = false;

function renderAsk() {
  const value = askInput.value;
  askText.textContent = value || T.ask;
  askText.classList.toggle('is-placeholder', !value);
  // The caret holds still while typing, then blinks again.
  askCaret.style.animation = 'none';
  void askCaret.offsetWidth;
  askCaret.style.animation = '';
}
renderAsk();

askInput.addEventListener('input', renderAsk);
// The visible caret always sits at the end: keep the input's own cursor there too.
askInput.addEventListener('keydown', (e) => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) e.preventDefault();
});
askForm.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!askReady) return;
  const value = askInput.value.trim();
  if (!value) {
    gsap.fromTo(askLine, { x: 0 }, { keyframes: { x: [0, -10, 9, -6, 4, 0] }, duration: 0.5, ease: 'power1.out' });
    return;
  }
  question = value;
  release();
});

// ================================================================ Sequence
let phase = 'intro'; // intro | landing1 | landing2 | ask | pattern
let ledeSplit = null;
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
      tl.timeScale(1); // a click during the intro hurried it; LANDING 1 plays at its own pace
      phase = 'landing1';
      // The target depends on the window size at this moment.
      flyClock(landing1Layout().clock, 1.6, 'landing1');
    }, 'landing')
    .to('body', { backgroundColor: '#ffffff', duration: 1.3, ease: 'power2.inOut' }, 'landing')
    .to([clockEl, chrome], { color: '#000', duration: 1.3, ease: 'power2.inOut' }, 'landing')
    .set(title, { autoAlpha: 1 }, 'landing+=0.6')
    .to(titleSplit.chars, { yPercent: 0, duration: 1.3, ease: 'power4.out', stagger: 0.04 }, 'landing+=0.6')
    .set(lede, { autoAlpha: 1 }, 'landing+=1.2')
    .to(ledeSplit.lines, { yPercent: 0, duration: 1.1, ease: 'power4.out', stagger: 0.09 }, 'landing+=1.2')
    .addLabel('read', 'landing+=2.6');

  // A beat to read, then → LANDING 2: the title and the invitation lift away, the 1s shrink into the corner,
  // the motto and "Play" rise in.
  tl.addLabel('landing2', reducedMotion ? 'read+=2' : 'read+=3.6')
    .to(titleSplit.chars, { yPercent: -105, duration: 0.8, ease: 'power3.in', stagger: 0.025 }, 'landing2')
    .to(ledeSplit.lines, { yPercent: -105, duration: 0.6, ease: 'power3.in', stagger: 0.05 }, 'landing2')
    .add(() => {
      phase = 'landing2';
      flyClock(landing2Layout().clock, 1.5, 'landing2');
    }, 'landing2+=0.35')
    .set(motto, { autoAlpha: 1 }, 'landing2+=1.1')
    .to(mottoSplit.lines, { yPercent: 0, duration: 1.2, ease: 'power4.out', stagger: 0.1 }, 'landing2+=1.1')
    .add(showPlay, 'landing2+=1.5')
    .add(enablePlay, 'landing2+=1.9')
    .set([title, lede], { autoAlpha: 0 });
  return tl;
}

function dealTimeline() {
  const els = cards.map((c) => c.el);
  gsap.set(els, {
    x: (i) => DECK.x - SLOTS[i][0],
    y: (i) => DECK.y - SLOTS[i][1] + 900,
    rotation: (i) => DECK_TILT[i],
  });
  const tl = gsap.timeline({ onComplete: () => setTableLive(true) });
  tl.set(els, { autoAlpha: 1 })
    .to(els, { y: (i) => DECK.y - SLOTS[i][1], duration: 1.1, ease: 'power3.out', stagger: 0.015 })
    .to(els, { x: 0, y: 0, rotation: 0, duration: 1.05, ease: 'power3.inOut', stagger: 0.06 }, 0.55)
    .fromTo(cover, { autoAlpha: 0, x: COVER_TABLE.x + 260, rotation: 6 }, { autoAlpha: 1, x: COVER_TABLE.x, rotation: 0, duration: 1.1, ease: 'power3.out' }, 1.1);
  return tl;
}

// LANDING 2 → LANDING 3: everything but the header clears; the question line comes up with its caret.
function play() {
  if (playHit.hidden) return;
  playHit.hidden = true;
  follow.on = false;
  document.body.classList.remove('is-playing');
  phase = 'ask';
  // Focus now, inside the click: phones only open the keyboard for a focus the user started.
  askInput.disabled = false;
  askInput.focus({ preventScroll: true });

  gsap.timeline()
    .to(playWord, { yPercent: -130, duration: 0.6, ease: 'power3.in' }, 0)
    .to(mottoSplit.lines, { yPercent: -105, duration: 0.6, ease: 'power3.in', stagger: 0.06 }, 0.05)
    .to(slots.map((s) => s.reel), { y: PITCH, duration: 0.8, ease: 'power3.in', stagger: 0.05 }, 0)
    .to(dots, { scale: 0, transformOrigin: '50% 50%', duration: 0.5, ease: 'power2.in', stagger: 0.05 }, 0.15)
    .add(() => { clockMode = 'gone'; }, 0.9)
    .set([playEl, motto], { autoAlpha: 0 }, 0.9)
    .add(() => {
      askForm.classList.add('is-open');
      askReady = true;
      renderAsk();
    }, 0.9)
    .fromTo(askForm, { opacity: 0 }, { opacity: 1, duration: 0.8, ease: 'power2.out' }, 0.9)
    .fromTo(askLine, { y: 16 }, { y: 0, duration: 1, ease: 'power3.out' }, 0.9);
}

// LANDING 3 → pattern: the question floats up and away, the room turns grey, the pattern builds.
function release() {
  askReady = false;
  phase = 'pattern';
  askInput.blur();
  askInput.disabled = true;
  askForm.classList.remove('is-open');
  const words = SplitText.create(askText, { type: 'words', mask: 'words' });
  const [column, turned] = pairs;

  const tl = gsap.timeline();
  // Each word sinks below its baseline, behind its own mask, a word after another.
  tl.to(askCaret, { autoAlpha: 0, duration: 0.2 }, 0)
    .to(words.words, { yPercent: 100, duration: 0.7, ease: 'power3.in', stagger: 0.05 }, 0)
    .set(askForm, { autoAlpha: 0 })
    .addLabel('p', 0.5)
    .to('body', { backgroundColor: GREY, duration: 0.8, ease: 'power2.inOut' }, 'p')
    .to(chrome, { color: INK, duration: 0.8, ease: 'power2.inOut' }, 'p')
    .add(() => {
      // White in Difference over grey = INK: the swap is invisible, but from here on the chrome reads over the pattern.
      chrome.classList.add('is-difference');
      gsap.set(canvas, { autoAlpha: 1 });
      pattern.active = true;
    }, 'p+=0.8')
    .fromTo(chrome.querySelector('.tag-landing'), { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out' }, 'p+=0.8')
    // 1. "Eleven Wishes" types in, then holds for a beat.
    .to(pattern, { letters: 12, duration: 0.7, ease: 'steps(12)' }, 'p+=0.8')
    // 2. The rows fan out from behind it, up and down (frame 3).
    .addLabel('tile', 'p+=2.3')
    .to(column, { spread: 1, duration: 2.2, ease: 'power3.inOut' }, 'tile')
    // 3. The column opens like a book: it slides right while its mirror image slides left.
    // 4. At the same time the turned pair appears across the middle and opens towards the top and bottom.
    .addLabel('open', 'tile') // together with the fan-out
    .to([column, turned], { mirror: 1, duration: 0.5, ease: 'power1.out' }, 'open')
    .to(turned, { a: 1, duration: 0.5, ease: 'power1.out' }, 'open')
    .to([column, turned], { open: 1, duration: 2, ease: 'expo.inOut' }, 'open');
  if (!reducedMotion) tl.to(pattern, { speed: 22, duration: 2.5, ease: 'power1.inOut' }, 'open+=1.2');
  // The cards are dealt as the pattern settles.
  tl.add(dealTimeline(), 'open+=1.4');
}

playHit.addEventListener('click', play);
// Keyboard: Enter or Space plays from LANDING 2 wherever the focus is.
window.addEventListener('keydown', (e) => {
  if (phase === 'landing2' && !playHit.hidden && (e.key === 'Enter' || e.key === ' ') && e.target === document.body) {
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
  await Promise.race([fonts, new Promise((r) => setTimeout(r, 2500))]);

  // The invitation and the motto hold both languages, stacked; only the current one shows
  // (style.css). Both are split and animated, so the toggle works at any point of the intro.
  lede.innerHTML = LANGS.map((l) => `<span class="l10n" lang="${l}">${ui[l].lede}</span>`).join('');
  motto.innerHTML = LANGS.map((l) => `<span class="l10n" lang="${l}">${ui[l].motto.join('<br />')}</span>`).join('');
  applyLang();

  titleSplit = SplitText.create(title, { type: 'chars', mask: 'chars' });
  ledeSplit = SplitText.create([...lede.children], { type: 'lines', mask: 'lines' });
  mottoSplit = SplitText.create([...motto.children], { type: 'lines', mask: 'lines' });
  gsap.set(titleSplit.chars, { yPercent: 105 });
  gsap.set([...ledeSplit.lines, ...mottoSplit.lines], { yPercent: 105 });
  layoutLanding(); // the invitation's height is known once it is split
  gsap.set(document.body, { backgroundColor: NIGHT });
  gsap.set(cards.map((c) => c.el), { autoAlpha: 0 });
  cards.forEach(renderCardText);

  const intro = introTimeline();
  root.classList.add('is-ready');

  // A click or key during the intro speeds it up. Once LANDING 1 is up (even while the invitation is
  // still rising in), it moves on to LANDING 2: the rise finishes quickly, then the transition plays.
  let skipping = false;
  const hurry = (e) => {
    if (e.target === askInput || e.target.closest?.('.lang') || !intro.isActive() || skipping) return;
    const t = intro.time();
    const { landing, read, landing2 } = intro.labels;
    if (t < landing) intro.timeScale(4);
    else if (t >= read && t < landing2) intro.seek('landing2');
    else if (t < read) {
      skipping = true;
      intro.pause();
      gsap.to(intro, {
        time: read,
        duration: 0.5,
        ease: 'power2.out',
        onComplete: () => {
          intro.seek('landing2').play();
          skipping = false;
        },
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
  playWord.textContent = T.play;
  playHit.setAttribute('aria-label', T.playLabel);
  askInput.setAttribute('aria-label', T.askLabel);
  coverBtn.setAttribute('aria-label', T.openGuide);
  guideNav.setAttribute('aria-label', T.guidePages);
  prevBtn.textContent = T.prev;
  nextBtn.textContent = T.next;
  closeBtn.textContent = T.close;
  chrome.querySelector('.lang').setAttribute('aria-label', T.language);
  renderAsk();
}

// Guide pages on show are re-filled once the book is still.
function refreshGuide() {
  if (!guideOpen) return;
  if (guideBusy) {
    gsap.delayedCall(0.2, refreshGuide);
    return;
  }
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
  cards.forEach((card) => {
    if (card.busy) card.langPending = true;
    else renderCardText(card);
  });
  refreshGuide();
  // The toggle sits above the question: give the typing focus back.
  if (phase === 'ask' && askReady) askInput.focus({ preventScroll: true });
}

langButtons.forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));

boot();
