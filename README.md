# Foliate — Discussion Trees

A full-stack app for collaborative mathematical exploration. Start a discussion with a number, then branch off it: every operation you apply to a value creates a child node, so a discussion grows into a tree of alternative calculation paths rather than a single running total.

```
1000
├── +500  = 1500
│   ├── ×2    = 3000
│   │   └── −500 = 2500
│   │       └── ÷5   = 500
│   └── −250  = 1250
└── ÷4    = 250
```

Anyone can branch from any node, so a single starting value can be explored several ways at once — each branch keeping its own history of who changed what.

---

## Stack

**Frontend** — React 19, TypeScript, Vite, Ant Design 6, Tailwind 4, React Router 7, React Flow
**Backend** — Node 20+, Express 5, MongoDB, Mongoose 8, JavaScript (ESM)
**Auth** — JWT access + refresh tokens, bcrypt
**Uploads** — multer (profile pictures)

---

## Features

- **Tree-structured discussions** — apply `add`, `subtract`, `multiply` or `divide` to any node; each result becomes a new branch point
- **Two views** — a nested timeline and an interactive React Flow graph
- **Accounts** — register, sign in, silent token refresh, protected routes
- **Attribution** — every operation records who added it
- **Search, pagination and sorting** on the discussions list, all server-side
- **Profile pictures** — upload, replace, remove
- **Cascade deletes** — removing a node removes its whole subtree; removing a discussion removes everything in it
- **Light and dark themes**

### Rules the server enforces

- Division by zero is rejected before it reaches the database
- Results that overflow to `Infinity` are rejected
- A branch cannot grow deeper than 10 levels
- Only the author can delete a discussion or an operation
- A discussion's `updatedAt` is bumped whenever its tree changes, so "recently active" sorting is meaningful

---

## Repository layout

```
foliate/
├── frontend/          React app (deploys to Vercel)
├── backend/           Express API (deploys to Render)
├── DEPLOYMENT.md      Step-by-step guide to going live
└── README.md
```

Each half has its own `package.json` and runs independently. The backend has its own [README](backend/README.md) with full API documentation.

---

## Running it locally

You need Node 20+ and a MongoDB database (local `mongod` or a free Atlas cluster).

### Backend

```bash
cd backend && npm install && cp .env.example .env
```

Fill in `.env` — `MONGODB_URI`, `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` are required, and the server refuses to boot without them. Generate the secrets with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Load some demo data, then start it:

```bash
cd backend && npm run seed:fresh && npm run dev
```

The API listens on `http://localhost:5000/api`. Demo accounts: `alice@example.com`, `charlie@example.com`, `diana@example.com` — password `password123`.

> `seed:fresh` **deletes every user, discussion and operation first.** Use `npm run seed` to add demo data without wiping anything.

### Frontend

```bash
cd frontend && npm install && cp .env.example .env
```

The default `VITE_SERVER_URL=http://localhost:5000` matches the backend above.

```bash
cd frontend && npm run dev
```

Open `http://localhost:5173`.

---

## API at a glance

Base URL `/api`. Everything except `/health` and the register/login/refresh routes requires `Authorization: Bearer <accessToken>`.

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | Uptime and database state |
| POST | `/auth/register` · `/auth/login` | Returns tokens and the user |
| POST | `/auth/refresh-token` | Exchange a refresh token for a new pair |
| GET | `/auth/me` | Current user |
| PATCH | `/users/me` | Update display name |
| POST | `/users/me/avatar` | Upload a profile picture |
| DELETE | `/users/me/avatar` | Remove it |
| GET | `/discussions` | Paginated, searchable, sortable |
| POST | `/discussions` | Create |
| GET | `/discussions/:id` | One discussion with its flat operation list |
| GET | `/discussions/:id/tree` | The same data, nested |
| DELETE | `/discussions/:id` | Delete, cascading to every operation |
| GET | `/operations` | Flat list; filter by `discussionId` or `userId` |
| POST | `/operations` | Create a node |
| GET | `/operations/:id` | One operation |
| DELETE | `/operations/:id` | Delete, cascading to descendants |

A Postman collection covering all of it is at [`backend/docs/foliate.postman_collection.json`](backend/docs/foliate.postman_collection.json). Import it and run **Auth → Login** first; it stores the tokens into collection variables that every other request reads.

Responses use one envelope throughout:

```json
{ "success": true, "data": {} }
```

```json
{ "success": false, "message": "Validation failed",
  "errors": [{ "field": "value", "message": "Cannot divide by zero" }] }
```

---

## Design notes

**No root node is stored.** The starting value lives on the discussion, and operations with `parentId: null` are the roots of the tree. `GET /discussions/:id/tree` synthesises the wrapper in the response only. This keeps a freshly created discussion at zero operations, and means the starting value can't drift from the tree that grows out of it.

**Both `beforeValue` and `afterValue` are stored on every node** rather than derived on read. Rendering a tree would otherwise mean walking to the root for each node on every request.

**Title search uses a case-insensitive substring regex**, matching the frontend's semantics. There is deliberately no text index — an unanchored regex cannot use one, so it would be an index that never gets hit.

---

## Known limitations

- **Uploaded avatars are stored on the server's filesystem.** They will not survive a deploy to a host with an ephemeral disk. See [DEPLOYMENT.md](DEPLOYMENT.md) for the options.
- **Operations cannot be edited**, only added and deleted. Changing a node's value would require recalculating every descendant.
- **Cascade deletes do not run in a transaction**, which would require a replica set. Children are deleted before parents, so a mid-failure leaves a recoverable empty discussion rather than orphaned operations.
- **Refresh tokens are stateless** and cannot be revoked before they expire.
- The `/switch-user` page is an unimplemented stub.

---

## Deploying

See [DEPLOYMENT.md](DEPLOYMENT.md) — frontend to Vercel, backend to Render, database on Atlas, including the ordering the two halves need and the avatar-storage decision to make first.
