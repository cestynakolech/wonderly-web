// Ponorka: rozměry, objemy a pohyb. Jen výpočty, bez three.js.
// Osa trupu je x (příď vpravo), y je nahoru, hladina má y = 0. Hustota vody je 1, objem ponorky přepočítáváme na 5 m³.
export const A = 2.4, R0 = 0.9;                    // polovina délky a poloměr trupu
export const PLAST = 0.05, VLOZKA = 0.09, PREPAZKA = 0.05; // tloušťka trupu, kam sahá stěna nádrže, přepážka
export const VEZ = { r: 0.42, od: 0.78, vrch: 1.32, zkos: 0.08 };
export const KORMIDLO = { x0: -2.5, x1: -1.95, vyska: 0.62, sirka: 0.72, tl: 0.05 };
export const DNO = -4.1, SIRKA = 3.3, HLOUBKA = 1.5; // výřez moře
// kam díly odjedou při rozložení: trup nahoru, nádrže dolů a každá na svou stranu
export const ROZLOZENI = { trup: [0, 1.35, 0], nadrze: [1.2, -1.3, 0] };
// čísla pro děti (stejná jako ve výkladu, oddíl Pro zvídavé): 5 m³, 4 000 kg s prázdnými a 6 000 kg s plnými nádržemi
export const OBJEM = 5, PRAZDNA = 4000, PLNA = 6000, VODA = 1000;

/** Poloměr trupu v místě x, zmenšený o `o` (vnitřní plochy). Ponorka je vpředu i vzadu stejná, proto zůstane vodorovně. */
export const polomer = (x, o = 0) => { const q = Math.abs(x) / (A - o); return q >= 1 ? 0 : (R0 - o) * Math.sqrt(1 - q ** 3); };
/** Body obrysu od x0 do x1 zhuštěné ke špičce. */
export const obrys = (o, x0, x1, n = 40) => { const u = (x) => Math.sign(x) * Math.asin(Math.min(1, Math.abs(x) / (A - o)) ** 1.5), a = u(x0), b = u(x1);
	return Array.from({ length: n + 1 }, (_, i) => { const t = a + ((b - a) * i) / n, x = Math.sign(t) * (A - o) * Math.abs(Math.sin(t)) ** (2 / 3); return [x, i === n && x1 === A - o || i === 0 && x0 === o - A ? 0 : polomer(x, o)]; }); };
const polomerVeze = (y) => (y < VEZ.od || y > VEZ.vrch ? 0 : Math.min(VEZ.r, VEZ.r - (y - (VEZ.vrch - VEZ.zkos))));
const tetiva = (r, d) => (Math.abs(d) < r ? Math.sqrt(r * r - d * d) : 0);
/** Polovina šířky ponorky v místě (x, y): sjednocení trupu, věže a kormidel. */
export function polosirka(x, y) {
	let z = Math.max(tetiva(polomer(x), y), tetiva(polomerVeze(y), x));
	if (x > KORMIDLO.x0 && x < KORMIDLO.x1) { if (Math.abs(y) < KORMIDLO.vyska) z = Math.max(z, KORMIDLO.tl / 2); if (Math.abs(y) < KORMIDLO.tl / 2) z = Math.max(z, KORMIDLO.sirka); }
	return z;
}
const lin = (tab, krok, od, v) => { const q = Math.min(tab.length - 1, Math.max(0, (v - od) / krok)), i = Math.min(tab.length - 2, Math.floor(q)); return tab[i] + (tab[i + 1] - tab[i]) * (q - i); };

// ── objem ponorky pod danou výškou (měřeno od osy trupu) ──
const DY = 0.01, SPODEK = -0.95, POD = [0];
for (let y = SPODEK + DY / 2; y < VEZ.vrch + 0.05; y += DY) { let s = 0; const dx = 0.01; for (let x = -2.6 + dx / 2; x < 2.6; x += dx) s += 2 * polosirka(x, y) * dx; POD.push(POD.at(-1) + s * DY); }
export const CELY = POD.at(-1);
/** Ponořená část objemu (0 až 1), když je osa trupu ve výšce y. */
export const ponoreno = (y) => lin(POD, DY, SPODEK, -y) / CELY;

