export const STATES = {
  EXPLORE: "EXPLORE",
  HIDE: "HIDE",
  APPROACH: "APPROACH",
  PASSING: "PASSING",
  CAUGHT: "CAUGHT",
  CLEAR: "CLEAR",
  ASLEEP: "ASLEEP"
};

const ASLEEP_FADE_DURATION_SEC = 30;
const CAUGHT_RECOVER_DURATION_SEC = 2.6;

export class GameStateMachine {
  constructor(stage, audio, callbacks) {
    this.stage = stage;
    this.audio = audio;
    this.callbacks = callbacks;

    this.state = STATES.HIDE;
    this.steps = 0;
    this.stepAccum = 0;
    this.stateTime = 0;
    this.sleepFade = 0;

    this.nextPatrolTimer = this._randomPatrol();
    this.approachProgress = 0;
    this.passingProgress = 0;
    this.passingDir = 1;

    this.ripples = [];
    this.rippleCooldown = 0;
    this.hideLean = 1;
    this._asleepSaved = false;
  }

  _randomPatrol() {
    const [min, max] = this.stage.guardian.patrolCycleSec;
    return min + Math.random() * (max - min);
  }

  _setState(next) {
    if (this.state === next) return;
    this.state = next;
    this.stateTime = 0;
    this.audio.onStateChange(next, this.stage);
    if (next === STATES.CLEAR) {
      this.callbacks.onClear();
    } else if (next === STATES.ASLEEP && !this._asleepSaved) {
      this._asleepSaved = true;
      this.callbacks.onAsleep();
    }
  }

  spawnRipple(x, y, maxR, speed = 72) {
    const segCount = 3 + Math.floor(Math.random() * 3);
    const segments = [];
    for (let i = 0; i < segCount; i++) {
      const start = Math.random() * Math.PI * 2;
      const len = 0.22 + Math.random() * 0.52;
      segments.push({ start, end: start + len });
    }
    this.ripples.push({
      x,
      y,
      r: 8,
      maxR,
      speed,
      alpha: 1,
      segments
    });
  }

  _advanceStep(dt) {
    this.stepAccum += dt * 1.4;
    if (this.stepAccum >= 1) {
      this.stepAccum -= 1;
      this.steps += 1;
      this.audio.onStep();
      this.spawnRipple(0.5, 0.82, 92, 64);
      if (this.steps >= this.stage.goalSteps) {
        this._setState(STATES.CLEAR);
        return true;
      }
    }
    return false;
  }

  update(dt, input) {
    this.stateTime += dt;
    this.rippleCooldown = Math.max(0, this.rippleCooldown - dt);

    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const rp = this.ripples[i];
      rp.r += rp.speed * dt;
      rp.alpha = Math.max(0, 1 - rp.r / rp.maxR);
      if (rp.r >= rp.maxR) {
        this.ripples.splice(i, 1);
      }
    }

    if (this.state === STATES.CLEAR) {
      return;
    }

    // 裏クリア（寝落ち）：30秒かけて赤の輝度を0まで落とし完全な漆黒へ
    if (this.state === STATES.ASLEEP) {
      this.sleepFade = Math.min(1, this.stateTime / ASLEEP_FADE_DURATION_SEC);
      return;
    }

    // 発見時：ゲームオーバー画面を出さず、静かに番人が迫ったあと歩数を戻して潜伏へ復帰
    if (this.state === STATES.CAUGHT) {
      this.hideLean += (0 - this.hideLean) * Math.min(1, dt * 4);
      if (this.rippleCooldown <= 0) {
        this.spawnRipple(0.5, this.stage.guardian.originY, 180, 58);
        this.rippleCooldown = 0.75;
      }
      if (this.stateTime >= CAUGHT_RECOVER_DURATION_SEC) {
        this.steps = Math.max(0, this.steps - 6);
        this.stepAccum = 0;
        this.nextPatrolTimer = this._randomPatrol();
        this.approachProgress = 0;
        this.passingProgress = 0;
        input.reset();
        this._setState(STATES.HIDE);
      }
      return;
    }

    // HIDE継続で無操作時間が上限到達 -> ASLEEP
    if (
      this.state === STATES.HIDE &&
      input.idleSec >= this.stage.sleepThresholdSec
    ) {
      this._setState(STATES.ASLEEP);
      return;
    }

    // 壁際への張り付き補間
    const targetLean = input.isHolding ? 0 : 1;
    this.hideLean += (targetLean - this.hideLean) * Math.min(1, dt * 5.5);

    if (this.state === STATES.EXPLORE || this.state === STATES.HIDE) {
      if (input.isHolding) {
        this._setState(STATES.EXPLORE);
        if (this._advanceStep(dt)) return;
      } else {
        this._setState(STATES.HIDE);
      }

      const timerRate = input.isHolding ? 1.35 : 0.85;
      this.nextPatrolTimer -= dt * timerRate;
      if (this.nextPatrolTimer <= 0) {
        this.approachProgress = 0;
        this.passingDir = Math.random() < 0.5 ? 1 : -1;
        this._setState(STATES.APPROACH);
      }
      return;
    }

    if (this.state === STATES.APPROACH) {
      this.approachProgress += dt / this.stage.guardian.warningDurationSec;

      if (this.rippleCooldown <= 0) {
        const origin = this._guardianRipplePoint(this.approachProgress);
        this.spawnRipple(origin.x, origin.y, 120 + this.approachProgress * 95, 82);
        this.audio.onRipple(this.approachProgress);
        this.rippleCooldown = Math.max(0.36, 1.1 - this.approachProgress * 0.7);
      }

      if (input.isHolding) {
        if (this._advanceStep(dt)) return;
      }

      if (this.approachProgress >= 1) {
        if (input.isHolding) {
          this._setState(STATES.CAUGHT);
        } else {
          this.passingProgress = 0;
          this._setState(STATES.PASSING);
        }
      }
      return;
    }

    if (this.state === STATES.PASSING) {
      if (input.isHolding) {
        this._setState(STATES.CAUGHT);
        return;
      }

      this.passingProgress += dt / this.stage.guardian.passingDurationSec;

      if (this.rippleCooldown <= 0) {
        const rx = 0.5 + (this.passingProgress - 0.5) * 0.72 * this.passingDir;
        const ry = this.stage.guardian.originY;
        this.spawnRipple(rx, ry, 165, 68);
        this.audio.onRipple(0.85);
        this.rippleCooldown = 0.65;
      }

      if (this.passingProgress >= 1) {
        this.nextPatrolTimer = this._randomPatrol();
        this._setState(STATES.HIDE);
      }
    }
  }

  _guardianRipplePoint(progress) {
    const mode = this.stage.guardian.rippleOrigin;
    if (mode === "top") {
      return {
        x: 0.5 + this.passingDir * 0.28 * (1 - progress),
        y: 0.14 + progress * 0.12
      };
    }
    if (mode === "bottom") {
      return { x: 0.5, y: 0.78 - progress * 0.16 };
    }
    if (mode === "center") {
      return { x: 0.5, y: 0.48 };
    }
    return {
      x: 0.5 - this.passingDir * 0.42 * (1 - progress),
      y: 0.45
    };
  }
}
