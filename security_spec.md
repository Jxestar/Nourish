# Nourish Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Strict Ownership & Verified Email**: Every document under `/users/{userId}` and its subcollections (`foodEntries`, `waterEntries`, `healthDays`, `favorites`) is strictly private to the authenticated, email-verified user whose `request.auth.uid == userId`. No blanket `isSignedIn()` reads or lists exist anywhere.
2. **Master Gate Relational Sync**: Every write to any subcollection (`foodEntries`, `waterEntries`, `healthDays`, `favorites`) verifies that the parent `/users/{userId}` document exists and has `userId == request.auth.uid`.
3. **Immutable Identity & Server Timestamps**: `userId` and `createdAt` are immutable after document creation. `createdAt == request.time` on create; `updatedAt == request.time` on both create and update.
4. **Zero Shadow Fields & Bounded Strings/Arrays**: Every document enforces `keys().hasAll(...) && keys().hasOnly(...)` on create and action-based `affectedKeys().hasOnly(...)` on update. Every string enforces a `.size()` upper bound; optional arrays (`lastAiPlan.tips`) enforce `.size() <= 3` and first-element type checks.
5. **Path Variable Hardening**: Single-document operations (`get`, `create`, `update`, `delete`) validate all path IDs via `isValidId()` (and `isValidDateKey()` for `/healthDays/{dateKey}` where `dateKey == incoming().date`).
6. **Secure List Queries**: Every `allow list` explicitly checks `isVerifiedOwner(userId) && existing().userId == request.auth.uid`, forcing client queries to scope by `userId`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)

1. **Identity Spoofing on Create**: User A (`uid: "alice"`) attempts to create `/users/alice/foodEntries/meal_1` with `userId: "bob"`.
2. **Cross-Tenant Read (PII / Health Data Theft)**: User B (`uid: "bob"`) attempts `get` on `/users/alice` or `/users/alice/healthDays/2026-12-05`.
3. **Unverified Email Bypass**: Authenticated user with `email_verified: false` attempts to create `/users/alice`.
4. **Shadow Field Injection (Create)**: User A attempts to create `/users/alice/foodEntries/meal_2` including ghost field `isAdmin: true`.
5. **Shadow Field Injection (Update)**: User A attempts to update `/users/alice` injecting ghost field `role: "superadmin"`.
6. **Immutable Field Tampering**: User A attempts to update `/users/alice/foodEntries/meal_1` changing `userId` or backdating `createdAt`.
7. **Client-Forged Timestamp**: User A attempts to create `/users/alice/waterEntries/water_1` with a client-supplied past timestamp instead of `request.time`.
8. **Resource Poisoning via Oversized ID**: User A attempts to create `/users/alice/foodEntries/${'a'.repeat(200)}` or invalid characters `../admin`.
9. **Value Poisoning via Oversized String / Wrong Type**: User A attempts to update `/users/alice/foodEntries/meal_1` setting `name` to a 500-character string or setting `calories` to `"999"` (string instead of number).
10. **Orphaned Subcollection Write (Master Gate Bypass)**: User A attempts to create `/users/alice/foodEntries/meal_3` before `/users/alice` exists.
11. **Array Overflow on `lastAiPlan.tips`**: User A attempts to update `/users/alice` with `profile.lastAiPlan.tips` containing 10 elements (limit is 3) or a numeric first element.
12. **Date Key Mismatch on Health Day**: User A attempts to create `/users/alice/healthDays/2026-12-05` with `date: "2026-12-01"`.
