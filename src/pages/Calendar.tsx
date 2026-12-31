import { useState } from 'react';
import { Icon } from '../components/ui';
import { getExercise } from '../data/exercises';
import { addDays, DAY_SHORT, iso, longDate, minutes, mondayOf, MONTHS, parse, today } from '../lib/date';
import { TYPE_INFO, TYPE_LABEL } from '../lib/labels';
import { dayStatus } from '../lib/schedule';
import type { AppState, Profile } from '../types';

export function Calendar({ s, profile }: { s: AppState; profile: Profile }) {
  const now = today();
  const [ym, setYm] = useState(() => { const d = parse(now); return [d.getFullYear(), d.getMonth()]; });
  const [sel, setSel] = useState(now);
  const first = new Date(ym[0], ym[1], 1, 12);
  const start = mondayOf(iso(first));
  const days = Array.from({ length: 42 }, (_, i) => addDays(start, i)).filter((_, i, all) => i < 35 || parse(all[35]).getMonth() === first.getMonth());
  const move = (n: number) => { const d = new Date(ym[0], ym[1] + n, 1); setYm([d.getFullYear(), d.getMonth()]); };
  const info = dayStatus(s, profile, sel, now);
  const logs = s.logs.filter((l) => l.date === sel);
  return (
    <div className="page">
      <header><h1>Naptár</h1></header>
      <section className="card">
        <div className="row between"><button className="icon-btn" aria-label="Előző hónap" onClick={() => move(-1)}><Icon n="back" /></button><h2 aria-live="polite">{ym[0]}. {MONTHS[ym[1]]}</h2><button className="icon-btn" aria-label="Következő hónap" onClick={() => move(1)}><Icon n="next" /></button></div>
        <div className="month">{DAY_SHORT.map((d) => <span key={d}>{d}</span>)}
          {days.map((d) => { if (parse(d).getMonth() !== ym[1]) return <span key={d} />; const st = dayStatus(s, profile, d, now);
            return <button key={d} data-s={st.status} data-today={d === now || undefined} aria-pressed={d === sel} aria-label={`${longDate(d)}: ${{ done: 'kész', planned: 'tervezett', missed: 'kimaradt', rest: 'nincs edzés' }[st.status]}${st.type ? `, ${TYPE_LABEL[st.type]}` : ''}`} onClick={() => setSel(d)}>{parse(d).getDate()}</button>; })}</div>
        <div className="legend"><span><i data-s="done" />Kész</span><span><i data-s="planned" />Tervezett</span><span><i data-s="missed" />Kimaradt</span></div>
      </section>
      <section className="card" aria-live="polite">
        <p className="muted">{longDate(sel)}</p>
        {logs.length ? logs.map((l) => <div className="stack" key={l.id}><div className="row between"><h2>{TYPE_LABEL[l.type]}</h2><span className="num">{minutes(l.seconds)}</span></div>
          <p className="muted small">Nehézség: {l.feedback.rpe}/10, fáradtság: {l.feedback.fatigue}/5</p>
          <div className="list">{l.results.filter((r) => r.section === 'main').map((r, i) => <div key={i} className="row between" style={{ padding: '9px 0' }}><span>{getExercise(r.exerciseId).name}</span><span className="muted num small" style={{ textAlign: 'right' }}>{r.done.length ? `${r.done.join(' · ')} ${getExercise(r.exerciseId).unit === 'reps' ? 'ism.' : 'mp'}` : 'kimaradt'}</span></div>)}</div></div>)
          : info.type ? <><h2>{TYPE_LABEL[info.type]}</h2><p>{info.status === 'missed' ? 'Ez az edzés kimaradt. Nem kell bepótolni, a terv a következő edzésnappal folytatódik.' : TYPE_INFO[info.type]}</p>
            {info.status === 'planned' && (sel === now ? <a className="btn primary" href="#/edzes">Megnyitom</a> : <p className="muted small">A pontos gyakorlatok aznap készülnek el, a legutóbbi visszajelzésed alapján.</p>)}</>
            : <><h2>Nincs edzés</h2><p className="muted">{sel < now ? 'Erre a napra nincs bejegyzés.' : 'Pihenőnap. Az izmok regenerációja is a fejlődés része.'}</p></>}
      </section>
      <a className="btn block" href="#/profil">Edzésnapok módosítása</a>
    </div>
  );
}
