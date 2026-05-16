# Flow Space — Feature & Bug Flow Manager

A small, single-user workspace for documenting feature work, bug reports, and
manual test flows. Build a Kanban-style board of "flows", attach up to **two
screen recordings** per flow (with optional mic audio), and keep everything in
a libSQL-backed Node.js backend so it survives reloads and is shareable across
browsers — or deployable to Vercel.

## Features

### Capture & organise
- **Flow types**: Feature, Bug, and Test, each with their own status set.
  Bugs get the full 16-status QA workflow (To do, In dev, Closed by dev,
  Reopen, Need to be discussed, …).
- **Kanban board** that adapts its columns to the active flow type.
- **List view** with bulk select + bulk-update / bulk-delete actions.
- **Dashboard** with stats, status / type / priority breakdowns, top tags,
  stale-flow alerts, and recordings storage summary.
- **Quick-capture bar** — type a title, press Enter, flow created instantly.
- **Search** + status + type filters; all filter state is reflected in the URL
  so filtered views are shareable / bookmarkable.

### Recording
- One-click screen recording via `getDisplayMedia`, optional microphone audio.
- Three quality presets:
  - Compact (~500 kbps · ~3.5 MB/min)
  - Balanced (~1 Mbps · ~7 MB/min) — default
  - High (~2.5 Mbps · ~18 MB/min)
- **Up to 2 recordings per flow**, each labelled, browsable, and downloadable.
- Auto-generated **step log** captured from clicks, inputs, and key presses
  while recording, appended to the flow's notes.
- **Poster-frame thumbnails** auto-captured at stop and shown in the recording
  list as a tiny "play" preview.

### Quality-of-life
- **Toast notifications** + **loading skeletons** for every async operation.
- **Optimistic updates** with automatic rollback if a request fails.
- **Markdown notes** with an Edit / Preview toggle (GitHub-flavoured).
- **Drag-and-drop** between Kanban columns to change status.
- **Keyboard shortcuts** (press <kbd>?</kbd> in the app to see all of them).
- **JSON export** of the whole workspace + **CSV import** for bugs.
- **Inline-editable workspace name & subtitle** in the topbar.
- **Error boundary** so a single render bug never produces a white screen.

### Tech
- **Frontend**: React 18 + Vite, no UI library, fully local-state.
- **Backend**: Express + `@libsql/client` (Turso-compatible, also runs locally
  against a SQLite file with zero configuration).
- **Storage**: pluggable driver — local disk in dev, Vercel Blob in prod.
- **Tests**: Vitest + supertest for the API, Vitest + React Testing Library
  for components.

## Layout

```
.
├── api/
│   └── index.js              # Vercel serverless adapter (wraps Express)
├── vercel.json                # Vercel build + rewrites
├── .env.example               # copy to .env for local prod-like config
├── index.html
├── vite.config.js             # proxies /api → :3001
├── vitest.config.js           # client tests
├── src/
│   ├── App.jsx                # composition root
│   ├── api.js                 # fetch client
│   ├── theme.js               # colors, statuses (feature & bug), helpers
│   ├── lib/
│   │   ├── format.js, recorder.js, poster.js
│   │   ├── toast.jsx, urlState.js, exportImport.js
│   │   └── exportImport.test.js
│   └── components/            # Topbar, Dashboard, FlowCard, DetailPanel,
│                              # AddModal, BulkBar, NotesEditor, KeyboardHelp,
│                              # ErrorBoundary, Skeleton, WorkspaceMenu, …
└── server/
    ├── app.js                 # Express factory (used by both index.js and api/index.js)
    ├── index.js               # local dev entrypoint
    ├── env.js                 # env config + .env loader
    ├── db.js                  # libSQL client + repos (FlowsRepo / RecordingsRepo / SettingsRepo)
    ├── storage.js             # local | blob driver
    ├── util.js                # short-id generator
    ├── routes/                # flows.js, recordings.js, settings.js
    ├── tests/                 # supertest specs for every route
    ├── data/                  # local SQLite file (gitignored)
    └── storage/videos/        # local webm uploads (gitignored)
```

## Running locally

```bash
npm run install:all     # install client + server deps
npm run dev             # starts Vite (5173) + Express (3001) together
```

Open <http://localhost:5173>. No configuration needed — the backend will
auto-create a SQLite file under `server/data/` and store videos in
`server/storage/videos/`.

To run pieces separately:

```bash
npm run dev:client
npm run dev:server
```

## Running the tests

```bash
npm run test:all        # runs both client and server tests
npm run test            # client only (Vitest + RTL, jsdom)
npm run test:server     # server only (Vitest + supertest, isolated tmp DB)
```

## How video storage stays efficient

- The browser's `MediaRecorder` is configured with an explicit
  `videoBitsPerSecond` (and `audioBitsPerSecond` when the mic is on) so we
  don't accept the default ~2.5 Mbps. Most UI walkthroughs stay well under
  10 MB per minute at the Balanced preset.
- A hard cap of **2 recordings per flow** prevents runaway storage growth.
- Locally, uploads stream straight to disk; in production they go to Vercel
  Blob and are served from the CDN — your serverless function only handles
  the upload itself.
- Playback uses HTTP `Range` requests against local files; against Vercel
  Blob the function 302-redirects to the public CDN URL.

## Keyboard shortcuts

Press <kbd>?</kbd> inside the app for the live list.

