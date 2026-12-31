import type { Area, Level, Pattern, Profile, WorkoutType } from '../types';

export const TYPE_LABEL: Record<WorkoutType, string> = {
  full: 'Teljes test', upper: 'Felsőtest', lower: 'Alsótest', core: 'Has és törzs', cardio: 'Kardió', mobility: 'Mobilitás', recovery: 'Aktív regeneráció',
};
export const TYPE_INFO: Record<WorkoutType, string> = {
  full: 'Minden nagy izomcsoport egy edzésben.', upper: 'Mell, váll, kar és hát.', lower: 'Comb, far és vádli.',
  core: 'Has, oldalsó törzs és tartás.', cardio: 'Állóképesség ugrálás nélkül, csendben.',
  mobility: 'Ízületi mozgékonyság és nyújtás.', recovery: 'Könnyű mozgás, hogy frissebb legyél.',
};
export const AREA_LABEL: Record<Area, string> = {
  wrist: 'Csukló', elbow: 'Könyök', shoulder: 'Váll', neck: 'Nyak', back: 'Derék, hát', hip: 'Csípő', knee: 'Térd', ankle: 'Boka',
};
export const AREAS = Object.keys(AREA_LABEL) as Area[];
export const LEVEL_LABEL: Record<Level, string> = { beginner: 'Kezdő', intermediate: 'Középhaladó', advanced: 'Haladó' };
export const PATTERN_LABEL: Record<Pattern, string> = {
  push: 'Tolás', shoulder: 'Váll', pull: 'Hát', squat: 'Guggolás', lunge: 'Kitörés', hinge: 'Csípőfeszítés', calf: 'Vádli',
  coreFront: 'Törzs (tartás)', coreSide: 'Törzs (oldal)', coreFlex: 'Has', cardio: 'Kardió',
};
export const SEX_LABEL: Record<Profile['sex'], string> = { female: 'Nő', male: 'Férfi', other: 'Egyéb / nem adom meg' };
export const EXP_LABEL: Record<Profile['experience'], string> = { none: 'Nem sportoltam', past: 'Régebben sportoltam', recent: 'Az elmúlt évben igen', regular: 'Most is rendszeresen' };
export const ACT_LABEL: Record<Profile['activity'], string> = { sitting: 'Főleg ülök', light: 'Keveset mozgok', active: 'Sokat járkálok', physical: 'Fizikai munkát végzek' };
export const TIME_LABEL: Record<Profile['timeOfDay'], string> = { morning: 'Reggel', noon: 'Délben', afternoon: 'Délután', evening: 'Este' };
