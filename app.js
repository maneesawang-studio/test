const DAY = 86400000;
let dateToday = new Date();
const DEMO_TODAY = [
  dateToday.getFullYear(),
  String(dateToday.getMonth() + 1).padStart(2, '0'),
  String(dateToday.getDate()).padStart(2, '0')
].join('-');
const t = (key, values) => window.deadlineTranslate(key, values);
const seedTasks = [
  { id: 'studio-invoice', title: 'Approve Studio Invoice', subtitle: 'Release the final payment for the Northstar identity refresh', date: '2026-12-02', category: 'Finance', followUp: '2026-12-12', completed: false },
  { id: 'partner-demo', title: 'Rehearse Partner Demo', subtitle: 'Check the new onboarding flow with the Atlas partner account', date: '2026-12-05', time: '16:30', category: 'Product', completed: false },
  { id: 'accessibility-review', title: 'Review Accessibility Fixes', subtitle: 'Verify keyboard and screen-reader updates on checkout', date: '2026-12-07', category: 'Engineering', followUp: '2026-12-09', completed: false },
  { id: 'campaign-brief', title: 'Share Winter Campaign Brief', subtitle: 'Send the approved creative direction to the media team', date: '2026-12-10', time: '10:00', category: 'Marketing', completed: false },
  { id: 'release-handoff', title: 'Send Release Handoff', subtitle: 'Share build notes and known issues with the support team', date: '2026-12-03', category: 'Operations', completed: true },
  { id: 'analytics-renewal', title: 'Renew Analytics Contract', subtitle: 'Confirm the updated data-retention terms with Metricly', date: '2026-12-04', category: 'Finance', completed: true },
  { id: 'checkout-usability', title: 'Complete Checkout Usability Test', subtitle: 'Record findings from five moderated customer sessions', date: '2026-12-01', category: 'Research', completed: true }
];

let tasks;
let shouldPersistInitialTasks = false;
try {
  const saved = localStorage.getItem('deadline-tasks');
  shouldPersistInitialTasks = saved === null;
  tasks = saved ? JSON.parse(saved) : seedTasks;
  if (!Array.isArray(tasks)) tasks = seedTasks;
  tasks = tasks.map(({ notes, ...task }) => task);
} catch (error) {
  console.error('Could not load saved deadlines:', error);
  tasks = seedTasks;
}

let selectedStatus = 'active';
let selectedFilter = 'all';
let selectedTaskId = null;
let editTaskId = null;
let taskIndex = new Map();
let lastTimingKeys = new Map();
let calendarMonth = new Date(dateToday.getFullYear(), dateToday.getMonth(), 1);
let selectedCalendarDate = DEMO_TODAY;
let pageScrollLocked = false;
let savedScrollY = 0;
let sheetTouchStart = null;
let sheetDismissTimer = null;

function setTheme(theme) {
  const isDark = theme === 'dark';
  document.documentElement.dataset.theme = theme;
  document.getElementById('themeColor').setAttribute('content', isDark ? '#040404' : '#FFFFFF');
  const menuButton = document.getElementById('menuButton');
  menuButton.setAttribute('aria-label', t('openSettings'));
  menuButton.setAttribute('aria-pressed', String(isDark));
  localStorage.setItem('deadline-theme', theme);
}

const savedTheme = localStorage.getItem('deadline-theme');
const preferredTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
setTheme(savedTheme || preferredTheme);

const taskList = document.getElementById('taskList');
const calendarView = document.getElementById('calendarView');
const calendarDays = document.getElementById('calendarDays');
const calendarTasks = document.getElementById('calendarTasks');
const calendarMonthLabel = document.getElementById('calendarMonth');
const calendarMonthSummary = document.getElementById('calendarMonthSummary');
const calendarSelectedDateLabel = document.getElementById('calendarSelectedDate');
const dateButton = document.getElementById('dateButton');
const filters = document.querySelector('.filters');
const taskCardTemplate = document.getElementById('taskCardTemplate');
const detailSheetTemplate = document.getElementById('detailSheetTemplate');
const actionConfirmTemplate = document.getElementById('actionConfirmTemplate');
const formOverlay = document.getElementById('formOverlay');
const detailOverlay = document.getElementById('detailOverlay');
const taskForm = document.getElementById('taskForm');
const formTitle = document.getElementById('formTitle');
const toast = document.getElementById('toast');

