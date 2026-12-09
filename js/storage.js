const STORAGE_KEY = 'deadman_save_v1';

function defaultData() {
  return {
    unlockedStages: ['stage01'],
    normalCleared: [],
    deadmanCleared: [],
    sleepRecord: null, // { timestamp, timeText, stageId, depth, sleepy, wasHiding }
  };
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultData();
    const parsed = JSON.parse(raw);
    return { ...defaultData(), ...parsed };
  } catch {
    return defaultData();
  }
}

export function writeSave(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // プライベートモード等で保存不可の場合は黙殺
  }
}

export function markNormalClear(stageId) {
  const data = loadSave();
  if (!data.normalCleared.includes(stageId)) {
    data.normalCleared.push(stageId);
  }
  writeSave(data);
  return data;
}

export function markDeadmanClear(stageId) {
  const data = loadSave();
  if (!data.deadmanCleared.includes(stageId)) {
    data.deadmanCleared.push(stageId);
  }
  data.sleepRecord = null;
  writeSave(data);
  return data;
}

export function saveSleepSnapshot({ stageId, depth, sleepy, wasHiding }) {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const data = loadSave();
  data.sleepRecord = {
    timestamp: now.getTime(),
    hour: now.getHours(),
    timeText: `${hh}:${mm}`,
    stageId,
    depth,
    sleepy,
    wasHiding,
  };
  writeSave(data);
}

export function clearSleepSnapshot() {
  const data = loadSave();
  data.sleepRecord = null;
  writeSave(data);
}
