// Kudy odchází teplo z hrnce: rozměry a průběh ohřevu. Jen výpočty, bez three.js. Profily jsou [výška, poloměr].
import { P as PUVODNI, sytaPara } from './fyzika.js';

export const DNO = 0.3, HLADINA = 1.6, OKRAJ = 2.6; // dno je silnější než ve skutečnosti, aby v něm bylo vidět vedení
export const P = {
	...PUVODNI,
	hrnec: [[0, 0], [0, 2], [0.1, 2.12], [OKRAJ, 2.12], [OKRAJ, 2], [DNO + 0.1, 2], [DNO, 1.9], [DNO, 0]],
	voda: [[DNO + 0.005, 0], [DNO + 0.005, 1.89], [DNO + 0.105, 1.99], [HLADINA, 1.99], [HLADINA, 0]],
};

// ── ohřev: stálý příkon, ztráta roste s teplotou vody; poklice ztrátu zmenší ─
export const START = 20, VAR = 100, PRIKON = 13.5;      // příkon ve stupních za sekundu modelu
export const DO_VARU = { bez: 10, poklice: 6.5 };       // sekundy modelu od studené vody do varu
const VARI = 2.5, CHLADNE = 5;                          // jak dlouho voda vře a jak dlouho chladne
const ohrato = (k, t) => (PRIKON / k) * (1 - Math.exp(-k * t));
/** Ztrátový součinitel dopočítaný tak, aby voda začala vřít v čase DO_VARU. */
export const ZTRATA = Object.fromEntries(Object.entries(DO_VARU).map(([v, t]) => { let a = 1e-4, b = 1; for (let i = 0; i < 60; i++) { const s = (a + b) / 2; if (ohrato(s, t) > VAR - START) a = s; else b = s; } return [v, a]; }));
export const vypnuto = (v) => DO_VARU[v] + VARI, konec = (v) => vypnuto(v) + CHLADNE;
export const najezd = (x, a, b) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

/** Stav v čase t (sekundy modelu) od zapnutí plotýnky. */
export function prubeh(v, t) {
	const pv = DO_VARU[v], off = vypnuto(v);
	const teplota = t < pv ? START + ohrato(ZTRATA[v], t) : t <= off ? VAR : VAR - (VAR - START) * najezd(t, off, off + CHLADNE);
	return {
		teplota, var: t <= pv || t >= off ? 0 : najezd(t, pv, pv + 0.5) * (1 - najezd(t, off - 0.4, off)),
		hreje: najezd(t, 0, 0.6) * (1 - najezd(t, off, off + 1)), zapnuto: t > 0 && t < off,
		unik: (ZTRATA[v] * (teplota - START)) / (ZTRATA.bez * (VAR - START)), // 1 = nejvíc, bez poklice při varu
		para: sytaPara(teplota) / sytaPara(VAR),
		energie: Math.min(t, off), // při stálém příkonu roste s časem, po vypnutí stojí
	};
}
/** Měřítka ukazatelů v procentech. */
export const naTeplote = (t) => t / 1.25, naEnergii = (e) => e * 5.4;

