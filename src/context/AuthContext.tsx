import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";
import { auth, googleProvider } from "../firebase";
import {
  clearAllDailyCaches,
  getTodayKey,
  loadGuestFriends,
  loadGuestStreaks,
  loadLovePreferences,
  saveGuestFriends,
  saveGuestStreaks,
  saveLovePreferences,
} from "../lib/storage";
import { recordTodayCheckIn } from "../lib/streaks";
import {
  approveFriendRequest,
  approveStreakRescueRequest,
  buildEmptyQuota,
  cancelFriendRequest,
  cancelStreakRescueRequest,
  claimApprovedStreakRescue,
  createFriendRequest,
  createStreakRescueRequest,
  declineFriendRequest,
  declineStreakRescueRequest,
  deleteFriendFromAccount,
  fetchStreakTracker,
  fetchUserAccountData,
  fetchWeeklyRestoreQuota,
  lookupCosmicFriendByCode,
  saveFriendToAccount,
  saveLovePreferencesToAccount,
  saveStreakTracker,
  saveUserChartToAccount,
  subscribeIncomingFriendRequests,
  subscribeIncomingRescueRequests,
  subscribeOutgoingFriendRequests,
  subscribeOutgoingRescueRequests,
  subscribeUserFriends,
  updateFriendTagInAccount,
  upsertCosmicPublicCard,
  type PublicFriendLookupResult,
} from "../lib/userAccount";
import type {
  FriendProfile,
  FriendRequest,
  LovePreferences,
  RelationshipTag,
  StreakData,
  StreakRescueRequest,
  StreakRestoreQuota,
  UserProfile,
} from "../types";

interface SignInOutcome {
  user: User;
  profile: UserProfile | null;
  hasCloudProfile: boolean;
}

interface AuthContextValue {
  authReady: boolean;
  user: User | null;
  savedProfile: UserProfile | null;
  hasCloudProfile: boolean;
  authError: string | null;
  friends: FriendProfile[];
  friendsLoading: boolean;
  streakData: StreakData;
  streakCheckedInThisSession: boolean;
  incomingFriendRequests: FriendRequest[];
  outgoingFriendRequests: FriendRequest[];
  incomingRescueRequests: StreakRescueRequest[];
  outgoingRescueRequests: StreakRescueRequest[];
  restoreQuota: StreakRestoreQuota;
  dismissStreakBanner: () => void;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<SignInOutcome | null>;
  signOutAccount: () => Promise<void>;
  persistChartToAccount: (
    profile: UserProfile,
    overrideUser?: User,
    overrideHasDoc?: boolean
  ) => Promise<UserProfile>;
  persistLovePrefsToAccount: (prefs: LovePreferences) => Promise<void>;
  addFriend: (friend: FriendProfile) => Promise<FriendProfile>;
  updateFriendTag: (
    friendId: string,
    tag: RelationshipTag
  ) => Promise<void>;
  removeFriend: (friendId: string) => Promise<void>;
  lookupFriendByCode: (
    code: string
  ) => Promise<PublicFriendLookupResult | null>;
  sendFriendCodeRequest: (params: {
    recipient: PublicFriendLookupResult;
    relationshipTag: RelationshipTag;
  }) => Promise<FriendRequest>;
  acceptFriendCodeRequest: (
    request: FriendRequest,
    recipientTag?: RelationshipTag
  ) => Promise<void>;
  declineFriendCodeRequest: (requestId: string) => Promise<void>;
  cancelFriendCodeRequest: (requestId: string) => Promise<void>;
  ensureDailyStreakCheckIn: () => Promise<void>;
  sendStreakRescueRequest: (params: {
    friend: FriendProfile;
    buildWeekLabel: string;
    objectName: string;
    missedDates: string[];
    note: string;
  }) => Promise<StreakRescueRequest>;
  approveFriendRescue: (request: StreakRescueRequest) => Promise<void>;
  declineFriendRescue: (requestId: string) => Promise<void>;
  cancelMyRescueRequest: (requestId: string) => Promise<void>;
  claimApprovedRescue: (request: StreakRescueRequest) => Promise<void>;
}

const EMPTY_STREAK: StreakData = {
  checkInDates: [],
  restoredDates: [],
  currentStreak: 0,
  longestStreak: 0,
  lastCheckInDate: "",
};

const AuthContext = createContext<AuthContextValue | null>(null);

