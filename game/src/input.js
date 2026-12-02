// Taman Embun — mouse and keyboard, turned into game actions. One job:
// read the pointer and the keys, hit-test the HUD and the beds, call the
// handlers the main loop hands in. It never touches the garden itself.
import { CROPS, FIELD, LAYOUT, TOOL, plotRect, seedRect } from './config.js';

function inside(rect, x, y) {
  return x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
}

export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';

export function createInput(canvas, handlers) {
  const hover = { x: -1, y: -1 };
  let tool = TOOL.HAND;

  function toGame(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * 1280,
      y: ((clientY - rect.top) / rect.height) * 720,
    };
  }

  function plotAt(x, y) {
    for (let i = 0; i < FIELD.cols * FIELD.rows; i += 1) {
      if (inside(plotRect(i), x, y)) return i;
    }
    return -1;
  }

  function seedAt(x, y) {
    for (let i = 0; i < CROPS.length; i += 1) {
      if (inside(seedRect(i), x, y)) return i;
    }
    return -1;
  }

  function toolAt(x, y) {
    const row = LAYOUT.toolRow;
    const w = row.w / 3;
    for (let i = 0; i < 3; i += 1) {
      if (inside({ x: row.x + i * w, y: row.y, w, h: row.h }, x, y)) return i;
    }
    return -1;
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = toGame(event.clientX, event.clientY);
    hover.x = p.x; hover.y = p.y;
  });
  canvas.addEventListener('mouseleave', () => { hover.x = -1; hover.y = -1; });

  canvas.addEventListener('click', (event) => {
    const p = toGame(event.clientX, event.clientY);
    const seed = seedAt(p.x, p.y);
    if (seed >= 0) { handlers.onSeed(seed); return; }
    const t = toolAt(p.x, p.y);
    if (t >= 0) { tool = t; handlers.onTool(t); return; }
    if (inside(LAYOUT.well, p.x, p.y)) { handlers.onWell(); return; }
    if (inside(LAYOUT.endDay, p.x, p.y)) { handlers.onEndDay(); return; }
    if (inside(LAYOUT.pause, p.x, p.y)) { handlers.onPause(); return; }
    const plot = plotAt(p.x, p.y);
    if (plot >= 0) { handlers.onPlot(plot); return; }
    handlers.onBackground();
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key >= '1' && key <= '4') {
      const seed = Number(key) - 1;
      tool = TOOL.HAND;
      handlers.onSeed(seed);
    } else if (key === 'q') { tool = TOOL.HAND; handlers.onTool(TOOL.HAND); }
    else if (key === 'w') { tool = TOOL.WATER; handlers.onTool(TOOL.WATER); }
    else if (key === 'e') { tool = TOOL.HOE; handlers.onTool(TOOL.HOE); }
    else if (key === 'r') { handlers.onWell(); }
    else if (key === 'enter' || key === ' ') { event.preventDefault(); handlers.onConfirm(); }
    else if (key === 'p' || key === 'escape') { handlers.onPause(); }
    else if (key === 'm') { handlers.onMute(); }
  });

  return {
    hover,
    get tool() { return tool; },
    setTool(next) { tool = next; },
    plotAt,
    hoverPlot() {
      if (hover.x < 0) return -1;
      return plotAt(hover.x, hover.y);
    },
  };
}
