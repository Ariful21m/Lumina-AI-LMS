# Lumina — Running the Project on a New Laptop

Complete transfer + setup guide. Follow top to bottom; it takes about 15 minutes,
most of which is `npm install` downloading.

---

## 1. What you need on the laptop

| Requirement | Details |
|---|---|
| **Node.js 20.9 or newer** | Next.js 16 refuses to start below this. We built on **v24.16.0**. Get the LTS installer from <https://nodejs.org> — it includes npm. |
| **A terminal** | PowerShell or Command Prompt is fine. |
| **Chrome or Edge** | Required for the 3-actor demo (`student.localhost` etc. only auto-resolve in these). |
| **~1.5 GB free disk** | Mostly `node_modules` after install. |
| **Internet (first run only)** | For `npm install`. After that the app runs fully offline. |
| **Gemini API key** *(optional)* | Only for live AI. Without it the app automatically uses the built-in offline AI and still works. |

> **Important:** put the project on the laptop's **internal drive** (e.g. `C:\Users\<you>\ai-lms`).
> Do **not** run it from a USB stick or external drive — the slow filesystem causes stale
> build caches and phantom 404 errors. (We hit exactly this on the G: drive.)

---

## 2. What to copy from the PC

Copy the `ai-lms` folder — **but skip these three**, they are rebuilt automatically and
copying them across machines actively breaks things:

| Skip | Why |
|---|---|
| `node_modules` | Contains compiled Windows binaries (Prisma engine, Next SWC). Huge, and often broken when copied. Reinstalled by `npm install`. |
| `.next` | Build cache. A stale one makes new pages return 404. |
| `tsconfig.tsbuildinfo` | Regenerated on first typecheck. |

**Must be included** (easy to miss):

- `src/`, `prisma/`, `public/`, `scripts/`, `docs/`
- `package.json` **and** `package-lock.json`
- `next.config.ts`, `tsconfig.json`, `postcss.config.mjs`, `eslint.config.mjs`
- **`.env`** — see the warning below

> ### ⚠️ The `.env` file is hidden
> Filenames starting with a dot are hidden in File Explorer. Turn on
> **View → Show → Hidden items** before copying, or you will silently leave it behind.
> It holds your `AUTH_SECRET` and your Gemini API key.
> If you'd rather not copy it, see Step 3.3 to recreate it.

**Fastest way to copy cleanly** — run this on the PC (adjust the destination):

```powershell
robocopy "G:\ai-lms" "E:\ai-lms" /E /XD node_modules .next .git /XF tsconfig.tsbuildinfo
```

`/XD` excludes those folders, `/XF` excludes that file. Copy `E:\ai-lms` onto the laptop's
C: drive afterwards.

Run it in **PowerShell or Command Prompt**, not Git Bash — Git Bash rewrites the `/E`
switch into a path and the command fails.

Verified: this transfers **112 files, about 1.2 MB**. Small enough for a USB stick, e-mail
or Google Drive; everything bulky is rebuilt by `npm install`.

> Robocopy reports "exit code 1" on success — that only means *files were copied*.
> Anything from 0 to 7 is fine; only 8 or above is a real failure.

> Note: the git history only contains the original Create-Next-App commit — all of your
> actual work is uncommitted. So **`git clone` will not transfer the project.** Copy the
> folder as described above.

---

## 3. Setting it up on the laptop

### 3.1 Install Node and verify

Install Node.js LTS, then close and reopen your terminal and check:

```bash
node -v
```

You should see `v20.9.0` or higher (e.g. `v24.16.0`). If the command isn't found, reopen
the terminal — the installer needs a fresh session to update PATH.

### 3.2 Install the project dependencies

Open a terminal **inside the project folder** (Shift + Right-click the folder → *Open in
Terminal*), then:

```bash
npm install
```

This takes 2–5 minutes and creates `node_modules`. Warnings are normal; errors are not.

### 3.3 Create the `.env` file (only if you didn't copy it)

