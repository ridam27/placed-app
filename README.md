# Placed — Personal Placement Process Tracker

A personal, full-stack campus placement tracker with a **Next.js web app** and a native **Kotlin + Jetpack Compose Android app** backed by **MongoDB Atlas** and **Gemini AI**.

Designed strictly for personal single-user use — opens directly to the dashboard with **no login, signup, or account system**.

> **Important (Android App):** The Android app is **not standalone**. It does **not** connect directly to MongoDB Atlas or Gemini and stores no API secrets inside the APK. You **must deploy your own instance of the Next.js website** (for example, on Vercel with your own `MONGODB_URI` and `GEMINI_API_KEY`) and connect the Android app to your deployed URL.

---

## Features

- **Dashboard** — Live KPI counts (Total, Ongoing, Awaiting Response, Selected, Rejected), recently updated applications with compact round timelines, and merged upcoming events (scheduled rounds + reminders).
- **Applications Management** — Add, edit, archive/restore, delete (with confirmation), and inspect applications. Switch between **Cards** and **Table** views on the web. Includes free-text package/CTC, job link, job description, and additional info.
- **Dynamic Hiring Rounds & Visual Timeline** — Separate `rounds` collection (unlimited custom rounds per application). Keeps progress `status` separate from `result`, supports one-click preset chips, connected dot-and-bar timeline (completed green, active amber, upcoming grey, not cleared rose, cancelled dashed), hold-and-drag reordering on web (Up/Down buttons on Android).
- **Resume Library (Names Only)** — Manage resume version labels (no PDF uploads or file storage) with case-insensitive uniqueness, live usage counts, filtering by resume, and deletion protection for referenced resumes (archive instead).
- **Gemini AI Email Extraction (Zero Storage)** — Extract company, role, BE/BTech-focused CTC/package, job description, eligibility/additional info, and **all individual hiring rounds** from pasted email text or a temporarily uploaded screenshot/PDF (`PNG`, `JPG`, `WebP`, `PDF`, max 10 MB). Files are processed strictly **in memory** and discarded immediately. Nothing is saved automatically — review, edit, and confirm before saving.
- **Reminders & Activity History** — Scheduling a future round automatically creates **1-day-before** and **on-the-day** reminders (cleared if the round is completed/cancelled/deleted). Also supports manual reminders (`15 min`, `1 hour`, `1 day`, or `custom`), in-app alert banners, browser notifications (web), Android notifications, **Done & Remove** cleanup (completed reminders are deleted from MongoDB), and chronological activity logs per application.
- **Search, Filters & Sorting** — Filter by company/role search, application status, current hiring round, selected resume, upcoming events, and archived state; sort by recently updated, application date, or company name.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Web Frontend & API** | Next.js 15 (App Router, JavaScript), React 19, Tailwind CSS v4, Lucide Icons |
| **Database** | MongoDB Atlas with Mongoose ODM |
| **AI Extraction** | Gemini REST API (`gemini-3.5-flash-lite` by default, configurable via `GEMINI_MODEL`) |
| **Android App** | Kotlin, Jetpack Compose, Material 3, Material Icons Rounded (`material-icons-extended`), OkHttp, Coroutines |
| **Hosting** | Vercel (or any Node.js host supporting Next.js API routes) |

---

## Project Structure

```text
placed-app/
├── app/
│   ├── api/                 # Next.js API Route Handlers (MongoDB + Gemini)
│   ├── applications/        # Applications list & details pages
│   ├── extract/             # Gemini AI email extraction page
│   ├── reminders/           # Reminders & notifications page
│   ├── resumes/             # Resume Library (names only) page
│   ├── globals.css          # Theme tokens, fonts, and motion utilities
│   └── layout.js            # Shared shell, sidebar, reminder watcher
├── components/              # Reusable React UI components & modals
├── lib/                     # MongoDB cache, API error helper, constants, tracking
├── models/                  # Mongoose schemas (Application, Round, Resume, Reminder, ActivityLog)
├── android/                 # Native Kotlin + Jetpack Compose Android project
│   └── app/src/main/java/com/placed/app/
│       ├── data/            # Models, OkHttp ApiClient, SettingsStore
│       └── ui/              # M3 theme, shared components, all 6 screens
├── .env.example             # Environment variable template
├── placement_tracker.md     # Original MVP specification
└── package.json
```

---

## Prerequisites

- **Node.js** 18+ (tested on Node 24) and **npm**
- A **MongoDB Atlas** cluster (free M0 tier works)
- A **Gemini API key** from Google AI Studio (`https://aistudio.google.com/app/apikey`)
- For Android builds: **Android Studio** (includes JDK 21 JBR + Android SDK 36)

---

## Environment Variables

Copy `.env.example` to `.env.local` in the project root:

```env
# Required — MongoDB Atlas connection string
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/placed_app_db?retryWrites=true&w=majority

# Required for AI extraction — Gemini API key
GEMINI_API_KEY=your_gemini_api_key_here

# Optional — override default Gemini model (default: gemini-3.5-flash-lite)
# GEMINI_MODEL=gemini-3.5-flash-lite

# Optional — default backend URL baked into the Android app at Gradle build time
# (If omitted, enter your deployed URL in the app under Dashboard -> Settings)
# API_BASE_URL=https://your-deployment.vercel.app
```

