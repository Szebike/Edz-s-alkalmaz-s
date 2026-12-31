import type { Level, Profile } from '../types';

export const LIMITS = { age: [14, 95], height: [120, 220], weight: [35, 250] } as const;
export const bmi = (kg: number, cm: number) => kg / (cm / 100) ** 2;
/** A legkisebb elfogadott célsúly: 18,5-ös testtömegindex. */
export const minTarget = (cm: number) => Math.ceil(18.5 * (cm / 100) ** 2);

const within = (v: unknown, [lo, hi]: readonly [number, number]) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;

/** Csak teljes és érvényes felmérésből lehet edzést készíteni. */
export function isComplete(p: Partial<Profile> | null | undefined): p is Profile {
  return !!p && !!p.sex && within(p.age, LIMITS.age) && within(p.height, LIMITS.height) && within(p.weight, LIMITS.weight)
    && p.targetWeight !== undefined && !!p.level && !!p.experience && !!p.restrictions && typeof p.redFlag === 'boolean'
    && !!p.activity && within(p.minutes, [10, 90]) && within(p.daysPerWeek, [1, 7]) && !!p.timeOfDay
    && Array.isArray(p.weekdays) && p.weekdays.length > 0;
}

/** Óvatosabb szint, ha a tapasztalat, az életkor vagy az egészségi állapot indokolja. */
export function effectiveLevel(p: Profile): Level {
  if (p.redFlag || p.age >= 65 || p.age < 16 || p.experience === 'none') return 'beginner';
  if (p.experience === 'past' && p.level === 'advanced') return 'intermediate';
  return p.level;
}

export const DEFAULT_DAYS: Record<number, number[]> = {
  1: [2], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 5], 5: [0, 1, 2, 3, 5], 6: [0, 1, 2, 3, 4, 5], 7: [0, 1, 2, 3, 4, 5, 6],
};
