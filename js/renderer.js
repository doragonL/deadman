import { STATES } from "./stateMachine.js";

const COLOR_BLACK = "#000000";
const COLOR_RED = "#A00D0D";

// 1-bit赤黒ディザリングパターン（粗・中・密）
function createDitherPattern({ size, cells, alpha }) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = COLOR_RED;
  for (let y = 0; y < size; y += cells) {
    for (let x = 0; x < size; x += cells) {
      const on = ((x / cells + y / cells) % 2 === 0);
      if (on) {
        ctx.globalAlpha = alpha;
        ctx.fillRect(x, y, cells, cells);
      }
    }
  }
  ctx.globalAlpha = 1;
  return canvas;
}

function createMissingImage() {
  const img = new Image();
  img.src = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
  return img;
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.time = 0;
    this.shake = 0;
    this.ditherCoarse = createDitherPattern({ size: 8, cells: 4, alpha: 0.36 });
    this.ditherMedium = createDitherPattern({ size: 8, cells: 2, alpha: 0.5 });
    this.ditherDense = createDitherPattern({ size: 8, cells: 1, alpha: 0.8 });
    this.assetStatus = {};
    this.guardianImages = {};
    this.currentSpriteKey = null;
    this.spriteSliceCache = new Map();
    this._resize();
    window.addEventListener("resize", () => this._resize());
  }

  _resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.canvas.width = Math.max(1, Math.floor(rect.width));
    this.canvas.height = Math.max(1, Math.floor(rect.height));
  }

  async loadGuardianImages(stage) {
    const base = stage.spriteBase;
    const png = `./assets/entities/${base}.png`;
    const jpg = `./assets/entities/${base}.jpg`;
    const record = { basePath: `./assets/entities/${base}`, status: "missing", img: null };
    this.assetStatus[base] = record;
    const pngImg = await this._loadImage(png);
    if (pngImg) {
      record.status = "ready";
      record.img = pngImg;
      this.guardianImages[base] = pngImg;
      return;
    }
    const jpgImg = await this._loadImage(jpg);
    if (jpgImg) {
      record.status = "ready";
      record.img = jpgImg;
      this.guardianImages[base] = jpgImg;
      return;
    }
    record.status = "missing";
    record.img = null;
  }

  _loadImage(url) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = url;
    });
  }

  // 画像を4分割してパーツ分割の2.5Dアニメーション用の画像を返す（縦に並んだ頭・胴・手・髪の順）
  _getGuardianSlices(img) {
    if (!img) return null;
    if (this.spriteSliceCache.has(img)) return this.spriteSliceCache.get(img);
    const sliceHeight = Math.floor(img.naturalHeight / 4);
    if (sliceHeight <= 0) return null;
    const slices = [];
    for (let i = 0; i < 4; i++) {
      const sliceCanvas = document.createElement("canvas");
      sliceCanvas.width = img.naturalWidth;
      sliceCanvas.height = sliceHeight;
      const ctx = sliceCanvas.getContext("2d");
      ctx.drawImage(img, 0, i * sliceHeight, img.naturalWidth, sliceHeight, 0, 0, img.naturalWidth, sliceHeight);
      slices.push(sliceCanvas);
    }
    this.spriteSliceCache.set(img, slices);
    return slices;
  }

  draw(machine, stage, globalDim) {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    this.time += 1 / 60;
    if (machine.state === STATES.EXPLORE) {
      this.shake = Math.min(1.5, this.shake + 0.25);
    } else {
      this.shake = Math.max(0, this.shake - 0.12);
    }
    const shakeX = this.shake * Math.sin(this.time * 38);
    const shakeY = this.shake * Math.cos(this.time * 29);

    // 微かな残像を残しつつ漆黒へ戻す（完全消去ではなくアナログホラー風の余韻）
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 0.82;
    ctx.fillStyle = COLOR_BLACK;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;

    if (globalDim <= 0.004) {
      ctx.fillStyle = COLOR_BLACK;
      ctx.fillRect(0, 0, w, h);
      return;
    }

    ctx.save();
    ctx.translate(shakeX, shakeY);

    const dist = machine.distance;
    const hideLean = machine.hideLean;

    // 視界が少し開ける／狭まる
    const horizon = h * (0.32 + 0.12 * hideLean);
    const vanishingX = w * 0.5;
    const floorTop = horizon;

    // 背景の校舎のシルエット（遠景）
    const farShift = (dist * 2.8) % 240;
    ctx.globalAlpha = 0.24;
    ctx.fillStyle = COLOR_RED;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.66);
    ctx.lineTo(w * 0.25, h * 0.66);
    ctx.lineTo(w * 0.25, h * 0.46);
    ctx.lineTo(w * 0.42, h * 0.46);
    ctx.lineTo(w * 0.42, h * 0.52);
    ctx.lineTo(w * 0.6, h * 0.52);
    ctx.lineTo(w * 0.6, h * 0.44);
    ctx.lineTo(w * 0.78, h * 0.44);
    ctx.lineTo(w * 0.78, h * 0.66);
    ctx.lineTo(w, h * 0.66);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;

    // 遠景の窓明かり（奥行きの奥の点滅）
    ctx.save();
    ctx.globalAlpha = 0.2 + 0.06 * Math.sin(this.time * 1.3);
    ctx.fillStyle = COLOR_RED;
    for (let i = 0; i < 6; i++) {
      const wx = ((i * 137 + farShift) % (w + 80)) - 40;
      const wy = h * (0.5 + (i % 3) * 0.02);
      ctx.fillRect(wx, wy, 5, 5);
    }
    ctx.restore();

    // 廊下の消失点と床・天井の構造線（中景）
    const wallTop = h * 0.16;
    const wallBottom = h * 0.78;
    ctx.strokeStyle = COLOR_RED;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, wallTop);
    ctx.lineTo(w, wallTop);
    ctx.moveTo(0, wallBottom);
    ctx.lineTo(w, wallBottom);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, wallTop);
    ctx.lineTo(vanishingX, floorTop);
    ctx.moveTo(w, wallTop);
    ctx.lineTo(vanishingX, floorTop);
    ctx.moveTo(0, wallBottom);
    ctx.lineTo(vanishingX, floorTop);
    ctx.moveTo(w, wallBottom);
    ctx.lineTo(vanishingX, floorTop);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // 3層パララックスで流れる廊下の区画
    const segments = stage.corridorSegments ?? [];
    const segWidth = w * 0.32;
    const corridorShift = (dist * 26) % segWidth;
    for (let i = -1; i < 4; i++) {
      const idx = ((Math.floor(dist / 2) + i) % segments.length + segments.length) % segments.length;
      const seg = segments[idx];
      if (!seg) continue;
      const rx0 = i * segWidth - corridorShift;
      const rx1 = rx0 + segWidth;
      const ty0 = h * 0.24;
      const ty1 = h * 0.7;
      const by0 = h * 0.3;
      const by1 = h * 0.66;
      const depthAlpha = Math.max(0.12, 1 - Math.abs(i - 1) * 0.28);
      if (seg.left === "window_far") {
        const wx0 = rx0 + segWidth * 0.14;
        const wx1 = rx0 + segWidth * 0.86;
        const wy0 = ty0 + (ty1 - ty0) * 0.1;
        const wy1 = ty1 - (ty1 - ty0) * 0.16;
        ctx.strokeStyle = COLOR_RED;
        ctx.globalAlpha = 0.5 * depthAlpha;
        ctx.lineWidth = 1;
        ctx.strokeRect(wx0, wy0, wx1 - wx0, wy1 - wy0);
        ctx.globalAlpha = 0.28 * depthAlpha;
        ctx.beginPath();
        ctx.moveTo((wx0 + wx1) / 2, wy0);
        ctx.lineTo((wx0 + wx1) / 2, wy1);
        ctx.moveTo(wx0, (wy0 + wy1) / 2);
        ctx.lineTo(wx1, (wy0 + wy1) / 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      if (seg.right === "locker") {
        const lx0 = rx0 + segWidth * 0.14;
        const lx1 = rx0 + segWidth * 0.86;
        const ly0 = ty0 + (ty1 - ty0) * 0.12;
        const ly1 = ty1 - (ty1 - ty0) * 0.2;
        ctx.strokeStyle = COLOR_RED;
        ctx.globalAlpha = 0.5 * depthAlpha;
        ctx.lineWidth = 1;
        ctx.strokeRect(lx0, ly0, lx1 - lx0, ly1 - ly0);
        ctx.globalAlpha = 0.3 * depthAlpha;
        ctx.beginPath();
        ctx.moveTo(lx0, ly0 + (ly1 - ly0) * 0.5);
        ctx.lineTo(lx1, ly0 + (ly1 - ly0) * 0.5);
        ctx.moveTo((lx0 + lx1) / 2, ly0);
        ctx.lineTo((lx0 + lx1) / 2, ly1);
        ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (seg.right === "bulletin") {
        const nt0 = ty0 + (by0 - ty0) * 0.26;
        const nb0 = ty0 + (by0 - ty0) * 0.56;
        const nt1 = ty1 + (by1 - ty1) * 0.26;
        const nb1 = ty1 + (by1 - ty1) * 0.56;
        ctx.strokeStyle = COLOR_RED;
        ctx.globalAlpha = 0.4 * depthAlpha;
        ctx.beginPath();
        ctx.moveTo(rx0, nt0);
        ctx.lineTo(rx1, nt1);
        ctx.lineTo(rx1, nb1);
        ctx.lineTo(rx0, nb0);
        ctx.closePath();
        ctx.stroke();
      } else if (seg.right === "classroom_door") {
        const dt0 = ty0 + (by0 - ty0) * 0.14;
        const dt1 = ty1 + (by1 - ty1) * 0.14;
        ctx.strokeStyle = COLOR_RED;
        ctx.globalAlpha = 0.46 * depthAlpha;
        ctx.beginPath();
        ctx.moveTo(rx0, dt0);
        ctx.lineTo(rx1, dt1);
        ctx.lineTo(rx1, by1);
        ctx.lineTo(rx0, by0);
        ctx.closePath();
        ctx.stroke();
      } else if (seg.right === "exit_sign") {
        const st0 = ty0 + (by0 - ty0) * 0.12;
        const sb0 = ty0 + (by0 - ty0) * 0.2;
        const st1 = ty1 + (by1 - ty1) * 0.12;
        const sb1 = ty1 + (by1 - ty1) * 0.2;
        const pulse = 0.45 + 0.4 * Math.sin(this.time * 2.2 + i);
        ctx.fillStyle = this.ditherDense;
        ctx.globalAlpha = pulse * depthAlpha;
        ctx.beginPath();
        ctx.moveTo(rx0, st0);
        ctx.lineTo(rx1, st1);
        ctx.lineTo(rx1, sb1);
        ctx.lineTo(rx0, sb0);
        ctx.closePath();
        ctx.fill();
      }
    }

    // 近景の床の窓明かり反射
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = COLOR_RED;
    for (let i = 0; i < 3; i++) {
      const fx = ((i * 260 + dist * 18) % (w + 200)) - 100;
      ctx.fillRect(fx, h * 0.74 + i * 8, 120, 2);
    }
    ctx.restore();

    // 潜伏時は手前の壁のディザリング質感を画面手前に押し出す
    this._drawForegroundHideWall(ctx, w, h, machine);

    // 番人の描画（画像を4分割してパーツごとに動かす2.5D）
    this._drawGuardian25D(ctx, w, h, machine, stage);

    // 波紋
    this._drawRipples(ctx, w, h, machine);

    ctx.restore();

    this._drawStatusText(ctx, w, h, machine, stage);
    this._drawMissingAssetNotice(ctx, w, h, stage);
  }

  _drawForegroundHideWall(ctx, w, h, machine) {
    const hideLean = machine.hideLean;
    if (hideLean <= 0.01) return;
    const base = Math.max(0, Math.min(1, hideLean));
    ctx.save();
    ctx.globalAlpha = Math.min(0.85, 0.52 + 0.33 * base);
    const wallY = h * (0.52 - 0.16 * base);
    ctx.fillStyle = this.ditherMedium;
    ctx.fillRect(-w * 0.05, wallY, w * 1.1, h - wallY);
    ctx.fillStyle = this.ditherDense;
    ctx.fillRect(-w * 0.05, wallY + h * 0.12, w * 1.1, h * 0.08);
    ctx.strokeStyle = COLOR_RED;
    ctx.globalAlpha = 0.28 * base;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, wallY);
    ctx.lineTo(w, wallY);
    ctx.stroke();
    ctx.restore();
  }

  _drawGuardian25D(ctx, w, h, machine, stage) {
    const img = this.guardianImages[stage.spriteBase];
    if (!img) return;
    const proximity = machine.guardianProximity;
    const alpha = Math.min(1, 0.08 + proximity * 0.92);
    const scale = 0.22 + proximity * 0.32;
    const width = w * scale;
    const height = width * (img.naturalHeight / img.naturalWidth || 1);
    const centerX = w * 0.5 + Math.sin(this.time * 0.9) * 8;
    const centerY = h * 0.46 + Math.sin(this.time * 1.3) * 4;
    const x = centerX - width / 2;
    const y = centerY - height / 2;
    const slices = this._getGuardianSlices(img);

    // 背景の廊下線と同化しすぎないよう、番人の背後に漆黒マスクを敷く
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = COLOR_BLACK;
    ctx.globalAlpha = Math.min(0.88, alpha * 0.95);
    ctx.fillRect(x - width * 0.44, y - height * 0.5, width * 0.88, height);
    ctx.globalAlpha = 1;

    // パーツ分割の2.5Dアニメーション描画
    ctx.save();
    ctx.globalAlpha = alpha;
    const headTilt = Math.sin(this.time * 1.1) * 0.06;
    const sway = Math.sin(this.time * 0.7) * 3;
    const tremble = Math.sin(this.time * 9) * 0.8;
    const hairWave = Math.sin(this.time * 2.1) * 1.2;
    if (slices && slices.length === 4) {
      const sliceH = height / 4;
      // 頭（傾き）
      ctx.save();
      ctx.translate(centerX, y + sliceH * 0.5);
      ctx.rotate(headTilt);
      ctx.drawImage(slices[0], -width / 2, -sliceH / 2, width, sliceH);
      ctx.restore();
      // 体（揺れ）
      ctx.save();
      ctx.translate(sway, 0);
      ctx.drawImage(slices[1], x, y + sliceH, width, sliceH);
      ctx.restore();
      // 手（指の震え）
      ctx.save();
      ctx.translate(tremble, 0);
      ctx.drawImage(slices[2], x, y + sliceH * 2, width, sliceH);
      ctx.restore();
      // 髪（揺らぎ）
      ctx.save();
      ctx.translate(hairWave, 0);
      ctx.drawImage(slices[3], x, y + sliceH * 3, width, sliceH);
      ctx.restore();
    } else {
      ctx.drawImage(img, x, y, width, height);
    }
    ctx.restore();
  }

  _drawRipples(ctx, w, h, machine) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = COLOR_RED;
    for (const ripple of machine.ripples) {
      ctx.globalAlpha = Math.max(0, 0.5 - ripple.radius / ripple.maxRadius);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.68, ripple.radius, ripple.angle, ripple.angle + ripple.len);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawStatusText(ctx, w, h, machine, stage) {
    const text = this._getStatusText(machine, stage);
    if (!text) return;
    ctx.save();
    ctx.fillStyle = "#c93a3a";
    ctx.font = "12px sans-serif";
    ctx.textAlign = "center";
    ctx.globalAlpha = 0.88;
    ctx.fillText(text, w * 0.5, h - 12);
    ctx.restore();
  }

  _getStatusText(machine, stage) {
    if (machine.state === STATES.CLEAR) return "表クリア：廊下の果てに着いた。";
    if (machine.state === STATES.ASLEEP) return "裏クリア：眠りに落ちた。";
    if (machine.state === STATES.CAUGHT) return "見つかった。";
    if (machine.state === STATES.APPROACH) return "何かが近づいている。";
    if (machine.state === STATES.PASSING) return "息を潜めてやり過ごす。";
    if (machine.state === STATES.HIDE) return "壁際に潜む。";
    return "";
  }

  _drawMissingAssetNotice(ctx, w, h, stage) {
    const record = this.assetStatus[stage.spriteBase];
    if (!record || record.status !== "missing") return;
    ctx.save();
    ctx.fillStyle = "#c93a3a";
    ctx.font = "9px sans-serif";
    ctx.textAlign = "left";
    ctx.globalAlpha = 0.72;
    ctx.fillText(`画像未配置: ${record.basePath}.png(.jpg)`, 8, h - 8);
    ctx.restore();
  }
}
