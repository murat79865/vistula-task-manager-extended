// Supabase REST API client (PostgREST) - no SDK, plain fetch.
// Configuration (public URL + anon key) is loaded from config.json.

let config = null;

async function loadConfig() {
  if (config) return config;
  const response = await fetch('config.json', { cache: 'no-store' });
  if (!response.ok) throw new Error('Cannot load config.json');
  config = await response.json();
  if (!config.supabaseUrl || !config.supabaseAnonKey) {
    throw new Error('config.json must contain supabaseUrl and supabaseAnonKey');
  }
  return config;
}

async function request(path, { method = 'GET', body, prefer } = {}) {
  const { supabaseUrl, supabaseAnonKey } = await loadConfig();
  const headers = {
    apikey: supabaseAnonKey,
    Authorization: `Bearer ${supabaseAnonKey}`,
    'Content-Type': 'application/json',
  };
  if (prefer) headers.Prefer = prefer;

  const response = await fetch(`${supabaseUrl}/rest/v1${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (!response.ok) {
    let message = `${response.status} ${response.statusText}`;
    try {
      const error = await response.json();
      if (error.message) message += ` - ${error.message}`;
    } catch (_) { /* response had no JSON body */ }
    throw new Error(message);
  }
  if (response.status === 204) return null;
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

// ---- Categories -------------------------------------------------------

// GET /categories?select=*
export function getCategories() {
  return request('/categories?select=*&order=name.asc');
}

// POST /categories
export function createCategory(name) {
  return request('/categories', {
    method: 'POST',
    body: { name },
    prefer: 'return=representation',
  });
}

// ---- Tasks ------------------------------------------------------------

// GET /tasks?select=*,categories(name)            (all tasks + category name)
// GET /tasks?category_id=eq.1                      (filter by category)
// GET /tasks?completed=eq.false                    (filter by status)
export function getTasks({ categoryId = '', completed = '' } = {}) {
  const params = ['select=*,categories(name)', 'order=id.desc'];
  if (categoryId === 'none') params.push('category_id=is.null');
  else if (categoryId) params.push(`category_id=eq.${encodeURIComponent(categoryId)}`);
  if (completed === 'true' || completed === 'false') params.push(`completed=eq.${completed}`);
  return request(`/tasks?${params.join('&')}`);
}

// POST /tasks
export function createTask(task) {
  return request('/tasks', {
    method: 'POST',
    body: task,
    prefer: 'return=representation',
  });
}

// PATCH /tasks?id=eq.1   (title, description, completed, category_id)
export function updateTask(id, changes) {
  return request(`/tasks?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: changes,
    prefer: 'return=representation',
  });
}

// DELETE /tasks?id=eq.1
export function deleteTask(id) {
  return request(`/tasks?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
}
