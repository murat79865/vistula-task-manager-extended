import {
  getCategories,
  createCategory,
  getTasks,
  createTask,
  updateTask,
  deleteTask,
} from './api.js';

const state = {
  categories: [],
  tasks: [],
  filters: { categoryId: '', completed: '' },
};

const els = {
  status: document.getElementById('status'),
  taskForm: document.getElementById('task-form'),
  taskId: document.getElementById('task-id'),
  taskTitle: document.getElementById('task-title'),
  taskDescription: document.getElementById('task-description'),
  taskCategory: document.getElementById('task-category'),
  taskSubmit: document.getElementById('task-submit'),
  taskCancel: document.getElementById('task-cancel'),
  formTitle: document.getElementById('form-title'),
  categoryForm: document.getElementById('category-form'),
  categoryName: document.getElementById('category-name'),
  categoryList: document.getElementById('category-list'),
  filterCategory: document.getElementById('filter-category'),
  filterCompleted: document.getElementById('filter-completed'),
  filterReset: document.getElementById('filter-reset'),
  taskList: document.getElementById('task-list'),
  taskCount: document.getElementById('task-count'),
};

// ---- Helpers ----------------------------------------------------------

function showStatus(message, type = 'info') {
  els.status.textContent = message;
  els.status.className = `status status-${type}`;
  els.status.hidden = !message;
  if (type !== 'error' && message) {
    clearTimeout(showStatus.timer);
    showStatus.timer = setTimeout(() => { els.status.hidden = true; }, 3000);
  }
}

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (key === 'class') node.className = value;
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (value !== undefined && value !== null) node.setAttribute(key, value);
  }
  for (const child of children) {
    if (child === null || child === undefined) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

function categoryOptions(select, { includeAll, includeNone, selected }) {
  select.replaceChildren();
  if (includeAll) select.append(el('option', { value: '' }, 'All categories'));
  if (includeNone) select.append(el('option', { value: includeAll ? 'none' : '' }, 'No category'));
  for (const category of state.categories) {
    select.append(el('option', { value: category.id }, category.name));
  }
  select.value = selected ?? '';
}

// ---- Rendering --------------------------------------------------------

function renderCategories() {
  categoryOptions(els.taskCategory, { includeNone: true, selected: els.taskCategory.value });
  categoryOptions(els.filterCategory, {
    includeAll: true, includeNone: true, selected: state.filters.categoryId,
  });
  els.categoryList.replaceChildren(
    ...state.categories.map((c) => el('li', { class: 'chip' }, `${c.name} `, el('small', {}, `#${c.id}`))),
  );
}

function renderTasks() {
  els.taskCount.textContent = `${state.tasks.length} task(s)`;
  if (state.tasks.length === 0) {
    els.taskList.replaceChildren(el('li', { class: 'empty' }, 'No tasks match the selected filters.'));
    return;
  }
  els.taskList.replaceChildren(...state.tasks.map((task) => {
    const categoryName = task.categories?.name ?? 'No category';
    const categorySelect = el('select', {
      'aria-label': `Change category of ${task.title}`,
      onchange: (e) => changeCategory(task, e.target.value),
    });
    categoryOptions(categorySelect, { includeNone: true, selected: task.category_id ?? '' });

    return el('li', { class: `task ${task.completed ? 'done' : ''}` },
      el('input', {
        type: 'checkbox',
        'aria-label': 'Completed',
        ...(task.completed ? { checked: '' } : {}),
        onchange: (e) => toggleCompleted(task, e.target.checked),
      }),
      el('div', { class: 'task-body' },
        el('div', { class: 'task-title' }, task.title,
          el('span', { class: 'badge' }, categoryName)),
        task.description ? el('div', { class: 'task-desc' }, task.description) : null,
        el('div', { class: 'task-meta' }, `ID ${task.id} · ${task.completed ? 'Completed' : 'Incomplete'}`)),
      el('div', { class: 'task-actions' },
        categorySelect,
        el('button', { type: 'button', class: 'secondary', onclick: () => startEdit(task) }, 'Edit'),
        el('button', { type: 'button', class: 'danger', onclick: () => removeTask(task) }, 'Delete')));
  }));
}

// ---- Data loading -----------------------------------------------------

async function loadCategories() {
  state.categories = await getCategories();
  renderCategories();
}

async function loadTasks() {
  state.tasks = await getTasks(state.filters);
  renderTasks();
}

// ---- Actions ----------------------------------------------------------

function resetForm() {
  els.taskForm.reset();
  els.taskId.value = '';
  els.formTitle.textContent = 'Add task';
  els.taskSubmit.textContent = 'Add task';
  els.taskCancel.hidden = true;
}

function startEdit(task) {
  els.taskId.value = task.id;
  els.taskTitle.value = task.title;
  els.taskDescription.value = task.description ?? '';
  els.taskCategory.value = task.category_id ?? '';
  els.formTitle.textContent = `Edit task #${task.id}`;
  els.taskSubmit.textContent = 'Save changes';
  els.taskCancel.hidden = false;
  els.taskTitle.focus();
}

async function submitTask(event) {
  event.preventDefault();
  const title = els.taskTitle.value.trim();
  if (!title) { showStatus('Title is required.', 'error'); return; }
  const payload = {
    title,
    description: els.taskDescription.value.trim() || null,
    category_id: els.taskCategory.value ? Number(els.taskCategory.value) : null,
  };
  try {
    if (els.taskId.value) {
      await updateTask(els.taskId.value, payload);
      showStatus('Task updated.', 'success');
    } else {
      await createTask(payload);
      showStatus('Task created.', 'success');
    }
    resetForm();
    await loadTasks();
  } catch (error) {
    showStatus(`Could not save task: ${error.message}`, 'error');
  }
}

async function toggleCompleted(task, completed) {
  try {
    await updateTask(task.id, { completed });
    await loadTasks();
  } catch (error) {
    showStatus(`Could not update task: ${error.message}`, 'error');
  }
}

async function changeCategory(task, value) {
  try {
    await updateTask(task.id, { category_id: value ? Number(value) : null });
    showStatus('Category changed.', 'success');
    await loadTasks();
  } catch (error) {
    showStatus(`Could not change category: ${error.message}`, 'error');
  }
}

async function removeTask(task) {
  if (!window.confirm(`Delete task "${task.title}"?`)) return;
  try {
    await deleteTask(task.id);
    showStatus('Task deleted.', 'success');
    await loadTasks();
  } catch (error) {
    showStatus(`Could not delete task: ${error.message}`, 'error');
  }
}

async function submitCategory(event) {
  event.preventDefault();
  const name = els.categoryName.value.trim();
  if (!name) { showStatus('Category name is required.', 'error'); return; }
  if (state.categories.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
    showStatus('This category already exists.', 'error');
    return;
  }
  try {
    await createCategory(name);
    els.categoryForm.reset();
    showStatus('Category created.', 'success');
    await loadCategories();
  } catch (error) {
    showStatus(`Could not create category: ${error.message}`, 'error');
  }
}

function applyFilters() {
  state.filters.categoryId = els.filterCategory.value;
  state.filters.completed = els.filterCompleted.value;
  loadTasks().catch((error) => showStatus(`Could not load tasks: ${error.message}`, 'error'));
}

// ---- Init -------------------------------------------------------------

els.taskForm.addEventListener('submit', submitTask);
els.taskCancel.addEventListener('click', resetForm);
els.categoryForm.addEventListener('submit', submitCategory);
els.filterCategory.addEventListener('change', applyFilters);
els.filterCompleted.addEventListener('change', applyFilters);
els.filterReset.addEventListener('click', () => {
  els.filterCategory.value = '';
  els.filterCompleted.value = '';
  applyFilters();
});

(async function init() {
  try {
    showStatus('Loading data from Supabase…');
    await loadCategories();
    await loadTasks();
    showStatus('');
  } catch (error) {
    showStatus(`Could not connect to Supabase: ${error.message}`, 'error');
  }
}());
