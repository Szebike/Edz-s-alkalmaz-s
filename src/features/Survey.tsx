import { useState, type ReactNode } from 'react';
import { Icon, Options, Stepper } from '../components/ui';
import { ACT_LABEL, AREAS, AREA_LABEL, EXP_LABEL, LEVEL_LABEL, SEX_LABEL, TIME_LABEL } from '../lib/labels';
import { DEFAULT_DAYS, LIMITS, minTarget } from '../lib/profile';
import type { Profile, Severity } from '../types';

type Draft = Partial<Profile>;
interface Question { id: string; title: string; hint: string; ok: (d: Draft) => boolean; body: (d: Draft, set: (p: Draft) => void) => ReactNode }
const between = (v: number | undefined | null, [a, b]: readonly [number, number]) => v != null && v >= a && v <= b;
const opts = <T extends string>(l: Record<T, string>, sub: Partial<Record<T, string>> = {}) => (Object.entries(l) as [T, string][]).map(([k, v]) => [k, v, sub[k]] as [T, string, string?]);
/** Célsúly csak felnőttnek, és csak az egészséges tartományban. */
const targetOk = (d: Draft) => d.targetWeight === null || (d.targetWeight !== undefined && !!d.height && (d.age ?? 0) >= 18 && between(d.targetWeight, [minTarget(d.height), LIMITS.weight[1]]));

export const QUESTIONS: Question[] = [
  { id: 'sex', title: 'Mi a nemed?', hint: 'Csak a profilodhoz kell. A terhelést a teszteredményeid szabják meg.', ok: (d) => !!d.sex, body: (d, set) => <Options label="Nem" value={d.sex} options={opts(SEX_LABEL)} onChange={(sex) => set({ sex })} /> },
  { id: 'age', title: 'Hány éves vagy?', hint: 'Az alkalmazás 14 éves kortól használható.', ok: (d) => between(d.age, LIMITS.age) && Number.isInteger(d.age), body: (d, set) => <Stepper label="Életkor" unit="év" value={d.age} min={14} max={95} start={30} onChange={(v) => set({ age: v ?? undefined, ...((v ?? 0) < 18 ? { targetWeight: null } : {}) })} /> },
  { id: 'height', title: 'Milyen magas vagy?', hint: 'Centiméterben add meg.', ok: (d) => between(d.height, LIMITS.height), body: (d, set) => <Stepper label="Magasság" unit="cm" value={d.height} min={120} max={220} start={170} onChange={(v) => set({ height: v ?? undefined })} /> },
  { id: 'weight', title: 'Mennyi a testsúlyod?', hint: 'Saját testsúllyal dolgozol, ezért ez a terhelésed része.', ok: (d) => between(d.weight, LIMITS.weight), body: (d, set) => <Stepper label="Testsúly" unit="kg" value={d.weight} min={35} max={250} start={70} onChange={(v) => set({ weight: v ?? undefined })} /> },
  {
    id: 'target', title: 'Van céltestsúlyod?', hint: 'Nem kötelező. A fejlődés oldalon jelenik meg.', ok: targetOk,
    body: (d, set) => (d.age ?? 0) < 18 ? <p className="note">18 év alatt nem kérünk céltestsúlyt. Az erő és az ügyesség fejlesztése a cél.</p> : <>
      <Stepper label="Céltestsúly" unit="kg" value={d.targetWeight} min={35} max={250} start={d.weight ?? 70} onChange={(v) => set({ targetWeight: v ?? undefined })} />
      {d.targetWeight != null && d.height && d.targetWeight < minTarget(d.height) && <p className="warn">A magasságodhoz legalább {minTarget(d.height)} kg az egészséges alsó határ. Ennél kisebb célt nem lehet megadni.</p>}
      <Options label="Céltestsúly nélkül" value={d.targetWeight === null ? 'none' : undefined} options={[['none', 'Nincs céltestsúlyom']]} onChange={() => set({ targetWeight: null })} />
    </>,
  },
  { id: 'level', title: 'Milyen edzett vagy most?', hint: 'Ha bizonytalan vagy, válaszd az alacsonyabbat.', ok: (d) => !!d.level, body: (d, set) => <Options label="Edzettségi szint" value={d.level} options={opts(LEVEL_LABEL, { beginner: 'Ritkán vagy soha nem edzem', intermediate: 'Hetente 1–3 alkalommal edzem', advanced: 'Régóta, hetente többször edzem' })} onChange={(level) => set({ level })} /> },
  { id: 'experience', title: 'Mennyit sportoltál eddig?', hint: 'Bármilyen rendszeres mozgás számít.', ok: (d) => !!d.experience, body: (d, set) => <Options label="Sportolási tapasztalat" value={d.experience} options={opts(EXP_LABEL)} onChange={(experience) => set({ experience })} /> },
  {
    id: 'restrictions', title: 'Fáj vagy sérült valamid?', hint: 'Koppints a területre: egyszer, ha érzékeny, kétszer, ha teljesen kímélni kell.', ok: (d) => !!d.restrictions,
    body: (d, set) => {
      const r = d.restrictions ?? {};
      return <>
        <div className="wrap">{AREAS.map((a) => {
          const s = r[a];
          const next: Severity | undefined = !s ? 'mild' : s === 'mild' ? 'severe' : undefined;
          return <button key={a} className="chip sev" data-sev={s} aria-pressed={!!s} onClick={() => { const n = { ...r, [a]: next }; if (!next) delete n[a]; set({ restrictions: n }); }}>{AREA_LABEL[a]}{s === 'mild' ? ': érzékeny' : s === 'severe' ? ': kímélem' : ''}</button>;
        })}</div>
        <Options label="Nincs panasz" value={d.restrictions && !Object.keys(r).length ? 'none' : undefined} options={[['none', 'Nincs panaszom']]} onChange={() => set({ restrictions: {} })} />
      </>;
    },
  },
  {
    id: 'redFlag', title: 'Igaz rád ezek közül bármelyik?', hint: 'Szív- vagy keringési betegség, mellkasi fájdalom, ájulás vagy szédülés mozgás közben, friss műtét, várandósság.', ok: (d) => typeof d.redFlag === 'boolean',
    body: (d, set) => <>
      <Options label="Egészségügyi kérdés" value={d.redFlag === undefined ? undefined : d.redFlag ? 'yes' : 'no'} options={[['no', 'Egyik sem'], ['yes', 'Igen, legalább az egyik']]} onChange={(v) => set({ redFlag: v === 'yes' })} />
      {d.redFlag && <p className="warn">Mielőtt elkezded, kérd ki az orvosod véleményét. Az alkalmazás ezután is csak a legkíméletesebb terheléssel indul.</p>}
    </>,
  },
  { id: 'activity', title: 'Milyen egy átlagos napod?', hint: 'Az edzésen kívüli mozgásod.', ok: (d) => !!d.activity, body: (d, set) => <Options label="Napi aktivitás" value={d.activity} options={opts(ACT_LABEL)} onChange={(activity) => set({ activity })} /> },
  { id: 'minutes', title: 'Mennyi időd van egy edzésre?', hint: 'Bemelegítéssel és levezetéssel együtt. Az edzés sosem lesz ennél hosszabb.', ok: (d) => !!d.minutes, body: (d, set) => <Options label="Edzésidő" value={d.minutes} options={[10, 15, 20, 30, 45, 60].map((n) => [n, `${n} perc`])} onChange={(minutes) => set({ minutes })} /> },
  { id: 'days', title: 'Hetente hány napon edzenél?', hint: 'A napokat később a profilodban átállíthatod.', ok: (d) => !!d.daysPerWeek && !!d.weekdays?.length, body: (d, set) => <Options label="Heti edzésnapok" value={d.daysPerWeek} options={[1, 2, 3, 4, 5, 6, 7].map((n) => [n, `${n} nap`, n === 3 ? 'Kezdőknek ezt javasoljuk' : n >= 6 ? 'Mobilitással és könnyebb napokkal' : undefined])} onChange={(daysPerWeek) => set({ daysPerWeek, weekdays: DEFAULT_DAYS[daysPerWeek] })} /> },
  { id: 'timeOfDay', title: 'Mikor szeretnél edzeni?', hint: 'Reggel hosszabb bemelegítést, este hosszabb levezetést kapsz.', ok: (d) => !!d.timeOfDay, body: (d, set) => <Options label="Napszak" value={d.timeOfDay} options={opts(TIME_LABEL)} onChange={(timeOfDay) => set({ timeOfDay })} /> },
];

