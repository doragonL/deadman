import { SpriteSheetLoader } from './spriteLoader.js';

export class StageAssetLoader {
  constructor(assetConfig = {}) {
    this.config = assetConfig || {};
    this.backgrounds = {};
    this.strips = {};
    this.fx = {};
  }

  async load() {
    const tasks = [];

    const bgEntries = Object.entries(this.config.backgrounds || {});
    for (const [key, src] of bgEntries) {
      tasks.push(
        this._tryLoadImage(src).then((img) => {
          this.backgrounds[key] = img;
        })
      );
    }

    const stripEntries = Object.entries(this.config.strips || {});
    for (const [key, spec] of stripEntries) {
      const loader = new SpriteSheetLoader(spec.basePath, spec.frameCount || 4);
      this.strips[key] = loader;
      tasks.push(loader.load().catch(() => false));
    }

    const fxEntries = Object.entries(this.config.fx || {});
    for (const [key, src] of fxEntries) {
      tasks.push(
        this._tryLoadImage(src).then((img) => {
          this.fx[key] = img;
        })
      );
    }

    await Promise.all(tasks);
  }

  _tryLoadImage(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  getBackground(key) {
    return this.backgrounds[key] || null;
  }

  getStrip(key) {
    const loader = this.strips[key];
    return loader && loader.loaded ? loader : null;
  }

  getFx(key) {
    return this.fx[key] || null;
  }
}