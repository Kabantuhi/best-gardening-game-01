// Taman Embun — boot and the one loop. One job: wire input, garden rules,
// renderer and audio together, move between screens, and keep the particles
// and floating texts alive. The game is turn-based: the loop paints and
// animates; the days advance only when the player ends one.
import { BEST_KEY, CROPS, TOOL, plotRect } from './config.js';
import { createGarden } from './garden.js';
import { createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_SUMMARY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { createAudio } from './audio.js';
import { createRandom } from './random.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

function readBest() {
  try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; } catch { return 0; }
}
function saveBest(value) {
  try { window.localStorage.setItem(BEST_KEY, String(value)); } catch { /* storage off: best lasts this visit */ }
}

const audio = createAudio();
const renderer = createRenderer(canvas);
let garden = createGarden(createRandom(seed));
let screen = SCREEN_TITLE;
let selectedSeed = 0;
let summary = null;
let best = readBest();
let particles = [];
let floats = [];

function plotCenter(index) {
  const r = plotRect(index);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

function burst(x, y, color, n) {
  for (let i = 0; i < n; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 30 + Math.random() * 70;
    particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 30, life: 1, color, size: 3 + Math.random() * 4 });
  }
}

function floatText(x, y, text, color) {
  floats.push({ x, y, text, life: 1.4, color });
}

function setStatus(text) {
  statusEl.textContent = text;
}

function refreshStatus() {
  const s = garden.state;
  if (screen === SCREEN_TITLE) setStatus('Taman Embun — klik atau tekan Enter untuk mulai.');
  else if (screen === SCREEN_WIN) setStatus(`Panen raya! ${s.coins} koin — Enter untuk main lagi.`);
  else if (screen === SCREEN_OVER) setStatus(`Musim berakhir: ${s.coins} koin — Enter untuk coba lagi.`);
  else setStatus(`Hari ${s.day} · ${s.coins} koin · ${garden.matureCount()} siap panen.`);
}

function doEndDay() {
  summary = garden.endDay();
  audio.dayEnd();
  if (garden.state.over) {
    best = Math.max(best, garden.state.coins);
    saveBest(best);
    screen = garden.state.won ? SCREEN_WIN : SCREEN_OVER;
    if (garden.state.won) audio.win(); else audio.lose();
  } else {
    screen = SCREEN_SUMMARY;
  }
  refreshStatus();
}

const input = createInput(canvas, {
  onSeed(index) {
    if (screen !== SCREEN_PLAY) return;
    const s = garden.state;
    if (s.seeds[index] > 0) {
      selectedSeed = index;
      input.setTool(TOOL.HAND);
      audio.click();
    } else if (garden.buySeed(index)) {
      selectedSeed = index;
      input.setTool(TOOL.HAND);
      audio.buy();
      floatText(180, 130, `Beli benih ${CROPS[index].name} 🪙${CROPS[index].cost}`, '#7a5c40');
    } else {
      audio.deny();
      floatText(180, 130, 'Koin tidak cukup!', '#d64545');
    }
    refreshStatus();
  },
  onTool(tool) {
    if (screen !== SCREEN_PLAY) return;
    audio.click();
  },
  onWell() {
    if (screen !== SCREEN_PLAY) return;
    if (garden.refill()) {
      audio.water();
      floatText(1080, 440, 'Kaleng penuh!', '#1565c0');
    } else {
      audio.deny();
    }
    refreshStatus();
  },
  onEndDay() {
    if (screen !== SCREEN_PLAY) return;
    doEndDay();
  },
  onPlot(index) {
    if (screen !== SCREEN_PLAY) return;
    const tool = input.tool;
    const center = plotCenter(index);
    if (tool === TOOL.WATER) {
      if (garden.water(index)) {
        audio.water();
        burst(center.x, center.y + 20, '#42a5f5', 10);
      } else audio.deny();
    } else if (tool === TOOL.HOE) {
      if (garden.hoe(index)) {
        audio.weed();
        burst(center.x, center.y + 20, '#558b2f', 10);
        floatText(center.x, center.y - 40, 'Dibersihkan!', '#33691e');
      } else audio.deny();
    } else {
      const plot = garden.plots[index];
      if (plot.crop >= 0 && garden.isMature(plot)) {
        const price = garden.harvest(index);
        audio.harvest();
        audio.coin();
        burst(center.x, center.y, '#f2b705', 14);
        floatText(center.x, center.y - 40, `+🪙${price}`, '#b8860b');
      } else if (plot.crop < 0 && !plot.weed && selectedSeed >= 0) {
        if (garden.plant(index, selectedSeed)) {
          audio.plant();
          burst(center.x, center.y + 20, '#66bb6a', 8);
        } else audio.deny();
      } else {
        audio.deny();
      }
    }
    refreshStatus();
  },
  onBackground() { /* nothing: clicks outside panels do nothing */ },
  onConfirm() {
    audio.unlock();
    if (screen === SCREEN_TITLE) { screen = SCREEN_PLAY; }
    else if (screen === SCREEN_SUMMARY) { screen = SCREEN_PLAY; summary = null; }
    else if (screen === SCREEN_WIN || screen === SCREEN_OVER) {
      garden = createGarden(createRandom(Math.floor(Math.random() * 4294967296)));
      selectedSeed = 0;
      input.setTool(TOOL.HAND);
      summary = null;
      particles = [];
      floats = [];
      screen = SCREEN_PLAY;
    } else if (screen === SCREEN_PLAY) {
      // Enter during play ends the day, like the button.
      doEndDay();
    }
    refreshStatus();
  },
  onPause() {
    if (screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
    else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    refreshStatus();
  },
  onMute() {
    audio.setMuted(!audio.isMuted());
  },
});

if (shot) {
  screen = stageShot(shot, garden, {
    get tool() { return input.tool; },
    set tool(next) { input.setTool(next); },
    set selectedSeed(next) { selectedSeed = next; },
    set hover(next) { input.hover.x = next.x; input.hover.y = next.y; },
    set best(next) { best = next; },
  });
  best = shot === 'end' ? Math.max(best, garden.state.coins) : best;
  refreshStatus();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  for (const p of particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 140 * dt; p.life -= dt * 1.1;
  }
  particles = particles.filter((p) => p.life > 0);
  for (const f of floats) { f.y -= 26 * dt; f.life -= dt; }
  floats = floats.filter((f) => f.life > 0);
  renderer.draw(garden.state, {
    screen,
    selectedSeed,
    tool: input.tool,
    hover: input.hover,
    hoverPlot: input.hoverPlot(),
    endDayHover: false,
    summary,
    best,
    particles,
    floats,
  });
  requestAnimationFrame(frame);
}

refreshStatus();
requestAnimationFrame(frame);

// Staged screenshots: paint twice, then tell the runner the frame is ready.
if (shot) {
  requestAnimationFrame(() => {
    requestAnimationFrame(() => { window.__shotReady = true; });
  });
}
