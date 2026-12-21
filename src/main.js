import gsap from 'gsap';
import { SplitText } from 'gsap/SplitText';
import '@fontsource/inter/400.css';
import './style.css';
import { titleLetters } from './paths.js';
import { wishes } from './data.js';

gsap.registerPlugin(SplitText);

/*
  Eleven Wishes: Baillat Studio, 11 years.
  Built from the Figma section "Section 1" (frames INTRO ×2, LANDING ×6), 1512 × 982.

  1. Intro    local time types in, then fast-forwards to 11:11.
  2. Landing  the 1s settle on the 8-column grid of the white landing frame, "Play" follows the cursor.
  3. Pattern  grey background; "Eleven Wishes" tiles into a column, then a turned set tiles out across it.
  4. Cards    eleven cards are dealt from a deck; the tarot guide card slides in.
  5. Guide    the guide card opens into a two-page book, 4 entries a page.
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
const lede = $('#lede');
const landingCopy = $('#landing-copy');
const playStatic = $('#play-static');
const playHit = $('#play-hit');
const cursorPlay = $('#cursor-play');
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
  layoutClock();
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
// LANDING frame: the 1s are 0.7636 × the intro size, lower right, from column 3 to the right margin.
const LANDING_OFFSETS = [0, 266, 660, 926]; // ink left of each 1, from the group's left edge
const LANDING_GROUP = { w: 1098.47, h: 595.22 };
const LANDING_SCALE = 595.22 / 779.5;
const LANDING_COLON = { x: 531.99, y: 194.79, scale: 56.84 / 80.84 };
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
let clockMode = 'intro'; // intro | landing | gone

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

function landingLayout() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const { margin, gutter, columns } = GRID;
  const col = (vw - 2 * margin - (columns - 1) * gutter) / columns;
  const left = margin + 2 * (col + gutter); // column 3
  const k = Math.max(0.2, Math.min((vw - margin - left) / LANDING_GROUP.w, (vh - margin - 140) / LANDING_GROUP.h));
  const groupLeft = vw - margin - LANDING_GROUP.w * k;
  const groupTop = vh - margin - LANDING_GROUP.h * k;
  const scale = k * LANDING_SCALE;
  return {
    slots: LANDING_OFFSETS.map((dx) => ({ x: groupLeft + dx * k, y: vh - margin - SLOT_BASELINE * scale, scale })),
    tall: TALL_FIGMA,
    colon: { x: groupLeft + LANDING_COLON.x * k, y: groupTop + LANDING_COLON.y * k, scale: k * LANDING_COLON.scale, height: COLON_INTRO.h },
    copy: { left: margin, top: groupTop, width: 2 * col + gutter },
  };
}

function applyLayout(layout) {
  layout.slots.forEach((p, i) => gsap.set(slots[i].el, p));
  gsap.set(colon, layout.colon);
  gsap.set(clockEl, { '--tall': layout.tall });
  if (layout.copy) placeCopy(layout.copy);
}

function placeCopy({ left, top, width }) {
  landingCopy.style.left = `${left}px`;
  landingCopy.style.top = `${top}px`;
  landingCopy.style.width = `${width}px`;
}

function layoutClock() {
  if (clockMode === 'intro') applyLayout(introLayout());
  else if (clockMode === 'landing') applyLayout(landingLayout());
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
// Frame "LANDING" with the deal: rows of 4 / 3 / 4, card 175 × 233.
const SLOTS = [
  [393, 148.42], [576.6, 148.42], [760.2, 148.42], [943.9, 148.42],
  [485, 390.42], [668.6, 390.42], [852.2, 390.42],
  [393, 632.42], [576.6, 632.42], [760.2, 632.42], [943.9, 632.42],
];
const DECK = { x: 668.4, y: 374.4 };
const DECK_TILT = [-3, 2, -1.5, 3.5, -2.5, 1, -4, 2.5, -1, 3, -2];
const ECHO_OFFSETS = [26.9, -26.9, 53.8, -53.8, 80.7];

const cards = wishes.map((wish, i) => {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'card';
  el.tabIndex = -1;
  el.setAttribute('aria-label', `Card ${i + 1}, face down`);
  el.style.left = `${SLOTS[i][0]}px`;
  el.style.top = `${SLOTS[i][1]}px`;
  el.style.zIndex = String(20 - i);
  el.innerHTML = `<span class="card-lift"><span class="card-wiggle"><span class="card-inner"><span class="card-flip">
      <span class="face face-art">
        <img src="/assets/cards/card-back.svg" alt="" />
        <img class="photo" src="${wish.photo}" alt="" loading="lazy" />
      </span>
      <span class="face face-wish" aria-hidden="true">
        <span class="wish">${wish.title}</span>
        ${ECHO_OFFSETS.map(() => `<span class="wish echo">${wish.title}</span>`).join('')}
      </span>
    </span></span></span></span>`;
  tableEl.append(el);
  return {
    el,
    wish,
    index: i,
    state: 'idle', // idle → image ⇄ wish
    busy: false,
    wiggle: el.querySelector('.card-wiggle'),
    flip: el.querySelector('.card-flip'),
    photo: el.querySelector('.photo'),
    echoes: [...el.querySelectorAll('.echo')],
  };
});

function revealCard(card) {
  if (card.busy || !tableEl.classList.contains('is-live')) return;
  card.busy = true;
  const tl = gsap.timeline({ onComplete: () => { card.busy = false; } });
  const label = `Card ${card.index + 1}: ${card.wish.title}`;

  if (card.state === 'idle') {
    // Figma states: Flip 1 → Wish → Echo 1–3 → Flip 2 → Image
    tl.to(card.flip, { rotationY: 180, duration: 0.9, ease: 'power3.inOut' })
      .fromTo(card.echoes,
        { y: 0, autoAlpha: 0 },
        { y: (i) => ECHO_OFFSETS[i], autoAlpha: 1, duration: 1, ease: 'power3.out', stagger: 0.07 },
        '+=0.35')
      .to(card.echoes, { y: 0, autoAlpha: 0, duration: 0.6, ease: 'power3.in', stagger: { each: 0.05, from: 'end' } }, '+=0.9')
      .to(card.flip, { rotationY: 360, duration: 0.9, ease: 'power3.inOut' }, '+=0.2')
      .set(card.photo, { autoAlpha: 1 }, '<0.45') // edge-on: swap the back art for the photo
      .set(card.flip, { rotationY: 0 });
    card.state = 'image';
    card.el.setAttribute('aria-label', label);
  } else if (card.state === 'image') {
    tl.to(card.flip, { rotationY: 180, duration: 0.8, ease: 'power3.inOut' });
    card.state = 'wish';
  } else {
    tl.to(card.flip, { rotationY: 360, duration: 0.8, ease: 'power3.inOut' }).set(card.flip, { rotationY: 0 });
    card.state = 'image';
  }
}

cards.forEach((card) => card.el.addEventListener('click', () => revealCard(card)));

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
  cards.forEach((c) => { c.el.tabIndex = live ? 0 : -1; });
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
    ${entries.map((w, j) => {
      const n = page * PER_PAGE + j + 1;
      return `<article class="entry" style="top:${116 + j * 128}px">
        <span class="entry-num">${n}</span>
        <h3 class="entry-title">${w.title}</h3>
        <span class="entry-thumb"><img src="${w.photo}" alt="" loading="lazy" /></span>
        <p class="entry-text">${w.text}</p>
        <p class="entry-keys">${w.keys}</p>
      </article>`;
    }).join('')}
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

function openGuide() {
  if (guideOpen || guideBusy) return;
  guideOpen = true;
  guideBusy = true;
  spread = 0;
  setTableLive(false);
  fill(coverBack, 0);
  fill(pageRight, 1);
  const rightEntries = entriesOf(pageRight);
  gsap.set(rightEntries, { autoAlpha: 0, y: 14 });

  const tl = gsap.timeline({
    onComplete: () => {
      guideBusy = false;
      fill(pageLeft, 0);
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

coverBtn.addEventListener('click', openGuide);
nextBtn.addEventListener('click', () => turnPage(1));
prevBtn.addEventListener('click', () => turnPage(-1));
closeBtn.addEventListener('click', closeGuide);
window.addEventListener('keydown', (e) => {
  if (!guideOpen) return;
  if (e.key === 'Escape') closeGuide();
  else if (e.key === 'ArrowRight') turnPage(1);
  else if (e.key === 'ArrowLeft') turnPage(-1);
});

// ================================================================ Play cursor (LANDING)
const cursorX = gsap.quickTo(cursorPlay, 'x', { duration: 0.5, ease: 'power3.out' });
const cursorY = gsap.quickTo(cursorPlay, 'y', { duration: 0.5, ease: 'power3.out' });
const pointer = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
gsap.set(cursorPlay, { xPercent: -50, yPercent: -50, x: pointer.x, y: pointer.y });
window.addEventListener('pointermove', (e) => {
  pointer.x = e.clientX;
  pointer.y = e.clientY;
  cursorX(pointer.x);
  cursorY(pointer.y);
});

function enableLanding() {
  playHit.hidden = false;
  if (finePointer) {
    document.body.classList.add('is-playing');
    gsap.set(cursorPlay, { x: pointer.x, y: pointer.y });
    gsap.fromTo(cursorPlay, { autoAlpha: 0, scale: 0.6 }, { autoAlpha: 1, scale: 1, duration: 0.6, ease: 'power3.out' });
  } else {
    gsap.fromTo(playStatic, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power3.out' });
  }
}

// ================================================================ Sequence
let ledeSplit = null;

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
  tl.from([chrome.querySelector('.brand'), chrome.querySelector('.tag-intro'), chrome.querySelector('.lang')],
    { autoAlpha: 0, y: -10, duration: 0.9, ease: 'power3.out', stagger: 0.08 }, 0.1)
    .from(slots.map((s) => s.reel), { y: PITCH, duration: 1.4, ease: 'power4.out', stagger: 0.09 }, 0)
    .from(dots, { scale: 0, transformOrigin: '50% 50%', duration: 0.8, ease: 'back.out(1.7)', stagger: 0.1 }, 0.35);

  // After a beat, fast-forward to 11:11.
  const rollTime = (steps) => (reducedMotion ? 0.01 : gsap.utils.clamp(0.9, 3.2, 0.5 + steps * 0.1));
  tl.addLabel('count', '+=1.1');
  if (dh > 0) tl.to(time, { h: h0 + dh, duration: rollTime(dh), ease: 'power2.inOut', onUpdate: renderClock }, 'count');
  if (dm > 0) tl.to(time, { m: m0 + dm, duration: rollTime(dm), ease: 'power2.inOut', onUpdate: renderClock }, 'count');

  // → LANDING: the room turns white, the 1s settle on the grid lower right, the invitation appears.
  tl.addLabel('landing', '+=0.7')
    .add(() => {
      // The target depends on the window size at this moment.
      const to = landingLayout();
      placeCopy(to.copy);
      const flip = gsap.timeline({ onComplete: () => { clockMode = 'landing'; layoutClock(); } });
      to.slots.forEach((p, i) => flip.to(slots[i].el, { ...p, duration: 1.6, ease: 'power3.inOut' }, i * 0.06));
      flip.to(colon, { ...to.colon, duration: 1.6, ease: 'power3.inOut' }, 0.1)
        .to(clockEl, { '--tall': to.tall, duration: 1.6, ease: 'power3.inOut' }, 0);
      clockMode = 'moving';
    }, 'landing')
    .to('body', { backgroundColor: '#ffffff', duration: 1.3, ease: 'power2.inOut' }, 'landing')
    .to([clockEl, chrome], { color: '#000', duration: 1.3, ease: 'power2.inOut' }, 'landing')
    .to(chrome.querySelector('.tag-intro'), { autoAlpha: 0, y: -10, duration: 0.5, ease: 'power2.in' }, 'landing')
    .fromTo(chrome.querySelector('.tag-landing'), { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out' }, 'landing+=0.5')
    .set(lede, { autoAlpha: 1 }, 'landing+=0.9')
    .from(ledeSplit.lines, { yPercent: 105, duration: 1.1, ease: 'power4.out', stagger: 0.09 }, 'landing+=0.9')
    .add(enableLanding, 'landing+=1.5');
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

function play() {
  if (playHit.hidden) return;
  playHit.hidden = true;
  document.body.classList.remove('is-playing');
  const [column, turned] = pairs;

  const tl = gsap.timeline();
  // LANDING → pattern: the 1s drop out of their slots, the room turns grey.
  tl.to(cursorPlay, { autoAlpha: 0, scale: 0.4, duration: 0.4, ease: 'power2.in' }, 0)
    .to(playStatic, { autoAlpha: 0, duration: 0.3 }, 0)
    .to(slots.map((s) => s.reel), { y: PITCH, duration: 0.8, ease: 'power3.in', stagger: 0.05 }, 0)
    .to(dots, { scale: 0, transformOrigin: '50% 50%', duration: 0.5, ease: 'power2.in', stagger: 0.05 }, 0.15)
    .to(ledeSplit.lines, { yPercent: -105, duration: 0.6, ease: 'power3.in', stagger: 0.05 }, 0)
    .add(() => { clockMode = 'gone'; }, 0.9)
    .to('body', { backgroundColor: GREY, duration: 0.8, ease: 'power2.inOut' }, 0.2)
    .to(chrome, { color: INK, duration: 0.8, ease: 'power2.inOut' }, 0.2)
    .add(() => {
      // White in Difference over grey = INK: the swap is invisible, but from here on the chrome reads over the pattern.
      chrome.classList.add('is-difference');
      gsap.set(canvas, { autoAlpha: 1 });
      pattern.active = true;
    }, 1.0)
    // 1. "Eleven Wishes" types in, then holds for a beat.
    .to(pattern, { letters: 12, duration: 0.7, ease: 'steps(12)' }, 1.0)
    // 2. The rows fan out from behind it, up and down (frame 3).
    .addLabel('tile', 2.5)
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

// ================================================================ Boot
async function boot() {
  fit();
  window.addEventListener('resize', fit);
  const fonts = Promise.all([
    document.fonts.load(`${FONT_SIZE}px "Quarz Tall"`, '0123456789'),
    document.fonts.load('18px "PP Neue Montreal"'),
    document.fonts.load('34px "Inter"'),
  ]);
  await Promise.race([fonts, new Promise((r) => setTimeout(r, 2500))]);

  ledeSplit = SplitText.create(lede, { type: 'lines', mask: 'lines' });
  gsap.set(document.body, { backgroundColor: NIGHT });
  gsap.set(cards.map((c) => c.el), { autoAlpha: 0 });

  const intro = introTimeline();
  root.classList.add('is-ready');

  // A click or key during the intro speeds it up.
  const hurry = () => {
    if (intro.isActive() && playHit.hidden) intro.timeScale(4);
  };
  window.addEventListener('pointerdown', hurry);
  window.addEventListener('keydown', hurry);
}

boot();