// ── pohyb značek: poloha závisí jen na čase ───────────────────────────────
const nahoda = (i, j) => { const x = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return x - Math.floor(x); };
const zlomek = (x) => ((x % 1) + 1) % 1, moc = (x, n) => Math.sign(x) * Math.abs(x) ** n;
const kraje = (f) => Math.min(1, f * 6, (1 - f) * 6); // plynulé objevení a zmizení
/** Obíhání ve svislé rovině: u středu nahoru, u stěny dolů. strana ±1; teple 1 = u středu, 0 = u stěny. */
function okruh(f, strana, x0, x1, y0, y1) {
	const bod = (u) => { const a = -u * 2 * Math.PI; return [(x0 + x1) / 2 - ((x1 - x0) / 2) * moc(Math.cos(a), 0.7), (y0 + y1) / 2 - ((y1 - y0) / 2) * moc(Math.sin(a), 0.7)]; };
	const [x, y] = bod(f), [x2, y2] = bod(f + 0.012);
	return { x: strana * x, y, z: -0.12, smer: Math.atan2(strana * (x2 - x), y2 - y), teple: 1 - najezd(x, x0 + 0.25 * (x1 - x0), x1 - 0.15 * (x1 - x0)) };
}
export const VODNICH = 18, NAD = 12, VEDENI = 7, ZARENI = 6, PAR = 90, BUBLIN = 110;
/** Šipky ve vodě: teplejší voda stoupá uprostřed, chladnější klesá u stěn. */
export const voda = (k, cas) => okruh(zlomek(Math.floor(k / 2) / (VODNICH / 2) + cas * 0.13), k % 2 ? 1 : -1, 0.3, 1.68, DNO + 0.2, HLADINA - 0.2);
/** Šipky ve dně: teplo prochází z plotýnky dnem do vody. */
export const vedeni = (k, cas) => { const f = zlomek(cas * 0.7 + nahoda(k, 31)); return { x: (k - 3) * 0.56, y: -0.15 + f * 0.6, z: 0.12, smer: 0, vel: kraje(f) }; };
export const OTVOR_UHEL = 1.8 * Math.PI; // otvor v poklici: vzadu vlevo
const OTVOR = { x: -1.06 * Math.cos(OTVOR_UHEL), z: 1.06 * Math.sin(OTVOR_UHEL) };
/** Ohřátý vzduch nad vodou. Bez poklice odchází ven, s poklicí obíhá pod ní. */
export function nad(v, k, cas) {
	if (v === 'poklice') return { ...okruh(zlomek(Math.floor(k / 2) / (NAD / 2) + cas * 0.16), k % 2 ? 1 : -1, 0.35, 1.6, HLADINA + 0.2, 2.5), vel: 1 };
	const f = zlomek(cas * 0.32 + (k * 5) / NAD), sloupec = [-1.3, 1.3, -0.45, 0.45][k % 4], w = 0.09 * Math.sin(f * 7 + k);
	return { x: sloupec + w, y: HLADINA + 0.1 + f * 1.95, z: -0.15, smer: 0.2 * Math.cos(f * 7 + k), vel: kraje(f) };
}
/** Otvorem v poklici projde jen málo ohřátého vzduchu a páry. */
export const otvorem = (k, cas) => { const f = zlomek(cas * 0.32 + k / 3); return { x: OTVOR.x + 0.05 * Math.sin(f * 7), y: 2.72 + f * 0.95, z: OTVOR.z, smer: 0, vel: kraje(f) }; };
export function para(v, k, cas) {
	const w = 0.16 * (nahoda(k, 41) - 0.5), h = 0.16 * (nahoda(k, 42) - 0.5);
	if (v === 'poklice') {
		if (k % 9 === 0) { const f = zlomek(cas * 0.3 + nahoda(k, 43)); return { x: OTVOR.x + w, y: 2.72 + f * 0.95, z: OTVOR.z + h, vel: kraje(f) }; }
		const o = okruh(zlomek(nahoda(k, 43) + cas * 0.1), k % 2 ? 1 : -1, 0.12 + 0.6 * nahoda(k, 44), 1.72, HLADINA + 0.1, 2.52);
		return { x: o.x, y: o.y, z: -0.1 - 1.2 * nahoda(k, 45) * (1 - Math.abs(o.x) / 1.9), vel: 1 };
	}
	const f = zlomek(cas * 0.28 + nahoda(k, 43)), a = -Math.PI * nahoda(k, 46), q = 1.75 * Math.sqrt(nahoda(k, 47));
	return { x: q * Math.cos(a) + 0.08 * Math.sin(f * 9 + k), y: HLADINA + 0.05 + f * 2, z: q * Math.sin(a) - 0.05, vel: kraje(f) };
}
/** Záření do kuchyně: vlnky od okraje plotýnky do stran, s poklicí i bez ní stejné. */
export const zareni = (k, cas) => { const f = zlomek(cas * 0.4 + Math.floor(k / 2) / 3), s = k % 2 ? 1 : -1; return { x: s * (2.42 + f * 0.75), y: 0.12 + f * 0.35, z: 0, strana: s, vel: kraje(f) }; };
export function bublina(k, cas, sila) {
	const a = nahoda(k, 1) * 2 * Math.PI, q = 1.78 * Math.sqrt(nahoda(k, 2)), r = 0.045 + 0.05 * nahoda(k, 3);
	const dole = DNO + 0.12 + nahoda(k, 4) * 0.8, doba = (HLADINA - r - dole) / 0.8 + 0.35, t = zlomek(cas / doba + nahoda(k, 5)) * doba;
	return { x: q * Math.cos(a), z: q * Math.sin(a), y: dole + Math.max(0, t - 0.35) * 0.8, r: r * najezd(t, 0, 0.35) * najezd(sila, nahoda(k, 6) * 0.8, nahoda(k, 6) * 0.8 + 0.2) };
}

// ── kroky: odkud kam v čase pokusu, za kolik sekund a co z děje ukázat ─────
export const KROKY = [
	{ od: 0, do: 3, trva: 4, ukaz: ['vedeni'] },
	{ od: 2, do: 6, trva: 5, ukaz: ['voda'] },
	{ od: 4.5, do: 8.5, trva: 5, ukaz: ['nad'] },
	{ od: 3, do: 5.5, trva: 5, ukaz: ['nad'] },
	{ od: 5, do: 9.6, trva: 7, ukaz: ['vedeni', 'voda', 'nad'] },
	{ od: 2, do: 5, trva: 5, ukaz: ['zareni'] },
];
