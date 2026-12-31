import { useEffect, useRef, useState } from 'react';
import { Figure } from '../components/Figure';
import { AreaPicker, ExerciseInfo, Icon, Options, Scale, Sheet, Stepper } from '../components/ui';
import { getExercise } from '../data/exercises';
import { clock, minutes } from '../lib/date';
import { cue, unlockAudio, useCountdown, useWakeLock } from '../lib/device';
import { setSeconds, TRANSITION } from '../lib/generator';
import { AREA_LABEL, AREAS, TYPE_LABEL } from '../lib/labels';
import { adapt, score } from '../lib/progression';
import { afterRest, beginWork, completeSet, goTo, remaining, replaceCurrent } from '../lib/session';
import { amountLabel, newRecords } from '../lib/stats';
import { getState, setState } from '../lib/store';
import type { ActiveSession, Area, Feedback, SessionLog } from '../types';

const SECTION = { warmup: 'Bemelegítés', main: 'Fő rész', cooldown: 'Levezetés' };

export function Player({ session: s, onExit, onSaved }: { session: ActiveSession; onExit: () => void; onSaved: (log: SessionLog, records: string[]) => void }) {
  // Újraindítás vagy visszalépés után szüneteltetve folytatódik.
  const [paused, setPaused] = useState(() => s.activeMs > 0);
  const [manual, setManual] = useState(false);
  const [reps, setReps] = useState<number | null>(null);
  const [sheet, setSheet] = useState<'info' | 'pain' | 'end' | null>(null);
  const [message, setMessage] = useState('');
  const item = s.workout.items[s.index];
  const ex = getExercise(item.exerciseId);
  const timed = ex.unit === 'secs';
  const workSecs = setSeconds(ex.id, item.amount);
  const duration = s.phase === 'intro' ? TRANSITION : s.phase === 'rest' ? item.rest : workSecs;
  const running = !paused && !sheet && s.phase !== 'feedback';
  const active = useRef(0);
  const flush = (n: ActiveSession): ActiveSession => { const ms = active.current; active.current = 0; return { ...n, activeMs: n.activeMs + ms }; };
  const go = (n: ActiveSession) => { setManual(false); setReps(null); setMessage(''); setState({ active: flush(n) }); };

  const key = `${s.index}-${s.set}-${s.phase}-${ex.id}`;
  const { left, add } = useCountdown(key, duration, running, () => {
    if (s.phase === 'intro' && !manual) { cue('go'); go(beginWork(s)); }
    else if (s.phase === 'work' && timed) { cue('rest'); go(completeSet(s, item.amount)); }
    else if (s.phase === 'rest') { cue('go'); go(afterRest(s)); }
  }, (ms) => { active.current += Math.min(ms, 60_000); });
  useWakeLock(running);
  useEffect(() => { window.scrollTo(0, 0); }, [s.index, s.phase]);
  // Az eltelt idő kilépéskor se vesszen el.
  useEffect(() => () => { const a = getState().active; if (a && active.current) setState({ active: flush(a) }); }, []);
  useEffect(() => {
    const hide = () => { if (document.visibilityState === 'hidden') { const a = getState().active; if (a) setState({ active: flush(a) }); } };
    document.addEventListener('visibilitychange', hide);
    return () => document.removeEventListener('visibilitychange', hide);
  }, []);

  if (s.phase === 'feedback') return <FeedbackForm s={s} onBack={() => go(goTo(s, s.workout.items.length - 1))} onSaved={onSaved} />;

  const lastSet = s.set + 1 >= item.sets;
  const nextItem = lastSet ? s.workout.items[s.index + 1] : item;
  const nextEx = nextItem && getExercise(nextItem.exerciseId);
  const total = s.workout.items.length;
  const elapsed = workSecs - left;
  // Oldalankénti gyakorlatnál: első oldal, 5 mp váltás, második oldal.
  const side = !timed || !ex.perSide ? null : elapsed < item.amount ? { text: 'Első oldal', left: item.amount - elapsed } : elapsed < item.amount + 5 ? { text: 'Válts oldalt', left: item.amount + 5 - elapsed } : { text: 'Második oldal', left };
  const doneAlready = s.results[s.index].done.length >= item.sets;
  const finishTimedEarly = () => go(completeSet(s, ex.perSide ? Math.max(0, elapsed - (elapsed > item.amount ? 5 : 0)) / 2 : elapsed));
  const jump = (i: number) => { go(goTo(s, i)); setManual(true); };
  const swap = (issue: 'hard' | 'pain', area?: Area) => {
    const r = replaceCurrent(s, getState(), issue, area);
    setSheet(null);
    go(r.session);
    setMessage(r.replacement ? `Helyette: ${getExercise(r.replacement).name}.` : issue === 'pain' ? 'A fájdalmas mozgás kimarad, a következő gyakorlattal folytatjuk.' : 'Ennek nincs könnyebb változata, a következővel folytatjuk.');
  };

  return (
    <div className="player" data-phase={s.phase}>
      <div className="row between">
        <button className="icon-btn" aria-label="Kilépés, folytatás később" onClick={onExit}><Icon n="close" /></button>
        <div className="small" style={{ textAlign: 'center' }}><b>{SECTION[item.section]}</b><br /><span className="num">Még kb. {clock(remaining(s, s.phase === 'work' && !timed ? workSecs : left))}</span></div>
        <button className="btn small danger" style={{ color: 'inherit' }} onClick={() => setSheet('end')}>Befejezés</button>
      </div>
      <div className="stack" style={{ gap: 6 }}>
        <div className="bar" role="progressbar" aria-label="Edzés haladása" aria-valuemin={0} aria-valuemax={total} aria-valuenow={s.index}><i style={{ width: `${((s.index + (s.phase === 'rest' ? s.set + 1 : s.set) / item.sets) / total) * 100}%` }} /></div>
        <span className="small num muted">{s.index + 1}. gyakorlat / {total}</span>
      </div>

      <main className="stack" style={{ alignContent: 'start' }}>
        {message && <p className="small" role="status"><b>{message}</b></p>}
        {s.phase === 'rest' ? <>
          <h1>Pihenő</h1>
          <p className="big" role="timer">{clock(left)}</p>
          <p>{lastSet ? 'Következő gyakorlat' : `Következő: ${s.set + 2}. sorozat`}{nextEx && <>: <b>{nextEx.name}</b>, {amountLabel(nextEx.id, nextItem!.amount)}</>}</p>
          {nextEx && <div className="stage"><Figure id={nextEx.id} playing={running} label={`${nextEx.name} bemutatása`} /></div>}
          <div className="wrap"><button className="btn small" onClick={() => add(15)}>+15 mp</button></div>
        </> : <>
          <h1>{ex.name}</h1>
          <div className="facts num"><span>{s.set + 1}. sorozat / {item.sets}</span><span>{amountLabel(ex.id, item.amount)}</span>{item.rest > 0 && <span>{item.rest} mp pihenő</span>}</div>
          <div className="stage"><Figure id={ex.id} playing={!paused} label={`${ex.name} bemutatása`} /></div>
          {s.phase === 'intro' ? <>
            <ol className="steps">{ex.steps.map((x) => <li key={x}>{x}</li>)}</ol>
            <p className="note" style={{ color: 'var(--ink)' }}>{ex.tip}</p>
          </> : timed ? <div>
            <p className="big" role="timer">{clock(side ? side.left : left)}</p>{side && <b>{side.text}</b>}
          </div> : <div className="stack" style={{ gap: 4 }}>
            <Stepper label="Elvégzett ismétlés" unit={ex.perSide ? 'ism. / oldal' : 'ismétlés'} value={reps ?? item.amount} min={0} max={200} start={item.amount} onChange={(v) => setReps(v ?? 0)} />
          </div>}
          <div className="row" style={{ gap: 18 }}>
            {s.phase === 'work' && <button className="link" onClick={() => setSheet('info')}>Útmutató</button>}
            <button className="link" onClick={() => setSheet('pain')}>Fáj</button>
            {ex.pattern && <button className="link" onClick={() => swap('hard')}>Túl nehéz</button>}
          </div>
        </>}
      </main>

      <div className="stack" style={{ gap: 8 }}>
        {s.phase === 'intro' ? <button className="btn primary block main-btn" onClick={() => { unlockAudio(); setPaused(false); go(beginWork(s)); }}>{doneAlready ? 'Újra elvégzem' : 'Kezdem'}{!manual && !paused && <span className="num">{Math.ceil(left)}</span>}</button>
          : s.phase === 'rest' ? <button className="btn primary block main-btn" onClick={() => go(afterRest(s))}>Pihenő kihagyása</button>
            : timed ? <button className="btn primary block main-btn" onClick={finishTimedEarly}>Eddig bírtam</button>
              : <button className="btn primary block main-btn" onClick={() => { cue('rest'); go(completeSet(s, Math.min(200, reps ?? item.amount))); }}><Icon n="check" />Sorozat kész</button>}
        <div className="controls" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
          <button disabled={s.index === 0} onClick={() => jump(s.index - 1)}><Icon n="back" />Előző</button>
          <button onClick={() => { unlockAudio(); setPaused(true); }}><Icon n="pause" />Szünet</button>
          <button onClick={() => { go(goTo(s, s.index + 1)); }}><Icon n="next" />Következő</button>
        </div>
      </div>

      {paused && !sheet && <Sheet title="Szünet" onClose={() => { unlockAudio(); setPaused(false); }}>
        <p>Az edzésed mentve van, bármikor folytathatod.</p>
        <button className="btn primary block" onClick={() => { unlockAudio(); setPaused(false); }}>Folytatás</button>
        <button className="btn block" onClick={onExit}>Később folytatom</button>
      </Sheet>}
      {sheet === 'info' && <Sheet title={ex.name} onClose={() => setSheet(null)}><ExerciseInfo id={ex.id} /></Sheet>}
      {sheet === 'pain' && <Sheet title="Hol fáj?" onClose={() => setSheet(null)}>
        <p>Állj meg. Ezt a gyakorlatot most kihagyjuk, és ha van, kíméletes változatot adunk helyette.</p>
        <div className="wrap">{AREAS.map((a) => <button key={a} className="chip" onClick={() => swap('pain', a)}>{AREA_LABEL[a]}</button>)}</div>
        <p className="warn">Mellkasi fájdalom, légszomj vagy ájulásérzés esetén ne folytasd, és hívd a 112-t.</p>
      </Sheet>}
      {sheet === 'end' && <Sheet title="Befejezed az edzést?" onClose={() => setSheet(null)}>
        <p>Az eddig elvégzett sorozatok megmaradnak, és a visszajelzésed után bekerülnek a naplóba.</p>
        <button className="btn primary block" onClick={() => { setSheet(null); go({ ...s, phase: 'feedback' }); }}>Befejezem</button>
        <button className="btn block" onClick={() => setSheet(null)}>Folytatom az edzést</button>
        <button className="btn block danger" onClick={() => { active.current = 0; setState({ active: null }); onExit(); }}>Elvetem, ne kerüljön a naplóba</button>
      </Sheet>}
    </div>
  );
}

