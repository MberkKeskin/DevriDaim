import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import * as Haptics from 'expo-haptics';
import {
  createContext,
  type PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { authenticateDemoAccount, demoAccounts, normalizeEmail } from '@/data/auth';
import { pilotBins } from '@/data/bins';
import { getLevelProgress } from '@/data/levels';
import { initialMissions, rewards } from '@/data/missions';
import { wasteCatalog } from '@/data/wasteCatalog';
import type {
  ActivityEvent,
  ActivityKind,
  AuthUser,
  CashWallet,
  CollectionBin,
  CollectionBinInput,
  DraftScan,
  LoginResult,
  Mission,
  RegisterInput,
  RegisterResult,
  RewardRedeemResult,
  RewardRedemption,
  StoredAccount,
  TrackedWaste,
  TrackingStatus,
  UserStats,
  WalletConversionResult,
  WasteKey,
} from '@/types';

type PersistedState = {
  stats: UserStats;
  missions: Mission[];
  trackedWaste: TrackedWaste[];
  activityLog: ActivityEvent[];
  bins: CollectionBin[];
  redeemedRewards: RewardRedemption[];
  wallet: CashWallet;
};

type AppContextValue = PersistedState & {
  hydrated: boolean;
  authUser: AuthUser | null;
  draftScan: DraftScan | null;
  login: (email: string, password: string) => Promise<LoginResult>;
  register: (input: RegisterInput) => Promise<RegisterResult>;
  logout: () => Promise<void>;
  setDraftScan: (draft: DraftScan | null) => void;
  addBin: (input: CollectionBinInput) => CollectionBin;
  updateBin: (id: string, patch: Partial<CollectionBin>) => void;
  removeBin: (id: string) => void;
  addDraftToTracking: (overrideKey?: WasteKey) => string | null;
  advanceTracking: (id: string) => void;
  claimMission: (id: string) => void;
  redeemReward: (rewardId: string, locationId: string) => RewardRedeemResult;
  convertPointsToCash: (points: number) => WalletConversionResult;
  completeMissionDemo: (id: string) => void;
  resetDemo: () => Promise<void>;
};

const LEGACY_STORAGE_KEY = 'devridaim-state-v2';
const STORAGE_KEY_PREFIX = 'devridaim-state-v3';
const SESSION_KEY = 'devridaim-session-v1';
const ACCOUNTS_KEY = 'devridaim-accounts-v1';

const storageKeyForUser = (userId: string) => `${STORAGE_KEY_PREFIX}:${userId}`;
const isDemoUser = (userId: string) => demoAccounts.some((account) => account.id === userId);

const hashPassword = (password: string, salt: string) =>
  Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}:${password}`);

const isoAtDayOffset = (now: number, daysAgo: number, hour: number, minute = 0) => {
  const date = new Date(now);
  date.setDate(date.getDate() - daysAgo);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
};

const isSameLocalDay = (value: string, comparison = new Date()) => {
  const date = new Date(value);
  return date.getFullYear() === comparison.getFullYear()
    && date.getMonth() === comparison.getMonth()
    && date.getDate() === comparison.getDate();
};

const seedState = (): PersistedState => {
  const now = Date.now();
  return {
    stats: {
      name: 'Mustafa',
      points: 1240,
      experiencePoints: 1240,
      streak: 6,
      longestStreak: 11,
      lastDailyCompletionAt: isoAtDayOffset(now, 0, 10, 10),
      wasteCount: 12,
      carbonSavedKg: 2.84,
      verifiedCount: 9,
      level: 4,
    },
    missions: initialMissions.map((mission) =>
      mission.id === 'daily-green-step'
        ? {
            ...mission,
            current: mission.target,
            completed: true,
            completedAt: isoAtDayOffset(now, 0, 10, 10),
          }
        : { ...mission },
    ),
    wallet: {
      balanceTry: 18.5,
      lifetimeEarnedTry: 24,
      transactions: [
        {
          id: 'wallet-seed-daily',
          kind: 'mission_reward',
          title: 'Günlük görev nakit ödülü',
          detail: 'Günün yeşil adımı',
          amountTry: 1.5,
          occurredAt: isoAtDayOffset(now, 0, 10, 12),
        },
        {
          id: 'wallet-seed-weekly',
          kind: 'mission_reward',
          title: 'Haftalık görev nakit ödülü',
          detail: '3 atık döngüsü tamamlandı',
          amountTry: 4,
          occurredAt: isoAtDayOffset(now, 4, 12, 35),
        },
      ],
    },
    redeemedRewards: [],
    bins: pilotBins.map((bin) => ({ ...bin, accepted: [...bin.accepted] })),
    trackedWaste: [
      {
        id: 'seed-paper',
        wasteKey: 'paper',
        createdAt: new Date(now - 5 * 60 * 60 * 1000).toISOString(),
        updatedAt: new Date(now - 2 * 60 * 60 * 1000).toISOString(),
        status: 'delivered',
        pointsEarned: 0,
        carbonKg: wasteCatalog.paper.carbonKg,
        serviceMode: 'demo',
      },
      {
        id: 'seed-glass',
        wasteKey: 'glass',
        createdAt: new Date(now - 28 * 60 * 60 * 1000).toISOString(),
        updatedAt: new Date(now - 22 * 60 * 60 * 1000).toISOString(),
        status: 'verified',
        pointsEarned: 80,
        carbonKg: wasteCatalog.glass.carbonKg,
        serviceMode: 'demo',
      },
    ],
    activityLog: [
      {
        id: 'seed-activity-paper-delivered',
        kind: 'waste_delivered',
        title: 'Kâğıt teslim noktasına ulaştırıldı',
        detail: 'Kampüs Döngü Noktası • süreç devam ediyor',
        occurredAt: isoAtDayOffset(now, 0, 16, 20),
      },
      {
        id: 'seed-activity-daily-mission',
        kind: 'mission_completed',
        title: 'Günlük sürdürülebilir adım tamamlandı',
        detail: 'Seri korundu ve günlük hedefe katkı sağlandı.',
        occurredAt: isoAtDayOffset(now, 0, 10, 10),
        points: 60,
      },
      {
        id: 'seed-activity-glass-verified',
        kind: 'waste_verified',
        title: 'Cam atık doğrulandı',
        detail: 'Geri dönüşüm süreci başarıyla tamamlandı.',
        occurredAt: isoAtDayOffset(now, 1, 17, 40),
        points: 80,
      },
      {
        id: 'seed-activity-plastic-identified',
        kind: 'waste_identified',
        title: 'Plastik şişe tanımlandı',
        detail: 'Fotoğraf analizi ile atık türü belirlendi.',
        occurredAt: isoAtDayOffset(now, 2, 13, 5),
      },
      {
        id: 'seed-activity-prepared',
        kind: 'waste_prepared',
        title: 'Metal ambalaj teslimata hazırlandı',
        detail: 'Ambalaj temizlendi ve ayrıştırıldı.',
        occurredAt: isoAtDayOffset(now, 3, 18, 15),
      },
      {
        id: 'seed-activity-weekly-mission',
        kind: 'mission_completed',
        title: 'Haftalık göreve katkı sağlandı',
        detail: 'Bu hafta 3 atık döngüsü görevinde ilerleme kaydedildi.',
        occurredAt: isoAtDayOffset(now, 4, 12, 30),
      },
      {
        id: 'seed-activity-metal-verified',
        kind: 'waste_verified',
        title: 'Metal atık doğrulandı',
        detail: 'Doğrulanmış teslim için puan kazanıldı.',
        occurredAt: isoAtDayOffset(now, 5, 15, 45),
        points: 80,
      },
    ],
  };
};

const freshAccountState = (name: string): PersistedState => ({
  stats: {
    name: name.trim().split(/\s+/)[0] || 'Kullanıcı',
    points: 0,
    experiencePoints: 0,
    streak: 0,
    longestStreak: 0,
    wasteCount: 0,
    carbonSavedKg: 0,
    verifiedCount: 0,
    level: 1,
  },
  missions: initialMissions.map((mission) => ({
    ...mission,
    current: 0,
    completed: false,
    claimed: false,
  })),
  wallet: {
    balanceTry: 0,
    lifetimeEarnedTry: 0,
    transactions: [],
  },
  redeemedRewards: [],
  bins: pilotBins.map((bin) => ({ ...bin, accepted: [...bin.accepted] })),
  trackedWaste: [],
  activityLog: [],
});

const mergeStoredState = (base: PersistedState, storedState: string | null): PersistedState => {
  if (!storedState) return base;
  try {
    const parsed = JSON.parse(storedState) as Partial<PersistedState>;
    const missions = base.missions.map((definition) => {
      const storedMission = parsed.missions?.find((mission) => mission.id === definition.id);
      const mission = storedMission ? { ...definition, ...storedMission } : definition;
      if (mission.cadence === 'daily' && mission.completedAt && !isSameLocalDay(mission.completedAt)) {
        return { ...mission, current: 0, completed: false, claimed: false, completedAt: undefined };
      }
      return mission;
    });
    return {
      stats: {
        ...base.stats,
        ...parsed.stats,
        experiencePoints:
          parsed.stats?.experiencePoints ?? parsed.stats?.points ?? base.stats.experiencePoints,
      },
      missions,
      trackedWaste: parsed.trackedWaste ?? base.trackedWaste,
      activityLog: parsed.activityLog ?? base.activityLog,
      bins: parsed.bins ?? base.bins,
      redeemedRewards: parsed.redeemedRewards ?? base.redeemedRewards,
      wallet: {
        ...base.wallet,
        ...parsed.wallet,
        transactions: parsed.wallet?.transactions ?? base.wallet.transactions,
      },
    };
  } catch {
    return base;
  }
};

const loadStateForUser = async (user: AuthUser) => {
  const base = isDemoUser(user.id) ? seedState() : freshAccountState(user.name);
  try {
    const storedState = await AsyncStorage.getItem(storageKeyForUser(user.id));
    if (storedState) return mergeStoredState(base, storedState);

    // Eski tekil demo deposunu yalnızca ana bireysel demo hesabına taşı.
    if (user.id === 'user-mustafa') {
      const legacyState = await AsyncStorage.getItem(LEGACY_STORAGE_KEY);
      return mergeStoredState(base, legacyState);
    }
  } catch {
    // Bozuk veya erişilemeyen yerel veri ilgili hesabın başlangıç akışını durdurmamalı.
  }
  return base;
};

const AppContext = createContext<AppContextValue | null>(null);

const nextStatus: Record<TrackingStatus, TrackingStatus> = {
  identified: 'prepared',
  prepared: 'delivered',
  delivered: 'verified',
  verified: 'verified',
};

const trackingActivityKinds: Record<TrackingStatus, ActivityKind> = {
  identified: 'waste_identified',
  prepared: 'waste_prepared',
  delivered: 'waste_delivered',
  verified: 'waste_verified',
};

const trackingActivityTitles: Record<TrackingStatus, string> = {
  identified: 'tanımlandı',
  prepared: 'teslimata hazırlandı',
  delivered: 'teslim noktasına ulaştırıldı',
  verified: 'doğrulandı',
};

const statusForFill = (fillPercent: number): CollectionBin['status'] => {
  if (fillPercent >= 90) return 'full';
  if (fillPercent >= 70) return 'near-full';
  return 'available';
};

const addEarnedPoints = (stats: UserStats, amount: number): UserStats => {
  const experiencePoints = stats.experiencePoints + amount;
  return {
    ...stats,
    points: stats.points + amount,
    experiencePoints,
    level: getLevelProgress(experiencePoints).current.level,
  };
};

const addCashToWallet = (
  wallet: CashWallet,
  amountTry: number,
  title: string,
  detail: string,
  occurredAt: string,
): CashWallet => ({
  balanceTry: Number((wallet.balanceTry + amountTry).toFixed(2)),
  lifetimeEarnedTry: Number((wallet.lifetimeEarnedTry + amountTry).toFixed(2)),
  transactions: [
    {
      id: `wallet-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      kind: 'mission_reward',
      title,
      detail,
      amountTry,
      occurredAt,
    },
    ...wallet.transactions,
  ],
});

