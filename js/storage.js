(function (root) {
  "use strict";

  const STORAGE_KEY = "teatrolingo_v1";

  function getUtils() {
    return root.AppUtils || require("./utils.js");
  }

  function getAlucineScript() {
    return root.ALUCINE_SCRIPT || require("../data/alucine.js");
  }

  function createDefaultData() {
    const utils = getUtils();
    const alucine = getAlucineScript();
    return {
      version: 1,
      scripts: [JSON.parse(JSON.stringify(alucine))],
      activeScriptId: alucine.id,
      activeCharacterFilter: "NORMAN",
      progress: {},
      profile: {
        xp: 0,
        dailyXp: 0,
        dailyGoal: 60,
        dailyDate: utils.todayKey(),
        streakDays: 1,
        lastActiveDate: utils.todayKey(),
        lessonsCompleted: {}
      },
      settings: {
        theme: "dark",
        fontScale: 1,
        sfx: true,
        heartsEnabled: false,
        autoSpeakCue: false,
        speechRate: 1.0,
        readStageDirs: false,
        handsFreeDelay: 6,
        echoPattern: "cue-pause-reply",
        echoRepeats: 1,
        echoPauseSec: 5,
        echoHideText: false,
        voiceMap: {}
      }
    };
  }

  function safeReadRaw() {
    try {
      if (typeof localStorage === "undefined") return null;
      return localStorage.getItem(STORAGE_KEY);
    } catch (_) {
      return null;
    }
  }

  function safeWriteRaw(val) {
    try {
      if (typeof localStorage === "undefined") return;
      localStorage.setItem(STORAGE_KEY, val);
    } catch (_) {
      // Ignorar si almacenamiento restringido
    }
  }

  function loadData() {
    const defaults = createDefaultData();
    const raw = safeReadRaw();
    if (!raw) {
      safeWriteRaw(JSON.stringify(defaults));
      return defaults;
    }

    try {
      const parsed = JSON.parse(raw);
      const merged = {
        ...defaults,
        ...parsed,
        profile: { ...defaults.profile, ...(parsed.profile || {}) },
        settings: { ...defaults.settings, ...(parsed.settings || {}) },
        progress: parsed.progress || {}
      };

      // Asegurar que la obra integrada ALUCINE siempre esté actualizada
      const alucine = getAlucineScript();
      const idx = (merged.scripts || []).findIndex(s => s.id === alucine.id);
      if (idx === -1) {
        merged.scripts = [JSON.parse(JSON.stringify(alucine)), ...(merged.scripts || [])];
      } else {
        const preservedMyChars = merged.scripts[idx].myCharacters;
        merged.scripts[idx] = JSON.parse(JSON.stringify(alucine));
        if (Array.isArray(preservedMyChars) && preservedMyChars.length > 0) {
          merged.scripts[idx].myCharacters = preservedMyChars;
        }
      }

      if (!merged.scripts.some(s => s.id === merged.activeScriptId)) {
        merged.activeScriptId = alucine.id;
      }

      refreshDailyStats(merged);
      return merged;
    } catch (_) {
      return defaults;
    }
  }

  function refreshDailyStats(data) {
    const utils = getUtils();
    const today = utils.todayKey();
    const yesterday = utils.yesterdayKey();

    if (data.profile.dailyDate !== today) {
      data.profile.dailyDate = today;
      data.profile.dailyXp = 0;
    }
    if (data.profile.lastActiveDate && data.profile.lastActiveDate !== today && data.profile.lastActiveDate !== yesterday) {
      // Racha se reinicia al empezar un nuevo día tras faltar alguno
      data.profile.streakDays = 0;
    }
  }

  let _cache = null;

  function getData() {
    if (!_cache) {
      _cache = loadData();
    } else {
      refreshDailyStats(_cache);
    }
    return _cache;
  }

  function saveData(data) {
    _cache = data || getData();
    safeWriteRaw(JSON.stringify(_cache));
    return _cache;
  }

  function getActiveScript() {
    const data = getData();
    return data.scripts.find(s => s.id === data.activeScriptId) || data.scripts[0];
  }

  function progressKey(scriptId, lineId) {
    return `${scriptId}::${lineId}`;
  }

  const LEITNER_INTERVALS_MS = [
    0,
    10 * 60 * 1000,
    24 * 3600 * 1000,
    3 * 24 * 3600 * 1000,
    7 * 24 * 3600 * 1000,
    14 * 24 * 3600 * 1000
  ];

  function getLineProgress(scriptId, lineId) {
    const data = getData();
    const key = progressKey(scriptId, lineId);
    const saved = data.progress[key];
    return {
      attempts: 0,
      correct: 0,
      streak: 0,
      mastery: 0,
      doubt: false,
      excluded: false,
      box: 0,
      nextReviewAt: null,
      lastSeen: null,
      note: "",
      ...(saved || {})
    };
  }

  function touchStreak(data) {
    const utils = getUtils();
    const today = utils.todayKey();
    const yesterday = utils.yesterdayKey();
    if (data.profile.lastActiveDate !== today) {
      if (data.profile.lastActiveDate === yesterday) {
        data.profile.streakDays = (data.profile.streakDays || 0) + 1;
      } else {
        data.profile.streakDays = Math.max(1, data.profile.streakDays || 1);
      }
      data.profile.lastActiveDate = today;
    }
  }

  function recordAttempt(scriptId, lineId, isCorrect, xpGain = 10) {
    const data = getData();
    refreshDailyStats(data);
    const key = progressKey(scriptId, lineId);
    const prev = getLineProgress(scriptId, lineId);

    const now = Date.now();
    const nextBox = isCorrect ? Math.min(5, (prev.box || 0) + 1) : 0;
    const next = {
      ...prev,
      attempts: prev.attempts + 1,
      correct: prev.correct + (isCorrect ? 1 : 0),
      streak: isCorrect ? prev.streak + 1 : 0,
      mastery: isCorrect ? Math.min(100, prev.mastery + 25) : Math.max(0, prev.mastery - 15),
      box: nextBox,
      nextReviewAt: now + LEITNER_INTERVALS_MS[nextBox],
      lastSeen: now
    };

    if (isCorrect && (next.mastery >= 80 || next.streak >= 2)) {
      next.doubt = false;
    }
    if (!isCorrect && next.attempts >= 1) {
      next.doubt = true;
    }

    data.progress[key] = next;

    if (isCorrect && xpGain > 0) {
      data.profile.xp += xpGain;
      data.profile.dailyXp += xpGain;
      touchStreak(data);
    }

    saveData(data);
    return next;
  }

  function awardBonusXp(xpGain = 25, lessonKey = null) {
    const data = getData();
    refreshDailyStats(data);
    data.profile.xp += xpGain;
    data.profile.dailyXp += xpGain;
    touchStreak(data);
    if (lessonKey) {
      data.profile.lessonsCompleted[lessonKey] = (data.profile.lessonsCompleted[lessonKey] || 0) + 1;
    }
    saveData(data);
    return data.profile;
  }

  function toggleDoubt(scriptId, lineId) {
    const data = getData();
    const key = progressKey(scriptId, lineId);
    const prev = getLineProgress(scriptId, lineId);
    const next = { ...prev, doubt: !prev.doubt, lastSeen: Date.now() };
    data.progress[key] = next;
    saveData(data);
    return next.doubt;
  }

  function setDoubt(scriptId, lineId, flag) {
    const data = getData();
    const key = progressKey(scriptId, lineId);
    const prev = getLineProgress(scriptId, lineId);
    const next = { ...prev, doubt: !!flag, lastSeen: Date.now() };
    data.progress[key] = next;
    saveData(data);
    return next;
  }

  function markMastered(scriptId, lineId) {
    const data = getData();
    refreshDailyStats(data);
    const key = progressKey(scriptId, lineId);
    const prev = getLineProgress(scriptId, lineId);
    const now = Date.now();
    const nextBox = Math.max(prev.box || 0, 3);
    const next = {
      ...prev,
      attempts: prev.attempts + 1,
      correct: prev.correct + 1,
      streak: prev.streak + 1,
      mastery: Math.max(85, Math.min(100, prev.mastery + 35)),
      box: nextBox,
      nextReviewAt: now + LEITNER_INTERVALS_MS[nextBox],
      doubt: false,
      lastSeen: now
    };
    data.progress[key] = next;
    data.profile.xp += 10;
    data.profile.dailyXp += 10;
    touchStreak(data);
    saveData(data);
    return next;
  }

  function saveNote(scriptId, lineId, noteText) {
    const data = getData();
    const key = progressKey(scriptId, lineId);
    const prev = getLineProgress(scriptId, lineId);
    data.progress[key] = { ...prev, note: String(noteText || "").trim() };
    saveData(data);
    return data.progress[key];
  }

  function toggleExcluded(scriptId, lineId) {
    const data = getData();
    const key = progressKey(scriptId, lineId);
    const prev = getLineProgress(scriptId, lineId);
    const next = { ...prev, excluded: !prev.excluded };
    data.progress[key] = next;
    saveData(data);
    return next.excluded;
  }

  function setExcludedBulk(scriptId, lineIds, flag) {
    const data = getData();
    let count = 0;
    (lineIds || []).forEach(lineId => {
      const key = progressKey(scriptId, lineId);
      const prev = getLineProgress(scriptId, lineId);
      if (prev.excluded !== Boolean(flag)) count++;
      data.progress[key] = { ...prev, excluded: Boolean(flag) };
    });
    saveData(data);
    return count;
  }

  function getExcludedIds(scriptId) {
    const data = getData();
    const prefix = `${scriptId}::`;
    const excluded = new Set();
    Object.keys(data.progress).forEach(k => {
      if (k.startsWith(prefix) && data.progress[k] && data.progress[k].excluded) {
        excluded.add(k.slice(prefix.length));
      }
    });
    return excluded;
  }

  function isDueForReview(prog, now = Date.now()) {
    if (!prog || prog.excluded) return false;
    if (prog.doubt) return true;
    return prog.nextReviewAt != null && prog.nextReviewAt <= now;
  }

  function setActiveScript(scriptId) {
    const data = getData();
    const target = data.scripts.find(s => s.id === scriptId);
    if (!target) return null;
    data.activeScriptId = scriptId;
    const myChars = target.myCharacters || [];
    data.activeCharacterFilter = myChars.length === 1 ? myChars[0] : myChars.length > 1 ? myChars[0] : "ALL";
    saveData(data);
    return target;
  }

  function setActiveCharacterFilter(charFilter) {
    const data = getData();
    data.activeCharacterFilter = charFilter;
    saveData(data);
  }

  function addCustomScript(scriptObj) {
    const data = getData();
    const existingIdx = data.scripts.findIndex(s => s.id === scriptObj.id);
    if (existingIdx !== -1) {
      data.scripts[existingIdx] = scriptObj;
    } else {
      data.scripts.push(scriptObj);
    }
    data.activeScriptId = scriptObj.id;
    data.activeCharacterFilter =
      scriptObj.myCharacters && scriptObj.myCharacters.length > 0 ? scriptObj.myCharacters[0] : "ALL";
    saveData(data);
    return scriptObj;
  }

  function deleteCustomScript(scriptId) {
    const data = getData();
    const target = data.scripts.find(s => s.id === scriptId);
    if (!target || target.builtIn) return false;
    data.scripts = data.scripts.filter(s => s.id !== scriptId);
    if (data.activeScriptId === scriptId) {
      data.activeScriptId = data.scripts[0].id;
      const my = data.scripts[0].myCharacters || [];
      data.activeCharacterFilter = my[0] || "ALL";
    }
    saveData(data);
    return true;
  }

  function updateMyCharacters(scriptId, charIds) {
    const data = getData();
    const target = data.scripts.find(s => s.id === scriptId);
    if (!target) return null;
    target.myCharacters = [...charIds];
    if (data.activeScriptId === scriptId) {
      if (
        data.activeCharacterFilter !== "ALL_MINE" &&
        !target.myCharacters.includes(data.activeCharacterFilter)
      ) {
        data.activeCharacterFilter = target.myCharacters[0] || "ALL_MINE";
      }
    }
    saveData(data);
    return target;
  }

  function updateSettings(patch) {
    const data = getData();
    data.settings = { ...data.settings, ...patch };
    if (patch.dailyGoal !== undefined) {
      data.profile.dailyGoal = Math.max(10, Math.min(500, Number(patch.dailyGoal) || 60));
    }
    saveData(data);
    return data.settings;
  }

  function resetProgress(scriptId = null) {
    const data = getData();
    if (!scriptId) {
      data.progress = {};
      data.profile.xp = 0;
      data.profile.dailyXp = 0;
      data.profile.lessonsCompleted = {};
    } else {
      const prefix = `${scriptId}::`;
      Object.keys(data.progress).forEach(k => {
        if (k.startsWith(prefix)) delete data.progress[k];
      });
    }
    saveData(data);
    return data;
  }

  function exportBackupJson() {
    return JSON.stringify(getData(), null, 2);
  }

  function importBackupJson(rawJson) {
    const parsed = JSON.parse(rawJson);
    if (!parsed || !Array.isArray(parsed.scripts)) {
      throw new Error("El archivo no tiene un formato de copia válido.");
    }
    safeWriteRaw(JSON.stringify(parsed));
    _cache = null;
    return getData();
  }

  const AppStorage = {
    STORAGE_KEY,
    getData,
    saveData,
    getActiveScript,
    getLineProgress,
    recordAttempt,
    awardBonusXp,
    toggleDoubt,
    setDoubt,
    markMastered,
    saveNote,
    toggleExcluded,
    setExcludedBulk,
    getExcludedIds,
    isDueForReview,
    setActiveScript,
    setActiveCharacterFilter,
    addCustomScript,
    deleteCustomScript,
    updateMyCharacters,
    updateSettings,
    resetProgress,
    exportBackupJson,
    importBackupJson
  };

  root.AppStorage = AppStorage;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = AppStorage;
  }
})(typeof window !== "undefined" ? window : globalThis);
