import { TaCorridorMap } from '../core/mapGraph.js';
import { AudioHook } from '../audio.js';

// 不規則コマ撮りテーブル（ミリ秒）
const CRAWL_TIMINGS = [300, 150, 500, 220, 420];
const PROBE_TIMINGS = [460, 190, 340, 260];

export class GuardianAI {
  constructor(map, stageConfig) {
    this.map = map;
    this.framesConfig = stageConfig.guardian.frames;
    this.reset();
  }

  reset() {
    // 初期位置はプレイヤーから遠い対角付近
    this.node = { x: 2, y: 1 };
    this.state = 'ROAM';
    // 状態: ROAM | CROSSING_FAR | MID_WINDOW_BREAK | PASSING | FEINT | OVERHEAD_CRACK | OVERHEAD_SHATTER | OVERHEAD_PROBE | CAUGHT_APPROACH | CAUGHT_NOISE
    this.stateTimer = 0;
    this.stateDuration = 2.6;

    // 廊下横断（奥の交差点を左右に横切る）演出用
    this.crossSide = 1; // -1: 右から左 / 1: 左から右
    this.crossStepIndex = 0;

    // 不規則コマ撮り制御
    this.animStep = 0;
    this.animTimerMs = 0;
    this.currentFrame = 0;

    // 潜伏時間の監視
    this.playerHideSeconds = 0;
    this.playerStepsSinceEvent = 0;

    // ガラス破壊演出データ
    this.shards = [];
    this.dust = [];
    this.crackLines = [];

    // 校庭シルエット（角の正面窓用）
    this.courtyardX = 0.2;
    this.courtyardDir = 1;
    this.courtyardStepTimer = 0;
  }

  // トイレ放置復帰時：番人が一歩近づいた状態で再開
  stepCloserPenalty() {
    const neighbors = this.map.getNeighbors(this.node);
    neighbors.sort(
      (a, b) =>
        TaCorridorMap.distanceBetween(a, this.map.node) -
        TaCorridorMap.distanceBetween(b, this.map.node)
    );
    if (neighbors[0]) this.node = neighbors[0];
    this.state = 'PASSING';
    this.stateTimer = 0;
    this.stateDuration = 3.2;
    AudioHook.onRipple(0.9);
  }

  onPlayerStep() {
    this.playerStepsSinceEvent += 1;
  }

  isDangerousToMove() {
    return (
      this.state === 'PASSING' ||
      this.state === 'FEINT' ||
      this.state === 'OVERHEAD_CRACK' ||
      this.state === 'OVERHEAD_SHATTER' ||
      this.state === 'OVERHEAD_PROBE'
    );
  }

  isCaughtSequence() {
    return this.state === 'CAUGHT_APPROACH' || this.state === 'CAUGHT_NOISE';
  }

  triggerCaught() {
    if (this.isCaughtSequence()) return;
    this.state = 'CAUGHT_APPROACH';
    this.stateTimer = 0;
    this.stateDuration = 0.85; // 暗闇からじわっと輪郭が浮かぶ時間
    this.currentFrame = this.framesConfig.close[0];
    AudioHook.onGuardianMove('caught');
  }

