# Foliate — Discussion Tree API

Express 5 + MongoDB backend for the Foliate frontend. Users create discussions
that start from a number, then apply arithmetic operations to any existing
node, producing a tree.

```
1000
├── +500  = 1500
│   ├── ×2    = 3000
│   │   └── −500 = 2500
│   │       └── ÷5   = 500
│   └── −250  = 1250
└── ÷4    = 250
```

**Stack:** Node 20+, Express 5, MongoDB, Mongoose 8, JavaScript (ESM), JWT,
bcrypt, express-validator, helmet, cors, morgan, dotenv.

---

## Install

```bash
npm install
```

```bash
cp .env.example .env
```

Fill in `.env` — `MONGODB_URI`, `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`
are required and the server refuses to boot without them. Generate secrets
with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

If your Atlas URI contains the literal `<DATABASE_PASSWORD>`, put the password
in the `DATABASE_PASSWORD` variable instead — it is substituted and
URL-encoded at startup, so special characters can't break the URI.

Seed demo data (three users, three discussions, twelve operations):

```bash
npm run seed:fresh
```

> **`seed:fresh` deletes every user, discussion and operation first** —
> including accounts you registered yourself. Use `npm run seed` to add the
> demo data without wiping anything.

Start it:

```bash
npm run dev
```

The API listens on `http://localhost:5000/api`. Check it with:

```bash
curl http://localhost:5000/api/health
```

**Demo accounts:** `alice@example.com`, `charlie@example.com`,
`diana@example.com` — password `password123`.

### Scripts

| Script | Does |
|---|---|
| `npm start` | Production start |
| `npm run dev` | nodemon with reload |
| `npm run seed` | Add demo data, keeping what's there |
| `npm run seed:fresh` | Wipe users/discussions/operations, then seed |

---

## Folder structure

```
backend/
├── app.js                      Express app: middleware, routes, error handling
├── server.js                   Boot, DB connect, graceful shutdown
├── .env.example
├── docs/
│   ├── foliate.postman_collection.json
│   └── sample-documents.md
└── src/
    ├── config/
    │   ├── constants.js        Operation types, sort whitelist, HTTP codes
    │   ├── env.js              Validated environment, fails fast
    │   └── paths.js            Upload directories and their public routes
    ├── controllers/            auth, user, discussion, operation, health
    ├── database/
    │   ├── connect.js          Memoized connection
    │   └── seed.js
    ├── middleware/             authenticate, validate-request, upload, not-found, error-handler
    ├── models/                 user, discussion, operation
    ├── routes/                 auth, user, discussion, operation, index
    ├── services/               auth, user, discussion, operation, tree, token
    ├── utils/                  errors, response, pagination, schema, string, logger
    └── validators/             auth, user, discussion, operation
```

---

## API

Base URL `/api`. Everything except `/health`, `/auth/register`, `/auth/login`
and `/auth/refresh-token` needs `Authorization: Bearer <accessToken>`.

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | Uptime and database state |
| POST | `/auth/register` | Create an account, returns tokens |
| POST | `/auth/login` | Sign in |
| POST | `/auth/refresh-token` | Exchange a refresh token for a new pair |
| GET | `/auth/me` | Current user with discussion/operation ids |
| PATCH | `/users/me` | Update your display name |
| POST | `/users/me/avatar` | Upload a profile picture (multipart, field `avatar`) |
| DELETE | `/users/me/avatar` | Remove your profile picture |
| GET | `/discussions` | Paginated, searchable, sortable list |
| POST | `/discussions` | Create |
| GET | `/discussions/:discussionId` | One discussion with its full flat operation list |
| GET | `/discussions/:discussionId/tree` | Nested tree |
| DELETE | `/discussions/:discussionId` | Delete, cascading to every operation |
| GET | `/operations` | Flat list, filter by `discussionId` |
| POST | `/operations` | Create a node |
| GET | `/operations/:operationId` | One operation |
| DELETE | `/operations/:operationId` | Delete, cascading to descendants |

**List query parameters:** `page`, `pageSize` (max 100), `title` (substring,
case-insensitive), `userId`, `sortBy` (`updatedAt` \| `createdAt` \| `title` \|
`startingValue`), `sortOrder` (`asc` \| `desc`). `/operations` also accepts
`discussionId`, `userId`, `operationType` and `parentId` (pass the literal
`null` for root operations).

### Profile pictures

Uploads go through multer to `backend/uploads/avatars/` and are served
statically from `/uploads`. Files are renamed to a random UUID with an
extension taken from an allow-list, never from the client's filename, so a
crafted name cannot traverse the filesystem. JPEG, PNG, WebP and GIF are
accepted up to 2 MB; anything else is a 400 naming the `avatar` field.
Replacing or removing a picture deletes the previous file.

