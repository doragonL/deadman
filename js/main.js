// DEADMAN — メインループ / ステートマシン
// 状態: explore(探索) / hide(潜伏) / approach(番人接近) / pass(通過) / found(発見) / sleep(寝落ち)
// 表クリア: 出口に到達 / 裏クリア: 一定時間無操作で寝落ち
// 色は漆黒 #000000 と暗赤 #A00D0D のみ

import { STAGES } from "./stages.js";
import { initAudio } from "./audio.js";

const BLACK = "#000000";
const RED = "#A00D0D";
const SLEEP_AFTER_MS = 60000; // 無操作60秒で寝落ち(裏クリア)

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

let W = 0, H = 0;
function resize() {
  W = canvas.width = window.innerWidth;
  H = canvas.height = window.innerHeight;
}
window.addEventListener("resize", resize);
resize();

const game = {
  state: "explore",
  stageIndex: 0,
  stage: null,
  player: { x: 0, y: 0, r: 0.012, moving: false },
  guardian: { x: 0, y: 0, wp: 0, pauseUntil: 0 },
  detection: 0,       // 0..1 満タンで発見
  touch: null,         // {x, y} 正規化座標
  lastInputAt: performance.now(),
  stateChangedAt: performance.now(),
  fade: 0,             // 寝落ち時の暗転 0..1
};

function loadStage(i) {
  const s = STAGES[i];
  game.stage = s;
  game.stageIndex = i;
  game.player.x = s.playerStart.x;
  game.player.y = s.playerStart.y;
  game.player.moving = false;
  game.guardian.x = s.patrol[0].x;
  game.guardian.y = s.patrol[0].y;
  game.guardian.wp = 1;
  game.detection = 0;
  game.fade = 0;
  setState("explore");
}

function setState(next) {
  game.state = next;
  game.stateChangedAt = performance.now();
}

// ---- 入力: 押している間、指の方向へ進む(片手操作) ----
function toNorm(e) {
  const t = e.touches ? e.touches[0] : e;
  return { x: t.clientX / W, y: t.clientY / H };
}
function onDown(e) {
  game.touch = toNorm(e);
  game.lastInputAt = performance.now();
  e.preventDefault();
}
function onMove(e) {
  if (game.touch) {
    game.touch = toNorm(e);
    game.lastInputAt = performance.now();
  }
  e.preventDefault();
}
function onUp() { game.touch = null; }
canvas.addEventListener("touchstart", onDown, { passive: false });
canvas.addEventListener("touchmove", onMove, { passive: false });
canvas.addEventListener("touchend", onUp);
canvas.addEventListener("mousedown", onDown);
canvas.addEventListener("mousemove", onMove);
window.addEventListener("mouseup", onUp);

// ---- 衝突判定(壁は正規化矩形) ----
function hitsWall(x, y, r) {
  for (const w of game.stage.walls) {
    if (x + r > w.x && x - r < w.x + w.w && y + r > w.y && y - r < w.y + w.h) return true;
  }
  return x < r || x > 1 - r || y < r || y > 1 - r;
}

function moveEntity(ent, tx, ty, speed, dt) {
  const dx = tx - ent.x, dy = ty - ent.y;
  const d = Math.hypot(dx, dy);
  if (d < 0.005) return true;
  const step = Math.min(d, speed * dt);
  const nx = ent.x + (dx / d) * step;
  const ny = ent.y + (dy / d) * step;
  if (!hitsWall(nx, ent.y, ent.r)) ent.x = nx;
  if (!hitsWall(ent.x, ny, ent.r)) ent.y = ny;
  return d - step < 0.005;
}

function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

