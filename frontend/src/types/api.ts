// Tipos que reflejan los DTO de la API Spring Boot (paquete com.berserkgym.*)

export type Role = 'USER' | 'TRAINER' | 'RECEPTION' | 'ADMIN';
export type SubscriptionStatus = 'ACTIVE' | 'EXPIRING' | 'EXPIRED';
export type MuscleGroup =
  | 'CHEST' | 'BACK' | 'SHOULDERS' | 'BICEPS' | 'TRICEPS' | 'FOREARMS' | 'ARMS'
  | 'CORE' | 'QUADRICEPS' | 'HAMSTRINGS' | 'ADDUCTORS' | 'ABDUCTORS' | 'LEGS' | 'GLUTES' | 'CALVES' | 'NECK' | 'CARDIO';
export type Mechanic = 'COMPOUND' | 'ISOLATION' | 'GUIDED' | 'UNKNOWN';
export type EquipmentStatus = 'AVAILABLE' | 'MAINTENANCE' | 'OUT_OF_SERVICE';
export type Level = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'ALL';
export type RoutineKind = 'PERSONAL' | 'TEMPLATE' | 'ASSIGNED';
export type Visibility = 'PRIVATE' | 'PUBLIC';
export type DayOfWeek = 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY';
export type GoalType = 'VOLUME_KG' | 'DAYS_TRAINED' | 'ONE_RM' | 'CONSECUTIVE_ATTENDANCE';
export type PaymentMethod = 'CASH' | 'CARD' | 'TRANSFER';
export type MembershipTerm = 'DAY' | 'WEEK' | 'FORTNIGHT' | 'MONTH' | 'CUSTOM';
export type SaleOrigin = 'WALK_IN' | 'REFERRAL' | 'WHATSAPP' | 'SOCIAL_MEDIA' | 'OTHER';
export type AccessMode = 'STATIC_VENUE' | 'PERSONAL_USER';

export interface AccessConfig {
  accessMode: AccessMode;
  staticQrVersion: number;
  staticQrUpdatedAt: string;
  storiesEnabled: boolean;
}

export interface StaticVenueQr {
  venueId: number;
  version: number;
  updatedAt: string;
  token: string;
}

export interface MembershipPricing {
  dailyFee: number;
  weeklyFee: number;
  fortnightlyFee: number;
  monthlyFee: number;
  dailyPlanName: string;
  weeklyPlanName: string;
  fortnightlyPlanName: string;
  monthlyPlanName: string;
}

export interface MotivationalMessage {
  id: number;
  text: string;
  active: boolean;
}

export interface WhatsAppReminderTemplate {
  text: string;
}

export interface UserSummary {
  id: number;
  memberCode: string | null;
  fullName: string;
  nickname: string;
  initials: string;
  avatarUrl: string | null;
  role: Role;
  athleteAccess: boolean;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: UserSummary;
}

export interface ApiError {
  status: number;
  code: string;
  message: string;
  fields?: Record<string, string> | null;
}

export interface SubscriptionView {
  status: SubscriptionStatus;
  planName: string | null;
  fee: number | null;
  term: MembershipTerm | null;
  expiresAt: string | null;
  daysLeft: number | null;
  message: string;
}

export interface LevelInfo {
  level: number;
  title: string;
  xp: number;
  xpInLevel: number;
  xpPerLevel: number;
  xpToNext: number;
}

export interface StreakView {
  current: number;
  best: number;
  lastActiveDate: string | null;
  activeToday: boolean;
  freezesAvailable: number;
  protectedByFreeze: boolean;
  freezeUsedOn: string | null;
  atRisk: boolean;
}

export interface Me {
  user: UserSummary;
  phone: string;
  email: string | null;
  weightKg: number | null;
  heightCm: number | null;
  birthYear: number | null;
  strengthReferenceSex: 'M' | 'F' | null;
  memberSince: string;
  level: LevelInfo;
  subscription: SubscriptionView;
  whatsappOptIn: boolean;
  whatsappOptInAt: string | null;
}

export interface DayStatus {
  date: string;
  active: boolean;
  today: boolean;
  future: boolean;
}

export interface HomeView {
  user: UserSummary;
  today: string;
  subscription: SubscriptionView;
  featured: RoutineSummary[];
  streak: StreakView;
  week: DayStatus[];
  level: LevelInfo;
  unreadNotifications: number;
  motivationalMessage: string;
}