| Key            | Action                                |
|----------------|---------------------------------------|
| <kbd>/</kbd>   | Focus search                          |
| <kbd>n</kbd>   | New flow                              |
| <kbd>r</kbd>   | Start a new screen recording          |
| <kbd>d</kbd>   | Switch to Dashboard                   |
| <kbd>b</kbd>   | Switch to Board                       |
| <kbd>l</kbd>   | Switch to List                        |
| <kbd>Esc</kbd> | Close any open panel / modal          |

## CSV import format

Drop a CSV via the topbar `⋯` menu → **Import bugs (CSV)…**. Only the `title`
column is required. Recognised columns:

| Column                  | Notes                                                                                  |
|-------------------------|----------------------------------------------------------------------------------------|
| `title` *(required)*    | Also matches `summary`, `name`                                                         |
| `description`           |                                                                                        |
| `notes` / `steps`       |                                                                                        |
| `tags` / `labels`       | Comma- or pipe-separated; e.g. `auth,regression` or `auth|regression`                  |
| `status` / `state`      | Either a key (`in_dev`) or label (`In dev`, `Closed by dev`, `Open`, `Closed`, etc.)   |
| `priority` / `severity` | `high`, `medium`, `low`; synonyms like `critical`, `blocker`, `minor`, `p0` are mapped |
| `type` / `kind`         | `bug` (default), `feature`, `test`; synonyms `issue`, `defect`, `story`, `feat`        |

## API

| Method | Path                              | Description                              |
|-------:|-----------------------------------|------------------------------------------|
| GET    | `/api/health`                     | Liveness + active storage driver         |
| GET    | `/api/flows`                      | List flows (with recording metas)        |
| POST   | `/api/flows`                      | Create flow                              |
| PATCH  | `/api/flows/:id`                  | Update flow fields                       |
| DELETE | `/api/flows/:id`                  | Delete flow + cascade recordings + files |
| POST   | `/api/recordings/flow/:flowId`    | Upload a recording (multipart)           |
| GET    | `/api/recordings/:id/video`       | Stream / redirect to video               |
| PATCH  | `/api/recordings/:id`             | Update recording label                   |
| DELETE | `/api/recordings/:id`             | Delete a recording + its file/blob       |
| GET    | `/api/settings`                   | Read workspace settings                  |
| PATCH  | `/api/settings`                   | Update workspace settings                |

---

## Deploying to Vercel (with Turso + Vercel Blob)

The local dev experience uses a SQLite file and disk storage and needs no
config. **Production on Vercel needs a managed DB and object storage** because
serverless functions have a read-only file system and no persistent storage.

### 1. Provision Turso (libSQL database)

```bash
# https://turso.tech — free tier includes a generous DB
brew install tursodatabase/tap/turso     # or use the install script
turso auth login
turso db create flow-space
turso db show flow-space --url           # → DATABASE_URL
turso db tokens create flow-space        # → DATABASE_AUTH_TOKEN
```

Save the URL and token. The schema migrations run automatically on the first
request so you don't need to apply any SQL manually.

### 2. Provision Vercel Blob

In the Vercel dashboard for your project:

1. Open **Storage** → **Create** → **Blob**.
2. Give it a name (`flow-space-videos`), region close to your function.
3. Vercel will offer to "Connect to project" — accept; that injects
   `BLOB_READ_WRITE_TOKEN` into your project's environment automatically.

### 3. Push to GitHub and import in Vercel

```bash
git init && git add -A && git commit -m "Flow Space"
git remote add origin git@github.com:<you>/flow-space.git
git push -u origin main
```

In Vercel dashboard → **Add New… → Project** → import the repo. Vercel will
auto-detect Vite from `vercel.json` and use these defaults:

- Build command: `npm run build`
- Output directory: `dist`
- Install command: `npm install && npm install --prefix server`
- Serverless function: `api/index.js`

### 4. Add environment variables in Vercel

In your project's **Settings → Environment Variables**:

| Key                    | Value                                       | Where |
|------------------------|---------------------------------------------|-------|
| `DATABASE_URL`         | `libsql://flow-space-<you>.turso.io`        | Production + Preview |
| `DATABASE_AUTH_TOKEN`  | *(token from `turso db tokens create`)*     | Production + Preview |
| `STORAGE_DRIVER`       | `blob`                                      | Production + Preview |
| `BLOB_READ_WRITE_TOKEN`| *(auto-set by the Blob storage integration)*| (already injected)   |
| `CORS_ORIGINS`         | `https://<your-app>.vercel.app`             | Production           |

Click **Deploy**. The first cold-start runs the schema migrations against
Turso; subsequent requests reuse the cached client.

### 5. Verify

After the deploy completes, hit:

```
https://<your-app>.vercel.app/api/health
```

You should see `{"ok":true,"storage":"blob","env":"production"}`.
Then open the app, create a flow, record a short clip — it should upload to
Vercel Blob and play back from the CDN.

### Known production caveats

- **Vercel Hobby plan** caps function request bodies at ~4.5 MB. Short
  recordings at the Compact preset fit fine; longer or higher-quality
  recordings need the Pro plan (100 MB cap). You can also drop the bitrate
  with the in-app quality picker.
- The free Turso tier is fine for individuals. For team usage check the row
  / storage quotas on the Turso dashboard.
- Vercel Blob is metered — see your project's Storage usage panel.

## Notes / caveats

- Browser must support `getDisplayMedia` (Chromium, Firefox, Safari 13+).
- Recordings record the page you select in the OS dialog — pick a single
  browser tab to avoid recording your whole desktop accidentally.
- `:memory:` libSQL is used for tests, so test runs touch no real files
  beyond a temp directory that's cleaned up at the end of the run.
