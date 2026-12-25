// Kuličková dráha: tvar dráhy a pohyb kuličky. Vše se počítá ze zachování energie, nic není odhad.
// Kreslí se střed kuličky. Výška h se měří od nejnižší polohy středu, g = 10 N/kg jako ve výkladu.
// Kulička se valí bez prokluzu: pohybová energie = 1/2 · m · v² · 1,4 (posuv i otáčení plné koule).
export const G = 10, R = 0.3, VALENI = 1.4;
export const KLID = 0.002; // začátek děje: kulička ještě drží na zarážce (krátce, ať je pohyb vidět do 1 s i s třením)
export const KONEC = 0.97; // s třením: od téhle fáze kulička už stojí
const ZPOMALENI = 1.8, BODU = 4000;

/** Kopec vlevo, rovina a pružina vpravo. Měřítko 1 dílek kresby = 1 m. */
const kopec = { id: 'kopec', meritko: 1, od: -5.1, do: 3.3, y: (x) => (x < 0 ? 0.176 * x * x : 0), dy: (x) => (x < 0 ? 0.352 * x : 0), pruzina: { x: 1.6, tuhost: 62.5, delka: 2.4 } };
/** Dvě údolí a kopec uprostřed. Start je 1 m vysoko, kopec 0,5 m. Měřítko 2,6 dílku kresby = 1 m. */
const M = 2.6, L = 3.6, SIRKA = 2.2, VRCH = 2.95;
const kopce = {
	id: 'kopce', meritko: M, od: -L - SIRKA, do: L + SIRKA, udoli: L,
	y: (x) => { const a = Math.abs(x); return a < L ? (M / 4) * (1 + Math.cos((Math.PI * a) / L)) : VRCH * ((a - L) / SIRKA) ** 2; },
	dy: (x) => { const a = Math.abs(x); return Math.sign(x) * (a < L ? -(M / 4) * (Math.PI / L) * Math.sin((Math.PI * a) / L) : (2 * VRCH * (a - L)) / SIRKA ** 2); },
};
export const DRAHY = { kopec, kopce };

/** Bod povrchu dráhy pod kuličkou (střed posunutý o poloměr kolmo na dráhu); o = o kolik navíc. */
export const povrch = (d, x, o = 0) => { const k = d.dy(x), n = Math.hypot(1, k); return [x + ((R - o) * k) / n, d.y(x) - (R - o) / n]; };

// ── dráha rozdělená na krátké úseky; s = ujetá délka v metrech ──
for (const d of Object.values(DRAHY)) {
	d.x = new Float64Array(BODU + 1); d.s = new Float64Array(BODU + 1);
	for (let i = 0; i <= BODU; i++) { d.x[i] = d.od + ((d.do - d.od) * i) / BODU; if (i) d.s[i] = d.s[i - 1] + Math.hypot(d.x[i] - d.x[i - 1], d.y(d.x[i]) - d.y(d.x[i - 1])) / d.meritko; }
}
export const vyska = (d, x) => d.y(x) / d.meritko;
export const stlaceni = (d, x) => (d.pruzina ? Math.max(0, x - d.pruzina.x) : 0);
export const vPruzine = (d, x) => (d.pruzina ? (d.pruzina.tuhost * stlaceni(d, x) ** 2) / 2 : 0);
/** Polohová energie kuličky a pružiny dohromady. */
const poloha = (d, m, x) => m * G * vyska(d, x) + vPruzine(d, x);

/** Kde na dané straně (smer −1 vlevo, 1 vpravo) je polohová energie rovna E. */
export function misto(d, m, E, smer) {
	let a = d.pruzina && smer > 0 ? d.pruzina.x : smer * (d.udoli ?? 0), b = smer < 0 ? d.od : d.do;
	for (let i = 0; i < 80; i++) { const c = (a + b) / 2; if (poloha(d, m, c) < E) a = c; else b = c; }
	return (a + b) / 2;
}
const delka = (d, x) => { const i = Math.min(BODU - 1, Math.max(0, Math.floor(((x - d.od) / (d.do - d.od)) * BODU))); return d.s[i] + ((d.s[i + 1] - d.s[i]) * (x - d.x[i])) / (d.x[i + 1] - d.x[i]); };

/** Tření: stálá síla po celé dráze, zvolená tak, aby kulička z 10 J napoprvé vystoupala na 8 J. */
export const TRENI = 2 / (delka(kopce, misto(kopce, 1, 8, 1)) - delka(kopce, misto(kopce, 1, 10, -1)));