export interface ProfileView {
  user: UserSummary;
  level: LevelInfo;
  totalWorkouts: number;
  streak: StreakView;
  weightKg: number | null;
  heightCm: number | null;
  friends: number;
  memberSince: string;
}

export interface PublicProfileView {
  user: UserSummary;
  level: LevelInfo;
  totalWorkouts: number;
  friends: number;
  followers: number;
  following: number;
  weightKg: number | null;
  memberSince: string;
  strengthReferenceSex: 'M' | 'F' | null;
  followedByMe: boolean;
  friendsWithMe: boolean;
}

export type ProfileConnectionType = 'FRIENDS' | 'FOLLOWERS' | 'FOLLOWING';

export interface WorkoutDetail {
  workout: WorkoutSummary;
  exercises: {
    exerciseId: number;
    name: string;
    muscleGroup: MuscleGroup;
    sets: { setNumber: number; reps: number; weightKg: number }[];
  }[];
}

export interface PublicRanksView {
  level: LevelInfo;
  muscles: MuscleRank[];
  overallRank: OverallRank;
  strengthLifts: StrengthLiftRank[];
}

export interface Story {
  id: number;
  userId: number;
  mediaType: 'IMAGE' | 'VIDEO';
  mediaUrl: string;
  caption: string | null;
  createdAt: string;
}

export interface StoryCollection {
  id: number;
  userId: number;
  name: string;
  stories: Story[];
}

export interface WeightSeries {
  points: { date: string; weightKg: number }[];
  initialKg: number | null;
  currentKg: number | null;
  changeKg: number | null;
  heightCm: number | null;
  lastLoggedOn: string | null;
}

export interface QrPass {
  token: string;
  expiresAt: string;
  refreshInSeconds: number;
  user: UserSummary;
  subscription: SubscriptionView;
}

export interface Exercise {
  id: number;
  name: string;
  muscleGroup: MuscleGroup;
  mechanic: Mechanic;
  equipmentType: string;
  equipmentId: number | null;
  equipmentCode: string | null;
  equipmentStatus: EquipmentStatus | null;
  available: boolean;
  alternativeId: number | null;
  alternativeName: string | null;
  liftKey: 'BENCH' | 'SQUAT' | 'DEADLIFT' | null;
  description: string | null;
  imageUrl: string | null;
  imageUrls: string[];
  videoUrl: string | null;
  sourceId: string | null;
  bodyPart: string | null;
  target: string | null;
  secondaryMuscles: string[];
  instructionsEs: string | null;
  rankable: boolean;
}

export interface RoutineSummary {
  id: number;
  name: string;
  description: string | null;
  objective: string | null;
  category: string | null;
  level: Level;
  durationMin: number | null;
  exerciseCount: number;
  imageUrl: string | null;
  kind: RoutineKind;
  visibility: Visibility;
  featured: boolean;
  draft: boolean;
  owner: UserSummary;
  assignedTo: UserSummary | null;
  saveCount: number;
  lastPerformedAt: string | null;
  scheduleDays: DayOfWeek[];
  unavailableCount: number;
  createdAt: string;
}

export interface RoutineExercise {
  id: number;
  position: number;
  sets: number;
  reps: number;
  weightKg: number | null;
  restSec: number | null;
  note: string | null;
  exercise: Exercise;
}

export interface RoutineDetail {
  routine: RoutineSummary;
  coachNote: string | null;
  planId: number | null;
  planName: string | null;
  exercises: RoutineExercise[];
}

export interface RoutineExerciseInput {
  exerciseId: number;
  sets: number;
  reps: number;
  weightKg: number | null;
  restSec: number | null;
  note?: string | null;
}

export interface RoutineRequest {
  name: string;
  description?: string | null;
  objective?: string | null;
  category?: string | null;
  level?: Level;
  durationMin?: number | null;
  imageUrl?: string | null;
  visibility?: Visibility;
  exercises: RoutineExerciseInput[];
  kind?: RoutineKind;
  featured?: boolean;
  draft?: boolean;
  assignedToId?: number | null;
  planId?: number | null;
  scheduleDays?: DayOfWeek[];
  coachNote?: string | null;
}

export interface PlanDto {
  id: number;
  name: string;
  objective: string | null;
  athlete: UserSummary;
  coach: UserSummary;
  startDate: string;
  endDate: string;
  sessionsPerWeek: number;
  totalWeeks: number;
  currentWeek: number;
  sessionsDone: number;
  sessionsTotal: number;
  active: boolean;
}

