export type WasteKey =
  | 'plastic_bottle'
  | 'aluminum_can'
  | 'glass'
  | 'paper'
  | 'organic'
  | 'battery';

export type ServiceMode = 'remote-ai' | 'demo' | 'offline-fallback';

export type WasteProfile = {
  key: WasteKey;
  name: string;
  shortName: string;
  category: string;
  icon: string;
  color: string;
  softColor: string;
  binLabel: string;
  recyclable: boolean;
  carbonKg: number;
  carbonLabel: string;
  waterLiters: number | null;
  waterLabel: string;
  decomposition: string;
  preparation: string[];
  warning?: string;
};

export type WasteAnalysis = {
  wasteKey: WasteKey;
  confidence: number;
  explanation: string;
  serviceMode: ServiceMode;
  detections?: WasteDetection[];
  model?: DetectionModelInfo;
  latencyMs?: number;
};

export type DraftScan = {
  imageUri: string;
  imageWidth?: number;
  imageHeight?: number;
  analysis: WasteAnalysis;
};

export type NormalizedBoundingBox = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type WasteDetection = {
  wasteKey: WasteKey;
  confidence: number;
  box: NormalizedBoundingBox;
};

export type DetectionModelInfo = {
  name: string;
  version: string;
  backend: string;
  inputSize: number;
};

export type WasteDetectionResult = {
  detections: WasteDetection[];
  imageWidth: number;
  imageHeight: number;
  latencyMs: number;
  model: DetectionModelInfo;
};

export type TrackingStatus = 'identified' | 'prepared' | 'delivered' | 'verified';

export type TrackedWaste = {
  id: string;
  wasteKey: WasteKey;
  imageUri?: string;
  createdAt: string;
  updatedAt: string;
  status: TrackingStatus;
  pointsEarned: number;
  carbonKg: number;
  serviceMode: ServiceMode;
};

export type Mission = {
  id: string;
  title: string;
  description: string;
  icon: string;
  color: string;
  softColor: string;
  current: number;
  target: number;
  reward: number;
  cashReward?: number;
  cadence?: 'daily' | 'weekly' | 'one-time';
  completedAt?: string;
  completed: boolean;
  claimed: boolean;
};

export type WalletTransactionKind = 'mission_reward' | 'points_conversion';

export type WalletTransaction = {
  id: string;
  kind: WalletTransactionKind;
  title: string;
  detail: string;
  amountTry: number;
  occurredAt: string;
};

export type CashWallet = {
  balanceTry: number;
  lifetimeEarnedTry: number;
  transactions: WalletTransaction[];
};

export type WalletConversionResult =
  | { ok: true; amountTry: number; pointsRemaining: number }
  | { ok: false; message: string };

export type ActivityKind =
  | 'waste_identified'
  | 'waste_prepared'
  | 'waste_delivered'
  | 'waste_verified'
  | 'mission_completed'
  | 'reward_claimed'
  | 'catalog_reward_redeemed';

export type ActivityEvent = {
  id: string;
  kind: ActivityKind;
  title: string;
  detail?: string;
  occurredAt: string;
  points?: number;
};

export type Reward = {
  id: string;
  title: string;
  partner: string;
  points: number;
  icon: string;
  color: string;
  description: string;
  validity: string;
  terms: string[];
  locations: RewardLocation[];
};

export type RewardLocation = {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  openingHours: string;
  distanceKm: number;
};

export type RewardRedemption = {
  id: string;
  rewardId: string;
  locationId: string;
  code: string;
  redeemedAt: string;
  pointsSpent: number;
};

export type RewardRedeemResult =
  | { ok: true; redemption: RewardRedemption; pointsRemaining: number }
  | { ok: false; message: string };

export type LevelDefinition = {
  level: number;
  name: string;
  minimumExperience: number;
  icon: string;
  color: string;
  softColor: string;
  benefit: string;
};

export type BinStatus = 'available' | 'near-full' | 'full';

export type CollectionBin = {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  fillPercent: number;
  status: BinStatus;
  accepted: WasteKey[];
  updatedLabel: string;
  distanceKm: number;
};

export type UserRole = 'citizen' | 'admin' | 'organization';

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  organization?: string;
  region?: string;
};

export type LoginResult =
  | { ok: true; user: AuthUser }
  | { ok: false; message: string };

export type RegisterInput = {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  role: UserRole;
};

export type RegisterResult =
  | { ok: true; user: AuthUser }
  | { ok: false; message: string };

export type StoredAccount = AuthUser & {
  passwordHash: string;
  passwordSalt: string;
  createdAt: string;
};

export type CollectionBinInput = Omit<CollectionBin, 'id' | 'status' | 'updatedLabel' | 'distanceKm'> & {
  distanceKm?: number;
};

export type ChatRole = 'assistant' | 'user';

export type ChatMessage = {
  id: string;
  role: ChatRole;
  text: string;
  createdAt: string;
};

export type UserStats = {
  name: string;
  points: number;
  experiencePoints: number;
  streak: number;
  longestStreak: number;
  lastDailyCompletionAt?: string;
  wasteCount: number;
  carbonSavedKg: number;
  verifiedCount: number;
  level: number;
};
