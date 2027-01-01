# Mộc Tệp

Tasks and files for a small team. Every project has a Kanban board for tasks and a board of file groups, and every file keeps its full version history. One admin runs the workspace and picks a lead for each project.

*Quản lý task và file cho team: Kanban có hạn chót, phân quyền theo dự án, version file, khoá file, tải zip.*

Vietnamese setup guide: [docs/SETUP_VI.md](docs/SETUP_VI.md). Roles and flows: [docs/USER_FLOWS.md](docs/USER_FLOWS.md).

**Live demo:** _link added after the first GitHub Pages deploy_ (runs in demo mode with sample data, no sign-up needed).

## Why

Student groups and small teams usually share files through chat apps and Google Drive links. Files get lost in the chat, nobody knows which copy is the latest, and anyone can overwrite the version that was already submitted. Mộc Tệp keeps one board per project, numbers every upload, and lets an admin freeze what must not change.

## Features

| Area | What it does |
|---|---|
| Projects | Many projects, each with a short code (WEB, SPA) used in task numbers |
| Roles | One admin with full access everywhere; per project a lead and members, see [docs/USER_FLOWS.md](docs/USER_FLOWS.md) |
| Dashboard | Done rate, open and overdue counts, tasks finished per day for 14 days, what is due soon, open work per person, recent file updates |
| Team meetings | Planning Poker on task difficulty (cards hidden until the lead reveals them, one press sets the task's difficulty) and an anonymous retro board whose cards store no author |
| Contributions | Leaderboard for 7 days, 30 days or all time. Only tasks the lead approved count, weighted by difficulty: Easy 1, Medium 2, Complex 4, Very complex 8. File uploads give no points |
| Tasks | Kanban or a spreadsheet-style checking sheet. The lead creates and assigns tasks with difficulty and due date, can plan week by week (Mon to Sun, due date pre-filled), filter by member and approve or return work. Members see only their own tasks and move them up to Review |
| Groups | Named, coloured columns you can add, rename, reorder and delete |
| Files | Upload by button or drag and drop, drag cards between columns, optional note per file, search by name or note |
| Versions | "Upload new version" bumps v1 → v2 → v3; every version can be downloaded or restored, nothing is overwritten |
| Download | One file, one group as a zip, or the whole project as a zip with a folder per group |
| Locking | Leads lock a file or a group, the admin locks a whole project; members can still view and download |
| Members | Leads add people by Gmail; members only see projects they belong to |
| Mobile | Works on phones and installs as an app (PWA) |
| Real time | Changes made by teammates appear without reloading |
| Demo mode | Without backend settings the app runs on sample data in the browser, with a role switcher |

Full backlog with acceptance criteria: [docs/USER_STORIES.md](docs/USER_STORIES.md).

## Tech stack

- **Frontend:** React 18, Vite 6, Tailwind CSS 4, lucide-react icons, sonner toasts, JSZip (zips are built in the browser)
- **Backend:** Supabase: Postgres with Row Level Security, Auth (email and password), private Storage bucket, Realtime
- **Hosting:** GitHub Pages, deployed by GitHub Actions

## Security model

All permission rules live in the database, so they hold even if someone calls the API directly instead of using the UI.

- **Roles:** the `admins` table holds the one admin. `project_members.role` is `lead` or `member`. Helpers `is_admin()`, `project_role(id)`, `can_see(id)` and `can_manage(id)` read the signed-in user's email from the JWT.
- **Visibility:** a project and everything in it (groups, files, versions, tasks, stored file contents) is visible to the admin and to its members only.
- **Leads** add and remove members, rename the project, lock groups and files and assign tasks to anyone in the project. Only the admin creates, locks or deletes projects and picks leads.
- **Tasks:** a trigger numbers tasks per project, keeps the number and creator fixed, checks that the assignee belongs to the project and lets members assign tasks only to themselves.
- **Locks:** triggers stop members from changing the `locked` flag, and policies refuse updates and deletes on anything locked, directly or through its group or project.
- **Storage:** files sit in a private bucket under `<project_id>/<file_id>/v<n>-<random>`. Storage policies parse that path and apply the same visibility and lock rules.
- **Keys:** the frontend only ever holds the Supabase **anon** key. The service_role key is never used.

## Data model

```
admins (email PK, created_at)
profiles (email PK, name)
projects (id, name, code, task_seq, locked, created_by, created_at)
 ├─ project_members (project_id, email, role lead|member, added_by)
 ├─ tasks (id, project_id, number, title, description, status, priority, difficulty, assignee, due_date, position, done_at, approved_by, review_note, created_by)
 └─ groups (id, project_id, name, color, position, locked)
     └─ files (id, project_id, group_id, name, note, locked, current_version, size, mime, created_by, updated_by, updated_at)
         └─ file_versions (id, file_id, version, storage_path, original_name, size, mime, uploaded_by, created_at)
```

## Run locally

```bash
npm install
npm run dev
```

With no `.env.local` the app starts in **demo mode**. To connect a real backend, copy `.env.example` to `.env.local` and fill in your Supabase project URL and anon key.

## Set up Supabase

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor**, paste [`supabase/setup.sql`](supabase/setup.sql), replace the placeholder email in section 1 with the admin's email, and run it. The script is safe to run again.
3. In **Authentication → Sign In / Providers → Email**, turn off **Confirm email** while the team is small. The built-in mail service only sends a few emails per hour.
4. Sign up with the admin email first, before anyone else can register that address. Once the team has joined you can turn off new sign-ups in the same settings page.
5. Copy **Project URL** and the **anon public** key from **Project Settings → API**.

## Deploy to GitHub Pages

1. In the repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.
2. Under **Settings → Secrets and variables → Actions → Variables**, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Leave them out to publish the demo mode.
3. Push to `main`. The workflow in `.github/workflows/deploy.yml` builds the app and publishes it.

## Project structure

```
src/
  App.jsx              auth gate
  components/
    Workspace.jsx      state, data loading, all actions
    Sidebar.jsx        project list, account, demo role switcher
    ProjectHeader.jsx  project title, members, tabs, search
    TasksView.jsx      Kanban board, filters, quick add
    DashboardView.jsx  Project overview
    ContribView.jsx    Contribution leaderboard
    ChecklistView.jsx  Checking sheet with weekly planning
    MeetingView.jsx    Planning Poker and anonymous retro
    charts.jsx         Small chart pieces
    TaskDialog.jsx     create and edit a task
    MembersDialog.jsx  members and roles
    Board.jsx          file groups, cards, drag and drop
    FileDrawer.jsx     note, versions, lock, move, delete
    ui.jsx             buttons, modal, menu, promise-based dialogs
  lib/
    api.js             picks Supabase or demo backend
    supabaseApi.js     Supabase implementation
    demoApi.js         in-memory implementation with the same interface
    zip.js             zip download
supabase/setup.sql     tables, policies, triggers, storage
docs/USER_STORIES.md   backlog and acceptance criteria
docs/USER_FLOWS.md     roles, permissions and main flows
public/                icons, web manifest, service worker
```

## Limits

- Supabase free tier: 50 MB per file, 1 GB storage, projects pause after a week without activity.
- Zips are built in the browser, so a very large project needs enough memory on the downloading device.

## License

[MIT](LICENSE)
