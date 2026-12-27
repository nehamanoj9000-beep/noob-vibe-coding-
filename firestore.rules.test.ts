/**
 * Phase 0 Security TDD Reference Test Suite for BLAME TSUKI Firestore Rules.
 * Verifies all "Dirty Dozen" adversarial payloads return PERMISSION_DENIED across
 * /users/{userId}, /cosmicProfiles/{friendCode}, /users/{userId}/friends/{friendId},
 * /users/{userId}/streaks/{trackerId}, /users/{userId}/restoreQuotas/{weekKey},
 * and /streakRescueRequests/{requestId}.
 */

export interface AdversarialTestCase {
  id: string;
  pillar: string;
  operation: "get" | "list" | "create" | "update" | "delete";
  path: string;
  auth: { uid: string; email: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: "PERMISSION_DENIED";
}

export const DIRTY_DOZEN_TESTS: AdversarialTestCase[] = [
  {
    id: "DD-01-shadow-field-user",
    pillar: "Pillar 2 - Validation Blueprint",
    operation: "create",
    path: "/users/user_a",
    auth: { uid: "user_a", email: "a@example.com", email_verified: true },
    payload: {
      uid: "user_a",
      email: "a@example.com",
      name: "Neha",
      isAdmin: true,
    },
    expected: "PERMISSION_DENIED",
  },
  {
    id: "DD-02-unverified-email",
    pillar: "Pillar 4 - Verified Identity",
    operation: "create",
    path: "/users/user_a",
    auth: { uid: "user_a", email: "a@example.com", email_verified: false },
    payload: { uid: "user_a", email: "a@example.com" },
    expected: "PERMISSION_DENIED",
  },
  {
    id: "DD-03-cross-user-pii-read",
    pillar: "Pillar 6 - PII Isolation",
    operation: "get",
    path: "/users/user_a",
    auth: { uid: "user_b", email: "b@example.com", email_verified: true },
    expected: "PERMISSION_DENIED",
  },
  {
    id: "DD-04-directory-scrape-cosmic-profiles",
    pillar: "Pillar 8 - Secure List Queries",
    operation: "list",
    path: "/cosmicProfiles",
    auth: { uid: "user_b", email: "b@example.com", email_verified: true },
    expected: "PERMISSION_DENIED",
  },
  {
    id: "DD-05-xss-avatar-data-url",
    pillar: "Pillar 2 - Regex & Boundary Guard",
    operation: "update",
    path: "/users/user_a",
    auth: { uid: "user_a", email: "a@example.com", email_verified: true },
    payload: {
      avatarType: "upload",
      avatarDataUrl: "data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==",
    },
    expected: "PERMISSION_DENIED",
  },
  {
    id: "DD-06-self-rescue-cheat",
    pillar: "Pillar 2 - Identity Integrity",
    operation: "create",
    path: "/streakRescueRequests/req_self_1",
    auth: { uid: "user_a", email: "a@example.com", email_verified: true },
    payload: {
      id: "req_self_1",
      requesterUid: "user_a",
      helperUid: "user_a",
      status: "pending",
    },
    expected: "PERMISSION_DENIED",
  },
  {
    id: "DD-07-unadded-stranger-rescue",
    pillar: "Pillar 1 - Master Gate & Global Consistency",
    operation: "create",
    path: "/streakRescueRequests/req_stranger_1",
    auth: { uid: "user_a", email: "a@example.com", email_verified: true },
    payload: {
      id: "req_stranger_1",
      requesterUid: "user_a",
      helperUid: "user_stranger",
      helperFriendCode: "TSKSTR99",
      status: "pending",
    },
    expected: "PERMISSION_DENIED",
  },
  {
    id: "DD-08-exceed-weekly-restore-quota",
    pillar: "Pillar 2 & 5 - Quota Boundary & Array Guard",
    operation: "update",
    path: "/users/user_b/restoreQuotas/2026-W52",
    auth: { uid: "user_b", email: "b@example.com", email_verified: true },
    payload: {
      ownerUid: "user_b",
      weekKey: "2026-W52",
      usedCount: 3,
      restoredRequestIds: ["req_1", "req_2", "req_3"],
    },
    expected: "PERMISSION_DENIED",
  },
  {
    id: "DD-09-delete-quota-cheat",
    pillar: "Pillar 4 - Quota Immutability",
    operation: "delete",
    path: "/users/user_b/restoreQuotas/2026-W52",
    auth: { uid: "user_b", email: "b@example.com", email_verified: true },
    expected: "PERMISSION_DENIED",
  },
  {
    id: "DD-10-requester-self-approve",
    pillar: "Pillar 4 - Tiered Identity Logic",
    operation: "update",
    path: "/streakRescueRequests/req_1",
    auth: { uid: "user_a", email: "a@example.com", email_verified: true },
    payload: {
      status: "approved",
      resolvedWeekKey: "2026-W52",
    },
    expected: "PERMISSION_DENIED",
  },
  {
    id: "DD-11-terminal-state-resurrection",
    pillar: "Terminal State Locking",
    operation: "update",
    path: "/streakRescueRequests/req_claimed",
    auth: { uid: "user_b", email: "b@example.com", email_verified: true },
    payload: {
      status: "pending",
      resolvedWeekKey: "",
    },
    expected: "PERMISSION_DENIED",
  },
  {
    id: "DD-12-non-atomic-approval-bypass",
    pillar: "Pillar 7 - Atomicity Guarantee (getAfter)",
    operation: "update",
    path: "/streakRescueRequests/req_1",
    auth: { uid: "user_b", email: "b@example.com", email_verified: true },
    payload: {
      status: "approved",
      resolvedWeekKey: "W2973",
    },
    expected: "PERMISSION_DENIED",
  },
  {
    id: "DD-13-sender-self-accept-friend-request",
    pillar: "Pillar 4 - Tiered Identity Logic",
    operation: "update",
    path: "/friendRequests/frq_1",
    auth: { uid: "user_a", email: "a@example.com", email_verified: true },
    payload: {
      status: "accepted",
    },
    expected: "PERMISSION_DENIED",
  },
  {
    id: "DD-14-unsolicited-cross-user-friend-injection",
    pillar: "Pillar 7 - Atomic Mirror Friend Gate",
    operation: "create",
    path: "/users/user_a/friends/code_TSKUSERB",
    auth: { uid: "user_b", email: "b@example.com", email_verified: true },
    payload: {
      id: "code_TSKUSERB",
      ownerUid: "user_a",
      source: "code",
      friendCode: "TSKUSERB",
      friendUid: "user_b",
      friendRequestId: "nonexistent_req",
    },
    expected: "PERMISSION_DENIED",
  },
];