// ── vyrovnávací nádrže: dohromady 2 m³ z 5 m³, přepážka je tam, kde to vyjde ──
const NADRZE = (PLNA - PRAZDNA) / VODA / OBJEM;
const usek = (b) => { let s = 0; const n = 600, d = (A - VLOZKA - b) / n; for (let i = 0; i < n; i++) s += Math.PI * polomer(b + (i + 0.5) * d, VLOZKA) ** 2 * d; return s; };
export const STENA = (() => { let a = 0.2, b = 2; for (let i = 0; i < 50; i++) { const c = (a + b) / 2; if (2 * usek(c) > NADRZE * CELY) a = c; else b = c; } return (a + b) / 2; })();
const RN = polomer(STENA, VLOZKA), HLADINY = [0];
{ const n = 300, dy = (2 * RN) / n, m = 300, d = (A - VLOZKA - STENA) / m; for (let j = 0; j < n; j++) { const y = -RN + (j + 0.5) * dy; let s = 0; for (let i = 0; i < m; i++) s += 2 * tetiva(polomer(STENA + (i + 0.5) * d, VLOZKA), y) * d; HLADINY.push(HLADINY.at(-1) + s * dy); } }
/** Výška hladiny v nádrži (od osy trupu) pro naplnění f = 0 až 1. */
export function hladinaVNadrzi(f) { if (f <= 0) return -RN; if (f >= 1) return RN; const c = f * HLADINY.at(-1); let i = 1; while (HLADINY[i] < c) i++; return -RN + ((i - 1 + (c - HLADINY[i - 1]) / (HLADINY[i] - HLADINY[i - 1])) * 2 * RN) / (HLADINY.length - 1); }

// ── děj: kdy teče voda a jak se ponorka hýbe (tíhová síla, vztlaková síla, odpor vody) ──
export const DOBA = 42;
export const DEJ = { napousti: [3, 9], pulka: [11.5, 13.5], zbytek: [22, 25] };
const plynule = (a, b, t) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
export const naplneni = (t) => plynule(...DEJ.napousti, t) - 0.5 * plynule(...DEJ.pulka, t) - 0.5 * plynule(...DEJ.zbytek, t);
const hmota = (f) => (PRAZDNA + (PLNA - PRAZDNA) * f) / VODA / OBJEM; // 0,8 až 1,2 hmotnosti vytlačené vody
export const KLID = (() => { let a = -R0, b = R0; for (let i = 0; i < 50; i++) { const c = (a + b) / 2; if (ponoreno(c) > hmota(0)) a = c; else b = c; } return (a + b) / 2; })();
const G = 1.6, ODPOR = 0.8, UNASENA = 0.5, DT = 0.005, DRAHA = [KLID];
{ let y = KLID, v = 0; for (let i = 1; i <= DOBA / DT; i++) { const m = hmota(naplneni((i - 1) * DT)); v += (((ponoreno(y) - m) * G) / (m + UNASENA) - ODPOR * v) * DT; y += v * DT; DRAHA.push(y); } }
const ZBYTEK = DRAHA.at(-1) - KLID; // nepatrné dohoupání na konci děje, rozpustí se v poslední vteřině

/** Rozložená ponorka nepluje, jen napouští a vypouští: kdy se v nádržích něco děje (sekundy). */
const RUCH = [[3.2, 9], [11.7, 13.5], [22.2, 25]];
/** Kam v ději přeskočit, když se v nádržích nic neděje; start = právě se spustilo, změna má být vidět hned. Jinak totéž t. */
export const dalsiRuch = (t, start) => { for (const [od, doKdy] of RUCH) { if (t < od) return od; if (t < (start ? doKdy - 0.5 : doKdy + 1)) return t; } return DOBA + RUCH[0][0]; };

/** Kdy složená ponorka stojí a voda v nádržích neteče, a kdy začne zase téct (sekundy). Spustit z klidu začne tam, aby byl přítok vidět hned; poloha se liší nejvýš o 0,02. */
const KLIDNE = [[0, 3.2], [16, 22.2], [36, DOBA + 3.2]];
export const hnedRuch = (t) => KLIDNE.find(([od, doKdy]) => t >= od && t < doKdy)?.[1] ?? t;

/** Vše o ponorce ve fázi 0 až 1. Závisí jen na fázi, proto platí i při přeskakování kroků. */
export function ponorka(faze) {
	const t = faze * DOBA, f = Math.min(1, Math.max(0, naplneni(t))), y = lin(DRAHA, DT, 0, t) - ZBYTEK * plynule(DOBA - 1, DOBA, t);
	const kg = Math.round((PRAZDNA + (PLNA - PRAZDNA) * f) / 100) * 100;
	return { t, f, y, hladina: hladinaVNadrzi(f), kg, hustota: kg / OBJEM, tihova: hmota(f), vztlakova: ponoreno(y), tok: (naplneni(t + 0.01) - naplneni(t - 0.01)) / 0.02 };
}
