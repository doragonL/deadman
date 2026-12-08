import { STAGES } from "./data/stages.js";
import { loadProgress, saveStageResult } from "./storage.js";
import { InputController } from "./input.js";
import { StateMachine, STATES } from "./stateMachine.js";
import { Renderer } from "./renderer.js";
import { AudioEngine } from "./audio.js";

const canvas = document.getElementById("game-canvas");
const stageListEl = document.getElementById("stage-list");
const statusTextEl = document.getElementById("status-text");
const backButton = document.getElementById("back-button");
const hintEl = document.getElementById("hint");

const audio = new AudioEngine();
const renderer = new Renderer(canvas);
const input = new InputController(canvas);
input.attach();

let progress = loadProgress();
let currentStageIndex = 0;
let machine = null;
let isRunning = false;
let globalDim = 1;
let lastTime = performance.now();

function renderStageList() {
  stageListEl.innerHTML = "";
  STAGES.forEach((stage, index) => {
    const unlocked = stage.implemented && index <= progress.unlockedIndex;
    const button = document.createElement("button");
    button.className = "stage-item" + (unlocked ? "" : " locked");
    button.innerHTML = `<span>${stage.title}</span><span class="badge">${unlocked ? stage.subtitle : stage.implemented ? "準備中" : "次フェーズ"}</span>`;
    button.addEventListener("click", () => {
      if (!unlocked) return;
      startStage(index);
    });
    stageListEl.appendChild(button);
  });
}

function showTitle() {
  isRunning = false;
  machine = null;
  renderStageList();
  statusTextEl.textContent = "寝息が聞こえる。歩くほど、見つかる。";
  if (hintEl) hintEl.style.display = "block";
}

async function startStage(index) {
  currentStageIndex = index;
  const stage = STAGES[index];
  machine = new StateMachine(stage);
  machine.onStateChange = (state) => {
    audio.onStateChange(state, stage);
    if (state === STATES.CLEAR) {
      progress = saveStageResult(stage.id, { clear: "front" });
      renderStageList();
    }
    if (state === STATES.CAUGHT) {
      statusTextEl.textContent = "見つかった。";
    }
  };
  machine.onStep = () => audio.onStep();
  machine.onRipple = (intensity) => audio.onRipple(intensity);
  machine.onAsleep = () => {
    progress = saveStageResult(stage.id, { clear: "back" });
    renderStageList();
    statusTextEl.textContent = "裏クリア：眠りに落ちた。";
  };
  machine.onCaught = () => {
    statusTextEl.textContent = "見つかった。";
  };
  machine.onClear = () => {
    statusTextEl.textContent = "表クリア：廊下の果てに着いた。";
  };
  await renderer.loadGuardianImages(stage);
  isRunning = true;
  if (hintEl) hintEl.style.display = "none";
}

backButton.addEventListener("click", () => showTitle());
input.onHoldStart = () => {
  audio.unlock();
};
input.onHoldEnd = () => {};
renderStageList();

function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (isRunning && machine) {
    machine.update(dt, input.isHolding);
    if (machine.state === STATES.HIDE) {
      globalDim = Math.max(0, globalDim - dt * 0.008);
    } else {
      globalDim = Math.min(1, globalDim + dt * 0.02);
    }
    renderer.draw(machine, STAGES[currentStageIndex], globalDim);
  } else {
    const dummyMachine = new StateMachine(STAGES[currentStageIndex]);
    renderer.draw(dummyMachine, STAGES[currentStageIndex], 1);
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
