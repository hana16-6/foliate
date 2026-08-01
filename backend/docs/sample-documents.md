# Sample MongoDB Documents

Real documents from the `foliate` database, as stored (not as serialised by the
API). The API strips `_id`/`__v` and exposes a string `id` instead — see the
"as returned by the API" blocks.

---

## `users`

```json
{
  "_id": ObjectId("6a6e0d847bb37b969a14cf0d"),
  "name": "Alice Johnson",
  "email": "alice@example.com",
  "password": "$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy",
  "createdAt": ISODate("2026-08-01T15:15:18.230Z"),
  "updatedAt": ISODate("2026-08-01T15:15:18.230Z"),
  "__v": 0
}
```

As returned by the API (`password` is never serialised):

```json
{
  "id": "6a6e0d847bb37b969a14cf0d",
  "name": "Alice Johnson",
  "email": "alice@example.com",
  "createdAt": "2026-08-01T15:15:18.230Z",
  "updatedAt": "2026-08-01T15:15:18.230Z"
}
```

---

## `discussions`

```json
{
  "_id": ObjectId("6a6e0d867bb37b969a14cf1a"),
  "title": "Budget Calculation 2026",
  "startingValue": 1000,
  "createdBy": ObjectId("6a6e0d847bb37b969a14cf0d"),
  "createdAt": ISODate("2026-08-01T15:15:18.905Z"),
  "updatedAt": ISODate("2026-08-01T15:15:24.409Z"),
  "__v": 0
}
```

`updatedAt` is bumped whenever an operation in the discussion is created or
deleted, so `sortBy=updatedAt` orders by real activity.

As returned by `GET /api/discussions` (operation ids only):

```json
{
  "id": "6a6e0d867bb37b969a14cf1a",
  "title": "Budget Calculation 2026",
  "startingValue": 1000,
  "createdAt": "2026-08-01T15:15:18.905Z",
  "updatedAt": "2026-08-01T15:15:24.409Z",
  "createdBy": { "id": "6a6e0d847bb37b969a14cf0d", "name": "Alice Johnson" },
  "operations": [
    { "id": "6a6e0d877bb37b969a14cf1e" },
    { "id": "6a6e0d887bb37b969a14cf24" }
  ]
}
```

---

## `operations`

A **root** operation — `parentId` is `null`, so `beforeValue` is the
discussion's `startingValue` and `depth` is `0`:

```json
{
  "_id": ObjectId("6a6e0d877bb37b969a14cf1e"),
  "discussionId": ObjectId("6a6e0d867bb37b969a14cf1a"),
  "parentId": null,
  "title": "ADD 500",
  "operationType": "add",
  "value": 500,
  "beforeValue": 1000,
  "afterValue": 1500,
  "depth": 0,
  "createdBy": ObjectId("6a6e0d847bb37b969a14cf0d"),
  "createdAt": ISODate("2026-08-01T15:15:19.512Z"),
  "updatedAt": ISODate("2026-08-01T15:15:19.512Z"),
  "__v": 0
}
```

A **child** operation — `beforeValue` is the parent's `afterValue`:

```json
{
  "_id": ObjectId("6a6e0d887bb37b969a14cf24"),
  "discussionId": ObjectId("6a6e0d867bb37b969a14cf1a"),
  "parentId": ObjectId("6a6e0d877bb37b969a14cf1e"),
  "title": "MULTIPLY 2",
  "operationType": "multiply",
  "value": 2,
  "beforeValue": 1500,
  "afterValue": 3000,
  "depth": 1,
  "createdBy": ObjectId("6a6e0d8a7bb37b969a14cf30"),
  "createdAt": ISODate("2026-08-01T15:15:20.771Z"),
  "updatedAt": ISODate("2026-08-01T15:15:20.771Z"),
  "__v": 0
}
```

As returned by the API (the `user` virtual resolves `createdBy`):

```json
{
  "id": "6a6e0d887bb37b969a14cf24",
  "discussionId": "6a6e0d867bb37b969a14cf1a",
  "parentId": "6a6e0d877bb37b969a14cf1e",
  "title": "MULTIPLY 2",
  "operationType": "multiply",
  "value": 2,
  "beforeValue": 1500,
  "afterValue": 3000,
  "depth": 1,
  "isRoot": false,
  "createdAt": "2026-08-01T15:15:20.771Z",
  "updatedAt": "2026-08-01T15:15:20.771Z",
  "user": { "id": "6a6e0d8a7bb37b969a14cf30", "name": "Charlie Brown" }
}
```

---

## `GET /api/discussions/:id/tree`

```json
{
  "success": true,
  "data": {
    "id": "6a6e0d867bb37b969a14cf1a",
    "title": "Budget Calculation 2026",
    "startingValue": 1000,
    "createdAt": "2026-08-01T15:15:18.905Z",
    "updatedAt": "2026-08-01T15:15:24.409Z",
    "totalOperations": 6,
    "maxDepth": 3,
    "operations": [
      {
        "id": "6a6e0d877bb37b969a14cf1e",
        "parentId": null,
        "title": "ADD 500",
        "operationType": "add",
        "value": 500,
        "beforeValue": 1000,
        "afterValue": 1500,
        "depth": 0,
        "user": { "id": "6a6e0d847bb37b969a14cf0d", "name": "Alice Johnson" },
        "children": [
          {
            "id": "6a6e0d887bb37b969a14cf24",
            "parentId": "6a6e0d877bb37b969a14cf1e",
            "operationType": "multiply",
            "value": 2,
            "beforeValue": 1500,
            "afterValue": 3000,
            "depth": 1,
            "children": []
          }
        ]
      }
    ]
  }
}
```

---

## Indexes

```js
db.users.getIndexes();
// _id_, email_1 (unique)

db.discussions.getIndexes();
// _id_, updatedAt_-1, createdBy_1_updatedAt_-1

db.operations.getIndexes();
// _id_, discussionId_1_parentId_1, discussionId_1_depth_1_createdAt_1,
// parentId_1, createdBy_1_createdAt_-1
```