let lastT = performance.now();
function update(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000);
  lastT = now;
  const s = game.stage;
  const g = game.guardian;
  const p = game.player;

  if (game.state === "found" || game.state === "sleep") {
    game.fade = Math.min(1, game.fade + dt / 3);
    requestAnimationFrame(update);
    render();
    return;
  }

  // プレイヤー移動
  p.moving = false;
  if (game.touch) {
    const before = { x: p.x, y: p.y };
    moveEntity(p, game.touch.x, game.touch.y, 0.14, dt);
    p.moving = Math.hypot(p.x - before.x, p.y - before.y) > 0.0001;
  }

  // 番人の巡回
  if (now >= g.pauseUntil) {
    const target = s.patrol[g.wp];
    if (moveEntity(g, target.x, target.y, s.guardian.speed, dt)) {
      g.wp = (g.wp + 1) % s.patrol.length;
      g.pauseUntil = now + 1200 + Math.random() * 2000;
    }
  }

  // 発見判定: 番人の視界内で動くと detection 上昇、静止で減衰
  const d = dist(p, g);
  const inSight = d < s.guardian.sight;
  if (inSight && p.moving) game.detection += dt * 1.4;
  else game.detection = Math.max(0, game.detection - dt * 0.35);

  if (game.detection >= 1) { setState("found"); return requestAnimationFrame(update), render(); }

  // 状態遷移(表示用ラベル)
  if (inSight && !p.moving) setStateSilently("hide");
  else if (d < s.guardian.sight * 1.8) setStateSilently("approach");
  else setStateSilently("explore");

  // 出口 = 表クリア
  const ex = s.exit;
  if (p.x > ex.x && p.x < ex.x + ex.w && p.y > ex.y && p.y < ex.y + ex.h) {
    if (game.stageIndex + 1 < STAGES.length) loadStage(game.stageIndex + 1);
    else loadStage(0); // 全ステージ後は最初へ(仮)
  }

  // 無操作 = 寝落ち(裏クリア)
  if (now - game.lastInputAt > SLEEP_AFTER_MS) setState("sleep");

  requestAnimationFrame(update);
  render();
}

function setStateSilently(next) {
  if (game.state !== next && game.state !== "found" && game.state !== "sleep") {
    game.state = next;
    game.stateChangedAt = performance.now();
  }
}

// ---- 描画: 1-bit 赤黒 ----
function render() {
  const s = game.stage;
  ctx.fillStyle = BLACK;
  ctx.fillRect(0, 0, W, H);
  const px = (v) => v * W, py = (v) => v * H;

  // 壁
  ctx.fillStyle = RED;
  ctx.globalAlpha = 0.5;
  for (const w of s.walls) ctx.fillRect(px(w.x), py(w.y), px(w.w), py(w.h));
  ctx.globalAlpha = 1;

  // 出口
  ctx.strokeStyle = RED;
  ctx.lineWidth = 1;
  ctx.strokeRect(px(s.exit.x), py(s.exit.y), px(s.exit.w), py(s.exit.h));

  // 番人: 近づくほど濃く
  const d = dist(game.player, game.guardian);
  const alpha = Math.max(0.12, 1 - d / 0.6);
  ctx.fillStyle = RED;
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.arc(px(game.guardian.x), py(game.guardian.y), px(0.016), 0, Math.PI * 2);
  ctx.fill();
  // 視界
  ctx.globalAlpha = alpha * 0.15;
  ctx.beginPath();
  ctx.arc(px(game.guardian.x), py(game.guardian.y), px(s.guardian.sight), 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // プレイヤー
  ctx.fillStyle = RED;
  ctx.beginPath();
  ctx.arc(px(game.player.x), py(game.player.y), px(game.player.r), 0, Math.PI * 2);
  ctx.fill();

  // 発見メーター(画面上端の細い線)
  if (game.detection > 0) {
    ctx.fillStyle = RED;
    ctx.fillRect(0, 0, W * game.detection, 2);
  }

  // ステージ名(開始直後のみ薄く)
  if (performance.now() - game.stateChangedAt < 2500 && game.state === "explore") {
    ctx.fillStyle = RED;
    ctx.globalAlpha = 0.6;
    ctx.font = "14px serif";
    ctx.textAlign = "center";
    ctx.fillText(s.name + " — " + s.guardian.name, W / 2, H - 24);
    ctx.globalAlpha = 1;
  }

  // 発見/寝落ちの暗転
  if (game.fade > 0) {
    ctx.fillStyle = BLACK;
    ctx.globalAlpha = game.fade;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
  }
}

initAudio();
loadStage(0);
requestAnimationFrame(update);
