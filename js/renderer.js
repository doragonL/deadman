import { STATES } from "./stateMachine.js";

const COLOR_BLACK = "#000000";
const COLOR_RED = "#A00D0D";

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.images = new Map();
    this.width = 0;
    this.height = 0;
    this.time = 0;

    this.resize();
    window.addEventListener("resize", () => this.resize());
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
  }

  preloadStage(stage) {
    const src = stage.guardian.sprite;
    if (this.images.has(src)) return;
    const img = new Image();
    const record = { img, loaded: false, failed: false };
    img.onload = () => {
      record.loaded = true;
    };
    img.onerror = () => {
      record.failed = true;
    };
    img.src = src;
    this.images.set(src, record);
  }

  draw(dt, machine, input) {
    this.time += dt;
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    // 画面全体を深黒でクリア
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.fillStyle = COLOR_BLACK;
    ctx.fillRect(0, 0, w, h);

    // Sleep Dimmer：HIDE継続で輝度を緩やかに落とし、ASLEEPで30秒かけて0へ
    let globalDim = 1;
    if (machine.state === STATES.HIDE) {
      const sleepRatio = Math.min(1, input.idleSec / machine.stage.sleepThresholdSec);
      const breath = 0.5 + 0.5 * Math.sin(this.time * (Math.PI / 3.2));
      const baseDim = 1 - sleepRatio * 0.72;
      globalDim = Math.max(0.14, baseDim * (0.7 + 0.3 * breath));
    } else if (machine.state === STATES.ASLEEP) {
      globalDim = Math.max(0, 0.28 * (1 - machine.sleepFade));
    } else if (machine.state === STATES.CAUGHT) {
      // 発見後の静かなフェードアウト（白フラッシュなし）
      const fadeOut = Math.max(0, 1 - Math.max(0, machine.stateTime - 1.6) / 1.0);
      globalDim = fadeOut;
    }

    if (globalDim <= 0.004) return;

    // 前進時の微かな縦揺れ & 壁際への寄り
    const walkBob =
      machine.state === STATES.EXPLORE || (machine.state === STATES.APPROACH && input.isHolding)
        ? Math.sin(machine.stepAccum * Math.PI) * 5
        : 0;
    const leanX = -machine.hideLean * (w * 0.14);

    ctx.save();
    ctx.translate(leanX, walkBob);

    // 1. 最小限の環境1-bit線画
    this._drawEnvironmentProp(ctx, w, h, machine, globalDim);

    // 2. 2.5Dパーツ分割アニメーションによる番人描画
    this._drawGuardian25D(ctx, w, h, machine, globalDim);

    ctx.restore();

    // 3. 壁際潜伏時の手前の壁（漆黒＋1pxの赤縁）
    if (machine.hideLean > 0.04) {
      const wallW = Math.floor(w * 0.26 * machine.hideLean);
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      ctx.fillStyle = COLOR_BLACK;
      ctx.fillRect(0, 0, wallW, h);
      ctx.globalAlpha = 0.45 * globalDim;
      ctx.fillStyle = COLOR_RED;
      ctx.fillRect(wallW, 0, 1, h);
    }

    // 4. 途切れた円弧の波紋（Broken Arc Ripples）
    this._drawRipples(ctx, w, h, machine, globalDim);

    // 5. 下部の静かな状態表示
    this._drawStatusText(ctx, w, h, machine, globalDim);
  }

  _drawEnvironmentProp(ctx, w, h, machine, globalDim) {
    const phase = ((machine.steps + machine.stepAccum) % 4) / 4;
    const scale = 0.44 + phase * 0.86;
    const cx = w * 0.5;
    const cy = h * 0.48;
    const bw = w * 0.54 * scale;
    const bh = h * 0.42 * scale;

    ctx.save();
    ctx.strokeStyle = COLOR_RED;
    ctx.lineWidth = 1;
    ctx.globalAlpha = (0.12 + phase * 0.24) * globalDim;

    const type = machine.stage.propType;
    if (type === "window") {
      const x = Math.floor(cx - bw * 0.65);
      const y = Math.floor(cy - bh * 0.55);
      const ww = Math.floor(bw * 0.55);
      const wh = Math.floor(bh);
      ctx.strokeRect(x, y, ww, wh);
      ctx.beginPath();
      ctx.moveTo(x, Math.floor(y + wh * 0.5));
      ctx.lineTo(x + ww, Math.floor(y + wh * 0.5));
      ctx.stroke();
    } else if (type === "shelf") {
      const x = Math.floor(cx - bw * 0.6);
      const y = Math.floor(cy - bh * 0.4);
      for (let i = 0; i < 4; i++) {
        const ly = Math.floor(y + (bh * i) / 3);
        ctx.beginPath();
        ctx.moveTo(x, ly);
        ctx.lineTo(Math.floor(x + bw * 1.2), ly);
        ctx.stroke();
      }
    } else if (type === "torii") {
      const topY = Math.floor(cy - bh * 0.55);
      ctx.beginPath();
      ctx.moveTo(Math.floor(cx - bw * 0.72), topY);
      ctx.lineTo(Math.floor(cx + bw * 0.72), topY);
      ctx.moveTo(Math.floor(cx - bw * 0.42), topY);
      ctx.lineTo(Math.floor(cx - bw * 0.42), Math.floor(cy + bh * 0.65));
      ctx.moveTo(Math.floor(cx + bw * 0.42), topY);
      ctx.lineTo(Math.floor(cx + bw * 0.42), Math.floor(cy + bh * 0.65));
      ctx.stroke();
    } else if (type === "door") {
      const slitW = Math.max(14, Math.floor(bw * 0.16));
      ctx.strokeRect(
        Math.floor(cx - slitW / 2),
        Math.floor(cy - bh * 0.7),
        slitW,
        Math.floor(bh * 1.4)
      );
    } else {
      ctx.beginPath();
      ctx.moveTo(Math.floor(cx - bw * 0.52), Math.floor(cy - bh * 0.7));
      ctx.lineTo(Math.floor(cx - bw * 0.52), Math.floor(cy + bh * 0.7));
      ctx.moveTo(Math.floor(cx + bw * 0.52), Math.floor(cy - bh * 0.7));
      ctx.lineTo(Math.floor(cx + bw * 0.52), Math.floor(cy + bh * 0.7));
      ctx.stroke();
    }

    ctx.restore();
  }

  _drawGuardian25D(ctx, w, h, machine, globalDim) {
    let baseAlpha = 0;
    let scale = 0.55;
    let offsetX = 0;
    let motionIntensity = 1;

    if (machine.state === STATES.APPROACH) {
      const p = machine.approachProgress;
      const flicker = 0.78 + 0.22 * Math.sin(this.time * (5 + p * 8));
      baseAlpha = Math.max(0, (p - 0.28) / 0.72) * 0.62 * flicker;
      scale = 0.4 + p * 0.34;
      offsetX = -machine.passingDir * (1 - p) * w * 0.22;
      motionIntensity = 0.8 + p * 0.5;
    } else if (machine.state === STATES.PASSING) {
      const p = machine.passingProgress;
      const arc = Math.sin(p * Math.PI);
      const driftFlicker = 0.88 + 0.12 * Math.sin(this.time * 4.5);
      baseAlpha = (0.28 + arc * 0.72) * driftFlicker;
      scale = 0.74 + arc * 0.18;
      offsetX = (p - 0.5) * w * 0.78 * machine.passingDir;
      motionIntensity = 1.15;
    } else if (machine.state === STATES.CAUGHT) {
      const loom = Math.min(1, machine.stateTime / 0.8);
      baseAlpha = 0.92;
      scale = 0.95 + loom * 0.28;
      offsetX = 0;
      motionIntensity = 1.65;
    } else {
      return;
    }

    const alpha = Math.min(1, baseAlpha * globalDim);
    if (alpha <= 0.01) return;

    const guardian = machine.stage.guardian;
    const record = this.images.get(guardian.sprite);
    const centerX = w * 0.5 + offsetX;
    const centerY = h * guardian.originY + Math.sin(this.time * 0.9) * 6;
    const baseSize = Math.min(w, h) * 0.76 * scale;

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = alpha;

    if (record && record.loaded) {
      // 画像を定義済みパーツ（頭・体・手・髪/袖）に分割して2.5Dアニメーション合成
      const img = record.img;
      const imgAspect = img.width / img.height;
      const totalW = imgAspect >= 1 ? baseSize : baseSize * imgAspect;
      const totalH = imgAspect >= 1 ? baseSize / imgAspect : baseSize;

      for (const part of guardian.parts) {
        const t = this.time * motionIntensity + part.phase;
        const dx = Math.sin(t * part.swayFreq) * part.swayX * scale;
        const dy = Math.cos(t * (part.swayFreq * 0.85)) * part.swayY * scale;
        const trembleX = part.tremble ? (Math.sin(this.time * 26 + part.phase) * part.tremble * scale) : 0;
        const trembleY = part.tremble ? (Math.cos(this.time * 31 + part.phase) * part.tremble * scale) : 0;
        const rot = Math.sin(t * part.rotFreq) * part.rotAmp;

        const sx = Math.floor(part.sx * img.width);
        const sy = Math.floor(part.sy * img.height);
        const sw = Math.floor(part.sw * img.width);
        const sh = Math.floor(part.sh * img.height);
        const dw = part.sw * totalW;
        const dh = part.sh * totalH;

        const px = centerX + part.ox * totalW + dx + trembleX;
        const py = centerY + part.oy * totalH + dy + trembleY;

        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(rot);
        ctx.drawImage(img, sx, sy, sw, sh, -dw / 2, -dh / 2, dw, dh);
        ctx.restore();
      }
    } else {
      // 画像未配置時でもパーツ別に動く1-bitプロシージャル番人を描画
      this._drawProceduralGuardian25D(ctx, centerX, centerY, baseSize, guardian.silhouetteType, motionIntensity);
    }

    ctx.restore();
  }

  _drawProceduralGuardian25D(ctx, cx, cy, size, type, intensity) {
    const t = this.time * intensity;
    const s = size * 0.45;
    ctx.strokeStyle = COLOR_RED;
    ctx.fillStyle = COLOR_RED;
    ctx.lineWidth = Math.max(1, Math.floor(size * 0.008));

    // 体（ゆっくり揺れる）
    ctx.save();
    ctx.translate(cx + Math.sin(t * 0.6) * 4, cy + Math.cos(t * 0.5) * 3);
    ctx.rotate(Math.sin(t * 0.45) * 0.04);
    ctx.beginPath();
    if (type === "upside_down") {
      ctx.moveTo(-s * 0.35, -s * 0.35);
      ctx.lineTo(s * 0.35, -s * 0.35);
      ctx.lineTo(s * 0.16, 0);
      ctx.lineTo(-s * 0.16, 0);
      ctx.closePath();
    } else {
      ctx.moveTo(-s * 0.28, -s * 0.1);
      ctx.lineTo(s * 0.28, -s * 0.1);
      ctx.lineTo(s * 0.42, s * 0.78);
      ctx.lineTo(-s * 0.42, s * 0.78);
      ctx.closePath();
    }
    ctx.stroke();
    ctx.restore();

    // 頭（不自然に傾く）
    const headY = type === "upside_down" ? cy + s * 0.18 : cy - s * 0.34;
    ctx.save();
    ctx.translate(cx + Math.sin(t * 0.85) * 3, headY + Math.cos(t * 0.7) * 3);
    ctx.rotate(Math.sin(t * 0.65) * 0.22);
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.2, s * 0.26, 0, 0, Math.PI * 2);
    ctx.stroke();
    // 目のない空洞
    ctx.fillRect(-s * 0.09, -s * 0.04, s * 0.06, s * 0.07);
    ctx.fillRect(s * 0.03, -s * 0.04, s * 0.06, s * 0.07);
    // 揺れる髪（逆さま・神職）
    if (type === "upside_down" || type === "shrine_priest") {
      for (let i = -3; i <= 3; i++) {
        const sway = Math.sin(t * 1.3 + i * 0.7) * s * 0.06;
        ctx.beginPath();
        ctx.moveTo(i * s * 0.05, s * 0.2);
        ctx.quadraticCurveTo(i * s * 0.06 + sway, s * 0.42, i * s * 0.05 - sway, s * 0.62);
        ctx.stroke();
      }
    }
    ctx.restore();

    // 左右の手と震える指
    const sides = [-1, 1];
    for (const side of sides) {
      const trembleX = Math.sin(this.time * 24 + side) * 2.2;
      const trembleY = Math.cos(this.time * 29 + side) * 2.2;
      const handX = cx + side * s * 0.46 + trembleX;
      const handY = cy + (type === "upside_down" ? -s * 0.08 : s * 0.18) + Math.sin(t * 1.1 + side) * 6 + trembleY;

      ctx.save();
      ctx.translate(handX, handY);
      ctx.rotate(side * 0.25 + Math.sin(t * 1.4 + side) * 0.12);
      for (let f = -2; f <= 2; f++) {
        const fingerTremble = Math.sin(this.time * 18 + f + side) * 0.08;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(
          Math.sin(f * 0.22 + fingerTremble) * s * 0.26,
          Math.cos(f * 0.22 + fingerTremble) * s * 0.28
        );
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  _drawRipples(ctx, w, h, machine, globalDim) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = COLOR_RED;
    ctx.lineWidth = 1;

    for (const rp of machine.ripples) {
      ctx.globalAlpha = rp.alpha * 0.85 * globalDim;
      const rx = rp.x * w;
      const ry = rp.y * h;
      for (const seg of rp.segments) {
        ctx.beginPath();
        ctx.arc(rx, ry, rp.r, seg.start, seg.end);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  _drawStatusText(ctx, w, h, machine, globalDim) {
    let text = "";
    if (machine.state === STATES.EXPLORE) {
      text = "歩いている……";
    } else if (machine.state === STATES.HIDE) {
      text = machine.stage.hideLabel;
    } else if (machine.state === STATES.APPROACH) {
      text = "何かが近づいている";
    } else if (machine.state === STATES.PASSING) {
      text = "すぐ近くを通り過ぎている……";
    } else if (machine.state === STATES.CAUGHT) {
      text = "気配を悟られた";
    } else if (machine.state === STATES.ASLEEP) {
      text = "おやすみなさい";
    }

    if (!text) return;

    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 0.6 * globalDim;
    ctx.fillStyle = COLOR_RED;
    ctx.font = "12px monospace";
    ctx.textAlign = "center";
    ctx.fillText(text, w * 0.5, h - 40);
    ctx.restore();
  }
}
