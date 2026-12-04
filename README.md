# Vistula Task Manager Extended

A task manager web application with **task categories**, built with HTML, CSS, JavaScript, **Supabase (PostgreSQL)** and the **Supabase REST API**, deployed on **GitHub Pages**.

| | |
|---|---|
| **Student** | Murat Açıkgöz |
| **Student ID** | **79865** |
| **Course** | Team Project – IT, Vistula University |
| **Live application** | https://murat79865.github.io/vistula-task-manager-extended/ |
| **Statistics page** | https://murat79865.github.io/vistula-task-manager-extended/statistics.html |
| **Supabase project** | `cjgcowoprhkdntyffrpj` (separate demonstration project) |
| **Application info** | https://murat79865.github.io/vistula-task-manager-extended/info.json |

## Features

- Display, create, edit and delete tasks
- Mark tasks as completed / incomplete
- Display and create categories
- Assign a category to a task and change the category of an existing task
- Category name shown next to every task
- Filter tasks by category and by completion status (filters can be combined, e.g. *University* + *Incomplete*)
- Statistics page (`statistics.html`) implemented by my partner through a Pull Request
- All data is stored in Supabase and is still available after refreshing the page

## Project structure

```
vistula-task-manager-extended/
├── index.html        # main application
├── statistics.html   # statistics page (partner contribution, Pull Request)
├── css/style.css     # styles
├── js/api.js         # Supabase REST API client (fetch, no SDK)
├── js/app.js         # UI logic: rendering, forms, filters
├── config.json       # public Supabase configuration (URL + anon key)
├── info.json         # application information
├── database.sql      # tables, relationship, RLS policies, sample data
└── README.md
```

## Database structure

### Table `categories`

| Column | Type | Constraints |
|---|---|---|
| `id` | BIGINT | Primary key, generated automatically (`generated always as identity`) |
| `name` | TEXT | Required (`not null`, not empty) |

### Table `tasks`

| Column | Type | Constraints |
|---|---|---|
| `id` | BIGINT | Primary key, generated automatically |
| `title` | TEXT | Required (`not null`, not empty) |
| `description` | TEXT | Optional |
| `completed` | BOOLEAN | `not null`, default `false` |
| `category_id` | BIGINT | Foreign key → `categories.id` (`on delete set null`) |

The full SQL (tables, index, Row Level Security policies and sample data) is in [`database.sql`](database.sql).

## Relationship between tasks and categories

The relationship is **one-to-many**:

- **one category** can contain **many tasks**,
- **each task** belongs to **at most one category**.

It is implemented with the foreign key `tasks.category_id → categories.id`. PostgreSQL guarantees that a task can only reference an existing category. If a category is deleted, `on delete set null` keeps its tasks and marks them as *No category*.

Because the foreign key exists, the Supabase REST API (PostgREST) can **embed** the related category in a single request: `select=*,categories(name)` returns every task together with the name of its category.

```
categories (1) ──────< (many) tasks
   id  ◄──────────────────  category_id
```

## Example REST API requests

Base URL: `https://cjgcowoprhkdntyffrpj.supabase.co/rest/v1`
Every request sends the public anon key in two headers:

```
apikey: <anon key>
Authorization: Bearer <anon key>
```

| Method | Endpoint | Description |
|---|---|---|
| GET | `/categories?select=*` | Retrieve all categories |
| POST | `/categories` | Create a category |
| GET | `/tasks?select=*,categories(name)` | Retrieve tasks together with category names |
| GET | `/tasks?category_id=eq.1` | Retrieve tasks from a selected category |
| GET | `/tasks?completed=eq.false` | Retrieve incomplete tasks |
| PATCH | `/tasks?id=eq.1` | Update a task, including its category |

**Retrieve tasks with category names**

```bash
curl "https://cjgcowoprhkdntyffrpj.supabase.co/rest/v1/tasks?select=*,categories(name)" \
  -H "apikey: $ANON_KEY" -H "Authorization: Bearer $ANON_KEY"
```

```json
[
  {
    "id": 1,
    "title": "Prepare Team Project presentation",
    "description": "Topic A10 - Cross-Platform Mobile Applications",
    "completed": false,
    "category_id": 1,
    "categories": { "name": "University" }
  }
]
```

**Create a category**

```bash
curl -X POST "https://cjgcowoprhkdntyffrpj.supabase.co/rest/v1/categories" \
  -H "apikey: $ANON_KEY" -H "Authorization: Bearer $ANON_KEY" \
  -H "Content-Type: application/json" -H "Prefer: return=representation" \
  -d '{"name": "Sport"}'
```

**Incomplete tasks from category 1 (filters combined)**

```bash
curl "https://cjgcowoprhkdntyffrpj.supabase.co/rest/v1/tasks?select=*,categories(name)&category_id=eq.1&completed=eq.false" \
  -H "apikey: $ANON_KEY" -H "Authorization: Bearer $ANON_KEY"
```

**Change the category of task 1 and mark it as completed**

```bash
curl -X PATCH "https://cjgcowoprhkdntyffrpj.supabase.co/rest/v1/tasks?id=eq.1" \
  -H "apikey: $ANON_KEY" -H "Authorization: Bearer $ANON_KEY" \
  -H "Content-Type: application/json" -H "Prefer: return=representation" \
  -d '{"category_id": 2, "completed": true}'
```

## Security

- The frontend uses **only the public anon key** (stored in `config.json`). No service role key or database password is published.
- **Row Level Security is enabled** on both tables. Explicit policies allow the operations needed by this demonstration application (see `database.sql`).
- The tables live in a **separate demonstration Supabase project**, so the database of the previous assignment is not modified.

## Team collaboration

| Contribution | Pull Request |
|---|---|
| My partner Ozan Zaloğlu (student ID 79789, [@ozanzaloglu096](https://github.com/ozanzaloglu096)) implemented `statistics.html` in this repository | [murat79865/vistula-task-manager-extended#1](https://github.com/murat79865/vistula-task-manager-extended/pull/1) – merged |
| I (Murat Açıkgöz, 79865) implemented the equivalent statistics page in my partner's repository | [ozanzaloglu096/vistula-task-manager-extended#1](https://github.com/ozanzaloglu096/vistula-task-manager-extended/pull/1) – merged |

## Running locally

1. Create a Supabase project and run [`database.sql`](database.sql) in the SQL Editor.
2. Put the project URL and the **anon (public)** key in `config.json`.
3. Serve the folder with any static server (ES modules do not work from `file://`):
   ```bash
   python -m http.server 8000
   ```
4. Open http://localhost:8000.

## Deployment

GitHub Pages: *Settings → Pages → Deploy from a branch → `main` / root*.
