import { STAGE_CATALOG, getStageById } from './data/stages.js';
import { TaCorridorMap } from './core/mapGraph.js';
import { SpriteSheetLoader } from './core/spriteLoader.js';
import { StageAssetLoader } from './core/stageAssetLoader.js';
import { Renderer } from './core/renderer.js';
import { GuardianAI } from './ai/guardianAI.js';
import { DirectorAI } from './ai/directorAI.js';
import { AudioHook } from './audio.js';
import {
  loadSave,
  markNormalClear,
  markDeadmanClear,
  clearSleepSnapshot,
} from './storage.js';

const canvas = document.getElementById('game-canvas');
const titleScreen = document.getElementById('title-screen');
const catalogScreen = document.getElementById('catalog-screen');
const catalogList = document.getElementById('catalog-list');
const clearScreen = document.getElementById('clear-screen');
const deadmanScreen = document.getElementById('deadman-screen');
const stageStatusEl = document.getElementById('stage-status');
const clearDetailEl = document.getElementById('clear-detail');
const deadmanDetailEl = document.getElementById('deadman-detail');

const turnUI = document.getElementById('turn-ui');
const turnButtons = {
  left: document.getElementById('turn-left'),
  straight: document.getElementById('turn-straight'),
  right: document.getElementById('turn-right'),
};

const stageConfig = getStageById('stage01');
const map = new TaCorridorMap();
const renderer = new Renderer(canvas);
const spriteLoader = new SpriteSheetLoader(
  stageConfig.guardian.spriteBasePath,
  stageConfig.guardian.frameCount
);
const stageAssets = new StageAssetLoader(stageConfig.assets);
const guardian = new GuardianAI(map, stageConfig);
const director = new DirectorAI();

let appMode = 'TITLE'; // TITLE | PLAYING | CORNER | CLEAR | DEADMAN
let isPressing = false;
let pressHoldMs = 0; // 早いタップ・連打を無効化するための長押し確定時間
const HOLD_THRESHOLD_MS = 160;

let stepAccum = 0;
let lastFrameTime = performance.now();

function setOverlay(mode) {
  appMode = mode;
  titleScreen.classList.toggle('visible', mode === 'TITLE');
  clearScreen.classList.toggle('visible', mode === 'CLEAR');
  deadmanScreen.classList.toggle('visible', mode === 'DEADMAN');
  if (mode !== 'CORNER') {
    turnUI.classList.add('hidden');
  }
}

function updateTitleStatus() {
  const save = loadSave();
  const tags = [];
  if (save.normalCleared.includes('stage01')) tags.push('踏破');
  if (save.deadmanCleared.includes('stage01')) tags.push('DEADMAN');
  stageStatusEl.textContent = tags.length > 0 ? `[ ${tags.join(' / ')} ]` : '';
}

function buildCatalog() {
  const save = loadSave();
  catalogList.innerHTML = '';
  let currentCat = '';
  for (const s of STAGE_CATALOG) {
    if (s.category !== currentCat) {
      currentCat = s.category;
      const h = document.createElement('div');
      h.className = 'catalog-category';
      h.textContent = currentCat;
      catalogList.appendChild(h);
    }
    const row = document.createElement('div');
    row.className = 'catalog-item';
    const status = s.implemented
      ? save.deadmanCleared.includes(s.id)
        ? 'DEADMAN'
        : save.normalCleared.includes(s.id)
          ? '踏破'
          : '開放中'
      : '未記録';
    row.innerHTML = `<span>${s.title}</span><span>${status}</span>`;
    catalogList.appendChild(row);
  }
}

function showCornerChoices() {
  appMode = 'CORNER';
  isPressing = false;
  pressHoldMs = 0;
  const opts = map.getTurnOptions();
  turnButtons.left.classList.toggle('unavailable', !opts.left);
  turnButtons.straight.classList.toggle('unavailable', !opts.straight);
  turnButtons.right.classList.toggle('unavailable', !opts.right);
  turnUI.classList.remove('hidden');
}

function startStage() {
  AudioHook.unlock();
  clearSleepSnapshot();
  map.reset();
  guardian.reset();
  director.reset();
  isPressing = false;
  pressHoldMs = 0;
  stepAccum = 0;
  setOverlay('PLAYING');
  AudioHook.onStateChange('TITLE', 'PLAYING');
}

function checkDeadmanOrPenalty() {
  const result = director.evaluateResume();
  if (result.type === 'deadman') {
    markDeadmanClear(result.stageId || 'stage01');
    deadmanDetailEl.textContent =
      `昨夜 ${result.timeText} 深度${result.depth}で応答途絶\n— DEADMAN作動`;
    setOverlay('DEADMAN');
    AudioHook.onClear('deadman');
    return true;
  }
  if (result.type === 'toilet_penalty' && appMode === 'PLAYING') {
    guardian.stepCloserPenalty();
    renderer.addRipple(0.5, 0.3, 140);
  }
  return false;
}