```bash
copy .env.example .env
```

Then open `.env` in Notepad and set these two values:

- **`AUTH_SECRET`** — any long random string (e.g. mash the keyboard for 40+ characters).
  Sessions signed with a different secret are invalid, so changing it just logs everyone out.
- **`GEMINI_API_KEY`** — paste your existing key from the PC's `.env`, or create a new free
  one at <https://aistudio.google.com/apikey>.
  **Leave it empty and the app still runs** — it falls back to the built-in offline AI.

Leave `GEMINI_MODEL` and `GEMINI_EMBED_MODEL` exactly as they are. Those two specific models
are the ones that work on the free tier; the older defaults return quota and not-found errors.

### 3.4 Create and seed the database

```bash
npm run db:reset
```

This creates `prisma/dev.db` and fills it with the demo data: 1 admin, 1 instructor,
4 students, a Software Engineering course with 5 lessons, a quiz, an assignment, a forum
thread and 9 badges. You do **not** need to copy the database from the PC — this rebuilds
it identically.

---

## 4. Running it

### Option A — normal single-window use

```bash
npm run dev
```

Open <http://localhost:3000>. Press `Ctrl + C` in the terminal to stop.

### Option B — the three-actor demo (use this for the presentation)

```bash
npm run demo
```

This starts the server and opens **three browser tabs**, each already signed in as a
different actor:

| Actor | URL |
|---|---|
| Student | `http://student.localhost:3000` |
| Instructor | `http://instructor.localhost:3000` |
| Admin | `http://admin.localhost:3000` |

They stay logged in simultaneously because each hostname gets its own cookie jar, so you can
switch tabs without ever logging out. Requires Chrome or Edge.

### Login details (if you sign in manually)

| Role | Email | Password |
|---|---|---|
| Admin | `admin@lumina.edu` | `password123` |
| Instructor | `instructor@lumina.edu` | `password123` |
| Student | `student@lumina.edu` | `password123` |

### Confirm everything is healthy

```bash
npm run typecheck
```

No output means no errors. For a full production build test:

```bash
npm run build
```

---

## 5. Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `node` not recognised | PATH not refreshed | Close and reopen the terminal |
| Port 3000 already in use | An old server is still running | Close other terminals. If it persists: `netstat -ano \| findstr :3000` to get the PID, then `taskkill /PID <pid> /F` (works offline, unlike `npx kill-port`) |
| A page returns **404** but the file exists | Stale build cache | Delete the `.next` folder and restart |
| `EPERM` during `npm install` or Prisma generate | A running Node process is locking a file | Close editors/terminals, then re-run |
| Database errors, or odd leftover data | Schema/data out of sync | `npm run db:reset` |
| `db:reset` refused with a message about being "invoked by Claude Code" | Prisma blocks destructive resets started from an AI agent's terminal | Run it in a **normal** PowerShell window instead. Or use the non-destructive pair: `npm run db:push` followed by `npm run db:seed` |
| AI replies look generic; no citations | No API key, or free quota exhausted | Expected — it fell back to offline AI. Add a key in `.env` and restart, or just demo as-is |
| `student.localhost` won't load | Browser doesn't resolve `*.localhost` | Use Chrome or Edge |
| `npm run demo` errors | Launcher issue | Use `npm run dev`, then open the three URLs from the table above manually |

---

## 6. Before you present — 5-minute checklist

1. Run `npm run demo` **once beforehand**. The first page load compiles on demand and is
   slow; you don't want that happening in front of the class.
2. Confirm all three tabs open and show different users (Demo Student / Avijit Biswas / Admin).
3. Open the AI Tutor and ask one question so the embedding index is already built.
4. Close any other terminal that might be holding port 3000.
5. Plug in the charger — the first compile is CPU-heavy.

**If the AI fails live, don't panic.** The provider interface falls back to the offline engine
automatically and the app keeps working. Graceful degradation is a feature you engineered —
say so.
