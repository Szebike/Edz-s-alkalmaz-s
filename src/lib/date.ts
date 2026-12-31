export const pad = (n: number) => String(n).padStart(2, '0');
export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const today = () => iso(new Date());
export const addDays = (s: string, n: number) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
/** 0 = hétfő … 6 = vasárnap */
export const weekday = (s: string) => (parse(s).getDay() + 6) % 7;
export const mondayOf = (s: string) => addDays(s, -weekday(s));
export const diffDays = (a: string, b: string) => Math.round((parse(b).getTime() - parse(a).getTime()) / 86400000);
export const weekNumber = (s: string) => Math.floor(diffDays('2024-01-01', mondayOf(s)) / 7);

export const DAY_SHORT = ['H', 'K', 'Sze', 'Cs', 'P', 'Szo', 'V'];
export const DAY_LONG = ['hétfő', 'kedd', 'szerda', 'csütörtök', 'péntek', 'szombat', 'vasárnap'];
export const MONTHS = ['január', 'február', 'március', 'április', 'május', 'június', 'július', 'augusztus', 'szeptember', 'október', 'november', 'december'];
export const longDate = (s: string) => { const d = parse(s); return `${MONTHS[d.getMonth()]} ${d.getDate()}., ${DAY_LONG[weekday(s)]}`; };
export const shortDate = (s: string) => { const d = parse(s); return `${pad(d.getMonth() + 1)}.${pad(d.getDate())}.`; };
export const clock = (sec: number) => { const s = Math.max(0, Math.ceil(sec)); return `${Math.floor(s / 60)}:${pad(s % 60)}`; };
export const minutes = (sec: number) => `${Math.max(1, Math.round(sec / 60))} perc`;