export function AppProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState<PersistedState>(() => seedState());
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [stateOwnerId, setStateOwnerId] = useState<string | null>(null);
  const [registeredAccounts, setRegisteredAccounts] = useState<StoredAccount[]>([]);
  const [draftScan, setDraftScan] = useState<DraftScan | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      AsyncStorage.getItem(SESSION_KEY),
      AsyncStorage.getItem(ACCOUNTS_KEY),
    ])
      .then(async ([storedSession, storedAccounts]) => {
        if (!mounted) return;
        if (storedSession) {
          const sessionUser = JSON.parse(storedSession) as AuthUser;
          const userState = await loadStateForUser(sessionUser);
          if (!mounted) return;
          setState(userState);
          setAuthUser(sessionUser);
          setStateOwnerId(sessionUser.id);
        }
        if (storedAccounts) setRegisteredAccounts(JSON.parse(storedAccounts) as StoredAccount[]);
      })
      .catch(() => {
        // Bozuk veya erişilemeyen yerel veri demo akışını durdurmamalı.
      })
      .finally(() => mounted && setHydrated(true));

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated || !authUser || stateOwnerId !== authUser.id) return;
    AsyncStorage.setItem(storageKeyForUser(authUser.id), JSON.stringify(state)).catch(() => {
      // Kalıcılık hatası kullanıcı etkileşimini engellemez.
    });
  }, [authUser, hydrated, state, stateOwnerId]);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(ACCOUNTS_KEY, JSON.stringify(registeredAccounts)).catch(() => {
      // Hesap deposu hatası demo ekranını durdurmamalı.
    });
  }, [hydrated, registeredAccounts]);

  const login = useCallback(async (email: string, password: string): Promise<LoginResult> => {
    const demoAccount = authenticateDemoAccount(email, password);
    let user: AuthUser | undefined;

    if (demoAccount) {
      const { password: _password, label: _label, description: _description, ...demoUser } = demoAccount;
      user = demoUser;
    } else {
      const storedAccount = registeredAccounts.find(
        (account) => account.email === normalizeEmail(email),
      );
      if (storedAccount) {
        const passwordHash = await hashPassword(password, storedAccount.passwordSalt);
        if (passwordHash === storedAccount.passwordHash) {
          const {
            passwordHash: _passwordHash,
            passwordSalt: _passwordSalt,
            createdAt: _createdAt,
            ...storedUser
          } = storedAccount;
          user = storedUser;
        }
      }
    }

    if (!user) return { ok: false, message: 'E-posta veya şifre hatalı.' };
    const userState = await loadStateForUser(user);
    setState(userState);
    setStateOwnerId(user.id);
    setAuthUser(user);
    await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(user));
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    return { ok: true, user };
  }, [registeredAccounts]);

  const register = useCallback(async (input: RegisterInput): Promise<RegisterResult> => {
    const firstName = input.firstName.trim();
    const lastName = input.lastName.trim();
    const email = normalizeEmail(input.email);

    if (firstName.length < 2 || lastName.length < 2) {
      return { ok: false, message: 'Ad ve soyad en az 2 karakter olmalıdır.' };
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { ok: false, message: 'Geçerli bir e-posta adresi yazmalısın.' };
    }
    if (input.password.length < 6 || !/[A-Za-zÇĞİÖŞÜçğıöşü]/.test(input.password) || !/\d/.test(input.password)) {
      return { ok: false, message: 'Şifre en az 6 karakter, bir harf ve bir rakam içermelidir.' };
    }
    const emailExists = demoAccounts.some((account) => account.email === email)
      || registeredAccounts.some((account) => account.email === email);
    if (emailExists) return { ok: false, message: 'Bu e-posta adresiyle daha önce hesap açılmış.' };

    const passwordSalt = Crypto.randomUUID();
    const passwordHash = await hashPassword(input.password, passwordSalt);
    const user: AuthUser = {
      id: `account-${Crypto.randomUUID()}`,
      name: `${firstName} ${lastName}`,
      email,
      role: input.role,
      organization:
        input.role === 'admin'
          ? 'Devridaim Yönetim'
          : input.role === 'organization'
            ? 'Yeni kurum hesabı'
            : undefined,
      region: input.role === 'citizen' ? undefined : 'Bölge atanmamış',
    };
    const account: StoredAccount = {
      ...user,
      passwordHash,
      passwordSalt,
      createdAt: new Date().toISOString(),
    };

    const nextAccounts = [...registeredAccounts, account];
    const accountState = freshAccountState(user.name);
    setRegisteredAccounts(nextAccounts);
    setState(accountState);
    setStateOwnerId(user.id);
    setAuthUser(user);
    await Promise.all([
      AsyncStorage.setItem(ACCOUNTS_KEY, JSON.stringify(nextAccounts)),
      AsyncStorage.setItem(SESSION_KEY, JSON.stringify(user)),
      AsyncStorage.setItem(storageKeyForUser(user.id), JSON.stringify(accountState)),
    ]);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    return { ok: true, user };
  }, [registeredAccounts]);

  const logout = useCallback(async () => {
    setAuthUser(null);
    setStateOwnerId(null);
    setDraftScan(null);
    await AsyncStorage.removeItem(SESSION_KEY);
  }, []);

  const addBin = useCallback((input: CollectionBinInput) => {
    const fillPercent = Math.max(0, Math.min(100, Math.round(input.fillPercent)));
    const bin: CollectionBin = {
      ...input,
      id: `bin-admin-${Date.now()}`,
      fillPercent,
      status: statusForFill(fillPercent),
      updatedLabel: 'Az önce admin tarafından eklendi',
      distanceKm: input.distanceKm ?? 0,
    };
    setState((current) => ({ ...current, bins: [bin, ...current.bins] }));
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    return bin;
  }, []);

  const updateBin = useCallback((id: string, patch: Partial<CollectionBin>) => {
    setState((current) => ({
      ...current,
      bins: current.bins.map((bin) => {
        if (bin.id !== id) return bin;
        const fillPercent = Math.max(
          0,
          Math.min(100, Math.round(patch.fillPercent ?? bin.fillPercent)),
        );
        return {
          ...bin,
          ...patch,
          fillPercent,
          status: patch.status ?? statusForFill(fillPercent),
          updatedLabel: 'Az önce admin tarafından güncellendi',
        };
      }),
    }));
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, []);

  const removeBin = useCallback((id: string) => {
    setState((current) => ({
      ...current,
      bins: current.bins.filter((bin) => bin.id !== id),
    }));
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  }, []);

  const addDraftToTracking = useCallback(
    (overrideKey?: WasteKey) => {
      if (!draftScan) return null;
      const wasteKey = overrideKey ?? draftScan.analysis.wasteKey;
      const now = new Date().toISOString();
      const id = `waste-${Date.now()}`;
      const item: TrackedWaste = {
        id,
        wasteKey,
        imageUri: draftScan.imageUri,
        createdAt: now,
        updatedAt: now,
        status: 'identified',
        pointsEarned: 0,
        carbonKg: wasteCatalog[wasteKey].carbonKg,
        serviceMode: draftScan.analysis.serviceMode,
      };

      setState((current) => ({
        ...current,
        stats: {
          ...current.stats,
          wasteCount: current.stats.wasteCount + 1,
        },
        missions: current.missions.map((mission) => {
          if (mission.id !== 'weekly-3' || mission.completed) return mission;
          const value = Math.min(mission.target, mission.current + 1);
          return { ...mission, current: value, completed: value >= mission.target };
        }),
        trackedWaste: [item, ...current.trackedWaste],
        activityLog: [
          {
            id: `activity-identify-${Date.now()}`,
            kind: 'waste_identified',
            title: `${wasteCatalog[wasteKey].shortName} tanımlandı`,
            detail: 'Fotoğraf analizi ile yeni bir atık süreci başlatıldı.',
            occurredAt: now,
          },
          ...current.activityLog,
        ],
      }));
      setDraftScan(null);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      return id;
    },
    [draftScan],
  );

  const advanceTracking = useCallback((id: string) => {
    setState((current) => {
      const target = current.trackedWaste.find((item) => item.id === id);
      if (!target || target.status === 'verified') return current;

      const updatedStatus = nextStatus[target.status];
      const becameVerified = updatedStatus === 'verified';
      const dailyMission = current.missions.find((mission) => mission.id === 'daily-green-step');
      const completesDailyMission = becameVerified && Boolean(dailyMission && !dailyMission.completed);
      const pointsEarned = becameVerified ? 80 : target.pointsEarned;
      const occurredAt = new Date().toISOString();
      const verifiedStats = becameVerified
        ? {
            ...addEarnedPoints(current.stats, 80),
            verifiedCount: current.stats.verifiedCount + 1,
            carbonSavedKg: Number(
              (current.stats.carbonSavedKg + target.carbonKg).toFixed(2),
            ),
          }
        : current.stats;
      const nextStreak = completesDailyMission ? verifiedStats.streak + 1 : verifiedStats.streak;
      const stats = completesDailyMission
        ? {
            ...verifiedStats,
            streak: nextStreak,
            longestStreak: Math.max(verifiedStats.longestStreak, nextStreak),
            lastDailyCompletionAt: occurredAt,
          }
        : verifiedStats;

      return {
        ...current,
        stats,
        missions: completesDailyMission
          ? current.missions.map((mission) =>
              mission.id === 'daily-green-step'
                ? {
                    ...mission,
                    current: mission.target,
                    completed: true,
                    completedAt: occurredAt,
                  }
                : mission,
            )
          : current.missions,
        trackedWaste: current.trackedWaste.map((item) =>
          item.id === id
            ? {
                ...item,
                status: updatedStatus,
                updatedAt: occurredAt,
                pointsEarned,
              }
            : item,
        ),
        activityLog: [
          ...(completesDailyMission
            ? [
                {
                  id: `activity-daily-${Date.now()}`,
                  kind: 'mission_completed' as ActivityKind,
                  title: 'Günün yeşil adımı tamamlandı',
                  detail: 'Aktif serin korundu; ateşin bugün için yanıyor.',
                  occurredAt,
                },
              ]
            : []),
          {
            id: `activity-track-${Date.now()}`,
            kind: trackingActivityKinds[updatedStatus],
            title: `${wasteCatalog[target.wasteKey].shortName} ${trackingActivityTitles[updatedStatus]}`,
            detail: becameVerified
              ? 'Döngü tamamlandı ve çevresel etki kaydedildi.'
              : 'Atık izleme sürecinde yeni bir aşamaya geçildi.',
            occurredAt,
            points: becameVerified ? 80 : undefined,
          },
          ...current.activityLog,
        ],
      };
    });
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  }, []);

  const claimMission = useCallback((id: string) => {
    setState((current) => {
      const mission = current.missions.find((item) => item.id === id);
      if (!mission?.completed || mission.claimed) return current;
      const occurredAt = new Date().toISOString();
      const cashReward = mission.cashReward ?? 0;
      return {
        ...current,
        stats: addEarnedPoints(current.stats, mission.reward),
        wallet: cashReward > 0
          ? addCashToWallet(
              current.wallet,
              cashReward,
              'Görev nakit ödülü',
              mission.title,
              occurredAt,
            )
          : current.wallet,
        missions: current.missions.map((item) =>
          item.id === id ? { ...item, claimed: true } : item,
        ),
        activityLog: [
          {
            id: `activity-reward-${Date.now()}`,
            kind: 'reward_claimed',
            title: `${mission.title} ödülü alındı`,
            detail: cashReward > 0
              ? `${mission.reward} puan ve ₺${cashReward.toLocaleString('tr-TR')} cüzdana eklendi.`
              : 'Görev puanı hesabına eklendi.',
            occurredAt,
            points: mission.reward,
          },
          ...current.activityLog,
        ],
      };
    });
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, []);

  const redeemReward = useCallback(
    (rewardId: string, locationId: string): RewardRedeemResult => {
      const reward = rewards.find((item) => item.id === rewardId);
      const location = reward?.locations.find((item) => item.id === locationId);
      if (!reward || !location) return { ok: false, message: 'Ödül veya teslim noktası bulunamadı.' };

      const existing = state.redeemedRewards.find((item) => item.rewardId === rewardId);
      if (existing) return { ok: false, message: 'Bu ödül daha önce kullanılmış.' };
      if (state.stats.points < reward.points) {
        return {
          ok: false,
          message: `Bu ödül için ${(reward.points - state.stats.points).toLocaleString('tr-TR')} puan daha gerekli.`,
        };
      }

      const redeemedAt = new Date().toISOString();
      const redemption: RewardRedemption = {
        id: `redemption-${Date.now()}`,
        rewardId,
        locationId,
        code: `DVR-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
        redeemedAt,
        pointsSpent: reward.points,
      };
      const pointsRemaining = state.stats.points - reward.points;

      setState((current) => {
        if (
          current.stats.points < reward.points ||
          current.redeemedRewards.some((item) => item.rewardId === rewardId)
        ) return current;
        return {
          ...current,
          stats: { ...current.stats, points: current.stats.points - reward.points },
          redeemedRewards: [redemption, ...current.redeemedRewards],
          activityLog: [
            {
              id: `activity-catalog-reward-${Date.now()}`,
              kind: 'catalog_reward_redeemed',
              title: `${reward.title} kullanıldı`,
              detail: `${location.name} • ${reward.points.toLocaleString('tr-TR')} puan harcandı.`,
              occurredAt: redeemedAt,
              points: -reward.points,
            },
            ...current.activityLog,
          ],
        };
      });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      return { ok: true, redemption, pointsRemaining };
    },
    [state.redeemedRewards, state.stats.points],
  );

  const convertPointsToCash = useCallback((points: number): WalletConversionResult => {
    if (!Number.isInteger(points) || points < 100 || points % 50 !== 0) {
      return { ok: false, message: 'En az 100 ve 50’nin katı kadar puan seçmelisin.' };
    }
    if (state.stats.points < points) {
      return {
        ok: false,
        message: `${(points - state.stats.points).toLocaleString('tr-TR')} puan daha gerekli.`,
      };
    }

    const amountTry = Number((points / 100).toFixed(2));
    const occurredAt = new Date().toISOString();
    setState((current) => {
      if (current.stats.points < points) return current;
      return {
        ...current,
        stats: { ...current.stats, points: current.stats.points - points },
        wallet: {
          balanceTry: Number((current.wallet.balanceTry + amountTry).toFixed(2)),
          lifetimeEarnedTry: Number((current.wallet.lifetimeEarnedTry + amountTry).toFixed(2)),
          transactions: [
            {
              id: `wallet-conversion-${Date.now()}`,
              kind: 'points_conversion',
              title: 'Puan nakde çevrildi',
              detail: `${points.toLocaleString('tr-TR')} puan`,
              amountTry,
              occurredAt,
            },
            ...current.wallet.transactions,
          ],
        },
        activityLog: [
          {
            id: `activity-wallet-${Date.now()}`,
            kind: 'reward_claimed',
            title: 'Cüzdan bakiyesi yüklendi',
            detail: `${points.toLocaleString('tr-TR')} puan karşılığında ₺${amountTry.toLocaleString('tr-TR')} eklendi.`,
            occurredAt,
            points: -points,
          },
          ...current.activityLog,
        ],
      };
    });
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    return { ok: true, amountTry, pointsRemaining: state.stats.points - points };
  }, [state.stats.points]);

  const completeMissionDemo = useCallback((id: string) => {
    setState((current) => {
      const target = current.missions.find((mission) => mission.id === id);
      if (!target || target.completed) return current;
      const occurredAt = new Date().toISOString();
      const completesDailyMission = target.id === 'daily-green-step';
      const nextStreak = completesDailyMission ? current.stats.streak + 1 : current.stats.streak;
      return {
        ...current,
        stats: completesDailyMission
          ? {
              ...current.stats,
              streak: nextStreak,
              longestStreak: Math.max(current.stats.longestStreak, nextStreak),
              lastDailyCompletionAt: occurredAt,
            }
          : current.stats,
        missions: current.missions.map((mission) =>
          mission.id === id
            ? {
                ...mission,
                current: mission.target,
                completed: true,
                completedAt: completesDailyMission ? occurredAt : mission.completedAt,
              }
            : mission,
        ),
        activityLog: [
          {
            id: `activity-mission-${Date.now()}`,
            kind: 'mission_completed',
            title: `${target.title} tamamlandı`,
            detail: completesDailyMission
              ? 'Aktif serin korundu; ateşin bugün için yanıyor.'
              : 'Görev ödülü alınmaya hazır.',
            occurredAt,
          },
          ...current.activityLog,
        ],
      };
    });
  }, []);

  const resetDemo = useCallback(async () => {
    if (!authUser) return;
    const fresh = isDemoUser(authUser.id) ? seedState() : freshAccountState(authUser.name);
    setState(fresh);
    setDraftScan(null);
    await AsyncStorage.setItem(storageKeyForUser(authUser.id), JSON.stringify(fresh));
  }, [authUser]);

  const value = useMemo<AppContextValue>(
    () => ({
      ...state,
      hydrated,
      authUser,
      draftScan,
      login,
      register,
      logout,
      setDraftScan,
      addBin,
      updateBin,
      removeBin,
      addDraftToTracking,
      advanceTracking,
      claimMission,
      redeemReward,
      convertPointsToCash,
      completeMissionDemo,
      resetDemo,
    }),
    [
      addBin,
      addDraftToTracking,
      advanceTracking,
      authUser,
      claimMission,
      completeMissionDemo,
      convertPointsToCash,
      draftScan,
      hydrated,
      login,
      logout,
      register,
      redeemReward,
      removeBin,
      resetDemo,
      state,
      updateBin,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const value = useContext(AppContext);
  if (!value) throw new Error('useApp yalnızca AppProvider içinde kullanılabilir.');
  return value;
}