function dateLabel(date, options) {
  const locale = window.deadlineLanguage() === 'th' ? 'th-TH' : 'en-GB';
  return new Intl.DateTimeFormat(locale, options).format(new Date(date + 'T12:00:00'));
}

function dateKey(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0')
  ].join('-');
}

function dayDifference(date, now = new Date()) {
  const [year, month, day] = date.split('-').map(Number);
  const targetDay = new Date(year, month - 1, day);
  const currentDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((targetDay - currentDay) / DAY);
}

function deadlineDate(task) {
  const [year, month, day] = task.date.split('-').map(Number);
  if (!task.time) return new Date(year, month - 1, day, 23, 59, 59, 999);
  const [hours, minutes] = task.time.split(':').map(Number);
  return new Date(year, month - 1, day, hours, minutes);
}

function countdownText(milliseconds) {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const hours = String(Math.floor(seconds / 3600)).padStart(2, '0');
  const minutes = String(Math.floor((seconds % 3600) / 60)).padStart(2, '0');
  const remainingSeconds = String(seconds % 60).padStart(2, '0');
  return hours + ':' + minutes + ':' + remainingSeconds;
}

function deadlineTiming(task, now = new Date()) {
  const delta = dayDifference(task.date, now);
  const remaining = deadlineDate(task).getTime() - now.getTime();
  if (remaining <= 0) {
    return { state: 'overdue', delta, remaining, overdueDays: Math.max(1, Math.ceil(-remaining / DAY)) };
  }
  if (remaining < DAY) return { state: 'countdown', delta, remaining };
  return { state: delta === 0 ? 'today' : 'days', delta, remaining };
}

function timingRenderKey(task, timing) {
  if (task.completed) return 'completed';
  if (timing.state === 'overdue') return 'overdue:' + timing.overdueDays;
  if (timing.state === 'days') return 'days:' + timing.delta;
  return timing.state;
}

function saveTasks() {
  try {
    localStorage.setItem('deadline-tasks', JSON.stringify(tasks));
  } catch (error) {
    console.error('Could not save deadlines:', error);
    showToast(t('couldNotSave'));
  }
}

function metadataParts(task) {
  return [
    task.date ? t('due') + ' ' + dateLabel(task.date, { day: '2-digit', month: 'short', year: 'numeric' }) : '',
    task.time || '',
    task.category || '',
    task.followUp ? t('followUp') + ' ' + dateLabel(task.followUp, { day: '2-digit', month: 'short', year: 'numeric' }) : ''
  ].filter(Boolean);
}

function renderMetadata(target, task) {
  target.replaceChildren();
  metadataParts(task).forEach((value, index) => {
    const item = document.createElement('span');
    item.className = 'meta-item';
    if (index > 0) {
      const separator = document.createElement('span');
      separator.className = 'meta-dot';
      separator.textContent = '•';
      item.append(separator);
    }
    item.append(document.createTextNode(value));
    target.append(item);
  });
}

function renderIndicator(card, task, now = new Date()) {
  const indicator = card.querySelector('.task-indicator');
  const label = indicator.querySelector('.indicator-label');
  const value = indicator.querySelector('.indicator-value');

  card.classList.remove('completed', 'is-urgent', 'overdue', 'today');
  if (task.completed) {
    card.classList.add('completed');
    label.hidden = true;
    value.textContent = t('completed').toLocaleUpperCase(window.deadlineLanguage() === 'th' ? 'th-TH' : 'en-US');
    return;
  }

  label.hidden = false;
  const timing = deadlineTiming(task, now);
  card.classList.toggle('is-urgent', timing.delta <= 3);
  if (timing.state === 'overdue') {
    card.classList.add('overdue');
    const days = String(timing.overdueDays).padStart(2, '0');
    label.textContent = t('overdueBy', { days });
    value.textContent = '-' + days;
    indicator.append(label, value);
    return;
  }

  if (timing.state === 'countdown') {
    label.textContent = t('timeLeft');
    value.textContent = countdownText(timing.remaining);
    indicator.append(value, label);
    return;
  }

  if (timing.state === 'today') {
    card.classList.add('today');
    label.textContent = t('dueToday');
    value.textContent = t('today').toLocaleUpperCase(window.deadlineLanguage() === 'th' ? 'th-TH' : 'en-US');
  } else {
    value.textContent = String(timing.delta).padStart(2, '0');
    label.textContent = t(timing.delta === 1 ? 'dayLeft' : 'daysLeft');
  }
  indicator.append(value, label);
}

