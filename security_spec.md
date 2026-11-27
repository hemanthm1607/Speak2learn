# Speak2Learn Firestore Security Specification (Phase 0 Security TDD)

## 1. Data Invariants
1. **Strict Single-Tenant Account Isolation:** Every document under `/users/{userId}` and its subcollections (`progress`, `quizResults`, `customLessons`, `chatMessages`) is strictly private to the authenticated, email-verified user whose `request.auth.uid == userId`.
2. **Master Gate Enforcement:** No subcollection document (`progress`, `quizResults`, `customLessons`, `chatMessages`) may be created or updated unless the parent `/users/{userId}` account document exists.
3. **Immutable Identity & Timestamps:** `uid` must always equal `request.auth.uid` and the path `{userId}`, and `uid` + `createdAt` can never be mutated after creation. All `createdAt`/`updatedAt` timestamps must strictly equal `request.time`.
4. **No Shadow Fields or Privilege Escalation:** Every `create` enforces `hasAll(...) && hasOnly(...)`; every `update` validates `isValid[Entity](incoming())` and strictly allowlists mutable keys via `affectedKeys().hasOnly(...)`. No client-writable `role` or `isAdmin` fields exist.
5. **Immutable Audit Records:** `quizResults` and `chatMessages` cannot be updated after creation (preventing retroactive score tampering or message rewriting).
6. **Bounded Resource Sizes:** Every string field, path ID (`^[a-zA-Z0-9_\-]+$`, max 128 chars), and array field enforces explicit `.size()` caps to prevent Denial-of-Wallet attacks.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. **Unauthenticated Read (`GET /users/uidA`):** `auth = null` -> Denied by `isSignedIn()`.
2. **Cross-User PII Read (`GET /users/uidB` as `uidA`):** `auth.uid = 'uidA'` reading `uidB` -> Denied by `isOwner(userId)`.
3. **Unverified Email Write (`CREATE /users/uidA` with `email_verified: false`):** Denied by `isVerifiedUser()`.
4. **Identity Spoofing (`CREATE /users/uidA` with `uid: 'uidB'`):** Denied by `data.uid == request.auth.uid`.
5. **Shadow Field / Role Injection (`CREATE /users/uidA` with `{ ..., isAdmin: true, role: 'admin' }`):** Denied by `keys().hasOnly(...)`.
6. **Client Timestamp Forgery (`CREATE /users/uidA` with `createdAt: '2020-01-01'`):** Denied by `incoming().createdAt == request.time`.
7. **Immutable Field Mutation (`UPDATE /users/uidA` changing `uid` or `createdAt`):** Denied by `affectedKeys().hasOnly(...)` + immutability check.
8. **Value Poisoning on Allowed Key (`UPDATE /users/uidA` with `learnerName: 'A'.repeat(500)` or `speechSpeed: 99`):** Denied because `isValidUserAccount(incoming())` wraps the entire `update` block.
9. **Path ID Poisoning (`CREATE /users/uidA/chatMessages/../../../evil` or 200-char ID):** Denied by `isValidId(messageId)`.
10. **Orphaned Subcollection Write (`CREATE /users/uidA/progress/summary` when `/users/uidA` does not exist):** Denied by Master Gate `exists(/databases/$(database)/documents/users/$(userId))`.
11. **Quiz Score Tampering (`UPDATE /users/uidA/quizResults/r1` setting `score: 100`):** Denied by `allow update: if false;`.
12. **Unbounded Array / Resource Exhaustion (`UPDATE /users/uidA` with `learningGoals` of 50 items, or `CREATE /users/uidA/chatMessages/m1` with 20KB text):** Denied by explicit `.size()` bounds.

## 3. Red Team Audit Matrix
| Collection | Identity Spoofing | Shadow Update | Email Spoofing | PII Blanket Read | Value Poisoning | Query Trust (`allow list`) |
|---|---|---|---|---|---|---|
| `/users/{userId}` | Blocked (`uid == auth.uid`) | Blocked (`hasOnly` + `affectedKeys`) | Blocked (`email_verified == true`) | Blocked (`isOwner`, `allow list: if false`) | Blocked (`isValidUserAccount`) | Disabled (`allow list: if false`) |
| `/users/{userId}/progress/{progressId}` | Blocked (`uid == auth.uid`) | Blocked (`hasOnly` + `affectedKeys`) | Blocked (`email_verified == true`) | Blocked (`isOwner`) | Blocked (`isValidLearningProgress`) | Disabled (`allow list: if false`) |
| `/users/{userId}/quizResults/{resultId}` | Blocked (`uid == auth.uid`) | Blocked (`allow update: if false`) | Blocked (`email_verified == true`) | Blocked (`isOwner`) | Blocked (`isValidQuizResult`) | Enforced (`resource.data.uid == request.auth.uid`) |
| `/users/{userId}/customLessons/{lessonId}` | Blocked (`uid == auth.uid`) | Blocked (`hasOnly` + `affectedKeys`) | Blocked (`email_verified == true`) | Blocked (`isOwner`) | Blocked (`isValidCustomLesson`) | Enforced (`resource.data.uid == request.auth.uid`) |
| `/users/{userId}/chatMessages/{messageId}` | Blocked (`uid == auth.uid`) | Blocked (`allow update: if false`) | Blocked (`email_verified == true`) | Blocked (`isOwner`) | Blocked (`isValidChatMessage`) | Enforced (`resource.data.uid == request.auth.uid`) |
