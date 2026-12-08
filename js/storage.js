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
    return {
      unlockedIndex: typeof parsed.unlockedIndex === "number" ? parsed.unlockedIndex : 0,
      stages: parsed.stages && typeof parsed.stages === "object" ? parsed.stages : {}
    };
  } catch {
    return createDefaultData();
  }
}

export function saveStageResult(stageId, stageIndex, type) {
  const data = loadProgress();
  if (!data.stages[stageId]) {
    data.stages[stageId] = { clear: false, asleep: false };
  }
  if (type === "clear") {
    data.stages[stageId].clear = true;
    data.unlockedIndex = Math.max(data.unlockedIndex, stageIndex + 1);
  } else if (type === "asleep") {
    data.stages[stageId].asleep = true;
    data.unlockedIndex = Math.max(data.unlockedIndex, stageIndex + 1);
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ストレージ容量制限時は無視
  }
  return data;
}