function renderTaskCard(task, now) {
  const card = taskCardTemplate.content.firstElementChild.cloneNode(true);
  card.dataset.task = task.id;
  card.setAttribute('aria-label', task.title);
  const taskMenu = card.querySelector('.task-menu');
  taskMenu.dataset.menu = task.id;
  taskMenu.setAttribute('aria-label', t('taskOptions'));
  renderIndicator(card, task, now);

  card.querySelector('.task-title').textContent = task.title;
  const description = card.querySelector('.task-description');
  description.textContent = task.subtitle || '';
  description.hidden = !task.subtitle;
  renderMetadata(card.querySelector('.task-meta'), task);
  return card;
}

function render() {
  taskIndex = new Map(tasks.map(task => [task.id, task]));
  lastTimingKeys = new Map();
  const now = new Date();
  const query = document.getElementById('searchInput').value.trim().toLowerCase();
  const filtered = tasks.filter(task => task.completed === (selectedStatus === 'completed'))
    .filter(task => !query || [task.title, task.subtitle, task.category].join(' ').toLowerCase().includes(query))
    .filter(task => selectedFilter !== 'soon' || task.completed || dayDifference(task.date) <= 3)
    .sort((a, b) => a.date.localeCompare(b.date));

  if (!filtered.length) {
    const emptyState = document.createElement('div');
    emptyState.className = 'empty-state';
    emptyState.textContent = t('noDeadlinesFound');
    taskList.replaceChildren(emptyState);
  } else {
    const cards = document.createDocumentFragment();
    filtered.forEach(task => {
      const timing = task.completed ? null : deadlineTiming(task, now);
      cards.append(renderTaskCard(task, now));
      lastTimingKeys.set(task.id, timingRenderKey(task, timing));
    });
    taskList.replaceChildren(cards);
  }

  if (!calendarView.hidden) renderCalendar();
}

