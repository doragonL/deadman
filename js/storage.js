const STORAGE_KEY = "deadman_save_v1";

function createDefaultData() {
  return {
    unlockedIndex: 0,
    stages: {}
  };
}

export function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultData();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return createDefaultData();
    return {
      unlockedIndex: Number.isFinite(parsed.unlockedIndex) ? parsed.unlockedIndex : 0,
      stages: parsed.stages && typeof parsed.stages === "object" ? parsed.stages : {}
    };
  } catch {
    return createDefaultData();
  }
}

export function saveProgress(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // 書き込みに失敗してもゲームは止めない
  }
}

export function saveStageResult(stageId, result) {
  const data = loadProgress();
  const previous = data.stages[stageId] ?? {};
  data.stages[stageId] = {
    ...previous,
    ...result,
    completedAt: Date.now()
  };
  if (result.clear === "front") {
    const index = STAGES_INDEX[stageId];
    if (Number.isFinite(index)) {
      data.unlockedIndex = Math.max(data.unlockedIndex, Math.min(index + 1, 4));
    }
  }
  saveProgress(data);
  return data;
}

const STAGES_INDEX = {
  school_night: 0,
  konbini_night: 1,
  shrine_night: 2,
  backrooms_silent: 3,
  bedroom_late_night: 4
};
