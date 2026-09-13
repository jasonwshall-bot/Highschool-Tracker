// Family High School Academic Hub - Frontend Controller
import { getCurriculumTopic } from './ai-curriculum.js';

class SchoolHubApp {
  constructor() {
    this.currentView = 'parent';
    this.overview = null;
    this.items = [];
    this.kids = [];
    this.emails = [];
    this.settings = null;
    this.teachers = [];
    this.currentQuiz = null;

    // Filters
    this.parentFilters = { child: 'all', type: 'all', search: '' };
    this.simonFilter = 'all';
    this.josieFilter = 'all';

    this.init();
  }

  async init() {
    this.setupEventListeners();
    this.setupAiModalListeners();
    await this.loadAllData();
    this.setupModalTemplates();
  }

  // Fetch all initial state
  async loadAllData() {
    try {
      const [overviewRes, itemsRes, kidsRes, emailsRes, settingsRes, teachersRes] = await Promise.all([
        fetch('/api/overview').then(r => r.json()),
        fetch('/api/items').then(r => r.json()),
        fetch('/api/kids').then(r => r.json()),
        fetch('/api/emails').then(r => r.json()),
        fetch('/api/settings').then(r => r.json()),
        fetch('/api/teachers').then(r => r.json()).catch(() => [])
      ]);

      this.overview = overviewRes;
      this.items = itemsRes;
      this.kids = kidsRes;
      this.emails = emailsRes;
      this.settings = settingsRes;
      this.teachers = teachersRes || [];

      this.updateGlobalBadges();
      this.updateKidAvatars();
      this.renderCurrentView();
      this.renderSettingsData();
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
      this.showToast('Could not load data from local server', 'warn');
    }
  }

