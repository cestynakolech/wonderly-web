// Těleso v kapalině: rozměry, děj a síly. Jen výpočty, bez three.js. Osa y míří nahoru, 0 = dno nádoby.
const mez = (x, a, b) => Math.min(b, Math.max(a, x));
const plynule = (t) => (1 - Math.cos(Math.PI * mez(t, 0, 1))) / 2;
/** Poloha podle tabulky [fáze, hodnota]; mezi řádky plynule. */
export const draha = (tab, f) => { let i = 1; while (i < tab.length - 1 && f > tab[i][0]) i++; const [a, b] = [tab[i - 1], tab[i]]; return a[1] + (b[1] - a[1]) * plynule((f - a[0]) / (b[0] - a[0])); };
/** Kořen rostoucí funkce. */
const koren = (g, a, b) => { for (let i = 0; i < 44; i++) { const c = (a + b) / 2; if (g(c) < 0) a = c; else b = c; } return (a + b) / 2; };

/** Hustoty v kg/m³. Slaná voda má stejnou hodnotu jako v simulaci na stránce Archimédův zákon. */
export const HUSTOTA = { voda: 1000, slana: 1200, drevo: 700, stejny: 1000, hlinik: 2700 };

// ── 1. těleso na siloměru: čísla z výkladu, 70 N na vzduchu, 40 N ve vodě, 7 kg, 3 kg vytlačené vody ──
export const T = {
	cas: 24, x: 0.8, z: 0.6, h: 1,                      // polovina šířky a hloubky tělesa, výška
	nx: 1.75, nz: 1.35, okraj: 3.55, H0: 2.7,           // vnitřek nádoby, její okraj a hladina bez tělesa
	Fg: 70, vztlakVody: 30, sila: 0.025, tlak: 0.3,     // N, N při celém ponoření, délka šipky na 1 N, délka na jednotku hloubky ve vodě
	pruzina: 0.0085, provazek: 0.3,                     // o kolik se siloměr natáhne na 1 N, délka provázku
	draha: [[0, 3], [0.05, 3], [0.38, 1.65], [0.56, 1.65], [0.74, 0.85], [0.82, 0.85], [0.99, 3], [1, 3]],
};
export const T_KROKY = { vzduch: 0.045, zpola: 0.215, cele: 0.38, vztlak: 0.47, vytlacena: 0.56, hloub: 0.76 };
export function silomer(f, v) {
	const S = 4 * T.x * T.z, A = 4 * T.nx * T.nz, r = HUSTOTA[v] / 1000, y = draha(T.draha, f);
	const d = mez((T.H0 - y) / (1 - S / A), 0, T.h), H = T.H0 + (S * d) / A; // hladina stoupne přesně o vytlačený objem
	const Fvz = T.vztlakVody * r * (d / T.h), F = T.Fg - Fvz;
	return { y, d, H, r, Fvz, F, teziste: y + T.h / 2, tezisteVody: y + d / 2, cele: d > T.h - 1e-9 };
}

