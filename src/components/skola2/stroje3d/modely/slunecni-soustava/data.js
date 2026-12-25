// Sluneční soustava: čísla, dráhy a rozvržení scény. Jen výpočty, bez three.js.
// a = střední vzdálenost od Slunce (AU) a T = doba oběhu (roky): stejné hodnoty jako simulace na stránce.
// D = průměr (tisíce km), e = výstřednost elipsy, w = směr přísluní (stupně), M0 = kde planeta začíná (stupně od přísluní).
// A = poloměr dráhy v přehledu (stlačený, není v měřítku), r = velikost v přehledu (také není v měřítku).
export const TAU = Math.PI * 2, STUPEN = Math.PI / 180;

export const PLANETY = [
	{ id: 'merkur', a: 0.39, T: 0.24, D: 4.9, e: 0.206, w: 77, M0: 130, A: 1.7, r: 0.16 },
	{ id: 'venuse', a: 0.72, T: 0.62, D: 12.1, e: 0.007, w: 131, M0: 200, A: 2.5, r: 0.22 },
	{ id: 'zeme', a: 1, T: 1, D: 12.7, e: 0.017, w: 103, M0: 300, A: 3.2, r: 0.22 },
	{ id: 'mars', a: 1.52, T: 1.88, D: 6.8, e: 0.093, w: 336, M0: 160, A: 4.1, r: 0.19 },
	{ id: 'jupiter', a: 5.2, T: 11.86, D: 139.8, e: 0.048, w: 15, M0: 5, A: 5.85, r: 0.4 },
	{ id: 'saturn', a: 9.58, T: 29.5, D: 116.5, e: 0.054, w: 93, M0: 75, A: 7.25, r: 0.23 },
	{ id: 'uran', a: 19.2, T: 84, D: 50.7, e: 0.047, w: 171, M0: 50, A: 8.78, r: 0.26 },
	{ id: 'neptun', a: 30.1, T: 165, D: 49.2, e: 0.009, w: 44, M0: 280, A: 10.05, r: 0.27 },
];
export const KAMENNE = ['merkur', 'venuse', 'zeme', 'mars'], PLYNNE = ['jupiter', 'saturn', 'uran', 'neptun'];
export const PRSTENCE = { saturn: [1.24, 2.27], uran: [1.62, 1.7] }; // v poloměrech planety
export const SLUNCE_D = 1392; // tisíce km
export const planeta = (id) => PLANETY.find((p) => p.id === id);
export const PAS = { od: 2.2, do: 3.2, A0: 4.74, A1: 5.1, pocet: 420 }; // hlavní pás planetek v AU a v přehledu