export interface CoachView {
  plan: PlanDto | null;
  routines: RoutineSummary[];
  routineDetails: RoutineDetail[];
  today: RoutineDetail | null;
  todayDay: DayOfWeek;
  latestNote: string | null;
  coach: UserSummary | null;
}

export interface RankUp {
  muscle: MuscleGroup;
  from: number;
  to: number;
}

export interface ProgressionAdvice {
  exerciseId: number;
  exerciseName: string;
  previousAt: string;
  previousSets: { setNumber: number; reps: number; weightKg: number }[];
  suggestedWeightKg: number;
  suggestedReps: number;
  recommendation: string;
}

export interface WorkoutCompleted {
  sessionId: number;
  totalVolumeKg: number;
  durationMin: number;
  xpGained: number;
  level: LevelInfo;
  leveledUp: boolean;
  streak: StreakView;
  rankUps: RankUp[];
  personalRecord: { exerciseId: number; exerciseName: string; weightKg: number; previousKg: number | null } | null;
  completedChallenges: string[];
}

export interface CompleteWorkoutInput {
  routineId: number | null;
  title: string;
  note: string | null;
  startedAt: string;
  finishedAt: string;
  sets: { exerciseId: number; setNumber: number; reps: number; weightKg: number }[];
  images: string[];
  clientMutationId: string;
}

export interface WorkoutSummary {
  id: number;
  title: string;
  routineId: number | null;
  note: string | null;
  startedAt: string;
  finishedAt: string;
  durationMin: number;
  totalVolumeKg: number;
  exerciseCount: number;
  prExerciseName: string | null;
  prWeightKg: number | null;
}

export interface StrengthSeries {
  exerciseId: number;
  exerciseName: string;
  points: { date: string; weightKg: number }[];
  first: number | null;
  last: number | null;
}

export interface MuscleRank {
  muscle: MuscleGroup;
  level: number;
  tier: 'BASE' | 'STRENGTH' | 'ELITE';
  totalVolumeKg: number;
  bestOneRm: number;
  nextLevelAt: number | null;
  remainingKg: number | null;
  progressPct: number;
  rankName: string | null;
  rankSublevel: string | null;
  percentile: number | null;
  cohortSize: number;
  rankProgressPct: number;
  comparisonSource: 'LOCAL_COHORT' | 'OPENPOWERLIFTING' | 'NONE';
}

export interface MuscleExercise {
  id: number;
  name: string;
  setCount: number;
  totalVolumeKg: number;
  bestEstimatedOneRmKg: number;
}

export interface OverallRank {
  name: string | null;
  sublevel: string | null;
  percentile: number | null;
  topPercent: number | null;
  cohortSize: number;
  progressPct: number;
  status: 'AVAILABLE' | 'MISSING_REFERENCE_PROFILE' | 'NO_COHORT' | 'NO_RANK_DATA';
  weightBand: string | null;
  category: string | null;
}

export interface StrengthLiftRank {
  lift: 'BENCH' | 'SQUAT' | 'DEADLIFT';
  name: string;
  estimatedOneRmKg: number | null;
  relativeToBodyweight: number | null;
  level: number | null;
  levelName: string | null;
  nextLevelAtKg: number | null;
  remainingKg: number | null;
  progressPct: number;
  sampleSize: number | null;
  referenceBand: string | null;
  status: 'NO_LIFT_DATA' | 'MISSING_WEIGHT' | 'MISSING_REFERENCE_PROFILE' | 'NO_COHORT' | 'AVAILABLE';
}

export interface Medal {
  code: string;
  name: string;
  description: string;
  icon: string;
  progress: number;
  target: number;
  earned: boolean;
  criterion: string;
  custom: boolean;
}

export type MedalMetric =
  | 'WORKOUTS' | 'MONTHLY_WORKOUTS' | 'STREAK' | 'VOLUME_KG' | 'CHALLENGES' | 'FRIENDS'
  | 'MUSCLE_LEVEL' | 'BALANCED_MUSCLES';

export interface MedalDefinition {
  id: number | null;
  code: string;
  name: string;
  description: string;
  icon: string;
  metric: MedalMetric;
  metricLabel: string;
  target: number;
  active: boolean;
  editable: boolean;
}

export interface RanksView {
  level: LevelInfo;
  muscles: MuscleRank[];
  overallRank: OverallRank;
  strengthLifts: StrengthLiftRank[];
  medals: Medal[];
  medalsEarned: number;
}

