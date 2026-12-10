const BLACK = '#000000';
const RED = '#A00D0D';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.ripples = [];
    this.ditherPatterns = {};
    this._initDitherPatterns();
    this.resize();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = Math.floor(window.innerWidth);
    this.h = Math.floor(window.innerHeight);
    this.canvas.width = Math.floor(this.w * dpr);
    this.canvas.height = Math.floor(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
  }

  // 完全2色のディザパターン（粗・中・密、および眠気時の黒間引き）
  _initDitherPatterns() {
    const makePattern = (size, drawFn) => {
      const off = document.createElement('canvas');
      off.width = size;
      off.height = size;
      const octx = off.getContext('2d');
      drawFn(octx, size);
      return this.ctx.createPattern(off, 'repeat');
    };

    // 赤ディザ（粗・中・密）
    this.ditherPatterns.redSparse = makePattern(8, (c) => {
      c.fillStyle = RED;
      c.fillRect(0, 0, 1, 1);
      c.fillRect(4, 4, 1, 1);
    });
    this.ditherPatterns.redMid = makePattern(4, (c) => {
      c.fillStyle = RED;
      c.fillRect(0, 0, 1, 1);
      c.fillRect(2, 2, 1, 1);
    });
    this.ditherPatterns.redDense = makePattern(2, (c) => {
      c.fillStyle = RED;
      c.fillRect(0, 0, 1, 1);
    });

    // 眠気時の暗赤輝度低下用（#000000 の黒ドットを重ねて輝度を落とす）
    this.ditherPatterns.dim1 = makePattern(4, (c) => {
      c.fillStyle = BLACK;
      c.fillRect(1, 0, 1, 1);
      c.fillRect(3, 2, 1, 1);
    });
    this.ditherPatterns.dim2 = makePattern(2, (c) => {
      c.fillStyle = BLACK;
      c.fillRect(0, 0, 1, 1);
    });
    this.ditherPatterns.dim3 = makePattern(2, (c) => {
      c.fillStyle = BLACK;
      c.fillRect(0, 0, 2, 1);
      c.fillRect(0, 1, 1, 1);
    });
  }

  addRipple(xNorm, yNorm, maxRadius = 110) {
    this.ripples.push({
      x: xNorm,
      y: yNorm,
      r: 8,
      maxR: maxRadius,
      seed: Math.random() * Math.PI * 2,
    });
  }

  updateRipples(dt) {
    for (const rp of this.ripples) {
      rp.r += 70 * dt;
    }
    this.ripples = this.ripples.filter((rp) => rp.r < rp.maxR);
  }

  _calcCoverRect(srcW, srcH, dstW, dstH) {
    const srcRatio = srcW / srcH;
    const dstRatio = dstW / dstH;
    let dw = dstW;
    let dh = dstH;
    let dx = 0;
    let dy = 0;

    if (srcRatio > dstRatio) {
      dh = dstH;
      dw = dstH * srcRatio;
      dx = (dstW - dw) / 2;
    } else {
      dw = dstW;
      dh = dstW / srcRatio;
      dy = (dstH - dh) / 2;
    }
    return { dx, dy, dw, dh };
  }

  _drawCoverImage(ctx, img, w, h) {
    if (!img || !img.naturalWidth || !img.naturalHeight) return false;
    const { dx, dy, dw, dh } = this._calcCoverRect(
      img.naturalWidth,
      img.naturalHeight,
      w,
      h
    );
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, Math.floor(dx), Math.floor(dy), Math.floor(dw), Math.floor(dh));
    return true;
  }

  _drawStripFrameFull(ctx, stripLoader, frameIndex, w, h) {
    if (!stripLoader || !stripLoader.loaded || !stripLoader.image) return false;
    const fw = Math.floor(stripLoader.image.naturalWidth / stripLoader.frameCount);
    const fh = stripLoader.image.naturalHeight;
    if (fw <= 0 || fh <= 0) return false;
    const { dx, dy, dw, dh } = this._calcCoverRect(fw, fh, w, h);
    return stripLoader.drawFrame(ctx, frameIndex, dx, dy, dw, dh);
  }

  _calcStripFrameIndex(guardian, frameCount = 4) {
    const dur = guardian.stateDuration > 0 ? guardian.stateDuration : 1;
    const ratio = Math.max(0, Math.min(0.9999, guardian.stateTimer / dur));
    return Math.floor(ratio * frameCount);
  }

  // 現在の状態に対応する背景画像を描画（未読み込み時は false を返してプログラム描画へフォールバック）
  _drawBackgroundImage(ctx, w, h, map, guardian, stageAssets, isHiding, atCorner) {
    if (!stageAssets) return false;

    const isWindowEvent =
      guardian.state === 'OVERHEAD_CRACK' ||
      guardian.state === 'OVERHEAD_SHATTER' ||
      guardian.state === 'OVERHEAD_PROBE' ||
      guardian.state === 'MID_WINDOW_BREAK';

    if (isWindowEvent) {
      const winImg = stageAssets.getBackground('windowCrack');
      if (winImg) return this._drawCoverImage(ctx, winImg, w, h);
    }

    if (isHiding) {
      const endImg = stageAssets.getBackground('corridorEnd');
      if (endImg) return this._drawCoverImage(ctx, endImg, w, h);
      return false;
    }

    const facingExit =
      typeof map.isFacingExitCorridor === 'function' && map.isFacingExitCorridor();

    if (atCorner) {
      if (facingExit) {
        const exitImg = stageAssets.getBackground('exitDoor');
        if (exitImg) return this._drawCoverImage(ctx, exitImg, w, h);
      }
      if (typeof map.getTurnOptions === 'function') {
        const opts = map.getTurnOptions();
        if (opts && !opts.left && !opts.straight && !opts.right) {
          const endImg = stageAssets.getBackground('corridorEnd');
          if (endImg) return this._drawCoverImage(ctx, endImg, w, h);
        }
      }
      const cornerImg = stageAssets.getBackground('corridorCorner');
      if (cornerImg) return this._drawCoverImage(ctx, cornerImg, w, h);
      return false;
    }

    if (facingExit && (map.progress || 0) >= 50) {
      const exitImg = stageAssets.getBackground('exitDoor');
      if (exitImg) return this._drawCoverImage(ctx, exitImg, w, h);
    }

    // 直進中は corridor_long と corridor_mid を交互に使う
    const parity = ((map.depth || 0) + Math.floor((map.progress || 0) / 50)) % 2;
    const primaryKey = parity === 0 ? 'corridorLong' : 'corridorMid';
    const fallbackKey = parity === 0 ? 'corridorMid' : 'corridorLong';
    const bgImg =
      stageAssets.getBackground(primaryKey) || stageAssets.getBackground(fallbackKey);

    if (bgImg) {
      return this._drawCoverImage(ctx, bgImg, w, h);
    }

    return false;
  }

  // 横4フレーム帯画像の描画（対象状態で読み込み済みなら true を返す）
  _drawEventStrip(ctx, w, h, guardian, stageAssets, isHiding) {
    if (!stageAssets) return false;

    if (guardian.state === 'CROSSING_FAR' && !isHiding) {
      const strip = stageAssets.getStrip('wallClimb');
      if (strip) {
        const idx = this._calcStripFrameIndex(guardian, strip.frameCount);
        return this._drawStripFrameFull(ctx, strip, idx, w, h);
      }
    }

    if (guardian.state === 'MID_WINDOW_BREAK' && !isHiding) {
      const strip = stageAssets.getStrip('windowBreak');
      if (strip) {
        const idx = this._calcStripFrameIndex(guardian, strip.frameCount);
        return this._drawStripFrameFull(ctx, strip, idx, w, h);
      }
    }

    if (guardian.state === 'CAUGHT_APPROACH') {
      const strip = stageAssets.getStrip('faceApproach');
      if (strip) {
        const idx = this._calcStripFrameIndex(guardian, strip.frameCount);
        const drawn = this._drawStripFrameFull(ctx, strip, idx, w, h);
        if (drawn) {
          // 暗闇から輪郭がじわっと浮かぶ既存演出を維持
          const dur = guardian.stateDuration > 0 ? guardian.stateDuration : 1;
          const ratio = guardian.stateTimer / dur;
          if (ratio < 0.35) {
            ctx.fillStyle = this.ditherPatterns.dim3;
            ctx.fillRect(0, 0, w, h);
          } else if (ratio < 0.7) {
            ctx.fillStyle = this.ditherPatterns.dim2;
            ctx.fillRect(0, 0, w, h);
          }
          return true;
        }
      }
    }

    return false;
  }

  // 窓が割れる瞬間のガラス破片オーバーレイ
  _drawGlassShardsOverlay(ctx, w, h, guardian, stageAssets) {
    if (!stageAssets) return;
    const isShattering =
      guardian.state === 'OVERHEAD_SHATTER' ||
      guardian.state === 'MID_WINDOW_BREAK' ||
      (guardian.shards && guardian.shards.length > 0);
    if (!isShattering) return;

    const fxImg = stageAssets.getFx('glassShards');
    if (!fxImg) return;

    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = 0.35;
    this._drawCoverImage(ctx, fxImg, w, h);
    ctx.restore();
  }

  render({ map, guardian, director, spriteLoader, stageAssets, isHiding, atCorner, timeSec }) {
    const ctx = this.ctx;
    const w = this.w;
    const h = this.h;

    // ベースは完全な漆黒
    ctx.fillStyle = BLACK;
    ctx.fillRect(0, 0, w, h);

    // 捕獲・赤いノイズ
    if (guardian.state === 'CAUGHT_NOISE') {
      this._drawRedNoise(ctx, w, h);
      return;
    }

    // 1. イベント帯画像（CROSSING_FAR / MID_WINDOW_BREAK / CAUGHT_APPROACH）
    //    読み込み済みなら全面描画、未読み込み時は背景＋番人スプライトへフォールバック
    const drewStrip = this._drawEventStrip(ctx, w, h, guardian, stageAssets, isHiding);

    if (!drewStrip) {
      // 1b. 背景画像描画（失敗時は従来のプログラム描画にフォールバック）
      const drewBg = this._drawBackgroundImage(
        ctx,
        w,
        h,
        map,
        guardian,
        stageAssets,
        isHiding,
        atCorner
      );

      if (!drewBg) {
        if (isHiding) {
          this._drawHidingWall(ctx, w, h, guardian);
        } else if (atCorner && map.hasFrontWindowAtCorner()) {
          this._drawCornerFrontWindow(ctx, w, h, guardian);
        } else {
          this._drawCorridor(ctx, w, h, map, guardian, timeSec);
        }
      }

      // 2. 番人のスプライト描画（画像スライド禁止・コマ撮り固定位置）
      this._drawGuardian(ctx, w, h, guardian, spriteLoader, isHiding);
    }

    // 3. ガラス破壊のオーバーレイおよびヒビ・破片・粉
    this._drawGlassShardsOverlay(ctx, w, h, guardian, stageAssets);
    this._drawGlassEffects(ctx, w, h, guardian);

    // 4. 途切れた円弧の波紋（サウンドリップル）
    this._drawRipples(ctx, w, h);

    // 5. ディレクターAIの眠気連動ディザ減光（完全2色維持・背景画像の上にも適用）
    if (director.dimLevel > 0) {
      const key = `dim${director.dimLevel}`;
      ctx.fillStyle = this.ditherPatterns[key];
      ctx.fillRect(0, 0, w, h);
    }

    // 6. 画像未配置時の極小ラベル（図形フォールバック絶対禁止）
    if (!spriteLoader.loaded && spriteLoader.missingLabel) {
      ctx.fillStyle = RED;
      ctx.font = '9px monospace';
      ctx.fillText(`画像未配置: ${spriteLoader.missingLabel}`, 10, h - 10);
    }
  }

  // 奥行きのある夜の校舎の廊下（左：窓と柱 / 右：教室扉・ロッカー / 床の反射ドット）
  _drawCorridor(ctx, w, h, map, guardian, timeSec) {
    const vpX = Math.floor(w * 0.5);
    const vpY = Math.floor(h * 0.44);
    const stepPhase = (map.progress % 25) / 25; // 歩調による微かな上下揺れ
    const bob = Math.sin(stepPhase * Math.PI * 2) * 3;

    ctx.strokeStyle = RED;
    ctx.lineWidth = 1;

    // 廊下の床と天井の境界（奥の闇に溶かすため途中まで）
    const drawRay = (x0, y0, ratio) => {
      ctx.beginPath();
      ctx.moveTo(x0, y0 + bob);
      ctx.lineTo(x0 + (vpX - x0) * ratio, y0 + (vpY - y0) * ratio + bob);
      ctx.stroke();
    };
    drawRay(0, h * 0.88, 0.72);
    drawRay(w, h * 0.88, 0.72);
    drawRay(0, h * 0.14, 0.65);
    drawRay(w, h * 0.14, 0.65);

    // 廊下沿いの窓枠（左側）と柱・教室扉（右側）を3段階の奥行きで配置
    const depths = [0.14, 0.42, 0.66];
    depths.forEach((baseD, idx) => {
      const d = baseD + (1 - stepPhase) * 0.08;
      if (d <= 0.05 || d >= 0.78) return;

      // 左側：腰壁の上にある校舎の窓
      const lx1 = Math.floor(w * (0.04 + d * 0.42));
      const lx2 = Math.floor(w * (0.04 + (d + 0.16) * 0.42));
      const topY1 = Math.floor(h * (0.18 + d * 0.24) + bob);
      const botY1 = Math.floor(h * (0.56 - d * 0.1) + bob);
      const topY2 = Math.floor(h * (0.18 + (d + 0.16) * 0.24) + bob);
      const botY2 = Math.floor(h * (0.56 - (d + 0.16) * 0.1) + bob);

      // 窓枠シルエット
      ctx.beginPath();
      ctx.moveTo(lx1, topY1);
      ctx.lineTo(lx2, topY2);
      ctx.lineTo(lx2, botY2);
      ctx.lineTo(lx1, botY1);
      ctx.closePath();
      ctx.stroke();

      // 窓の桟（縦1本・横1本のみ、描きすぎない）
      const midX = Math.floor((lx1 + lx2) / 2);
      const midTop = Math.floor((topY1 + topY2) / 2);
      const midBot = Math.floor((botY1 + botY2) / 2);
      ctx.beginPath();
      ctx.moveTo(midX, midTop);
      ctx.lineTo(midX, midBot);
      ctx.stroke();

      // 中距離窓割りイベント中なら2番目の窓をギザギザに描く
      if (guardian.state === 'MID_WINDOW_BREAK' && idx === 1) {
        ctx.fillStyle = this.ditherPatterns.redSparse;
        ctx.fillRect(lx1, topY1, lx2 - lx1, botY1 - topY1);
      }

      // 右側：教室扉・ロッカーの縦線と引き戸の枠
      const rx1 = Math.floor(w - lx1);
      const rx2 = Math.floor(w - lx2);
      const doorBot1 = Math.floor(h * (0.82 - d * 0.34) + bob);
      const doorBot2 = Math.floor(h * (0.82 - (d + 0.16) * 0.34) + bob);
      ctx.beginPath();
      ctx.moveTo(rx1, topY1 + 10);
      ctx.lineTo(rx2, topY2 + 8);
      ctx.lineTo(rx2, doorBot2);
      ctx.lineTo(rx1, doorBot1);
      ctx.stroke();
    });

    // 床の微かな反射ドット（粗いディザを中央下部に少量）
    ctx.fillStyle = this.ditherPatterns.redSparse;
    ctx.fillRect(Math.floor(w * 0.34), Math.floor(h * 0.66), Math.floor(w * 0.32), Math.floor(h * 0.18));

    // 非常口（次のノードが出口の場合、奥の天井付近に微かな明滅サイン）
    if (map.isFacingExitCorridor()) {
      if (Math.floor(timeSec * 2) % 2 === 0) {
        ctx.strokeStyle = RED;
        ctx.strokeRect(vpX - 14, vpY - 36, 28, 12);
        ctx.fillStyle = RED;
        ctx.font = '8px monospace';
        ctx.fillText('EXIT', vpX - 10, vpY - 27);
      }
    }
  }

  // 角に着いたときの「正面の大きな窓（夜の校庭・向かいの校舎＋徘徊シルエット）」
  _drawCornerFrontWindow(ctx, w, h, guardian) {
    const winX = Math.floor(w * 0.12);
    const winY = Math.floor(h * 0.14);
    const winW = Math.floor(w * 0.76);
    const winH = Math.floor(h * 0.48);

    ctx.strokeStyle = RED;
    ctx.lineWidth = 1;
    ctx.strokeRect(winX, winY, winW, winH);

    // 大きな窓の縦桟
    ctx.beginPath();
    ctx.moveTo(winX + Math.floor(winW * 0.33), winY);
    ctx.lineTo(winX + Math.floor(winW * 0.33), winY + winH);
    ctx.moveTo(winX + Math.floor(winW * 0.66), winY);
    ctx.lineTo(winX + Math.floor(winW * 0.66), winY + winH);
    ctx.stroke();

    // 向かいの校舎のシルエット（窓の奥）
    const bldgY = winY + Math.floor(winH * 0.42);
    const bldgH = Math.floor(winH * 0.26);
    ctx.fillStyle = this.ditherPatterns.redSparse;
    ctx.fillRect(winX + 6, bldgY, winW - 12, bldgH);
    ctx.beginPath();
    ctx.moveTo(winX + 6, bldgY);
    ctx.lineTo(winX + winW - 6, bldgY);
    ctx.stroke();

    // 校庭の地面ライン
    const groundY = winY + Math.floor(winH * 0.82);
    ctx.beginPath();
    ctx.moveTo(winX + 4, groundY);
    ctx.lineTo(winX + winW - 4, groundY);
    ctx.stroke();

    // 遠くの校庭を徘徊する赤いシルエット（ドット描画）
    const sx = Math.floor(winX + guardian.courtyardX * winW);
    const sy = groundY - 12;
    ctx.fillStyle = RED;
    ctx.fillRect(sx, sy, 3, 3);
    ctx.fillRect(sx - 1, sy + 3, 5, 5);
    ctx.fillRect(sx - 1, sy + 8, 2, 4);
    ctx.fillRect(sx + 2, sy + 8, 2, 4);

    // 手前の腰壁
    ctx.fillStyle = this.ditherPatterns.redSparse;
    ctx.fillRect(0, winY + winH + 14, w, Math.floor(h * 0.14));
  }

  // 潜伏時：窓下の壁にしゃがんでいる構図（画面の大半は漆黒＋真上に窓枠）
  _drawHidingWall(ctx, w, h, guardian) {
    // 手前に迫る壁の粗いディザ質感（画面下部のみ薄く）
    ctx.fillStyle = this.ditherPatterns.redSparse;
    ctx.fillRect(0, Math.floor(h * 0.78), w, Math.floor(h * 0.22));

    // 真上の窓の下枠（しゃがんで見上げる構図）
    const frameY = Math.floor(h * 0.14);
    ctx.strokeStyle = RED;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(Math.floor(w * 0.08), frameY);
    ctx.lineTo(Math.floor(w * 0.92), frameY);
    ctx.stroke();

    // 割れたあとはギザギザの窓枠を描画
    if (
      guardian.state === 'OVERHEAD_SHATTER' ||
      guardian.state === 'OVERHEAD_PROBE'
    ) {
      ctx.beginPath();
      const left = Math.floor(w * 0.18);
      const right = Math.floor(w * 0.82);
      ctx.moveTo(left, frameY);
      for (let x = left + 14; x < right; x += 18) {
        const jag = (x % 36 === 0) ? -14 : -5;
        ctx.lineTo(x, frameY + jag);
      }
      ctx.lineTo(right, frameY);
      ctx.stroke();
    }
  }

  // 番人の描画（スライド移動禁止・状態ごとの固定領域にコマ撮り表示）
  _drawGuardian(ctx, w, h, guardian, spriteLoader, isHiding) {
    if (!spriteLoader.loaded) return;

    const baseSize = Math.min(w, h) * 0.52;

    if (guardian.state === 'CROSSING_FAR' && !isHiding) {
      // 奥の交差点をコマ撮りで横切る（滑らかに動かさず3段階の離散位置に切り替え）
      const stepSlot = Math.min(2, Math.floor((guardian.stateTimer / guardian.stateDuration) * 3));
      const xRatios = guardian.crossSide > 0 ? [0.34, 0.5, 0.66] : [0.66, 0.5, 0.34];
      const size = baseSize * 0.42;
      const x = w * xRatios[stepSlot] - size / 2;
      const y = h * 0.36;
      spriteLoader.drawFrame(ctx, guardian.currentFrame, x, y, size, size);
      return;
    }

    if (guardian.state === 'MID_WINDOW_BREAK' && !isHiding) {
      const size = baseSize * 0.62;
      spriteLoader.drawFrame(ctx, guardian.currentFrame, w * 0.28, h * 0.3, size, size);
      return;
    }

    if (guardian.state === 'PASSING' || guardian.state === 'FEINT') {
      const size = baseSize * 0.92;
      const x = (w - size) / 2;
      const y = isHiding ? h * 0.16 : h * 0.24;
      spriteLoader.drawFrame(ctx, guardian.currentFrame, x, y, size, size);
      return;
    }

    if (guardian.state === 'OVERHEAD_PROBE') {
      // 割れた頭上の窓枠から上から「手だけ」が垂れ下がる
      const size = baseSize * 1.0;
      const x = (w - size) / 2;
      const y = h * 0.12;
      spriteLoader.drawFrame(ctx, guardian.currentFrame, x, y, size, size);
      return;
    }

    if (guardian.state === 'CAUGHT_APPROACH') {
      // 暗闇から輪郭がじわっと浮かぶ（ディザ段階を薄めて露出させる）
      const size = Math.min(w, h) * 0.88;
      const x = (w - size) / 2;
      const y = (h - size) / 2;
      spriteLoader.drawFrame(ctx, guardian.currentFrame, x, y, size, size);

      const ratio = guardian.stateTimer / guardian.stateDuration;
      if (ratio < 0.35) {
        ctx.fillStyle = this.ditherPatterns.dim3;
        ctx.fillRect(x, y, size, size);
      } else if (ratio < 0.7) {
        ctx.fillStyle = this.ditherPatterns.dim2;
        ctx.fillRect(x, y, size, size);
      }
    }
  }

  _drawGlassEffects(ctx, w, h, guardian) {
    ctx.strokeStyle = RED;
    ctx.fillStyle = RED;

    // ①赤いヒビ
    if (guardian.state === 'OVERHEAD_CRACK') {
      ctx.lineWidth = 1;
      for (const l of guardian.crackLines) {
        ctx.beginPath();
        ctx.moveTo(l.x1 * w, l.y1 * h);
        ctx.lineTo(l.x2 * w, l.y2 * h);
        ctx.stroke();
      }
    }

    // ②赤い三角形の破片＋残像
    for (const s of guardian.shards) {
      // 残像ドット
      for (const t of s.trail) {
        ctx.fillRect(Math.floor(t.x * w), Math.floor(t.y * h), 2, 2);
      }
      const px = s.x * w;
      const py = s.y * h;
      ctx.beginPath();
      ctx.moveTo(px, py - s.size);
      ctx.lineTo(px + s.size * 0.8, py + s.size * 0.6);
      ctx.lineTo(px - s.size * 0.7, py + s.size * 0.4);
      ctx.closePath();
      ctx.stroke();
    }

    // ③探り手中のガラス粉ドット
    for (const d of guardian.dust) {
      ctx.fillRect(Math.floor(d.x * w), Math.floor(d.y * h), 2, 2);
    }
  }

  // 途切れた円弧の波紋（サウンドリップル）
  _drawRipples(ctx, w, h) {
    ctx.strokeStyle = RED;
    ctx.lineWidth = 1;
    for (const rp of this.ripples) {
      const cx = rp.x * w;
      const cy = rp.y * h;
      for (let seg = 0; seg < 4; seg += 1) {
        const start = rp.seed + seg * (Math.PI / 2);
        ctx.beginPath();
        ctx.arc(cx, cy, rp.r, start, start + 0.85);
        ctx.stroke();
      }
    }
  }

  // 発見・捕まったときの赤いノイズ
  _drawRedNoise(ctx, w, h) {
    ctx.fillStyle = BLACK;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = RED;
    for (let i = 0; i < 180; i += 1) {
      const rx = Math.floor(Math.random() * w);
      const ry = Math.floor(Math.random() * h);
      const rw = 2 + Math.floor(Math.random() * 44);
      const rh = 1 + Math.floor(Math.random() * 3);
      ctx.fillRect(rx, ry, rw, rh);
    }
  }
}