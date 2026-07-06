# Discipleship Tracker

A PWA for churches to manage evangelism, follow-up, discipleship, attendance, and reporting.

## What's actually built in this pass

- Email/password auth (Firebase Auth) with role-based access (administrator / worker)
- Account approval workflow: first registered user auto-becomes an active administrator;
  everyone after that is `pending` until an admin approves them
- Idle-timeout auto-logout (20 min, configurable in `AuthContext.tsx`)
- Audit log writes on every create/update/delete and login/logout (viewer UI not built — see Deferred)
- Disciple CRUD, **shared assignment** — a disciple can be attached to multiple
  workers (`assignedWorkerIds: string[]`), any of them can view/edit, and any assigned
  worker can add or remove other workers from that disciple. Scoped both client-side
  (`discipleService.ts`) and server-side (`firestore.rules` — the rules are the real
  security boundary, not the client filter)
- Evangelism log with full field set from the spec, linked to disciples
- Follow-up tracker with scheduled/completed status and disciple sync
- Attendance sessions with per-disciple attendance-rate calculation
- Admin panel: approve/reject requests, promote/demote roles, suspend/reactivate users
- CSV export on the disciple directory
- Light/dark mode, responsive layout, floating action button
- PWA: installable, app-shell precached, Firestore offline persistence (IndexedDB) so
  reads/writes work offline and sync automatically on reconnect

## Deferred (per your instruction — not built)

- **Google Calendar sync** — needs an OAuth consent screen + server-side token
  storage/refresh. Not a client-only feature.
- **Bulk / scheduled email** — needs Cloud Functions on the Blaze (paid) plan plus a
  scheduler. EmailJS (client-side) only works for single transactional sends.

## Known gaps / cut corners (be aware before calling this "done")

1. **Excel/PDF export**: only CSV is implemented. Excel/PDF need a library
   (e.g. `exceljs`, `pdf-lib`) wired into the export button — not done.
2. **Analytics/charts**: dashboard shows counts, not charts. No charting library wired in.
3. **Audit log viewer**: logs are written but there's no admin screen to read them yet.
4. **Concurrent-edit conflicts are now a real risk, not an edge case.** Since disciples
   can be shared by multiple workers, two workers editing the same disciple while both
   are offline is an expected scenario, not a rare one. Firestore's offline cache is
   last-write-wins — the second sync silently overwrites the first with no merge and no
   warning at the time it happens. What's implemented: a `lastEditedBy` / `lastEditedAt`
   field shown on the disciple profile, so you can see *after the fact* who made the
   last change that survived. What's NOT implemented: any warning at edit time, any
   merge of conflicting fields, or any record of what the overwritten edit contained.
   If two workers routinely edit the same disciples, budget for building real conflict
   handling (field-level version checks, or a "pending changes" queue) before relying on
   this in production.
5. **Bundle size**: ~968 KB minified, mostly Firebase SDK. Works fine, but if load time
   on slow connections matters, this needs code-splitting (dynamic imports per route).
6. **Approval email**: the admin panel has a comment marking where to call EmailJS —
   it's not wired because it needs your EmailJS service/template IDs first.
7. **Firestore composite indexes**: `firestore.indexes.json` lists the ones the queries
   need. If you skip deploying them, list queries that combine a `where` + `orderBy`
   will throw at runtime with a console link to auto-create the index — that's normal,
   just click the link once per query in dev, or `firebase deploy --only firestore:indexes`.

## Setup

```bash
npm install
cp .env.example .env   # fill in Firebase config from Firebase Console
npm run dev
```

### Firebase project setup
1. Create a Firebase project → enable **Authentication (Email/Password)** and **Firestore**.
2. Copy your web app config into `.env`.
3. Deploy rules and indexes:
   ```bash
   npm install -g firebase-tools
   firebase login
   firebase init firestore   # point at existing firestore.rules / firestore.indexes.json
   firebase deploy --only firestore:rules,firestore:indexes
   ```
4. Register the first account in the app — it's auto-activated as administrator.
   Every account after that needs approval from the Admin Panel.

### Deploy
- **Netlify**: connect the repo, `netlify.toml` is already configured. Add the `VITE_*`
  env vars in Netlify's dashboard.
- **Vercel**: connect the repo, `vercel.json` is already configured. Add the same env vars.

## Architecture notes

- `src/services/*` — all Firestore reads/writes live here, never called directly from
  components. If you add a new collection, add a service file, don't inline `getDocs` in
  a page.
- `src/firebase/config.ts` — Firestore is initialized with `persistentLocalCache` +
  multi-tab manager. This is what makes offline mode work; don't swap it back to
  `getFirestore()` or you'll lose offline support.
- `firestore.rules` is the actual security boundary. The `role === 'worker'` filters in
  the service files are for UX (so a worker's queries don't need to fetch-then-filter
  everything) — never rely on them for security.
- Role and status live on `users/{uid}` in Firestore, not in Firebase Auth custom claims.
  That means role changes take effect immediately (no token refresh needed) but every
  rule check does a `get()` on the user doc — fine at hundreds of users, worth revisiting
  with custom claims if you scale to tens of thousands of concurrent rule evaluations.