The stored `avatarUrl` is server-relative (`/uploads/avatars/<uuid>.png`); the
frontend resolves it against `VITE_SERVER_URL`.

> `uploads/` is gitignored and lives on the server's filesystem, so it will not
> survive a deploy to an ephemeral host. Swap the multer storage engine for S3
> or similar before running this in production.

Import `docs/foliate.postman_collection.json` into Postman. Run **Auth /
Login** first — it stores the tokens and ids into collection variables that
every other request reads.

### Response envelope

Success:

```json
{ "success": true, "message": "Discussion created", "data": { } }
```

List:

```json
{
  "success": true,
  "data": [],
  "meta": { "total": 3, "page": 1, "pageSize": 10, "totalPages": 1,
            "hasNextPage": false, "hasPreviousPage": false }
}
```

Failure:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [{ "field": "value", "message": "Cannot divide by zero" }]
}
```

Codes: `400` validation and bad input, `401` missing/expired token, `403` not
the author, `404` missing resource, `409` duplicate email, `500` unexpected.
Stack traces are included outside production only.

---

## Data model

### Discussion

| Field | Type | Notes |
|---|---|---|
| `title` | String | 3–100 characters |
| `startingValue` | Number | The tree's root value; must be finite |
| `createdBy` | ObjectId → User | |
| `createdAt` / `updatedAt` | Date | `updatedAt` is bumped on any operation change |

### Operation

| Field | Type | Notes |
|---|---|---|
| `discussionId` | ObjectId → Discussion | |
| `parentId` | ObjectId → Operation \| null | `null` means a root operation |
| `operationType` | `add` \| `subtract` \| `multiply` \| `divide` | |
| `value` | Number | The operand |
| `beforeValue` | Number | Parent's `afterValue`, or the discussion's `startingValue` |
| `afterValue` | Number | The computed result |
| `depth` | Number | 0 for roots, capped by `MAX_TREE_DEPTH` |
| `title` | String | Defaults to `"MULTIPLY 3"` style |
| `createdBy` | ObjectId → User | Exposed as the `user` virtual |

### User

| Field | Type | Notes |
|---|---|---|
| `name` | String | 2–100 characters |
| `email` | String | Unique, lowercased |
| `password` | String | bcrypt hash, `select: false`, never serialised |
| `avatarUrl` | String \| null | Server-relative path to the uploaded picture |

**There is no persisted ROOT node.** `startingValue` lives on the discussion,
and operations with `parentId: null` are the roots. `GET /:id/tree` synthesises
the wrapper in the response only. This keeps a fresh discussion at zero
operations, which is what the frontend expects.

### Business rules

- `add` / `subtract` / `multiply` / `divide` applied to `beforeValue`.
- Division by zero is rejected with a 400 naming the `value` field — checked in
  the validator *and* in the service, so internal callers can't bypass it.
- Results that overflow to `Infinity` are rejected.
- A branch cannot grow past `MAX_TREE_DEPTH` (default 10).
- Deleting an operation deletes its whole subtree; deleting a discussion
  deletes every operation in it.
- Only the author may delete a discussion or an operation.

### Indexes

`users`: unique on `email`.
`discussions`: `{ updatedAt: -1 }`, `{ createdBy: 1, updatedAt: -1 }`.
`operations`: `{ discussionId, parentId }`, `{ discussionId, depth, createdAt }`,
`{ parentId }`, `{ createdBy, createdAt }`.

Title search uses a case-insensitive substring regex to match the frontend's
`includes()` semantics. A text index is deliberately absent — an unanchored
regex cannot use one.

---

## Connecting the frontend

In `frontend/.env`:

```
VITE_SERVER_URL=http://localhost:5000
```

The client appends `/api` itself. Add the frontend's origin to
`ALLOWED_ORIGINS` in the backend `.env` (an empty list allows every origin,
which is fine for local development but not for production).

---

## Notes and limitations

- **No transactions on cascade deletes.** Multi-document transactions need a
  replica set. Children are deleted before parents, so a mid-failure leaves a
  recoverable empty discussion rather than orphaned operations.
- **No `PATCH` for operations.** Editing a node's value would require
  recalculating every descendant; the endpoint is not implemented.
- **No "end discussion" or user-switching endpoints.**
- Access tokens last 15 minutes, refresh tokens 7 days. Refresh tokens are
  stateless and not revocable — add a store if you need sign-out everywhere.