/** Keplerova rovnice M = E − e·sin E. */
export function vystredna(M, e) {
	let E = M;
	for (let i = 0; i < 8; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
	return E;
}
/** Místo na dráze v čase t (roky): elipsa s poloosou 1, Slunce v ohnisku. Shora proti směru hodin. Vrací [x, z, vzdálenost]. */
export function naDraze(p, t) {
	const M = ((t / p.T) * 360 + p.M0) * STUPEN, E = vystredna(M % TAU, p.e);
	const x = Math.cos(E) - p.e, y = Math.sqrt(1 - p.e * p.e) * Math.sin(E), c = Math.cos(p.w * STUPEN), s = Math.sin(p.w * STUPEN);
	return [x * c - y * s, -(x * s + y * c), Math.hypot(x, y)];
}
/** Bod elipsy pro excentrickou anomálii E (na kreslení dráhy, přísluní E = 0, odsluní E = π). */
export function bodDrahy(p, E) {
	const x = Math.cos(E) - p.e, y = Math.sqrt(1 - p.e * p.e) * Math.sin(E), c = Math.cos(p.w * STUPEN), s = Math.sin(p.w * STUPEN);
	return [x * c - y * s, -(x * s + y * c)];
}

// ── rozvržení scény ───────────────────────────────────────────────────────
// Kamera se skoro nehýbe, mění se poloha a velikost těles. Díky tomu je přechod plynulý a nic neskáče.
export const ZVETSENI = 2;                 // krok s elipsou: přehled dvakrát větší
export const NA_AU = 10.1 / 30.1;          // skutečné poměry vzdáleností
const NA_PRUMER = 2.4 / 139.8;             // skutečné poměry velikostí: Jupiter má poloměr 2,4
const U_SLUNCE = 7.1 / (SLUNCE_D / 2) / 2; // totéž, ale zmenšené tak, aby se vešlo celé Slunce
const VEL = { merkur: [-6, 3.6], venuse: [-2, 3.6], zeme: [2, 3.6], mars: [6, 3.6], jupiter: [-7.4, -1.5], saturn: [0.1, -1.5], uran: [6, -1.5], neptun: [8.7, -1.5] };
const VEL_S = { merkur: [3.3, 2], venuse: [5.2, 2], zeme: [7.1, 2], mars: [9, 2], jupiter: [3.4, -1.2], saturn: [6, -1.2], uran: [8.4, -1.2], neptun: [9.7, -1.2] };
const BLIZ_R = { merkur: 1.6, venuse: 1.6, zeme: 1.6, mars: 1.6, jupiter: 1.7, saturn: 1.08, uran: 1.35, neptun: 1.7 };
const SLOUPCE = [-7.6, -2.55, 2.55, 7.6];
/** Výška řad v pohledu Zblízka: na telefonu jsou planety o něco menší, aby je nekryla tlačítka v rohu. */
export const rada = (uzke) => (uzke ? 3.1 : 3);

/** Kde těleso je a jak je velké: { p: [x, y, z], r }. */
export function misto(id, rozvrzeni, t, uzke = false) {
	const q = planeta(id);
	if (rozvrzeni === 'obeh' || rozvrzeni === 'elipsa' || rozvrzeni === 'dalky') {
		const blizko = KAMENNE.includes(id), k = rozvrzeni === 'elipsa' ? ZVETSENI : 1;
		if (!q) return { p: [0, 0, 0], r: rozvrzeni === 'dalky' ? 0.085 : 0.7 * (k > 1 ? 1.35 : 1) };
		const [x, z] = naDraze(q, t), R = poloosa(id, rozvrzeni);
		return { p: [x * R, 0, z * R], r: rozvrzeni === 'dalky' ? (blizko ? 0.04 : { jupiter: 0.42, saturn: 0.3, uran: 0.32, neptun: 0.32 }[id]) : q.r * (k > 1 ? 1.5 : 1) };
	}
	if (rozvrzeni === 'zblizka') {
		if (!q) return { p: [-30, 0, 0], r: 1 };
		const i = PLANETY.indexOf(q);
		return { p: [SLOUPCE[i % 4], rada(uzke) * (i < 4 ? 1 : -1), 0], r: BLIZ_R[id] * (uzke ? 0.84 : 1) };
	}
	const cele = rozvrzeni === 'slunce', k = cele ? U_SLUNCE * 2 : NA_PRUMER;
	if (!q) return cele ? { p: [-5.2, 0, 0], r: (SLUNCE_D / 2) * k } : { p: [-10.1 - (SLUNCE_D / 2) * k, 0, 0], r: (SLUNCE_D / 2) * k };
	return { p: [...(cele ? VEL_S : VEL)[id], 0], r: (q.D / 2) * k };
}
/** Hlavní poloosa dráhy ve scéně. */
export function poloosa(id, rozvrzeni) {
	const q = planeta(id);
	return rozvrzeni === 'dalky' ? q.a * NA_AU : q.A * (rozvrzeni === 'elipsa' ? ZVETSENI : 1);
}
export const sDrahami = (r) => r === 'obeh' || r === 'elipsa' || r === 'dalky';
export const zaber = (r, uzke) => (sDrahami(r) ? (uzke ? [[-10.8, -11.2, -0.1], [10.8, 7.6, 0.1]] : [[-8.4, -0.5, -10.4], [8.4, 0.5, 10.7]])
	: r === 'zblizka' ? [[-10.1, -rada(uzke) - 2.7, -0.5], [10.1, rada(uzke) + 3.3, 0.5]]
	: r === 'slunce' ? [[-12.5, -7.3, -0.5], [11, 7.3, 0.5]] : [[-10.9, -4.7, -0.5], [10.3, 5, 0.5]]);

/** Uplynulý čas slovy: celé roky a měsíce. */
export function casSlovy(t) {
	const m = Math.floor(t * 12 + 1e-6), r = Math.floor(m / 12), z = m % 12;
	const roky = r === 1 ? '1 rok' : r < 5 && r > 0 ? `${r} roky` : `${r} let`, mesice = z === 1 ? '1 měsíc' : z > 1 && z < 5 ? `${z} měsíce` : `${z} měsíců`;
	return !r ? mesice : z ? `${roky} a ${mesice}` : roky;
}
