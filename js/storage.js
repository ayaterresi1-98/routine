/* ==========================================================================
   يومي — Local Storage & Automatic Daily Rollover Engine
   Designed with a clean adapter boundary so Supabase cloud sync can be
   plugged in later without rewriting the UI.
   ========================================================================== */

window.YawmiStorage = (function () {
  const STORAGE_KEY = 'yawmi_routine_app_v3';
  const PREVIOUS_KEY = 'yawmi_routine_app_v2';

  function getLocalDateKey(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function createDemoState(keepTheme) {
    const demoNotes = window.YawmiData.DEMO_NOTES || { dailyNote: '', sectionNotes: {} };
    return {
      version: 3,
      lastActiveDate: getLocalDateKey(),
      theme: keepTheme
        ? JSON.parse(JSON.stringify(keepTheme))
        : JSON.parse(JSON.stringify(window.YawmiColors.DEFAULT_THEME)),
      tasks: window.YawmiData.createStarterTasks(),
      dailyNote: demoNotes.dailyNote || '',
      sectionNotes: {
        work: demoNotes.sectionNotes?.work || '',
        home: demoNotes.sectionNotes?.home || '',
        sports: demoNotes.sectionNotes?.sports || '',
        skincare: demoNotes.sectionNotes?.skincare || ''
      },
      tipIndex: {
        general: 0,
        work: 0,
        home: 0,
        sports: 0,
        skincare: 0
      }
    };
  }

  function createInitialState(keepTheme) {
    return {
      version: 3,
      lastActiveDate: getLocalDateKey(),
      theme: keepTheme
        ? JSON.parse(JSON.stringify(keepTheme))
        : JSON.parse(JSON.stringify(window.YawmiColors.DEFAULT_THEME)),
      tasks: [],
      dailyNote: '',
      sectionNotes: {
        work: '',
        home: '',
        sports: '',
        skincare: ''
      },
      tipIndex: {
        general: 0,
        work: 0,
        home: 0,
        sports: 0,
        skincare: 0
      }
    };
  }

  function createEmptyState(keepTheme) {
    return createInitialState(keepTheme);
  }

  function performDailyRollover(state, targetDateKey) {
    const nextTasks = [];
    let renewedCount = 0;

    for (const task of state.tasks) {
      if (task.isDaily) {
        // Daily routine tasks automatically reappear fresh every new day
        nextTasks.push({
          ...task,
          status: 'todo'
        });
        renewedCount += 1;
      } else if (task.status !== 'done') {
        // Keep unfinished one-off tasks so nothing important is lost; clear completed one-offs
        nextTasks.push(task);
      }
    }

    return {
      state: {
        ...state,
        lastActiveDate: targetDateKey,
        tasks: nextTasks,
        tipIndex: {
          ...state.tipIndex,
          general: ((state.tipIndex?.general || 0) + 1) % window.YawmiData.GENERAL_HABIT_TIPS.length
        }
      },
      renewedCount
    };
  }

  function loadState() {
    const todayKey = getLocalDateKey();
    let parsed = null;

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) parsed = JSON.parse(raw);
    } catch (err) {
      console.warn('Could not parse saved state, initializing fresh state.', err);
    }

    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.tasks)) {
      // Carry over user's customized theme if they used v2, while starting with clean empty tasks
      let carriedTheme = null;
      try {
        const prevRaw = localStorage.getItem(PREVIOUS_KEY);
        if (prevRaw) {
          const prev = JSON.parse(prevRaw);
          if (prev?.theme) carriedTheme = prev.theme;
        }
      } catch {
        // ignore migration error
      }
      const fresh = createInitialState(carriedTheme);
      saveState(fresh);
      return { state: fresh, rolledOver: false, renewedCount: 0 };
    }

    // Merge defaults for forward compatibility
    const hydrated = {
      ...createInitialState(),
      ...parsed,
      theme: {
        background: parsed.theme?.background || window.YawmiColors.DEFAULT_THEME.background,
        sections: {
          ...window.YawmiColors.DEFAULT_THEME.sections,
          ...(parsed.theme?.sections || {})
        }
      },
      sectionNotes: {
        work: '',
        home: '',
        sports: '',
        skincare: '',
        ...(parsed.sectionNotes || {})
      },
      tipIndex: {
        general: 0,
        work: 0,
        home: 0,
        sports: 0,
        skincare: 0,
        ...(parsed.tipIndex || {})
      }
    };

    // Automatic new day detection
    if (hydrated.lastActiveDate !== todayKey) {
      const result = performDailyRollover(hydrated, todayKey);
      saveState(result.state);
      return { state: result.state, rolledOver: true, renewedCount: result.renewedCount };
    }

    return { state: hydrated, rolledOver: false, renewedCount: 0 };
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.error('Failed to save state to localStorage:', err);
    }
  }

  function startNewDayManually(state) {
    const result = performDailyRollover(state, getLocalDateKey());
    saveState(result.state);
    return result;
  }

  function exportJson(state) {
    return JSON.stringify(state, null, 2);
  }

  function importJson(rawText) {
    const parsed = JSON.parse(rawText);
    if (!parsed || !Array.isArray(parsed.tasks)) {
      throw new Error('ملف النسخة الاحتياطية غير صالح');
    }
    saveState(parsed);
    return loadState().state;
  }

  function loadDemoData(keepTheme) {
    const demo = createDemoState(keepTheme);
    saveState(demo);
    return demo;
  }

  function clearAllTasks(keepTheme) {
    const empty = createEmptyState(keepTheme);
    saveState(empty);
    return empty;
  }

  return {
    getLocalDateKey,
    loadState,
    saveState,
    startNewDayManually,
    loadDemoData,
    clearAllTasks,
    exportJson,
    importJson
  };
})();
