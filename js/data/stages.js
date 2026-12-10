// 全5カテゴリ・39ステージのデータ駆動カタログ
// 実装済み: stage01（夜の学校）
export const STAGE_CATALOG = [
  // 1. 日常・生活空間
  { id: 'daily_01', category: '1. 日常・生活空間', title: '部屋', implemented: false },
  { id: 'daily_02', category: '1. 日常・生活空間', title: '寝室', implemented: false },
  { id: 'daily_03', category: '1. 日常・生活空間', title: 'リビングでテレビを見ている', implemented: false },
  { id: 'daily_04', category: '1. 日常・生活空間', title: 'アパート（夜に自分の練習をしている）', implemented: false },
  { id: 'daily_05', category: '1. 日常・生活空間', title: '「懐かしいのに知らない」実家', implemented: false },
  { id: 'daily_06', category: '1. 日常・生活空間', title: '事故物件の夜（初日）', implemented: false },
  { id: 'daily_07', category: '1. 日常・生活空間', title: '古い写真の暗室（ダークルーム）', implemented: false },

  // 2. 深夜の街・施設
  { id: 'city_01', category: '2. 深夜の街・施設', title: '通学路', implemented: false },
  { id: 'city_02', category: '2. 深夜の街・施設', title: '夜の道', implemented: false },
  {
    id: 'stage01',
    category: '2. 深夜の街・施設',
    title: '夜の学校',
    implemented: true,
    perspective: 'first-person',
    mapType: 'ta-corridor',
    guardian: {
      name: '逆さまの生徒',
      spriteBasePath: './assets/entities/stage01_guardian_sheet',
      frameCount: 7,
      // 0,1,2: 這い寄り徘徊 / 3,4: 窓割り探り手 / 5: フェイント / 6: 至近距離
      frames: {
        crawl: [0, 1, 2],
        probe: [3, 4],
        feint: [5],
        close: [6],
      },
    },
    assets: {
      backgrounds: {
        corridorLong: './assets/backgrounds/stage01_corridor_long.jpg',
        corridorMid: './assets/backgrounds/stage01_corridor_mid.jpg',
        corridorCorner: './assets/backgrounds/stage01_corridor_corner.jpg',
        corridorEnd: './assets/backgrounds/stage01_corridor_end.jpg',
        exitDoor: './assets/backgrounds/stage01_exit_door.jpg',
        windowCrack: './assets/backgrounds/stage01_window_crack.jpg',
      },
      strips: {
        wallClimb: {
          basePath: './assets/entities/stage01_wall_climb_strip',
          frameCount: 4,
        },
        windowBreak: {
          basePath: './assets/entities/stage01_window_break_strip',
          frameCount: 4,
        },
        faceApproach: {
          basePath: './assets/entities/stage01_face_approach_strip',
          frameCount: 4,
        },
      },
      fx: {
        glassShards: './assets/fx/stage01_glass_shards.jpg',
      },
    },
    segmentLength: 100, // 1廊下あたりの距離
    walkSpeed: 28,      // 長押し時の前進速度（単位/秒）
  },
  { id: 'city_04', category: '2. 深夜の街・施設', title: '夜の体育館・部室', implemented: false },
  { id: 'city_05', category: '2. 深夜の街・施設', title: '深夜のコンビニ', implemented: false },
  { id: 'city_06', category: '2. 深夜の街・施設', title: '深夜のコインランドリー', implemented: false },
  { id: 'city_07', category: '2. 深夜の街・施設', title: '終電後の無人駅・最終電車', implemented: false },
  { id: 'city_08', category: '2. 深夜の街・施設', title: '誰もいないエレベーター', implemented: false },
  { id: 'city_09', category: '2. 深夜の街・施設', title: '深夜の自販機コーナー', implemented: false },
  { id: 'city_10', category: '2. 深夜の街・施設', title: '立体駐車場', implemented: false },
  { id: 'city_11', category: '2. 深夜の街・施設', title: '夜の公園', implemented: false },
  { id: 'city_12', category: '2. 深夜の街・施設', title: '閉園後のショッピングモール / ゲームセンター', implemented: false },

  // 3. 和風・自然の異界
  { id: 'jp_01', category: '3. 和風・自然の異界', title: '神社の階段', implemented: false },
  { id: 'jp_02', category: '3. 和風・自然の異界', title: '鳥居', implemented: false },
  { id: 'jp_03', category: '3. 和風・自然の異界', title: '海', implemented: false },
  { id: 'jp_04', category: '3. 和風・自然の異界', title: '夜の森', implemented: false },
  { id: 'jp_05', category: '3. 和風・自然の異界', title: '霧の街', implemented: false },
  { id: 'jp_06', category: '3. 和風・自然の異界', title: '深夜の踏切', implemented: false },
  { id: 'jp_07', category: '3. 和風・自然の異界', title: '夜の旧トンネル', implemented: false },
  { id: 'jp_08', category: '3. 和風・自然の異界', title: '霧の防波堤・夜の灯台', implemented: false },
  { id: 'jp_09', category: '3. 和風・自然の異界', title: '山奥の終点バス停', implemented: false },

  // 4. シチュエーション・トラブル系
  { id: 'sit_01', category: '4. シチュエーション・トラブル系', title: '宅配・デリバリー', implemented: false },
  { id: 'sit_02', category: '4. シチュエーション・トラブル系', title: '届いた覚えのない置き配・誤配', implemented: false },
  { id: 'sit_03', category: '4. シチュエーション・トラブル系', title: '誘拐された時の予想外なトラブル', implemented: false },
  { id: 'sit_04', category: '4. シチュエーション・トラブル系', title: '知らない車の後部座席', implemented: false },
  { id: 'sit_05', category: '4. シチュエーション・トラブル系', title: '深夜の夜間警備（監視モニター）', implemented: false },
  { id: 'sit_06', category: '4. シチュエーション・トラブル系', title: '閉館後の病院・美術館の巡回', implemented: false },
  { id: 'sit_07', category: '4. シチュエーション・トラブル系', title: 'SCPのDクラス職員', implemented: false },

  // 5. 異常空間・不条理系
  { id: 'abn_01', category: '5. 異常空間・不条理系', title: 'バックルームの放浪者', implemented: false },
  { id: 'abn_02', category: '5. 異常空間・不条理系', title: 'プールルーム（The Poolrooms）', implemented: false },
  { id: 'abn_03', category: '5. 異常空間・不条理系', title: '無限に続くホテルの廊下 / 無限階段', implemented: false },
  { id: 'abn_04', category: '5. 異常空間・不条理系', title: '異界駅（きさらぎ駅系）', implemented: false },
];

export function getStageById(id) {
  return STAGE_CATALOG.find((s) => s.id === id) || null;
}