export class SpriteSheetLoader {
  constructor(basePath, frameCount) {
    this.basePath = basePath;
    this.frameCount = frameCount;
    this.image = null;
    this.loaded = false;
    this.missingLabel = `${basePath}.png`;
  }

  async load() {
    const candidates = [`${this.basePath}.png`, `${this.basePath}.jpg`];
    for (const src of candidates) {
      const img = await this._tryLoad(src);
      if (img) {
        this.image = img;
        this.loaded = true;
        this.missingLabel = '';
        return true;
      }
    }
    this.loaded = false;
    this.missingLabel = `${this.basePath}.png`;
    return false;
  }

  _tryLoad(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  // 指定フレームを描画（背景同化を防ぐため漆黒マスクを先に敷く）
  drawFrame(ctx, frameIndex, dx, dy, dw, dh) {
    if (!this.loaded || !this.image) return false;
    const fw = Math.floor(this.image.naturalWidth / this.frameCount);
    const fh = this.image.naturalHeight;
    if (fw <= 0 || fh <= 0) return false;

    const clamped = Math.max(0, Math.min(this.frameCount - 1, frameIndex));

    // 背後の廊下線と同化させない漆黒マスク
    ctx.fillStyle = '#000000';
    ctx.fillRect(Math.floor(dx), Math.floor(dy), Math.floor(dw), Math.floor(dh));

    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      this.image,
      clamped * fw,
      0,
      fw,
      fh,
      Math.floor(dx),
      Math.floor(dy),
      Math.floor(dw),
      Math.floor(dh)
    );
    return true;
  }
}
