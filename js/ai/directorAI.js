import { loadSave, saveSleepSnapshot, clearSleepSnapshot } from '../storage.js';

export class DirectorAI {
  constructor() {
    this.reset();
  }

  reset() {
    this.holdDurations = [];     // 長押し時間の履歴
    this.idleIntervals = [];     // 離してから次の長押しまでの間隔履歴
    this.currentHoldStart = null;
    this.lastReleaseTime = performance.now();
    this.totalSteps = 0;

    // 0.0 (元気) 〜 1.0 (深い眠気)
    this.sleepiness = 0;
    // 0.6 (緩和) 〜 1.35 (高警戒)
    this.tension = 1.0;
    // 0 (通常) 〜 3 (眠気による暗赤の間引き段階)
    this.dimLevel = 0;
  }

  onPressStart(now) {
    this.currentHoldStart = now;
    const idleMs = now - this.lastReleaseTime;
    if (idleMs > 300 && idleMs < 60000) {
      this.idleIntervals.push(idleMs);
      if (this.idleIntervals.length > 8) this.idleIntervals.shift();
    }
    this._recompute();
  }

  onPressEnd(now) {
    if (this.currentHoldStart !== null) {
      const holdMs = now - this.currentHoldStart;
      if (holdMs > 150) {
        this.holdDurations.push(holdMs);
        if (this.holdDurations.length > 8) this.holdDurations.shift();
      }
      this.currentHoldStart = null;
    }
    this.lastReleaseTime = now;
    this._recompute();
  }

  onStep() {
    this.totalSteps += 1;
  }

  update(now, isHiding) {
    // 潜伏中の無操作の伸びを緩やかに眠気スコアへ反映（放置クリアには使わない）
    if (isHiding && this.totalSteps >= 3) {
      const idleSec = (now - this.lastReleaseTime) / 1000;
      if (idleSec > 10) {
        this.sleepiness = Math.min(1, this.sleepiness + 0.00025);
        this._syncModifiers();
      }
    }
  }

  _recompute() {
    if (this.holdDurations.length < 3) {
      this.tension = 1.0;
      this.sleepiness = 0;
      this._syncModifiers();
      return;
    }

    const avgIdle =
      this.idleIntervals.length > 0
        ? this.idleIntervals.reduce((a, b) => a + b, 0) / this.idleIntervals.length
        : 2000;

    // 押し時間のバラつき（標準偏差）
    const meanHold =
      this.holdDurations.reduce((a, b) => a + b, 0) / this.holdDurations.length;
    const variance =
      this.holdDurations.reduce((acc, v) => acc + (v - meanHold) ** 2, 0) /
      this.holdDurations.length;
    const stdHold = Math.sqrt(variance);

    // 間隔が伸びて押し時間が不安定になると眠気上昇
    const idleScore = Math.max(0, Math.min(1, (avgIdle - 3500) / 8500));
    const jitterScore = Math.max(0, Math.min(1, (stdHold - 450) / 1500));
    const rawSleep = idleScore * 0.65 + jitterScore * 0.35;

    this.sleepiness = this.sleepiness * 0.7 + rawSleep * 0.3;
    this._syncModifiers();
  }

  _syncModifiers() {
    if (this.sleepiness >= 0.45) {
      // 眠気検知：番人を遠ざけ、画面を緩やかに暗くする
      this.tension = Math.max(0.55, 1.0 - (this.sleepiness - 0.4) * 0.8);
      if (this.sleepiness >= 0.78) this.dimLevel = 3;
      else if (this.sleepiness >= 0.6) this.dimLevel = 2;
      else this.dimLevel = 1;
    } else {
      // 元気よく進んでいる：警戒度とフェイント・窓割り率をじわっと上げる
      const vigor = Math.min(1, this.totalSteps / 25);
      this.tension = 1.0 + vigor * 0.35;
      this.dimLevel = 0;
    }
  }

  isSleepyDetected() {
    return this.totalSteps >= 3 && this.sleepiness >= 0.42;
  }

  // スリープ・画面ロック移行時に記録（visibilitychange: hidden）
  recordSleepTransition({ stageId, depth, isHiding }) {
    // 歩行実績があり、指が離れている状態で記録
    saveSleepSnapshot({
      stageId,
      depth,
      sleepy: this.isSleepyDetected(),
      wasHiding: isHiding,
    });
  }

  // 起動時・復帰時の判定（裏クリア vs トイレ放置対策）
  evaluateResume() {
    const save = loadSave();
    const rec = save.sleepRecord;
    if (!rec) return { type: 'none' };

    const now = new Date();
    const elapsedMs = now.getTime() - rec.timestamp;
    const elapsedMinutes = elapsedMs / 60000;
    const elapsedHours = elapsedMinutes / 60;

    const wasLateNight = rec.hour >= 23 || rec.hour < 5;
    const isMorningOrLater = now.getHours() >= 5;

    // 裏のクリア（TRUE END: DEADMAN）4条件を厳密判定
    // ①深夜帯(23:00-翌5:00) ②眠気検知済み ③指を離してスリープ ④数時間後（3時間以上）の朝に再開
    if (
      wasLateNight &&
      rec.sleepy &&
      rec.wasHiding &&
      elapsedHours >= 3 &&
      isMorningOrLater
    ) {
      return {
        type: 'deadman',
        timeText: rec.timeText,
        depth: rec.depth,
        stageId: rec.stageId,
      };
    }

    clearSleepSnapshot();

    // トイレ放置対策：1分〜3時間未満で戻ってきた場合は番人が一歩近づく
    if (elapsedMinutes >= 1) {
      return { type: 'toilet_penalty' };
    }

    return { type: 'none' };
  }
}