function FeedbackForm({ s, onBack, onSaved }: { s: ActiveSession; onBack: () => void; onSaved: (log: SessionLog, records: string[]) => void }) {
  const marked = [...new Set(s.results.flatMap((r) => (r.painArea ? [r.painArea] : [])))];
  const [completed, setCompleted] = useState<Feedback['completed']>();
  const [rpe, setRpe] = useState<number | null>(null);
  const [hurt, setHurt] = useState<'yes' | 'no' | undefined>(marked.length ? 'yes' : undefined);
  const [pain, setPain] = useState<Area[]>(marked);
  const [fatigue, setFatigue] = useState<number | null>(null);
  const ready = completed && rpe && hurt && (hurt === 'no' || pain.length) && fatigue;
  const save = () => {
    const st = getState();
    if (!ready || !st.profile || !st.progress) return;
    const fb: Feedback = { completed, rpe, pain: hurt === 'yes' ? pain : [], fatigue };
    const date = s.workout.date;
    const o = adapt(st, st.profile, date, s.results, fb);
    const seconds = Math.round(Math.min(s.activeMs / 1000, s.workout.seconds * 2));
    const log: SessionLog = { id: `${date}-${Date.now()}`, date, finishedAt: new Date().toISOString(), type: s.workout.type, seconds, results: s.results, feedback: fb, score: score(o.progress), changes: o.changes };
    const rec = newRecords(st.logs, log);
    setState({ logs: [...st.logs, log], progress: o.progress, blocks: o.blocks, readiness: o.readiness, active: null });
    onSaved(log, rec);
  };
  return (
    <div className="flow">
      <div><button className="icon-btn" aria-label="Vissza az edzéshez" onClick={onBack}><Icon n="back" /></button></div>
      <main style={{ gap: 26 }}>
        <div className="stack" style={{ gap: 4 }}><h1>Milyen volt?</h1><p className="muted">A válaszaid alapján állítjuk be a következő edzést.</p></div>
        <section className="stack"><h2>Sikerült teljesíteni az edzést?</h2><Options label="Teljesítés" value={completed} onChange={setCompleted} options={[['yes', 'Igen, végig'], ['partly', 'Részben'], ['no', 'Nem']]} /></section>
        <section className="stack"><h2>Mennyire volt nehéz?</h2><Scale label="Nehézség" max={10} value={rpe} onChange={setRpe} low="Nagyon könnyű" high="Maximális" /></section>
        <section className="stack"><h2>Volt fájdalom?</h2><p className="muted small">Az izomláz és az égő izom nem számít annak.</p>
          <div className="wrap"><button className="chip" aria-pressed={hurt === 'no'} onClick={() => { setHurt('no'); setPain([]); }}>Nem volt</button><button className="chip" aria-pressed={hurt === 'yes'} onClick={() => setHurt('yes')}>Igen, volt</button></div>
          {hurt === 'yes' && <><p>Hol?</p><AreaPicker value={pain} onChange={setPain} /></>}</section>
        <section className="stack"><h2>Mennyire vagy most fáradt?</h2><Scale label="Fáradtság" max={5} value={fatigue} onChange={setFatigue} low="Friss vagyok" high="Kimerültem" /></section>
      </main>
      <button className="btn primary block" disabled={!ready} onClick={save}>Edzés mentése</button>
    </div>
  );
}

