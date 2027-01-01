import { Figure } from '../components/Figure';
import { addDays, DAY_SHORT, longDate, minutes, mondayOf, parse, today } from '../lib/date';
import { useInstall } from '../lib/device';
import { generateWorkout } from '../lib/generator';
import { TIME_LABEL, TYPE_INFO, TYPE_LABEL } from '../lib/labels';
import { dayStatus, todaysType } from '../lib/schedule';
import { weekly, weekStreak } from '../lib/stats';
import type { AppState, Profile } from '../types';

export const POSTER = { full: 'squat', upper: 'pushup', lower: 'reverse-lunge', core: 'plank', cardio: 'high-knees-walk', mobility: 'cat-cow', recovery: 'child-pose' } as const;

export function Home({ s, profile }: { s: AppState; profile: Profile }) {
  const date = today(), monday = mondayOf(date);
  const { standalone, install } = useInstall();
  const doneToday = s.logs.filter((l) => l.date === date).pop();
  const type = s.active?.workout.type ?? doneToday?.type ?? todaysType(s, profile, date);
  const w = !doneToday && type && !s.active ? generateWorkout(s, date, type) : null;
  const week = weekly(s.logs, date, 1)[0];
  const last = s.logs[s.logs.length - 1];
  const h = new Date().getHours();
  const streak = weekStreak(s.logs, date);
  return (
    <div className="page">
      <header><p className="muted">{longDate(date)}</p><h1>{h < 10 ? 'Jó reggelt!' : h < 18 ? 'Szép napot!' : 'Jó estét!'}</h1></header>

      <section className={`hero${s.active || w ? '' : ' calm'}`}>
        <Figure id={type ? POSTER[type] : 'breathing'} />
        {s.active ? <><div><h2>Folytasd, ahol tartottál</h2><p>{TYPE_LABEL[s.active.workout.type]}, {s.active.index + 1}. gyakorlat / {s.active.workout.items.length}</p></div><a className="btn block" href="#/edzes/folyamat">Folytatás</a></>
          : doneToday ? <><div><h2>A mai edzés kész</h2><p>{TYPE_LABEL[doneToday.type]}, {minutes(doneToday.seconds)}. Most a pihenésen a sor.</p></div><a className="btn block" href="#/fejlodes">Megnézem a fejlődésem</a></>
            : w ? <><div><h2>{TYPE_LABEL[w.type]}</h2><p>{TYPE_INFO[w.type]}</p></div><div className="meta num"><span>kb. {minutes(w.seconds)}</span><span>{w.items.length} gyakorlat</span><span>{TIME_LABEL[profile.timeOfDay]}</span></div><a className="btn block" href="#/edzes">Mai edzés megnyitása</a></>
              : <><div><h2>Ma pihenőnap van</h2><p>Az izmaid ilyenkor erősödnek. Ha jólesik, választhatsz egy könnyű mobilitást.</p></div><a className="btn block" href="#/edzes">Könnyű mozgás választása</a></>}
      </section>

      <section className="card">
        <div className="row between"><h2>Ez a hét</h2><span className="num">{week.count} / {profile.weekdays.length} edzés</span></div>
        <div className="bar" role="progressbar" aria-label="Heti haladás" aria-valuemin={0} aria-valuemax={profile.weekdays.length} aria-valuenow={week.count}><i style={{ width: `${Math.min(100, (week.count / profile.weekdays.length) * 100)}%` }} /></div>
        <div className="week">{DAY_SHORT.map((d, i) => { const x = addDays(monday, i), st = dayStatus(s, profile, x, date); return <div className="day" key={d} data-today={x === date || undefined}><span>{d}</span><i data-s={st.status} aria-label={{ done: 'kész', planned: 'tervezett', missed: 'kimaradt', rest: 'pihenő' }[st.status]}>{parse(x).getDate()}</i></div>; })}</div>
        <p className="muted small">{streak > 1 ? `${streak} hete minden héten edzettél.` : `${week.minutes} perc mozgás ezen a héten.`}</p>
      </section>

      {last && <section className="card"><h2>Legutóbbi módosítások</h2><ul className="steps">{last.changes.slice(0, 4).map((c) => <li key={c}>{c}</li>)}</ul></section>}

      {!standalone && <section className="card"><h2>Tedd a kezdőképernyőre</h2>
        {install ? <><p className="muted">Telepítve teljes képernyőn és internet nélkül is működik.</p><button className="btn small" onClick={() => void install()}>Telepítés</button></>
          : <p className="muted">iPhone: Safariban Megosztás, majd „Főképernyőhöz adás”. Android: a Chrome menüjében „Alkalmazás telepítése”.</p>}
        <p className="muted small">Androidra külön alkalmazásként is letöltheted. Külön tárolja az adatait, ezért előbb készíts mentést a Profil oldalon.</p>
        <a className="btn small" href="./Edzo.apk" download>APK letöltése</a></section>}
    </div>
  );
}