Never commit `.env.local` — it is ignored by `.gitignore`.

---

## Running the Website Locally

1. **Install dependencies:**

   ```bash
   npm install
   ```

2. **Create `.env.local`** with your `MONGODB_URI` and `GEMINI_API_KEY`.

3. **Start the development server:**

   ```bash
   npm run dev
   ```

   Open `http://localhost:3000`.

4. **Production build & start:**

   ```bash
   npm run build
   npm run start
   ```

   *(Stop `npm run dev` before running `npm run build` so they don't overwrite the same `.next/` directory.)*

5. **Verify database connectivity:**

   Visit `http://localhost:3000/api/health` — it should return `{"ok":true,"server":"running","database":"connected",...}`.

---

## Deploying to Vercel

You need a deployed Next.js backend (such as Vercel) for the **Android app** to work away from your computer.

1. Push this repository to your GitHub account.
2. Go to [Vercel](https://vercel.com/) → **Add New → Project** → import your repository.
3. Keep the default **Next.js** framework settings (root directory = project root).
4. Under **Environment Variables**, add:
   - `MONGODB_URI` — your MongoDB Atlas connection string (include your database name before `?`, e.g., `/placed_app_db?retryWrites=true&w=majority`)
   - `GEMINI_API_KEY` — your Gemini API key
   - *(Optional)* `GEMINI_MODEL`
5. Click **Deploy**.
6. In **MongoDB Atlas → Security → Network Access**, allow Vercel's outbound connections (note: Vercel uses dynamic outbound IPs, so most setups use `0.0.0.0/0` paired with a strong random database user password).
7. Verify `https://<your-vercel-url>/api/health` returns `"ok": true, "database": "connected"`.

*(Note: You may see `npm warn Unknown env config "cache-dir"` in Vercel build logs — this comes from Vercel's build runner and can be safely ignored.)*

---

## Building & Installing the Android App

The Android app lives in the `android/` folder and uses **Material 3** with **Material Icons Rounded** (`androidx.compose.material:material-icons-extended`).

### Pointing the Android App to Your Own Vercel Deployment

Because this project is **not standalone**, configure your own deployed backend URL in either of two ways:

1. **At build time (recommended):** Add `API_BASE_URL=https://your-app.vercel.app` to root `.env.local` (or pass `-PAPI_BASE_URL=https://your-app.vercel.app` to Gradle). Gradle reads it automatically into `BuildConfig.API_BASE_URL` (no database or Gemini secrets are copied into the APK).
2. **At runtime (no rebuild needed):** Open the app → **Dashboard** → tap the **Settings** (gear) icon → enter your Vercel URL → **Test Connection** → **Save**.

### Option 1: Build with Android Studio

1. Open the **`android/`** folder in Android Studio.
2. Let Gradle sync complete (uses Gradle `8.13`, `compileSdk 36`, `minSdk 26`, JDK 17/21).
3. Run on an emulator or connected phone, or select **Build → Build Bundle(s) / APK(s) → Build APK(s)**.

### Option 2: Build from the Command Line (Windows PowerShell)

```powershell
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
.\android\gradlew.bat -p .\android assembleDebug --no-daemon
```

*(On macOS/Linux, set `JAVA_HOME` to your JDK 17/21 path and run `./android/gradlew -p ./android assembleDebug --no-daemon`.)*

The compiled debug APK is generated at:

```text
android/app/build/outputs/apk/debug/placed-app.apk
```

### Install on a Physical Phone

- Copy `placed-app.apk` to your phone and tap it to install, **or**
- With USB debugging enabled, run:

  ```powershell
  adb install android\app\build\outputs\apk\debug\placed-app.apk
  ```

---

## API Routes

| Endpoint | Methods | Purpose |
| --- | --- | --- |
| `/api/health` | `GET` | Server + MongoDB connection status |
| `/api/dashboard` | `GET` | Summary counts, recently updated apps, upcoming events |
| `/api/applications` | `GET`, `POST` | List (search/filter/sort) & create applications |
| `/api/applications/[id]` | `GET`, `PATCH`, `DELETE` | View, update/archive, cascade-delete application |
| `/api/applications/[id]/rounds` | `GET`, `POST` | List & add hiring rounds (+ auto reminders) |
| `/api/applications/[id]/rounds/reorder` | `PATCH` | Persist reordered hiring rounds |
| `/api/applications/[id]/activity` | `GET` | Chronological activity history |
| `/api/rounds/[roundId]` | `GET`, `PATCH`, `DELETE` | View, update, delete round (+ sync auto reminders) |
| `/api/resumes` | `GET`, `POST` | List (with usage counts) & create resume labels |
| `/api/resumes/[id]` | `GET`, `PATCH`, `DELETE` | View, edit/archive, guarded delete |
| `/api/reminders` | `GET`, `POST` | List (`?dueOnly=true` / `?applicationId=`) & create reminders |
| `/api/reminders/[id]` | `PATCH`, `DELETE` | Mark triggered or complete & remove / delete |
| `/api/ai/extract` | `POST` | In-memory Gemini extraction from email text or image/PDF |

---

## Security Note

This MVP intentionally omits authentication because it is designed for single-user personal use. Avoid sharing your deployed URL publicly without adding protection (such as Vercel Deployment Protection or an API key header), never commit `.env.local`, and use a strong unique password for your MongoDB Atlas database user.
