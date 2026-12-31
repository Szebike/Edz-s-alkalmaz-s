import type { Exercise, Pattern } from '../types';

type Loads = Exercise['loads'];
type Opts = { perSide?: boolean; tempo?: number };

const strength = (
  id: string, name: string, pattern: Pattern, tier: number, unit: 'reps' | 'secs', base: number, inc: number,
  loads: Loads, target: string, steps: string[], tip: string, o: Opts = {},
): Exercise => ({ id, name, category: pattern === 'cardio' ? 'cardio' : 'strength', pattern, tier, unit, base, inc, loads, target, steps, tip, tempo: 3.5, ...o });

const prep = (
  id: string, name: string, category: 'warmup' | 'stretch', secs: number, loads: Loads, target: string,
  steps: string[], tip: string, perSide = false,
): Exercise => ({ id, name, category, tier: 1, unit: 'secs', base: secs, inc: 0, loads, target, steps, tip, perSide });

export const EXERCISES: Exercise[] = [
  // ── Tolás ──
  strength('wall-pushup', 'Fali fekvőtámasz', 'push', 1, 'reps', 8, 2, { wrist: 1, shoulder: 1, elbow: 1 }, 'Mell, váll, tricepsz',
    ['Állj karnyújtásnyira a faltól, tenyered vállmagasságban a falon.', 'Hajlított könyökkel közelíts a falhoz, a tested maradjon egyenes.', 'Told el magad a faltól a kiinduló helyzetig.'], 'Minél távolabb áll a lábad, annál nehezebb.'),
  strength('knee-pushup', 'Térdelő fekvőtámasz', 'push', 2, 'reps', 6, 2, { wrist: 2, shoulder: 2, elbow: 2, knee: 1 }, 'Mell, váll, tricepsz',
    ['Térdelj le, tenyered kicsit szélesebben legyen a vállnál.', 'A fejtetőtől a térdig tartsd egyenesen a tested.', 'Engedd le a mellkasod, majd told ki magad.'], 'Tegyél törölközőt a térded alá, ha kemény a padló.'),
  strength('pushup', 'Fekvőtámasz', 'push', 3, 'reps', 6, 2, { wrist: 2, shoulder: 2, elbow: 2, back: 1 }, 'Mell, váll, tricepsz, törzs',
    ['Tenyér vállszélességnél kicsit szélesebben, láb nyújtva.', 'Feszítsd meg a hasad és a farizmod.', 'Ereszkedj, amíg a mellkasod közel ér a padlóhoz, majd told ki magad.'], 'Ha a csípőd lesüllyed, válts térdelő változatra.'),
  strength('close-pushup', 'Szűk fekvőtámasz', 'push', 4, 'reps', 6, 2, { wrist: 3, shoulder: 2, elbow: 3, back: 1 }, 'Tricepsz, mell',
    ['Tedd a tenyered közvetlenül a vállad alá.', 'Ereszkedés közben a könyököd maradjon a törzsed mellett.', 'Told ki magad teljesen, a törzsed végig feszes.'], 'Lassan ereszkedj, számolj háromig.'),
  strength('archer-pushup', 'Íjász fekvőtámasz', 'push', 5, 'reps', 3, 1, { wrist: 3, shoulder: 3, elbow: 3, back: 1 }, 'Mell, váll, tricepsz',
    ['Vegyél fel széles kartámaszt.', 'Az egyik karod felé ereszkedj, a másik közben kinyúlik.', 'Told vissza magad középre, és végezd el az egyik oldalt, majd a másikat.'], 'Csak akkor végezd, ha 15 szabályos fekvőtámasz már könnyen megy.', { perSide: true, tempo: 4 }),

  // ── Váll ──
  strength('wall-angel', 'Fali angyal', 'shoulder', 1, 'reps', 8, 2, { shoulder: 1 }, 'Váll, felső hát',
    ['Támaszd a hátad és a fejed a falnak, a lábad kicsit előrébb.', 'Emeld a karod oldalra, könyökben hajlítva, a falhoz közel.', 'Csúsztasd fel a kezed, majd lassan vissza.'], 'Csak addig emeld, amíg a derekad a falnál marad.'),
  strength('kneeling-tap', 'Vállérintés négykézláb', 'shoulder', 2, 'reps', 8, 2, { wrist: 1, shoulder: 1, knee: 1 }, 'Váll, törzs',
    ['Négykézláb, tenyér a váll alatt, térd a csípő alatt.', 'Emeld fel az egyik kezed, és érintsd meg vele a másik vállad.', 'Tedd vissza, majd cserélj kezet.'], 'A csípőd ne billenjen oldalra.'),
  strength('plank-tap', 'Vállérintés magas támaszban', 'shoulder', 3, 'reps', 10, 2, { wrist: 2, shoulder: 2, back: 1 }, 'Váll, törzs',
    ['Vegyél fel nyújtott karú támaszt, a láb csípőszéles.', 'Az egyik kezeddel érintsd meg az ellentétes vállad.', 'Felváltva végezd, csendes, lassú mozdulattal.'], 'Szélesebb terpeszben könnyebb egyensúlyozni.', { tempo: 2.5 }),
  strength('pike-pushup', 'Csúcstartásos fekvőtámasz', 'shoulder', 4, 'reps', 5, 1, { wrist: 3, shoulder: 3, elbow: 2, neck: 2 }, 'Váll, tricepsz',
    ['Emeld magasra a csípőd, a tested fordított V alakot formázzon.', 'Hajlítsd a könyököd, és engedd a fejed a kezeid elé.', 'Told vissza magad a kiinduló helyzetbe.'], 'A fejed ne érjen erővel a padlóhoz.'),

  // ── Hát ──
  strength('prone-w', 'Hason fekvő W-emelés', 'pull', 1, 'reps', 8, 2, { shoulder: 1, neck: 1 }, 'Felső hát, hátsó váll',
    ['Feküdj hasra, karod W alakban, homlokod a padló fölött.', 'Zárd össze a lapockáidat, és emeld meg a karod.', 'Tartsd egy pillanatig, majd engedd vissza.'], 'Lefelé nézz, a nyakad maradjon hosszú.'),
  strength('superman', 'Superman emelés', 'pull', 2, 'reps', 8, 2, { back: 2, shoulder: 1, neck: 1 }, 'Alsó hát, far, felső hát',
    ['Feküdj hasra, karod nyújtsd előre.', 'Egyszerre emeld meg kicsit a karod és a lábad.', 'Tartsd egy pillanatig, majd lassan ereszkedj.'], 'Néhány centi emelés bőven elég.'),
  strength('swimmer', 'Úszó mozdulat hason', 'pull', 3, 'secs', 20, 5, { back: 2, shoulder: 2, neck: 1 }, 'Teljes hátsó izomlánc',
    ['Feküdj hasra, karod előre nyújtva.', 'Emeld meg az ellentétes kart és lábat.', 'Válts oldalt folyamatos, nyugodt ütemben.'], 'A csípőd végig a padlón marad.'),
  strength('snow-angel', 'Fordított hóangyal', 'pull', 4, 'reps', 8, 2, { back: 2, shoulder: 2, neck: 1 }, 'Felső hát, hátsó váll',
    ['Feküdj hasra, mellkasod kicsit megemelve, karod előre nyújtva.', 'Nagy ívben vidd a karod a csípőd mellé.', 'Ugyanazon az íven vidd vissza, a karod nem ér le.'], 'Lassan végezd, így dolgozik igazán a hátad.', { tempo: 4.5 }),

  // ── Guggolás ──
  strength('half-squat', 'Félguggolás', 'squat', 1, 'reps', 8, 2, { knee: 1, hip: 1 }, 'Comb, far',
    ['Állj vállszéles terpeszben, lábfej kissé kifelé.', 'Told hátra a csípőd, és ereszkedj félig.', 'Nyomd a sarkad a padlóba, és állj fel.'], 'Kapaszkodj a falba vagy az ajtófélfába, ha bizonytalan az egyensúlyod.'),
  strength('squat', 'Guggolás', 'squat', 2, 'reps', 10, 2, { knee: 2, hip: 2, ankle: 1, back: 1 }, 'Comb, far',
    ['Állj vállszéles terpeszben, mellkas kiemelve.', 'Ereszkedj, amíg a combod közel vízszintes.', 'Teljes talpról told fel magad.'], 'A térded a lábujjaid irányába mutasson.'),
  strength('pause-squat', 'Megállított guggolás', 'squat', 3, 'reps', 8, 2, { knee: 2, hip: 2, ankle: 1, back: 1 }, 'Comb, far',
    ['Ereszkedj guggolásba három számolás alatt.', 'Lent maradj két másodpercig feszes törzzsel.', 'Állj fel egyenletes tempóban.'], 'A megállás teszi nehézzé, ne siesd el.', { tempo: 6.5 }),
  strength('cossack-squat', 'Kozák guggolás', 'squat', 4, 'reps', 5, 1, { knee: 3, hip: 3, ankle: 2 }, 'Comb, far, belső comb',
    ['Állj széles terpeszbe.', 'Ereszkedj az egyik lábadra, a másik marad nyújtva.', 'Told vissza magad középre. Előbb az egyik, majd a másik oldal.'], 'Csak olyan mélyre menj, ahol a sarkad a padlón marad.', { perSide: true, tempo: 4 }),

  // ── Kitörés ──
  strength('split-squat', 'Kitörés helyben, sekélyen', 'lunge', 1, 'reps', 5, 1, { knee: 1, hip: 1, ankle: 1 }, 'Comb, far',
    ['Lépj egyik lábaddal előre, állj stabil haránt terpeszbe.', 'Ereszkedj félig egyenesen lefelé.', 'Emelkedj vissza, és a sorozat végén válts lábat.'], 'Fogd meg a falat, ha billegsz.', { perSide: true }),
  strength('reverse-lunge', 'Hátralépő kitörés', 'lunge', 2, 'reps', 6, 1, { knee: 2, hip: 2, ankle: 1 }, 'Comb, far',
    ['Állj egyenesen, csípőszéles alapállásban.', 'Lépj hátra, és ereszkedj, amíg a hátsó térded közel ér a padlóhoz.', 'Az elülső sarkaddal told vissza magad.'], 'Halkan tedd le a lábad.', { perSide: true, tempo: 4 }),
  strength('side-lunge', 'Oldalkitörés', 'lunge', 3, 'reps', 7, 1, { knee: 2, hip: 2, ankle: 1 }, 'Comb, far, belső comb',
    ['Lépj egyik lábaddal oldalra.', 'Told hátra a csípőd, és hajlítsd a lépő lábad.', 'Told vissza magad alapállásba.'], 'Mindkét talpad maradjon teljesen a padlón.', { perSide: true, tempo: 4 }),
  strength('knee-drive-lunge', 'Kitörés térdemeléssel', 'lunge', 4, 'reps', 7, 1, { knee: 3, hip: 2, ankle: 2 }, 'Comb, far, egyensúly',
    ['Lépj hátra kitörésbe.', 'Felállás közben emeld a hátsó térded csípőmagasságba.', 'Tartsd meg egy pillanatra, majd lépj újra hátra.'], 'Ugrás nélkül, kontrolláltan végezd.', { perSide: true, tempo: 4.5 }),

  // ── Csípőfeszítés ──
  strength('glute-bridge', 'Csípőemelés', 'hinge', 1, 'reps', 10, 2, { back: 1 }, 'Far, hátsó comb',
    ['Feküdj hanyatt, húzd fel a térded, talpad a padlón.', 'Szorítsd meg a farizmod, és emeld meg a csípőd.', 'Tartsd fent egy pillanatig, majd ereszkedj le.'], 'A bordáid maradjanak lent, ne homoríts.'),
  strength('march-bridge', 'Csípőemelés menetelve', 'hinge', 2, 'reps', 10, 2, { back: 1, hip: 1 }, 'Far, hátsó comb, törzs',
    ['Emeld meg a csípőd, és tartsd fent.', 'Emeld meg felváltva az egyik, majd a másik lábad.', 'A csípőd végig maradjon egy magasságban.'], 'Ha lesüllyed a csípőd, tarts rövid szünetet.', { tempo: 2.5 }),
  strength('single-bridge', 'Egylábas csípőemelés', 'hinge', 3, 'reps', 6, 1, { back: 2, hip: 1, knee: 1 }, 'Far, hátsó comb',
    ['Hanyattfekvésben az egyik lábad nyújtsd ki.', 'A támaszkodó sarkadból emeld meg a csípőd.', 'Lassan ereszkedj, a sorozat végén válts lábat.'], 'A medencéd maradjon vízszintes.', { perSide: true }),
  strength('single-rdl', 'Egylábas döntés', 'hinge', 4, 'reps', 6, 1, { back: 2, hip: 2, ankle: 2, knee: 1 }, 'Hátsó comb, far, egyensúly',
    ['Állj egy lábra, térded kissé hajlítva.', 'Dőlj előre egyenes háttal, a másik lábad hátranyúlik.', 'A farizmod erejével emelkedj vissza.'], 'Nézz egy pontot a padlón magad előtt.', { perSide: true, tempo: 4.5 }),

  // ── Vádli ──
  strength('calf-raise', 'Lábujjhegyre emelkedés', 'calf', 1, 'reps', 12, 2, { ankle: 1 }, 'Vádli',
    ['Állj csípőszéles terpeszben, a fal mellett.', 'Emelkedj lábujjhegyre.', 'Lassan engedd vissza a sarkad.'], 'Halkan, puhán érj le.', { tempo: 2.5 }),
  strength('single-calf', 'Egylábas vádliemelés', 'calf', 2, 'reps', 8, 2, { ankle: 2, knee: 1 }, 'Vádli',
    ['Állj egy lábra, egyik kezeddel érintsd a falat.', 'Emelkedj fel lábujjhegyre.', 'Három számolás alatt ereszkedj vissza.'], 'Teljes mozgástartományban dolgozz.', { perSide: true, tempo: 3 }),

  // ── Törzs elöl ──
  strength('knee-plank', 'Térdelő plank', 'coreFront', 1, 'secs', 15, 5, { shoulder: 1, elbow: 1, back: 1, knee: 1 }, 'Has, törzs',
    ['Támaszkodj alkarra és térdre.', 'Emeld meg a csípőd, a tested legyen egyenes a térdedig.', 'Lélegezz egyenletesen.'], 'Billentsd kissé magad alá a medencéd.'),
  strength('plank', 'Plank', 'coreFront', 2, 'secs', 20, 5, { shoulder: 1, elbow: 1, back: 2, neck: 1 }, 'Has, törzs, váll',
    ['Támaszkodj alkarra, könyököd a vállad alatt.', 'Emeld meg a tested, sarkad, csípőd és vállad egy vonalban.', 'Feszítsd a hasad és a farizmod, közben lélegezz.'], 'Ha besüllyed a derekad, fejezd be a sorozatot.'),
  strength('high-plank-reach', 'Támasz karnyújtással', 'coreFront', 3, 'reps', 8, 2, { wrist: 2, shoulder: 2, back: 2 }, 'Has, törzs, váll',
    ['Vegyél fel nyújtott karú támaszt.', 'Nyújtsd előre az egyik karod.', 'Tedd vissza halkan, majd cserélj.'], 'A csípőd ne forduljon el.', { tempo: 3 }),
  strength('body-saw', 'Fűrész plank', 'coreFront', 4, 'secs', 20, 5, { shoulder: 3, elbow: 2, back: 3, ankle: 1 }, 'Has, törzs, váll',
    ['Vegyél fel alkartámaszt.', 'Lábujjból told előre, majd hátra a tested néhány centit.', 'A törzsed végig maradjon feszes.'], 'Kis mozdulat is elég.'),

  // ── Törzs oldalt ──
  strength('bird-dog', 'Madár-kutya', 'coreSide', 1, 'reps', 8, 2, { wrist: 1, knee: 1, shoulder: 1 }, 'Törzs, hát, far',
    ['Négykézláb helyezkedj el, egyenes háttal.', 'Nyújtsd ki az ellentétes karod és lábad.', 'Tartsd egy pillanatig, majd válts.'], 'Képzeld, hogy egy pohár víz áll a hátadon.'),
  strength('knee-side-plank', 'Térdelő oldalplank', 'coreSide', 2, 'secs', 12, 3, { shoulder: 2, elbow: 1, knee: 1 }, 'Oldalsó törzs',
    ['Feküdj oldalra, támaszkodj alkarra, térded hajlítva.', 'Emeld meg a csípőd.', 'Tartsd egyenes vonalban, majd válts oldalt.'], 'A könyököd pontosan a vállad alatt legyen.', { perSide: true }),
  strength('side-plank', 'Oldalplank', 'coreSide', 3, 'secs', 15, 5, { shoulder: 2, elbow: 2, ankle: 1, back: 1 }, 'Oldalsó törzs, váll',
    ['Feküdj oldalra nyújtott lábbal, támaszkodj alkarra.', 'Emeld meg a csípőd, amíg a tested egyenes.', 'Tartsd, majd válts oldalt.'], 'Ha nehéz, tedd a felső lábad az alsó elé.', { perSide: true }),
  strength('side-plank-dip', 'Oldalplank csípőengedéssel', 'coreSide', 4, 'reps', 8, 2, { shoulder: 3, elbow: 2, back: 2, ankle: 1 }, 'Oldalsó törzs',
    ['Vegyél fel oldalplank tartást.', 'Engedd a csípőd a padló fölé.', 'Emeld vissza, kicsit az egyenes fölé.'], 'Lassan, lendület nélkül mozogj.', { perSide: true, tempo: 3 }),

  // ── Has ──
  strength('dead-bug', 'Fekvő kar-láb nyújtás', 'coreFlex', 1, 'reps', 8, 2, { hip: 1 }, 'Mély has',
    ['Feküdj hanyatt, karod felfelé, térded a csípőd fölött.', 'Engedd le az ellentétes karod és lábad.', 'Húzd vissza, majd válts.'], 'A derekad végig simuljon a padlóra.'),
  strength('reverse-crunch', 'Fordított hasprés', 'coreFlex', 2, 'reps', 8, 2, { back: 2, hip: 1 }, 'Alsó has',
    ['Feküdj hanyatt, térded hajlítva a csípőd fölött.', 'Gördítsd fel a medencéd a mellkasod felé.', 'Lassan engedd vissza.'], 'Ne lendületből, hanem a hasadból emelj.'),
  strength('leg-lower', 'Lábleengedés', 'coreFlex', 3, 'reps', 7, 1, { back: 3, hip: 2 }, 'Alsó has',
    ['Feküdj hanyatt, lábad nyújtsd felfelé.', 'Engedd le lassan, amíg a derekad a padlón marad.', 'Emeld vissza a kiinduló helyzetbe.'], 'Hajlított térddel könnyebb.', { tempo: 4.5 }),
  strength('hollow-hold', 'Csónaktartás hanyatt', 'coreFlex', 4, 'secs', 15, 5, { back: 3, hip: 2, neck: 2 }, 'Teljes has',
    ['Feküdj hanyatt, szorítsd a derekad a padlóra.', 'Emeld meg a vállad, a karod és a lábad.', 'Tartsd, és lélegezz röviden.'], 'Emeld magasabbra a lábad, ha elemelkedik a derekad.'),

  // ── Kardió (ugrás nélkül) ──
  strength('march', 'Helyben járás', 'cardio', 1, 'secs', 30, 5, {}, 'Állóképesség',
    ['Állj egyenesen, és kezdj el helyben járni.', 'Lendítsd a karod ellentétesen.', 'Tarts olyan tempót, amelynél még tudsz beszélni.'], 'Puhán, talpgördítéssel lépj, így csendes.'),
  strength('boxing', 'Árnyékboksz', 'cardio', 1, 'secs', 30, 5, { shoulder: 1, elbow: 1 }, 'Állóképesség, váll',
    ['Állj harántterpeszbe, ököl az áll előtt.', 'Üss felváltva előre a levegőbe.', 'A törzsed kicsit forduljon az ütéssel.'], 'Ne nyújtsd ki teljesen, erővel a könyököd.'),
  strength('step-jack', 'Oldallépés karemeléssel', 'cardio', 1, 'secs', 30, 5, { shoulder: 1, knee: 1, ankle: 1 }, 'Állóképesség, teljes test',
    ['Lépj oldalra, közben emeld a karod a fejed fölé.', 'Zárd a lábad, engedd le a karod.', 'Folytasd a másik oldalra.'], 'Ez a terpeszugrás csendes, ugrás nélküli változata.'),
  strength('high-knees-walk', 'Térdemeléses járás', 'cardio', 2, 'secs', 30, 5, { hip: 1, knee: 1, ankle: 1 }, 'Állóképesség, csípőhajlító',
    ['Emeld az egyik térded csípőmagasságba.', 'Tedd le puhán, és emeld a másikat.', 'Élénk, egyenletes tempóban dolgozz.'], 'Egy láb mindig a padlón van.'),
  strength('skater-step', 'Korcsolyázó lépés', 'cardio', 2, 'secs', 30, 5, { knee: 2, hip: 1, ankle: 2 }, 'Állóképesség, comb, far',
    ['Lépj nagyot oldalra enyhén hajlított térddel.', 'A másik lábad vidd mögé, karod lendüljön át.', 'Lépj vissza a másik oldalra.'], 'Lépj, ne ugorj.'),
  strength('slow-climber', 'Lassú hegymászó', 'cardio', 3, 'secs', 25, 5, { wrist: 2, shoulder: 2, hip: 1, back: 1 }, 'Állóképesség, has',
    ['Vegyél fel nyújtott karú támaszt.', 'Húzd az egyik térded a mellkasod felé.', 'Lépj vissza halkan, majd cserélj lábat.'], 'A csípőd maradjon alacsonyan.'),
  strength('inchworm', 'Araszoló', 'cardio', 3, 'secs', 30, 5, { wrist: 2, shoulder: 2, back: 2 }, 'Teljes test, állóképesség',
    ['Hajolj előre, tedd a kezed a padlóra.', 'Sétálj a kezeddel támaszba.', 'Sétálj vissza, és állj fel.'], 'Hajlítsd a térded, ha feszül a hátsó combod.'),
  strength('step-burpee', 'Kilépő burpee', 'cardio', 4, 'secs', 30, 5, { wrist: 2, shoulder: 2, knee: 2, hip: 2, back: 2 }, 'Teljes test, állóképesség',
    ['Guggolj le, tedd a kezed a padlóra.', 'Lépj hátra egyenként támaszba.', 'Lépj vissza, állj fel, és nyújtsd a karod.'], 'Ugrás nélkül végezd, saját tempóban.'),

  // ── Bemelegítés ──
  prep('easy-march', 'Laza helyben járás', 'warmup', 40, {}, 'Keringés', ['Járj helyben könnyed tempóban.', 'Lazán mozgasd a karod.', 'Fokozatosan emeld magasabbra a térded.'], 'Lélegezz orron át, nyugodtan.'),
  prep('arm-circles', 'Karkörzés', 'warmup', 30, { shoulder: 1 }, 'Váll', ['Állj laza terpeszben.', 'Körözz a karoddal hátrafelé.', 'Félidőben válts irányt.'], 'Kis körökkel kezdj.'),
  prep('hip-circles', 'Csípőkörzés', 'warmup', 30, { hip: 1 }, 'Csípő, derék', ['Tedd csípőre a kezed.', 'Rajzolj nagy köröket a csípőddel.', 'Félidőben válts irányt.'], 'A vállad maradjon nyugodt.'),
  prep('cat-cow', 'Macska-tehén', 'warmup', 40, { wrist: 1, knee: 1 }, 'Gerinc', ['Négykézláb lélegezz be, és engedd le a hasad.', 'Kilégzésre domborítsd a hátad.', 'Mozogj a légzésed ütemére.'], 'Csak kényelmes tartományban mozogj.'),
  prep('good-morning', 'Előredöntés csípőből', 'warmup', 35, { back: 1 }, 'Hátsó comb, far', ['Állj csípőszéles terpeszben, enyhén hajlított térddel.', 'Told hátra a csípőd egyenes háttal.', 'Emelkedj vissza.'], 'Nem lehajolsz, hanem hátratolod a csípőd.'),
  prep('ankle-rock', 'Bokamozgatás', 'warmup', 30, { ankle: 1 }, 'Boka, vádli', ['Állj a fal mellett.', 'Emelkedj lábujjhegyre, majd gördülj a sarkadra.', 'Lassan ismételd.'], 'Támaszkodj meg a falnál.'),
  prep('shoulder-roll', 'Vállkörzés', 'warmup', 30, {}, 'Váll, nyak', ['Állj vagy ülj egyenesen.', 'Húzd fel a vállad, majd körözz hátra.', 'Lazán engedd le.'], 'Az arcod és a nyakad maradjon laza.'),

  // ── Nyújtás, mobilitás ──
  prep('child-pose', 'Gyermekpóz', 'stretch', 40, { knee: 2, hip: 1 }, 'Hát, csípő', ['Térdelj le, ülj a sarkadra.', 'Hajolj előre, karod nyújtsd ki.', 'Lélegezz mélyen a hátadba.'], 'Nyisd szét a térded, ha kényelmesebb.'),
  prep('hip-flexor', 'Csípőhajlító nyújtás', 'stretch', 30, { knee: 2, hip: 1 }, 'Csípő eleje', ['Ereszkedj fél térdre.', 'Billentsd magad alá a medencéd.', 'Told előre a csípőd, majd válts oldalt.'], 'Tegyél törölközőt a térded alá.', true),
  prep('hamstring', 'Combhajlító nyújtás fekve', 'stretch', 30, {}, 'Hátsó comb', ['Feküdj hanyatt, egyik lábad emeld fel.', 'Fogd meg a combod hátulját.', 'Húzd finoman magad felé, majd válts.'], 'A térded maradhat kissé hajlítva.', true),
  prep('figure-four', 'Farizom nyújtás fekve', 'stretch', 30, { hip: 1, knee: 1 }, 'Far, csípő', ['Feküdj hanyatt, bokádat tedd a másik térdedre.', 'Húzd a combod magad felé.', 'Lazulj el, majd válts oldalt.'], 'Ne feszítsd a nyakad.', true),
  prep('cobra', 'Kobra nyújtás', 'stretch', 30, { back: 2, wrist: 1 }, 'Has, mellkas', ['Feküdj hasra, tenyered a vállad mellett.', 'Emeld meg finoman a mellkasod.', 'A csípőd maradjon a padlón.'], 'Csak addig emelkedj, amíg kényelmes.'),
  prep('down-dog', 'Lefelé néző kutya', 'stretch', 35, { wrist: 2, shoulder: 2 }, 'Vádli, hátsó comb, hát', ['Négykézlábról emeld magasra a csípőd.', 'Told el a padlót a tenyereddel.', 'Engedd a sarkad a padló felé.'], 'Hajlított térddel is jó.'),
  prep('thread-needle', 'Háti forgatás négykézláb', 'stretch', 30, { wrist: 1, knee: 1, shoulder: 1 }, 'Háti gerinc', ['Négykézláb vidd az egyik karod a tested alá.', 'Engedd a vállad a padló felé.', 'Lélegezz, majd válts oldalt.'], 'A csípőd maradjon a térded fölött.', true),
  prep('side-bend', 'Oldalra hajlás', 'stretch', 25, {}, 'Törzs oldala', ['Állj terpeszben, egyik karod nyújtsd fel.', 'Hajolj át lassan a másik oldalra.', 'Lélegezz, majd válts.'], 'Ne dőlj előre.', true),
  prep('knees-to-chest', 'Térdhúzás mellkashoz', 'stretch', 40, {}, 'Alsó hát', ['Feküdj hanyatt.', 'Húzd mindkét térded a mellkasod felé.', 'Lazítsd el a derekad.'], 'Finoman ringatózhatsz.'),
  prep('chest-open', 'Mellkasnyitás állva', 'stretch', 30, { shoulder: 1 }, 'Mell, váll eleje', ['Állj egyenesen, kulcsold össze a kezed a hátad mögött.', 'Húzd hátra és le a vállad.', 'Emeld kissé a mellkasod.'], 'Ha nem ér össze a kezed, csak nyújtsd hátra a karod.'),
  prep('calf-stretch', 'Vádlinyújtás falnál', 'stretch', 25, {}, 'Vádli', ['Támaszkodj a falnak, egyik lábad lépjen hátra.', 'Nyomd a hátsó sarkad a padlóra.', 'Tartsd, majd válts lábat.'], 'A hátsó térded legyen nyújtva.', true),
  prep('breathing', 'Hasi légzés fekve', 'stretch', 45, {}, 'Megnyugvás', ['Feküdj hanyatt, talpad a padlón.', 'Lélegezz be négy számolásig a hasadba.', 'Lélegezz ki hat számolásig.'], 'Engedd el az állkapcsod és a vállad.'),
];

const BY_ID = new Map(EXERCISES.map((e) => [e.id, e]));
export function getExercise(id: string): Exercise {
  const e = BY_ID.get(id);
  if (!e) throw new Error(`Ismeretlen gyakorlat: ${id}`);
  return e;
}
export const ladder = (p: Pattern) => EXERCISES.filter((e) => e.pattern === p).sort((a, b) => a.tier - b.tier);
export const maxTier = (p: Pattern) => Math.max(...ladder(p).map((e) => e.tier));