  update(dt, { isMoving, isHiding, atCorner, director }) {
    this.stateTimer += dt;

    // 角の正面窓から見える校庭の徘徊シルエット（不規則コマ移動）
    this.courtyardStepTimer += dt;
    if (this.courtyardStepTimer >= 0.45) {
      this.courtyardStepTimer = 0;
      if (Math.random() > 0.25) {
        this.courtyardX += this.courtyardDir * (0.018 + Math.random() * 0.015);
        if (this.courtyardX > 0.85) this.courtyardDir = -1;
        if (this.courtyardX < 0.15) this.courtyardDir = 1;
      }
    }

    if (isHiding) this.playerHideSeconds += dt;
    else this.playerHideSeconds = 0;

    // ガラス破片・粉の更新
    this._updateParticles(dt);

    // 捕獲シーケンス
    if (this.state === 'CAUGHT_APPROACH') {
      if (this.stateTimer >= this.stateDuration) {
        this.state = 'CAUGHT_NOISE';
        this.stateTimer = 0;
        this.stateDuration = 0.65;
        AudioHook.onCaughtNoise();
      }
      return { resetPlayer: false };
    }

    if (this.state === 'CAUGHT_NOISE') {
      if (this.stateTimer >= this.stateDuration) {
        this.state = 'ROAM';
        this.stateTimer = 0;
        this.stateDuration = 3.5;
        this._relocateAway();
        return { resetPlayer: true };
      }
      return { resetPlayer: false };
    }

    // 危険状態中にプレイヤーが動いたら即発見
    if (isMoving && this.isDangerousToMove()) {
      this.triggerCaught();
      return { resetPlayer: false };
    }

    // 状態別ステートマシン
    switch (this.state) {
      case 'ROAM':
        this._updateRoam(dt, { isMoving, isHiding, atCorner, director });
        break;

      case 'CROSSING_FAR':
        this._advanceIrregularAnim(dt, this.framesConfig.crawl, CRAWL_TIMINGS);
        if (this.stateTimer >= this.stateDuration) {
          this.state = 'ROAM';
          this.stateTimer = 0;
          this.stateDuration = 2.5 / director.tension;
        }
        break;

      case 'MID_WINDOW_BREAK':
        // ちょっと奥（窓2〜3枚先）の窓が割れて這い出す：1.7秒の猶予
        this._advanceIrregularAnim(dt, this.framesConfig.crawl, CRAWL_TIMINGS);
        if (this.stateTimer >= this.stateDuration) {
          if (isMoving) {
            this.triggerCaught();
          } else {
            // 猶予内に指を離してしゃがんだ → 廊下通過へ移行
            this._enterPassing(director);
          }
        }
        break;

      case 'PASSING':
        this._advanceIrregularAnim(dt, this.framesConfig.crawl, CRAWL_TIMINGS);
        if (this.stateTimer >= this.stateDuration) {
          const dist = TaCorridorMap.distanceBetween(this.node, this.map.node);
          const roll = Math.random();
          const feintChance = 0.34 * director.tension;
          const probeChance = isHiding ? 0.38 * director.tension : 0;

          if (isHiding && roll < probeChance) {
            this._startOverheadWindowBreak();
          } else if (roll < probeChance + feintChance) {
            this.state = 'FEINT';
            this.stateTimer = 0;
            this.stateDuration = 2.0 + Math.random() * 1.2;
            this.currentFrame = this.framesConfig.feint[0];
            AudioHook.onGuardianMove('feint');
          } else {
            this._finishEncounter(director, dist);
          }
        }
        break;

      case 'FEINT':
        // 動かさないことで怖さを出す（1コマ固定）
        this.currentFrame = this.framesConfig.feint[0];
        if (this.stateTimer >= this.stateDuration) {
          if (isHiding && Math.random() < 0.32 * director.tension) {
            this._startOverheadWindowBreak();
          } else {
            this._finishEncounter(director);
          }
        }
        break;

      case 'OVERHEAD_CRACK':
        if (this.stateTimer >= this.stateDuration) {
          this.state = 'OVERHEAD_SHATTER';
          this.stateTimer = 0;
          this.stateDuration = 0.75;
          this._spawnShards('overhead');
          AudioHook.onGlassBreak('overhead');
          AudioHook.onRipple(1.0);
        }
        break;

      case 'OVERHEAD_SHATTER':
        if (this.stateTimer >= this.stateDuration) {
          this.state = 'OVERHEAD_PROBE';
          this.stateTimer = 0;
          this.stateDuration = 2.8 + Math.random() * 1.4;
          this.animStep = 0;
          this.animTimerMs = 0;
          this.currentFrame = this.framesConfig.probe[0];
          AudioHook.onGuardianMove('probe');
        }
        break;

      case 'OVERHEAD_PROBE':
        this._advanceIrregularAnim(dt, this.framesConfig.probe, PROBE_TIMINGS);
        // 探っている間ガラス粉がパラパラ落ちる
        if (Math.random() < 0.35) {
          this.dust.push({
            x: 0.25 + Math.random() * 0.5,
            y: 0.14 + Math.random() * 0.08,
            vy: 0.18 + Math.random() * 0.2,
          });
        }
        if (this.stateTimer >= this.stateDuration) {
          this._finishEncounter(director);
        }
        break;
    }

    return { resetPlayer: false };
  }

  _updateRoam(_dt, { isMoving, isHiding, atCorner, director }) {
    if (this.stateTimer < this.stateDuration) return;

    // 1ステップ田の字マップ上を移動（角を曲がって回り込む思考）
    this._stepOnMap(director);
    this.stateTimer = 0;

    const dist = TaCorridorMap.distanceBetween(this.node, this.map.node);

    // 眠気が強いときは出現間隔を伸ばして遠ざける
    if (director.sleepiness >= 0.65 && Math.random() < 0.65) {
      this._relocateAway();
      this.stateDuration = 4.8;
      return;
    }

    // 潜伏中、近くにいるならランダムで頭上の窓を割って探りに来る
    if (isHiding && dist <= 1 && Math.random() < 0.45 * director.tension) {
      this._startOverheadWindowBreak();
      return;
    }

    // 歩行中、中距離にいるなら「ちょっと奥（窓2〜3枚先）の窓割り」で這い出す
    if (
      isMoving &&
      !atCorner &&
      this.map.progress > 15 &&
      this.map.progress < 75 &&
      dist <= 2 &&
      Math.random() < 0.32 * director.tension
    ) {
      this.state = 'MID_WINDOW_BREAK';
      this.stateTimer = 0;
      this.stateDuration = 1.75; // 1.5〜2秒の猶予
      this._spawnShards('mid');
      AudioHook.onGlassBreak('mid');
      AudioHook.onRipple(0.85);
      return;
    }

    // 奥のT字路・十字路を横切る徘徊演出
    if (!isHiding && !atCorner && dist === 2 && Math.random() < 0.55) {
      this.state = 'CROSSING_FAR';
      this.stateTimer = 0;
      this.stateDuration = 2.1;
      this.crossSide = Math.random() < 0.5 ? 1 : -1;
      AudioHook.onRipple(0.4);
      return;
    }

    // 同ノードまで接近したら通過イベント
    if (dist === 0) {
      this._enterPassing(director);
      return;
    }

    this.stateDuration = Math.max(1.8, (3.2 - director.tension * 0.6) + Math.random() * 1.2);
  }