export function Summary({ log, records, onClose }: { log: SessionLog; records: string[]; onClose: () => void }) {
  const sets = log.results.filter((r) => r.section === 'main').reduce((n, r) => n + r.done.filter((d) => d > 0).length, 0);
  return (
    <div className="flow"><div />
      <main>
        <h1>{log.feedback.completed === 'yes' ? 'Szép munka, megvan a mai!' : 'Ez is számít. Elmentettük.'}</h1>
        <p>{TYPE_LABEL[log.type]}</p>
        <div className="tiles"><div className="tile"><b className="num">{minutes(log.seconds)}</b>edzésidő</div><div className="tile"><b className="num">{sets}</b>sorozat</div></div>
        {records.length > 0 && <div className="card"><h2>Új személyes rekord</h2>{records.map((id) => { const best = Math.max(...log.results.filter((r) => r.exerciseId === id).flatMap((r) => r.done)); return <div key={id} className="row between"><span>{getExercise(id).name}</span><b className="num">{amountLabel(id, best)}</b></div>; })}</div>}
        <div className="card"><h2>Így változik a következő edzés</h2><ul className="steps">{log.changes.map((c) => <li key={c}>{c}</li>)}</ul></div>
        {log.feedback.pain.length > 0 && <p className="warn">Ha a fájdalom erős, vagy néhány napon belül nem múlik, fordulj orvoshoz vagy gyógytornászhoz.</p>}
      </main>
      <button className="btn primary block" onClick={onClose}>Kész</button>
    </div>
  );
}