// ── 2. tři stejně velké kvádry, puštěné pod hladinou ──
// Kvádry jsou ploché: krychle ze dřeva by ve vodě neplavala vodorovně, převrátila by se.
export const P = {
	cas: 21, a: 0.67, h: 0.9, x: { drevo: -2, stejny: 0, hlinik: 2 },  // polovina strany, výška, místa
	nx: 3.1, nz: 1.12, okraj: 3.5, H0: 2.6, start: 1.05,
	sila: 0.5,                                                        // délka šipky, kterou má tíha stejně velkého kvádru vody
	drzak: { r: 0.03, delka: 2.1, rd: 0.16, hd: 0.07, nahore: 3.7 },  // tyčka s přísavkou
	pustit: 0.14, klid: 0.6, dolu: 0.68, nabrat: 0.76, zpet: 0.94,
};
export const KVADRY = Object.keys(P.x);
const S2 = 4 * P.a * P.a, A2 = 4 * P.nx * P.nz;
const ponor = (y, H) => mez(H - y, 0, P.h);
const objemDrzaku = (y, H) => { const D = P.drzak, d = mez(H - y, 0, D.hd), t = mez(H - y - D.hd, 0, D.delka); return Math.PI * (D.rd ** 2 * d + D.r ** 2 * t); };
/** Hladina: voda + ponořené části kvádrů a držáků. */
const hladina2 = (y, dr) => koren((H) => A2 * (H - P.H0) - y.reduce((s, q, i) => s + S2 * ponor(q, H) + objemDrzaku(dr[i], H), 0), P.H0 - 0.01, P.H0 + 0.8);
const drzakPoPusteni = (f) => P.start + P.h + (P.drzak.nahore - P.start - P.h) * plynule((f - P.pustit) / 0.06);
const pameti = {};
/** Pohyb po puštění: zrychluje rozdíl vztlakové a tíhové síly, brzdí odpor vody. */
function pohyb(v) {
	if (pameti[v]) return pameti[v];
	const r = HUSTOTA[v] / 1000, N = 2400, dt = ((P.klid - P.pustit) * P.cas) / N, y = KVADRY.map(() => P.start), w = [0, 0, 0], out = [[...y]];
	for (let k = 1; k <= N; k++) {
		const f = P.pustit + ((P.klid - P.pustit) * k) / N, H = hladina2(y, y.map(() => drzakPoPusteni(f)));
		KVADRY.forEach((id, i) => {
			const ro = HUSTOTA[id] / 1000, s = ponor(y[i], H) / P.h, a = (1.9 * (r * s - ro) - (s > 0 ? 0.9 * w[i] + 1.1 * w[i] * Math.abs(w[i]) : 0)) / (ro + 0.5 * r * s);
			w[i] += a * dt; y[i] += w[i] * dt;
			if (y[i] < 0) { y[i] = 0; w[i] = 0; }
		});
		out.push([...y]);
	}
	// klid: plovoucí kvádr je ponořený přesně podle poměru hustot
	const konec = (y0) => { let z = [...y0]; for (let k = 0; k < 60; k++) { const H = hladina2(z, z.map(() => P.drzak.nahore)); z = z.map((q, i) => { const p = HUSTOTA[KVADRY[i]] / HUSTOTA[v]; return p < 1 ? H - p * P.h : q; }); } return z; };
	const cil = konec(y), od = Math.round(N * 0.8); // zbytek kolébání se v poslední pětině vytratí
	for (let k = od; k <= N; k++) { const t = plynule((k - od) / (N - od)); out[k] = out[k].map((q, i) => q + (cil[i] - q) * t); }
	return (pameti[v] = out);
}
export function plovani(f, v) {
	const r = HUSTOTA[v] / 1000; let y, dr, drzi = true;
	const M = f > P.pustit ? pohyb(v) : null, konec = M?.[M.length - 1];
	if (f <= P.pustit || f >= P.zpet) y = KVADRY.map(() => P.start);
	else if (f < P.klid) { const q = ((f - P.pustit) / (P.klid - P.pustit)) * (M.length - 1), i = Math.min(M.length - 2, Math.floor(q)); y = M[i].map((a, k) => a + (M[i + 1][k] - a) * (q - i)); }
	else y = konec.map((a) => a + (P.start - a) * plynule((f - P.nabrat) / (P.zpet - P.nabrat)));
	if (f > P.pustit && f < P.nabrat) { drzi = false; dr = y.map((q) => (f < P.klid ? drzakPoPusteni(f) : P.drzak.nahore + (q + P.h - P.drzak.nahore) * plynule((f - P.dolu) / (P.nabrat - P.dolu)))); }
	else dr = y.map((q) => q + P.h);
	const H = hladina2(y, dr);
	return { H, r, drzi, drzaky: dr, kvadry: KVADRY.map((id, i) => { const d = ponor(y[i], H); return { id, y: y[i], d, Fg: HUSTOTA[id] / 1000, Fvz: (r * d) / P.h, teziste: y[i] + P.h / 2, tezisteVody: y[i] + d / 2 }; }) };
}

