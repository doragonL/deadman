export const STAGES = [
  {
    id: "school_night",
    number: "01",
    title: "01. 夜の校舎",
    subtitle: "窓際の廊下 ／ 逆さまの生徒",
    goalSteps: 36,
    sleepThresholdSec: 180,
    propType: "window",
    hideLabel: "窓下の壁際に張り付いている",
    guardian: {
      name: "逆さまの生徒",
      sprite: "./assets/entities/school.png",
      silhouetteType: "upside_down",
      patrolCycleSec: [9, 15],
      warningDurationSec: 4.4,
      passingDurationSec: 5.0,
      originY: 0.34,
      rippleOrigin: "top",
      parts: [
        {
          id: "body",
          sx: 0.25, sy: 0.22, sw: 0.5, sh: 0.34,
          ox: 0, oy: -0.1,
          swayX: 4, swayY: 5, swayFreq: 0.7,
          rotAmp: 0.03, rotFreq: 0.55, phase: 0
        },
        {
          id: "left_hand",
          sx: 0.05, sy: 0.2, sw: 0.36, sh: 0.35,
          ox: -0.26, oy: -0.1,
          swayX: 2, swayY: 3, swayFreq: 1.3,
          rotAmp: 0.08, rotFreq: 1.6, tremble: 1.8, phase: 1.1
        },
        {
          id: "right_hand",
          sx: 0.55, sy: 0.28, sw: 0.4, sh: 0.48,
          ox: 0.24, oy: 0.04,
          swayX: 2.5, swayY: 4, swayFreq: 1.1,
          rotAmp: 0.09, rotFreq: 1.4, tremble: 2.0, phase: 2.4
        },
        {
          id: "head",
          sx: 0.24, sy: 0.38, sw: 0.42, sh: 0.28,
          ox: -0.04, oy: 0.04,
          swayX: 3, swayY: 4, swayFreq: 0.9,
          rotAmp: 0.16, rotFreq: 0.65, phase: 0.6
        },
        {
          id: "hair",
          sx: 0.2, sy: 0.52, sw: 0.46, sh: 0.32,
          ox: -0.05, oy: 0.2,
          swayX: 6, swayY: 3, swayFreq: 1.05,
          rotAmp: 0.07, rotFreq: 0.9, phase: 1.9
        }
      ]
    }
  },
  {
    id: "konbini_midnight",
    number: "02",
    title: "02. 深夜のコンビニ",
    subtitle: "暗い陳列棚 ／ 棚越しの店員",
    goalSteps: 40,
    sleepThresholdSec: 180,
    propType: "shelf",
    hideLabel: "陳列棚の陰に身を寄せている",
    guardian: {
      name: "棚越しの店員",
      sprite: "./assets/entities/konbini.png",
      silhouetteType: "tall_neck",
      patrolCycleSec: [8, 14],
      warningDurationSec: 4.0,
      passingDurationSec: 5.2,
      originY: 0.46,
      rippleOrigin: "side",
      parts: [
        {
          id: "body",
          sx: 0.35, sy: 0.16, sw: 0.52, sh: 0.8,
          ox: 0.1, oy: 0.08,
          swayX: 3, swayY: 4, swayFreq: 0.55,
          rotAmp: 0.03, rotFreq: 0.45, phase: 0
        },
        {
          id: "head",
          sx: 0.14, sy: 0.18, sw: 0.36, sh: 0.4,
          ox: -0.2, oy: -0.08,
          swayX: 5, swayY: 6, swayFreq: 0.85,
          rotAmp: 0.18, rotFreq: 0.6, phase: 1.3
        },
        {
          id: "hands",
          sx: 0.32, sy: 0.54, sw: 0.38, sh: 0.4,
          ox: 0.0, oy: 0.22,
          swayX: 3, swayY: 5, swayFreq: 1.2,
          rotAmp: 0.07, rotFreq: 1.1, tremble: 1.7, phase: 2.2
        }
      ]
    }
  },
  {
    id: "shrine_night",
    number: "03",
    title: "03. 夜の神社",
    subtitle: "霧の参道 ／ 柱に紛れる神職",
    goalSteps: 44,
    sleepThresholdSec: 180,
    propType: "torii",
    hideLabel: "鳥居の柱の裏で息を殺している",
    guardian: {
      name: "柱に紛れる神職",
      sprite: "./assets/entities/shrine.png",
      silhouetteType: "shrine_priest",
      patrolCycleSec: [10, 16],
      warningDurationSec: 4.6,
      passingDurationSec: 5.4,
      originY: 0.48,
      rippleOrigin: "bottom",
      parts: [
        {
          id: "robe",
          sx: 0.22, sy: 0.28, sw: 0.56, sh: 0.68,
          ox: 0, oy: 0.12,
          swayX: 4, swayY: 3, swayFreq: 0.5,
          rotAmp: 0.025, rotFreq: 0.4, phase: 0
        },
        {
          id: "head",
          sx: 0.32, sy: 0.05, sw: 0.36, sh: 0.32,
          ox: 0, oy: -0.28,
          swayX: 2.5, swayY: 2.5, swayFreq: 0.65,
          rotAmp: 0.1, rotFreq: 0.5, phase: 0.9
        },
        {
          id: "left_sleeves",
          sx: 0.1, sy: 0.42, sw: 0.32, sh: 0.44,
          ox: -0.24, oy: 0.1,
          swayX: 5, swayY: 4, swayFreq: 1.0,
          rotAmp: 0.09, rotFreq: 0.95, tremble: 1.4, phase: 1.7
        },
        {
          id: "right_sleeves",
          sx: 0.56, sy: 0.42, sw: 0.32, sh: 0.44,
          ox: 0.24, oy: 0.1,
          swayX: 5, swayY: 4, swayFreq: 1.05,
          rotAmp: 0.09, rotFreq: 1.0, tremble: 1.4, phase: 2.8
        }
      ]
    }
  },
  {
    id: "backrooms_silent",
    number: "04",
    title: "04. 無音のバックルーム",
    subtitle: "仕切り壁の角 ／ 壁を聴くもの",
    goalSteps: 48,
    sleepThresholdSec: 180,
    propType: "pillar",
    hideLabel: "壁の角に背中を預けている",
    guardian: {
      name: "壁を聴くもの",
      sprite: "./assets/entities/backrooms.png",
      silhouetteType: "listener",
      patrolCycleSec: [8, 14],
      warningDurationSec: 3.8,
      passingDurationSec: 5.5,
      originY: 0.46,
      rippleOrigin: "side",
      parts: [
        {
          id: "torso",
          sx: 0.36, sy: 0.32, sw: 0.6, sh: 0.46,
          ox: 0.14, oy: 0.04,
          swayX: 3, swayY: 3, swayFreq: 0.6,
          rotAmp: 0.03, rotFreq: 0.5, phase: 0
        },
        {
          id: "head",
          sx: 0.12, sy: 0.08, sw: 0.52, sh: 0.48,
          ox: -0.1, oy: -0.16,
          swayX: 3.5, swayY: 4, swayFreq: 0.75,
          rotAmp: 0.15, rotFreq: 0.7, phase: 1.2
        },
        {
          id: "hand",
          sx: 0.18, sy: 0.62, sw: 0.74, sh: 0.36,
          ox: 0.04, oy: 0.28,
          swayX: 2, swayY: 4, swayFreq: 1.4,
          rotAmp: 0.08, rotFreq: 1.25, tremble: 2.2, phase: 2.5
        }
      ]
    }
  },
  {
    id: "bedroom_midnight",
    number: "05",
    title: "05. 深夜の自室",
    subtitle: "半開きのドア ／ 寝息を数えるもの",
    goalSteps: 30,
    sleepThresholdSec: 150,
    propType: "door",
    hideLabel: "布団の中で目を閉じている",
    guardian: {
      name: "寝息を数えるもの",
      sprite: "./assets/entities/bedroom.png",
      silhouetteType: "door_shadow",
      patrolCycleSec: [12, 18],
      warningDurationSec: 5.0,
      passingDurationSec: 5.6,
      originY: 0.48,
      rippleOrigin: "center",
      parts: [
        {
          id: "body",
          sx: 0.28, sy: 0.3, sw: 0.34, sh: 0.46,
          ox: -0.05, oy: 0.04,
          swayX: 2.5, swayY: 3, swayFreq: 0.45,
          rotAmp: 0.025, rotFreq: 0.4, phase: 0
        },
        {
          id: "head",
          sx: 0.4, sy: 0.16, sw: 0.28, sh: 0.26,
          ox: 0.05, oy: -0.2,
          swayX: 3, swayY: 3, swayFreq: 0.6,
          rotAmp: 0.17, rotFreq: 0.5, phase: 0.8
        },
        {
          id: "hand",
          sx: 0.42, sy: 0.54, sw: 0.32, sh: 0.38,
          ox: 0.08, oy: 0.24,
          swayX: 2, swayY: 4, swayFreq: 1.15,
          rotAmp: 0.08, rotFreq: 0.95, tremble: 1.6, phase: 2.0
        }
      ]
    }
  }
];