export interface RankComparison {
  mine: OverallRank;
  friend: OverallRank;
  myMuscles: MuscleRank[];
  friendMuscles: MuscleRank[];
}

export interface StreakPage {
  streak: StreakView;
  month: string;
  activeDays: string[];
  today: string;
}

export type Relation = 'NONE' | 'FRIEND' | 'PENDING_OUTGOING' | 'PENDING_INCOMING';

export interface AthleteResult {
  user: UserSummary;
  relation: Relation;
  friendshipId: number | null;
}

export interface FriendsOverview {
  friends: {
    friendshipId: number;
    user: UserSummary;
    currentStreak: number;
    since: string;
    overallRank: OverallRank;
  }[];
  incoming: { id: number; user: UserSummary; createdAt: string }[];
  outgoing: { id: number; user: UserSummary; createdAt: string }[];
}

export interface CommentDto {
  id: number;
  author: UserSummary;
  body: string;
  createdAt: string;
}

export interface FeedItem {
  id: number;
  author: UserSummary;
  authorLevel: string;
  title: string;
  note: string | null;
  photoUrls: string[];
  routine: { name: string; exercises: { name: string; sets: number; reps: number; weightKg: number | null; muscleGroup?: MuscleGroup | null }[] } | null;
  exercises: { name: string; sets: number; reps: number; weightKg: number | null; muscleGroup?: MuscleGroup | null }[];
  finishedAt: string;
  durationMin: number;
  totalVolumeKg: number;
  exerciseCount: number;
  prExerciseName: string | null;
  prWeightKg: number | null;
  likes: number;
  likedByMe: boolean;
  commentsCount: number;
  latestComments: CommentDto[];
  mine: boolean;
}

export interface ChallengeDto {
  id: number;
  name: string;
  description: string | null;
  goalType: GoalType;
  unit: string;
  targetValue: number | null;
  startDate: string;
  endDate: string;
  endsAt: string;
  visibility: 'PUBLIC' | 'FRIENDS';
  official: boolean;
  creator: UserSummary;
  exerciseId: number | null;
  exerciseName: string | null;
  xpReward: number;
  imageUrl: string | null;
  collective: boolean;
  participants: number;
  progressValue: number;
  progressPct: number;
  joined: boolean;
  myProgress: number | null;
  myCompleted: boolean;
  myRank: number | null;
  completed: boolean;
  status: 'UPCOMING' | 'ACTIVE' | 'FINISHED';
}

export interface ChallengeDetail {
  challenge: ChallengeDto;
  ranking: { rank: number; user: UserSummary; progress: number; completed: boolean; placementXp: number }[];
}

export type LeaderboardType = 'STRENGTH' | 'VOLUME' | 'STREAK' | 'CONSISTENCY';
export type LeaderboardLift = 'BENCH' | 'SQUAT' | 'DEADLIFT';

export interface LeaderboardEntry {
  rank: number;
  user: UserSummary;
  value: number;
  me: boolean;
}

export interface Leaderboard {
  type: LeaderboardType;
  period: 'MONTH' | 'ALL';
  unit: string;
  month: string;
  lift: LeaderboardLift | null;
  totalAthletes: number;
  top: LeaderboardEntry[];
  me: LeaderboardEntry | null;
  leader: LeaderboardEntry | null;
}

export interface NotificationDto {
  id: number;
  type: string;
  title: string;
  body: string | null;
  actionUrl: string | null;
  read: boolean;
  createdAt: string;
}

// ------------------------------------------------------------------ administración

export interface Heatmap {
  weekStart: string;
  weekEnd: string;
  slots: string[];
  counts: number[][];
  max: number;
  peakDay: DayOfWeek | null;
  peakSlot: string | null;
  peakCount: number;
  total: number;
}

export interface Dashboard {
  month: string;
  revenue: number;
  maintenanceCost: number;
  maintenancePaid: number;
  maintenancePending: number;
  netProfit: number;
  plansUpToDate: number;
  expiringSoon: number;
  expiringThresholdDays: number;
  registeredUsers: number;
  newUsersThisMonth: number;
  registrationsByMonth: { month: string; value: number }[];
  revenueByMonth: { month: string; value: number }[];
  attendance: Heatmap;
  equipmentAvailable: number;
  equipmentTotal: number;
}

export interface ManualMemberView {
  id: number;
  fullName: string;
  phone: string;
  planName: string;
  fee: number;
  term: MembershipTerm;
  expiresAt: string;
  daysLeft: number;
  status: SubscriptionStatus;
  updatedAt: string;
}