/** Jízda z místa x0, dokud neujede `obratu` obratů nebo nezůstane stát. Mezi sousedními body je zrychlení stálé, čas je proto přesný. */
function jizda(d, m, E, x0, treni, obratu) {
	const P = (x) => poloha(d, m, x), mm = m * VALENI, sirka = (d.do - d.od) / BODU, body = [];
	let x = x0, s = delka(d, x0), smer = x0 < 0 ? 1 : -1, t = 0, ujeto = 0, v = 0, n = 0;
	body.push({ t, x, s, v, smer, ujeto });
	for (let kolik = 0; kolik < 4e5; kolik++) {
		const dalsi = smer > 0 ? Math.floor((x - d.od) / sirka + 1 + 1e-9) : Math.ceil((x - d.od) / sirka - 1 - 1e-9), x1 = d.od + dalsi * sirka;
		const ds = Math.abs(delka(d, x1) - s), v1 = (2 * (E - treni * (ujeto + ds) - P(x1))) / mm; // v1 = druhá mocnina rychlosti
		if (v1 > 1e-12) { const w = Math.sqrt(v1); t += (2 * ds) / (v + w); ujeto += ds; x = x1; s += smer * ds; v = w; body.push({ t, x, s, v, smer, ujeto }); continue; }
		const k = v * v / (v * v - v1 || 1); // kde v úseku se kulička zastaví
		if (v > 0) { t += (2 * ds * k) / v; ujeto += ds * k; x += (x1 - x) * k; s += smer * ds * k; v = 0; }
		body.push({ t, x, s, v, smer, ujeto }); n++;
		if (n >= obratu) break;
		smer = -smer; // obrat; když ji svah nepřetlačí přes tření, zůstane stát
		const y = d.od + (smer > 0 ? Math.floor((x - d.od) / sirka + 1 + 1e-9) : Math.ceil((x - d.od) / sirka - 1 - 1e-9)) * sirka, dy = Math.abs(delka(d, y) - s);
		if (P(x) - P(y) <= treni * dy) break;
	}
	return body;
}

const hotove = new Map();
/** nastaveni = { draha, m, E, z: 'vyska' | 'pruzina', treni } */
export function dej({ draha, m, E, z = 'vyska', treni = false }) {
	const klic = [draha, m, E, z, treni].join();
	if (!hotove.has(klic)) {
		const d = DRAHY[draha], x0 = misto(d, m, E, z === 'pruzina' ? 1 : -1), body = jizda(d, m, E, x0, treni ? TRENI : 0, treni ? 1e9 : 1), cas = body[body.length - 1].t;
		hotove.set(klic, { d, m, E, treni: treni ? TRENI : 0, body, cas, cyklus: (ZPOMALENI * (treni ? cas / (KONEC - KLID) : (2 * cas) / (1 - KLID))) });
	}
	return hotove.get(klic);
}

/** Stav kuličky ve fázi děje 0 až 1. Bez tření jede tam a zpátky, s třením až do zastavení. */
export function stav(n, faze) {
	const D = dej(n), { d, m, E, body, cas } = D, k = Math.max(0, faze - KLID);
	let t = D.treni ? Math.min(cas, (k / (KONEC - KLID)) * cas) : (k / (1 - KLID)) * 2 * cas, zpet = false;
	if (!D.treni && t > cas) { t = 2 * cas - t; zpet = true; }
	let a = 0, b = body.length - 1; while (b - a > 1) { const c = (a + b) >> 1; if (body[c].t <= t) a = c; else b = c; }
	const p = body[a], q = body[b], dt = q.t - p.t || 1, u = Math.min(1, Math.max(0, (t - p.t) / dt)), usek = (p.v + ((q.v - p.v) * u) / 2) * u * dt, cely = Math.abs(q.s - p.s) || 1;
	const x = p.x + (q.x - p.x) * Math.min(1, usek / cely), v = p.v + (q.v - p.v) * u, stoji = faze <= KLID || (D.treni && faze >= KONEC);
	const Q = D.treni * (p.ujeto + usek), Ep = m * G * vyska(d, x), Epr = vPruzine(d, x), Ek = Math.max(0, E - Q - Ep - Epr);
	return { d, m, E, x, y: d.y(x), s: p.s + (q.s - p.s) * Math.min(1, usek / cely), v: stoji ? 0 : v, smer: (zpet ? -1 : 1) * q.smer, h: vyska(d, x), stlaceni: stlaceni(d, x), Ep, Ek: stoji && D.treni && faze >= KONEC ? 0 : Ek, Epr, Q: stoji && faze >= KONEC && D.treni ? E - Ep - Epr : Q, start: faze <= KLID, konec: D.treni > 0 && faze >= KONEC };
}

/** Celé jouly, jejichž součet je vždy přesně E. */
export function cele(casti, E) {
	const dolu = casti.map((q) => Math.floor(q + 1e-6)), poradi = casti.map((q, i) => [q - dolu[i], i]).sort((a, b) => b[0] - a[0]);
	for (let zbyva = Math.round(E) - dolu.reduce((a, b) => a + b, 0), i = 0; zbyva > 0; zbyva--, i++) dolu[poradi[i % poradi.length][1]]++;
	return dolu;
}

/** První fáze po `od`, ve které platí podmínka. */
export function fazeKdy(n, kdy, od = KLID) {
	for (let f = od; f < 1; f += 2e-4) if (kdy(stav(n, f))) { let a = f - 2e-4, b = f; for (let i = 0; i < 40; i++) { const c = (a + b) / 2; if (kdy(stav(n, c))) b = c; else a = c; } return b; }
	throw new Error('fáze nenalezena');
}
