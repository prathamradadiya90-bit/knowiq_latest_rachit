# KnowIQ Firestore Security Specification (Phase 0)

## 1. Data & Access Invariants

1. **Global Default Deny**: Every unmatched path under `/databases/{database}/documents` is explicitly denied (`allow read, write: if false`).
2. **Email Verification Gate on Writes**: Every `create`, `update`, and `delete` across all collections requires `request.auth != null && request.auth.token.email_verified == true`.
3. **Strict PII Isolation (Split Collection)**:
   - User email and Google display name reside ONLY in `/users/{userId}/private/{docId}` (owner-only read/write).
   - Public-readable `/leagueEntries/{userId}` and `/challenges/{roomCode}` contain ZERO email, phone, photo blobs, or birth/age metadata.
4. **Owner-Only User Progress (`/users/{userId}`)**:
   - Only `request.auth.uid == userId` may `get`, `list`, `create`, `update`, or `delete`.
   - `userId` and `createdAt` are immutable after creation.
   - `createdAt == request.time` on create; `updatedAt == request.time` on create and update.
5. **Bounded Weekly Cohort Leagues (`/leagueEntries/{userId}`)**:
   - Any signed-in user can `get` a single entry or `list` up to 30 entries (`request.query.limit <= 30`) for weekly standings.
   - Only the verified owner (`request.auth.uid == userId`) can `create`, `update`, or `delete` their own entry.
   - Numeric bounds prevent score overflow (`weeklyXp` 0..500000, `skillIndex` 60..160, `leagueTier` 1..5).
   - Under-13 Safe Explorer profiles never write to `/leagueEntries` or `/challenges` (enforced client-side + deletion on age switch).
6. **Seeded Multiplayer Duels (`/challenges/{roomCode}`)**:
   - Single-document `get` allowed for authenticated users holding the room share code (`isValidId(roomCode)`).
   - `list` strictly scoped to `request.auth.uid in resource.data.participantUids` with `request.query.limit <= 20`.
   - Immutable match parameters: `hostUid`, `seed`, `mode`, `worldId`, `questionCount`, `timeLimitSeconds`, `createdAt`.
   - Terminal lock: once `existing().status == 'FINISHED'`, all further updates are denied.
   - Three explicit update actions with `affectedKeys().hasOnly(...)`:
     - Guest Join (`WAITING` -> `ACTIVE`, `guestUid != hostUid`, `participantUids.size() == 2`).
     - Host Finish (`hostFinished: false -> true`, sets `FINISHED` + `winnerUid` only when `guestFinished == true`).
     - Guest Finish (`guestFinished: false -> true`, sets `FINISHED` + `winnerUid` only when `hostFinished == true`).
   - Delete restricted to host while `status == 'WAITING'`.

## 2. Adversarial "Dirty Dozen" Attack Payloads to Block

1. **Unverified / Unauthenticated Write**: Unauthenticated client or unverified token attempts to create `/users/u1`, `/leagueEntries/u1`, or `/challenges/DUEL-1234` -> **BLOCKED** by `isVerifiedUser()`.
2. **Cross-User Progress Tampering**: User B tries to read or update `/users/userA` or `/users/userA/private/account` -> **BLOCKED** by `isOwner(userId)`.
3. **Leaderboard Mass Scraping**: Client queries `/leagueEntries` with `limit(500)` or no limit -> **BLOCKED** by `request.query.limit != null && request.query.limit <= 30`.
4. **Leaderboard Score Spoofing / Overflow**: User writes `weeklyXp: 999999999` or `leagueTier: 99` or `skillIndex: 500` -> **BLOCKED** by numeric range checks in `isValidLeagueEntry()`.
5. **Timestamp Forgery / Backdating**: Client supplies a client-clock timestamp instead of `serverTimestamp()` for `createdAt` or `updatedAt` -> **BLOCKED** by `== request.time`.
6. **Immutable Field Mutation**: User updates `createdAt` or `userId` on `/users/{uid}`, or alters `seed` / `hostUid` / `questionCount` on an active `/challenges/{roomCode}` -> **BLOCKED** by explicit immutability + `affectedKeys().hasOnly(...)`.
7. **Self-Duel Exploit**: Host attempts to join their own `WAITING` duel room as `guestUid` -> **BLOCKED** by `incoming().guestUid != existing().hostUid`.
8. **Score Re-Submission After Finishing**: Host or guest tries to overwrite `hostScore` / `guestScore` after `hostFinished == true` or `guestFinished == true`, or after `status == 'FINISHED'` -> **BLOCKED** by `existing().status != 'FINISHED'` and `existing().hostFinished == false`.
9. **Unauthorized Room Hijack**: Third-party User C attempts to overwrite `guestUid` on an already `ACTIVE` duel room -> **BLOCKED** because Guest Join requires `existing().status == 'WAITING'` and `!('guestUid' in existing())`.
10. **Premature Winner Declaration**: Host finishes first while `guestFinished == false` and tries to set `status: 'FINISHED'` and `winnerUid: hostUid` -> **BLOCKED** because `FINISHED` requires the opponent's `*Finished == true`.
11. **Unexpected Field / Payload Stuffing**: Client injects extra keys (`isAdmin: true`, `customPhotoDataUrl: "data:image/..."` or huge 500KB string) into `/users/{uid}`, `/leagueEntries/{uid}`, or `/challenges/{roomCode}` -> **BLOCKED** by `keys().hasOnly(...)` and `.size()` limits.
12. **Duel Room Enumeration**: User tries to `list` all `/challenges` without filtering by `participantUids` -> **BLOCKED** by `request.auth.uid in resource.data.participantUids`.