  _stepOnMap(director) {
    const neighbors = this.map.getNeighbors(this.node);
    if (neighbors.length === 0) return;

    // 警戒度が高いほどプレイヤー方向へ寄り、眠気時はランダムに逸れる
    const chaseProb = Math.min(0.75, 0.35 * director.tension);
    if (Math.random() < chaseProb) {
      neighbors.sort(
        (a, b) =>
          TaCorridorMap.distanceBetween(a, this.map.node) -
          TaCorridorMap.distanceBetween(b, this.map.node)
      );
      this.node = neighbors[0];
    } else {
      this.node = neighbors[Math.floor(Math.random() * neighbors.length)];
    }
  }

  _enterPassing(director) {
    this.state = 'PASSING';
    this.stateTimer = 0;
    this.stateDuration = 2.6 + Math.random() * 1.4 / Math.max(0.7, director.tension);
    this.animStep = 0;
    this.animTimerMs = 0;
    AudioHook.onRipple(0.8);
    AudioHook.onGuardianMove('passing');
  }

  _startOverheadWindowBreak() {
    this.state = 'OVERHEAD_CRACK';
    this.stateTimer = 0;
    this.stateDuration = 0.8;
    this._generateCracks();
    AudioHook.onGlassCrack();
    AudioHook.onRipple(0.75);
  }

  _finishEncounter(director) {
    this.state = 'ROAM';
    this.stateTimer = 0;
    this.stateDuration = 3.6 / Math.max(0.6, director.tension) + Math.random() * 1.5;
    this.playerStepsSinceEvent = 0;
    this._relocateAway();
  }

  _relocateAway() {
    const candidates = [];
    for (let y = 0; y < this.map.height; y += 1) {
      for (let x = 0; x < this.map.width; x += 1) {
        if (TaCorridorMap.distanceBetween({ x, y }, this.map.node) >= 2) {
          candidates.push({ x, y });
        }
      }
    }
    if (candidates.length > 0) {
      this.node = candidates[Math.floor(Math.random() * candidates.length)];
    }
  }

  _advanceIrregularAnim(dt, frameList, timings) {
    this.animTimerMs += dt * 1000;
    const wait = timings[this.animStep % timings.length];
    if (this.animTimerMs >= wait) {
      this.animTimerMs = 0;
      this.animStep += 1;
      this.currentFrame = frameList[this.animStep % frameList.length];
    }
  }

  _generateCracks() {
    this.crackLines = [];
    const cx = 0.5 + (Math.random() - 0.5) * 0.16;
    const cy = 0.11;
    for (let i = 0; i < 7; i += 1) {
      const angle = (Math.PI * 2 * i) / 7 + (Math.random() - 0.5) * 0.35;
      const len = 0.08 + Math.random() * 0.12;
      this.crackLines.push({
        x1: cx,
        y1: cy,
        x2: cx + Math.cos(angle) * len,
        y2: Math.max(0.02, cy + Math.sin(angle) * len * 0.65),
      });
    }
  }

  _spawnShards(mode) {
    this.shards = [];
    const count = mode === 'overhead' ? 16 : 10;
    for (let i = 0; i < count; i += 1) {
      this.shards.push({
        x: mode === 'overhead' ? 0.18 + Math.random() * 0.64 : 0.32 + Math.random() * 0.14,
        y: mode === 'overhead' ? 0.08 + Math.random() * 0.1 : 0.36 + Math.random() * 0.12,
        vx: (Math.random() - 0.5) * (mode === 'overhead' ? 0.25 : 0.38),
        vy: mode === 'overhead' ? 0.25 + Math.random() * 0.45 : 0.12 + Math.random() * 0.25,
        size: 5 + Math.random() * 9,
        rot: Math.random() * Math.PI * 2,
        trail: [],
      });
    }
  }

  _updateParticles(dt) {
    for (const s of this.shards) {
      s.trail.push({ x: s.x, y: s.y });
      if (s.trail.length > 3) s.trail.shift();
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 0.95 * dt;
    }
    this.shards = this.shards.filter((s) => s.y < 1.05);

    for (const d of this.dust) {
      d.y += d.vy * dt;
    }
    this.dust = this.dust.filter((d) => d.y < 0.98);
  }
}
