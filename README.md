# StatLab — research statistics, sample size and thesis reports

StatLab is a browser-based statistics package for PhD and postgraduate research. Its results are checked against published IBM SPSS output.

- **Data:** import Excel/CSV, set value labels and missing codes, compute scale scores, reverse code, recode.
- **Analysis:**
  - Descriptives, normality, crosstabs, t-tests, ANOVA with post-hoc tests, two-way ANOVA/ANCOVA, repeated measures.
  - Non-parametric tests, correlation, linear and logistic regression.
  - PROCESS-style mediation and moderation, factor analysis (KMO, CR, AVE, Harman), reliability.
  - Sample size and power.
- **Reports:** APA-style chapter with hypothesis table and references, as Word or PDF.
- **Cloud (optional):** sign in and save projects to Supabase.

The app is plain HTML and JavaScript, so it needs no build step.

---

## Files

| Path | What it is |
|---|---|
| `index.html`, `js/` | The app |
| `config.js` | **Your Supabase URL and public key go here** |
| `supabase/schema.sql` | Database tables, security rules and keep-alive function — run once in Supabase |
| `.github/workflows/keepalive.yml` | Pings Supabase every 2 days so the free project never pauses |
| `keepalive/last-ping.txt` | Updated monthly by the workflow (keeps the schedule active) |
| `.nojekyll` | Tells GitHub Pages to serve files as they are |

---

## Setup (about 15 minutes)

### 0. Re-using an old Supabase project? Clean it first
1. Run `supabase/01-inspect-old-database.sql` (read-only). It lists the old tables with row counts, the login accounts and the storage buckets.
2. Back up anything you still need (Table Editor → each table → Export → CSV). Delete the old files and buckets under **Storage**.
3. Run `supabase/02-clean-old-database.sql`. This step is **permanent**.
4. Continue with step 1.2 below (run `schema.sql`).

Never clean a project that a live app or a client still uses. Create a new free project instead; the free plan allows two.

### 1. Create the Supabase project
1. Go to <https://supabase.com> → **New project** (Free plan is fine). Choose region **Mumbai (ap-south-1)** for India.
2. Open **SQL Editor → New query**, paste the whole of `supabase/schema.sql`, press **Run**.
   The last line should return `{"ok": true, ...}`.
3. Open **Project Settings → API** (or **API Keys**) and copy:
   - **Project URL** — like `https://abcdefghijklmno.supabase.co`
   - **anon public** key (starts with `eyJ…`) — or the newer **publishable** key (starts with `sb_publishable_…`). Either works.
   - ⚠️ Never copy the `service_role` / secret key anywhere in this project.

### 2. Put the files on GitHub
1. On GitHub: **New repository** → name it `statlab` → **Public** (GitHub Pages is free for public repositories) → Create.
2. Upload the files. Choose one of these:
   - **Using git (recommended):**
     ```bash
     cd statlab
     git init
     git add .
     git commit -m "StatLab first version"
     git branch -M main
     git remote add origin https://github.com/YOUR-USERNAME/statlab.git
     git push -u origin main
     ```
   - **Using the website:** on the empty repository page click **uploading an existing file** and drag in everything from the folder.
     Folders that start with a dot (`.github`) are hidden on Mac and Windows and are often skipped. If `.github/workflows/keepalive.yml` doesn't appear, create it yourself:
     1. Click **Add file → Create new file**.
     2. Type `.github/workflows/keepalive.yml` as the name.
     3. Paste the file's contents and commit.

### 3. Connect the app to Supabase
Edit `config.js` on GitHub (pencil icon) and paste your values:
```js
window.STATLAB_CONFIG = {
  supabaseUrl: "https://abcdefghijklmno.supabase.co",
  supabaseAnonKey: "eyJhbGciOi...your anon or publishable key..."
};
```
Commit the change. The public key is meant to be visible in a website: the Row Level Security rules in `schema.sql` ensure each user can read only their own projects.

### 4. Turn on the https website (GitHub Pages)
1. Repository → **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to **Deploy from a branch**, **Branch** to `main`, and the folder to `/ (root)`. Click **Save**.
3. After 1–2 minutes your app is live at **`https://YOUR-USERNAME.github.io/statlab/`**.

### 5. Tell Supabase your website address (needed for sign-up emails)
Supabase → **Authentication → URL Configuration**:
- **Site URL:** `https://YOUR-USERNAME.github.io/statlab/`
- **Redirect URLs:** add the same address.

### 6. Switch on the keep-alive ping
1. Repository → **Settings → Secrets and variables → Actions → New repository secret**. Add two secrets:
   - `SUPABASE_URL` → your Project URL
   - `SUPABASE_ANON_KEY` → your anon / publishable key
2. Repository → **Settings → Actions → General → Workflow permissions** → select **Read and write permissions** → Save. This lets the monthly heartbeat commit.
3. Repository → **Actions** tab → if asked, click **I understand my workflows, go ahead and enable them**.
4. Click **Supabase keep-alive** → **Run workflow**. It should finish with a green tick, and the log shows `Supabase is awake.`

After this it runs by itself:
- Every 2 days at 08:53 IST it writes a row to the database, which counts as activity, so Supabase never pauses the project (free projects pause after 7 days without activity).
- On the 1st of every month it also commits `keepalive/last-ping.txt`. This is needed because GitHub switches off scheduled workflows in repositories with no activity for 60 days.
- If a ping ever fails, GitHub emails you. Open the Supabase dashboard, press **Restore** if the project was paused, then run the workflow again.

To check the pings in Supabase: **Table Editor → keepalive**. Pings older than 90 days are removed automatically.

---

## Using the cloud

- Click **Sign in** (top right) → **Create account**. Each scholar confirms their email once.
- **My cloud → Save to cloud** stores the whole project: data, variables, results and report settings.
- Only you can open your projects. **Save project** (a `.json` file) still works as an offline backup.
- The cloud works on the GitHub Pages site. The copy hosted inside Claude cannot connect to outside databases, so it saves only in the browser and to files.

## Security notes
- Row Level Security is on for every table. A signed-in user can read and change only rows where `owner` is their own user ID.
- The `keepalive` table cannot be read through the API. The public key can only call the `keepalive()` function.
- If you ever exposed the `service_role` key, rotate it in Supabase → Project Settings → API.

## Checking against SPSS
**Data → Load sample data → Benchmark: hsb2** loads the UCLA dataset whose SPSS output is published at <https://stats.oarc.ucla.edu/spss/whatstat/what-statistical-analysis-should-i-usestatistical-analyses-using-spss/>. For example:
- a one-sample t-test of `write` against 50 gives t = 4.140;
- a regression of `science` on `math female socst read` gives R = .699 and F = 46.695;

both exactly as SPSS prints.