function renderCalendar() {
  const locale = window.deadlineLanguage() === 'th' ? 'th-TH' : 'en-US';
  calendarMonthLabel.textContent = calendarMonth.toLocaleDateString(locale, { month: 'long', year: 'numeric' });
  const monthPrefix = dateKey(calendarMonth).slice(0, 7);
  const monthTaskCount = tasks.filter(task => task.date && task.date.startsWith(monthPrefix)).length;
  calendarMonthSummary.textContent = monthTaskCount + ' ' + t(monthTaskCount === 1 ? 'deadline' : 'deadlines') + ' ' + t('thisMonth');

  const firstDay = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1);
  const daysInMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 0).getDate();
  const leadingDays = (firstDay.getDay() + 6) % 7;
  const totalCells = Math.ceil((leadingDays + daysInMonth) / 7) * 7;
  const deadlinesByDate = new Map();
  tasks.forEach(task => {
    if (!deadlinesByDate.has(task.date)) deadlinesByDate.set(task.date, []);
    deadlinesByDate.get(task.date).push(task);
  });

  const cells = document.createDocumentFragment();
  for (let index = 0; index < totalCells; index++) {
    const day = index - leadingDays + 1;
    if (day < 1 || day > daysInMonth) {
      const emptyCell = document.createElement('div');
      emptyCell.className = 'calendar-day calendar-day-empty';
      emptyCell.setAttribute('aria-hidden', 'true');
      cells.append(emptyCell);
      continue;
    }

    const date = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), day);
    const key = dateKey(date);
    const dayTasks = deadlinesByDate.get(key) || [];
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'calendar-day';
    if (key === dateKey(dateToday)) button.classList.add('is-today');
    button.dataset.date = key;
    button.setAttribute('aria-pressed', String(key === selectedCalendarDate));
    const spokenDate = date.toLocaleDateString(locale, {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    });
    button.setAttribute('aria-label', spokenDate + ', ' + dayTasks.length + ' ' + t(dayTasks.length === 1 ? 'deadline' : 'deadlines'));

    const number = document.createElement('span');
    number.className = 'calendar-day-number';
    number.textContent = String(day);
    button.append(number);

    if (dayTasks.length) {
      const markers = document.createElement('span');
      markers.className = 'calendar-markers';
      markers.setAttribute('aria-hidden', 'true');
      dayTasks.slice(0, 3).forEach(task => {
        const marker = document.createElement('span');
        marker.className = 'calendar-marker' + (task.completed ? ' completed' : '');
        markers.append(marker);
      });
      if (dayTasks.length > 3) {
        const more = document.createElement('span');
        more.className = 'calendar-more';
        more.textContent = '+' + (dayTasks.length - 3);
        markers.append(more);
      }
      button.append(markers);

      const events = document.createElement('span');
      events.className = 'calendar-events';
      events.setAttribute('aria-hidden', 'true');
      dayTasks.slice(0, 2).forEach(task => {
        const event = document.createElement('span');
        event.className = 'calendar-event' + (task.completed ? ' completed' : '');
        event.textContent = task.title;
        events.append(event);
      });
      button.append(events);
    }
    cells.append(button);
  }
  calendarDays.replaceChildren(cells);

  calendarSelectedDateLabel.textContent = new Date(selectedCalendarDate + 'T12:00:00')
    .toLocaleDateString(locale, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  const selectedTasks = deadlinesByDate.get(selectedCalendarDate) || [];
  if (!selectedTasks.length) {
    const emptyState = document.createElement('div');
    emptyState.className = 'empty-state';
    emptyState.textContent = t('noDeadlinesOnDate');
    calendarTasks.replaceChildren(emptyState);
    return;
  }

  const cards = document.createDocumentFragment();
  selectedTasks.forEach(task => cards.append(renderTaskCard(task)));
  calendarTasks.replaceChildren(cards);
}

function lockPageScroll() {
  if (pageScrollLocked) return;

  pageScrollLocked = true;
  savedScrollY = window.scrollY;
  document.body.style.position = 'fixed';
  document.body.style.top = '-' + savedScrollY + 'px';
  document.body.style.left = '0';
  document.body.style.width = document.documentElement.clientWidth + 'px';
  document.body.style.overflow = 'hidden';
}

function unlockPageScroll() {
  if (!pageScrollLocked) return;

  pageScrollLocked = false;
  document.body.style.position = '';
  document.body.style.top = '';
  document.body.style.left = '';
  document.body.style.width = '';
  document.body.style.overflow = '';
  window.scrollTo(0, savedScrollY);
}

function setCalendarView(isOpen) {
  taskList.hidden = isOpen;
  calendarView.hidden = !isOpen;
  filters.hidden = isOpen;
  dateButton.setAttribute('aria-pressed', String(isOpen));
  dateButton.setAttribute('aria-label', t(isOpen ? 'showDeadlineList' : 'showMonthlyCalendar'));
  dateButton.querySelector('use').setAttribute('href', 'icons/icons.svg#' + (isOpen ? 'icon-list' : 'icon-calendar'));
  if (isOpen) renderCalendar();
}

function openOverlay(overlay) {
  overlay.classList.add('open');
  overlay.setAttribute('aria-hidden', 'false');
  lockPageScroll();
}

