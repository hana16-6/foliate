# Deploying Foliate

Frontend → **Vercel**. Backend → **Render**. Database → **MongoDB Atlas** (already running).

There is one decision to make before you start, covered in [Step 0](#step-0-decide-where-avatars-live).

---

## The order matters

The two halves reference each other by URL, so there is a chicken-and-egg problem. Deploy in this order:

1. Push to GitHub
2. Deploy the **backend** → you get `https://foliate-api.onrender.com`
3. Set `VITE_SERVER_URL` to that URL on Vercel, deploy the **frontend** → you get `https://foliate.vercel.app`
4. Add the Vercel URL to the backend's `ALLOWED_ORIGINS` → redeploy the backend

Skipping step 4 means every API call fails with a CORS error even though both halves are up.

---

## Step 0: Decide where avatars live

This is the only thing that genuinely blocks a clean deploy.

Profile pictures currently save to `backend/uploads/avatars/` on the server's filesystem. **Render's disk is ephemeral** — it is wiped on every deploy, restart, and (on the free tier) every time the service spins down after 15 minutes of inactivity. Uploaded pictures would vanish, and the `<img>` tags would 404 while the database still points at them.

Three ways out:

| Option | Cost | Code change | Notes |
|---|---|---|---|
| **Cloudinary** (recommended) | Free tier | ~30 lines — swap multer's storage engine | Images served from their CDN. Survives everything. Works on any host. |
| **Render persistent disk** | Paid instance + disk | None | Simplest, but requires leaving the free tier, and a disk pins you to one instance. |
| **Base64 in MongoDB** | Free | ~40 lines — store a data URI instead of a file | No third service. Adds ~50–150 KB per user document. |

**Recommendation: Cloudinary.** It keeps the whole stack on free tiers and is the only option that stays correct if you later move hosts.

If you want to ship *today* and deal with this later, deploying as-is works — uploads just don't persist. Everything else (auth, discussions, operations, trees) is unaffected. You can always disable the upload button until it's sorted.

---

## Step 1: Prepare the repository

There is no git repo yet, and two things need fixing first.

### 1a. The root `.gitignore` currently excludes the backend

`foliate/.gitignore` says:

```
*
!frontend/
!frontend/**
!.gitignore
```

That ignores everything except the frontend — `backend/` would never be committed. It needs to allow both. (Already updated; see [Changes I made](#changes-i-made).)

### 1b. `frontend/.env` is not ignored

It only holds `VITE_SERVER_URL`, which is not a secret — Vite bakes it into the public bundle regardless. But committing it hardcodes `localhost:5000` into the repo and will confuse the Vercel build. (Already added to `frontend/.gitignore`.)

### 1c. Confirm no secrets are staged

`backend/.env` holds your Atlas password and both JWT secrets. It is covered by `backend/.gitignore`. **Verify before your first push:**

```bash
git status --porcelain | grep -E "\.env$"
```

That must print nothing. If it prints `backend/.env`, stop and fix the ignore file — do not push.

### 1d. Exclude the reference folders

`lovable/` is the original Lovable export and has its own `.git` directory; committing it would create a broken nested repo. It's reference material, not part of the app.

### 1e. Create the repo

```bash
git init -b main
```

```bash
git add . && git status
```

Read that file list carefully before committing. You should see `frontend/`, `backend/`, `DEPLOYMENT.md` — and **no** `.env`, `node_modules/`, `uploads/`, or `lovable/`.

```bash
git commit -m "Discussion Tree app: React frontend + Express/MongoDB backend"
```

Create an empty repo on GitHub (no README, no .gitignore — you already have both), then:

```bash
git remote add origin https://github.com/<you>/foliate.git && git push -u origin main
```

> **Monorepo vs two repos.** This guide assumes one repo with both folders — Vercel and Render each point at a subdirectory, which both support natively. Two separate repos also work and need no config changes; you'd just push each folder independently.

---

## Step 2: Lock down MongoDB Atlas

1. **Network Access → Add IP Address → Allow access from anywhere (`0.0.0.0/0`).**
   Render's free tier has no static outbound IP, so an allow-list is not possible. Your database is still protected by its username and password.
2. **Rotate the database password.** The current one has been sitting in a plaintext file on your machine and pasted through a chat session. Before the app is public, generate a new one in Atlas → Database Access, and update `DATABASE_PASSWORD` in your local `.env` and in Render.
3. **Generate fresh JWT secrets for production.** Don't reuse your development ones:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Run it twice — once for `JWT_ACCESS_SECRET`, once for `JWT_REFRESH_SECRET`. They must differ from each other.

---

## Step 3: Deploy the backend to Render

**New → Web Service → connect your GitHub repo.**

| Setting | Value |
|---|---|
| **Root Directory** | **`backend`** |
| Runtime | Node |
| Build Command | `npm install` |
| Start Command | `npm start` |
| Health Check Path | `/api/health` |
| Instance Type | Free (see caveat below) |

> **Root Directory is the one that catches everyone.** Leave it blank and Render runs `npm install` at the repo root, where there is no `package.json`, and the build dies with:
>
> ```
> npm error path /opt/render/project/src/package.json
> npm error enoent Could not read package.json
> ```
>
> It is under Settings → Build & Deploy → Root Directory, not on the creation form's first screen.

The Node version is pinned to 22 by `backend/.node-version`. Don't set a `NODE_VERSION` environment variable — it overrides the file. Without the pin, Render resolves `engines: ">=20"` to the newest build it has (Node 26 at time of writing), which has no prebuilt `bcrypt` binary and forces a source compile.

**Environment variables** (Render → Environment). Copy from `backend/.env.example`, using the *rotated* values from Step 2:

```
NODE_ENV=production
MONGODB_URI=mongodb+srv://foliate:<DATABASE_PASSWORD>@cluster0.apbflez.mongodb.net/foliate?retryWrites=true&w=majority&appName=Cluster0
DATABASE_PASSWORD=<your new Atlas password>
JWT_ACCESS_SECRET=<new secret>
JWT_REFRESH_SECRET=<new secret>
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
ALLOWED_ORIGINS=http://localhost:5173
BCRYPT_SALT_ROUNDS=10
DEFAULT_PAGE_SIZE=10
MAX_PAGE_SIZE=100
MAX_TREE_DEPTH=10
```

Leave `ALLOWED_ORIGINS` as-is for now; you'll add the Vercel domain in Step 5. **Do not set `PORT`** — Render injects it, and `src/config/env.js` already reads `process.env.PORT`.

Deploy, then confirm it's alive:

```bash
curl https://<your-service>.onrender.com/api/health
```

You want `{"success":true,"data":{"status":"ok","database":"connected",...}}`. If `database` says anything else, the Atlas URI or password is wrong — check the Render logs.

### Free tier caveat

Render's free web services **spin down after 15 minutes of inactivity**, and the next request takes roughly 50 seconds while the container cold-starts. Your first page load after a quiet period will look like the app is broken. Options: accept it for a demo, upgrade to a paid instance, or ping `/api/health` every 10 minutes from a free cron service (UptimeRobot, cron-job.org).

### Seeding production

Optional, and only if you want the demo accounts live. Render Shell (paid) or run it locally against the production URI:

```bash
npm run seed
```

**Never run `npm run seed:fresh` against production** — it deletes every user, discussion, and operation, including real accounts.

---

## Step 4: Deploy the frontend to Vercel

**Add New → Project → import the same repo.**

| Setting | Value |
|---|---|
| Framework Preset | Vite |
| Root Directory | `frontend` |
| Build Command | `npm run build` (default) |
| Output Directory | `dist` (default) |

**Environment variable:**

```
VITE_SERVER_URL = https://<your-service>.onrender.com
```

Origin only — no trailing `/api`. The client appends `/api` itself.

Two things that will bite you if missed:

- **`VITE_SERVER_URL` is read at build time**, not runtime. Changing it later requires a redeploy, not just a restart.
- **If it's missing, you get a blank white page**, not an error message. `src/utils/env.utils.ts` throws on module load when the variable is undefined. If your deployed site is blank, check this first — the browser console will show `The VITE_SERVER_URL environment variable is not defined`.

`frontend/vercel.json` handles SPA routing (already created; see below). Without it, refreshing on `/discussions/abc123` returns a Vercel 404, because the router is client-side and Vercel looks for a file at that path.

---

## Step 5: Connect the two

Back in Render → Environment, update:

```
ALLOWED_ORIGINS=https://<your-project>.vercel.app
```

Comma-separated for several. Add `http://localhost:5173` too if you still develop locally against the deployed API. Save — Render redeploys automatically.

Then test the live site: register an account, create a discussion, add an operation, delete one.

> **Preview deployments.** Vercel gives every branch and PR a unique URL like `foliate-git-feat-x-you.vercel.app`. Those are not in `ALLOWED_ORIGINS`, so previews will fail CORS. If you want them working, change the `origin` callback in `backend/app.js` to also accept any origin ending in `.vercel.app`:
>
> ```js
> const isVercelPreview = origin.endsWith('.vercel.app');
> if (CONFIG.ALLOWED_ORIGINS.includes(origin) || isVercelPreview) {
>   return callback(null, true);
> }
> ```
>
> That is a deliberate loosening — it trusts every Vercel-hosted site, not just yours. Fine for a personal project, not for anything handling real user data.

---

## Changes I made

- **`foliate/.gitignore`** — rewritten so `frontend/` *and* `backend/` are both committed, while `node_modules/`, `.env` files, `uploads/`, and the `lovable/` reference folder stay out.
- **`frontend/.gitignore`** — added `.env` and `.env.*` (keeping `.env.example`).
- **`frontend/vercel.json`** — SPA rewrite so deep links and refreshes resolve to `index.html`.

Nothing was pushed anywhere. The repo is not initialised — Step 1e is yours to run.

---

## Cost summary

| Piece | Free option | If you outgrow it |
|---|---|---|
| Frontend (Vercel) | Free Hobby tier is generous for this | — |
| Backend (Render) | Free, but sleeps after 15 min | Paid instance for always-on |
| Database (Atlas) | M0 free, 512 MB | M10+ |
| Avatars (Cloudinary) | Free tier | Paid tier |

A fully free deployment is realistic here; the only real compromise is the backend cold start.

---

## If something breaks

| Symptom | Cause |
|---|---|
| Blank white page | `VITE_SERVER_URL` not set on Vercel |
| "Cannot reach the server" toast | Backend asleep (wait ~50s) or wrong `VITE_SERVER_URL` |
| CORS error in console | Vercel domain missing from `ALLOWED_ORIGINS` |
| 404 on refresh of a deep link | `vercel.json` missing or Root Directory wrong |
| Build exits 254, `ENOENT ... /opt/render/project/src/package.json` | Root Directory not set to `backend` |
| `node-pre-gyp` / `gyp ERR!` during install | Node version too new for bcrypt's prebuilds — check `.node-version` is being honoured |
| Backend won't boot | Missing required env var — Render logs name it exactly |
| `database: "disconnected"` on `/api/health` | Atlas IP allow-list, or wrong password |
| Avatars 404 after a redeploy | Expected on ephemeral disk — see Step 0 |
