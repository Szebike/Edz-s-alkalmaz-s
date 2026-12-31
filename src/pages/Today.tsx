import { useMemo, useState } from 'react';
import { Figure } from '../components/Figure';
import { ExerciseInfo, Sheet } from '../components/ui';
import { getExercise } from '../data/exercises';
import { minutes, today } from '../lib/date';
import { unlockAudio } from '../lib/device';
import { generateWorkout } from '../lib/generator';
import { TYPE_INFO, TYPE_LABEL } from '../lib/labels';
import { safeTypes, todaysType } from '../lib/schedule';
import { startSession } from '../lib/session';
import { amountLabel } from '../lib/stats';
import { setState } from '../lib/store';
import type { AppState, Profile, WorkoutType } from '../types';
import { POSTER } from './Home';

const SECTIONS = [['warmup', 'Bemelegítés'], ['main', 'Fő rész'], ['cooldown', 'Levezetés']] as const;

export function Today({ s, profile }: { s: AppState; profile: Profile }) {
  const date = today();
  const done = s.logs.some((l) => l.date === date);
  const planned = done ? null : todaysType(s, profile, date);
  const safe = safeTypes(s, date);
  const [picked, setPicked] = useState<WorkoutType | null>(null);
  const [time, setTime] = useState(profile.minutes);
  const [info, setInfo] = useState<string | null>(null);
  const type = picked && safe.includes(picked) ? picked : planned;
  const mins = Math.min(time, profile.minutes);
  const w = useMemo(() => (type ? generateWorkout(s, date, type, mins) : null), [s, date, type, mins]);
  // Edzés után és pihenőnapon elsőként a könnyű típusokat kínálja.
  const choices = done ? safe.filter((t) => t === 'mobility' || t === 'recovery') : safe;

  if (s.active) return (
    <div className="page"><header><h1>Félbehagyott edzés</h1></header>
      <section className="hero"><Figure id={POSTER[s.active.workout.type]} /><h2>{TYPE_LABEL[s.active.workout.type]}</h2><a className="btn block" href="#/edzes/folyamat">Folytatás</a></section>
    </div>
  );
  return (
    <div className="page">
      <header><h1>{type ? TYPE_LABEL[type] : done ? 'Mára megvagy' : 'Pihenőnap'}</h1>
        <p className="muted">{type ? TYPE_INFO[type] : done ? 'A mai edzésed a naplóban van. Ha jólesik, jöhet egy kis nyújtás.' : 'Mára nincs tervezett edzés. Ha mégis mozognál, válassz egy típust.'}</p></header>

      {w && <section className="hero"><Figure id={w.items.find((i) => i.section === 'main')!.exerciseId} />
        <div className="meta num"><span>kb. {minutes(w.seconds)}</span><span>{w.items.length} gyakorlat</span><span>{w.items.filter((i) => i.section === 'main').reduce((n, i) => n + i.sets, 0)} sorozat</span></div>
        <button className="btn block" onClick={() => { unlockAudio(); setState({ active: startSession(w) }); location.hash = '#/edzes/folyamat'; }}>Edzés indítása</button></section>}

      {w?.notes.map((n) => <p className="note" key={n}>{n}</p>)}

      <section className="card">
        <h2>{type ? 'Ma máshogy?' : 'Választható edzések'}</h2>
        <div className="wrap">{choices.map((t) => <button key={t} className="chip" aria-pressed={t === type} onClick={() => setPicked(t)}>{TYPE_LABEL[t]}</button>)}</div>
        {!done && safe.length < 7 && <p className="muted small">A tegnap megdolgoztatott izmokat terhelő típusok ma nem választhatók.</p>}
        {type && profile.minutes > 10 && <><h3>Rendelkezésre álló idő</h3><div className="wrap">{[10, 15, 20, 30, 45, 60].filter((n) => n <= profile.minutes).map((n) => <button key={n} className="chip" aria-pressed={n === mins} onClick={() => setTime(n)}>{n} perc</button>)}</div></>}
      </section>

      {w && SECTIONS.map(([id, label]) => (
        <section className="card" key={id} style={{ gap: 4 }}><h2>{label}</h2>
          <div className="list">{w.items.filter((i) => i.section === id).map((i) => { const e = getExercise(i.exerciseId); return (
            <button className="item" key={i.exerciseId} onClick={() => setInfo(i.exerciseId)}><span className="thumb"><Figure id={e.id} playing={false} label="" /></span>
              <span className="grow"><b>{e.name}</b><br /><span className="muted small num">{i.sets > 1 ? `${i.sets} × ` : ''}{amountLabel(e.id, i.amount)}{i.rest > 5 ? `, ${i.rest} mp pihenő` : ''}</span></span></button>); })}</div>
        </section>))}
      {info && <Sheet title={getExercise(info).name} onClose={() => setInfo(null)}><ExerciseInfo id={info} /></Sheet>}
    </div>
  );
}
