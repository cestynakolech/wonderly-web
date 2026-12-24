// Hrnec: rozměry a průběh vaření. Jen výpočty, bez three.js. Profily jsou [výška, poloměr], dno hrnce stojí na výšce 0.
export const VNITRNI = 2, OKRAJ = 2.6, HLADINA = 1.55, DNO = 0.14;
export const ZDVIH = 0.14;                       // o kolik se nadzvedne ventil
export const ZUB = 0.35, OZUB = 0.31;            // půlka úhlu výstupku na hrnci a zubu na víku
export const DIRA = { r0: 0.95, r1: 1.17, pul: 0.11 }; // otvor v poklici, vzadu

const spodek = [[2.88, 0], [2.84, 0.7], [2.74, 1.4], [2.6, 1.9]]; // spodní strana poklice, tloušťka 0,06
const vyska = (r) => { for (let i = 1; i < spodek.length; i++) { const [a, b] = [spodek[i - 1], spodek[i]]; if (r <= b[1]) return a[0] + ((b[0] - a[0]) * (r - a[1])) / (b[1] - a[1]); } };
const T = 0.06, { r0, r1 } = DIRA;
export const P = {
	deska: [[-0.36, 0], [-0.36, 2.66], [-0.32, 2.7], [-0.12, 2.7], [-0.08, 2.66], [-0.08, 0]],
	plotna: [[-0.08, 0], [-0.08, 2.34], [0, 2.3], [0, 0]],
	hrnec: [[0, 0], [0, 2], [0.1, 2.12], [OKRAJ, 2.12], [OKRAJ, VNITRNI], [0.24, VNITRNI], [DNO, 1.9], [DNO, 0]],
	lem: [[2.5, 2.1], [2.5, 2.28], [OKRAJ, 2.28], [OKRAJ, 2.1]],
	limec: [[2.5, 2.1], [2.5, 2.2], [OKRAJ, 2.2], [OKRAJ, 2.1]],
	vystupek: [[2.5, 2.18], [2.5, 2.36], [OKRAJ, 2.36], [OKRAJ, 2.18]],
	voda: [[DNO + 0.005, 0], [DNO + 0.005, 1.89], [0.245, 1.99], [HLADINA, 1.99], [HLADINA, 0]],
	poklice: [
		[[2.88, 0], [2.84, 0.7], [vyska(r0), r0], [vyska(r0) + T, r0], [2.9, 0.7], [2.94, 0]],
		[[vyska(r0), r0], [vyska(r1), r1], [vyska(r1) + T, r1], [vyska(r0) + T, r0]],
		[[vyska(r1), r1], [2.74, 1.4], [2.6, 1.9], [2.5, 1.9], [2.5, 1.96], [2.6, 1.96], [2.6, 2.26], [2.66, 2.26], [2.66, 1.98], [2.8, 1.4], [vyska(r1) + T, r1]],
	],
	knoflik: [[2.92, 0], [2.92, 0.12], [3.05, 0.12], [3.1, 0.3], [3.2, 0.34], [3.28, 0.26], [3.3, 0]],
	viko: [[2.64, 0.1], [2.64, 2.03], [2.72, 2.03], [2.72, 2.17], [2.64, 2.17], [2.64, 2.4], [2.34, 2.4], [2.34, 2.5], [2.8, 2.5], [2.86, 2.44], [2.86, 0.26], [2.92, 0.2], [3.2, 0.2], [3.2, 0.1]],
	zub: [[2.34, 2.24], [2.34, 2.42], [2.46, 2.42], [2.46, 2.24]],
	tesneni: [[OKRAJ, 2.035], [OKRAJ, 2.165], [2.72, 2.165], [2.72, 2.035]],
	ventil: [[3.06, 0], [3.22, 0.1125], [3.22, 0.24], [3.02, 0.24], [3.02, 0.4], [3.6, 0.4], [3.66, 0.34], [3.66, 0]],
};

// ── voda a pára ───────────────────────────────────────────────────────────
/** Tlak syté páry v kPa (Antoineova rovnice). */
export const sytaPara = (t) => (t < 99.6 ? 10 ** (8.07131 - 1730.63 / (233.426 + t)) : 10 ** (8.14019 - 1810.94 / (244.485 + t))) * 0.133322;
export const BEZNY = 101.3, VYSOKY = 300, START = 20;
/** Teplota varu při daném tlaku: obrácená sytaPara. */
export function teplotaVaru(tlak) { let a = 0, b = 200; for (let i = 0; i < 50; i++) { const s = (a + b) / 2; if (sytaPara(s) < tlak) a = s; else b = s; } return a; }

