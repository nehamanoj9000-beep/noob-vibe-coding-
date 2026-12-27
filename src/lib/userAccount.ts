import type { User } from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from "firebase/firestore";
import {
  DEFAULT_GOOFY_AVATAR_ID,
  isValidGoofyAvatarId,
} from "../components/GoofyAvatars";
import { db, handleFirestoreError, OperationType } from "../firebase";
import type {
  AvatarType,
  FriendProfile,
  FriendRequest,
  FriendRequestStatus,
  GoofyAvatarId,
  LovePreferences,
  RelationshipTag,
  StreakData,
  StreakRescueRequest,
  StreakRescueStatus,
  StreakRestoreQuota,
  UserProfile,
  ZodiacSign,
} from "../types";
import {
  applyRestoredDatesToStreak,
  getCurrentUtcWeekKey,
  MAX_WEEKLY_FRIEND_RESTORES,
  sanitizeCheckInDates,
} from "./streaks";

// Verbatim blueprint constraints synchronized with firebase-blueprint.json & firestore.rules
export const BLUEPRINT_LIMITS = {
  UID_MAX: 128,
  EMAIL_MAX: 254,
  NAME_MAX: 40,
  AVATAR_DATA_URL_MAX: 32000,
  AVATAR_DATA_URL_PATTERN: /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/,
  FRIEND_CODE_PATTERN: /^[A-Z0-9]{6,16}$/,
  WEEK_KEY_PATTERN: /^W[0-9]{4,7}$/,
  BIRTH_DATE_PATTERN: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
  BIRTH_TIME_PATTERN: /^[0-9]{2}:[0-9]{2}$/,
  BIRTH_PLACE_MAX: 160,
  TIMEZONE_MAX: 64,
  PREF_MAX: 60,
  RESCUE_NOTE_MAX: 140,
  BUILD_WEEK_LABEL_MAX: 48,
  OBJECT_NAME_MAX: 60,
  MAX_FRIENDS_FETCH: 50,
  MAX_RESCUES_FETCH: 25,
} as const;

const VALID_ZODIAC_SIGNS = new Set<ZodiacSign>([
  "Aries",
  "Taurus",
  "Gemini",
  "Cancer",
  "Leo",
  "Virgo",
  "Libra",
  "Scorpio",
  "Sagittarius",
  "Capricorn",
  "Aquarius",
  "Pisces",
]);

export const RELATIONSHIP_TAGS: RelationshipTag[] = [
  "Bestie",
  "Chaos Twin",
  "Crush",
  "Situationship",
  "Work Wife",
  "Sibling",
  "Roommate",
];

const VALID_RELATIONSHIP_TAGS = new Set<RelationshipTag>(RELATIONSHIP_TAGS);

function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function normalizeDegree(value: number | undefined): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return 0;
  const normalized = ((value % 360) + 360) % 360;
  return normalized >= 360 ? 0 : normalized;
}

function sanitizeZodiacSign(sign: unknown): ZodiacSign {
  if (typeof sign === "string" && VALID_ZODIAC_SIGNS.has(sign as ZodiacSign)) {
    return sign as ZodiacSign;
  }
  return "Aries";
}

function sanitizeBirthDate(value: string): string {
  const trimmed = value.trim();
  return BLUEPRINT_LIMITS.BIRTH_DATE_PATTERN.test(trimmed)
    ? trimmed
    : "2000-01-01";
}

function sanitizeBirthTime(value: string): string {
  const trimmed = value.trim().slice(0, 5);
  return BLUEPRINT_LIMITS.BIRTH_TIME_PATTERN.test(trimmed) ? trimmed : "12:00";
}

function sanitizeNonEmpty(
  value: string,
  fallback: string,
  maxLen: number
): string {
  const cleaned = value.trim().slice(0, maxLen);
  return cleaned.length > 0 ? cleaned : fallback;
}

export function sanitizeRelationshipTag(value: unknown): RelationshipTag {
  if (
    typeof value === "string" &&
    VALID_RELATIONSHIP_TAGS.has(value as RelationshipTag)
  ) {
    return value as RelationshipTag;
  }
  return "Bestie";
}

export function sanitizeAvatarFields(input: {
  avatarType?: unknown;
  avatarIconId?: unknown;
  avatarDataUrl?: unknown;
}): {
  avatarType: AvatarType;
  avatarIconId: GoofyAvatarId;
  avatarDataUrl: string;
} {
  const iconId: GoofyAvatarId = isValidGoofyAvatarId(input.avatarIconId)
    ? input.avatarIconId
    : DEFAULT_GOOFY_AVATAR_ID;
  const rawUrl =
    typeof input.avatarDataUrl === "string" ? input.avatarDataUrl.trim() : "";

  if (
    input.avatarType === "upload" &&
    rawUrl.length >= 24 &&
    rawUrl.length <= BLUEPRINT_LIMITS.AVATAR_DATA_URL_MAX &&
    BLUEPRINT_LIMITS.AVATAR_DATA_URL_PATTERN.test(rawUrl)
  ) {
    return {
      avatarType: "upload",
      avatarIconId: iconId,
      avatarDataUrl: rawUrl,
    };
  }

  return {
    avatarType: "icon",
    avatarIconId: iconId,
    avatarDataUrl: "",
  };
}

/**
 * Generates a deterministic, memorable uppercase Cosmic Friend Code from a Firebase UID
 * (e.g., TSK7X4M9P2), avoiding ambiguous characters like O/0/I/1.
 */
export function generateCosmicFriendCode(uid: string): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let h1 = 2166136261;
  let h2 = 374761393;
  for (let i = 0; i < uid.length; i += 1) {
    const ch = uid.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 16777619);
    h2 ^= ch + i * 17;
    h2 = Math.imul(h2, 668265263);
  }
  h1 = h1 >>> 0;
  h2 = h2 >>> 0;

  let code = "TSK";
  for (let i = 0; i < 4; i += 1) {
    code += alphabet[(h1 >>> (i * 5)) % alphabet.length];
  }
  for (let i = 0; i < 3; i += 1) {
    code += alphabet[(h2 >>> (i * 5)) % alphabet.length];
  }
  return code;
}

export function normalizeFriendCodeInput(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 16);
}

export interface CloudAccountData {
  exists: boolean;
  needsBackfill: boolean;
  profile: UserProfile | null;
  lovePrefs: LovePreferences | null;
}