function closeOverlays() {
  if (sheetDismissTimer) {
    window.clearTimeout(sheetDismissTimer);
    sheetDismissTimer = null;
  }
  [formOverlay, detailOverlay].forEach(overlay => {
    overlay.classList.remove('open');
    overlay.setAttribute('aria-hidden', 'true');
    overlay.querySelectorAll('.sheet').forEach(sheet => {
      sheet.classList.remove('is-sheet-dragging');
      sheet.style.transform = '';
      sheet.style.transition = '';
    });
  });
  sheetTouchStart = null;
  unlockPageScroll();
  editTaskId = null;
}

function handleSheetTouchStart(event) {
  if (!window.matchMedia('(max-width: 879px)').matches || event.touches.length !== 1) return;
  const sheet = event.target.closest('.sheet');
  if (!sheet) return;
  const scrollContainer = event.target.closest('#detailContent') || sheet;
  const touch = event.touches[0];
  sheetTouchStart = {
    sheet,
    x: touch.clientX,
    y: touch.clientY,
    scrollTop: scrollContainer.scrollTop
  };
}

function handleSheetTouchMove(event) {
  if (!sheetTouchStart || event.touches.length !== 1) return;
  const touch = event.touches[0];
  const deltaY = touch.clientY - sheetTouchStart.y;
  const deltaX = touch.clientX - sheetTouchStart.x;

  if (sheetTouchStart.scrollTop > 0 || deltaY <= 0 || deltaY <= Math.abs(deltaX) * 1.3) {
    if (sheetTouchStart.sheet.classList.contains('is-sheet-dragging')) {
      sheetTouchStart.sheet.classList.remove('is-sheet-dragging');
      sheetTouchStart.sheet.style.transform = '';
    }
    return;
  }

  if (event.cancelable) event.preventDefault();
  const distance = Math.min(deltaY, 220);
  sheetTouchStart.sheet.classList.add('is-sheet-dragging');
  sheetTouchStart.sheet.style.transform = `translateY(${distance}px)`;
}

function handleSheetTouchEnd(event) {
  if (!sheetTouchStart) return;
  const touch = event.changedTouches[0];
  const deltaY = touch.clientY - sheetTouchStart.y;
  const deltaX = touch.clientX - sheetTouchStart.x;
  const shouldDismiss = sheetTouchStart.scrollTop <= 0
    && deltaY > 100
    && deltaY > Math.abs(deltaX) * 1.3;
  const sheet = sheetTouchStart.sheet;
  sheetTouchStart = null;
  if (shouldDismiss) {
    sheet.classList.remove('is-sheet-dragging');
    sheet.style.transition = 'transform .18s ease';
    sheet.style.transform = 'translateY(100%)';
    sheetDismissTimer = window.setTimeout(closeOverlays, 180);
  } else {
    sheet.classList.remove('is-sheet-dragging');
    sheet.style.transition = 'transform .18s ease';
    sheet.style.transform = '';
    window.setTimeout(() => {
      sheet.style.transition = '';
    }, 180);
  }
}

function handleSheetTouchCancel() {
  if (!sheetTouchStart) return;
  const sheet = sheetTouchStart.sheet;
  sheetTouchStart = null;
  sheet.classList.remove('is-sheet-dragging');
  sheet.style.transition = 'transform .18s ease';
  sheet.style.transform = '';
  window.setTimeout(() => {
    sheet.style.transition = '';
  }, 180);
}

function openForm(task) {
  taskForm.reset();
  editTaskId = task ? task.id : null;
  formTitle.textContent = t(task ? 'editDeadline' : 'newDeadline');
  taskForm.elements.title.value = task ? task.title : '';
  taskForm.elements.subtitle.value = task ? task.subtitle || '' : '';
  taskForm.elements.date.value = task ? task.date : dateKey(new Date());
  taskForm.elements.followUp.value = task ? task.followUp || '' : '';
  taskForm.elements.time.value = task ? task.time || '' : '';
  taskForm.elements.category.value = task ? task.category || '' : '';
  if (detailOverlay.classList.contains('open')) closeOverlays();
  openOverlay(formOverlay);
  if (window.matchMedia('(max-width: 879px)').matches) {
    formTitle.focus({ preventScroll: true });
  } else {
    document.getElementById('taskName').focus({ preventScroll: true });
  }
}

