export const STAGES = [
  {
    id: "school_night",
    number: "01",
    title: "01. 夜の校舎",
    subtitle: "窓際の廊下 ／ 逆さまの生徒",
    goalSteps: 36,
    sleepThresholdSec: 180,
    spriteBase: "school",
    implemented: true,
    sceneType: "school_night",
    corridorSegments: [
      { start: 0, end: 2, left: "window_far", right: "locker" },
      { start: 2, end: 4, left: "window_far", right: "bulletin" },
      { start: 4, end: 6, left: "window_far", right: "locker" },
      { start: 6, end: 8, left: "window_far", right: "classroom_door" },
      { start: 8, end: 10, left: "window_far", right: "locker" },
      { start: 10, end: 12, left: "window_far", right: "bulletin" },
      { start: 12, end: 14, left: "window_far", right: "locker" },
      { start: 14, end: 16, left: "window_far", right: "exit_sign" },
      { start: 16, end: 18, left: "window_far", right: "locker" },
      { start: 18, end: 20, left: "window_far", right: "bulletin" },
      { start: 20, end: 22, left: "window_far", right: "locker" },
      { start: 22, end: 24, left: "window_far", right: "classroom_door" },
      { start: 24, end: 26, left: "window_far", right: "locker" },
      { start: 26, end: 28, left: "window_far", right: "bulletin" },
      { start: 28, end: 30, left: "window_far", right: "locker" },
      { start: 30, end: 32, left: "window_far", right: "exit_sign" },
      { start: 32, end: 34, left: "window_far", right: "locker" },
      { start: 34, end: 36, left: "window_far", right: "bulletin" }
    ]
  },
  {
    id: "konbini_night",
    number: "02",
    title: "02. 深夜のコンビニ",
    subtitle: "棚越しの店員",
    goalSteps: 36,
    sleepThresholdSec: 180,
    spriteBase: "konbini",
    implemented: false,
    sceneType: "konbini_night",
    corridorSegments: []
  },
  {
    id: "shrine_night",
    number: "03",
    title: "03. 夜の神社",
    subtitle: "柱に紛れる神職",
    goalSteps: 36,
    sleepThresholdSec: 180,
    spriteBase: "shrine",
    implemented: false,
    sceneType: "shrine_night",
    corridorSegments: []
  },
  {
    id: "backrooms_silent",
    number: "04",
    title: "04. 無音のバックルーム",
    subtitle: "壁を聴くもの",
    goalSteps: 36,
    sleepThresholdSec: 180,
    spriteBase: "backrooms",
    implemented: false,
    sceneType: "backrooms_silent",
    corridorSegments: []
  },
  {
    id: "bedroom_late_night",
    number: "05",
    title: "05. 深夜の自室",
    subtitle: "寝息を数えるもの",
    goalSteps: 30,
    sleepThresholdSec: 150,
    spriteBase: "bedroom",
    implemented: false,
    sceneType: "bedroom_late_night",
    corridorSegments: []
  }
];

export function getStageById(id) {
  return STAGES.find((stage) => stage.id === id) ?? STAGES[0];
}

export function getStageByIndex(index) {
  return STAGES[index] ?? STAGES[0];
}