export async function fetchUserAccountData(
  uid: string
): Promise<CloudAccountData> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, "users", uid));
    if (!snap.exists()) {
      return {
        exists: false,
        needsBackfill: false,
        profile: null,
        lovePrefs: null,
      };
    }

    const data = snap.data();
    const sunSign = sanitizeZodiacSign(data.sunSign);
    const moonSign = sanitizeZodiacSign(data.moonSign);
    const risingSign = sanitizeZodiacSign(data.risingSign);
    const avatar = sanitizeAvatarFields({
      avatarType: data.avatarType,
      avatarIconId: data.avatarIconId,
      avatarDataUrl: data.avatarDataUrl,
    });
    const hasValidCode =
      typeof data.friendCode === "string" &&
      BLUEPRINT_LIMITS.FRIEND_CODE_PATTERN.test(data.friendCode);
    const friendCode = hasValidCode
      ? data.friendCode
      : generateCosmicFriendCode(uid);
    const needsBackfill =
      !hasValidCode ||
      typeof data.avatarType !== "string" ||
      typeof data.avatarIconId !== "string";

    const profile: UserProfile = {
      name:
        typeof data.name === "string"
          ? data.name.slice(0, BLUEPRINT_LIMITS.NAME_MAX)
          : "",
      ...avatar,
      friendCode,
      birthDate:
        typeof data.birthDate === "string"
          ? sanitizeBirthDate(data.birthDate)
          : "2000-01-01",
      birthTime:
        typeof data.birthTime === "string"
          ? sanitizeBirthTime(data.birthTime)
          : "12:00",
      birthPlace:
        typeof data.birthPlace === "string"
          ? sanitizeNonEmpty(
              data.birthPlace,
              "Earth",
              BLUEPRINT_LIMITS.BIRTH_PLACE_MAX
            )
          : "Earth",
      latitude:
        typeof data.latitude === "number"
          ? clampNumber(data.latitude, -90, 90)
          : 19.076,
      longitude:
        typeof data.longitude === "number"
          ? clampNumber(data.longitude, -180, 180)
          : 72.8777,
      timezone:
        typeof data.timezone === "string"
          ? sanitizeNonEmpty(data.timezone, "UTC", BLUEPRINT_LIMITS.TIMEZONE_MAX)
          : "UTC",
      sunSign,
      moonSign,
      risingSign,
      sunDegree: normalizeDegree(
        typeof data.sunDegree === "number" ? data.sunDegree : 0
      ),
      moonDegree: normalizeDegree(
        typeof data.moonDegree === "number" ? data.moonDegree : 0
      ),
      risingDegree: normalizeDegree(
        typeof data.risingDegree === "number" ? data.risingDegree : 0
      ),
    };

    const lovePrefs: LovePreferences = {
      genderIdentity:
        typeof data.genderIdentity === "string"
          ? sanitizeNonEmpty(
              data.genderIdentity,
              "Prefer not to say",
              BLUEPRINT_LIMITS.PREF_MAX
            )
          : "Prefer not to say",
      sexualOrientation:
        typeof data.sexualOrientation === "string"
          ? sanitizeNonEmpty(
              data.sexualOrientation,
              "Questioning / Open",
              BLUEPRINT_LIMITS.PREF_MAX
            )
          : "Questioning / Open",
    };

    return { exists: true, needsBackfill, profile, lovePrefs };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function upsertCosmicPublicCard(
  uid: string,
  profile: UserProfile,
  throwOnError = false
): Promise<void> {
  const code = normalizeFriendCodeInput(
    profile.friendCode || generateCosmicFriendCode(uid)
  );
  if (!BLUEPRINT_LIMITS.FRIEND_CODE_PATTERN.test(code)) {
    if (throwOnError) {
      throw new Error("Your Cosmic Friend Code is not ready yet. Save your chart first.");
    }
    return;
  }
  const cardPath = `cosmicProfiles/${code}`;
  const cardRef = doc(db, "cosmicProfiles", code);
  const avatar = sanitizeAvatarFields(profile);
  const publicName = sanitizeNonEmpty(
    profile.name || `${profile.sunSign} Main`,
    `${profile.sunSign} Main`,
    BLUEPRINT_LIMITS.NAME_MAX
  );

  try {
    const existing = await getDoc(cardRef);
    const sharedFields = {
      name: publicName,
      avatarType: avatar.avatarType,
      avatarIconId: avatar.avatarIconId,
      avatarDataUrl: avatar.avatarDataUrl,
      sunSign: sanitizeZodiacSign(profile.sunSign),
      moonSign: sanitizeZodiacSign(profile.moonSign),
      risingSign: sanitizeZodiacSign(profile.risingSign),
      sunDegree: normalizeDegree(profile.sunDegree),
      moonDegree: normalizeDegree(profile.moonDegree),
      risingDegree: normalizeDegree(profile.risingDegree),
    };

    if (existing.exists()) {
      await updateDoc(cardRef, {
        ...sharedFields,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(cardRef, {
        ownerUid: uid,
        friendCode: code,
        ...sharedFields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    console.error(`Failed syncing public cosmic card (${cardPath}):`, error);
    if (throwOnError) {
      handleFirestoreError(error, OperationType.WRITE, cardPath);
    }
  }
}

export async function saveUserChartToAccount(
  user: User,
  profile: UserProfile,
  lovePrefs: LovePreferences,
  hasExistingDoc: boolean
): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const docRef = doc(db, "users", user.uid);

  const avatar = sanitizeAvatarFields(profile);
  const friendCode =
    profile.friendCode &&
    BLUEPRINT_LIMITS.FRIEND_CODE_PATTERN.test(profile.friendCode)
      ? profile.friendCode
      : generateCosmicFriendCode(user.uid);

  const sanitizedProfile: UserProfile = {
    name: profile.name.trim().slice(0, BLUEPRINT_LIMITS.NAME_MAX),
    ...avatar,
    friendCode,
    birthDate: sanitizeBirthDate(profile.birthDate),
    birthTime: sanitizeBirthTime(profile.birthTime),
    birthPlace: sanitizeNonEmpty(
      profile.birthPlace,
      "Earth",
      BLUEPRINT_LIMITS.BIRTH_PLACE_MAX
    ),
    latitude: clampNumber(profile.latitude, -90, 90),
    longitude: clampNumber(profile.longitude, -180, 180),
    timezone: sanitizeNonEmpty(
      profile.timezone,
      "UTC",
      BLUEPRINT_LIMITS.TIMEZONE_MAX
    ),
    sunSign: sanitizeZodiacSign(profile.sunSign),
    moonSign: sanitizeZodiacSign(profile.moonSign),
    risingSign: sanitizeZodiacSign(profile.risingSign),
    sunDegree: normalizeDegree(profile.sunDegree),
    moonDegree: normalizeDegree(profile.moonDegree),
    risingDegree: normalizeDegree(profile.risingDegree),
  };

  const chartFields = {
    name: sanitizedProfile.name,
    avatarType: sanitizedProfile.avatarType,
    avatarIconId: sanitizedProfile.avatarIconId,
    avatarDataUrl: sanitizedProfile.avatarDataUrl,
    friendCode: sanitizedProfile.friendCode,
    birthDate: sanitizedProfile.birthDate,
    birthTime: sanitizedProfile.birthTime,
    birthPlace: sanitizedProfile.birthPlace,
    latitude: sanitizedProfile.latitude,
    longitude: sanitizedProfile.longitude,
    timezone: sanitizedProfile.timezone,
    sunSign: sanitizedProfile.sunSign,
    moonSign: sanitizedProfile.moonSign,
    risingSign: sanitizedProfile.risingSign,
    sunDegree: sanitizedProfile.sunDegree ?? 0,
    moonDegree: sanitizedProfile.moonDegree ?? 0,
    risingDegree: sanitizedProfile.risingDegree ?? 0,
  };

  if (hasExistingDoc) {
    try {
      await updateDoc(docRef, {
        ...chartFields,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  } else {
    const email = (user.email ?? "").trim().slice(0, BLUEPRINT_LIMITS.EMAIL_MAX);
    try {
      await setDoc(docRef, {
        uid: user.uid,
        email,
        ...chartFields,
        genderIdentity: sanitizeNonEmpty(
          lovePrefs.genderIdentity,
          "Prefer not to say",
          BLUEPRINT_LIMITS.PREF_MAX
        ),
        sexualOrientation: sanitizeNonEmpty(
          lovePrefs.sexualOrientation,
          "Questioning / Open",
          BLUEPRINT_LIMITS.PREF_MAX
        ),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  // Publish / refresh PII-free public cosmic card AFTER /users/{uid} exists
  await upsertCosmicPublicCard(user.uid, sanitizedProfile);
  return sanitizedProfile;
}

export async function saveLovePreferencesToAccount(
  uid: string,
  lovePrefs: LovePreferences
): Promise<void> {
  const path = `users/${uid}`;
  const docRef = doc(db, "users", uid);
  try {
    await updateDoc(docRef, {
      genderIdentity: sanitizeNonEmpty(
        lovePrefs.genderIdentity,
        "Prefer not to say",
        BLUEPRINT_LIMITS.PREF_MAX
      ),
      sexualOrientation: sanitizeNonEmpty(
        lovePrefs.sexualOrientation,
        "Questioning / Open",
        BLUEPRINT_LIMITS.PREF_MAX
      ),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// =========================================================================
// FRIENDS LOOKUP & SUBCOLLECTION OPERATIONS
// =========================================================================

export interface PublicFriendLookupResult {
  ownerUid: string;
  friendCode: string;
  name: string;
  avatarType: AvatarType;
  avatarIconId: GoofyAvatarId;
  avatarDataUrl: string;
  sunSign: ZodiacSign;
  moonSign: ZodiacSign;
  risingSign: ZodiacSign;
  sunDegree: number;
  moonDegree: number;
  risingDegree: number;
}

export async function lookupCosmicFriendByCode(
  rawCode: string
): Promise<PublicFriendLookupResult | null> {
  const code = normalizeFriendCodeInput(rawCode);
  if (!BLUEPRINT_LIMITS.FRIEND_CODE_PATTERN.test(code)) {
    return null;
  }
  const path = `cosmicProfiles/${code}`;
  try {
    const snap = await getDoc(doc(db, "cosmicProfiles", code));
    if (!snap.exists()) return null;
    const data = snap.data();
    const avatar = sanitizeAvatarFields({
      avatarType: data.avatarType,
      avatarIconId: data.avatarIconId,
      avatarDataUrl: data.avatarDataUrl,
    });
    return {
      ownerUid: typeof data.ownerUid === "string" ? data.ownerUid : "",
      friendCode: code,
      name: sanitizeNonEmpty(
        typeof data.name === "string" ? data.name : "Cosmic Bestie",
        "Cosmic Bestie",
        BLUEPRINT_LIMITS.NAME_MAX
      ),
      ...avatar,
      sunSign: sanitizeZodiacSign(data.sunSign),
      moonSign: sanitizeZodiacSign(data.moonSign),
      risingSign: sanitizeZodiacSign(data.risingSign),
      sunDegree: normalizeDegree(
        typeof data.sunDegree === "number" ? data.sunDegree : 0
      ),
      moonDegree: normalizeDegree(
        typeof data.moonDegree === "number" ? data.moonDegree : 0
      ),
      risingDegree: normalizeDegree(
        typeof data.risingDegree === "number" ? data.risingDegree : 0
      ),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

function mapFriendDoc(
  id: string,
  data: Record<string, unknown>
): FriendProfile {
  const avatar = sanitizeAvatarFields({
    avatarType: data.avatarType,
    avatarIconId: data.avatarIconId,
    avatarDataUrl: data.avatarDataUrl,
  });
  return {
    id,
    source: data.source === "code" ? "code" : "manual",
    friendCode: typeof data.friendCode === "string" ? data.friendCode : "",
    friendUid: typeof data.friendUid === "string" ? data.friendUid : "",
    friendRequestId:
      typeof data.friendRequestId === "string" ? data.friendRequestId : "",
    name: sanitizeNonEmpty(
      typeof data.name === "string" ? data.name : "Friend",
      "Friend",
      BLUEPRINT_LIMITS.NAME_MAX
    ),
    relationshipTag: sanitizeRelationshipTag(data.relationshipTag),
    ...avatar,
    sunSign: sanitizeZodiacSign(data.sunSign),
    moonSign: sanitizeZodiacSign(data.moonSign),
    risingSign: sanitizeZodiacSign(data.risingSign),
    sunDegree: normalizeDegree(
      typeof data.sunDegree === "number" ? data.sunDegree : 0
    ),
    moonDegree: normalizeDegree(
      typeof data.moonDegree === "number" ? data.moonDegree : 0
    ),
    risingDegree: normalizeDegree(
      typeof data.risingDegree === "number" ? data.risingDegree : 0
    ),
  };
}

export async function fetchUserFriends(uid: string): Promise<FriendProfile[]> {
  const path = `users/${uid}/friends`;
  try {
    // Pillar 8: explicit ownerUid filter + bounded limit
    const q = query(
      collection(db, "users", uid, "friends"),
      where("ownerUid", "==", uid),
      limit(BLUEPRINT_LIMITS.MAX_FRIENDS_FETCH)
    );
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) =>
      mapFriendDoc(docSnap.id, docSnap.data() as Record<string, unknown>)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeUserFriends(
  uid: string,
  onData: (friends: FriendProfile[]) => void,
  onError?: () => void
): () => void {
  const path = `users/${uid}/friends`;
  const q = query(
    collection(db, "users", uid, "friends"),
    where("ownerUid", "==", uid),
    limit(BLUEPRINT_LIMITS.MAX_FRIENDS_FETCH)
  );
  return onSnapshot(
    q,
    (snap) => {
      const now = Date.now();
      const items = snap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          const createdTs = data.createdAt as Timestamp | undefined;
          // Newly approved docs have pending serverTimestamp() locally; sort them to the top immediately
          const createdAtMs =
            createdTs && typeof createdTs.toMillis === "function"
              ? createdTs.toMillis()
              : now;
          return {
            friend: mapFriendDoc(d.id, data),
            createdAtMs,
          };
        })
        .sort((a, b) => b.createdAtMs - a.createdAtMs)
        .map((entry) => entry.friend);
      onData(items);
    },
    (error) => {
      console.error(`Friends listener error (${path}):`, error);
      onError?.();
    }
  );
}

export async function saveFriendToAccount(
  uid: string,
  friend: FriendProfile
): Promise<FriendProfile> {
  const safeId =
    friend.id.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64) || `fr_${Date.now()}`;
  const path = `users/${uid}/friends/${safeId}`;
  const avatar = sanitizeAvatarFields(friend);
  const source: "code" | "manual" = friend.source === "code" ? "code" : "manual";
  const friendCode =
    source === "code" ? normalizeFriendCodeInput(friend.friendCode) : "";
  const friendUid =
    source === "code" && typeof friend.friendUid === "string"
      ? friend.friendUid.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 128)
      : "";

  const sanitized: FriendProfile = {
    id: safeId,
    source,
    friendCode,
    friendUid,
    name: sanitizeNonEmpty(
      friend.name,
      "Cosmic Friend",
      BLUEPRINT_LIMITS.NAME_MAX
    ),
    relationshipTag: sanitizeRelationshipTag(friend.relationshipTag),
    ...avatar,
    sunSign: sanitizeZodiacSign(friend.sunSign),
    moonSign: sanitizeZodiacSign(friend.moonSign),
    risingSign: sanitizeZodiacSign(friend.risingSign),
    sunDegree: normalizeDegree(friend.sunDegree),
    moonDegree: normalizeDegree(friend.moonDegree),
    risingDegree: normalizeDegree(friend.risingDegree),
  };

  try {
    await setDoc(doc(db, "users", uid, "friends", safeId), {
      ...sanitized,
      ownerUid: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return sanitized;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateFriendTagInAccount(
  uid: string,
  friendId: string,
  relationshipTag: RelationshipTag
): Promise<void> {
  const path = `users/${uid}/friends/${friendId}`;
  try {
    await updateDoc(doc(db, "users", uid, "friends", friendId), {
      relationshipTag: sanitizeRelationshipTag(relationshipTag),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteFriendFromAccount(
  uid: string,
  friendId: string
): Promise<void> {
  const path = `users/${uid}/friends/${friendId}`;
  try {
    await deleteDoc(doc(db, "users", uid, "friends", friendId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// =========================================================================
// TWO-WAY COSMIC FRIEND CODE REQUEST OPERATIONS
// =========================================================================

const VALID_FRIEND_REQUEST_STATUSES = new Set<FriendRequestStatus>([
  "pending",
  "accepted",
  "declined",
  "cancelled",
]);

function mapFriendRequestDoc(
  id: string,
  data: Record<string, unknown>
): FriendRequest {
  const senderAvatar = sanitizeAvatarFields({
    avatarType: data.senderAvatarType,
    avatarIconId: data.senderAvatarIconId,
    avatarDataUrl: data.senderAvatarDataUrl,
  });
  const recipientAvatar = sanitizeAvatarFields({
    avatarType: data.recipientAvatarType,
    avatarIconId: data.recipientAvatarIconId,
    avatarDataUrl: data.recipientAvatarDataUrl,
  });
  const rawStatus =
    typeof data.status === "string" &&
    VALID_FRIEND_REQUEST_STATUSES.has(data.status as FriendRequestStatus)
      ? (data.status as FriendRequestStatus)
      : "pending";
  const createdTs = data.createdAt as Timestamp | undefined;
  const createdAtMs =
    createdTs && typeof createdTs.toMillis === "function"
      ? createdTs.toMillis()
      : Date.now();

  return {
    id,
    senderUid: typeof data.senderUid === "string" ? data.senderUid : "",
    senderFriendCode:
      typeof data.senderFriendCode === "string" ? data.senderFriendCode : "",
    senderName: sanitizeNonEmpty(
      typeof data.senderName === "string" ? data.senderName : "Cosmic Friend",
      "Cosmic Friend",
      BLUEPRINT_LIMITS.NAME_MAX
    ),
    senderAvatarType: senderAvatar.avatarType,
    senderAvatarIconId: senderAvatar.avatarIconId,
    senderAvatarDataUrl: senderAvatar.avatarDataUrl,
    senderSunSign: sanitizeZodiacSign(data.senderSunSign),
    senderMoonSign: sanitizeZodiacSign(data.senderMoonSign),
    senderRisingSign: sanitizeZodiacSign(data.senderRisingSign),
    senderSunDegree: normalizeDegree(
      typeof data.senderSunDegree === "number" ? data.senderSunDegree : 0
    ),
    senderMoonDegree: normalizeDegree(
      typeof data.senderMoonDegree === "number" ? data.senderMoonDegree : 0
    ),
    senderRisingDegree: normalizeDegree(
      typeof data.senderRisingDegree === "number" ? data.senderRisingDegree : 0
    ),
    senderRelationshipTag: sanitizeRelationshipTag(data.senderRelationshipTag),
    recipientUid:
      typeof data.recipientUid === "string" ? data.recipientUid : "",
    recipientFriendCode:
      typeof data.recipientFriendCode === "string"
        ? data.recipientFriendCode
        : "",
    recipientName: sanitizeNonEmpty(
      typeof data.recipientName === "string"
        ? data.recipientName
        : "Cosmic Friend",
      "Cosmic Friend",
      BLUEPRINT_LIMITS.NAME_MAX
    ),
    recipientAvatarType: recipientAvatar.avatarType,
    recipientAvatarIconId: recipientAvatar.avatarIconId,
    recipientAvatarDataUrl: recipientAvatar.avatarDataUrl,
    recipientSunSign: sanitizeZodiacSign(data.recipientSunSign),
    recipientMoonSign: sanitizeZodiacSign(data.recipientMoonSign),
    recipientRisingSign: sanitizeZodiacSign(data.recipientRisingSign),
    recipientSunDegree: normalizeDegree(
      typeof data.recipientSunDegree === "number" ? data.recipientSunDegree : 0
    ),
    recipientMoonDegree: normalizeDegree(
      typeof data.recipientMoonDegree === "number"
        ? data.recipientMoonDegree
        : 0
    ),
    recipientRisingDegree: normalizeDegree(
      typeof data.recipientRisingDegree === "number"
        ? data.recipientRisingDegree
        : 0
    ),
    status: rawStatus,
    createdAtMs,
  };
}

export function subscribeIncomingFriendRequests(
  uid: string,
  onData: (items: FriendRequest[]) => void
): () => void {
  const path = "friendRequests";
  const q = query(
    collection(db, "friendRequests"),
    where("recipientUid", "==", uid),
    limit(BLUEPRINT_LIMITS.MAX_RESCUES_FETCH)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => mapFriendRequestDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(items);
    },
    (error) => {
      console.error(`Incoming friend request listener error (${path}):`, error);
    }
  );
}

export function subscribeOutgoingFriendRequests(
  uid: string,
  onData: (items: FriendRequest[]) => void
): () => void {
  const path = "friendRequests";
  const q = query(
    collection(db, "friendRequests"),
    where("senderUid", "==", uid),
    limit(BLUEPRINT_LIMITS.MAX_RESCUES_FETCH)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => mapFriendRequestDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(items);
    },
    (error) => {
      console.error(`Outgoing friend request listener error (${path}):`, error);
    }
  );
}

export async function createFriendRequest(params: {
  senderUid: string;
  senderProfile: UserProfile;
  recipient: PublicFriendLookupResult;
  relationshipTag: RelationshipTag;
}): Promise<FriendRequest> {
  const { senderUid, senderProfile, recipient, relationshipTag } = params;
  if (!recipient.ownerUid || recipient.ownerUid === senderUid) {
    throw new Error("You can't send a friend request to yourself.");
  }

  const senderFriendCode = normalizeFriendCodeInput(
    senderProfile.friendCode || generateCosmicFriendCode(senderUid)
  );
  const recipientFriendCode = normalizeFriendCodeInput(recipient.friendCode);

  if (senderFriendCode === recipientFriendCode) {
    throw new Error("That's your own Cosmic Friend Code.");
  }

  // Ensure sender's public cosmic profile card exists so rules validation succeeds
  await upsertCosmicPublicCard(
    senderUid,
    {
      ...senderProfile,
      friendCode: senderFriendCode,
    },
    true
  );

  const id = `frq_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 7)}`;
  const path = `friendRequests/${id}`;

  const senderAvatar = sanitizeAvatarFields(senderProfile);
  const recipientAvatar = sanitizeAvatarFields(recipient);

  const senderName = sanitizeNonEmpty(
    senderProfile.name || `${senderProfile.sunSign} Main`,
    `${senderProfile.sunSign} Main`,
    BLUEPRINT_LIMITS.NAME_MAX
  );
  const recipientName = sanitizeNonEmpty(
    recipient.name,
    "Cosmic Friend",
    BLUEPRINT_LIMITS.NAME_MAX
  );
  const safeTag = sanitizeRelationshipTag(relationshipTag);

  const payload = {
    id,
    senderUid,
    senderFriendCode,
    senderName,
    senderAvatarType: senderAvatar.avatarType,
    senderAvatarIconId: senderAvatar.avatarIconId,
    senderAvatarDataUrl: senderAvatar.avatarDataUrl,
    senderSunSign: sanitizeZodiacSign(senderProfile.sunSign),
    senderMoonSign: sanitizeZodiacSign(senderProfile.moonSign),
    senderRisingSign: sanitizeZodiacSign(senderProfile.risingSign),
    senderSunDegree: normalizeDegree(senderProfile.sunDegree),
    senderMoonDegree: normalizeDegree(senderProfile.moonDegree),
    senderRisingDegree: normalizeDegree(senderProfile.risingDegree),
    senderRelationshipTag: safeTag,
    recipientUid: recipient.ownerUid,
    recipientFriendCode,
    recipientName,
    recipientAvatarType: recipientAvatar.avatarType,
    recipientAvatarIconId: recipientAvatar.avatarIconId,
    recipientAvatarDataUrl: recipientAvatar.avatarDataUrl,
    recipientSunSign: sanitizeZodiacSign(recipient.sunSign),
    recipientMoonSign: sanitizeZodiacSign(recipient.moonSign),
    recipientRisingSign: sanitizeZodiacSign(recipient.risingSign),
    recipientSunDegree: normalizeDegree(recipient.sunDegree),
    recipientMoonDegree: normalizeDegree(recipient.moonDegree),
    recipientRisingDegree: normalizeDegree(recipient.risingDegree),
    status: "pending" as const,
  };

  try {
    await setDoc(doc(db, "friendRequests", id), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      ...payload,
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

/**
 * Approves an incoming FriendRequest and atomically updates BOTH parties'
 * /users/{uid}/friends subcollections in one Firestore writeBatch.
 */
export async function approveFriendRequest(params: {
  recipientUid: string;
  recipientProfile: UserProfile;
  request: FriendRequest;
  recipientTag?: RelationshipTag;
}): Promise<void> {
  const {
    recipientUid,
    recipientProfile,
    request,
    recipientTag = "Bestie",
  } = params;

  const senderFriendDocId = `code_${request.senderFriendCode}`;
  const recipientFriendDocId = `code_${request.recipientFriendCode}`;

  const ownFriendRef = doc(
    db,
    "users",
    recipientUid,
    "friends",
    senderFriendDocId
  );
  const senderMirrorFriendRef = doc(
    db,
    "users",
    request.senderUid,
    "friends",
    recipientFriendDocId
  );
  const reqRef = doc(db, "friendRequests", request.id);

  const recipientAvatar = sanitizeAvatarFields(recipientProfile);
  const recipientName = sanitizeNonEmpty(
    recipientProfile.name || request.recipientName,
    request.recipientName,
    BLUEPRINT_LIMITS.NAME_MAX
  );

  const senderAvatar = sanitizeAvatarFields({
    avatarType: request.senderAvatarType,
    avatarIconId: request.senderAvatarIconId,
    avatarDataUrl: request.senderAvatarDataUrl,
  });

  const path = `friendRequests/${request.id}`;
  try {
    // Check live Firestore state directly instead of potentially stale React state
    const ownFriendSnap = await getDoc(ownFriendRef);
    const batch = writeBatch(db);

    // 1. Add (or refresh) sender in recipient's own friends list
    const ownFriendFields = {
      friendUid: request.senderUid,
      friendRequestId: request.id,
      name: sanitizeNonEmpty(
        request.senderName,
        "Cosmic Friend",
        BLUEPRINT_LIMITS.NAME_MAX
      ),
      relationshipTag: sanitizeRelationshipTag(recipientTag),
      ...senderAvatar,
      sunSign: sanitizeZodiacSign(request.senderSunSign),
      moonSign: sanitizeZodiacSign(request.senderMoonSign),
      risingSign: sanitizeZodiacSign(request.senderRisingSign),
      sunDegree: normalizeDegree(request.senderSunDegree),
      moonDegree: normalizeDegree(request.senderMoonDegree),
      risingDegree: normalizeDegree(request.senderRisingDegree),
    };

    if (ownFriendSnap.exists()) {
      batch.update(ownFriendRef, {
        ...ownFriendFields,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(ownFriendRef, {
        id: senderFriendDocId,
        ownerUid: recipientUid,
        source: "code",
        friendCode: request.senderFriendCode,
        ...ownFriendFields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    // 2. Atomically create (or refresh) recipient in sender's friends list
    batch.set(senderMirrorFriendRef, {
      id: recipientFriendDocId,
      ownerUid: request.senderUid,
      source: "code",
      friendCode: request.recipientFriendCode,
      friendUid: recipientUid,
      friendRequestId: request.id,
      name: recipientName,
      relationshipTag: sanitizeRelationshipTag(request.senderRelationshipTag),
      ...recipientAvatar,
      sunSign: sanitizeZodiacSign(recipientProfile.sunSign),
      moonSign: sanitizeZodiacSign(recipientProfile.moonSign),
      risingSign: sanitizeZodiacSign(recipientProfile.risingSign),
      sunDegree: normalizeDegree(recipientProfile.sunDegree),
      moonDegree: normalizeDegree(recipientProfile.moonDegree),
      risingDegree: normalizeDegree(recipientProfile.risingDegree),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // 3. Mark the FriendRequest accepted (atomically verified via existsAfter for both docs)
    batch.update(reqRef, {
      status: "accepted",
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function declineFriendRequest(requestId: string): Promise<void> {
  const path = `friendRequests/${requestId}`;
  try {
    await updateDoc(doc(db, "friendRequests", requestId), {
      status: "declined",
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cancelFriendRequest(requestId: string): Promise<void> {
  const path = `friendRequests/${requestId}`;
  try {
    await updateDoc(doc(db, "friendRequests", requestId), {
      status: "cancelled",
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// =========================================================================
// STREAK TRACKER OPERATIONS
// =========================================================================

export async function fetchStreakTracker(
  uid: string
): Promise<{ exists: boolean; data: StreakData | null }> {
  const path = `users/${uid}/streaks/tracker`;
  try {
    const snap = await getDoc(doc(db, "users", uid, "streaks", "tracker"));
    if (!snap.exists()) {
      return { exists: false, data: null };
    }
    const raw = snap.data();
    const dates = sanitizeCheckInDates(raw.checkInDates);
    const restoredDates = sanitizeCheckInDates(raw.restoredDates ?? []);
    return {
      exists: true,
      data: {
        checkInDates: dates,
        restoredDates,
        currentStreak:
          typeof raw.currentStreak === "number" ? raw.currentStreak : 0,
        longestStreak:
          typeof raw.longestStreak === "number" ? raw.longestStreak : 0,
        lastCheckInDate:
          typeof raw.lastCheckInDate === "string" ? raw.lastCheckInDate : "",
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveStreakTracker(
  uid: string,
  streak: StreakData,
  hasExistingDoc: boolean
): Promise<void> {
  const path = `users/${uid}/streaks/tracker`;
  const ref = doc(db, "users", uid, "streaks", "tracker");
  const dates = sanitizeCheckInDates(streak.checkInDates);
  if (dates.length === 0) return;

  const restoredDates = sanitizeCheckInDates(streak.restoredDates ?? []);
  const currentStreak = Math.max(
    1,
    Math.min(3660, Math.round(streak.currentStreak))
  );
  const longestStreak = Math.max(
    currentStreak,
    Math.min(3660, Math.round(streak.longestStreak))
  );
  const lastCheckInDate = dates[dates.length - 1];

  if (hasExistingDoc) {
    try {
      await updateDoc(ref, {
        checkInDates: dates,
        restoredDates,
        currentStreak,
        longestStreak,
        lastCheckInDate,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  } else {
    try {
      await setDoc(ref, {
        ownerUid: uid,
        checkInDates: dates,
        restoredDates,
        currentStreak,
        longestStreak,
        lastCheckInDate,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }
}

// =========================================================================
// WEEKLY STREAK RESCUE & 2-RESTORES-PER-WEEK QUOTA OPERATIONS
// =========================================================================

const VALID_RESCUE_STATUSES = new Set<StreakRescueStatus>([
  "pending",
  "approved",
  "declined",
  "claimed",
  "cancelled",
]);

function mapRescueDoc(
  id: string,
  data: Record<string, unknown>
): StreakRescueRequest {
  const avatar = sanitizeAvatarFields({
    avatarType: data.requesterAvatarType,
    avatarIconId: data.requesterAvatarIconId,
    avatarDataUrl: data.requesterAvatarDataUrl,
  });
  const rawStatus =
    typeof data.status === "string" &&
    VALID_RESCUE_STATUSES.has(data.status as StreakRescueStatus)
      ? (data.status as StreakRescueStatus)
      : "pending";
  const createdTs = data.createdAt as Timestamp | undefined;
  const createdAtMs =
    createdTs && typeof createdTs.toMillis === "function"
      ? createdTs.toMillis()
      : Date.now();

  return {
    id,
    requesterUid:
      typeof data.requesterUid === "string" ? data.requesterUid : "",
    requesterName: sanitizeNonEmpty(
      typeof data.requesterName === "string" ? data.requesterName : "Friend",
      "Friend",
      BLUEPRINT_LIMITS.NAME_MAX
    ),
    requesterFriendCode:
      typeof data.requesterFriendCode === "string"
        ? data.requesterFriendCode
        : "",
    requesterAvatarType: avatar.avatarType,
    requesterAvatarIconId: avatar.avatarIconId,
    requesterAvatarDataUrl: avatar.avatarDataUrl,
    helperUid: typeof data.helperUid === "string" ? data.helperUid : "",
    helperName: sanitizeNonEmpty(
      typeof data.helperName === "string" ? data.helperName : "Friend",
      "Friend",
      BLUEPRINT_LIMITS.NAME_MAX
    ),
    helperFriendCode:
      typeof data.helperFriendCode === "string" ? data.helperFriendCode : "",
    weekKey: typeof data.weekKey === "string" ? data.weekKey : "",
    buildWeekLabel:
      typeof data.buildWeekLabel === "string"
        ? data.buildWeekLabel
        : "Weekly Streak",
    objectName:
      typeof data.objectName === "string" ? data.objectName : "Weekly Object",
    missedDates: sanitizeCheckInDates(data.missedDates).slice(0, 7),
    note: typeof data.note === "string" ? data.note : "",
    status: rawStatus,
    resolvedWeekKey:
      typeof data.resolvedWeekKey === "string" ? data.resolvedWeekKey : "",
    createdAtMs,
  };
}

export function buildEmptyQuota(
  weekKey: string = getCurrentUtcWeekKey()
): StreakRestoreQuota {
  return {
    weekKey,
    usedCount: 0,
    maxPerWeek: MAX_WEEKLY_FRIEND_RESTORES,
    remaining: MAX_WEEKLY_FRIEND_RESTORES,
    restoredRequestIds: [],
  };
}

export async function fetchWeeklyRestoreQuota(
  uid: string,
  weekKey: string = getCurrentUtcWeekKey()
): Promise<StreakRestoreQuota> {
  const path = `users/${uid}/restoreQuotas/${weekKey}`;
  try {
    const snap = await getDoc(doc(db, "users", uid, "restoreQuotas", weekKey));
    if (!snap.exists()) {
      return buildEmptyQuota(weekKey);
    }
    const raw = snap.data();
    const usedCount =
      typeof raw.usedCount === "number"
        ? Math.min(MAX_WEEKLY_FRIEND_RESTORES, Math.max(0, Math.round(raw.usedCount)))
        : 0;
    const restoredRequestIds = Array.isArray(raw.restoredRequestIds)
      ? raw.restoredRequestIds
          .filter((id): id is string => typeof id === "string")
          .slice(0, MAX_WEEKLY_FRIEND_RESTORES)
      : [];
    return {
      weekKey,
      usedCount,
      maxPerWeek: MAX_WEEKLY_FRIEND_RESTORES,
      remaining: Math.max(0, MAX_WEEKLY_FRIEND_RESTORES - usedCount),
      restoredRequestIds,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function subscribeIncomingRescueRequests(
  uid: string,
  onData: (items: StreakRescueRequest[]) => void
): () => void {
  const path = "streakRescueRequests";
  const q = query(
    collection(db, "streakRescueRequests"),
    where("helperUid", "==", uid),
    limit(BLUEPRINT_LIMITS.MAX_RESCUES_FETCH)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => mapRescueDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(items);
    },
    (error) => {
      console.error(`Incoming rescue listener error (${path}):`, error);
    }
  );
}

export function subscribeOutgoingRescueRequests(
  uid: string,
  onData: (items: StreakRescueRequest[]) => void
): () => void {
  const path = "streakRescueRequests";
  const q = query(
    collection(db, "streakRescueRequests"),
    where("requesterUid", "==", uid),
    limit(BLUEPRINT_LIMITS.MAX_RESCUES_FETCH)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => mapRescueDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(items);
    },
    (error) => {
      console.error(`Outgoing rescue listener error (${path}):`, error);
    }
  );
}

export async function createStreakRescueRequest(params: {
  requesterUid: string;
  requesterProfile: UserProfile;
  friend: FriendProfile;
  buildWeekLabel: string;
  objectName: string;
  missedDates: string[];
  note: string;
}): Promise<StreakRescueRequest> {
  const { requesterUid, requesterProfile, friend } = params;
  const helperCode = normalizeFriendCodeInput(friend.friendCode);
  if (
    friend.source !== "code" ||
    !BLUEPRINT_LIMITS.FRIEND_CODE_PATTERN.test(helperCode)
  ) {
    throw new Error(
      "Only friends added by Cosmic Friend Code can receive live streak rescue requests."
    );
  }

  // Resolve helperUid (use cached friendUid or fetch from /cosmicProfiles/{helperCode})
  let helperUid = (friend.friendUid ?? "").trim();
  if (!helperUid) {
    const publicCard = await lookupCosmicFriendByCode(helperCode);
    if (!publicCard || !publicCard.ownerUid) {
      throw new Error(
        `Could not reach ${friend.name}'s Cosmic Profile (${helperCode}). Ask them to sign in once.`
      );
    }
    helperUid = publicCard.ownerUid;
    // Best-effort backfill of friendUid on owner's friend doc
    try {
      await updateDoc(doc(db, "users", requesterUid, "friends", friend.id), {
        friendUid: helperUid,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Non-fatal
    }
  }

  if (helperUid === requesterUid) {
    throw new Error("You can't restore your own streak — ask an added friend!");
  }

  const missedDates = sanitizeCheckInDates(params.missedDates).slice(0, 7);
  if (missedDates.length === 0) {
    throw new Error("There are no missed days to restore for this week.");
  }

  const weekKey = getCurrentUtcWeekKey();
  const id = `res_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 7)}`;
  const path = `streakRescueRequests/${id}`;

  const avatar = sanitizeAvatarFields(requesterProfile);
  const requesterName = sanitizeNonEmpty(
    requesterProfile.name || `${requesterProfile.sunSign} Main`,
    `${requesterProfile.sunSign} Main`,
    BLUEPRINT_LIMITS.NAME_MAX
  );
  const requesterFriendCode = normalizeFriendCodeInput(
    requesterProfile.friendCode || generateCosmicFriendCode(requesterUid)
  );
  const helperName = sanitizeNonEmpty(
    friend.name,
    "Friend",
    BLUEPRINT_LIMITS.NAME_MAX
  );
  const buildWeekLabel = sanitizeNonEmpty(
    params.buildWeekLabel,
    "Weekly Streak",
    BLUEPRINT_LIMITS.BUILD_WEEK_LABEL_MAX
  );
  const objectName = sanitizeNonEmpty(
    params.objectName,
    "Weekly Object",
    BLUEPRINT_LIMITS.OBJECT_NAME_MAX
  );
  const note = params.note.trim().slice(0, BLUEPRINT_LIMITS.RESCUE_NOTE_MAX);

  try {
    await setDoc(doc(db, "streakRescueRequests", id), {
      id,
      requesterUid,
      requesterName,
      requesterFriendCode,
      requesterAvatarType: avatar.avatarType,
      requesterAvatarIconId: avatar.avatarIconId,
      requesterAvatarDataUrl: avatar.avatarDataUrl,
      helperUid,
      helperName,
      helperFriendCode: helperCode,
      weekKey,
      buildWeekLabel,
      objectName,
      missedDates,
      note,
      status: "pending",
      resolvedWeekKey: "",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return {
      id,
      requesterUid,
      requesterName,
      requesterFriendCode,
      requesterAvatarType: avatar.avatarType,
      requesterAvatarIconId: avatar.avatarIconId,
      requesterAvatarDataUrl: avatar.avatarDataUrl,
      helperUid,
      helperName,
      helperFriendCode: helperCode,
      weekKey,
      buildWeekLabel,
      objectName,
      missedDates,
      note,
      status: "pending",
      resolvedWeekKey: "",
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function approveStreakRescueRequest(
  helperUid: string,
  request: StreakRescueRequest
): Promise<StreakRestoreQuota> {
  const currentWeekKey = getCurrentUtcWeekKey();
  const quotaPath = `users/${helperUid}/restoreQuotas/${currentWeekKey}`;
  const quotaRef = doc(db, "users", helperUid, "restoreQuotas", currentWeekKey);
  const reqRef = doc(db, "streakRescueRequests", request.id);

  // Fetch current weekly quota before atomic batch write
  const existingQuota = await fetchWeeklyRestoreQuota(helperUid, currentWeekKey);
  if (existingQuota.usedCount >= MAX_WEEKLY_FRIEND_RESTORES) {
    throw new Error(
      "You've already used both of your friend streak restores (2/2) for this week! Quota resets Monday UTC."
    );
  }
  if (existingQuota.restoredRequestIds.includes(request.id)) {
    return existingQuota;
  }

  const nextUsedCount = existingQuota.usedCount + 1;
  const nextIds = [...existingQuota.restoredRequestIds, request.id];

  try {
    const batch = writeBatch(db);
    if (existingQuota.usedCount === 0) {
      batch.set(quotaRef, {
        ownerUid: helperUid,
        weekKey: currentWeekKey,
        usedCount: 1,
        restoredRequestIds: [request.id],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(quotaRef, {
        usedCount: nextUsedCount,
        restoredRequestIds: nextIds,
        updatedAt: serverTimestamp(),
      });
    }

    batch.update(reqRef, {
      status: "approved",
      resolvedWeekKey: currentWeekKey,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();

    return {
      weekKey: currentWeekKey,
      usedCount: nextUsedCount,
      maxPerWeek: MAX_WEEKLY_FRIEND_RESTORES,
      remaining: Math.max(0, MAX_WEEKLY_FRIEND_RESTORES - nextUsedCount),
      restoredRequestIds: nextIds,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, quotaPath);
  }
}

export async function declineStreakRescueRequest(
  requestId: string
): Promise<void> {
  const path = `streakRescueRequests/${requestId}`;
  const currentWeekKey = getCurrentUtcWeekKey();
  try {
    await updateDoc(doc(db, "streakRescueRequests", requestId), {
      status: "declined",
      resolvedWeekKey: currentWeekKey,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cancelStreakRescueRequest(
  requestId: string
): Promise<void> {
  const path = `streakRescueRequests/${requestId}`;
  try {
    await updateDoc(doc(db, "streakRescueRequests", requestId), {
      status: "cancelled",
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function claimApprovedStreakRescue(params: {
  uid: string;
  request: StreakRescueRequest;
  currentStreak: StreakData;
  todayKey: string;
}): Promise<StreakData> {
  const { uid, request, currentStreak, todayKey } = params;
  const trackerRef = doc(db, "users", uid, "streaks", "tracker");
  const reqRef = doc(db, "streakRescueRequests", request.id);
  const path = `users/${uid}/streaks/tracker`;

  const nextStreak = applyRestoredDatesToStreak(
    currentStreak,
    request.missedDates,
    todayKey
  );
  const dates = sanitizeCheckInDates(nextStreak.checkInDates);
  const restoredDates = sanitizeCheckInDates(nextStreak.restoredDates ?? []);
  const safeCurrent = Math.max(
    1,
    Math.min(3660, Math.round(nextStreak.currentStreak))
  );
  const safeLongest = Math.max(
    safeCurrent,
    Math.min(3660, Math.round(nextStreak.longestStreak))
  );
  const lastCheckInDate = dates[dates.length - 1] || todayKey;

  try {
    const trackerSnap = await getDoc(trackerRef);
    const batch = writeBatch(db);
    if (trackerSnap.exists()) {
      batch.update(trackerRef, {
        checkInDates: dates,
        restoredDates,
        currentStreak: safeCurrent,
        longestStreak: safeLongest,
        lastCheckInDate,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(trackerRef, {
        ownerUid: uid,
        checkInDates: dates,
        restoredDates,
        currentStreak: safeCurrent,
        longestStreak: safeLongest,
        lastCheckInDate,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    batch.update(reqRef, {
      status: "claimed",
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return {
      checkInDates: dates,
      restoredDates,
      currentStreak: safeCurrent,
      longestStreak: safeLongest,
      lastCheckInDate,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
