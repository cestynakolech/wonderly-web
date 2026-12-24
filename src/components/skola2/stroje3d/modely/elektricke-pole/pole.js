// Elektrické pole: výpočet směru a síly, siločáry a dráha malého náboje. Bez three.js.
// Bodové náboje: E = součet q · r / r³ (Coulombův zákon, konstanta 1). Mezi deskami stálé pole od + k −.
export const R = 0.5, RN = 0.2;          // poloměr kuličky a malého náboje
export const ODPUD = 1.0, PRITAH = 1.5;  // jak blízko ke středu kuličky smí malý náboj, když ho odpuzuje a když ho přitahuje
export const D = 1.9;                    // dvojice: kuličky jsou v x = −D a x = D
export const DESKA = { x: 1.3, pul: 2.4, hloubka: 2.1, tl: 0.26, roztec: [0.6, 0.45] };
// meritko = délka šipky síly při E = 1; mez = kam až smí malý náboj; start = výchozí místa pro kladný a záporný náboj
const U = Math.PI / 8, C = Math.cos(U), S = Math.sin(U);
export const POLE = {
	kladna: { naboje: [[0, 0, 0, 1]], meritko: 1.75, dal: 2.6, konecCar: 2.8, start: { 1: [C * ODPUD, S * ODPUD, 0], '-1': [C * 2.6, S * 2.6, 0] } },
	zaporna: { naboje: [[0, 0, 0, -1]], meritko: 1.75, dal: 2.6, konecCar: 2.8, start: { 1: [C * 2.6, S * 2.6, 0], '-1': [C * ODPUD, S * ODPUD, 0] } },
	dve: { naboje: [[-D, 0, 0, 1], [D, 0, 0, -1]], meritko: 1.25, mez: [3.5, 2.2], mezCar: [3.6, 2.5], start: { 1: [-D + 0.53, 0.848, 0], '-1': [D - 0.53, 0.848, 0] } },
	desky: { deska: 0.5, meritko: 1, start: { 1: [-1.06, 0.3, 0.2], '-1': [1.06, 0.3, 0.2] } },
};
const delka = (v) => Math.hypot(v[0], v[1], v[2]);
export function E(id, p) {
	const P = POLE[id]; if (P.deska) return [P.deska, 0, 0];
	const e = [0, 0, 0];
	for (const [x, y, z, q] of P.naboje) { const d = [p[0] - x, p[1] - y, p[2] - z], r = delka(d), k = q / (r * r * r); for (let i = 0; i < 3; i++) e[i] += k * d[i]; }
	return e;
}
export const smer = (id, p) => { const e = E(id, p), d = delka(e); return e.map((x) => x / d); };
/** Síla na malý náboj se znaménkem z: na kladný po směru pole, na záporný proti němu. */
export const sila = (id, p, z) => E(id, p).map((x) => x * z);

/** Jeden krok po siločáře (Runge–Kutta 4. řádu); s < 0 = proti směru pole. */
export function posun(id, p, s) {
	const plus = (a, v, k) => a.map((x, i) => x + v[i] * k);
	const a = smer(id, p), b = smer(id, plus(p, a, s / 2)), c = smer(id, plus(p, b, s / 2)), d = smer(id, plus(p, c, s));
	return p.map((x, i) => x + (s * (a[i] + 2 * b[i] + 2 * c[i] + d[i])) / 6);
}

// ── siločáry ──────────────────────────────────────────────────────────────
/** Siločáry jednoho obrázku: { body, vRovine }, vždy po směru pole. */
export function silocary(id) {
	const P = POLE[id], cary = [];
	if (P.deska) {
		for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) cary.push({ body: [[-DESKA.x, i * DESKA.roztec[0], j * DESKA.roztec[1]], [DESKA.x, i * DESKA.roztec[0], j * DESKA.roztec[1]]], vRovine: j === 0 });
		return cary;
	}
	if (id !== 'dve') { // osm v rovině, po šesti šikmo dopředu a dozadu, dvě v ose pohledu
		const smery = [];
		for (let i = 0; i < 8; i++) smery.push([Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4), 0]);
		for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) { const u = (i * Math.PI) / 3 + Math.PI / 6; smery.push([Math.cos(u) * Math.SQRT1_2, Math.sin(u) * Math.SQRT1_2, s * Math.SQRT1_2]); } smery.push([0, 0, s]); }
		for (const v of smery) { const b = [v.map((x) => x * R), v.map((x) => x * P.konecCar)]; if (id === 'zaporna') b.reverse(); cary.push({ body: b, vRovine: v[2] === 0 }); }
		return cary;
	}
	// dvojice: z kladné kuličky ve čtyřech prstencích po stejných dílech prostorového úhlu a po jedné v ose
	const [mx, mr] = P.mezCar, H = 0.03, zrcadlo = (b) => [...b].reverse().map(([x, y, z]) => [-x, y, z]);
	const vysli = (v) => {
		let p = [-D + v[0] * R, v[1] * R, v[2] * R]; const b = [p];
		for (let i = 0; i < 600; i++) { p = posun(id, p, H); if (Math.abs(p[0]) > mx || Math.hypot(p[1], p[2]) > mr) return { b, cela: false }; if (delka([p[0] - D, p[1], p[2]]) < R) { b.push(p); return { b, cela: true }; } b.push(p); }
		throw new Error('siločára bez konce');
	};
	const pridej = (v, vRovine) => { const { b, cela } = vysli(v); cary.push({ body: b, vRovine }); if (!cela) cary.push({ body: zrcadlo(b), vRovine }); };
	pridej([1, 0, 0], true); pridej([-1, 0, 0], true);
	for (const c of [0.75, 0.25, -0.25, -0.75]) for (let k = 0; k < 6; k++) { const u = (k * Math.PI) / 3, s = Math.sqrt(1 - c * c); pridej([c, s * Math.cos(u), k % 3 ? s * Math.sin(u) : 0], k % 3 === 0); }
	return cary;
}

