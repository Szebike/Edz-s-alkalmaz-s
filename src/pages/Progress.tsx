import { useState } from 'react';
import { Chart } from '../components/charts';
import { Stepper } from '../components/ui';
import { getExercise } from '../data/exercises';
import { longDate, shortDate, today } from '../lib/date';
import { LIMITS } from '../lib/profile';
import { score } from '../lib/progression';
import { amountLabel, exerciseHistory, performedExercises, records, weekly, weekStreak } from '../lib/stats';
import { setState } from '../lib/store';
import type { AppState, Profile } from '../types';

const METRIC = { minutes: 'perc', sets: 'sorozat', count: 'edzés' } as const;

export function Progress({ s, profile }: { s: AppState; profile: Profile }) {
  const date = today();
  const [metric, setMetric] = useState<keyof typeof METRIC>('minutes');
  const done = performedExercises(s.logs);
  const [pick, setPick] = useState('');
  const ex = done.includes(pick) ? pick : done[0];
  const lastKg = s.weights[s.weights.length - 1]?.kg ?? profile.weight;
  const [kg, setKg] = useState<number | null>(lastKg);
  const total = Math.round(s.logs.reduce((n, l) => n + l.seconds, 0) / 60);
  const weeks = weekly(s.logs, date);
  const kgOk = kg !== null && kg >= LIMITS.weight[0] && kg <= LIMITS.weight[1];
  return (
    <div className="page">
      <header><h1>Fejlődés</h1></header>
      <div className="tiles">
        <div className="tile"><b className="num">{s.logs.length}</b>teljesített edzés</div>
        <div className="tile"><b className="num">{total < 120 ? <>{total} <small>perc</small></> : <>{(total / 60).toFixed(1).replace('.', ',')} <small>óra</small></>}</b>összes edzésidő</div>
        <div className="tile"><b className="num">{weekStreak(s.logs, date)} <small>hét</small></b>megszakítás nélkül</div>
        <div className="tile"><b className="num">{score(s.progress!).toString().replace('.', ',')} <small>/ 100</small></b>erőnléti pont</div>
      </div>

      {s.logs.length === 0 ? <section className="card"><h2>Itt jelennek meg a grafikonjaid</h2><p className="muted">Az első elmentett edzés után látod a heti mennyiséget, az erőnléti pontodat és a rekordjaidat.</p><a className="btn primary" href="#/edzes">Mai edzés megnyitása</a></section> : <>
        <section className="card">
          <div className="wrap" role="group" aria-label="Mutató">{(Object.keys(METRIC) as (keyof typeof METRIC)[]).map((m) => <button key={m} className="chip" aria-pressed={m === metric} onClick={() => setMetric(m)}>{{ minutes: 'Idő', sets: 'Sorozatok', count: 'Edzések' }[m]}</button>)}</div>
          <Chart title="Heti edzésmennyiség" kind="bar" unit={METRIC[metric]} data={weeks.map((w) => ({ label: shortDate(w.start), full: `${shortDate(w.start)} – ${shortDate(w.end)}`, value: w[metric] }))} />
        </section>
        <section className="card"><Chart title="Erőnléti fejlődés" kind="line" unit="pont" data={s.logs.slice(-30).map((l) => ({ label: shortDate(l.date), full: longDate(l.date), value: l.score }))} />
          <p className="muted small">A pont azt mutatja, milyen nehéz változatoknál és mekkora terhelésnél tartasz az összes mozgásmintában.</p></section>
        {ex && <section className="card">
          <label className="stack" style={{ gap: 6 }}><span className="muted small">Gyakorlat</span><select value={ex} onChange={(e) => setPick(e.target.value)}>{done.map((id) => <option key={id} value={id}>{getExercise(id).name}</option>)}</select></label>
          <Chart title="Legjobb sorozat" kind="line" unit={getExercise(ex).unit === 'reps' ? 'ismétlés' : 'mp'} data={exerciseHistory(s.logs, ex).slice(-30).map((h) => ({ label: shortDate(h.date), full: longDate(h.date), value: h.best }))} />
        </section>}
        {done.length > 0 && <section className="card"><h2>Személyes rekordok</h2><div className="list">{records(s.logs).map((r) => <div key={r.id} className="row between" style={{ padding: '10px 0' }}><span>{getExercise(r.id).name}<br /><span className="muted small">{longDate(r.date)}</span></span><b className="num" style={{ textAlign: 'right' }}>{amountLabel(r.id, r.value)}</b></div>)}</div></section>}
      </>}

      <section className="card">
        {s.weights.length > 1 ? <Chart title="Testsúly" kind="line" fit unit="kg" data={s.weights.slice(-60).map((w) => ({ label: shortDate(w.date), full: longDate(w.date), value: w.kg }))} /> : <h2>Testsúly</h2>}
        <p className="muted small">Nem kötelező. {profile.targetWeight ? `Célod: ${profile.targetWeight} kg.` : ''} Heti egy mérés bőven elég.</p>
        <Stepper sunk label="Mai testsúly" unit="kg" value={kg} min={35} max={250} step={0.1} start={lastKg} onChange={setKg} />
        <button className="btn" disabled={!kgOk} onClick={() => setState((st) => ({ weights: [...st.weights.filter((w) => w.date !== date), { date, kg: kg! }], profile: { ...st.profile!, weight: kg! } }))}>{s.weights.some((w) => w.date === date) ? 'Mai mérés módosítása' : 'Mai mérés mentése'}</button>
      </section>
    </div>
  );
}
