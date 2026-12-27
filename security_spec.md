# BLAME TSUKI Security Specification (Phase 0)

## 1. Data Invariants
1. **Owner-Only Private Chart (`/users/{userId}`)**: Only an authenticated, email-verified user whose `request.auth.uid == userId` may read, create, update, or delete their profile. Listing `/users` is strictly forbidden.
2. **PII Isolation (`/cosmicProfiles/{friendCode}`)**: Public friend lookup cards are stored in a split collection with zero PII (no `email`, `birthDate`, `birthTime`, `birthPlace`, `latitude`, `longitude`, `timezone`). `allow list` is strictly `false` to prevent directory scraping; authenticated verified users may only `get` a specific `friendCode` they know.
3. **Master Gate on Subcollections (`/users/{userId}/friends/{friendId}`, `/users/{userId}/streaks/{trackerId}`, `/users/{userId}/restoreQuotas/{weekKey}`)**: Every subcollection document requires `request.auth.uid == userId`, `exists(/databases/$(database)/documents/users/$(userId))`, and `ownerUid == userId`.
4. **Weekly Friend Restore Quota Cap (Max 2 Per Week)**: `/users/{userId}/restoreQuotas/{weekKey}` enforces `usedCount == 1` on create and `existing().usedCount == 1 && incoming().usedCount == 2` on update, with `restoredRequestIds.size() == usedCount` and strictly unique valid IDs. `allow delete` is strictly `false` so users cannot wipe their weekly quota to grant unlimited restores.
5. **Added-Friend & Atomic Two-Party Streak Rescue (`/streakRescueRequests/{requestId}`)**:
   - Only the requester (`requesterUid == request.auth.uid`) may create a `'pending'` request, and they MUST have added the helper via Cosmic Friend Code (`exists(/users/{uid}/friends/code_{helperFriendCode})`), the helper's `/cosmicProfiles/{helperFriendCode}` must match `helperUid`, and `helperUid != requesterUid` (no self-rescue).
   - Only `requesterUid` or `helperUid` may `get` or `list` (rules explicitly evaluate `resource.data.requesterUid == request.auth.uid || resource.data.helperUid == request.auth.uid`).
   - Approving a rescue (`pending -> approved`) is restricted to `helperUid` and MUST atomically update `/users/{helperUid}/restoreQuotas/{resolvedWeekKey}` via `getAfter(...)` verifying `usedCount <= 2` and `requestId in restoredRequestIds` (Pillar 7 Atomicity Guarantee).
   - Terminal states (`declined`, `claimed`, `cancelled`) are locked against all subsequent updates, and `delete` is forbidden.
6. **Two-Way Cosmic Friend Requests (`/friendRequests/{requestId}`) & Atomic Mutual Friend Creation**:
   - Only the sender (`senderUid == request.auth.uid`) may create a `'pending'` friend request, and `senderUid != recipientUid`. Both `senderFriendCode` and `recipientFriendCode` must resolve to verified `/cosmicProfiles/{code}` docs whose `ownerUid` matches `senderUid` and `recipientUid`.
   - Only `senderUid` or `recipientUid` may `get` or `list` `/friendRequests`.
   - Accepting (`pending -> accepted`) is strictly restricted to `recipientUid` and MUST atomically create/ensure BOTH `/users/{recipientUid}/friends/code_{senderFriendCode}` and `/users/{senderUid}/friends/code_{recipientFriendCode}` in the exact same batch (`existsAfter(...)` Pillar 7 Atomicity Guarantee).
   - Cross-user `create` on `/users/{userId}/friends/{friendId}` is strictly gated: only the `recipientUid` of an existing `'pending'` `/friendRequests/{friendRequestId}` sent by `userId` may create `code_{recipientFriendCode}` with `friendUid == request.auth.uid` and `relationshipTag == req.senderRelationshipTag`, and ONLY when `getAfter(/friendRequests/{friendRequestId}).data.status == 'accepted'`. Terminal states (`accepted`, `declined`, `cancelled`) are locked forever; `delete` is forbidden.
7. **Strict Validation Blueprints & Temporal Integrity**: Every `create` and `update` calls a standalone `isValid[Entity](incoming())` helper enforcing `hasAll`, `hasOnly`, regex patterns, string sizes, numeric bounds, bounded arrays (`checkInDates <= 400`, `missedDates 1..7`, `restoredRequestIds 1..2`), and `request.time` server timestamps.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection on User Profile**: Creating `/users/{uid}` with extra `isAdmin: true`. -> Must return `PERMISSION_DENIED`.
2. **Email Spoofing / Unverified Token**: Creating `/users/{uid}` with `email_verified: false`. -> Must return `PERMISSION_DENIED`.
3. **Cross-User PII Read**: Authenticated user B trying `get(/users/userA)`. -> Must return `PERMISSION_DENIED`.
4. **Directory Scraping**: Trying `list(/cosmicProfiles)`, `list(/friendRequests)`, or `list(/streakRescueRequests)` without participant filter. -> Must return `PERMISSION_DENIED`.
5. **Avatar Data-URL Script Injection**: Updating `avatarDataUrl` to `data:text/html;base64,...` or >32KB. -> Must return `PERMISSION_DENIED`.
6. **Self-Rescue or Self-Friend-Request Cheat**: User A creating `/streakRescueRequests/req1` or `/friendRequests/frq1` targeting themselves. -> Must return `PERMISSION_DENIED`.
7. **Unadded Stranger Rescue Request**: User A requesting a rescue from User B without having `/users/user_a/friends/code_{B_CODE}`. -> Must return `PERMISSION_DENIED`.
8. **Exceeding 2 Restores Per Week Quota**: Helper trying to set `usedCount: 3` on `/users/user_b/restoreQuotas/W2973` or deleting the quota doc. -> Must return `PERMISSION_DENIED`.
9. **Non-Atomic Rescue or Friend Approval Bypass**: Recipient accepting `/friendRequests/frq1` without updating BOTH `/users/{uid}/friends` docs, or approving a rescue without updating `/restoreQuotas`. -> Must return `PERMISSION_DENIED`.
10. **Sender Self-Accepting Their Own Friend Request / Requester Self-Approving Rescue**: Sender A trying to update `/friendRequests/frq1` from `pending` to `accepted`. -> Must return `PERMISSION_DENIED`.
11. **Unauthorized Cross-User Friend Injection**: User B trying to create `/users/user_a/friends/code_{B_CODE}` without a valid pending `friendRequest` from A transitioning to `accepted` in the same batch. -> Must return `PERMISSION_DENIED`.
12. **Terminal State Resurrection & Client Timestamp Forgery**: Mutating a `claimed`/`accepted`/`declined` request back to `pending`, or creating any doc with client timestamps or invalid ID `bad$id!!`. -> Must return `PERMISSION_DENIED`.