// ── malý náboj ────────────────────────────────────────────────────────────
const blizko = (q, z) => (q * z > 0 ? ODPUD : PRITAH);
const mezeDesky = (z) => { const k = DESKA.x - RN - POLE.desky.deska - 0.04, s = DESKA.x - RN - 0.04; return z > 0 ? [-s, k] : [-k, s]; };
/** Je v tomto místě malý náboj v kreslené oblasti a dost daleko od těles? */
export function smi(id, p, z, o = 1e-6) {
	const P = POLE[id];
	if (P.deska) { const [a, b] = mezeDesky(z); return p[0] >= a - o && p[0] <= b + o; }
	if (P.dal && delka(p) > P.dal + o) return false;
	if (P.mez && (Math.abs(p[0]) > P.mez[0] + o || Math.hypot(p[1], p[2]) > P.mez[1] + o)) return false;
	return P.naboje.every(([x, y, zz, q]) => delka([p[0] - x, p[1] - y, p[2] - zz]) >= blizko(q, z) - o);
}
/** Nejbližší dovolené místo k tomu, kam žák klepl. */
export function dovol(id, p, z) {
	const P = POLE[id], mez = (x, a, b) => Math.min(b, Math.max(a, x)); p = [...p];
	if (P.deska) { const [a, b] = mezeDesky(z), [k, l] = DESKA.roztec; return [mez(p[0], a, b), mez(p[1], -2 * k, 2 * k), mez(p[2], -2 * l, 2 * l)]; }
	if (P.dal) { const d = delka(p); if (d > P.dal) p = p.map((x) => (x * P.dal) / d); }
	if (P.mez) { p[0] = mez(p[0], -P.mez[0], P.mez[0]); const d = Math.hypot(p[1], p[2]); if (d > P.mez[1]) { p[1] *= P.mez[1] / d; p[2] *= P.mez[1] / d; } }
	for (const [x, y, zz, q] of P.naboje) { const v = [p[0] - x, p[1] - y, p[2] - zz], d = delka(v), m = blizko(q, z); if (d < m) { const s = d < 1e-6 ? [C, S, 0] : v.map((w) => w / d); p = [x + s[0] * m, y + s[1] * m, zz + s[2] * m]; } }
	return p;
}
const KROK = 0.03, NEJMIN = 0.3;
/** Dráha malého náboje po celé siločáře, směrem, kam ho síla tlačí: { body, t0 }, t0 = kde na dráze leží místo p. */
export function draha(id, p, z) {
	for (let i = 0; ; i++) { const d = usek(id, p, z); if ((d.body.length - 1) * KROK >= NEJMIN || i > 20) return d; p = p.map((x) => x * 0.93); } // v rohu oblasti by se náboj nepohnul
}
function usek(id, p, z) {
	p = dovol(id, p, z); const dal = [p], zpet = [];
	for (let i = 0; i < 400; i++) { const q = posun(id, dal[dal.length - 1], KROK * z); if (!smi(id, q, z)) break; dal.push(q); }
	for (let i = 0, a = p; i < 400; i++) { a = posun(id, a, -KROK * z); if (!smi(id, a, z)) break; zpet.unshift(a); }
	const body = [...zpet, ...dal]; return { body, t0: zpet.length / Math.max(1, body.length - 1) };
}
/** Místo na dráze, t od 0 do 1. */
export function naDraze(b, t) { const x = Math.min(1, Math.max(0, t)) * (b.length - 1), i = Math.min(b.length - 2, Math.floor(x)), k = x - i; return i < 0 ? b[0] : b[i].map((v, j) => v + (b[i + 1][j] - v) * k); }

/** Fáze, ve které je náboj na dráze v místě t. */
export const fazeMista = (t) => (t > 0 ? 0.07 + 0.75 * t : 0);
/** Děj podle fáze: stojí, jede po dráze, stojí, zmizí a objeví se na začátku. */
export function dej(f) {
	const t = f < 0.07 ? 0 : f < 0.82 ? (f - 0.07) / 0.75 : f < 0.95 ? 1 : 0;
	return { t, velikost: f < 0.9 ? 1 : f < 0.95 ? (0.95 - f) / 0.05 : (f - 0.95) / 0.05 };
}
