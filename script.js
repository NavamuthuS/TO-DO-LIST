// ============================================
// TO-DO LIST — app logic
// Tasks are stored in localStorage so they
// stay even after closing the browser tab.
// Each task can have an optional due date,
// and tasks are grouped by Month + Year.
// ============================================

const STORAGE_KEY = 'todo.tasks';

const taskList = document.getElementById('taskList');
const addForm = document.getElementById('addForm');
const taskInput = document.getElementById('taskInput');
const dateInput = document.getElementById('dateInput');
const filtersNav = document.getElementById('filters');
const emptyState = document.getElementById('emptyState');
const countLabel = document.getElementById('countLabel');
const clearCompletedBtn = document.getElementById('clearCompleted');
const todayDateEl = document.getElementById('todayDate');

let tasks = loadTasks();
let currentFilter = 'all';

// ---------- storage helpers ----------
function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (err) {
    console.error('Could not read saved tasks:', err);
    return [];
  }
}

function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (err) {
    console.error('Could not save tasks:', err);
  }
}

// ---------- date helpers ----------
function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function getMonthYearKey(dueDate) {
  if (!dueDate) return 'No date';
  const d = new Date(dueDate);
  return d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}

function getReminderBadge(dueDate, done) {
  if (!dueDate || done) return null;

  const today = startOfDay(new Date());
  const due = startOfDay(dueDate);
  const diffDays = Math.round((due - today) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) return { label: 'Overdue', type: 'overdue' };
  if (diffDays === 0) return { label: 'Today', type: 'today' };

  return {
    label: due.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
    type: 'upcoming',
  };
}

function isOverdue(task) {
  if (!task.dueDate || task.done) return false;
  return startOfDay(task.dueDate) < startOfDay(new Date());
}

// ---------- render ----------
function render() {
  taskList.innerHTML = '';

  const visibleTasks = tasks.filter((task) => {
    if (currentFilter === 'active') return !task.done;
    if (currentFilter === 'completed') return task.done;
    if (currentFilter === 'overdue') return isOverdue(task);
    return true;
  });

  // group tasks by Month + Year (tasks without a date go in "No date")
  const groups = {};
  visibleTasks.forEach((task) => {
    const key = getMonthYearKey(task.dueDate);
    if (!groups[key]) groups[key] = [];
    groups[key].push(task);
  });

  // sort group keys chronologically, "No date" goes last
  const sortedKeys = Object.keys(groups).sort((a, b) => {
    if (a === 'No date') return 1;
    if (b === 'No date') return -1;
    return new Date(groups[a][0].dueDate) - new Date(groups[b][0].dueDate);
  });

  sortedKeys.forEach((key) => {
    const groupWrap = document.createElement('div');
    groupWrap.className = 'month-group';

    const heading = document.createElement('p');
    heading.className = 'month-group__title';
    heading.textContent = key;
    groupWrap.appendChild(heading);

    const ul = document.createElement('ul');
    ul.className = 'task-items';

    groups[key].forEach((task) => {
      const li = document.createElement('li');
      li.className = `task${task.done ? ' is-done' : ''}`;
      li.dataset.id = task.id;

      const badge = getReminderBadge(task.dueDate, task.done);
      const badgeHtml = badge
        ? `<span class="task__badge task__badge--${badge.type}">${badge.label}</span>`
        : '';

      li.innerHTML = `
        <button class="task__check" aria-label="Toggle task done">
          <svg viewBox="0 0 24 24"><polyline points="4 13 9 18 20 6"></polyline></svg>
        </button>
        <span class="task__text"></span>
        ${badgeHtml}
        <button class="task__delete" aria-label="Delete task">&times;</button>
      `;

      // set text safely (avoids HTML injection from task names)
      li.querySelector('.task__text').textContent = task.text;

      ul.appendChild(li);
    });

    groupWrap.appendChild(ul);
    taskList.appendChild(groupWrap);
  });

  emptyState.classList.toggle('is-visible', visibleTasks.length === 0);

  const activeCount = tasks.filter((t) => !t.done).length;
  countLabel.textContent = `${activeCount} task${activeCount === 1 ? '' : 's'} left`;
}

// ---------- actions ----------
function addTask(text, dueDate) {
  const trimmed = text.trim();
  if (!trimmed) return;

  tasks.push({
    id: Date.now().toString(36) + Math.random().toString(36).slice(2),
    text: trimmed,
    done: false,
    dueDate: dueDate || null,
  });

  saveTasks();
  render();
}

function toggleTask(id) {
  const task = tasks.find((t) => t.id === id);
  if (task) task.done = !task.done;
  saveTasks();
  render();
}

function deleteTask(id) {
  tasks = tasks.filter((t) => t.id !== id);
  saveTasks();
  render();
}

function clearCompleted() {
  tasks = tasks.filter((t) => !t.done);
  saveTasks();
  render();
}

// ---------- events ----------
addForm.addEventListener('submit', (e) => {
  e.preventDefault();
  addTask(taskInput.value, dateInput.value);
  taskInput.value = '';
  dateInput.value = '';
  taskInput.focus();
});

taskList.addEventListener('click', (e) => {
  const li = e.target.closest('.task');
  if (!li) return;
  const id = li.dataset.id;

  if (e.target.closest('.task__check')) {
    toggleTask(id);
  } else if (e.target.closest('.task__delete')) {
    deleteTask(id);
  }
});

filtersNav.addEventListener('click', (e) => {
  const btn = e.target.closest('.filters__btn');
  if (!btn) return;

  currentFilter = btn.dataset.filter;

  filtersNav.querySelectorAll('.filters__btn').forEach((b) =>
    b.classList.toggle('is-active', b === btn)
  );

  render();
});

clearCompletedBtn.addEventListener('click', clearCompleted);

// ---------- init ----------
todayDateEl.textContent = new Date().toLocaleDateString('en-IN', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

render();