import type { AppState, Muscle, Pattern, Profile, WorkoutType } from '../types';
import { addDays, weekday, weekNumber } from './date';
import { ratioOf } from './progression';
import { getExercise } from '../data/exercises';

/** Az edzéstípus által intenzíven terhelt izomcsoportok. */
export const INTENSE: Record<WorkoutType, Muscle[]> = {
  full: ['push', 'pull', 'legs', 'core'], upper: ['push', 'pull'], lower: ['legs'], core: ['core'], cardio: ['legs'], mobility: [], recovery: [],
};
export const PATTERN_MUSCLE: Record<Pattern, Muscle> = {
  push: 'push', shoulder: 'push', pull: 'pull', squat: 'legs', lunge: 'legs', hinge: 'legs', calf: 'legs', cardio: 'legs',
  coreFront: 'core', coreSide: 'core', coreFlex: 'core',
};
export const conflicts = (a: Muscle[], b: Muscle[]) => a.some((m) => b.includes(m));

const TEMPLATES: Record<number, WorkoutType[][]> = {
  1: [['full']],
  2: [['full', 'full'], ['upper', 'lower']],
  3: [['full', 'cardio', 'full'], ['upper', 'lower', 'full'], ['lower', 'upper', 'cardio'], ['lower', 'upper', 'core']],
  4: [['lower', 'upper', 'cardio', 'full'], ['lower', 'upper', 'cardio', 'core']],
  5: [['lower', 'upper', 'cardio', 'core', 'full'], ['lower', 'upper', 'cardio', 'core', 'mobility']],
  6: [['lower', 'upper', 'cardio', 'core', 'mobility', 'full'], ['lower', 'upper', 'cardio', 'core', 'mobility', 'upper']],
  7: [['lower', 'upper', 'cardio', 'core', 'mobility', 'full', 'recovery']],
};

function permutations<T>(a: T[]): T[][] {
  if (a.length <= 1) return [a];
  return a.flatMap((x, i) => permutations([...a.slice(0, i), ...a.slice(i + 1)]).map((r) => [x, ...r]));
}
const clash = (days: number[], types: WorkoutType[]) => {
  const byDay = new Map(days.map((d, i) => [d, types[i]]));
  return days.filter((d) => { const next = byDay.get((d + 1) % 7); return next && days.length > 1 && conflicts(INTENSE[byDay.get(d)!], INTENSE[next]); });
};

const cache = new Map<string, WorkoutType[][]>();
/** A választott napokra ütközésmentes heti beosztásokat ad. */
export function weekPlans(weekdays: number[]): WorkoutType[][] {
  const days = [...new Set(weekdays)].sort((a, b) => a - b);
  const key = days.join();
  const hit = cache.get(key);
  if (hit) return hit;
  const out: WorkoutType[][] = [];
  for (const t of TEMPLATES[days.length] ?? []) {
    const good = permutations(t).find((p) => clash(days, p).length === 0);
    if (good) out.push(good);
  }
  if (!out.length) {
    const t = [...TEMPLATES[days.length][0]];
    for (let c = clash(days, t); c.length; c = clash(days, t)) t[days.indexOf(c[0])] = 'mobility';
    out.push(t);
  }
  cache.set(key, out);
  return out;
}

function base(profile: Profile, date: string): WorkoutType | null {
  const days = [...profile.weekdays].sort((a, b) => a - b);
  const i = days.indexOf(weekday(date));
  if (i < 0) return null;
  const plans = weekPlans(days);
  // A három napos terv hetente váltakozik, a többi állandó.
  const usable = days.length === 3 ? plans.slice(0, 2) : plans.slice(0, 1);
  return usable[weekNumber(date) % usable.length][i];
}

/** Tervezett típus egy napra; null = pihenőnap. */
export function plannedType(profile: Profile, date: string): WorkoutType | null {
  const t = base(profile, date);
  if (!t) return null;
  const prev = base(profile, addDays(date, -1));
  return prev && conflicts(INTENSE[prev], INTENSE[t]) ? 'mobility' : t;
}

/** Az adott napon ténylegesen megdolgoztatott izomcsoportok. */
export function workedMuscles(logs: AppState['logs'], date: string): Muscle[] {
  const out = new Set<Muscle>();
  for (const l of logs) if (l.date === date) for (const r of l.results) {
    const p = r.section === 'main' ? getExercise(r.exerciseId).pattern : undefined;
    if (p && ratioOf(r) > 0) out.add(PATTERN_MUSCLE[p]);
  }
  return [...out];
}

/** A tegnap és a ma már végzett munka alapján választható típusok. */
export function safeTypes(state: Pick<AppState, 'logs' | 'readiness'>, date: string): WorkoutType[] {
  if (state.readiness === 'recovery') return ['recovery', 'mobility'];
  const worked = [...workedMuscles(state.logs, addDays(date, -1)), ...workedMuscles(state.logs, date)];
  return (['full', 'upper', 'lower', 'core', 'cardio', 'mobility', 'recovery'] as WorkoutType[]).filter((t) => !conflicts(worked, INTENSE[t]));
}

export function todaysType(state: Pick<AppState, 'logs' | 'readiness'>, profile: Profile, date: string): WorkoutType | null {
  const planned = plannedType(profile, date);
  if (!planned) return null;
  const safe = safeTypes(state, date);
  if (state.readiness === 'recovery') return 'recovery';
  if (safe.includes(planned)) return planned;
  return safe.find((t) => t !== 'full' && INTENSE[t].length > 0) ?? 'mobility';
}

export type DayStatus = 'done' | 'planned' | 'missed' | 'rest';
/** Naptári állapot: a felmérés előtti napok nem számítanak kimaradtnak. */
export function dayStatus(s: Pick<AppState, 'logs' | 'assessment' | 'readiness'>, profile: Profile, date: string, now: string): { status: DayStatus; type: WorkoutType | null } {
  const log = s.logs.filter((l) => l.date === date).pop();
  if (log) return { status: 'done', type: log.type };
  const type = date === now ? todaysType(s, profile, date) : plannedType(profile, date);
  if (!type || (s.assessment && date < s.assessment.date)) return { status: 'rest', type: null };
  return { status: date < now ? 'missed' : 'planned', type };
}