function appendDetailRow(container, label, value) {
  const row = document.createElement('div');
  row.className = 'detail-row';
  const labelElement = document.createElement('span');
  labelElement.className = 'detail-label';
  labelElement.textContent = label;
  const valueElement = document.createElement('span');
  valueElement.className = 'detail-value';
  valueElement.textContent = value;
  row.append(labelElement, valueElement);
  container.append(row);
}

function updateDetailTiming(sheet, task, now = new Date()) {
  const timing = sheet.querySelector('.detail-timing');
  const statusElement = timing.querySelector('.detail-status');
  const count = timing.querySelector('.detail-count');
  timing.classList.toggle('is-completed', task.completed);
  statusElement.hidden = task.completed;
  count.hidden = false;

  if (task.completed) {
    statusElement.textContent = t('completed').toLocaleUpperCase(window.deadlineLanguage() === 'th' ? 'th-TH' : 'en-US');
    count.textContent = t('completed').toLocaleUpperCase(window.deadlineLanguage() === 'th' ? 'th-TH' : 'en-US');
    return;
  }

  const state = deadlineTiming(task, now);
  timing.classList.toggle('is-urgent', state.delta <= 3);
  timing.classList.toggle('is-count-first', state.state !== 'overdue');
  if (state.state === 'overdue') {
    const days = String(state.overdueDays).padStart(2, '0');
    statusElement.textContent = t('overdueBy', { days });
    count.textContent = '-' + days;
  } else if (state.state === 'countdown') {
    statusElement.textContent = t('timeLeft');
    count.textContent = countdownText(state.remaining);
  } else if (state.state === 'today') {
    statusElement.textContent = t('dueToday');
    count.textContent = t('today').toLocaleUpperCase(window.deadlineLanguage() === 'th' ? 'th-TH' : 'en-US');
  } else {
    statusElement.textContent = t(state.delta === 1 ? 'dayLeft' : 'daysLeft');
    count.textContent = String(state.delta).padStart(2, '0');
  }
}

function openDetails(task) {
  selectedTaskId = task.id;
  const sheet = detailSheetTemplate.content.firstElementChild.cloneNode(true);
  sheet.dataset.task = task.id;
  detailOverlay.replaceChildren(sheet);

  const primaryAction = sheet.querySelector('.pill-button.primary');
  sheet.querySelector('.close-button').setAttribute('aria-label', t('close'));
  sheet.querySelector('#detailActions').setAttribute('aria-label', t('deadlineActions'));
  sheet.querySelector('[data-action="edit"] span').textContent = t('edit');
  sheet.querySelector('[data-action="delete"] span').textContent = t('delete');
  updateDetailTiming(sheet, task);

  sheet.querySelector('.detail-title').textContent = task.title;
  const description = sheet.querySelector('.detail-description');
  description.textContent = task.subtitle || '';
  description.hidden = !task.subtitle;

  const rows = sheet.querySelector('.detail-rows');
  appendDetailRow(rows, t('dueDateLabel'), dateLabel(task.date, { day: '2-digit', month: 'short', year: 'numeric' }));
  if (task.category) appendDetailRow(rows, t('categoryLabel'), task.category);
  if (task.time) appendDetailRow(rows, t('dueTimeLabel'), task.time);
  if (task.followUp) appendDetailRow(rows, t('followUpDateLabel'), dateLabel(task.followUp, { day: '2-digit', month: 'short', year: 'numeric' }));

  primaryAction.dataset.action = task.completed ? 'restore' : 'complete';
  primaryAction.querySelector('[data-action-icon]').setAttribute('href', 'icons/icons.svg#' + (task.completed ? 'icon-rotate-ccw' : 'icon-check'));
  primaryAction.querySelector('span').textContent = t(task.completed ? 'restoreDeadline' : 'markCompleted');

  openOverlay(detailOverlay);
}