function formatAuthError(error: unknown): string | null {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code?: unknown }).code)
      : "";
  if (
    code === "auth/popup-closed-by-user" ||
    code === "auth/cancelled-popup-request"
  ) {
    return null;
  }
  if (code === "auth/popup-blocked") {
    return "Your browser blocked the Google sign-in popup. Allow popups for this site and tap again.";
  }
  if (code === "auth/network-request-failed") {
    return "Network hiccup while connecting to Google. Check your connection and try again.";
  }
  if (error instanceof Error && error.message.includes("Quota exceeded")) {
    return "Daily database quota exceeded. Quota resets tomorrow at midnight Pacific.";
  }
  return "Could not complete Google sign-in. Please try again.";
}

export function FirebaseProvider({ children }: { children: ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [savedProfile, setSavedProfile] = useState<UserProfile | null>(null);
  const [hasCloudProfile, setHasCloudProfile] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [friends, setFriends] = useState<FriendProfile[]>(() =>
    loadGuestFriends()
  );
  const [friendsLoading, setFriendsLoading] = useState(false);
  const [streakData, setStreakData] = useState<StreakData>(
    () => loadGuestStreaks() ?? EMPTY_STREAK
  );
  const [streakCheckedInThisSession, setStreakCheckedInThisSession] =
    useState(false);
  const [incomingFriendRequests, setIncomingFriendRequests] = useState<
    FriendRequest[]
  >([]);
  const [outgoingFriendRequests, setOutgoingFriendRequests] = useState<
    FriendRequest[]
  >([]);
  const [incomingRescueRequests, setIncomingRescueRequests] = useState<
    StreakRescueRequest[]
  >([]);
  const [outgoingRescueRequests, setOutgoingRescueRequests] = useState<
    StreakRescueRequest[]
  >([]);
  const [restoreQuota, setRestoreQuota] = useState<StreakRestoreQuota>(() =>
    buildEmptyQuota()
  );
  const manualSignInRef = useRef(false);
  const streakCheckedUidRef = useRef<string | null>(null);

  const hydrateCloudExtras = useCallback(async (uid: string) => {
    try {
      const [cloudStreak, cloudQuota] = await Promise.all([
        fetchStreakTracker(uid),
        fetchWeeklyRestoreQuota(uid),
      ]);
      setRestoreQuota(cloudQuota);

      const todayKey = getTodayKey();
      const { next, isNewCheckIn } = recordTodayCheckIn(
        cloudStreak.data,
        todayKey
      );
      setStreakData(next);
      streakCheckedUidRef.current = `${uid}:${todayKey}`;

      if (!cloudStreak.exists || isNewCheckIn) {
        await saveStreakTracker(uid, next, cloudStreak.exists);
        if (isNewCheckIn) {
          setStreakCheckedInThisSession(true);
        }
      }
    } catch (err) {
      console.error("Failed hydrating streaks or restore quota:", err);
    }
  }, []);

  // Attach bounded real-time listeners for friends, friend requests, and streak rescues ONLY when authenticated + onboarded
  const activeUid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !activeUid || !hasCloudProfile) {
      setFriendsLoading(false);
      setIncomingFriendRequests([]);
      setOutgoingFriendRequests([]);
      setIncomingRescueRequests([]);
      setOutgoingRescueRequests([]);
      if (!activeUid) {
        setRestoreQuota(buildEmptyQuota());
      }
      return;
    }

    setFriendsLoading(true);
    const unsubFriends = subscribeUserFriends(
      activeUid,
      (liveFriends) => {
        setFriends(liveFriends);
        setFriendsLoading(false);
      },
      () => {
        setFriendsLoading(false);
      }
    );
    const unsubIncomingFr = subscribeIncomingFriendRequests(
      activeUid,
      setIncomingFriendRequests
    );
    const unsubOutgoingFr = subscribeOutgoingFriendRequests(
      activeUid,
      setOutgoingFriendRequests
    );
    const unsubIncoming = subscribeIncomingRescueRequests(
      activeUid,
      setIncomingRescueRequests
    );
    const unsubOutgoing = subscribeOutgoingRescueRequests(
      activeUid,
      setOutgoingRescueRequests
    );

    return () => {
      unsubFriends();
      unsubIncomingFr();
      unsubOutgoingFr();
      unsubIncoming();
      unsubOutgoing();
    };
  }, [authReady, activeUid, hasCloudProfile]);

  useEffect(() => {
    let active = true;

    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      if (!active) return;
      setUser(nextUser);

      if (!nextUser) {
        setSavedProfile(null);
        setHasCloudProfile(false);
        setFriends(loadGuestFriends());
        setStreakData(loadGuestStreaks() ?? EMPTY_STREAK);
        setIncomingFriendRequests([]);
        setOutgoingFriendRequests([]);
        setIncomingRescueRequests([]);
        setOutgoingRescueRequests([]);
        setRestoreQuota(buildEmptyQuota());
        streakCheckedUidRef.current = null;
        setAuthReady(true);
        return;
      }

      if (manualSignInRef.current) {
        setAuthReady(true);
        return;
      }

      setAuthError(null);
      void fetchUserAccountData(nextUser.uid)
        .then(async (data) => {
          if (!active) return;
          setHasCloudProfile(data.exists);
          setSavedProfile(data.profile);
          if (data.lovePrefs) {
            saveLovePreferences(data.lovePrefs);
          }

          if (data.exists && data.profile) {
            // Silently backfill legacy user docs so avatar + friendCode + public card exist
            if (data.needsBackfill) {
              try {
                const updated = await saveUserChartToAccount(
                  nextUser,
                  data.profile,
                  data.lovePrefs ?? loadLovePreferences(),
                  true
                );
                if (active) setSavedProfile(updated);
              } catch (backfillErr) {
                console.error("Legacy profile backfill skipped:", backfillErr);
              }
            } else {
              // Ensure PII-free public Friend Code card is always reachable by friends
              void upsertCosmicPublicCard(nextUser.uid, data.profile);
            }
            if (active) {
              await hydrateCloudExtras(nextUser.uid);
            }
          }
        })
        .catch((err) => {
          if (!active) return;
          console.error("Failed loading user chart:", err);
          setAuthError(
            "Signed in, but could not load your saved chart right now."
          );
        })
        .finally(() => {
          if (!active) return;
          setAuthReady(true);
        });
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [hydrateCloudExtras]);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const dismissStreakBanner = useCallback(() => {
    setStreakCheckedInThisSession(false);
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<SignInOutcome | null> => {
    setAuthError(null);
    manualSignInRef.current = true;
    try {
      const credential = await signInWithPopup(auth, googleProvider);
      const signedInUser = credential.user;
      setUser(signedInUser);
      const data = await fetchUserAccountData(signedInUser.uid);
      setHasCloudProfile(data.exists);
      let finalProfile = data.profile;
      if (data.lovePrefs) {
        saveLovePreferences(data.lovePrefs);
      }

      if (data.exists && data.profile) {
        if (data.needsBackfill) {
          try {
            finalProfile = await saveUserChartToAccount(
              signedInUser,
              data.profile,
              data.lovePrefs ?? loadLovePreferences(),
              true
            );
          } catch (backfillErr) {
            console.error("Backfill error:", backfillErr);
          }
        } else {
          void upsertCosmicPublicCard(signedInUser.uid, data.profile);
        }
        setSavedProfile(finalProfile);
        await hydrateCloudExtras(signedInUser.uid);
      } else {
        setSavedProfile(null);
      }

      return {
        user: signedInUser,
        profile: finalProfile,
        hasCloudProfile: data.exists,
      };
    } catch (err) {
      const msg = formatAuthError(err);
      if (msg) setAuthError(msg);
      return null;
    } finally {
      manualSignInRef.current = false;
    }
  }, [hydrateCloudExtras]);

  const signOutAccount = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
    clearAllDailyCaches();
    setUser(null);
    setSavedProfile(null);
    setHasCloudProfile(false);
    setFriends(loadGuestFriends());
    setStreakData(loadGuestStreaks() ?? EMPTY_STREAK);
    setStreakCheckedInThisSession(false);
    streakCheckedUidRef.current = null;
  }, []);

  const persistChartToAccount = useCallback(
    async (
      profile: UserProfile,
      overrideUser?: User,
      overrideHasDoc?: boolean
    ): Promise<UserProfile> => {
      const targetUser = overrideUser ?? user ?? auth.currentUser;
      if (!targetUser) {
        return profile;
      }
      const existingDoc = overrideHasDoc ?? hasCloudProfile;
      const lovePrefs = loadLovePreferences();
      const saved = await saveUserChartToAccount(
        targetUser,
        profile,
        lovePrefs,
        existingDoc
      );
      setSavedProfile(saved);
      setHasCloudProfile(true);
      if (!existingDoc) {
        await hydrateCloudExtras(targetUser.uid);
      }
      return saved;
    },
    [user, hasCloudProfile, hydrateCloudExtras]
  );

  const persistLovePrefsToAccount = useCallback(
    async (prefs: LovePreferences): Promise<void> => {
      saveLovePreferences(prefs);
      const targetUser = user ?? auth.currentUser;
      if (!targetUser || !hasCloudProfile) return;
      try {
        await saveLovePreferencesToAccount(targetUser.uid, prefs);
      } catch (err) {
        console.error("Could not sync love preferences:", err);
      }
    },
    [user, hasCloudProfile]
  );

  const ensureDailyStreakCheckIn = useCallback(async () => {
    const todayKey = getTodayKey();
    const targetUser = user ?? auth.currentUser;
    const sessionKey = `${targetUser?.uid ?? "guest"}:${todayKey}`;
    if (streakCheckedUidRef.current === sessionKey) return;
    streakCheckedUidRef.current = sessionKey;

    if (targetUser && hasCloudProfile) {
      try {
        const cloudStreak = await fetchStreakTracker(targetUser.uid);
        const { next, isNewCheckIn } = recordTodayCheckIn(
          cloudStreak.data,
          todayKey
        );
        setStreakData(next);
        if (!cloudStreak.exists || isNewCheckIn) {
          await saveStreakTracker(targetUser.uid, next, cloudStreak.exists);
          if (isNewCheckIn) setStreakCheckedInThisSession(true);
        }
      } catch (err) {
        console.error("Cloud streak check-in error:", err);
      }
      return;
    }

    // Guest mode streak tracking in localStorage
    const existing = loadGuestStreaks();
    const { next, isNewCheckIn } = recordTodayCheckIn(existing, todayKey);
    saveGuestStreaks(next);
    setStreakData(next);
    if (isNewCheckIn) {
      setStreakCheckedInThisSession(true);
    }
  }, [user, hasCloudProfile]);

  const addFriend = useCallback(
    async (friend: FriendProfile): Promise<FriendProfile> => {
      const targetUser = user ?? auth.currentUser;
      if (targetUser && hasCloudProfile) {
        const saved = await saveFriendToAccount(targetUser.uid, friend);
        setFriends((prev) => [
          saved,
          ...prev.filter((item) => item.id !== saved.id),
        ]);
        return saved;
      }

      // Guest local storage
      setFriends((prev) => {
        const next = [friend, ...prev.filter((item) => item.id !== friend.id)];
        saveGuestFriends(next);
        return next;
      });
      return friend;
    },
    [user, hasCloudProfile]
  );

  const updateFriendTag = useCallback(
    async (friendId: string, tag: RelationshipTag): Promise<void> => {
      const targetUser = user ?? auth.currentUser;
      if (targetUser && hasCloudProfile) {
        await updateFriendTagInAccount(targetUser.uid, friendId, tag);
      }
      setFriends((prev) => {
        const next = prev.map((f) =>
          f.id === friendId ? { ...f, relationshipTag: tag } : f
        );
        if (!targetUser || !hasCloudProfile) {
          saveGuestFriends(next);
        }
        return next;
      });
    },
    [user, hasCloudProfile]
  );

  const removeFriend = useCallback(
    async (friendId: string): Promise<void> => {
      const targetUser = user ?? auth.currentUser;
      if (targetUser && hasCloudProfile) {
        await deleteFriendFromAccount(targetUser.uid, friendId);
      }
      setFriends((prev) => {
        const next = prev.filter((f) => f.id !== friendId);
        if (!targetUser || !hasCloudProfile) {
          saveGuestFriends(next);
        }
        return next;
      });
    },
    [user, hasCloudProfile]
  );

  const lookupFriendByCode = useCallback(
    async (code: string): Promise<PublicFriendLookupResult | null> => {
      const targetUser = user ?? auth.currentUser;
      if (!targetUser) return null;
      return lookupCosmicFriendByCode(code);
    },
    [user]
  );

  const sendFriendCodeRequest = useCallback(
    async (params: {
      recipient: PublicFriendLookupResult;
      relationshipTag: RelationshipTag;
    }): Promise<FriendRequest> => {
      const targetUser = user ?? auth.currentUser;
      if (!targetUser || !hasCloudProfile || !savedProfile) {
        throw new Error(
          "Sign in with Google on My Chart to send friend requests by Cosmic Code."
        );
      }
      return createFriendRequest({
        senderUid: targetUser.uid,
        senderProfile: savedProfile,
        recipient: params.recipient,
        relationshipTag: params.relationshipTag,
      });
    },
    [user, hasCloudProfile, savedProfile]
  );

  const acceptFriendCodeRequest = useCallback(
    async (
      request: FriendRequest,
      recipientTag: RelationshipTag = "Bestie"
    ): Promise<void> => {
      const targetUser = user ?? auth.currentUser;
      if (!targetUser || !hasCloudProfile || !savedProfile) {
        throw new Error("Sign in to approve friend requests.");
      }
      await approveFriendRequest({
        recipientUid: targetUser.uid,
        recipientProfile: savedProfile,
        request,
        recipientTag,
      });
    },
    [user, hasCloudProfile, savedProfile]
  );

  const declineFriendCodeRequest = useCallback(
    async (requestId: string): Promise<void> => {
      const targetUser = user ?? auth.currentUser;
      if (!targetUser || !hasCloudProfile) return;
      await declineFriendRequest(requestId);
    },
    [user, hasCloudProfile]
  );

  const cancelFriendCodeRequest = useCallback(
    async (requestId: string): Promise<void> => {
      const targetUser = user ?? auth.currentUser;
      if (!targetUser || !hasCloudProfile) return;
      await cancelFriendRequest(requestId);
    },
    [user, hasCloudProfile]
  );

  const sendStreakRescueRequest = useCallback(
    async (params: {
      friend: FriendProfile;
      buildWeekLabel: string;
      objectName: string;
      missedDates: string[];
      note: string;
    }): Promise<StreakRescueRequest> => {
      const targetUser = user ?? auth.currentUser;
      if (!targetUser || !hasCloudProfile || !savedProfile) {
        throw new Error(
          "Sign in with Google on My Chart to send live streak rescue requests to added friends."
        );
      }
      return createStreakRescueRequest({
        requesterUid: targetUser.uid,
        requesterProfile: savedProfile,
        ...params,
      });
    },
    [user, hasCloudProfile, savedProfile]
  );

  const approveFriendRescue = useCallback(
    async (request: StreakRescueRequest): Promise<void> => {
      const targetUser = user ?? auth.currentUser;
      if (!targetUser || !hasCloudProfile) {
        throw new Error("Sign in to restore a friend's streak.");
      }
      const nextQuota = await approveStreakRescueRequest(
        targetUser.uid,
        request
      );
      setRestoreQuota(nextQuota);
    },
    [user, hasCloudProfile]
  );

  const declineFriendRescue = useCallback(
    async (requestId: string): Promise<void> => {
      const targetUser = user ?? auth.currentUser;
      if (!targetUser || !hasCloudProfile) return;
      await declineStreakRescueRequest(requestId);
    },
    [user, hasCloudProfile]
  );

  const cancelMyRescueRequest = useCallback(
    async (requestId: string): Promise<void> => {
      const targetUser = user ?? auth.currentUser;
      if (!targetUser || !hasCloudProfile) return;
      await cancelStreakRescueRequest(requestId);
    },
    [user, hasCloudProfile]
  );

  const claimApprovedRescue = useCallback(
    async (request: StreakRescueRequest): Promise<void> => {
      const targetUser = user ?? auth.currentUser;
      if (!targetUser || !hasCloudProfile) return;
      const todayKey = getTodayKey();
      const nextStreak = await claimApprovedStreakRescue({
        uid: targetUser.uid,
        request,
        currentStreak: streakData,
        todayKey,
      });
      setStreakData(nextStreak);
    },
    [user, hasCloudProfile, streakData]
  );

  return (
    <AuthContext.Provider
      value={{
        authReady,
        user,
        savedProfile,
        hasCloudProfile,
        authError,
        friends,
        friendsLoading,
        streakData,
        streakCheckedInThisSession,
        incomingFriendRequests,
        outgoingFriendRequests,
        incomingRescueRequests,
        outgoingRescueRequests,
        restoreQuota,
        dismissStreakBanner,
        clearAuthError,
        signInWithGoogle,
        signOutAccount,
        persistChartToAccount,
        persistLovePrefsToAccount,
        addFriend,
        updateFriendTag,
        removeFriend,
        lookupFriendByCode,
        sendFriendCodeRequest,
        acceptFriendCodeRequest,
        declineFriendCodeRequest,
        cancelFriendCodeRequest,
        ensureDailyStreakCheckIn,
        sendStreakRescueRequest,
        approveFriendRescue,
        declineFriendRescue,
        cancelMyRescueRequest,
        claimApprovedRescue,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside FirebaseProvider");
  }
  return ctx;
}