// ボタンイベント
document.getElementById('btn-start').addEventListener('click', startStage);
document.getElementById('btn-catalog').addEventListener('click', () => {
  buildCatalog();
  catalogScreen.classList.add('visible');
});
document.getElementById('btn-catalog-close').addEventListener('click', () => {
  catalogScreen.classList.remove('visible');
});
document.getElementById('btn-clear-return').addEventListener('click', () => {
  updateTitleStatus();
  setOverlay('TITLE');
});
document.getElementById('btn-deadman-return').addEventListener('click', () => {
  updateTitleStatus();
  setOverlay('TITLE');
});

// 角での方向選択タップ（普段は非表示）
Object.entries(turnButtons).forEach(([dir, btn]) => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (appMode !== 'CORNER') return;
    map.applyTurn(dir);
    turnUI.classList.add('hidden');
    appMode = 'PLAYING';
    renderer.addRipple(0.5, 0.72, 70);
  });
});

// 操作1・2：長押しで前進 / 指を離して潜伏（スワイプ禁止・連打無効）
canvas.addEventListener('pointerdown', (e) => {
  if (appMode !== 'PLAYING') return;
  if (guardian.isCaughtSequence()) return;
  e.preventDefault();
  isPressing = true;
  pressHoldMs = 0;
  director.onPressStart(performance.now());
});

const handleRelease = () => {
  if (!isPressing) return;
  isPressing = false;
  pressHoldMs = 0;
  director.onPressEnd(performance.now());
};

window.addEventListener('pointerup', handleRelease);
window.addEventListener('pointercancel', handleRelease);
window.addEventListener('resize', () => renderer.resize());

// スリープ・自動ロック検知（裏クリア / トイレ放置対策）
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    if (appMode === 'PLAYING' || appMode === 'CORNER') {
      director.recordSleepTransition({
        stageId: stageConfig.id,
        depth: map.depth,
        isHiding: !isPressing,
      });
    }
  } else if (document.visibilityState === 'visible') {
    checkDeadmanOrPenalty();
  }
});

// メインループ
function loop(now) {
  const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
  lastFrameTime = now;

  if (appMode === 'PLAYING' || appMode === 'CORNER') {
    let isMoving = false;
    const isHiding = appMode === 'PLAYING' && !isPressing;

    if (appMode === 'PLAYING' && isPressing && !guardian.isCaughtSequence()) {
      pressHoldMs += dt * 1000;
      if (pressHoldMs >= HOLD_THRESHOLD_MS) {
        isMoving = true;
        const deltaDist = stageConfig.walkSpeed * dt;
        const moveRes = map.advance(deltaDist, stageConfig.segmentLength);

        stepAccum += deltaDist;
        if (stepAccum >= 18) {
          stepAccum = 0;
          director.onStep();
          guardian.onPlayerStep();
          renderer.addRipple(0.5, 0.82, 85);
          AudioHook.onStep(map.depth);
        }

        if (moveRes.reachedExit) {
          markNormalClear(stageConfig.id);
          clearDetailEl.textContent = `夜の学校を脱出した。\n踏破深度: ${map.depth}`;
          setOverlay('CLEAR');
          AudioHook.onClear('normal');
        } else if (moveRes.reachedNode) {
          showCornerChoices();
        }
      }
    }

    director.update(now, isHiding);
    const gRes = guardian.update(dt, {
      isMoving,
      isHiding,
      atCorner: appMode === 'CORNER',
      director,
    });

    if (gRes.resetPlayer) {
      // 悪夢のループ：少し手前から静かにやり直し
      isPressing = false;
      pressHoldMs = 0;
      map.rewindSlightly();
      if (appMode === 'CORNER') {
        turnUI.classList.add('hidden');
        appMode = 'PLAYING';
      }
    }

    // 番人の接近気配を途切れた波紋で表現
    if (
      (guardian.state === 'PASSING' || guardian.state === 'OVERHEAD_PROBE') &&
      Math.random() < 0.04
    ) {
      renderer.addRipple(0.5, isHiding ? 0.18 : 0.42, 130);
    }

    renderer.updateRipples(dt);
    renderer.render({
      map,
      guardian,
      director,
      spriteLoader,
      stageAssets,
      isHiding,
      atCorner: appMode === 'CORNER',
      timeSec: now / 1000,
    });
  }

  requestAnimationFrame(loop);
}

// 初期化
(async function init() {
  updateTitleStatus();
  await Promise.all([spriteLoader.load(), stageAssets.load()]);
  if (!checkDeadmanOrPenalty()) {
    setOverlay('TITLE');
  }
  requestAnimationFrame(loop);
})();