import { DEFAULT_DAYS } from '../src/lib/profile';
import { initialProgress } from '../src/lib/progression';
import { emptyState } from '../src/lib/store';
import type { AppState, Assessment, Feedback, ItemResult, Profile, SessionLog, Workout } from '../src/types';

export const profile = (o: Partial<Profile> = {}): Profile => ({
  sex: 'other', age: 35, height: 175, weight: 80, targetWeight: null, level: 'intermediate', experience: 'recent', restrictions: {}, redFlag: false,
  activity: 'light', minutes: 30, daysPerWeek: 3, timeOfDay: 'afternoon', weekdays: DEFAULT_DAYS[o.daysPerWeek ?? 3], ...o,
});
export const skipped: Assessment = { date: '2026-01-05', results: { squat: { status: 'skipped' }, push: { status: 'skipped' }, lunge: { status: 'skipped' }, plank: { status: 'skipped' }, cardio: { status: 'skipped' } } };
export const strong: Assessment = { date: '2026-01-05', results: {
  squat: { status: 'done', value: 60 }, push: { status: 'done', value: 40, variant: 'pushup' }, lunge: { status: 'done', value: 30 }, plank: { status: 'done', value: 180 }, cardio: { status: 'done', value: 1 } } };
export const state = (p = profile(), a = strong): AppState => ({ ...emptyState(), profile: p, assessment: a, progress: initialProgress(p, a) });
export const fb = (o: Partial<Feedback> = {}): Feedback => ({ completed: 'yes', rpe: 6, pain: [], fatigue: 2, ...o });
export const doAll = (w: Workout): ItemResult[] => w.items.map((i) => ({ exerciseId: i.exerciseId, section: i.section, plannedSets: i.sets, plannedAmount: i.amount, done: Array(i.sets).fill(i.amount) }));
export const log = (w: Workout, o: Partial<SessionLog> = {}): SessionLog => ({ id: w.date, date: w.date, finishedAt: w.date, type: w.type, seconds: w.seconds, results: doAll(w), feedback: fb(), score: 0, changes: [], ...o });
