export type Level = 'beginner' | 'intermediate' | 'advanced';
export type Area = 'wrist' | 'elbow' | 'shoulder' | 'neck' | 'back' | 'hip' | 'knee' | 'ankle';
export type Severity = 'mild' | 'severe';
export type Restrictions = Partial<Record<Area, Severity>>;

export type Pattern =
  | 'push' | 'shoulder' | 'pull' | 'squat' | 'lunge' | 'hinge' | 'calf'
  | 'coreFront' | 'coreSide' | 'coreFlex' | 'cardio';
export type Muscle = 'push' | 'pull' | 'legs' | 'core';
export type WorkoutType = 'full' | 'upper' | 'lower' | 'core' | 'cardio' | 'mobility' | 'recovery';
export type Category = 'strength' | 'cardio' | 'warmup' | 'stretch';

export interface Exercise {
  id: string;
  name: string;
  category: Category;
  /** Csak erősítő és kardió gyakorlatnál. */
  pattern?: Pattern;
  /** Nehézségi fok a mozgásmintán belül, 1 a legkönnyebb. */
  tier: number;
  unit: 'reps' | 'secs';
  /** Oldalanként értendő-e az ismétlés vagy idő. */
  perSide?: boolean;
  /** Kezdő ismétlés / másodperc, és egy fejlődési lépés mérete. */
  base: number;
  inc: number;
  /** Másodperc ismétlésenként (időbecsléshez). */
  tempo?: number;
  /** Ízületi terhelés: 1 enyhe, 2 közepes, 3 nagy. */
  loads: Partial<Record<Area, 1 | 2 | 3>>;
  /** Célterület szövegesen. */
  target: string;
  steps: string[];
  tip: string;
}

export interface Profile {
  sex: 'female' | 'male' | 'other';
  age: number;
  height: number;
  weight: number;
  targetWeight: number | null;
  level: Level;
  experience: 'none' | 'past' | 'recent' | 'regular';
  restrictions: Restrictions;
  /** Szív- vagy egyéb egészségügyi figyelmeztető jel. */
  redFlag: boolean;
  activity: 'sitting' | 'light' | 'active' | 'physical';
  minutes: number;
  daysPerWeek: number;
  timeOfDay: 'morning' | 'noon' | 'afternoon' | 'evening';
  /** Edzésnapok, 0 = hétfő. */
  weekdays: number[];
}

export type TestId = 'squat' | 'push' | 'lunge' | 'plank' | 'cardio';
export type PushVariant = 'wall-pushup' | 'knee-pushup' | 'pushup';
export type TestResult =
  | { status: 'skipped' }
  | { status: 'pain'; area: Area }
  | { status: 'done'; value: number; variant?: PushVariant };
export interface Assessment { date: string; results: Record<TestId, TestResult> }

export interface PatternState { tier: number; step: number }
export type ProgressMap = Record<Pattern, PatternState>;

export interface PlanItem {
  exerciseId: string;
  section: 'warmup' | 'main' | 'cooldown';
  sets: number;
  /** Ismétlés vagy másodperc sorozatonként (perSide esetén oldalanként). */
  amount: number;
  rest: number;
}
export interface Workout {
  date: string;
  type: WorkoutType;
  items: PlanItem[];
  seconds: number;
  notes: string[];
}

export interface ItemResult {
  exerciseId: string;
  section: PlanItem['section'];
  plannedSets: number;
  plannedAmount: number;
  /** Ténylegesen teljesített mennyiség sorozatonként. */
  done: number[];
  issue?: 'pain' | 'hard';
  painArea?: Area;
}
export interface Feedback {
  completed: 'yes' | 'partly' | 'no';
  rpe: number;
  pain: Area[];
  fatigue: number;
}
export interface SessionLog {
  id: string;
  date: string;
  finishedAt: string;
  type: WorkoutType;
  seconds: number;
  results: ItemResult[];
  feedback: Feedback;
  /** Erőnléti pontszám az edzés utáni módosítás után. */
  score: number;
  changes: string[];
}

export interface PainBlock { exerciseId?: string; area?: Area; severity?: Severity; until: string }
export interface ActiveSession {
  workout: Workout;
  index: number;
  set: number;
  phase: 'intro' | 'work' | 'rest' | 'feedback';
  results: ItemResult[];
  activeMs: number;
}
export interface Settings { theme: 'system' | 'light' | 'dark'; sound: boolean; vibration: boolean }

export interface AppState {
  version: 1;
  draft: Partial<Profile>;
  profile: Profile | null;
  assessment: Assessment | null;
  /** Félbehagyott szintfelmérés eddigi eredményei. */
  testDraft: Partial<Record<TestId, TestResult>>;
  progress: ProgressMap | null;
  logs: SessionLog[];
  blocks: PainBlock[];
  /** A következő edzés terhelésszorzója (fáradtság alapján). */
  readiness: 'normal' | 'reduced' | 'recovery';
  /** Annak az edzésnek az azonosítója, amely után a kihagyás miatti visszavétel már megtörtént. */
  breakFor: string | null;
  weights: { date: string; kg: number }[];
  active: ActiveSession | null;
  settings: Settings;
}