function openActionConfirmation(task, action) {
  const isDelete = action === 'delete';
  const confirmation = actionConfirmTemplate.content.firstElementChild.cloneNode(true);
  confirmation.querySelector('.close-button').setAttribute('aria-label', t('closeConfirmation'));
  confirmation.querySelector('.confirm-actions [data-action="cancel-confirmation"]').textContent = t('cancel');
  confirmation.querySelector('[data-confirm-heading]').textContent = t(isDelete ? 'deleteDeadlineQuestion' : 'markCompletedQuestion');
  confirmation.querySelector('[data-confirm-prefix]').textContent = t(isDelete ? 'deletePrefix' : 'markPrefix');
  confirmation.querySelector('[data-confirm-title]').textContent = task.title;
  confirmation.querySelector('[data-confirm-suffix]').textContent = isDelete ? '?' : t('completedSuffix');
  confirmation.querySelector('[data-confirm-warning]').textContent = isDelete
    ? t('cannotUndo')
    : t('canRestore');
  const confirmButton = confirmation.querySelector('[data-confirm-action]');
  confirmButton.dataset.action = isDelete ? 'confirm-delete' : 'confirm-complete';
  confirmButton.classList.toggle('confirm-delete', isDelete);
  confirmButton.classList.toggle('primary', !isDelete);
  confirmButton.querySelector('use').setAttribute('href', 'icons/icons.svg#' + (isDelete ? 'icon-trash' : 'icon-check'));
  confirmButton.querySelector('span').textContent = t(isDelete ? 'delete' : 'confirm');
  detailOverlay.replaceChildren(confirmation);
  confirmation.querySelector('.confirm-actions [data-action="cancel-confirmation"]').focus({ preventScroll: true });
  openOverlay(detailOverlay);
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  window.setTimeout(() => toast.classList.remove('show'), 2200);
}

document.getElementById('currentDate').textContent = dateToday.toLocaleDateString(window.deadlineLanguage() === 'th' ? 'th-TH' : 'en-US', {
  weekday: 'long',
  month: 'short',
  day: 'numeric'
});

function updateCountdowns() {
  const now = new Date();
  document.querySelectorAll('.task-card[data-task]').forEach(card => {
    const task = taskIndex.get(card.dataset.task);
    if (!task || task.completed) return;
    const timing = deadlineTiming(task, now);
    const key = timingRenderKey(task, timing);
    if (timing.state === 'countdown' || key !== lastTimingKeys.get(task.id)) {
      renderIndicator(card, task, now);
      lastTimingKeys.set(task.id, key);
    }
  });

  const detailSheet = detailOverlay.querySelector('.detail-sheet[data-task]');
  if (detailSheet) {
    const task = taskIndex.get(detailSheet.dataset.task);
    if (task) updateDetailTiming(detailSheet, task, now);
  }

  if (dateKey(dateToday) !== dateKey(now)) {
    const previousDate = dateKey(dateToday);
    dateToday = now;
    document.getElementById('currentDate').textContent = dateToday.toLocaleDateString(window.deadlineLanguage() === 'th' ? 'th-TH' : 'en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric'
    });
    if (selectedCalendarDate === previousDate) selectedCalendarDate = dateKey(dateToday);
    render();
  }
}

document.querySelectorAll('.tab').forEach(button => button.addEventListener('click', () => {
  selectedStatus = button.dataset.status;
  document.querySelectorAll('.tab').forEach(tab => {
    const active = tab === button;
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-selected', String(active));
  });
  render();
}));

document.querySelectorAll('.filter').forEach(button => button.addEventListener('click', () => {
  selectedFilter = button.dataset.filter;
  document.querySelectorAll('.filter').forEach(filter => filter.classList.toggle('active', filter === button));
  render();
}));

document.getElementById('searchInput').addEventListener('input', render);
document.getElementById('addButton').addEventListener('click', () => openForm());
document.getElementById('menuButton').addEventListener('click', () => {
  window.location.href = 'settings.html?from=schedule';
});
dateButton.addEventListener('click', () => setCalendarView(calendarView.hidden));
document.getElementById('calendarPrevious').addEventListener('click', () => {
  calendarMonth.setMonth(calendarMonth.getMonth() - 1);
  selectedCalendarDate = dateKey(calendarMonth);
  renderCalendar();
});
document.getElementById('calendarNext').addEventListener('click', () => {
  calendarMonth.setMonth(calendarMonth.getMonth() + 1);
  selectedCalendarDate = dateKey(calendarMonth);
  renderCalendar();
});

