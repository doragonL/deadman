// 後から効果音・環境音を差し込むための空フック
export const AudioHook = {
  unlock() {},
  onStateChange(_prevState, _nextState) {},
  onStep(_depth) {},
  onRipple(_intensity) {},
  onGlassCrack() {},
  onGlassBreak(_distanceType) {}, // 'overhead' | 'mid'
  onGuardianMove(_action) {},
  onCaughtNoise() {},
  onClear(_type) {}, // 'normal' | 'deadman'
};
