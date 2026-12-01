/* ==========================================================================
   يومي — Main Interactive Application Controller
   - Focused Home (4 warm cards) -> Single Section View
   - Morning / Evening tabs inside every section
   - 1-2-3 numbered ordering with up/down reordering
   - 3 clear task statuses: لم تبدأ | قيد العمل | تم
   - Daily auto-repeating routine vs Today-only tasks
   - Full unrestricted Color Customizer (all colors available)
   - Daily & section-specific habit tips + personal notes
   ========================================================================== */

(function () {
  const { SECTIONS, GENERAL_HABIT_TIPS, SECTION_HABIT_TIPS } = window.YawmiData;
  const Colors = window.YawmiColors;
  const Storage = window.YawmiStorage;

  const loaded = Storage.loadState();
  let state = loaded.state;

  // UI view state
  const ui = {
    activeSectionId: null, // null = home dashboard | 'work' | 'home' | 'sports' | 'skincare'
    activePeriod: getDefaultPeriod(), // 'morning' | 'evening'
    newTaskIsDaily: true,
    editingTaskId: null,
    colorDrawerOpen: false,
    routineModalOpen: false
  };

  // DOM References
  const mainContent = document.getElementById('main-content');
  const btnGoHome = document.getElementById('btn-go-home');
  const btnInstallApp = document.getElementById('btn-install-app');
  const btnOpenColors = document.getElementById('btn-open-colors');
  const btnCloseColors = document.getElementById('btn-close-colors');
  const btnResetColors = document.getElementById('btn-reset-colors');
  const colorDrawer = document.getElementById('color-drawer');
  const colorDrawerBackdrop = document.getElementById('color-drawer-backdrop');
  const colorDrawerBody = document.getElementById('color-drawer-body');

  const btnOpenRoutine = document.getElementById('btn-open-routine');
  const btnCloseRoutine = document.getElementById('btn-close-routine');
  const routineModal = document.getElementById('routine-modal');
  const routineModalBackdrop = document.getElementById('routine-modal-backdrop');
  const routineModalBody = document.getElementById('routine-modal-body');
  const toastContainer = document.getElementById('toast-container');

  function getDefaultPeriod() {
    const hour = new Date().getHours();
    return hour < 16 ? 'morning' : 'evening';
  }

  function getGreeting() {
    const hour = new Date().getHours();
    if (hour < 12) return 'صباح الخير والهدوء ☀️';
    if (hour < 17) return 'طاب يومك بكل خير 🌤️';
    return 'مساء الخير والسكينة 🌙';
  }

  function formatArabicDate() {
    try {
      return new Intl.DateTimeFormat('ar-EG', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      }).format(new Date());
    } catch {
      return Storage.getLocalDateKey();
    }
  }

  function escapeHtml(text) {
    return String(text || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatTaskNoun(count) {
    if (count >= 3 && count <= 10) return `${count} مهام`;
    if (count === 1) return 'مهمة واحدة';
    if (count === 2) return 'مهمتان';
    return `${count} مهمة`;
  }

  function showToast(message) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    toastContainer.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      el.style.transition = 'all 200ms ease';
      setTimeout(() => el.remove(), 220);
    }, 2400);
  }

  function persist() {
    Storage.saveState(state);
  }

  function getSectionMeta(sectionId) {
    return SECTIONS.find((s) => s.id === sectionId);
  }

  function getTasksFor(sectionId, period) {
    return state.tasks.filter(
      (t) => t.sectionId === sectionId && (!period || t.period === period)
    );
  }

  function getSectionStats(sectionId) {
    const list = getTasksFor(sectionId);
    const total = list.length;
    const done = list.filter((t) => t.status === 'done').length;
    const inProgress = list.filter((t) => t.status === 'in_progress').length;
    const morningCount = list.filter((t) => t.period === 'morning').length;
    const eveningCount = list.filter((t) => t.period === 'evening').length;
    const percent = total > 0 ? Math.round((done / total) * 100) : 0;
    return { total, done, inProgress, morningCount, eveningCount, percent };
  }

  function getOverallStats() {
    const total = state.tasks.length;
    const done = state.tasks.filter((t) => t.status === 'done').length;
    const inProgress = state.tasks.filter((t) => t.status === 'in_progress').length;
    const percent = total > 0 ? Math.round((done / total) * 100) : 0;
    return { total, done, inProgress, percent };
  }

  /* ========================================================================
     Rendering — Main Views
     ======================================================================== */

  function render() {
    Colors.applyTheme(state.theme);

    if (ui.activeSectionId) {
      renderSectionView(ui.activeSectionId);
    } else {
      renderHomeView();
    }

    if (ui.colorDrawerOpen) renderColorDrawer();
    if (ui.routineModalOpen) renderRoutineModal();
  }

  function renderHomeView() {
    const overall = getOverallStats();
    const circumference = 2 * Math.PI * 18;
    const offset = circumference - (overall.percent / 100) * circumference;
    const generalTip =
      GENERAL_HABIT_TIPS[(state.tipIndex.general || 0) % GENERAL_HABIT_TIPS.length];

    const cardsHtml = SECTIONS.map((sec) => {
      const stats = getSectionStats(sec.id);
      const secColor = state.theme.sections[sec.id] || Colors.DEFAULT_THEME.sections[sec.id];
      const styleVars = Colors.getSectionStyleVars(secColor, state.theme.background);

      return `
        <button
          class="section-card"
          type="button"
          data-open-section="${sec.id}"
          style="${styleVars}"
          aria-label="فتح قسم ${sec.title}"
        >
          <div class="section-card-top">
            <span class="section-icon-wrap" aria-hidden="true">${sec.icon}</span>
            <span class="section-enter-arrow" aria-hidden="true">←</span>
          </div>

          <div>
            <h2 class="section-card-title">${sec.title}</h2>
            <p class="section-card-subtitle">${sec.subtitle}</p>
          </div>

          <div class="section-card-stats">
            <span class="mini-pill">✅ <span class="ltr-num">${stats.done} / ${stats.total}</span></span>
            ${
              stats.inProgress > 0
                ? `<span class="mini-pill in-progress-pill">⏳ ${stats.inProgress} قيد العمل</span>`
                : ''
            }
          </div>

          <div class="section-progress-track" aria-hidden="true">
            <div class="section-progress-fill" style="width: ${stats.percent}%"></div>
          </div>

          <div class="section-card-footer">
            <span>☀️ صباحي (${stats.morningCount})</span>
            <span>🌙 مسائي (${stats.eveningCount})</span>
          </div>
        </button>
      `;
    }).join('');

    mainContent.innerHTML = `
      <div class="view-fade">
        <section class="hero-header">
          <div>
            <h1 class="greeting-title">${getGreeting()}</h1>
            <p class="date-line">${formatArabicDate()}</p>
          </div>

          <div class="overall-progress-card" aria-label="إنجاز اليوم">
            <div class="progress-ring-wrap">
              <svg class="progress-ring-svg" viewBox="0 0 44 44">
                <circle class="progress-ring-bg" cx="22" cy="22" r="18"></circle>
                <circle
                  class="progress-ring-fill"
                  cx="22"
                  cy="22"
                  r="18"
                  stroke-dasharray="${circumference.toFixed(2)}"
                  stroke-dashoffset="${offset.toFixed(2)}"
                ></circle>
              </svg>
              <span class="progress-ring-text">${overall.percent}%</span>
            </div>
            <div class="overall-progress-meta">
              <span class="overall-progress-label">إنجاز اليوم الكلي</span>
              <span class="overall-progress-value">${
                overall.total === 0
                  ? 'ابدأ بإضافة أول مهمة'
                  : `${overall.done} من ${formatTaskNoun(overall.total)}`
              }</span>
            </div>
          </div>
        </section>

        <section class="habit-banner" aria-label="ملاحظة وعادة اليوم">
          <div class="habit-tip-row">
            <div class="habit-tip-content">
              <span class="habit-tip-badge" aria-hidden="true">🌱</span>
              <div>
                <div class="habit-tip-label">ملاحظة لبناء عادة جيدة</div>
                <p class="habit-tip-text">${escapeHtml(generalTip)}</p>
              </div>
            </div>
            <button class="ghost-icon-btn" type="button" data-next-tip="general" title="نصيحة أخرى">
              تغيير ↻
            </button>
          </div>

          <div class="daily-note-row">
            <span class="daily-note-icon" aria-hidden="true">📝</span>
            <input
              type="text"
              class="daily-note-input"
              id="daily-note-input"
              value="${escapeHtml(state.dailyNote)}"
              placeholder="اكتب ملاحظة صغيرة أو نية لطيفة ليومك هنا..."
              aria-label="ملاحظة اليوم الشخصية"
            />
          </div>
        </section>

        <div class="sections-intro">
          <h2 class="sections-heading">أقسام يومك</h2>
          <span class="sections-hint">اضغط على أي قسم للدخول إليه بتركيز</span>
        </div>

        <section class="sections-grid" aria-label="الأقسام الأربعة">
          ${cardsHtml}
        </section>
      </div>
    `;
  }

  function renderSectionView(sectionId) {
    const sec = getSectionMeta(sectionId);
    if (!sec) {
      ui.activeSectionId = null;
      renderHomeView();
      return;
    }

    const secColor = state.theme.sections[sec.id] || Colors.DEFAULT_THEME.sections[sec.id];
    const styleVars = Colors.getSectionStyleVars(secColor, state.theme.background);
    const stats = getSectionStats(sec.id);

    const morningList = getTasksFor(sec.id, 'morning');
    const eveningList = getTasksFor(sec.id, 'evening');
    const activeTasks = ui.activePeriod === 'morning' ? morningList : eveningList;

    const morningDone = morningList.filter((t) => t.status === 'done').length;
    const eveningDone = eveningList.filter((t) => t.status === 'done').length;

    const secTips = SECTION_HABIT_TIPS[sec.id] || GENERAL_HABIT_TIPS;
    const currentSecTip = secTips[(state.tipIndex[sec.id] || 0) % secTips.length];
    const personalNote = state.sectionNotes[sec.id] || '';

    const tasksHtml =
      activeTasks.length === 0
        ? `
          <div class="empty-state">
            <div class="empty-state-icon">${ui.activePeriod === 'morning' ? '☀️' : '🌙'}</div>
            <p>لا توجد مهام في الفترة ${ui.activePeriod === 'morning' ? 'الصباحية' : 'المسائية'} بعد. أضف أول خطوة بسيطة من الأعلى!</p>
          </div>
        `
        : activeTasks
            .map((task, idx) => {
              const isEditing = ui.editingTaskId === task.id;
              const checkSymbol =
                task.status === 'done' ? '✓' : task.status === 'in_progress' ? '•' : '';

              return `
                <article class="task-item status-${task.status}" data-task-id="${task.id}">
                  <div class="task-main-row">
                    <span class="task-order-badge" title="ترتيب المهمة">${idx + 1}</span>

                    <button
                      class="task-check-btn"
                      type="button"
                      data-toggle-done="${task.id}"
                      aria-label="${task.status === 'done' ? 'إلغاء الإكمال' : 'تحديد كمكتمل'}"
                      title="${task.status === 'done' ? 'إلغاء الصح' : 'وضع صح (تم)'}"
                    >${checkSymbol}</button>

                    <div class="task-title-wrap">
                      ${
                        isEditing
                          ? `<input
                              type="text"
                              class="task-edit-input"
                              data-edit-input="${task.id}"
                              value="${escapeHtml(task.title)}"
                              aria-label="تعديل عنوان المهمة"
                            />`
                          : `<div class="task-title">${escapeHtml(task.title)}</div>`
                      }
                    </div>
                  </div>

                  <div class="task-controls-row">
                    <div class="status-pills" role="group" aria-label="حالة المهمة">
                      <button
                        type="button"
                        class="status-pill ${task.status === 'todo' ? 'active-todo' : ''}"
                        data-set-status="${task.id}"
                        data-status="todo"
                      >لم تبدأ</button>
                      <button
                        type="button"
                        class="status-pill ${task.status === 'in_progress' ? 'active-in_progress' : ''}"
                        data-set-status="${task.id}"
                        data-status="in_progress"
                      >⏳ قيد العمل</button>
                      <button
                        type="button"
                        class="status-pill ${task.status === 'done' ? 'active-done' : ''}"
                        data-set-status="${task.id}"
                        data-status="done"
                      >✓ تم</button>
                    </div>

                    <div class="task-meta-actions">
                      <button
                        type="button"
                        class="repeat-tag-btn ${task.isDaily ? 'is-daily' : ''}"
                        data-toggle-daily="${task.id}"
                        title="اضغط للتبديل بين روتين يومي ومهمة لليوم فقط"
                      >${task.isDaily ? '🔁 يومي' : '📌 اليوم'}</button>

                      <button
                        type="button"
                        class="mini-action-btn"
                        data-move-task="${task.id}"
                        data-dir="up"
                        ${idx === 0 ? 'disabled' : ''}
                        title="تحريك للأعلى"
                        aria-label="تحريك للأعلى"
                      >↑</button>

                      <button
                        type="button"
                        class="mini-action-btn"
                        data-move-task="${task.id}"
                        data-dir="down"
                        ${idx === activeTasks.length - 1 ? 'disabled' : ''}
                        title="تحريك للأسفل"
                        aria-label="تحريك للأسفل"
                      >↓</button>

                      <button
                        type="button"
                        class="mini-action-btn"
                        data-edit-task="${task.id}"
                        title="${isEditing ? 'حفظ التعديل' : 'تعديل'}"
                        aria-label="${isEditing ? 'حفظ التعديل' : 'تعديل المهمة'}"
                      >${isEditing ? '💾' : '✎'}</button>

                      <button
                        type="button"
                        class="mini-action-btn danger"
                        data-delete-task="${task.id}"
                        title="حذف المهمة"
                        aria-label="حذف المهمة"
                      >🗑</button>
                    </div>
                  </div>
                </article>
              `;
            })
            .join('');

    mainContent.innerHTML = `
      <div class="view-fade" style="${styleVars}">
        <section class="section-focus-header">
          <div class="focus-nav-row">
            <button class="back-home-btn" type="button" data-back-home="true">
              <span>→</span>
              <span>كل الأقسام</span>
            </button>

            <button class="section-color-quick-btn" type="button" data-open-colors-for="${sec.id}">
              <span class="color-dot" style="background: ${secColor}"></span>
              <span>لون القسم</span>
            </button>
          </div>

          <div class="focus-title-row">
            <div class="focus-title-group">
              <span class="section-icon-wrap" aria-hidden="true">${sec.icon}</span>
              <div>
                <h1 class="focus-title">${sec.title}</h1>
                <p class="focus-subtitle">${sec.subtitle}</p>
              </div>
            </div>

            <div class="focus-progress-badge">
              ✅ <span class="ltr-num">${stats.done} / ${stats.total}</span> مكتمل (<span class="ltr-num">${stats.percent}%</span>)
            </div>
          </div>
        </section>

        <!-- Morning / Evening Switcher -->
        <div class="period-tabs" role="tablist" aria-label="فترة الروتين">
          <button
            type="button"
            role="tab"
            aria-selected="${ui.activePeriod === 'morning'}"
            class="period-tab ${ui.activePeriod === 'morning' ? 'active' : ''}"
            data-period="morning"
          >
            <span>☀️ الروتين الصباحي</span>
            <span class="period-count"><span class="ltr-num">${morningDone}/${morningList.length}</span></span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected="${ui.activePeriod === 'evening'}"
            class="period-tab ${ui.activePeriod === 'evening' ? 'active' : ''}"
            data-period="evening"
          >
            <span>🌙 الروتين المسائي</span>
            <span class="period-count"><span class="ltr-num">${eveningDone}/${eveningList.length}</span></span>
          </button>
        </div>

        <!-- Add New Task -->
        <section class="add-task-card">
          <form class="add-task-form" id="add-task-form">
            <div class="add-task-input-row">
              <input
                type="text"
                class="task-input"
                id="new-task-input"
                placeholder="أضف مهمة ${ui.activePeriod === 'morning' ? 'صباحية' : 'مسائية'} جديدة في ${sec.title}..."
                autocomplete="off"
                required
              />
              <button class="primary-btn" type="submit">+ إضافة</button>
            </div>

            <div class="add-task-options">
              <div class="repeat-segmented" role="group" aria-label="نوع المهمة">
                <button
                  type="button"
                  aria-pressed="${ui.newTaskIsDaily}"
                  class="repeat-choice ${ui.newTaskIsDaily ? 'active' : ''}"
                  data-new-task-daily="true"
                >🔁 روتين يومي (تلقائي كل يوم)</button>
                <button
                  type="button"
                  aria-pressed="${!ui.newTaskIsDaily}"
                  class="repeat-choice ${!ui.newTaskIsDaily ? 'active' : ''}"
                  data-new-task-daily="false"
                >📌 لليوم فقط</button>
              </div>
              <span class="add-hint-text">تُرتَّب تلقائياً (1، 2، 3...) ويمكنك تغيير ترتيبها</span>
            </div>
          </form>
        </section>

        <!-- Tasks List -->
        <section class="tasks-list" aria-label="قائمة المهام">
          ${tasksHtml}
        </section>

        <!-- Section Habit Tip & Personal Note -->
        <section class="section-notes-card" aria-label="ملاحظات وعادة القسم">
          <div class="section-tip-box">
            <div class="habit-tip-content">
              <span class="habit-tip-badge" aria-hidden="true">💡</span>
              <div>
                <div class="habit-tip-label">ملاحظة لعادة جيدة في ${sec.title}</div>
                <p class="section-tip-text">${escapeHtml(currentSecTip)}</p>
              </div>
            </div>
            <button class="ghost-icon-btn" type="button" data-next-tip="${sec.id}">
              أخرى ↻
            </button>
          </div>

          <div class="section-personal-note">
            <label for="section-note-textarea">📝 ملاحظتك الخاصة لقسم ${sec.title} (تُحفظ تلقائياً)</label>
            <textarea
              id="section-note-textarea"
              class="note-textarea"
              data-section-note="${sec.id}"
              placeholder="${escapeHtml(sec.notePlaceholder)}"
            >${escapeHtml(personalNote)}</textarea>
          </div>
        </section>
      </div>
    `;

    if (ui.editingTaskId) {
      const editEl = mainContent.querySelector(`[data-edit-input="${ui.editingTaskId}"]`);
      if (editEl) {
        editEl.focus();
        editEl.setSelectionRange(editEl.value.length, editEl.value.length);
      }
    }
  }

  /* ========================================================================
     Color Customizer Drawer (All Colors Open + Curated Presets)
     ======================================================================== */

  function renderColorDrawer() {
    const bgHex = Colors.normalizeHex(state.theme.background);

    const bgSwatchesHtml = Colors.BACKGROUND_PRESETS.map(
      (preset) => `
        <button
          type="button"
          class="swatch-btn ${preset.hex === bgHex ? 'selected' : ''}"
          style="background: ${preset.hex}"
          title="${preset.name}"
          aria-label="${preset.name}"
          data-pick-bg="${preset.hex}"
        ></button>
      `
    ).join('');

    const sectionsColorHtml = SECTIONS.map((sec) => {
      const currentHex = Colors.normalizeHex(state.theme.sections[sec.id]);
      const swatches = Colors.SECTION_PRESETS.map(
        (hex) => `
          <button
            type="button"
            class="swatch-btn ${hex === currentHex ? 'selected' : ''}"
            style="background: ${hex}"
            title="${hex}"
            aria-label="اختيار لون ${hex} لقسم ${sec.title}"
            data-pick-section-color="${sec.id}"
            data-color-hex="${hex}"
          ></button>
        `
      ).join('');

      return `
        <div class="color-group-card">
          <div class="color-group-top">
            <div class="color-group-title">
              <span>${sec.icon}</span>
              <span>لون قسم ${sec.title}</span>
            </div>
            <label class="color-picker-wrap" title="اختر أي لون من جميع الألوان">
              <input
                type="color"
                class="native-color-input"
                value="${currentHex}"
                data-native-section-color="${sec.id}"
                aria-label="اختيار لون حر لقسم ${sec.title}"
              />
              <span>كل الألوان</span>
              <span class="hex-code">${currentHex}</span>
            </label>
          </div>
          <div class="swatches-row">${swatches}</div>
        </div>
      `;
    }).join('');

    colorDrawerBody.innerHTML = `
      <div class="color-group-card">
        <div class="color-group-top">
          <div class="color-group-title">
            <span>🖼️</span>
            <span>لون الخلفية العام</span>
          </div>
          <label class="color-picker-wrap" title="اختر أي لون خلفية من جميع الألوان">
            <input
              type="color"
              class="native-color-input"
              value="${bgHex}"
              id="native-bg-color"
              aria-label="اختيار أي لون للخلفية"
            />
            <span>كل الألوان</span>
            <span class="hex-code">${bgHex}</span>
          </label>
        </div>
        <div class="swatches-row">${bgSwatchesHtml}</div>
      </div>

      ${sectionsColorHtml}
    `;
  }

  function openColorDrawer() {
    ui.colorDrawerOpen = true;
    renderColorDrawer();
    colorDrawerBackdrop.hidden = false;
    requestAnimationFrame(() => {
      colorDrawerBackdrop.classList.add('open');
      colorDrawer.classList.add('open');
      colorDrawer.setAttribute('aria-hidden', 'false');
    });
  }

  function closeColorDrawer() {
    ui.colorDrawerOpen = false;
    colorDrawerBackdrop.classList.remove('open');
    colorDrawer.classList.remove('open');
    colorDrawer.setAttribute('aria-hidden', 'true');
    setTimeout(() => {
      if (!ui.colorDrawerOpen) colorDrawerBackdrop.hidden = true;
    }, 260);
  }

  /* ========================================================================
     Routine & New Day Modal
     ======================================================================== */

  function renderRoutineModal() {
    const dailyCount = state.tasks.filter((t) => t.isDaily).length;
    const todayOnlyCount = state.tasks.filter((t) => !t.isDaily).length;
    const morningDaily = state.tasks.filter((t) => t.isDaily && t.period === 'morning').length;
    const eveningDaily = state.tasks.filter((t) => t.isDaily && t.period === 'evening').length;

    routineModalBody.innerHTML = `
      <div class="routine-summary-grid">
        <div class="routine-stat-tile">
          <span class="routine-stat-num">${dailyCount}</span>
          <span class="routine-stat-label">مهام روتين يومي 🔁</span>
        </div>
        <div class="routine-stat-tile">
          <span class="routine-stat-num">${todayOnlyCount}</span>
          <span class="routine-stat-label">مهام إضافية لليوم 📌</span>
        </div>
        <div class="routine-stat-tile">
          <span class="routine-stat-num">${morningDaily}</span>
          <span class="routine-stat-label">روتين صباحي ☀️</span>
        </div>
        <div class="routine-stat-tile">
          <span class="routine-stat-num">${eveningDaily}</span>
          <span class="routine-stat-label">روتين مسائي 🌙</span>
        </div>
      </div>

      <div class="info-box">
        <h3>كيف يعمل التجدد التلقائي؟</h3>
        <p>
          في بداية كل يوم جديد (<span class="ltr-num">${state.lastActiveDate}</span>)، تعود جميع المهام المعلّمة بـ <strong>«🔁 يومي»</strong> تلقائياً إلى حالة «لم تبدأ» لتنزل لك جاهزة بدون إعادة كتابة، وتُنظَّف المهام الإضافية المكتملة من الأمس.
        </p>
      </div>

      <div class="modal-actions-stack">
        <button class="primary-btn full-width" type="button" id="btn-manual-new-day">
          🌅 بدء يوم جديد الآن (تجديد الروتين)
        </button>

        <button class="secondary-btn full-width" type="button" id="btn-load-demo">
          ✨ تحميل بيانات تجريبية للمعاينة
        </button>

        <button class="secondary-btn full-width" type="button" id="btn-clear-all">
          🧹 مسح المهام والبدء من الصفر
        </button>

        <button class="secondary-btn full-width" type="button" id="btn-export-backup">
          💾 حفظ نسخة احتياطية من مهامي وألواني
        </button>

        <label class="secondary-btn full-width" style="text-align:center; display:block; cursor:pointer;">
          📂 استعادة نسخة احتياطية
          <input type="file" accept="application/json" id="input-import-backup" hidden />
        </label>
      </div>

      <div class="info-box">
        <h3>📲 تثبيت الموقع كتطبيق على جهازك</h3>
        <p id="pwa-install-hint-text">
          يمكنك تثبيت «يومي» كتطبيق مستقل على الجوال أو اللابتوب من زر <strong>«📲 تثبيت»</strong> في الأعلى أو من قائمة المتصفح (إضافة إلى الشاشة الرئيسية / Install App).
        </p>
      </div>

      <div class="info-box">
        <h3>☁️ المزامنة بين الجوال واللابتوب</h3>
        <p>
          البيانات تُحفظ الآن على جهازك فوراً. عندما تكون جاهزاً، يمكننا ربط هذا الموقع بـ Supabase لتتزامن مهامك وألوانك تلقائياً بين الجوال واللابتوب.
        </p>
      </div>
    `;
  }

  function openRoutineModal() {
    ui.routineModalOpen = true;
    renderRoutineModal();
    routineModalBackdrop.hidden = false;
    requestAnimationFrame(() => {
      routineModalBackdrop.classList.add('open');
      routineModal.classList.add('open');
      routineModal.setAttribute('aria-hidden', 'false');
    });
  }

  function closeRoutineModal() {
    ui.routineModalOpen = false;
    routineModalBackdrop.classList.remove('open');
    routineModal.classList.remove('open');
    routineModal.setAttribute('aria-hidden', 'true');
    setTimeout(() => {
      if (!ui.routineModalOpen) routineModalBackdrop.hidden = true;
    }, 260);
  }

  /* ========================================================================
     Task Operations
     ======================================================================== */

  function addTask(title) {
    const clean = title.trim();
    if (!clean || !ui.activeSectionId) return;

    const newTask = {
      id: `task_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      sectionId: ui.activeSectionId,
      period: ui.activePeriod,
      title: clean,
      status: 'todo',
      isDaily: ui.newTaskIsDaily,
      createdAt: Date.now()
    };

    state.tasks.push(newTask);
    persist();
    render();
    showToast(ui.newTaskIsDaily ? 'تمت الإضافة إلى الروتين اليومي 🔁' : 'تمت إضافة مهمة لليوم 📌');

    const inputEl = document.getElementById('new-task-input');
    if (inputEl) inputEl.focus();
  }

  function setTaskStatus(taskId, newStatus) {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) return;
    task.status = newStatus;
    persist();
    render();
  }

  function toggleTaskDone(taskId) {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) return;
    task.status = task.status === 'done' ? 'todo' : 'done';
    persist();
    render();
  }

  function toggleTaskDaily(taskId) {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) return;
    task.isDaily = !task.isDaily;
    persist();
    render();
    showToast(task.isDaily ? 'أصبحت مهمة روتين يومي تلقائي 🔁' : 'تحولت إلى مهمة لليوم فقط 📌');
  }

  function moveTask(taskId, direction) {
    const target = state.tasks.find((t) => t.id === taskId);
    if (!target) return;

    // Collect indices inside state.tasks that belong to the same section + period
    const matchingIndices = [];
    state.tasks.forEach((t, idx) => {
      if (t.sectionId === target.sectionId && t.period === target.period) {
        matchingIndices.push(idx);
      }
    });

    const posInGroup = matchingIndices.findIndex((i) => state.tasks[i].id === taskId);
    if (posInGroup === -1) return;

    const swapPos = direction === 'up' ? posInGroup - 1 : posInGroup + 1;
    if (swapPos < 0 || swapPos >= matchingIndices.length) return;

    const indexA = matchingIndices[posInGroup];
    const indexB = matchingIndices[swapPos];

    const temp = state.tasks[indexA];
    state.tasks[indexA] = state.tasks[indexB];
    state.tasks[indexB] = temp;

    persist();
    render();
  }

  function deleteTask(taskId) {
    state.tasks = state.tasks.filter((t) => t.id !== taskId);
    if (ui.editingTaskId === taskId) ui.editingTaskId = null;
    persist();
    render();
    showToast('تم حذف المهمة');
  }

  function commitEdit(taskId) {
    const input = mainContent.querySelector(`[data-edit-input="${taskId}"]`);
    if (input) {
      const clean = input.value.trim();
      const task = state.tasks.find((t) => t.id === taskId);
      if (task && clean) {
        task.title = clean;
        persist();
      }
    }
    ui.editingTaskId = null;
    render();
  }

  /* ========================================================================
     Event Wiring
     ======================================================================== */

  btnGoHome.addEventListener('click', () => {
    ui.activeSectionId = null;
    ui.editingTaskId = null;
    render();
  });

  btnOpenColors.addEventListener('click', openColorDrawer);
  btnCloseColors.addEventListener('click', closeColorDrawer);
  colorDrawerBackdrop.addEventListener('click', closeColorDrawer);

  btnResetColors.addEventListener('click', () => {
    state.theme = JSON.parse(JSON.stringify(Colors.DEFAULT_THEME));
    persist();
    render();
    showToast('تمت استعادة الألوان الدافئة الافتراضية 🎨');
  });

  btnOpenRoutine.addEventListener('click', openRoutineModal);
  btnCloseRoutine.addEventListener('click', closeRoutineModal);
  routineModalBackdrop.addEventListener('click', closeRoutineModal);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (ui.colorDrawerOpen) closeColorDrawer();
      if (ui.routineModalOpen) closeRoutineModal();
      if (ui.editingTaskId) {
        ui.editingTaskId = null;
        render();
      }
    }
  });

  // Main Content Delegated Click Events
  mainContent.addEventListener('click', (e) => {
    const openSectionBtn = e.target.closest('[data-open-section]');
    if (openSectionBtn) {
      ui.activeSectionId = openSectionBtn.dataset.openSection;
      ui.editingTaskId = null;
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (e.target.closest('[data-back-home]')) {
      ui.activeSectionId = null;
      ui.editingTaskId = null;
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (e.target.closest('[data-open-colors-for]')) {
      openColorDrawer();
      return;
    }

    const periodBtn = e.target.closest('[data-period]');
    if (periodBtn) {
      ui.activePeriod = periodBtn.dataset.period;
      ui.editingTaskId = null;
      render();
      return;
    }

    const dailyToggleChoice = e.target.closest('[data-new-task-daily]');
    if (dailyToggleChoice) {
      ui.newTaskIsDaily = dailyToggleChoice.dataset.newTaskDaily === 'true';
      render();
      return;
    }

    const toggleDoneBtn = e.target.closest('[data-toggle-done]');
    if (toggleDoneBtn) {
      toggleTaskDone(toggleDoneBtn.dataset.toggleDone);
      return;
    }

    const setStatusBtn = e.target.closest('[data-set-status]');
    if (setStatusBtn) {
      setTaskStatus(setStatusBtn.dataset.setStatus, setStatusBtn.dataset.status);
      return;
    }

    const toggleDailyBtn = e.target.closest('[data-toggle-daily]');
    if (toggleDailyBtn) {
      toggleTaskDaily(toggleDailyBtn.dataset.toggleDaily);
      return;
    }

    const moveBtn = e.target.closest('[data-move-task]');
    if (moveBtn && !moveBtn.disabled) {
      moveTask(moveBtn.dataset.moveTask, moveBtn.dataset.dir);
      return;
    }

    const editBtn = e.target.closest('[data-edit-task]');
    if (editBtn) {
      const id = editBtn.dataset.editTask;
      if (ui.editingTaskId === id) {
        commitEdit(id);
      } else {
        ui.editingTaskId = id;
        render();
      }
      return;
    }

    const deleteBtn = e.target.closest('[data-delete-task]');
    if (deleteBtn) {
      deleteTask(deleteBtn.dataset.deleteTask);
      return;
    }

    const nextTipBtn = e.target.closest('[data-next-tip]');
    if (nextTipBtn) {
      const key = nextTipBtn.dataset.nextTip;
      const list = key === 'general' ? GENERAL_HABIT_TIPS : SECTION_HABIT_TIPS[key] || GENERAL_HABIT_TIPS;
      state.tipIndex[key] = ((state.tipIndex[key] || 0) + 1) % list.length;
      persist();
      render();
      return;
    }
  });

  // Form Submit & Inline Edit Enter Key
  mainContent.addEventListener('submit', (e) => {
    if (e.target.id === 'add-task-form') {
      e.preventDefault();
      const input = document.getElementById('new-task-input');
      if (input) {
        addTask(input.value);
      }
    }
  });

  mainContent.addEventListener('keydown', (e) => {
    const editInput = e.target.closest('[data-edit-input]');
    if (editInput && e.key === 'Enter') {
      e.preventDefault();
      commitEdit(editInput.dataset.editInput);
    }
  });

  // Auto-save Daily & Section Personal Notes
  mainContent.addEventListener('input', (e) => {
    if (e.target.id === 'daily-note-input') {
      state.dailyNote = e.target.value;
      persist();
      return;
    }
    const secTextarea = e.target.closest('[data-section-note]');
    if (secTextarea) {
      state.sectionNotes[secTextarea.dataset.sectionNote] = secTextarea.value;
      persist();
    }
  });

  // Color Drawer Events (Live Instant Preview!)
  colorDrawerBody.addEventListener('click', (e) => {
    const pickBg = e.target.closest('[data-pick-bg]');
    if (pickBg) {
      state.theme.background = pickBg.dataset.pickBg;
      persist();
      render();
      return;
    }

    const pickSec = e.target.closest('[data-pick-section-color]');
    if (pickSec) {
      const secId = pickSec.dataset.pickSectionColor;
      state.theme.sections[secId] = pickSec.dataset.colorHex;
      persist();
      render();
    }
  });

  colorDrawerBody.addEventListener('input', (e) => {
    if (e.target.id === 'native-bg-color') {
      state.theme.background = Colors.normalizeHex(e.target.value);
      persist();
      Colors.applyTheme(state.theme);
      // Update hex badge & main view without stealing focus from native color dialog
      const hexSpan = e.target.parentElement.querySelector('.hex-code');
      if (hexSpan) hexSpan.textContent = state.theme.background;
      if (ui.activeSectionId) {
        renderSectionView(ui.activeSectionId);
      } else {
        renderHomeView();
      }
      return;
    }

    const nativeSec = e.target.closest('[data-native-section-color]');
    if (nativeSec) {
      const secId = nativeSec.dataset.nativeSectionColor;
      const newHex = Colors.normalizeHex(nativeSec.value);
      state.theme.sections[secId] = newHex;
      persist();
      Colors.applyTheme(state.theme);
      const hexSpan = nativeSec.parentElement.querySelector('.hex-code');
      if (hexSpan) hexSpan.textContent = newHex;
      if (ui.activeSectionId) {
        renderSectionView(ui.activeSectionId);
      } else {
        renderHomeView();
      }
    }
  });

  // Routine Modal Events
  routineModalBody.addEventListener('click', (e) => {
    if (e.target.id === 'btn-manual-new-day') {
      const res = Storage.startNewDayManually(state);
      state = res.state;
      render();
      closeRoutineModal();
      showToast(`صباح جديد! تم تجديد ${formatTaskNoun(res.renewedCount)} من روتينك ☀️`);
      return;
    }

    if (e.target.id === 'btn-load-demo') {
      state = Storage.loadDemoData(state.theme);
      render();
      closeRoutineModal();
      showToast('تم تحميل البيانات التجريبية للمعاينة ✨');
      return;
    }

    if (e.target.id === 'btn-clear-all') {
      state = Storage.clearAllTasks(state.theme);
      render();
      closeRoutineModal();
      showToast('تم تفريغ المهام — يمكنك الآن كتابة روتينك الخاص 🌿');
      return;
    }

    if (e.target.id === 'btn-export-backup') {
      const dataStr = Storage.exportJson(state);
      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `yawmi-backup-${Storage.getLocalDateKey()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('تم تنزيل النسخة الاحتياطية 💾');
    }
  });

  routineModalBody.addEventListener('change', (e) => {
    if (e.target.id === 'input-import-backup' && e.target.files?.[0]) {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          state = Storage.importJson(String(reader.result));
          render();
          closeRoutineModal();
          showToast('تمت استعادة النسخة الاحتياطية بنجاح ✨');
        } catch {
          showToast('تعذّر قراءة الملف، تأكد أنه نسخة احتياطية صالحة');
        }
      };
      reader.readAsText(e.target.files[0]);
    }
  });

  /* ========================================================================
     PWA Service Worker & Browser Install Support
     ======================================================================== */

  let deferredInstallPrompt = null;

  function isStandaloneMode() {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true
    );
  }

  function isIosDevice() {
    return /iphone|ipad|ipod/i.test(window.navigator.userAgent);
  }

  function updateInstallButtonVisibility() {
    if (!btnInstallApp) return;
    if (isStandaloneMode()) {
      btnInstallApp.hidden = true;
      return;
    }
    if (deferredInstallPrompt || isIosDevice()) {
      btnInstallApp.hidden = false;
    }
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    updateInstallButtonVisibility();
  });

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    if (btnInstallApp) btnInstallApp.hidden = true;
    showToast('تم تثبيت «يومي» كتطبيق على جهازك بنجاح 🎉');
  });

  if (btnInstallApp) {
    btnInstallApp.addEventListener('click', async () => {
      if (deferredInstallPrompt) {
        deferredInstallPrompt.prompt();
        const choice = await deferredInstallPrompt.userChoice;
        if (choice.outcome === 'accepted') {
          deferredInstallPrompt = null;
          btnInstallApp.hidden = true;
        }
      } else if (isIosDevice()) {
        showToast('على الآيفون: اضغطي زر المشاركة ⬆️ ثم «إضافة إلى الشاشة الرئيسية»');
      } else {
        showToast('اضغطي على أيقونة التثبيت في شريط العنوان أعلى المتصفح 📲');
      }
    });
  }

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    const registerSw = () => {
      navigator.serviceWorker.register('./sw.js').catch((err) => {
        console.warn('Service worker registration skipped:', err);
      });
    };
    if (document.readyState === 'complete') {
      registerSw();
    } else {
      window.addEventListener('load', registerSw);
    }
  }

  // Initial Render
  render();
  updateInstallButtonVisibility();

  if (loaded.rolledOver) {
    showToast(`يوم جديد سعيد! تم تجديد ${formatTaskNoun(loaded.renewedCount)} من روتينك اليومي تلقائياً ☀️`);
  }
})();