// ── 3. odměrný válec: čísla ze simulace na stránce Objem, 120 ml vody a kámen 40 cm³ ──
export const O = { cas: 22, R: 1, sklo: 0.06, ml: 0.02, rozsah: 250, dilek: 10, okraj: 5.5, V1: 120, kamen: 40, oko: { x: -3.1, posun: { zprima: 0, shora: 1.5, zdola: -1.5 } },
	draha: [[0, 3.9], [0.08, 3.9], [0.4, 1.45], [0.76, 1.45], [0.98, 3.9], [1, 3.9]] };
const ML = Math.PI * O.R ** 2 * O.ml; // objem jednoho mililitru v jednotkách modelu
/** Kámen: hrbolatý tvar (body a trojúhelníky), zvětšený tak, aby měl přesně 40 cm³. */
export const KAMEN = (() => {
	const N = 28, L = 18, b = [], t = [], bod = (u, w) => { const [x, y, z] = [Math.sin(w) * Math.cos(u), Math.cos(w), Math.sin(w) * Math.sin(u)], q = 1 + 0.07 * Math.sin(2.3 * x + 4 * y + 1) + 0.06 * Math.sin(5 * z - 2 * x) + 0.04 * Math.cos(6 * y + 3 * z); return [x * q * 0.86, y * q, z * q * 0.8]; };
	b.push(bod(0, 0)); for (let i = 1; i < L; i++) for (let k = 0; k < N; k++) b.push(bod((k * 2 * Math.PI) / N, (i * Math.PI) / L)); b.push(bod(0, Math.PI));
	const c = (i, k) => 1 + (i - 1) * N + (k % N), dno = b.length - 1;
	for (let k = 0; k < N; k++) { t.push([0, c(1, k + 1), c(1, k)]); for (let i = 1; i < L - 1; i++) t.push([c(i, k), c(i, k + 1), c(i + 1, k)], [c(i, k + 1), c(i + 1, k + 1), c(i + 1, k)]); t.push([dno, c(L - 1, k), c(L - 1, k + 1)]); }
	const m = Math.cbrt((O.kamen * ML) / objemPod({ b, t }, 9)); for (const p of b) for (let i = 0; i < 3; i++) p[i] *= m;
	return { b, t };
})();
/** Objem části tělesa pod výškou h: trojúhelníky oříznuté rovinou, počítané k bodu v té rovině (řez tak nepřidá nic). */
export function objemPod({ b, t }, h) {
	let V = 0;
	for (const tr of t) {
		const p = tr.map((i) => b[i]), q = [];
		for (let i = 0; i < 3; i++) { const a = p[i], c = p[(i + 1) % 3]; if (a[1] <= h) q.push(a); if ((a[1] < h) !== (c[1] < h)) { const s = (h - a[1]) / (c[1] - a[1]); q.push(a.map((x, j) => x + (c[j] - x) * s)); } }
		for (let i = 1; i < q.length - 1; i++) { const [A, B, C] = [q[0], q[i], q[i + 1]].map(([x, y, z]) => [x, y - h, z]); V += A[0] * (B[1] * C[2] - B[2] * C[1]) - A[1] * (B[0] * C[2] - B[2] * C[0]) + A[2] * (B[0] * C[1] - B[1] * C[0]); }
	}
	return Math.abs(V) / 6;
}
export function valec(f, v) {
	const y = draha(O.draha, f), cele = O.V1 + O.kamen, vrch = Math.max(...KAMEN.b.map((p) => p[1])), dno = Math.min(...KAMEN.b.map((p) => p[1]));
	let ml = O.V1;
	if (y + vrch <= cele * O.ml) ml = cele; else if (y + dno < O.V1 * O.ml + 0.8) ml = koren((m) => m - O.V1 - objemPod(KAMEN, m * O.ml - y) / ML, O.V1, cele);
	const H = ml * O.ml, oko = [O.oko.x, H + O.oko.posun[v]];
	return { y, ml, H, cele: ml === cele, oko, cteni: H + ((oko[1] - H) * O.R) / -O.oko.x }; // kde pohled na střed hladiny protne stupnici
}