  // Setup Event Listeners
  setupEventListeners() {
    // Navigation Tabs
    document.querySelectorAll('.nav-tab').forEach(tab => {
      tab.addEventListener('click', (e) => {
        const view = tab.getAttribute('data-view');
        this.switchView(view);
      });
    });

    // Sync Button
    const btnSync = document.getElementById('btn-sync-now');
    if (btnSync) {
      btnSync.addEventListener('click', () => this.triggerSync());
    }

    // Modal Ingest Open/Close
    const btnOpenIngest = document.getElementById('btn-open-ingest-modal');
    const btnFeedIngest = document.getElementById('btn-test-email-from-feed');
    const modalIngest = document.getElementById('modal-ingest');
    const btnCloseIngest = document.getElementById('btn-close-ingest-modal');
    const btnCancelIngest = document.getElementById('btn-cancel-ingest');

    [btnOpenIngest, btnFeedIngest].forEach(btn => {
      if (btn) {
        btn.addEventListener('click', () => {
          modalIngest.classList.add('open');
          document.getElementById('ingest-result-box').style.display = 'none';
        });
      }
    });

    [btnCloseIngest, btnCancelIngest].forEach(btn => {
      if (btn) btn.addEventListener('click', () => modalIngest.classList.remove('open'));
    });

    // Ingest Form Submit
    const formIngest = document.getElementById('form-ingest-test');
    if (formIngest) {
      formIngest.addEventListener('submit', (e) => this.handleEmailIngest(e));
    }

    // Add Task Modal Open/Close
    const btnOpenTask = document.getElementById('btn-parent-add-task');
    const modalTask = document.getElementById('modal-add-task');
    const btnCloseTask = document.getElementById('btn-close-task-modal');
    const btnCancelTask = document.getElementById('btn-cancel-task');

    if (btnOpenTask) {
      btnOpenTask.addEventListener('click', () => {
        // Default date to tomorrow
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        document.getElementById('task-due-date').value = tomorrow.toISOString().split('T')[0];
        modalTask.classList.add('open');
      });
    }

    [btnCloseTask, btnCancelTask].forEach(btn => {
      if (btn) btn.addEventListener('click', () => modalTask.classList.remove('open'));
    });

    // Add Task Form Submit
    const formTask = document.getElementById('form-add-task');
    if (formTask) {
      formTask.addEventListener('submit', (e) => this.handleAddTask(e));
    }

    // Parent Child Filters
    document.querySelectorAll('#parent-child-filters .filter-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#parent-child-filters .filter-pill').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.parentFilters.child = btn.getAttribute('data-filter-child');
        this.renderParentView();
      });
    });

    // Parent Type Filters
    document.querySelectorAll('#parent-type-filters .filter-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#parent-type-filters .filter-pill').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.parentFilters.type = btn.getAttribute('data-filter-type');
        this.renderParentView();
      });
    });

    // Parent Search Box
    const searchInput = document.getElementById('parent-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        this.parentFilters.search = e.target.value.toLowerCase().trim();
        this.renderParentView();
      });
    }

    // Simon Type Filters
    document.querySelectorAll('#simon-type-filters .filter-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#simon-type-filters .filter-pill').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.simonFilter = btn.getAttribute('data-simon-filter');
        this.renderSimonView();
      });
    });

    // Josie Type Filters
    document.querySelectorAll('#josie-type-filters .filter-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#josie-type-filters .filter-pill').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.josieFilter = btn.getAttribute('data-josie-filter');
        this.renderJosieView();
      });
    });

    // Refresh Emails Feed
    const btnRefreshEmails = document.getElementById('btn-refresh-emails');
    if (btnRefreshEmails) {
      btnRefreshEmails.addEventListener('click', async () => {
        this.emails = await fetch('/api/emails').then(r => r.json());
        this.renderEmailsView();
        this.showToast('Email feed refreshed', 'info');
      });
    }

    // Settings Form
    const formSettings = document.getElementById('form-gmail-settings');
    if (formSettings) {
      formSettings.addEventListener('submit', (e) => this.handleSaveSettings(e));
    }

    const btnTestConn = document.getElementById('btn-test-connection-only');
    if (btnTestConn) {
      btnTestConn.addEventListener('click', () => this.triggerSync());
    }

    // Wipe Test Data & Pull Real Emails
    const btnWipeAndSync = document.getElementById('btn-wipe-and-sync');
    if (btnWipeAndSync) {
      btnWipeAndSync.addEventListener('click', () => this.handleWipeAndSync());
    }

    // Reset Sample Data
    const btnResetSample = document.getElementById('btn-reset-sample');
    if (btnResetSample) {
      btnResetSample.addEventListener('click', () => this.handleResetSample());
    }

    // Photo Upload Listeners
    const inputPhotoSimon = document.getElementById('input-photo-simon');
    if (inputPhotoSimon) {
      inputPhotoSimon.addEventListener('change', (e) => this.handlePhotoUpload('simon', e));
    }

    const inputPhotoJosie = document.getElementById('input-photo-josie');
    if (inputPhotoJosie) {
      inputPhotoJosie.addEventListener('change', (e) => this.handlePhotoUpload('josie', e));
    }

    // Calendar Export (.ics)
    const btnExportCal = document.getElementById('btn-export-calendar');
    if (btnExportCal) {
      btnExportCal.addEventListener('click', () => {
        window.open('/api/calendar/export.ics', '_blank');
        this.showToast('📅 Calendar feed (.ics) exported! You can import it into Apple Calendar, Outlook, or Google Calendar.', 'success');
      });
    }

    // Sunday Night Refrigerator Sheet Modal & Print
    const btnPrintFridge = document.getElementById('btn-print-fridge');
    const modalFridge = document.getElementById('modal-fridge-sheet');
    const btnCloseFridge = document.getElementById('btn-close-fridge-modal');
    const btnTriggerPrint = document.getElementById('btn-trigger-print');

    if (btnPrintFridge) {
      btnPrintFridge.addEventListener('click', () => {
        this.renderFridgeSheet();
        if (modalFridge) modalFridge.classList.add('open');
      });
    }

    if (btnCloseFridge) {
      btnCloseFridge.addEventListener('click', () => {
        if (modalFridge) modalFridge.classList.remove('open');
      });
    }

    if (btnTriggerPrint) {
      btnTriggerPrint.addEventListener('click', () => {
        this.renderFridgeSheet();
        window.print();
      });
    }

    // Teacher Directory & Excuse Emailer Modal
    const btnOpenTeacherModal = document.getElementById('btn-open-teacher-modal');
    const modalTeacher = document.getElementById('modal-teacher-contact');
    const btnCloseTeacher = document.getElementById('btn-close-teacher-modal');
    const btnCancelTeacher = document.getElementById('btn-cancel-teacher-modal');
    const studentSelect = document.getElementById('teacher-select-student');
    const teacherSelect = document.getElementById('teacher-select-teacher');
    const templateSelect = document.getElementById('teacher-select-template');
    const btnCopyTeacherDraft = document.getElementById('btn-copy-teacher-email');

    if (btnOpenTeacherModal) {
      btnOpenTeacherModal.addEventListener('click', () => {
        this.openTeacherModalWithContext();
      });
    }

    [btnCloseTeacher, btnCancelTeacher].forEach(b => {
      if (b) b.addEventListener('click', () => {
        if (modalTeacher) modalTeacher.classList.remove('open');
      });
    });

    if (studentSelect) {
      studentSelect.addEventListener('change', (e) => {
        this.populateTeacherDropdown(e.target.value);
        this.updateTeacherDraft();
      });
    }

    if (teacherSelect) {
      teacherSelect.addEventListener('change', () => {
        this.updateTeacherDraft();
      });
    }

    if (templateSelect) {
      templateSelect.addEventListener('change', () => {
        this.updateTeacherDraft();
      });
    }

    if (btnCopyTeacherDraft) {
      btnCopyTeacherDraft.addEventListener('click', () => {
        const bodyEl = document.getElementById('teacher-email-body');
        const subjectEl = document.getElementById('teacher-email-subject');
        if (!bodyEl || !subjectEl) return;
        const fullDraft = `Subject: ${subjectEl.value}\n\n${bodyEl.value}`;
        navigator.clipboard.writeText(fullDraft).then(() => {
          this.showToast('📋 Copied email draft to clipboard!', 'success');
        }).catch(() => {
          this.showToast('Draft ready to send', 'info');
        });
      });
    }

    // Deliverable Full Details Modal Close Listeners
    const modalDetail = document.getElementById('modal-task-detail');
    const btnCloseDetail = document.getElementById('btn-close-detail-modal');
    const btnDetailCloseBtn = document.getElementById('btn-detail-close-btn');

    [btnCloseDetail, btnDetailCloseBtn].forEach(b => {
      if (b) b.addEventListener('click', () => {
        if (modalDetail) modalDetail.classList.remove('open');
      });
    });
  }

  // Switch Active View Tab
  switchView(viewName) {
    this.currentView = viewName;

    // Update Nav Tab UI
    document.querySelectorAll('.nav-tab').forEach(tab => {
      if (tab.getAttribute('data-view') === viewName) {
        tab.classList.add('active');
      } else {
        tab.classList.remove('active');
      }
    });

    // Update Panels
    document.querySelectorAll('.view-panel').forEach(panel => {
      if (panel.id === `view-${viewName}`) {
        panel.classList.add('active');
      } else {
        panel.classList.remove('active');
      }
    });

    this.renderCurrentView();
  }

  // Update Global Header Counts & Status
  updateGlobalBadges() {
    if (!this.overview) return;

    // Simon Counter
    const simonCount = document.getElementById('counter-simon');
    if (simonCount) simonCount.textContent = this.overview.simon.pending;

    // Josie Counter
    const josieCount = document.getElementById('counter-josie');
    if (josieCount) josieCount.textContent = this.overview.josie.pending;

    // Emails Counter
    const emailsCount = document.getElementById('counter-emails');
    if (emailsCount) emailsCount.textContent = this.emails.length;

    // Status indicator
    const statusText = document.getElementById('sync-status-text');
    if (statusText) {
      statusText.textContent = this.settings?.gmail?.enabled ? 'Gmail Live' : 'Sample Mode';
    }
  }

  // Master Render Switcher
  renderCurrentView() {
    switch (this.currentView) {
      case 'parent':
        this.renderParentView();
        break;
      case 'simon':
        this.renderSimonView();
        break;
      case 'josie':
        this.renderJosieView();
        break;
      case 'calendar':
        this.renderCalendarView();
        break;
      case 'emails':
        this.renderEmailsView();
        break;
      case 'settings':
        this.renderSettingsData();
        break;
    }
  }

  // ==========================================================================
  // VIEW 1: PARENT COMMAND CENTER
  // ==========================================================================
  renderParentView() {
    if (!this.overview) return;
    this.updateKidAvatars();

    // 0. Missing Work Alert Banner (Google Classroom Critical Flag)
    const missingItems = this.items.filter(i => (i.isMissing || i.type === 'missing_work') && i.status === 'pending');
    const missingBanner = document.getElementById('parent-missing-banner');
    const missingTitle = document.getElementById('missing-banner-title');
    const missingChips = document.getElementById('missing-items-chips');

    if (missingBanner && missingTitle && missingChips) {
      if (missingItems.length > 0) {
        missingBanner.style.display = 'flex';
        missingTitle.textContent = `🚨 ${missingItems.length} Missing Work Item${missingItems.length > 1 ? 's' : ''} Flagged`;
        missingChips.innerHTML = missingItems.map(item => `
          <div class="missing-chip" data-id="${item.id}">
            <span class="action-chip-child ${item.childId}">${item.childId.toUpperCase()}</span>
            <span><strong>${this.escapeHtml(item.title)}</strong> (${this.escapeHtml(item.course)} • Due: ${this.escapeHtml(item.dueText)})</span>
            <button class="btn btn-sm btn-outline btn-chip-excuse" data-child="${item.childId}" data-course="${this.escapeHtml(item.course)}" data-title="${this.escapeHtml(item.title)}" style="padding: 2px 8px; font-size: 0.75rem; border-color: rgba(255,255,255,0.4); color: white;">Excuse / Email</button>
          </div>
        `).join('');

        missingChips.querySelectorAll('.missing-chip').forEach(chip => {
          chip.addEventListener('click', (e) => {
            if (e.target.classList.contains('btn-chip-excuse')) return;
            const id = chip.getAttribute('data-id');
            const el = document.getElementById(`task-${id}`);
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          });
        });

        missingChips.querySelectorAll('.btn-chip-excuse').forEach(btn => {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const child = btn.getAttribute('data-child');
            const course = btn.getAttribute('data-course');
            const taskTitle = btn.getAttribute('data-title');
            this.openTeacherModalWithContext({ child, course, taskTitle, reason: 'missing_work' });
          });
        });
      } else {
        missingBanner.style.display = 'none';
      }
    }

    // 1. Action Items Alert Banner
    const actionItems = this.items.filter(i => (i.actionRequired || i.type === 'action_required') && i.status === 'pending');
    const banner = document.getElementById('parent-action-banner');
    const bannerTitle = document.getElementById('action-banner-title');
    const bannerChips = document.getElementById('action-items-chips');

    if (actionItems.length > 0) {
      banner.style.display = 'flex';
      bannerTitle.textContent = `${actionItems.length} Parent Action${actionItems.length > 1 ? 's' : ''} Required`;
      bannerChips.innerHTML = actionItems.map(item => `
        <div class="action-chip" data-id="${item.id}">
          <span class="action-chip-child ${item.childId}">${item.childId.toUpperCase()}</span>
          <span><strong>${this.escapeHtml(item.title)}</strong> (${this.escapeHtml(item.dueText)})</span>
        </div>
      `).join('');

      // Chip click listener to highlight or scroll
      bannerChips.querySelectorAll('.action-chip').forEach(chip => {
        chip.addEventListener('click', () => {
          const id = chip.getAttribute('data-id');
          const el = document.getElementById(`task-${id}`);
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
      });
    } else {
      banner.style.display = 'none';
    }

    // 2. Metrics Cards
    // Simon
    const simonPendingEl = document.getElementById('simon-pending-count');
    const simonCompletedEl = document.getElementById('simon-completed-count');
    const simonProgressPct = document.getElementById('simon-progress-pct');
    const simonProgressBar = document.getElementById('simon-progress-bar');
    const simonStatusBadge = document.getElementById('simon-status-badge');

    if (simonPendingEl) simonPendingEl.textContent = this.overview.simon.pending;
    if (simonCompletedEl) simonCompletedEl.textContent = this.overview.simon.completed;
    if (simonProgressPct) simonProgressPct.textContent = `${this.overview.simon.percentDone}%`;
    if (simonProgressBar) simonProgressBar.style.width = `${this.overview.simon.percentDone}%`;
    if (simonStatusBadge) simonStatusBadge.textContent = `${this.overview.simon.pending} To Do`;

    // Josie
    const josiePendingEl = document.getElementById('josie-pending-count');
    const josieCompletedEl = document.getElementById('josie-completed-count');
    const josieProgressPct = document.getElementById('josie-progress-pct');
    const josieProgressBar = document.getElementById('josie-progress-bar');
    const josieStatusBadge = document.getElementById('josie-status-badge');

    if (josiePendingEl) josiePendingEl.textContent = this.overview.josie.pending;
    if (josieCompletedEl) josieCompletedEl.textContent = this.overview.josie.completed;
    if (josieProgressPct) josieProgressPct.textContent = `${this.overview.josie.percentDone}%`;
    if (josieProgressBar) josieProgressBar.style.width = `${this.overview.josie.percentDone}%`;
    if (josieStatusBadge) josieStatusBadge.textContent = `${this.overview.josie.pending} To Do`;

    // 3. Filter and render task items
    let filtered = [...this.items];

    if (this.parentFilters.child !== 'all') {
      filtered = filtered.filter(i => i.childId === this.parentFilters.child || (this.parentFilters.child === 'both' && i.childId === 'both') || (this.parentFilters.type === 'policy' && i.childId === 'both'));
    }

    if (this.parentFilters.type !== 'all') {
      if (this.parentFilters.type === 'french') {
        filtered = filtered.filter(i => i.isFrenchImmersion);
      } else if (this.parentFilters.type === 'action_required') {
        filtered = filtered.filter(i => i.actionRequired || i.type === 'action_required');
      } else {
        filtered = filtered.filter(i => i.type === this.parentFilters.type);
      }
    }

    if (this.parentFilters.search) {
      const q = this.parentFilters.search;
      filtered = filtered.filter(i =>
        i.title.toLowerCase().includes(q) ||
        i.course.toLowerCase().includes(q) ||
        i.teacher.toLowerCase().includes(q) ||
        (i.description && i.description.toLowerCase().includes(q))
      );
    }

    const countEl = document.getElementById('parent-items-count');
    if (countEl) countEl.textContent = `${filtered.length} Deliverables Found`;

    const listEl = document.getElementById('parent-tasks-list');
    if (!listEl) return;

    if (filtered.length === 0) {
      listEl.innerHTML = `
        <div class="card" style="text-align: center; padding: 3rem; color: var(--text-muted);">
          <span style="font-size: 2.5rem; display: block; margin-bottom: 0.5rem;">🎉</span>
          <h3>No tasks match your filter</h3>
          <p style="font-size: 0.85rem;">Try selecting "All Items" or reset your search term.</p>
        </div>
      `;
      return;
    }

    listEl.innerHTML = filtered.map(item => this.createTaskCardHtml(item)).join('');
    this.attachTaskCardListeners(listEl);
  }

  // ==========================================================================
  // VIEW 2: SIMON'S PORTAL (GRADE 9)
  // ==========================================================================
  renderSimonView() {
    this.updateKidAvatars();
    const simonKid = this.kids.find(k => k.id === 'simon');
    const chipsBar = document.getElementById('simon-course-chips');
    if (chipsBar && simonKid && simonKid.courses) {
      chipsBar.innerHTML = `<span class="course-chips-label">Courses:</span>` + 
        simonKid.courses.map(c => `<span class="course-chip"><strong>${this.escapeHtml(c.name)}</strong> (${this.escapeHtml(c.teacher)})</span>`).join('');
    }

    const simonItems = this.items.filter(i => i.childId === 'simon');
    const simonPending = simonItems.filter(i => i.status === 'pending');
    const simonCompleted = simonItems.filter(i => i.status === 'completed');

    const pendingEl = document.getElementById('simon-view-pending');
    const completedEl = document.getElementById('simon-view-completed');
    if (pendingEl) pendingEl.textContent = simonPending.length;
    if (completedEl) completedEl.textContent = simonCompleted.length;

    let filtered = [...simonItems];
    if (this.simonFilter === 'policy') {
      filtered = this.items.filter(i => i.type === 'policy' && (i.childId === 'simon' || i.childId === 'both'));
    } else if (this.simonFilter === 'french') {
      filtered = filtered.filter(i => i.isFrenchImmersion);
    } else if (this.simonFilter === 'completed') {
      filtered = filtered.filter(i => i.status === 'completed');
    } else if (this.simonFilter !== 'all') {
      filtered = filtered.filter(i => i.type === this.simonFilter && i.status === 'pending');
    }

    const listEl = document.getElementById('simon-tasks-list');
    if (!listEl) return;

    if (filtered.length === 0) {
      listEl.innerHTML = `
        <div class="card" style="text-align: center; padding: 3rem; color: var(--text-muted);">
          <span style="font-size: 2.5rem; display: block; margin-bottom: 0.5rem;">🎯</span>
          <h3>All caught up in this category!</h3>
          <p style="font-size: 0.85rem;">Great work Simon. Check "All Assignments" for your full syllabus.</p>
        </div>
      `;
      return;
    }

    listEl.innerHTML = filtered.map(item => this.createTaskCardHtml(item)).join('');
    this.attachTaskCardListeners(listEl);
  }

  // ==========================================================================
  // VIEW 3: JOSIE'S PORTAL (GRADE 11)
  // ==========================================================================
  renderJosieView() {
    this.updateKidAvatars();
    const josieKid = this.kids.find(k => k.id === 'josie');
    const chipsBar = document.getElementById('josie-course-chips');
    if (chipsBar && josieKid && josieKid.courses) {
      chipsBar.innerHTML = `<span class="course-chips-label">Courses:</span>` + 
        josieKid.courses.map(c => `<span class="course-chip"><strong>${this.escapeHtml(c.name)}</strong> (${this.escapeHtml(c.teacher)})</span>`).join('');
    }

    const josieItems = this.items.filter(i => i.childId === 'josie');
    const josiePending = josieItems.filter(i => i.status === 'pending');
    const josieAp = josiePending.filter(i => i.course.includes('AP') || i.course.includes('Functions') || i.course.includes('Chemistry'));

    const pendingEl = document.getElementById('josie-view-pending');
    const apEl = document.getElementById('josie-view-ap');
    if (pendingEl) pendingEl.textContent = josiePending.length;
    if (apEl) apEl.textContent = josieAp.length;

    let filtered = [...josieItems];
    if (this.josieFilter === 'policy') {
      filtered = this.items.filter(i => i.type === 'policy' && (i.childId === 'josie' || i.childId === 'both'));
    } else if (this.josieFilter === 'french') {
      filtered = filtered.filter(i => i.isFrenchImmersion);
    } else if (this.josieFilter === 'completed') {
      filtered = filtered.filter(i => i.status === 'completed');
    } else if (this.josieFilter !== 'all') {
      filtered = filtered.filter(i => i.type === this.josieFilter && i.status === 'pending');
    }

    const listEl = document.getElementById('josie-tasks-list');
    if (!listEl) return;

    if (filtered.length === 0) {
      listEl.innerHTML = `
        <div class="card" style="text-align: center; padding: 3rem; color: var(--text-muted);">
          <span style="font-size: 2.5rem; display: block; margin-bottom: 0.5rem;">✨</span>
          <h3>No pending items here</h3>
          <p style="font-size: 0.85rem;">Junior year AP milestones are organized and on schedule!</p>
        </div>
      `;
      return;
    }

    listEl.innerHTML = filtered.map(item => this.createTaskCardHtml(item)).join('');
    this.attachTaskCardListeners(listEl);
  }

  // ==========================================================================
  // VIEW 4: FAMILY SCHEDULE / AGENDA
  // ==========================================================================
  renderCalendarView() {
    const container = document.getElementById('timeline-container');
    if (!container) return;

    // Group items by relative due date
    const groups = {};
    for (const item of this.items) {
      const d = new Date(item.dueDate);
      const dateKey = d.toDateString();
      if (!groups[dateKey]) {
        groups[dateKey] = {
          dateObj: d,
          dateString: item.dueText.split('(')[0].trim(),
          items: []
        };
      }
      groups[dateKey].items.push(item);
    }

    // Sort groups chronologically
    const sortedKeys = Object.keys(groups).sort((a, b) => groups[a].dateObj - groups[b].dateObj);

    if (sortedKeys.length === 0) {
      container.innerHTML = `<div class="card" style="text-align: center; padding: 3rem;">No agenda items scheduled.</div>`;
      return;
    }

    container.innerHTML = sortedKeys.map(key => {
      const group = groups[key];
      const isToday = new Date().toDateString() === group.dateObj.toDateString();

      return `
        <div class="timeline-day-group">
          <div class="timeline-day-header">
            <span class="timeline-day-date">📅 ${this.escapeHtml(group.dateString)}</span>
            ${isToday ? '<span class="timeline-day-badge today">TODAY</span>' : ''}
            <span class="timeline-day-badge">${group.items.length} ${group.items.length === 1 ? 'item' : 'items'}</span>
          </div>
          <div class="timeline-day-items">
            ${group.items.map(item => this.createTaskCardHtml(item, true)).join('')}
          </div>
        </div>
      `;
    }).join('');

    this.attachTaskCardListeners(container);
  }

  // ==========================================================================
  // VIEW 5: TEACHER EMAIL AUDIT FEED
  // ==========================================================================
  renderEmailsView() {
    const container = document.getElementById('emails-list-container');
    if (!container) return;

    if (this.emails.length === 0) {
      container.innerHTML = `<div class="card" style="text-align:center; padding: 2rem;">No emails recorded yet.</div>`;
      return;
    }

    container.innerHTML = this.emails.map(email => {
      const dateFormatted = new Date(email.date).toLocaleDateString([], {
        weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
      });

      // Find items generated from this email
      const relatedItems = this.items.filter(i => i.sourceEmailId === email.id || i.sourceEmailSubject === email.subject);

      return `
        <div class="email-card" id="email-card-${email.id}">
          <div class="email-card-header" data-toggle="email-${email.id}">
            <div class="email-header-left">
              <span class="email-sender-avatar">✉️</span>
              <div>
                <h4 class="email-subject">${this.escapeHtml(email.subject)}</h4>
                <span class="email-sender-meta">From: <strong>${this.escapeHtml(email.sender)}</strong></span>
              </div>
            </div>
            <div class="email-header-right">
              <span class="email-date">${dateFormatted}</span>
              <span class="badge" style="background: rgba(255,255,255,0.08); font-size: 0.72rem;">${relatedItems.length} Parsed Tasks</span>
              <button class="email-expand-toggle">▼</button>
            </div>
          </div>
          <div class="email-card-body">
            <div class="email-content-grid">
              <div>
                <div class="preview-heading">Original Email Content:</div>
                <div class="raw-email-preview">${this.escapeHtml(email.body)}</div>
              </div>
              <div>
                <div class="preview-heading">Automated Parsing Results:</div>
                <div class="extracted-items-preview">
                  ${relatedItems.length > 0 ? relatedItems.map(item => `
                    <div class="task-card task-${item.childId}" style="padding: 0.75rem 1rem; margin-bottom: 0.4rem;">
                      <div class="task-content">
                        <div class="task-meta-row">
                          <span class="child-badge ${item.childId}">${item.childName}</span>
                          <span class="course-badge">${item.course}</span>
                          <span class="type-badge ${item.type}">${item.type.replace('_', ' ')}</span>
                        </div>
                        <div class="task-title" style="font-size: 0.92rem;">${this.escapeHtml(item.title)}</div>
                        <div class="task-footer">
                          <span>⏰ ${this.escapeHtml(item.dueText)}</span>
                        </div>
                      </div>
                    </div>
                  `).join('') : '<p style="color: var(--text-muted); font-size: 0.8rem;">No actionable tasks were required from this announcement.</p>'}
                </div>
              </div>
            </div>
          </div>
        </div>
      `;
    }).join('');

    // Toggle accordions
    container.querySelectorAll('.email-card-header').forEach(header => {
      header.addEventListener('click', () => {
        const card = header.closest('.email-card');
        card.classList.toggle('expanded');
        const arrow = card.querySelector('.email-expand-toggle');
        if (arrow) arrow.textContent = card.classList.contains('expanded') ? '▲' : '▼';
      });
    });
  }

  // ==========================================================================
  // VIEW 6: SETTINGS DATA & RENDER
  // ==========================================================================
  renderSettingsData() {
    if (!this.settings) return;

    const enabledCheck = document.getElementById('setting-gmail-enabled');
    const userField = document.getElementById('setting-gmail-user');
    const passField = document.getElementById('setting-gmail-password');
    const intervalField = document.getElementById('setting-poll-interval');
    const mailboxField = document.getElementById('setting-mailbox');

    if (enabledCheck) enabledCheck.checked = !!this.settings.gmail?.enabled;
    if (userField) userField.value = this.settings.gmail?.user || '';
    if (passField) passField.value = this.settings.gmail?.appPassword || '';
    if (intervalField) intervalField.value = this.settings.gmail?.pollIntervalMinutes || 15;
    if (mailboxField) mailboxField.value = this.settings.gmail?.mailbox || 'INBOX';

    // Simon classes
    const simonClassesBox = document.getElementById('simon-classes-display');
    if (simonClassesBox && this.kids.length > 0) {
      const simon = this.kids.find(k => k.id === 'simon');
      if (simon) {
        simonClassesBox.innerHTML = simon.courses.map(c => `
          <span class="course-chip"><strong>${c.name}</strong> • ${c.teacher}</span>
        `).join('');
      }
    }

    // Josie classes
    const josieClassesBox = document.getElementById('josie-classes-display');
    if (josieClassesBox && this.kids.length > 0) {
      const josie = this.kids.find(k => k.id === 'josie');
      if (josie) {
        josieClassesBox.innerHTML = josie.courses.map(c => `
          <span class="course-chip"><strong>${c.name}</strong> • ${c.teacher}</span>
        `).join('');
      }
    }
  }

  // ==========================================================================
  // TASK CARD HTML GENERATOR
  // ==========================================================================
  // Helper to determine if an academic item is study-ready
  isStudyReadyItem(item) {
    if (item.type === 'test_quiz' || item.type === 'project' || item.type === 'homework') return true;
    const text = `${item.title} ${item.course} ${item.description || ''}`.toLowerCase();
    return (
      text.includes('review') ||
      text.includes('practice') ||
      text.includes('lab') ||
      text.includes('safety') ||
      text.includes('quiz') ||
      text.includes('test') ||
      text.includes('figures') ||
      text.includes('notation') ||
      text.includes('atomic') ||
      text.includes('musicale') ||
      text.includes('dr mrs') ||
      text.includes('passé') ||
      text.includes('formule') ||
      text.includes('technolog') ||
      text.includes('géographie') ||
      text.includes('outline') ||
      text.includes('whiteboard')
    );
  }

  createTaskCardHtml(item, compact = false) {
    const isCompleted = item.status === 'completed';
    const urgencyClass = isCompleted ? 'completed' : (item.urgency === 'urgent' ? 'urgent' : 'upcoming');
    const childBadgeClass = item.childId === 'simon' ? 'simon' : (item.childId === 'josie' ? 'josie' : 'both');
    const canPractice = this.isStudyReadyItem(item);

    let typeLabel = item.type.replace('_', ' ');
    if (item.actionRequired) typeLabel = '⚠️ Parent Action';
    if (item.type === 'policy') typeLabel = '📜 School Policy';
    if (item.isMissing || item.type === 'missing_work') typeLabel = '🚨 Missing Work';

    const missingBadgeHtml = (item.isMissing || item.type === 'missing_work') ? `<span class="badge-missing">⚠️ Missing Work</span>` : '';
    const roomHtml = item.room ? `<span class="task-room-badge" style="font-size: 0.72rem; color: var(--accent-cyan); background: rgba(56,189,248,0.12); padding: 2px 8px; border-radius: 6px; border: 1px solid rgba(56,189,248,0.25);">📍 ${this.escapeHtml(item.room)}</span>` : '';
    const frenchBadgeHtml = item.isFrenchImmersion ? `<span class="type-badge french" title="French Immersion deliverable">🇫🇷 French Immersion</span>` : '';
    const frenchBannerHtml = (!compact && item.isFrenchImmersion && item.frenchParentNote) ? `
      <div class="french-immersion-banner">
        🇫🇷 <strong>Parent Guidance:</strong> ${this.escapeHtml(item.frenchParentNote)}
      </div>
    ` : '';

    return `
      <div class="task-card task-${item.childId} ${isCompleted ? 'task-completed' : ''}" id="task-${item.id}" data-id="${item.id}">
        <div class="task-checkbox-wrap">
          <input type="checkbox" class="task-checkbox" id="chk-${item.id}" data-id="${item.id}" ${isCompleted ? 'checked' : ''} title="Mark Done">
        </div>
        <div class="task-content">
          <div class="task-meta-row">
            <span class="child-badge ${childBadgeClass}">${this.escapeHtml(item.childName)}</span>
            <span class="course-badge">${this.escapeHtml(item.course)}</span>
            <span class="type-badge ${item.type}">${typeLabel}</span>
            ${missingBadgeHtml}
            ${roomHtml}
            ${frenchBadgeHtml}
          </div>
          <h3 class="task-title task-title-clickable" data-id="${item.id}" title="Click to view full instructions & details">${this.escapeHtml(item.title)}</h3>
          ${!compact && item.description ? `
            <p class="task-desc">
              ${item.description.length > 150 ? this.escapeHtml(item.description.substring(0, 145).trim()) + '...' : this.escapeHtml(item.description)}
              ${item.description.length > 150 ? `<button type="button" class="btn-link-details" data-id="${item.id}" title="Open full instructions dossier">View Full Details ↗</button>` : ''}
            </p>
          ` : ''}
          ${frenchBannerHtml}
          <div class="task-footer">
            <span class="task-teacher">👤 ${this.escapeHtml(item.teacher || 'EDHS Faculty')}</span>
            <div class="task-actions">
              <span class="task-deadline ${urgencyClass}">
                ${isCompleted ? '✓ Completed' : `⏰ ${this.escapeHtml(item.dueText)}`}
              </span>
              <button class="btn-task-action btn-view-details" data-id="${item.id}" title="View Full Deliverable Details & Instructions">🔍 Details</button>
              ${canPractice ? `
                <button class="btn-ai-practice" data-id="${item.id}" title="Launch AI Practice Test & Study Guide">
                  <span>🤖</span> AI Practice Test
                </button>
              ` : ''}
              <button class="btn-task-action btn-item-contact-teacher" data-child="${item.childId}" data-teacher="${this.escapeHtml(item.teacher || '')}" data-course="${this.escapeHtml(item.course || '')}" data-title="${this.escapeHtml(item.title || '')}" title="Contact Teacher / Send Absence Notice">✉️</button>
              <button class="btn-task-action btn-delete-task" data-id="${item.id}" title="Remove Item">🗑️</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // Attach card event listeners (checkbox toggle, delete, AI practice, contact teacher, view details)
  attachTaskCardListeners(parentContainer) {
    // Checkbox toggle
    parentContainer.querySelectorAll('.task-checkbox').forEach(chk => {
      chk.addEventListener('change', async (e) => {
        const id = chk.getAttribute('data-id');
        await this.toggleTaskStatus(id);
      });
    });

    // View Details triggers (Title, snippet link, and Details button)
    parentContainer.querySelectorAll('.btn-view-details, .btn-link-details, .task-title-clickable').forEach(el => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = el.getAttribute('data-id');
        this.openTaskDetailModal(id);
      });
    });

    // Delete item
    parentContainer.querySelectorAll('.btn-delete-task').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-id');
        if (confirm('Remove this academic item?')) {
          await this.deleteTask(id);
        }
      });
    });

    // AI Practice Test button
    parentContainer.querySelectorAll('.btn-ai-practice').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-id');
        this.openAiPracticeModal(id);
      });
    });

    // Contact Teacher / Excuse button
    parentContainer.querySelectorAll('.btn-item-contact-teacher').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const child = btn.getAttribute('data-child');
        const course = btn.getAttribute('data-course');
        const teacher = btn.getAttribute('data-teacher');
        const taskTitle = btn.getAttribute('data-title');
        this.openTeacherModalWithContext({ child, course, teacher, taskTitle });
      });
    });
  }

  // Toggle item status
  async toggleTaskStatus(id) {
    try {
      const res = await fetch(`/api/items/${id}/toggle`, { method: 'PATCH' });
      const updated = await res.json();

      // Update local array
      const idx = this.items.findIndex(i => i.id === id);
      if (idx !== -1) {
        this.items[idx] = updated;
      }

      // Re-fetch overview for accurate stats
      this.overview = await fetch('/api/overview').then(r => r.json());
      this.updateGlobalBadges();
      this.renderCurrentView();

      this.showToast(
        updated.status === 'completed' ? 'Marked complete! Great work! 🎉' : 'Marked pending',
        updated.status === 'completed' ? 'success' : 'info'
      );
    } catch (err) {
      console.error('Failed to toggle task status:', err);
      this.showToast('Failed to update task status', 'warn');
    }
  }

  // Delete item
  async deleteTask(id) {
    try {
      await fetch(`/api/items/${id}`, { method: 'DELETE' });
      this.items = this.items.filter(i => i.id !== id);
      this.overview = await fetch('/api/overview').then(r => r.json());
      this.updateGlobalBadges();
      this.renderCurrentView();
      this.showToast('Item removed', 'info');
    } catch (err) {
      console.error('Failed to delete item:', err);
    }
  }

  // Trigger manual sync
  async triggerSync() {
    const btn = document.getElementById('btn-sync-now');
    if (btn) btn.innerHTML = '<span>⏳ Syncing...</span>';

    this.showToast('Scanning inbox for school emails...', 'info');

    try {
      const res = await fetch('/api/sync', { method: 'POST' });
      const result = await res.json();

      await this.loadAllData();

      if (btn) btn.innerHTML = '<span class="btn-icon">🔄</span> Sync';

      if (result.success) {
        this.showToast(result.message || `Sync completed! Found ${result.newItemsCount || 0} updates.`, 'success');
      } else {
        this.showToast(result.error || 'Sync encountered an issue', 'warn');
      }
    } catch (err) {
      console.error('Sync failed:', err);
      if (btn) btn.innerHTML = '<span class="btn-icon">🔄</span> Sync';
      this.showToast('Network error during sync', 'warn');
    }
  }

  // Handle Manual/Custom Email Ingest
  async handleEmailIngest(e) {
    e.preventDefault();
    const sender = document.getElementById('ingest-sender').value;
    const subject = document.getElementById('ingest-subject').value;
    const body = document.getElementById('ingest-body').value;

    const btn = document.getElementById('btn-submit-ingest');
    btn.textContent = 'Parsing Email...';

    try {
      const res = await fetch('/api/emails/ingest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sender, subject, body })
      });
      const data = await res.json();

      btn.textContent = 'Parse & Add to Dashboard';

      if (data.success) {
        const resultBox = document.getElementById('ingest-result-box');
        const resultContent = document.getElementById('ingest-result-content');
        resultBox.style.display = 'block';

        resultContent.innerHTML = `
          <p style="margin-bottom: 0.5rem;">🎉 Successfully parsed <strong>${data.count}</strong> academic task(s)!</p>
          <ul style="padding-left: 1.25rem; font-size: 0.85rem; line-height: 1.6;">
            ${data.items.map(i => `<li>[${i.childName}] <strong>${this.escapeHtml(i.title)}</strong> (${i.course}) - Due: ${i.dueText}</li>`).join('')}
          </ul>
        `;

        await this.loadAllData();
        this.showToast(`Extracted ${data.count} tasks from teacher email!`, 'success');
      }
    } catch (err) {
      console.error('Ingest failed:', err);
      btn.textContent = 'Parse & Add to Dashboard';
      this.showToast('Failed to ingest email', 'warn');
    }
  }

  // Handle Manual Task Creation
  async handleAddTask(e) {
    e.preventDefault();
    const childId = document.getElementById('task-child').value;
    const type = document.getElementById('task-type').value;
    const title = document.getElementById('task-title').value;
    const course = document.getElementById('task-course').value;
    const dueDate = document.getElementById('task-due-date').value;
    const description = document.getElementById('task-desc').value;

    const childName = childId === 'simon' ? 'Simon' : (childId === 'josie' ? 'Josie' : 'Family / Both');
    const childGrade = childId === 'simon' ? 'Grade 9' : (childId === 'josie' ? 'Grade 11' : 'High School');
    const actionRequired = type === 'action_required';

    const d = new Date(dueDate + 'T23:59:00');
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const dueText = `${months[d.getMonth()]} ${d.getDate()} (End of Day)`;

    try {
      const res = await fetch('/api/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          childId, childName, childGrade, type, title, course,
          dueDate: d.toISOString(), dueText, description, actionRequired,
          teacher: 'Parent Added', urgency: 'upcoming', status: 'pending'
        })
      });
      const newItem = await res.json();

      document.getElementById('modal-add-task').classList.remove('open');
      document.getElementById('form-add-task').reset();

      await this.loadAllData();
      this.showToast('Task added successfully!', 'success');
    } catch (err) {
      console.error('Failed to add task:', err);
      this.showToast('Failed to save task', 'warn');
    }
  }

  // Save Gmail Settings
  async handleSaveSettings(e) {
    e.preventDefault();
    const enabled = document.getElementById('setting-gmail-enabled').checked;
    const user = document.getElementById('setting-gmail-user').value.trim();
    const appPassword = document.getElementById('setting-gmail-password').value.trim();
    const pollIntervalMinutes = parseInt(document.getElementById('setting-poll-interval').value, 10);
    const mailbox = document.getElementById('setting-mailbox').value.trim();

    const feedback = document.getElementById('settings-sync-feedback');
    feedback.style.display = 'block';
    feedback.className = 'sync-feedback';
    feedback.style.background = 'rgba(99, 102, 241, 0.15)';
    feedback.style.color = '#a5b4fc';
    feedback.textContent = 'Saving configuration & testing connection...';

    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gmail: { enabled, user, appPassword, pollIntervalMinutes, mailbox }
        })
      });
      this.settings = await res.json();

      // Trigger test sync
      const syncRes = await fetch('/api/sync', { method: 'POST' });
      const syncResult = await syncRes.json();

      if (syncResult.success) {
        feedback.style.background = 'rgba(16, 185, 129, 0.15)';
        feedback.style.color = '#34d399';
        feedback.textContent = `✓ Connected successfully! ${syncResult.message || ''}`;
        this.showToast('Gmail configuration saved and verified!', 'success');
      } else {
        feedback.style.background = 'rgba(239, 68, 68, 0.15)';
        feedback.style.color = '#fca5a5';
        feedback.textContent = `Connection Note: ${syncResult.error || 'Please check App Password'}`;
      }

      await this.loadAllData();
    } catch (err) {
      feedback.textContent = 'Error saving settings';
    }
  }

  // Reset to Sample Data
  async handleResetSample() {
    if (confirm('Reset dashboard to default high school demo data for Simon & Josie?')) {
      try {
        await fetch('/api/reset-sample', { method: 'POST' });
        await this.loadAllData();
        this.showToast('Dashboard reset to rich sample data!', 'success');
      } catch (err) {
        this.showToast('Failed to reset data', 'warn');
      }
    }
  }

  // Setup Template Buttons for Modal
  setupModalTemplates() {
    const tplChem = document.getElementById('tpl-chem');
    const tplBio = document.getElementById('tpl-bio');
    const tplSlip = document.getElementById('tpl-fieldtrip');

    if (tplChem) {
      tplChem.addEventListener('click', () => {
        document.getElementById('ingest-sender').value = 'Ms. Henderson <ehenderson@oakridgehs.edu>';
        document.getElementById('ingest-subject').value = 'AP Chem: Week 5 Electrochemistry Lab & Test Date';
        document.getElementById('ingest-body').value = `Good morning AP Chemistry families,

Quick updates for Josie and 3rd period:
1. Voltaic Cell Pre-Lab calculations are due this Thursday before the bell.
2. Electrochemistry Problem Set (p. 245 #2-18 evens) is due next Monday.
3. Don't forget safety goggles for the Wednesday acid titration review!

Best,
Ms. Henderson`;
      });
    }

    if (tplBio) {
      tplBio.addEventListener('click', () => {
        document.getElementById('ingest-sender').value = 'Dr. Sanjay Patel <spatel@oakridgehs.edu>';
        document.getElementById('ingest-subject').value = 'Biology 9: Genetics Family Pedigree Project Announcement';
        document.getElementById('ingest-body').value = `Hello 9th Grade Biology Families!

Here are Simon's upcoming milestones for our new unit:
- Human Genetics Pedigree Chart Project: Students will map 3 inherited traits. The project rubric is on Google Classroom, and the poster is due next Friday.
- Vocabulary Flashcard Check: Due tomorrow in class.

Thank you!
Dr. Patel`;
      });
    }

    if (tplSlip) {
      tplSlip.addEventListener('click', () => {
        document.getElementById('ingest-sender').value = 'Oakridge Athletics & Admin <activities@oakridgehs.edu>';
        document.getElementById('ingest-subject').value = 'ACTION REQUIRED: Winter Sports Physical Forms & Medical Clearance';
        document.getElementById('ingest-body').value = `Dear Simon and Josie's Parents,

This is an urgent administrative reminder:
1. Winter Season Sports Physical Examination Form must be signed by a physician and parent, and returned to the athletic trainer by this Friday.
2. Athletic Participation Activity Fee ($40): Due through the parent portal before tryouts begin on Monday.

Oakridge Athletics Office`;
      });
    }

    const tplSummaryJosie = document.getElementById('tpl-summary-josie');
    if (tplSummaryJosie) {
      tplSummaryJosie.addEventListener('click', () => {
        document.getElementById('ingest-sender').value = 'Google Classroom <classroom-noreply@google.com>';
        document.getElementById('ingest-subject').value = 'Weekly summary for Josie CairnsHall';
        document.getElementById('ingest-body').value = `Google Classroom
Weekly summary for Josie CairnsHall
Sep 7 – Sep 14, 2026

Due next week
AP Chemistry: Acid-Base Equilibrium Problem Set
AP Chemistry - Due Thursday, Sep 17

Pre-Calculus: Trigonometric Proofs Worksheet #4
Pre-Calculus - Due Friday, Sep 18

AP US History: Chapter 8 DBQ Primary Source Analysis
AP US History - Due Friday, Sep 18

Class activity
AP English Language
Announcement: Remember to bring your copies of The Great Gatsby tomorrow.`;
      });
    }

    const tplSummarySimon = document.getElementById('tpl-summary-simon');
    if (tplSummarySimon) {
      tplSummarySimon.addEventListener('click', () => {
        document.getElementById('ingest-sender').value = 'Google Classroom <classroom-noreply@google.com>';
        document.getElementById('ingest-subject').value = 'Weekly summary for Simon CairnHall';
        document.getElementById('ingest-body').value = `Google Classroom
Weekly summary for Simon CairnHall
Sep 7 – Sep 14, 2026

Missing work
Biology 9: Mitosis Microscope Lab Questions
Biology 9 - Due last Friday

Due next week
World History 9: Mesopotamian River Civilizations Map
World History 9 - Due Wednesday, Sep 16

English 9: Personal Narrative Essay Outline
English 9 - Due Friday, Sep 18

Class activity
Algebra 1
Posted new material: Unit 2 Solving Linear Equations Practice`;
      });
    }

    const tplPolicy = document.getElementById('tpl-policy');
    if (tplPolicy) {
      tplPolicy.addEventListener('click', () => {
        document.getElementById('ingest-sender').value = 'Mrs. Valade <mvalade@oakridgehs.edu>';
        document.getElementById('ingest-subject').value = 'Electronic Device Policy & Classroom Guidelines';
        document.getElementById('ingest-body').value = `Electronic Device Policy
There is a strict no phone policy during instructional time as well as when you are leaving the classroom for a washroom break. This is school policy.

Cellphones are brought to class at student's own risk of lost/stolen/damage. Mrs. Valade assumes no responsibility over your personal electronic devices. 

Please read the Electronic Devices Policy thoroughly.`;
      });
    }
  }

  // Handle Wipe Test Data and Pull Real Emails
  async handleWipeAndSync() {
    if (!confirm('Are you sure you want to delete all test/sample data and pull real emails from your Gmail account?')) {
      return;
    }

    this.showToast('Deleting test data...', 'info');
    try {
      const clearRes = await fetch('/api/clear-test-data', { method: 'POST' });
      const clearData = await clearRes.json();

      this.showToast('Test data deleted! Connecting to Gmail and parsing weekly summaries...', 'info');
      const syncRes = await fetch('/api/sync', { method: 'POST' });
      const syncData = await syncRes.json();

      if (syncData.success) {
        this.showToast(`Sync complete! Scanned ${syncData.fetchedCount || 0} emails and added ${syncData.newItemsCount || 0} real school items.`, 'success');
      } else {
        this.showToast(`Test data cleared. Sync status: ${syncData.message || syncData.error || 'Done'}`, 'warn');
      }

      await this.loadAllData();
      this.switchView('parent');
    } catch (err) {
      console.error('Wipe and sync error:', err);
      this.showToast('Error during wipe & sync: ' + err.message, 'warn');
    }
  }

  // Handle Reset to Default Sample
  async handleResetSample() {
    if (!confirm('Reset dashboard to default sample high school data?')) return;
    try {
      await fetch('/api/reset-sample', { method: 'POST' });
      this.showToast('Reset to default sample data', 'success');
      await this.loadAllData();
      this.renderCurrentView();
    } catch (err) {
      this.showToast('Error resetting: ' + err.message, 'warn');
    }
  }

  // Update student avatars across all views
  updateKidAvatars() {
    const simon = this.kids.find(k => k.id === 'simon');
    const simonImg = document.getElementById('simon-avatar-img');
    const simonEmoji = document.getElementById('simon-avatar-emoji');
    const metricSimon = document.getElementById('metric-avatar-simon');

    if (simon?.photoUrl) {
      if (simonImg) {
        simonImg.src = simon.photoUrl;
        simonImg.style.display = 'block';
      }
      if (simonEmoji) simonEmoji.style.display = 'none';
      if (metricSimon) {
        metricSimon.classList.add('photo-avatar');
        metricSimon.innerHTML = `<img src="${simon.photoUrl}" alt="Simon" class="metric-avatar-img">`;
      }
    } else {
      if (simonImg) simonImg.style.display = 'none';
      if (simonEmoji) simonEmoji.style.display = 'block';
      if (metricSimon) {
        metricSimon.classList.remove('photo-avatar');
        metricSimon.textContent = '🎒';
      }
    }

    const josie = this.kids.find(k => k.id === 'josie');
    const josieImg = document.getElementById('josie-avatar-img');
    const josieEmoji = document.getElementById('josie-avatar-emoji');
    const metricJosie = document.getElementById('metric-avatar-josie');

    if (josie?.photoUrl) {
      if (josieImg) {
        josieImg.src = josie.photoUrl;
        josieImg.style.display = 'block';
      }
      if (josieEmoji) josieEmoji.style.display = 'none';
      if (metricJosie) {
        metricJosie.classList.add('photo-avatar');
        metricJosie.innerHTML = `<img src="${josie.photoUrl}" alt="Josie" class="metric-avatar-img">`;
      }
    } else {
      if (josieImg) josieImg.style.display = 'none';
      if (josieEmoji) josieEmoji.style.display = 'block';
      if (metricJosie) {
        metricJosie.classList.remove('photo-avatar');
        metricJosie.textContent = '🔬';
      }
    }
  }

  // Handle Photo Upload
  async handlePhotoUpload(kidId, event) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      this.showToast('Please select a valid image file (JPEG, PNG, WebP)', 'warn');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      this.showToast('Photo must be less than 5MB', 'warn');
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const base64Data = reader.result;
      const kidName = kidId === 'simon' ? 'Simon' : 'Josie';
      this.showToast(`Uploading ${kidName}'s photo...`, 'info');

      try {
        const res = await fetch(`/api/kids/${kidId}/photo`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image: base64Data })
        });
        const data = await res.json();

        if (data.success) {
          const kidIndex = this.kids.findIndex(k => k.id === kidId);
          if (kidIndex !== -1) {
            this.kids[kidIndex].photoUrl = data.photoUrl;
          }
          this.updateKidAvatars();
          this.renderCurrentView();
          this.showToast(`Photo updated successfully for ${kidName}! 📸`, 'success');
        } else {
          this.showToast(data.error || 'Failed to upload photo', 'warn');
        }
      } catch (err) {
        console.error('Photo upload error:', err);
        this.showToast('Network error uploading photo', 'warn');
      }
    };
    reader.readAsDataURL(file);
  }

  // ==========================================================================
  // AI STUDY & PRACTICE TEST HUB
  // ==========================================================================
  setupAiModalListeners() {
    // Close Modal Button
    const btnClose = document.getElementById('btn-close-ai-modal');
    const modal = document.getElementById('modal-ai-practice');
    if (btnClose && modal) {
      btnClose.addEventListener('click', () => modal.classList.remove('open'));
      modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.classList.remove('open');
      });
    }

    // AI Tab Switching
    document.querySelectorAll('#modal-ai-practice .ai-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const tabKey = btn.getAttribute('data-ai-tab');
        this.switchAiTab(tabKey);
      });
    });

    // Copy Prompt Button
    const btnCopyPrompt = document.getElementById('btn-copy-ai-prompt');
    if (btnCopyPrompt) {
      btnCopyPrompt.addEventListener('click', () => {
        const promptText = document.getElementById('ai-generated-prompt')?.value || '';
        if (promptText) {
          navigator.clipboard.writeText(promptText).then(() => {
            btnCopyPrompt.textContent = '✓ Copied!';
            this.showToast('Ontario study prompt copied to clipboard!', 'success');
            setTimeout(() => { btnCopyPrompt.textContent = 'Copy Prompt'; }, 2500);
          }).catch(() => {
            this.showToast('Failed to copy to clipboard', 'warn');
          });
        }
      });
    }

    // Launch Gemini
    const btnLaunchGemini = document.getElementById('btn-launch-gemini');
    if (btnLaunchGemini) {
      btnLaunchGemini.addEventListener('click', () => this.handleLaunchAi('gemini'));
    }

    // Launch ChatGPT
    const btnLaunchChatgpt = document.getElementById('btn-launch-chatgpt');
    if (btnLaunchChatgpt) {
      btnLaunchChatgpt.addEventListener('click', () => this.handleLaunchAi('chatgpt'));
    }

    // Reset Quiz
    const btnResetQuiz = document.getElementById('btn-reset-quiz');
    if (btnResetQuiz) {
      btnResetQuiz.addEventListener('click', () => {
        if (this.currentQuiz) {
          this.currentQuiz.answers = {};
          this.currentQuiz.tempSelection = {};
          this.renderQuizQuestions();
          const scoreBanner = document.getElementById('practice-score-banner');
          if (scoreBanner) scoreBanner.style.display = 'none';
          this.showToast('Quiz reset! Ready to try again.', 'info');
        }
      });
    }
  }

  switchAiTab(tabKey) {
    document.querySelectorAll('#modal-ai-practice .ai-tab-btn').forEach(b => {
      b.classList.toggle('active', b.getAttribute('data-ai-tab') === tabKey);
    });
    document.querySelectorAll('#modal-ai-practice .ai-tab-content').forEach(c => {
      c.classList.toggle('active', c.id === `ai-tab-${tabKey}`);
    });
  }

  openAiPracticeModal(itemId) {
    const item = this.items.find(i => i.id === itemId);
    if (!item) return;

    const topic = getCurriculumTopic(item);

    // Populate Headers
    const courseBadge = document.getElementById('ai-modal-course-badge');
    const modalTitle = document.getElementById('ai-modal-title');
    const modalSubtitle = document.getElementById('ai-modal-subtitle');
    const bannerText = document.getElementById('practice-banner-text');

    if (courseBadge) courseBadge.textContent = `${item.course} • ${item.childGrade}`;
    if (modalTitle) modalTitle.textContent = `${item.title} — AI Practice Hub`;
    if (modalSubtitle) modalSubtitle.textContent = `Interactive Study Session for ${item.childName} • Teacher: ${item.teacher || 'EDHS Faculty'}`;
    if (bannerText) bannerText.textContent = topic.intro;

    // Generated Prompt
    const promptArea = document.getElementById('ai-generated-prompt');
    const promptText = topic.promptTemplate(item);
    if (promptArea) promptArea.value = promptText;

    // Populate Cheat Sheet
    const cheatSheetBox = document.getElementById('cheatsheet-container');
    if (cheatSheetBox) {
      cheatSheetBox.innerHTML = `
        <div class="cheatsheet-header-meta">
          <h3 style="font-size: 1.15rem; color: #fff; margin-bottom: 0.35rem;">📘 ${this.escapeHtml(topic.title)}</h3>
          <span class="badge" style="background: rgba(168,85,247,0.2); color: #c084fc; font-size: 0.75rem;">Ontario Curriculum Guide</span>
        </div>
        ${topic.cheatsheetHtml}
      `;
    }

    // Setup Quiz State
    this.currentQuiz = {
      item,
      topic,
      questions: topic.questions,
      answers: {},
      tempSelection: {},
      totalQuestions: topic.questions.length
    };

    this.renderQuizQuestions();

    const scoreBanner = document.getElementById('practice-score-banner');
    if (scoreBanner) scoreBanner.style.display = 'none';

    // Default to Practice Tab
    this.switchAiTab('practice');

    // Open Modal
    const modal = document.getElementById('modal-ai-practice');
    if (modal) modal.classList.add('open');
  }

  renderQuizQuestions() {
    const container = document.getElementById('practice-questions-container');
    if (!container || !this.currentQuiz) return;

    const { questions, answers, tempSelection } = this.currentQuiz;

    container.innerHTML = questions.map((q, qIdx) => {
      const isAnswered = answers[qIdx] !== undefined;
      const selectedOpt = answers[qIdx]?.selectedOpt ?? tempSelection?.[qIdx];
      const isCorrect = answers[qIdx]?.isCorrect;

      return `
        <div class="practice-question-card ${isAnswered ? (isCorrect ? 'answered-correct' : 'answered-incorrect') : ''}" id="p-question-${qIdx}">
          <div class="practice-q-header">
            <span class="q-number">Question ${qIdx + 1} of ${questions.length}</span>
            ${isAnswered ? (isCorrect ? '<span class="status-pill correct">✓ Correct</span>' : '<span class="status-pill incorrect">✕ Review Needed</span>') : ''}
          </div>
          <div class="practice-q-text">${this.escapeHtml(q.question)}</div>
          <div class="practice-options-grid" data-qidx="${qIdx}">
            ${q.options.map((opt, optIdx) => {
              const optLetter = String.fromCharCode(65 + optIdx);
              const isSelected = selectedOpt === optIdx;
              const isRightOption = isAnswered && optIdx === q.correctIndex;
              const isWrongSelection = isAnswered && isSelected && !isCorrect;

              let optClass = 'practice-option-btn';
              if (isSelected) optClass += ' selected';
              if (isRightOption) optClass += ' right-answer';
              if (isWrongSelection) optClass += ' wrong-answer';

              return `
                <button type="button" class="${optClass}" data-qidx="${qIdx}" data-optidx="${optIdx}" ${isAnswered ? 'disabled' : ''}>
                  <span class="opt-letter">${optLetter}</span>
                  <span class="opt-text">${this.escapeHtml(opt)}</span>
                </button>
              `;
            }).join('')}
          </div>

          ${isAnswered ? `
            <div class="q-explanation-box ${isCorrect ? 'correct' : 'incorrect'}">
              <div class="explanation-title">${isCorrect ? '🎉 Great Job!' : '💡 Curriculum Explanation:'}</div>
              <p>${this.escapeHtml(q.explanation)}</p>
            </div>
          ` : `
            <div class="q-action-row" style="margin-top: 1rem; display: flex; justify-content: flex-end;">
              <button class="btn btn-primary btn-sm btn-check-answer" data-qidx="${qIdx}">
                <span>Check Answer</span>
              </button>
            </div>
          `}
        </div>
      `;
    }).join('');

    // Attach option select listeners
    container.querySelectorAll('.practice-option-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const qIdx = parseInt(btn.getAttribute('data-qidx'), 10);
        const optIdx = parseInt(btn.getAttribute('data-optidx'), 10);

        if (this.currentQuiz.answers[qIdx] !== undefined) return;

        const card = document.getElementById(`p-question-${qIdx}`);
        if (card) {
          card.querySelectorAll('.practice-option-btn').forEach(b => b.classList.remove('selected'));
        }
        btn.classList.add('selected');

        this.currentQuiz.tempSelection = this.currentQuiz.tempSelection || {};
        this.currentQuiz.tempSelection[qIdx] = optIdx;
      });
    });

    // Attach check answer listeners
    container.querySelectorAll('.btn-check-answer').forEach(btn => {
      btn.addEventListener('click', () => {
        const qIdx = parseInt(btn.getAttribute('data-qidx'), 10);
        const selectedOpt = this.currentQuiz.tempSelection?.[qIdx];

        if (selectedOpt === undefined) {
          this.showToast('Please select an option first!', 'warn');
          return;
        }

        const question = this.currentQuiz.questions[qIdx];
        const isCorrect = selectedOpt === question.correctIndex;

        this.currentQuiz.answers[qIdx] = {
          selectedOpt,
          isCorrect
        };

        this.renderQuizQuestions();
        this.checkQuizCompletion();
      });
    });
  }

  checkQuizCompletion() {
    if (!this.currentQuiz) return;
    const { questions, answers } = this.currentQuiz;
    const answeredCount = Object.keys(answers).length;

    if (answeredCount === questions.length) {
      let correctCount = 0;
      Object.values(answers).forEach(ans => {
        if (ans.isCorrect) correctCount++;
      });

      const scoreBanner = document.getElementById('practice-score-banner');
      const scoreVal = document.getElementById('practice-score-val');
      const scoreMsg = document.getElementById('practice-score-msg');

      if (scoreBanner && scoreVal && scoreMsg) {
        scoreBanner.style.display = 'flex';
        scoreVal.textContent = `${correctCount} / ${questions.length}`;

        const pct = Math.round((correctCount / questions.length) * 100);
        if (pct === 100) {
          scoreMsg.textContent = '🌟 Perfect Score! Outstanding Ontario curriculum mastery!';
        } else if (pct >= 70) {
          scoreMsg.textContent = '👏 Great work! You are well-prepared for this assessment.';
        } else {
          scoreMsg.textContent = '💡 Review the explanations or launch an AI tutor session for extra practice!';
        }
      }
    }
  }

  handleLaunchAi(platform) {
    const promptText = document.getElementById('ai-generated-prompt')?.value || '';
    if (!promptText) return;

    navigator.clipboard.writeText(promptText).then(() => {
      if (platform === 'gemini') {
        this.showToast('Copied curriculum study prompt! Opening Google Gemini...', 'success');
        window.open('https://gemini.google.com/app', '_blank');
      } else if (platform === 'chatgpt') {
        this.showToast('Copied curriculum study prompt! Opening ChatGPT...', 'success');
        const chatGptUrl = `https://chatgpt.com/?q=${encodeURIComponent(promptText)}`;
        window.open(chatGptUrl, '_blank');
      }
    }).catch(err => {
      console.warn('Clipboard write failed:', err);
      if (platform === 'gemini') {
        window.open('https://gemini.google.com/app', '_blank');
      } else {
        window.open(`https://chatgpt.com/?q=${encodeURIComponent(promptText)}`, '_blank');
      }
    });
  }

  // Toast Notification Helper
  showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    const icon = type === 'success' ? '✓' : (type === 'warn' ? '⚠️' : 'ℹ️');
    toast.innerHTML = `<span>${icon}</span><span>${this.escapeHtml(message)}</span>`;

    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  }

  escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // ==========================================================================
  // VIEW FULL DELIVERABLE DOSSIER MODAL
  // ==========================================================================
  openTaskDetailModal(itemId) {
    const item = this.items.find(i => i.id === itemId);
    if (!item) return;

    const modal = document.getElementById('modal-task-detail');
    if (!modal) return;

    const titleEl = document.getElementById('detail-modal-title');
    const subtitleEl = document.getElementById('detail-modal-subtitle');
    const iconEl = document.getElementById('detail-modal-icon');
    const badgesRow = document.getElementById('detail-badges-row');
    const descBox = document.getElementById('detail-full-description');
    const frenchBox = document.getElementById('detail-french-box');
    const frenchNote = document.getElementById('detail-french-note');
    const teacherGrid = document.getElementById('detail-teacher-grid');
    const auditBar = document.getElementById('detail-audit-bar');
    const btnToggle = document.getElementById('btn-detail-toggle-status');
    const toggleText = document.getElementById('detail-toggle-text');
    const btnAiPractice = document.getElementById('btn-detail-ai-practice');
    const btnContactTeacher = document.getElementById('btn-detail-contact-teacher');

    const isCompleted = item.status === 'completed';
    const childBadgeClass = item.childId === 'simon' ? 'simon' : (item.childId === 'josie' ? 'josie' : 'both');

    let typeLabel = item.type.replace('_', ' ');
    if (item.actionRequired) typeLabel = '⚠️ Parent Action Required';
    if (item.type === 'policy') typeLabel = '📜 School Policy';
    if (item.isMissing || item.type === 'missing_work') typeLabel = '🚨 Missing Work';

    // Title and Header
    if (titleEl) titleEl.textContent = item.title;
    if (subtitleEl) subtitleEl.textContent = `${item.childName} • ${item.course} • Teacher: ${item.teacher || 'EDHS Faculty'}`;
    if (iconEl) iconEl.textContent = item.actionRequired ? '⚠️' : (item.isMissing ? '🚨' : '📋');

    // Badges Row
    if (badgesRow) {
      badgesRow.innerHTML = `
        <span class="child-badge ${childBadgeClass}">${this.escapeHtml(item.childName)}</span>
        <span class="course-badge">${this.escapeHtml(item.course)}</span>
        <span class="type-badge ${item.type}">${typeLabel}</span>
        ${item.room ? `<span class="task-room-badge" style="font-size: 0.72rem; color: var(--accent-cyan); background: rgba(56,189,248,0.12); padding: 2px 8px; border-radius: 6px; border: 1px solid rgba(56,189,248,0.25);">📍 ${this.escapeHtml(item.room)}</span>` : ''}
        ${item.isFrenchImmersion ? `<span class="type-badge french">🇫🇷 French Immersion</span>` : ''}
        <span class="task-deadline ${isCompleted ? 'completed' : 'urgent'}">${isCompleted ? '✓ Completed' : `⏰ ${this.escapeHtml(item.dueText)}`}</span>
      `;
    }

    // Full Untruncated Description with preserved line breaks
    if (descBox) {
      descBox.textContent = item.description || 'No additional instructions provided for this item.';
    }

    // French Immersion Note
    if (frenchBox && frenchNote) {
      if (item.isFrenchImmersion && item.frenchParentNote) {
        frenchBox.style.display = 'block';
        frenchNote.textContent = item.frenchParentNote;
      } else {
        frenchBox.style.display = 'none';
      }
    }

    // Teacher & Classroom Context
    if (teacherGrid) {
      const teacherObj = this.teachers.find(t => 
        (item.teacher && t.name.toLowerCase().includes(item.teacher.toLowerCase())) ||
        (item.course && t.course.toLowerCase().includes(item.course.toLowerCase()))
      ) || {
        name: item.teacher || 'EDHS Faculty',
        role: item.course,
        room: item.room || 'Main Campus',
        email: 'office@ugdsb.on.ca',
        section: item.course,
        protocol: 'Please notify the school attendance line (ext. 100) or email teacher directly.'
      };

      teacherGrid.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: 0.5rem; margin-bottom: 0.4rem;">
          <div>
            <strong style="color: #fff; font-size: 0.95rem;">${this.escapeHtml(teacherObj.name)}</strong>
            <span style="font-size: 0.8rem; color: var(--text-secondary); margin-left: 0.5rem;">${this.escapeHtml(teacherObj.role || '')}</span>
          </div>
          <div style="display: flex; gap: 0.35rem;">
            <span class="badge" style="background: rgba(56,189,248,0.15); color: var(--accent-cyan); font-size: 0.75rem;">📍 ${this.escapeHtml(teacherObj.room || item.room || 'EDHS')}</span>
            ${teacherObj.section ? `<span class="badge" style="background: rgba(168,85,247,0.15); color: #c084fc; font-size: 0.75rem;">Section: ${this.escapeHtml(teacherObj.section)}</span>` : ''}
          </div>
        </div>
        <div style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 0.4rem;">
          <strong>Email:</strong> <a href="mailto:${teacherObj.email}" style="color: var(--accent-cyan); text-decoration: none;">${this.escapeHtml(teacherObj.email)}</a>
        </div>
        ${teacherObj.protocol ? `
          <div style="font-size: 0.78rem; color: #fde68a; background: rgba(245,158,11,0.12); padding: 0.4rem 0.65rem; border-left: 3px solid #f59e0b; border-radius: 4px; margin-top: 0.4rem;">
            <strong>Classroom Protocol:</strong> ${this.escapeHtml(teacherObj.protocol)}
          </div>
        ` : ''}
      `;
    }

    // Audit Info
    if (auditBar) {
      const email = this.emails.find(e => e.id === item.sourceEmailId || e.subject === item.sourceEmailSubject);
      const emailDate = email ? new Date(email.date).toLocaleDateString('en-CA', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Recent Digest';
      auditBar.innerHTML = `
        <strong>Scanned From:</strong> ${this.escapeHtml(item.sourceEmailSubject || 'Google Classroom Weekly Digest')} • 
        <strong>Received:</strong> ${emailDate} • 
        <strong>System ID:</strong> <code>${item.id}</code>
      `;
    }

    // Toggle Complete Button
    if (btnToggle && toggleText) {
      toggleText.textContent = isCompleted ? '↺ Mark as Pending' : '✓ Mark as Complete';
      btnToggle.onclick = async () => {
        await this.toggleTaskStatus(item.id);
        const refreshed = this.items.find(i => i.id === item.id);
        if (refreshed) {
          toggleText.textContent = refreshed.status === 'completed' ? '↺ Mark as Pending' : '✓ Mark as Complete';
        }
      };
    }

    // AI Practice Button
    if (btnAiPractice) {
      const canPractice = this.isStudyReadyItem(item);
      if (canPractice) {
        btnAiPractice.style.display = 'inline-flex';
        btnAiPractice.onclick = () => {
          modal.classList.remove('open');
          this.openAiPracticeModal(item.id);
        };
      } else {
        btnAiPractice.style.display = 'none';
      }
    }

    // Contact Teacher Button
    if (btnContactTeacher) {
      btnContactTeacher.onclick = () => {
        modal.classList.remove('open');
        this.openTeacherModalWithContext({
          child: item.childId,
          course: item.course,
          teacher: item.teacher,
          taskTitle: item.title,
          reason: item.isMissing ? 'missing_work' : (item.actionRequired ? 'test_absence' : 'custom')
        });
      };
    }

    modal.classList.add('open');
  }

  // ==========================================================================
  // TEACHER DIRECTORY & ABSENCE EMAILER
  // ==========================================================================
  openTeacherModalWithContext(context = {}) {
    const modal = document.getElementById('modal-teacher-contact');
    if (!modal) return;

    const studentSelect = document.getElementById('teacher-select-student');
    const templateSelect = document.getElementById('teacher-select-template');

    // Default or preselected student
    const childId = context.child || (studentSelect ? studentSelect.value : 'josie');
    if (studentSelect) studentSelect.value = childId;

    // Set template if context indicates
    if (context.reason === 'missing_work') {
      if (templateSelect) templateSelect.value = 'test_absence';
    } else if (context.course && context.course.toLowerCase().includes('chem')) {
      if (templateSelect) templateSelect.value = 'safety_lab';
    } else if (context.template && templateSelect) {
      templateSelect.value = context.template;
    }

    this.populateTeacherDropdown(childId, context.teacher || context.course);
    this.updateTeacherDraft(context);

    modal.classList.add('open');
  }

  populateTeacherDropdown(studentId, preferredMatch = null) {
    const select = document.getElementById('teacher-select-teacher');
    if (!select) return;

    let list = this.teachers.filter(t => t.studentId === studentId);
    if (list.length === 0) list = this.teachers;

    select.innerHTML = list.map(t => {
      const isSelected = preferredMatch && (
        t.name.toLowerCase().includes(preferredMatch.toLowerCase()) ||
        t.course.toLowerCase().includes(preferredMatch.toLowerCase()) ||
        t.section.toLowerCase().includes(preferredMatch.toLowerCase())
      );
      return `<option value="${t.id}" ${isSelected ? 'selected' : ''}>${this.escapeHtml(t.name)} — ${this.escapeHtml(t.course)} (${this.escapeHtml(t.room)})</option>`;
    }).join('');
  }

  updateTeacherDraft(context = {}) {
    const studentSelect = document.getElementById('teacher-select-student');
    const teacherSelect = document.getElementById('teacher-select-teacher');
    const templateSelect = document.getElementById('teacher-select-template');
    const cardInfo = document.getElementById('teacher-card-info');
    const subjectInput = document.getElementById('teacher-email-subject');
    const bodyTextarea = document.getElementById('teacher-email-body');
    const mailtoBtn = document.getElementById('btn-launch-mailto');

    if (!teacherSelect || !templateSelect || !studentSelect) return;

    const studentId = studentSelect.value;
    const teacherId = teacherSelect.value;
    const templateKey = templateSelect.value;

    const teacher = this.teachers.find(t => t.id === teacherId) || this.teachers[0];
    const studentName = studentId === 'simon' ? 'Simon CairnsHall' : 'Josie CairnsHall';
    const studentGrade = studentId === 'simon' ? 'Grade 9' : 'Grade 11';
    const taskName = context.taskTitle || 'Academic Deliverable';

    if (cardInfo && teacher) {
      cardInfo.innerHTML = `
        <div class="teacher-info-header">
          <div class="teacher-info-name">${this.escapeHtml(teacher.name)}</div>
          <div class="teacher-info-badges">
            <span class="teacher-pill">📍 ${this.escapeHtml(teacher.room)}</span>
            <span class="teacher-pill">Section: ${this.escapeHtml(teacher.section)}</span>
          </div>
        </div>
        <div style="font-size: 0.82rem; color: #94a3b8; margin-bottom: 0.5rem;">
          <strong>Role:</strong> ${this.escapeHtml(teacher.role)} • <strong>Email:</strong> <a href="mailto:${teacher.email}" style="color: var(--accent-cyan); text-decoration: none;">${this.escapeHtml(teacher.email)}</a>
        </div>
        ${teacher.protocol ? `
          <div class="teacher-protocol-box">
            <strong>Absence & Course Policy:</strong> ${this.escapeHtml(teacher.protocol)}
          </div>
        ` : ''}
      `;
    }

    if (!teacher) return;

    let subject = '';
    let body = '';

    switch (templateKey) {
      case 'test_absence':
        subject = `Absence Notice & Assessment Makeup: ${studentName} - ${teacher.course} (${teacher.section})`;
        body = `Dear ${teacher.name},

I am writing to notify you that ${studentName} (${studentGrade}) is unexpectedly absent today due to illness and will miss ${teacher.course} in ${teacher.room}.

In accordance with your course policy regarding missed assessments, we wanted to contact you directly as early as possible.

Could you please let us know when ${studentName} can arrange to make up any missed assessment, or if there are materials on Google Classroom / BrightSpace to complete at home?

Thank you very much for your understanding and guidance,

Sincerely,
Jason Cairns-Hall (Parent)
jasonwshall@gmail.com`;
        break;

      case 'medical_sick':
        subject = `Medical Absence Notification: ${studentName} - ${teacher.course}`;
        body = `Dear ${teacher.name},

Please be advised that ${studentName} will be absent from school today due to illness.

We will monitor Google Classroom for today's lesson notes and deliverables for ${teacher.course} in ${teacher.room}. If there are specific tasks you recommend reviewing before returning, please let us know.

Warm regards,
Jason Cairns-Hall (Parent)
jasonwshall@gmail.com`;
        break;

      case 'safety_lab':
        subject = `Chemistry Safety Passport & Lab Inquiry: ${studentName} - ${teacher.course}`;
        body = `Dear ${teacher.name},

We are following up regarding the Safety Passport requirements for ${teacher.course} (${teacher.section}).

${studentName} has completed the safety modules on BrightSpace (course code SCH3U-b-2627Sem1-SSP) and we have reviewed and signed the physical Laboratory Safety Agreement form.

Could you please confirm if all prerequisites have been received and verified for upcoming laboratory sessions in ${teacher.room}?

Thank you for fostering such a safe and rigorous lab environment,

Sincerely,
Jason Cairns-Hall (Parent)
jasonwshall@gmail.com`;
        break;

      case 'french_inquiry':
        subject = `Programme d'immersion française - Suivi académique : ${studentName}`;
        body = `Bonjour ${teacher.name},

Je vous écris concernant les progrès académiques de ${studentName} en immersion française (${teacher.course}, ${teacher.section}).

Nous souhaitons nous assurer que ${studentName} dispose de toutes les ressources nécessaires pour réussir les travaux et évaluations dans la ${teacher.room}. Y a-t-il des points particuliers ou des lectures en français que vous recommandez pour renforcer le vocabulaire à la maison ?

Merci beaucoup pour votre dévouement auprès de nos jeunes,

Cordialement,
Jason Cairns-Hall (Parent)
jasonwshall@gmail.com`;
        break;

      case 'custom':
      default:
        subject = `Academic Inquiry: ${studentName} - ${teacher.course} (${teacher.section})`;
        body = `Dear ${teacher.name},

I hope you are having a wonderful week.

I am contacting you regarding ${studentName} in ${teacher.course} (${teacher.section}) in ${teacher.room}.

[Please type your question or note here regarding ${taskName}]

Thank you very much for your time and assistance,

Warm regards,
Jason Cairns-Hall (Parent)
jasonwshall@gmail.com`;
        break;
    }

    if (subjectInput) subjectInput.value = subject;
    if (bodyTextarea) bodyTextarea.value = body;

    if (mailtoBtn) {
      mailtoBtn.href = `mailto:${teacher.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    }
  }

  // ==========================================================================
  // SUNDAY NIGHT REFRIGERATOR SHEET (INK-FRIENDLY 1-PAGE PRINTABLE)
  // ==========================================================================
  renderFridgeSheet() {
    const targetModal = document.getElementById('fridge-sheet-render-target');
    const targetPrint = document.getElementById('fridge-print-container');
    if (!targetModal && !targetPrint) return;

    const simonPending = this.items.filter(i => i.childId === 'simon' && i.status === 'pending');
    const josiePending = this.items.filter(i => i.childId === 'josie' && i.status === 'pending');
    const tests = this.items.filter(i => (i.type === 'test_quiz' || i.type === 'lab') && i.status === 'pending');
    const missing = this.items.filter(i => (i.isMissing || i.type === 'missing_work') && i.status === 'pending');

    const today = new Date();
    const dateFormatted = today.toLocaleDateString('en-CA', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

    const missingHtml = missing.length > 0 ? `
      <div class="fridge-tests-box" style="border-color: #ef4444; background: #fef2f2; margin-bottom: 1rem;">
        <div class="fridge-tests-header" style="color: #b91c1c;">🚨 CRITICAL ATTENTION: GOOGLE CLASSROOM MISSING WORK</div>
        <div style="font-size: 0.8rem; color: #1e293b;">
          ${missing.map(m => `<div><strong>${this.escapeHtml(m.childName)} (${this.escapeHtml(m.course)})</strong>: ${this.escapeHtml(m.title)} — Due ${this.escapeHtml(m.dueText)}</div>`).join('')}
        </div>
      </div>
    ` : '';

    const simonTasksHtml = simonPending.length > 0 ? simonPending.map(item => `
      <div class="fridge-task-item">
        <div class="fridge-task-checkbox"></div>
        <div style="flex-grow: 1;">
          <span class="fridge-task-title">${item.isFrenchImmersion ? '🇫🇷 ' : ''}${this.escapeHtml(item.title)}</span>
          <span style="font-size: 0.72rem; color: #64748b;"> (${this.escapeHtml(item.course)}${item.room ? ` • ${this.escapeHtml(item.room)}` : ''})</span>
        </div>
        <span class="fridge-task-due">${this.escapeHtml(item.dueText)}</span>
      </div>
    `).join('') : '<div style="font-size: 0.8rem; color: #64748b; padding: 0.5rem 0;">All caught up! No pending assignments this week.</div>';

    const josieTasksHtml = josiePending.length > 0 ? josiePending.map(item => `
      <div class="fridge-task-item">
        <div class="fridge-task-checkbox"></div>
        <div style="flex-grow: 1;">
          <span class="fridge-task-title">${item.isFrenchImmersion ? '🇫🇷 ' : ''}${this.escapeHtml(item.title)}</span>
          <span style="font-size: 0.72rem; color: #64748b;"> (${this.escapeHtml(item.course)}${item.room ? ` • ${this.escapeHtml(item.room)}` : ''})</span>
        </div>
        <span class="fridge-task-due">${this.escapeHtml(item.dueText)}</span>
      </div>
    `).join('') : '<div style="font-size: 0.8rem; color: #64748b; padding: 0.5rem 0;">All caught up! No pending assignments this week.</div>';

    const testsHtml = tests.length > 0 ? tests.map(t => `
      <div style="display: flex; justify-content: space-between; font-size: 0.8rem; padding: 0.25rem 0; border-bottom: 1px dashed #fca5a5;">
        <span><strong>${this.escapeHtml(t.childName)}</strong>: ${this.escapeHtml(t.course)} — ${this.escapeHtml(t.title)}</span>
        <span style="font-weight: 700; color: #991b1b;">${this.escapeHtml(t.dueText)} (${this.escapeHtml(t.room || t.teacher)})</span>
      </div>
    `).join('') : '<div style="font-size: 0.78rem; color: #7f1d1d;">No major tests scheduled this week.</div>';

    const htmlContent = `
      <div class="fridge-paper-header">
        <div class="fridge-header-left">
          <h2>ERIN DISTRICT HIGH SCHOOL</h2>
          <p>Weekly Family Academic Briefing • Sunday Night Refrigerator Sheet</p>
        </div>
        <div class="fridge-header-right">
          <div><strong>Week of:</strong> ${dateFormatted}</div>
          <div>Simon (Grade 9 FI) & Josie (Grade 11 FI)</div>
        </div>
      </div>

      ${missingHtml}

      <div class="fridge-columns">
        <div class="fridge-col simon">
          <div class="fridge-col-header">
            <div class="fridge-col-title">🎒 Simon (Grade 9)</div>
            <span class="legend-badge legend-simon" style="background: #dbeafe; color: #1e40af; border: 1px solid #bfdbfe;">${simonPending.length} Deliverables</span>
          </div>
          <div class="fridge-tasks-list">
            ${simonTasksHtml}
          </div>
          <div style="margin-top: 0.75rem; padding: 0.5rem; background: #eff6ff; border-radius: 4px; font-size: 0.72rem; color: #1e40af;">
            <strong>Simon's Reminders:</strong> Bring pencil, eraser & binder to Salle 254 (Mlle Sukhdeo). Shop safety compliance in Rm 112 (Mr. Filion).
          </div>
        </div>

        <div class="fridge-col josie">
          <div class="fridge-col-header">
            <div class="fridge-col-title">🔬 Josie (Grade 11)</div>
            <span class="legend-badge legend-josie" style="background: #ede9fe; color: #5b21b6; border: 1px solid #ddd6fe;">${josiePending.length} Deliverables</span>
          </div>
          <div class="fridge-tasks-list">
            ${josieTasksHtml}
          </div>
          <div style="margin-top: 0.75rem; padding: 0.5rem; background: #f5f3ff; border-radius: 4px; font-size: 0.72rem; color: #5b21b6;">
            <strong>Josie's Reminders:</strong> BrightSpace Safety Passport code <code>SCH3U-b-2627Sem1-SSP</code>. Test absence requires direct email to Mrs. Valade.
          </div>
        </div>
      </div>

      <div class="fridge-tests-box">
        <div class="fridge-tests-header">🎯 Major Assessments, Tests & Lab Deadlines</div>
        ${testsHtml}
      </div>

      <div class="fridge-signature-row">
        <div class="fridge-sig-box">
          <strong>Monday Check-in:</strong><br>
          [ ] Materials & weekly agenda reviewed
        </div>
        <div class="fridge-sig-box">
          <strong>Wednesday Mid-week:</strong><br>
          [ ] Quizzes prepped & homework on track
        </div>
        <div class="fridge-sig-box">
          <strong>Parent Verification:</strong><br>
          Signature: __________________________
        </div>
      </div>
    `;

    if (targetModal) targetModal.innerHTML = htmlContent;
    if (targetPrint) targetPrint.innerHTML = htmlContent;
  }
}

// Initialize on DOM load
window.addEventListener('DOMContentLoaded', () => {
  window.app = new SchoolHubApp();
});
