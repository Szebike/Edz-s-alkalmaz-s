# Személyi edző

Telepíthető, offline is működő, saját testsúlyos edzésalkalmazás (React, TypeScript, Vite, PWA). Minden adat az eszközön marad.

## Parancsok

- `npm install` – függőségek telepítése
- `npm run dev` – fejlesztői szerver
- `npm test` – automatikus tesztek
- `npm run build` – éles változat a `dist` mappába
- `npm run preview` – az éles változat kipróbálása

## Telefonra telepítés

A böngészők csak HTTPS-címről engedik a telepítést és az offline működést. A `dist` mappát bármilyen statikus tárhelyre fel lehet tölteni (relatív útvonalakat használ, almappában is működik), majd a címet a telefonon megnyitva:

A `main` ágra feltöltött változatot a `.github/workflows/pages.yml` automatikusan teszteli és közzéteszi GitHub Pages-en.

- Android, Chrome: menü, „Alkalmazás telepítése”
- iPhone, Safari: Megosztás, „Főképernyőhöz adás”

## Android APK

`npm run apk` – lefordítja a webes részt, majd az aláírt `apk/Edzo-<verzió>.apk` fájlt. JDK 21 és Android SDK kell hozzá.

A parancs a `letoltes/Edzo.apk` fájlt is frissíti. Ezt a közzététel a weboldal mellé teszi: <https://szebike.github.io/Edz-s-alkalmaz-s/Edzo.apk>

Az aláírókulcs a `kulcs` mappában van, és szándékosan nem kerül a tárolóba. Őrizd meg egy másolatát: nélküle nem készíthető olyan új változat, amely a telefonon a régire települ. Új verziónál az `android/app/build.gradle` `versionCode` értékét növelni kell, a `versionName` pedig egyezzen a `package.json` verziójával.

## Felépítés

- `src/data` – gyakorlattár és a csontváz-animációk pózai
- `src/lib` – edzéslogika, felület nélkül: `generator` (napi edzés), `schedule` (heti beosztás), `progression` (kezdő terhelés, fejlődés, fájdalom), `session` (edzés lépései), `stats`, `store` (helyi mentés)
- `src/features` – felmérés, szintfelmérés, edzés közbeni felület
- `src/pages` – Főoldal, Mai edzés, Naptár, Fejlődés, Profil, Gyakorlattár
- `tests` – a logika és az animációk tesztjei

## Fő szabályok

- Hiányos felmérésből nem készül edzés.
- Fejlődés mozgásmintánként: több ismétlés vagy idő, utána plusz sorozat, végül nehezebb változat.
- 9-es vagy nagyobb nehézségnél, 70% alatti teljesítésnél vagy „túl nehéz” jelzésnél csökken a terhelés.
- Fájdalomnál a gyakorlat 14, a terület 7 napig kímélve; 30 napon belüli ismétlődésnél 30 napig teljesen.
- Egymást követő napokon nem kerül elő ugyanaz az izomcsoport intenzíven.
