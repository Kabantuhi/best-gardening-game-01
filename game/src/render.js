// Taman Embun — everything the eye sees, on one canvas. One job: paint the
// garden, the HUD and the screens from the garden state and the UI state the
// main loop hands in. No rules live here; no input is read here.
import {
  CROPS, DAYS_PER_SEASON, FIELD, GOAL_COINS, LAYOUT, PALETTE, SEASONS,
  TOTAL_DAYS, TOOL, TOOL_NAMES, plotRect, seedRect,
} from './config.js';
import { dayInSeason, seasonOf, starCropOf } from './garden.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_SUMMARY = 'summary';
export const SCREEN_WIN = 'win';
export const SCREEN_OVER = 'over';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, rect, fill = PALETTE.panel) {
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 12);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = 600) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawCrop(plot, rect) {
    const cx = rect.x + rect.w / 2;
    const base = rect.y + rect.h - 18;
    if (plot.crop < 0) return;
    const crop = CROPS[plot.crop];
    const progress = Math.min(1, plot.stage / crop.days);
    const mature = progress >= 1;
    // Stem.
    ctx.strokeStyle = '#2f7d32';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, base);
    ctx.lineTo(cx, base - 34 - progress * 30);
    ctx.stroke();
    const top = base - 34 - progress * 30;
    if (progress < 0.34) {
      // Seed dots just under the soil.
      ctx.fillStyle = '#5d4037';
      for (const dx of [-8, 0, 8]) {
        ctx.beginPath(); ctx.arc(cx + dx, base - 6, 3.5, 0, Math.PI * 2); ctx.fill();
      }
      return;
    }
    // Leaves.
    ctx.fillStyle = crop.leaf;
    for (const [dx, dy, r] of [[-14, -8, 13], [12, -14, 14], [0, -22, 12]]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx, top + dy + 14, r, r * 0.55, dx * 0.03, 0, Math.PI * 2);
      ctx.fill();
    }
    if (progress < 0.67) return;
    // More leaves while growing.
    ctx.fillStyle = crop.leaf;
    for (const [dx, dy, r] of [[-20, 2, 11], [18, 0, 11], [-6, -30, 10]]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx, top + dy + 12, r, r * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (!mature) return;
    // Fruits: the crop's own colour, easy to recognise.
    ctx.fillStyle = crop.fruit;
    const fruits = crop.id === 3 ? 1 : crop.id === 2 ? 3 : 4;
    const spots = [[-12, -6], [10, -12], [0, -2], [-4, -18]];
    for (let i = 0; i < fruits; i += 1) {
      const [dx, dy] = spots[i];
      ctx.beginPath();
      ctx.arc(cx + dx, top + dy + 12, crop.id === 3 ? 15 : 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(cx + dx - 2.5, top + dy + 9, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = crop.fruit;
    }
  }

  function drawPlot(plot, index, ui) {
    const rect = plotRect(index);
    const hovered = ui.hoverPlot === index;
    rr(ctx, rect.x, rect.y, rect.w, rect.h, 10);
    ctx.fillStyle = plot.moisture > 0 ? PALETTE.soilWet : PALETTE.soilDry;
    ctx.fill();
    ctx.lineWidth = hovered ? 4 : 2;
    ctx.strokeStyle = hovered ? PALETTE.gold : PALETTE.bedEdge;
    ctx.stroke();
    // Furrows.
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 2;
    for (const fy of [rect.y + 34, rect.y + 66, rect.y + 98]) {
      ctx.beginPath(); ctx.moveTo(rect.x + 10, fy); ctx.lineTo(rect.x + rect.w - 10, fy); ctx.stroke();
    }
    if (plot.weed) {
      ctx.strokeStyle = '#1b5e20';
      ctx.lineWidth = 3;
      for (const dx of [-28, -8, 12, 28]) {
        ctx.beginPath();
        ctx.moveTo(rect.x + rect.w / 2 + dx, rect.y + rect.h - 16);
        ctx.quadraticCurveTo(rect.x + rect.w / 2 + dx - 6, rect.y + rect.h - 52, rect.x + rect.w / 2 + dx + 4, rect.y + rect.h - 62);
        ctx.stroke();
      }
      text(ctx, 'Gulma! Cangkul (E)', rect.x + rect.w / 2, rect.y + 20, 13, '#ffecb3', 'center');
      return;
    }
    drawCrop(plot, rect);
    if (plot.crop >= 0) {
      const crop = CROPS[plot.crop];
      const mature = plot.stage >= crop.days;
      text(ctx, mature ? 'SIAP PANEN' : `${crop.name} ${plot.stage}/${crop.days}`, rect.x + rect.w / 2, rect.y + 20, 13, mature ? '#ffe082' : '#fff3e0', 'center');
      if (!mature && plot.moisture === 0) {
        // Thirsty marker: a small droplet outline.
        ctx.strokeStyle = '#ffcc80';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(rect.x + rect.w - 20, rect.y + 34);
        ctx.quadraticCurveTo(rect.x + rect.w - 12, rect.y + 22, rect.x + rect.w - 20, rect.y + 14);
        ctx.quadraticCurveTo(rect.x + rect.w - 28, rect.y + 22, rect.x + rect.w - 20, rect.y + 34);
        ctx.stroke();
      }
    } else {
      text(ctx, 'Kosong', rect.x + rect.w / 2, rect.y + rect.h / 2, 14, 'rgba(255,255,255,0.55)', 'center');
    }
  }

  function drawTopBar(state, ui) {
    const bar = LAYOUT.topBar;
    ctx.fillStyle = 'rgba(255,248,231,0.94)';
    ctx.fillRect(bar.x, bar.y, bar.w, bar.h);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(bar.x, bar.y + bar.h - 2, bar.w, 2);
    text(ctx, '🌱 TAMAN EMBUN', 20, 40, 26, PALETTE.ink, 'left', 800);
    // Season calendar, centre.
    const season = SEASONS[seasonOf(state.day)];
    const cx = 640;
    text(ctx, `Musim ${season.name}  ·  Hari ${state.day}/${TOTAL_DAYS}`, cx, 26, 19, PALETTE.ink, 'center', 700);
    const day = dayInSeason(state.day);
    for (let i = 0; i < DAYS_PER_SEASON; i += 1) {
      const dx = cx - 84 + i * 24;
      ctx.beginPath();
      ctx.arc(dx, 46, 8, 0, Math.PI * 2);
      ctx.fillStyle = i + 1 < day ? '#8fce62' : i + 1 === day ? PALETTE.gold : '#e0d3b8';
      ctx.fill();
      if (i + 1 === day) { ctx.lineWidth = 2.5; ctx.strokeStyle = PALETTE.ink; ctx.stroke(); }
    }
    // Coins + goal, right.
    text(ctx, `🪙 ${state.coins} / ${GOAL_COINS}`, 1200, 40, 24, PALETTE.ink, 'right', 800);
    const pause = LAYOUT.pause;
    rr(ctx, pause.x, pause.y, pause.w, pause.h, 8);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, 'II', pause.x + pause.w / 2, pause.y + 27, 18, PALETTE.ink, 'center', 800);
    void ui;
  }

  function drawSeedPanel(state, ui) {
    const p = LAYOUT.seedPanel;
    panel(ctx, p);
    text(ctx, 'BENIH  (klik pilih · klik lagi kalau habis = beli)', p.x + 12, p.y + 24, 14, PALETTE.ink, 'left', 700);
    for (let i = 0; i < CROPS.length; i += 1) {
      const crop = CROPS[i];
      const r = seedRect(i);
      const selected = ui.selectedSeed === i;
      rr(ctx, r.x, r.y, r.w, r.h, 8);
      ctx.fillStyle = selected ? '#fff3c4' : '#ffffff';
      ctx.fill();
      ctx.lineWidth = selected ? 3 : 1.5;
      ctx.strokeStyle = selected ? PALETTE.gold : '#e8dcc3';
      ctx.stroke();
      ctx.fillStyle = crop.leaf;
      ctx.beginPath(); ctx.arc(r.x + 22, r.y + 28, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = crop.fruit;
      ctx.beginPath(); ctx.arc(r.x + 22, r.y + 28, 6, 0, Math.PI * 2); ctx.fill();
      text(ctx, crop.name, r.x + 44, r.y + 22, 16, PALETTE.ink, 'left', 700);
      text(ctx, crop.desc, r.x + 44, r.y + 41, 12, PALETTE.inkSoft, 'left', 400);
      text(ctx, `🪙${crop.cost}  ×${state.seeds[i]}`, r.x + r.w - 10, r.y + 24, 15, state.seeds[i] > 0 ? PALETTE.ink : '#c62828', 'right', 700);
      text(ctx, state.seeds[i] > 0 ? `jual 🪙${crop.sell}` : 'habis — klik untuk beli', r.x + r.w - 10, r.y + 43, 12, PALETTE.inkSoft, 'right', 400);
    }
  }

  function drawCanPanel(state) {
    const p = LAYOUT.canPanel;
    panel(ctx, p);
    text(ctx, 'KALENG AIR', p.x + 12, p.y + 24, 14, PALETTE.ink, 'left', 700);
    for (let i = 0; i < state.waterMax; i += 1) {
      const dx = p.x + 22 + i * 30;
      ctx.fillStyle = i < state.water ? '#42a5f5' : '#e0d3b8';
      ctx.beginPath();
      ctx.moveTo(dx, p.y + 62);
      ctx.quadraticCurveTo(dx + 10, p.y + 44, dx, p.y + 36);
      ctx.quadraticCurveTo(dx - 10, p.y + 44, dx, p.y + 62);
      ctx.fill();
    }
    text(ctx, `Air ${state.water}/${state.waterMax} — isi ulang di sumur (R)`, p.x + 12, p.y + 92, 13, PALETTE.inkSoft, 'left', 400);
  }

  function drawToolRow(ui) {
    const row = LAYOUT.toolRow;
    const w = row.w / 3;
    for (let i = 0; i < 3; i += 1) {
      const r = { x: row.x + i * w, y: row.y, w: w - 6, h: row.h };
      const active = ui.tool === i;
      rr(ctx, r.x, r.y, r.w, r.h, 9);
      ctx.fillStyle = active ? '#ffe082' : '#ffffff';
      ctx.fill();
      ctx.lineWidth = active ? 3 : 1.5;
      ctx.strokeStyle = active ? PALETTE.gold : '#e8dcc3';
      ctx.stroke();
      const key = ['Q', 'W', 'E'][i];
      text(ctx, `${TOOL_NAMES[i]} (${key})`, r.x + r.w / 2, r.y + 28, 14, PALETTE.ink, 'center', 700);
    }
  }

  function drawRightPanels(state, ui) {
    const hp = LAYOUT.harvestPanel;
    panel(ctx, hp);
    text(ctx, 'PANEN', hp.x + 12, hp.y + 24, 14, PALETTE.ink, 'left', 700);
    text(ctx, `Dipanen: ${state.harvested} tanaman`, hp.x + 12, hp.y + 56, 16, PALETTE.ink, 'left', 400);
    text(ctx, `Hasil panen: 🪙${state.earned}`, hp.x + 12, hp.y + 84, 16, PALETTE.ink, 'left', 400);
    const ready = state.plots.filter((pl) => pl.crop >= 0 && pl.stage >= CROPS[pl.crop].days).length;
    text(ctx, ready > 0 ? `✦ ${ready} tanaman SIAP PANEN — klik dengan Tangan` : 'Belum ada yang siap panen', hp.x + 12, hp.y + 116, 14, ready > 0 ? '#2e7d32' : PALETTE.inkSoft, 'left', 700);
    text(ctx, `Ditanam: ${state.plots.filter((pl) => pl.crop >= 0).length}/12 petak`, hp.x + 12, hp.y + 144, 14, PALETTE.inkSoft, 'left', 400);

    const sp = LAYOUT.seasonPanel;
    panel(ctx, sp);
    const season = SEASONS[seasonOf(state.day)];
    const star = CROPS[starCropOf(state.day)];
    text(ctx, `MUSIM ${season.name.toUpperCase()}`, sp.x + 12, sp.y + 24, 14, PALETTE.ink, 'left', 700);
    text(ctx, `⭐ ${star.name} laku 2x musim ini (🪙${star.sell * 2})`, sp.x + 12, sp.y + 52, 14, PALETTE.ink, 'left', 400);
    text(ctx, `Sisa musim: ${DAYS_PER_SEASON - dayInSeason(state.day) + 1} hari`, sp.x + 12, sp.y + 78, 14, PALETTE.inkSoft, 'left', 400);
    text(ctx, `Target: 🪙${GOAL_COINS} sebelum hari ${TOTAL_DAYS + 1}`, sp.x + 12, sp.y + 102, 14, PALETTE.inkSoft, 'left', 400);

    const well = LAYOUT.well;
    rr(ctx, well.x, well.y, well.w, well.h, 9);
    ctx.fillStyle = '#bbdefb';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#64b5f6';
    ctx.stroke();
    text(ctx, '⛲ Sumur — Isi Ulang Kaleng (R)', well.x + well.w / 2, well.y + 29, 15, '#0d47a1', 'center', 700);

    const end = LAYOUT.endDay;
    rr(ctx, end.x, end.y, end.w, end.h, 12);
    ctx.fillStyle = ui.endDayHover ? '#ffca28' : PALETTE.gold;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#f57f17';
    ctx.stroke();
    text(ctx, '☀  AKHIRI HARI  (Enter)', end.x + end.w / 2, end.y + 41, 21, '#4e3421', 'center', 800);
    void ui;
  }

  function drawHintBar() {
    const h = LAYOUT.hintBar;
    text(ctx, '1–4 pilih benih · Q tangan · W siram · E cangkul · R isi air · Enter akhiri hari · P jeda · M suara', h.x + h.w / 2, h.y + 26, 14, PALETTE.inkSoft, 'center', 400);
  }

  function drawHandCursor(ui, state) {
    if (ui.hover.x < 0 || ui.screen !== SCREEN_PLAY) return;
    const { x, y } = ui.hover;
    if (ui.tool === TOOL.WATER) {
      // Watering can in hand.
      ctx.fillStyle = '#78909c';
      rr(ctx, x - 4, y - 26, 26, 18, 4); ctx.fill();
      ctx.strokeStyle = '#546e7a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x + 22, y - 18); ctx.lineTo(x + 34, y - 8); ctx.stroke();
      ctx.fillStyle = '#42a5f5';
      ctx.beginPath(); ctx.arc(x + 36, y - 6, 4, 0, Math.PI * 2); ctx.fill();
      text(ctx, `Air ${state.water}`, x + 40, y + 8, 12, PALETTE.ink, 'left', 700);
    } else if (ui.tool === TOOL.HOE) {
      ctx.strokeStyle = '#6d4c41'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x - 12, y + 12); ctx.lineTo(x + 12, y - 12); ctx.stroke();
      ctx.fillStyle = '#90a4ae';
      ctx.beginPath(); ctx.moveTo(x + 12, y - 12); ctx.lineTo(x + 22, y - 4); ctx.lineTo(x + 14, y + 2); ctx.closePath(); ctx.fill();
    } else if (ui.selectedSeed >= 0) {
      const crop = CROPS[ui.selectedSeed];
      ctx.fillStyle = crop.leaf;
      ctx.beginPath(); ctx.arc(x, y - 10, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = crop.fruit;
      ctx.beginPath(); ctx.arc(x, y - 10, 4.5, 0, Math.PI * 2); ctx.fill();
      text(ctx, crop.name, x + 12, y + 14, 12, PALETTE.ink, 'left', 700);
    }
  }

  function drawParticles(particles, floats) {
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const f of floats) {
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
      text(ctx, f.text, f.x, f.y, 18, f.color, 'center', 800);
    }
    ctx.globalAlpha = 1;
  }

  function overlay(title, lines, foot) {
    ctx.fillStyle = 'rgba(43,28,12,0.55)';
    ctx.fillRect(0, 0, 1280, 720);
    const w = 620, h = 120 + lines.length * 34;
    const x = (1280 - w) / 2, y = (720 - h) / 2;
    panel(ctx, { x, y, w, h });
    text(ctx, title, 640, y + 52, 30, PALETTE.ink, 'center', 800);
    lines.forEach((line, i) => text(ctx, line, 640, y + 96 + i * 34, 17, PALETTE.inkSoft, 'center', 400));
    if (foot) text(ctx, foot, 640, y + h - 24, 15, PALETTE.ink, 'center', 700);
  }

  function draw(state, ui) {
    const season = SEASONS[seasonOf(state.day)];
    // Sky + grass.
    const sky = ctx.createLinearGradient(0, 0, 0, 720);
    sky.addColorStop(0, season.sky[0]);
    sky.addColorStop(1, season.sky[1]);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 1280, 720);
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, 64, 1280, 656);
    ctx.fillStyle = PALETTE.grassDark;
    for (let i = 0; i < 40; i += 1) {
      const gx = (i * 137) % 1280, gy = 90 + ((i * 89) % 600);
      ctx.beginPath(); ctx.arc(gx, gy, 3, 0, Math.PI * 2); ctx.fill();
    }
    // Garden bed frame.
    rr(ctx, FIELD.x - 16, FIELD.y - 16, FIELD.cols * (FIELD.plot + FIELD.gap) - FIELD.gap + 32, FIELD.rows * (FIELD.plot + FIELD.gap) - FIELD.gap + 32, 16);
    ctx.fillStyle = PALETTE.bed;
    ctx.fill();
    state.plots.forEach((plot, i) => drawPlot(plot, i, ui));
    drawTopBar(state, ui);
    drawSeedPanel(state, ui);
    drawCanPanel(state);
    drawToolRow(ui);
    drawRightPanels(state, ui);
    drawHintBar();
    drawParticles(ui.particles, ui.floats);
    drawHandCursor(ui, state);

    if (ui.screen === SCREEN_TITLE) {
      overlay('🌱 TAMAN EMBUN', [
        'Tanam benih, siram tiap hari, panen saat matang.',
        'Capai 🪙300 sebelum hari ke-22 — tanaman bintang musim laku 2x!',
        'Klik petak untuk menanam · W untuk menyiram · Enter akhiri hari.',
      ], `Skor terbaik: 🪙${ui.best}   ·   Klik / Enter untuk mulai`);
    } else if (ui.screen === SCREEN_PAUSED) {
      overlay('JEDA', ['Kebunmu menunggu.'], 'Tekan P / Esc untuk lanjut');
    } else if (ui.screen === SCREEN_SUMMARY && ui.summary) {
      const s = ui.summary;
      overlay(`Malam Hari ${state.day - 1} → Hari ${state.day}`, [
        `🌿 ${s.grown} tanaman tumbuh${s.matured > 0 ? ` · ${s.matured} siap panen` : ''}`,
        s.thirsty > 0 ? `💧 ${s.thirsty} tanaman kehausan (tanah kering, tidak tumbuh)` : '💧 Semua tanaman tersiram dengan baik',
        s.weeds > 0 ? `🌾 ${s.weeds} gulma tumbuh di petak kosong — cangkul (E)` : '🌾 Tidak ada gulma baru',
        s.seasonEnd ? `🍂 Musim ${SEASONS[seasonOf(state.day - 1)].name} berakhir — musim baru dimulai` : '',
      ].filter(Boolean), 'Klik / Enter untuk lanjut berkebun');
    } else if (ui.screen === SCREEN_WIN) {
      overlay('🎉 PANEN RAYA!', [
        `Target 🪙${GOAL_COINS} tercapai — kebunmu juara musim ini!`,
        `Total panen: ${state.harvested} tanaman · Hasil: 🪙${state.earned}`,
        `Skor terbaik: 🪙${ui.best}`,
      ], 'Enter: main lagi  ·  Kebun tetap bisa dilanjutkan');
    } else if (ui.screen === SCREEN_OVER) {
      overlay('🍂 MUSIM BERAKHIR', [
        `Koinmu 🪙${state.coins} — target 🪙${GOAL_COINS} belum tercapai.`,
        `Total panen: ${state.harvested} tanaman · Hasil: 🪙${state.earned}`,
        `Skor terbaik: 🪙${ui.best}`,
      ], 'Enter: coba lagi dari awal');
    }
  }

  return { draw };
}
