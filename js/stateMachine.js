export const STATES = {
  EXPLORE: "EXPLORE",
  HIDE: "HIDE",
  APPROACH: "APPROACH",
  PASSING: "PASSING",
  CAUGHT: "CAUGHT",
  ASLEEP: "ASLEEP",
  CLEAR: "CLEAR"
};

export class StateMachine {
  constructor(stage) {
    this.stage = stage;
    this.state = STATES.EXPLORE;
    this.steps = 0;
    this.distance = 0;
    this.idleTime = 0;
    this.hideTime = 0;
    this.hideLean = 0; // 0: 通路中央(開けた視界), 1: 壁際潜伏(壁が目の前に迫る)
    this.guardianProximity = 0;
    this.approachTimer = this._nextApproachDelay();
    this.approachActive = false;
    this.rippleCooldown = 0;
    this.ripples = [];
    this.rippleId = 0;
    this.onStateChange = null;
    this.onStep = null;
    this.onRipple = null;
    this.onClear = null;
    this.onCaught = null;
    this.onAsleep = null;
  }

  _nextApproachDelay() {
    return 12 + Math.random() * 20;
  }

  _changeState(next) {
    if (this.state === next) return;
    this.state = next;
    if (this.onStateChange) this.onStateChange(next, this.stage);
  }

  _advanceStep() {
    this.steps += 1;
    this.distance += 1.38;
    this.idleTime = 0;
    if (this.onStep) this.onStep();
    this.spawnRipple(0.5, 0.84, 88, 62);
    if (this.steps >= this.stage.goalSteps) {
      this._changeState(STATES.CLEAR);
      if (this.onClear) this.onClear("front");
    }
  }

  spawnRipple(strength = 0.5, speed = 0.84, maxRadius = 92, width = 62) {
    const len = 0.22 + 0.5;
    const ripple = {
      id: this.rippleId++,
      strength,
      speed,
      maxRadius,
      width,
      radius: 4,
      angle: Math.random() * Math.PI * 2,
      len
    };
    this.ripples.push(ripple);
    if (this.onRipple) this.onRipple(strength);
  }

  update(dt, isHolding) {
    this.rippleCooldown = Math.max(0, this.rippleCooldown - dt);
    this.ripples = this.ripples.filter((r) => r.radius < r.maxRadius);
    for (const ripple of this.ripples) {
      ripple.radius += ripple.speed * dt * 100;
    }

    if (this.state === STATES.CLEAR) {
      return;
    }
    if (this.state === STATES.ASLEEP) {
      return;
    }
    if (this.state === STATES.CAUGHT) {
      return;
    }

    this.idleTime += dt;

    if (this.state === STATES.HIDE) {
      this.hideTime += dt;
      this.hideLean = Math.min(1, this.hideLean + dt * 0.7);
    } else {
      this.hideTime = 0;
      this.hideLean = Math.max(0, this.hideLean - dt * 0.55);
    }

    if (this.state === STATES.APPROACH || this.state === STATES.PASSING) {
      this.guardianProximity = Math.min(1, this.guardianProximity + dt * 0.32);
    } else {
      this.guardianProximity = Math.max(0, this.guardianProximity - dt * 0.2);
    }

    const sleepLimit = this.stage.sleepThresholdSec;
    if (this.idleTime >= sleepLimit) {
      this._changeState(STATES.ASLEEP);
      if (this.onAsleep) this.onAsleep();
      return;
    }

    if (isHolding) {
      if (this.state === STATES.HIDE || this.state === STATES.EXPLORE) {
        this._changeState(STATES.EXPLORE);
        this._advanceStep();
      } else if (this.state === STATES.APPROACH) {
        this._changeState(STATES.CAUGHT);
        if (this.onCaught) this.onCaught();
        return;
      } else if (this.state === STATES.PASSING) {
        this._changeState(STATES.CAUGHT);
        if (this.onCaught) this.onCaught();
        return;
      }
      return;
    }

    if (this.state === STATES.EXPLORE) {
      this._changeState(STATES.HIDE);
      return;
    }

    if (this.state === STATES.HIDE) {
      this.approachTimer -= dt;
      if (this.approachTimer <= 0) {
        this._changeState(STATES.APPROACH);
        this.approachActive = true;
        this.approachTimer = this._nextApproachDelay();
      }
      return;
    }

    if (this.state === STATES.APPROACH) {
      if (this.guardianProximity >= 0.82) {
        this._changeState(STATES.PASSING);
        return;
      }
      return;
    }

    if (this.state === STATES.PASSING) {
      if (this.guardianProximity >= 1) {
        this._changeState(STATES.HIDE);
        this.guardianProximity = 0;
        this.approachTimer = this._nextApproachDelay();
      }
      return;
    }
  }
}