export interface ManualPaymentView {
  id: number;
  planName: string;
  amount: number;
  term: MembershipTerm;
  method: PaymentMethod;
  origin: SaleOrigin;
  reference: string;
  previousExpiry: string | null;
  periodStart: string;
  periodEnd: string;
  registeredBy: string | null;
  paidAt: string;
}

export interface ManualSaleResult {
  member: ManualMemberView;
  payment: ManualPaymentView;
}

export interface ManualSaleInput {
  fullName?: string;
  phone?: string;
  term: MembershipTerm;
  planName?: string;
  price?: number;
  durationDays?: number;
  method: PaymentMethod;
  origin: SaleOrigin;
}

export interface Page<T> {
  items: T[];
  page: number;
  size: number;
  totalItems: number;
  totalPages: number;
  hasNext: boolean;
}

export interface AdminUserRow {
  user: UserSummary;
  phone: string;
  email: string | null;
  planName: string | null;
  fee: number | null;
  term: MembershipTerm | null;
  expiresAt: string | null;
  daysLeft: number | null;
  status: SubscriptionStatus;
  enabled: boolean;
  whatsappOptIn: boolean;
}

export interface StatusCounts {
  all: number;
  active: number;
  expiring: number;
  expired: number;
  thresholdDays: number;
}

export interface PaymentDto {
  id: number;
  amount: number;
  term: MembershipTerm;
  method: PaymentMethod;
  reference: string;
  previousExpiry: string | null;
  periodStart: string;
  periodEnd: string;
  registeredBy: string | null;
  paidAt: string;
}

export interface AdminUserDetail {
  user: UserSummary;
  phone: string;
  email: string | null;
  memberSince: string;
  enabled: boolean;
  weightKg: number | null;
  heightCm: number | null;
  subscription: SubscriptionView;
  lastPayment: PaymentDto | null;
  lastAccessAt: string | null;
  accessHistory: {
    id: number;
    visitedAt: string;
    method: 'QR' | 'MANUAL' | 'SELF_QR';
    checkpoint: string | null;
  }[];
  coach: string | null;
  trainingPlan: string | null;
  lastReminderAt: string | null;
  totalWorkouts: number;
  currentStreak: number;
  reminderPreview: string;
  canSendReminder: boolean;
  reminderDisabledReason: string | null;
}

export interface RenewalResult {
  user: UserSummary;
  subscription: SubscriptionView;
  payment: PaymentDto;
}

export interface AccessResult {
  granted: boolean;
  reason: string;
  message: string;
  user: UserSummary | null;
  subscription: SubscriptionView | null;
  scannedAt: string;
  checkpoint: string;
  validatedBy: string | null;
  method: 'QR' | 'MANUAL' | 'SELF_QR';
  accessLogId: number | null;
  streak: StreakView | null;
}

export interface RecentAccesses {
  todayCount: number;
  items: {
    id: number;
    user: UserSummary;
    scannedAt: string;
    granted: boolean;
    reason: string;
    method: 'QR' | 'MANUAL' | 'SELF_QR';
    checkpoint: string;
    validatedBy: string | null;
  }[];
}

export interface MaintenanceDto {
  id: number;
  kind: 'CORRECTIVE' | 'PREVENTIVE';
  targetStatus: EquipmentStatus;
  description: string | null;
  responsible: string | null;
  startedAt: string;
  expectedReturnAt: string | null;
  closedAt: string | null;
  estimatedCost: number | null;
  actualCost: number | null;
  paid: boolean;
}

export interface EquipmentDto {
  id: number;
  code: string;
  name: string;
  category: string;
  zone: string | null;
  status: EquipmentStatus;
  imageUrl: string | null;
  openMaintenance: MaintenanceDto | null;
  exercises: string[];
}

export interface EquipmentOverview {
  total: number;
  available: number;
  maintenance: number;
  outOfService: number;
  items: EquipmentDto[];
}

export interface ImpactView {
  updatedAt: string;
  unavailableExercises: Exercise[];
  affectedRoutines: { id: number; name: string; kind: RoutineKind; assignedTo: string | null; users: number }[];
  affectedUsers: number;
}

export interface QuickNoteDto {
  id: number;
  title: string;
  body: string | null;
  category: string;
  color: 'YELLOW' | 'PINK' | 'RED' | 'GREEN' | 'BLUE' | 'GRAY';
  pinned: boolean;
  done: boolean;
  author: string;
  createdAt: string;
  updatedAt: string;
}