export function Survey({ draft, onChange, onDone }: { draft: Draft; onChange: (p: Draft) => void; onDone: () => void }) {
  const [started, setStarted] = useState(Object.keys(draft).length > 0);
  const [i, setI] = useState(() => { const n = QUESTIONS.findIndex((q) => !q.ok(draft)); return n < 0 ? QUESTIONS.length - 1 : n; });
  if (!started) return (
    <div className="flow">
      <div />
      <main>
        <h1>Edzés, ami hozzád igazodik</h1>
        <p>Saját testsúllyal, otthon, ugrálás nélkül. Először megismerünk, és csak utána készül el az edzésterved.</p>
        <p className="note">{QUESTIONS.length} rövid kérdés, majd egy nyugodt szintfelmérés, amelyből bármit kihagyhatsz. Az adataid ezen az eszközön maradnak.</p>
        <p className="muted small">Az alkalmazás nem helyettesíti az orvosi tanácsot. Mellkasi fájdalom, szédülés vagy éles fájdalom esetén azonnal hagyd abba a mozgást.</p>
      </main>
      <button className="btn primary block" onClick={() => setStarted(true)}>Kezdjük</button>
    </div>
  );
  const q = QUESTIONS[i];
  return (
    <div className="flow">
      <div className="row"><button className="icon-btn" aria-label="Vissza" onClick={() => (i ? setI(i - 1) : setStarted(false))}><Icon n="back" /></button>
        <div className="bar grow"><i style={{ width: `${((i + 1) / QUESTIONS.length) * 100}%` }} /></div><span className="num small muted">{i + 1} / {QUESTIONS.length}</span></div>
      <main key={q.id}><h1>{q.title}</h1><p className="muted">{q.hint}</p>{q.body(draft, onChange)}</main>
      <button className="btn primary block" disabled={!q.ok(draft)} onClick={() => (i + 1 < QUESTIONS.length ? setI(i + 1) : onDone())}>{i + 1 < QUESTIONS.length ? 'Tovább' : 'Jöhet a szintfelmérés'}</button>
    </div>
  );
}