calendarDays.addEventListener('click', event => {
  const day = event.target.closest('[data-date]');
  if (!day) return;
  selectedCalendarDate = day.dataset.date;
  renderCalendar();
});

function openTaskFromCard(event) {
  const menu = event.target.closest('[data-menu]');
  const card = event.target.closest('[data-task]');
  if (!card) return;
  const task = tasks.find(item => item.id === (menu ? menu.dataset.menu : card.dataset.task));
  if (task) openDetails(task);
}

function openTaskFromKeyboard(event) {
  if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('[data-task]')) {
    event.preventDefault();
    const task = tasks.find(item => item.id === event.target.dataset.task);
    if (task) openDetails(task);
  }
}

taskList.addEventListener('click', openTaskFromCard);
calendarTasks.addEventListener('click', openTaskFromCard);

taskList.addEventListener('keydown', openTaskFromKeyboard);
calendarTasks.addEventListener('keydown', openTaskFromKeyboard);

[formOverlay, detailOverlay].forEach(overlay => {
  overlay.addEventListener('click', event => {
    if (event.target === overlay || event.target.closest('[data-close]')) closeOverlays();
  });
  overlay.addEventListener('touchstart', handleSheetTouchStart, { passive: true });
  overlay.addEventListener('touchmove', handleSheetTouchMove, { passive: false });
  overlay.addEventListener('touchend', handleSheetTouchEnd, { passive: true });
  overlay.addEventListener('touchcancel', handleSheetTouchCancel, { passive: true });
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') closeOverlays();
});

taskForm.addEventListener('submit', event => {
  event.preventDefault();
  const values = new FormData(taskForm);
  const data = {
    title: String(values.get('title')).trim(),
    subtitle: String(values.get('subtitle')).trim(),
    date: String(values.get('date')),
    followUp: String(values.get('followUp')),
    time: String(values.get('time')),
    category: String(values.get('category')).trim()
  };
  if (!data.title || !data.date) return;

  const wasEditing = Boolean(editTaskId);
  if (wasEditing) {
    const existing = tasks.find(task => task.id === editTaskId);
    if (existing) Object.assign(existing, data);
  } else {
    const id = window.crypto && typeof window.crypto.randomUUID === 'function'
      ? window.crypto.randomUUID()
      : String(Date.now());
    tasks.push({ id, ...data, completed: false });
  }
  saveTasks();
  closeOverlays();
  render();
  showToast(t(wasEditing ? 'deadlineUpdated' : 'deadlineSaved'));
});

detailOverlay.addEventListener('click', event => {
  const action = event.target.closest('[data-action]')?.dataset.action;
  if (!action) return;
  const task = tasks.find(item => item.id === selectedTaskId);
  if (!task) return;

  if (action === 'edit') {
    openForm(task);
    return;
  }
  if (action === 'delete' || action === 'complete') {
    openActionConfirmation(task, action);
    return;
  }
  if (action === 'cancel-confirmation') {
    openDetails(task);
    return;
  }
  if (action === 'confirm-delete') {
    tasks = tasks.filter(item => item.id !== selectedTaskId);
    saveTasks();
    closeOverlays();
    render();
    showToast(t('deadlineDeleted'));
    return;
  }
  if (action === 'confirm-complete' || action === 'restore') {
    const restoring = action === 'restore';
    task.completed = !restoring;
    saveTasks();
    closeOverlays();
    selectedStatus = 'active';
    document.querySelector('[data-status="active"]').click();
    showToast(t(restoring ? 'deadlineRestored' : 'deadlineMarkedCompleted'));
    return;
  }
});

render();
if (shouldPersistInitialTasks) saveTasks();
window.setInterval(updateCountdowns, 1000);
