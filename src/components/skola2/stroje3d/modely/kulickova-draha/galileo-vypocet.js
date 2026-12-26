// Galileův pokus (6. ročník, Úvod do fyziky): kde jsou kuličky a co ukazují stopky. Čisté funkce bez three.js.
// Čísla jsou stejná jako v ploché simulaci na téže stránce: dráha 4 m, časy 4, 3 a 2 s. Hmotnost ve výpočtu není, proto je pohyb obou kuliček stejný.
export const DRAHA = 4; // m, od startu k zarážce
export const R = 0.17; // poloměr nakreslené kuličky, m
export const CASY = { mirny: 4, stredni: 3, strmy: 2 }; // s, za jak dlouho kulička dojede k zarážce
export const DRZI = 0.9, NAVRAT = 1.3, CEKA = 0.3; // s: kuličky stojí u zarážky, vracejí se vzduchem na start, čekají za závorou
export const ZAVORA = 0.08; // s, za jak dlouho se závora zvedne
export const VULE = 0.012; // m mezi závorou a kuličkou; strmou dráhou ujede kulička za dobu zvedání 0,006 m, závory se tedy nedotkne
const VYSKA = 0.45; // jak vysoko nad prknem se kuličky vracejí

export const cyklus = (v) => CASY[v] + DRZI + NAVRAT + CEKA;
/** Fáze děje, ve které kuličky stojí u zarážky. */
export const konec = (v) => (CASY[v] + 0.05) / cyklus(v);
/** Sinus sklonu, při kterém plná koule valená bez klouzání ujede DRAHA přesně za CASY[v]: s = 5/14 · g · sin · t². */
export const sinSklonu = (v) => (14 * DRAHA) / (5 * 9.81 * CASY[v] ** 2);
/** Ujetá dráha v metrech za čas t od otevření závory. */
export const ujeto = (v, t) => DRAHA * Math.min(1, Math.max(0, t) / CASY[v]) ** 2;
const hladce = (u) => { const x = Math.min(1, Math.max(0, u)); return x * x * (3 - 2 * x); };

/** Všechno, co je v dané fázi vidět: cast = start | jede | dole | navrat. */
export function stav(v, faze) {
	const T = CASY[v], t = faze * cyklus(v), celkem = (DRAHA / R), otacky = Math.ceil(celkem / (2 * Math.PI)) * 2 * Math.PI;
	if (t < 1e-3 || t >= T + DRZI + NAVRAT) return { cast: 'start', t: 0, s: 0, ujeto: 0, vys: 0, uhel: 0, zavora: 0 };
	if (t < T) { const s = ujeto(v, t); return { cast: 'jede', t, s, ujeto: s, vys: 0, uhel: s / R, zavora: Math.min(1, t / ZAVORA) }; }
	if (t < T + DRZI) return { cast: 'dole', t: T, s: DRAHA, ujeto: DRAHA, vys: 0, uhel: celkem, zavora: 1 };
	const u = (t - T - DRZI) / NAVRAT; // zvednout, přenést nad start, položit za závoru
	return { cast: 'navrat', t: T, s: DRAHA * (1 - hladce((u - 0.15) / 0.65)), ujeto: DRAHA, vys: VYSKA * Math.min(hladce(u / 0.2), hladce((1 - u) / 0.2)), uhel: celkem + (otacky - celkem) * hladce(u), zavora: 1 - hladce(u / 0.3) };
}
/** Celé sekundy na stopkách a celé centimetry ujeté dráhy. */
export const sekundy = (q) => Math.floor(q.t + 1e-6);
export const centimetry = (q) => Math.round(q.ujeto * 100);
