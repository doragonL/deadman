import { STAGES } from "./data/stages.js";
import { loadProgress, saveStageResult } from "./storage.js";
import { InputController } from "./input.js";
import { AudioEngine } from "./audio.js";
import { GameStateMachine, STATES } from "./stateMachine.js";
import { Renderer } from "./renderer.js";

const appEl = document.getElementById("app");
const canvas = document.getElementById("game-canvas");
const menuOverlay = document.getElementById("menu-overlay");
const stageListEl = document.getElementById("stage-list");
const hudEl = document.getElementById("hud");
const hudStageEl = document.getElementById("hud-stage");
const hudStepsEl = document.getElementById("hud-steps");
const clearOverlay = document.getElementById("clear-overlay");
const clearTitleEl = document.getElementById("clear-title");
const clearDescEl = document.getElementById("clear-desc");
const btnBack = document.getElementById("btn-back");
const btnClearMenu = document.getElementById("btn-clear-menu");

const renderer = new Renderer(canvas);
const input = new InputController(appEl);
const audio = new AudioEngine();
input.onFirstInteract = () => audio.unlock();

let currentStage = null;
let currentStageIndex = 0;
let machine = null;
let lastTime = performance.now();

function renderMenu() {
  const progress = loadProgress();
  stageListEl.innerHTML = "";

  STAGES.forEach((stage, index) => {
    const unlocked = index <= progress.unlockedIndex;
    const rec = progress.stages[stage.id] || { clear: false, asleep: false };

    const li = document.createElement("li");
    li.className = unlocked ? "stage-item" : "stage-item locked";
    li.innerHTML = `
      <div>
        <div class="stage-name">${stage.title}</div>
        <div class="stage-sub">${unlocked ? stage.subtitle : "前の場所を終えると開く"}</div>
      </div>
      <div class="stage-badges">
        <span class="badge ${rec.clear ? "done" : ""}">踏破</span>
        <span class="badge ${rec.asleep ? "done" : ""}">入眠</span>
      </div>
    `;

    if (unlocked) {
      li.addEventListener("click", () => startStage(stage, index));
    }
    stageListEl.appendChild(li);
  });
}

function startStage(stage, index) {
  currentStage = stage;
  currentStageIndex = index;
  renderer.preloadStage(stage);
  input.reset();

  machine = new GameStateMachine(stage, audio, {
    onClear: () => {
      saveStageResult(stage.id, index, "clear");
      clearTitleEl.textContent = "夜が明けた";
      clearDescEl.textContent = `${stage.title}を抜け出した。`;
      clearOverlay.classList.remove("hidden");
    },
    onAsleep: () => {
      // 寝落ち時は画面を起こさず、裏クリアのみ静かに保存して完全漆黒へ落とす
      saveStageResult(stage.id, index, "asleep");
      hudEl.classList.add("hidden");
    }
  });

  menuOverlay.classList.add("hidden");
  clearOverlay.classList.add("hidden");
  hudEl.classList.remove("hidden");
  hudStageEl.textContent = stage.title;
  hudStepsEl.textContent = `0 / ${stage.goalSteps}`;
}

function backToMenu() {
  machine = null;
  currentStage = null;
  input.reset();
  hudEl.classList.add("hidden");
  clearOverlay.classList.add("hidden");
  renderMenu();
  menuOverlay.classList.remove("hidden");
}

btnBack.addEventListener("click", backToMenu);
btnClearMenu.addEventListener("click", backToMenu);

function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (machine) {
    input.update(dt);
    machine.update(dt, input);
    renderer.draw(dt, machine, input);
    if (machine.state !== STATES.ASLEEP) {
      hudStepsEl.textContent = `${machine.steps} / ${currentStage.goalSteps}`;
    }
  }

  requestAnimationFrame(loop);
}

renderMenu();
requestAnimationFrame(loop);