// ── průběh pokusu: p = 0 až 1. Ohřev, var, vypnutá plotýnka a chladnutí. ───
export const VYPNUTO = 0.8;
const DO_STA = { bez: 0.45, poklice: 0.3, tlakovy: 0.3 }; // bez poklice trvá ohřev déle
const TV = { bez: 100, poklice: 100, tlakovy: teplotaVaru(VYSOKY) };
export const zacatekVaru = (v) => (DO_STA[v] * (TV[v] - START)) / (TV.bez - START);
const najezd = (x, a, b) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
export function prubeh(v, p) {
	const tv = TV[v], pv = zacatekVaru(v);
	const teplota = p < pv ? START + ((tv - START) * p) / pv : p <= VYPNUTO ? tv : tv - (tv - START) * najezd(p, VYPNUTO, 1);
	const var_ = p <= pv || p >= VYPNUTO ? 0 : najezd(p, pv, pv + 0.03) * (1 - najezd(p, VYPNUTO - 0.015, VYPNUTO));
	return {
		teplota, var: var_, // var: 0 nevře, 1 vře naplno
		tlak: v === 'tlakovy' ? Math.max(BEZNY, sytaPara(teplota)) : BEZNY,
		para: sytaPara(teplota) / BEZNY, // množství páry nad vodou, 1 = var za běžného tlaku
		hreje: najezd(p, 0, 0.02) * (1 - najezd(p, VYPNUTO, VYPNUTO + 0.05)),
	};
}

// ── bubliny a pára: poloha závisí jen na čase ─────────────────────────────
const nahoda = (i, j) => { const x = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return x - Math.floor(x); };
const RYCHLOST = 0.8;
export const BUBLIN = 150;
export function bublina(k, cas, sila) {
	const a = nahoda(k, 1) * 2 * Math.PI, q = 1.78 * Math.sqrt(nahoda(k, 2)), r = 0.05 + 0.05 * nahoda(k, 3);
	const dole = 0.3 + nahoda(k, 4) * 0.95, nahore = HLADINA - r, doba = (nahore - dole) / RYCHLOST + 0.35; // vzniká v různé výšce
	const f = (((cas / doba + nahoda(k, 5)) % 1) + 1) % 1, t = f * doba;
	const roste = najezd(t, 0, 0.35) * najezd(sila, nahoda(k, 6) * 0.8, nahoda(k, 6) * 0.8 + 0.2);
	return { x: q * Math.cos(a), z: q * Math.sin(a), y: dole + Math.max(0, t - 0.35) * RYCHLOST, r: r * roste, kolo: Math.floor(cas / doba + nahoda(k, 5)) };
}
/** Tečky páry nad vodou: 40 při varu za běžného tlaku, trojnásobný tlak = trojnásobek teček. */
export const TECEK = 124, TECEK_NA_JEDNU = 40;
export function tecka(k, cas, strop) {
	const a = nahoda(k, 11) * 2 * Math.PI, q = 1.8 * Math.sqrt(nahoda(k, 12)), w = 1 + nahoda(k, 13), f = nahoda(k, 14) * 6;
	return { x: q * Math.cos(a) + 0.08 * Math.sin(cas * w + f), z: q * Math.sin(a) + 0.08 * Math.cos(cas * w * 1.3 + f), y: HLADINA + 0.12 + nahoda(k, 15) * (strop - HLADINA - 0.24) + 0.04 * Math.sin(cas * w * 1.7 + f) };
}
/** Unikající pára: cesta [poloměr od osy, výška] pro jednotlivé hrnce. */
const CESTY = {
	bez: [[1, 1.7], [1, 2.6], [1.1, 3.7]],
	poklice: [[0, 2.6], [0, 3], [0.12, 3.8]],
	tlakovy: [[0.05, 2.5], [0.06, 3.1], [0.09, 3.2], [0.13, 3.27], [0.2, 3.27], [0.22, 3.2], [0.22, 3.05], [0.32, 3.0], [0.55, 3.0], [0.8, 3.7]],
};
export const UNIKA = { bez: 60, poklice: 22, tlakovy: 60 };
export function unik(v, k, cas) {
	const c = CESTY[v], d = [0]; for (let i = 1; i < c.length; i++) d.push(d[i - 1] + Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]));
	const f = (cas * (v === 'tlakovy' ? 0.55 : 0.4) + nahoda(k, 21)) % 1, s = f * d[d.length - 1]; let i = 1; while (i < c.length - 1 && d[i] < s) i++;
	const h = (s - d[i - 1]) / (d[i] - d[i - 1]), r = c[i - 1][0] + (c[i][0] - c[i - 1][0]) * h, y = c[i - 1][1] + (c[i][1] - c[i - 1][1]) * h, a = nahoda(k, 22) * 2 * Math.PI;
	const q = v === 'bez' ? r * 1.75 * Math.sqrt(nahoda(k, 23)) : v === 'poklice' ? r + 0.06 * Math.sqrt(nahoda(k, 23)) : r;
	return { x: q * Math.cos(a), y, z: q * Math.sin(a) - (v === 'poklice' ? (r0 + r1) / 2 : 0), mizi: Math.min(1, (1 - f) * 5) };
}

// ── rozložení: víko se otočí, zvedne, odjede stranou, teprve pak jde ven voda ─
const usek = (t, a, b) => najezd(t, a, b);
export const ODSTUP = 5.5;
export function cesta(dil, posun, t) { // kde je díl při rozložení t (x, y)
	if (dil === 'voda') return [0, posun[1] * usek(t, 0.7, 1)];
	return [posun[0] * Math.min(1, Math.max(0, (t - 0.2) / 0.75)), 0.6 * usek(t, 0.1, 0.2) * (1 - usek(t, 0.88, 1)) + posun[1] * usek(t, 0.88, 1)];
}
export const otoceniVika = (t) => (Math.PI / 4) * usek(t, 0, 0.1) * (1 - usek(t, 0.88, 1));
