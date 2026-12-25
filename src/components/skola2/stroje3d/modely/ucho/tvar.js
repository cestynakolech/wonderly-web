// Ucho: rozměry a tvary, jen výpočty bez three.js. Pravé ucho zepředu: x = zvenku dovnitř, y = nahoru, z = k divákovi (dopředu).
// Kůstky a hlemýžď jsou proti boltci zvětšené, pořadí a spojení dílů je skutečné.
export const TAU = Math.PI * 2;
const plynule = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };

// ── řetěz bubínek, kladívko, kovadlinka, třmínek, okénko ──
export const OSA = [0.55, 1.6];                 // kladívko a kovadlinka se kývou kolem společné osy (rovnoběžné se z)
export const BUBINEK = { r: 0.97, hloubka: 0.35 }; // kužel, vrchol (0, 0) míří dovnitř, okraj drží zvukovod
export const bubinekX = (r) => -BUBINEK.hloubka * (r / BUBINEK.r) ** 1.2;
export const bubinekW = (r) => (1 - r / OSA[1]) * (1 - plynule((r - 0.6) / (BUBINEK.r - 0.6))); // podíl výchylky středu: uvnitř jde blána s rukojetí, okraj stojí
export const KLOUB = [0.84, 0.45];              // dotyk kovadlinky a třmínku
export const OKENKO = { x: 2, y: 0.45, r: 0.37, deska: 0.25 };
export const okenkoW = (r) => 1 - plynule((r - OKENKO.deska - 0.01) / (OKENKO.r - OKENKO.deska - 0.01));

/** Kůstky jako řady koulí [x, y, z, poloměr]; z nich se staví tvar i zkouší průniky. */
export const KLADIVKO = {
	rukojet: [[0.05, -0.02, 0, 0.075], [bubinekX(0.33) + 0.05, 0.33, 0, 0.075], [bubinekX(0.64) + 0.055, 0.64, 0, 0.085], [0.02, 1.0, 0, 0.1], [0.17, 1.34, 0, 0.13], [0.27, 1.6, 0, 0.17]],
	hlava: { stred: [0.27, 1.68, 0], polomery: [0.27, 0.32, 0.27] },
};
export const KOVADLINKA = {
	telo: { stred: [0.83, 1.66, 0], polomery: [0.285, 0.27, 0.25] },
	dlouhy: [[0.9, 1.56, 0, 0.17], [0.96, 1.2, 0, 0.115], [0.93, 0.85, 0, 0.09], [0.82, 0.58, 0, 0.08], [0.75, 0.45, 0, 0.09]],
	kratky: [[0.95, 1.7, -0.02, 0.17], [1.2, 1.74, -0.12, 0.11], [1.45, 1.74, -0.24, 0.06]],
};
export const TRMINEK = {
	hlavicka: [[0.93, 0.45, 0, 0.09], [1.03, 0.45, 0, 0.08], [1.14, 0.45, 0, 0.075]],
	ramena: [1, -1].map((s) => [[1.12, 0.45, 0, 0.055], [1.24, 0.45 + s * 0.17, 0, 0.055], [1.5, 0.45 + s * 0.27, 0, 0.05], [1.78, 0.45 + s * 0.24, 0, 0.05], [1.93, 0.45 + s * 0.19, 0, 0.055]]),
	deska: { x0: 1.92, x1: 1.995, r: OKENKO.deska },
};

// ── zvukovod a boltec ──
export const VCHOD = -3.2;
export const ZVUKOVOD = [[VCHOD, 0.82], [-1.2, 0.8], [-0.7, 0.88], [-0.42, 1.0], [-0.27, 1.0], [-0.27, 1.17], [-0.6, 1.17], [-1.2, 0.99], [VCHOD, 1.0]];
const OKRAJ = [1.35, 2.0, 3.15, 3.2, 2.5, 2.25, 2.7, 1.8]; // vzdálenost okraje boltce od středu zvukovodu po 45°, 0 = dopředu, 90° = nahoru
export function okraj(f) {
	const k = ((((f / TAU) % 1) + 1) % 1) * 8, i = Math.floor(k), u = k - i, p = (j) => OKRAJ[(i + j + 8) % 8];
	return 0.5 * (2 * p(0) + (p(1) - p(-1)) * u + (2 * p(-1) - 5 * p(0) + 4 * p(1) - p(2)) * u * u + (3 * p(0) - p(-1) - 3 * p(1) + p(2)) * u ** 3);
}
const kopec = (x, s) => Math.exp(-((x / s) ** 2));
/** Bod boltce: a = 0 u zvukovodu, 1 na okraji; f = úhel; rub = zadní strana. */
export function boltec(a, f, rub) {
	const r = 0.82 + (okraj(f) - 0.82) * a, vzadu = Math.max(0, -Math.cos(f)), lalucek = kopec(Math.atan2(Math.sin(f - TAU * 0.76), Math.cos(f - TAU * 0.76)), 0.75), dopredu = Math.atan2(Math.sin(f), Math.cos(f));
	const h = 0.5 * plynule((a - 0.14) / 0.3) + 0.2 * kopec(a - 0.52, 0.09) * (1 - lalucek) * plynule((0.75 - Math.cos(f)) / 0.8)
		+ 0.34 * kopec(a - 0.9, 0.085) * (1 - 0.8 * lalucek) + 0.42 * a * vzadu + 0.28 * kopec(dopredu, 0.55) * kopec(a - 0.5, 0.3);
	const tl = 0.2 - 0.12 * plynule((a - 0.8) / 0.2);
	return [VCHOD - 0.2 - h + (rub ? tl : 0), r * Math.sin(f), r * Math.cos(f)];
}

// ── hlemýžď: od okénka rovně, obloukem dolů a pak 2,4 závitu k vrcholu, který míří dopředu ──
export const HLEMYZD = { stred: [4.35, -0.15], zavitu: 2.4, stena: 0.05 };
const ROVNE = 0.3, OBLOUK = 0.6, L1 = ROVNE, L2 = L1 + (OBLOUK * TAU) / 4;
const Rz = (q) => 1.45 - 0.66 * q + 0.05 * q * q;
const kroky = 1200, delky = [0];
for (let i = 1; i <= kroky; i++) { const d = HLEMYZD.zavitu / kroky; delky.push(delky[i - 1] + Rz((i - 0.5) * d) * d * TAU); }
export const DELKA = L2 + delky[kroky];
export const ZACATEK_ZAVITU = L2;
/** Místo ve vzdálenosti s od okénka: střed c, směr t, ven z ulity n (v rovině xy), poloměr trubice r, závit q. */
export function misto(s) {
	if (s <= L1) return { c: [OKENKO.x + s, OKENKO.y, 0], t: [1, 0, 0], n: [0, -1, 0], r: 0.42, q: 0 };
	if (s <= L2) { const u = (s - L1) / OBLOUK, x = OKENKO.x + L1 + OBLOUK * Math.sin(u), y = OKENKO.y - OBLOUK + OBLOUK * Math.cos(u); return { c: [x, y, 0], t: [Math.cos(u), -Math.sin(u), 0], n: [-Math.sin(u), -Math.cos(u), 0], r: 0.42 - 0.06 * plynule((s - L1) / (L2 - L1)), q: 0 }; }
	let a = 0, b = kroky; const d = Math.min(DELKA - L2, s - L2);
	while (b - a > 1) { const m = (a + b) >> 1; if (delky[m] <= d) a = m; else b = m; }
	const q = ((a + (d - delky[a]) / (delky[b] - delky[a])) * HLEMYZD.zavitu) / kroky, f = TAU / 2 + q * TAU, R = Rz(q);
	const c = Math.cos(f), n = Math.sin(f);
	return { c: [HLEMYZD.stred[0] + R * c, HLEMYZD.stred[1] + R * n, 0.24 * q + 0.05 * q * q], t: [-n, c, 0], n: [c, n, 0], r: 0.36 * 0.76 ** q, q };
}
/** Bod v trubici: a = ven z ulity, b = k divákovi, obojí v násobcích vnitřního poloměru. */
export const vTrubici = (s, a, b) => { const m = misto(s), r = m.r - HLEMYZD.stena; return [m.c[0] + m.n[0] * a * r, m.c[1] + m.n[1] * a * r, m.c[2] + b * r]; };

// ── vláskové buňky a sluchový nerv ──
export const BUNKY = Array.from({ length: 24 }, (_, i) => { const k = i / 23; return ZACATEK_ZAVITU + 0.1 + (DELKA - ZACATEK_ZAVITU - 0.35) * k; });
const [NX, NY] = HLEMYZD.stred;
export const NERV = {
	jadro: [[0.46, 0.05], [0.34, 0.14], [0.15, 0.3], [0, 0.38], [-0.3, 0.4], [-0.6, 0.36]], // [z, poloměr] v ose ulity
	kmen: [[NX, NY, -0.5, 0.34], [NX + 0.12, NY + 0.06, -0.85, 0.29], [NX + 0.65, NY + 0.3, -1.08, 0.24], [NX + 1.6, NY + 0.75, -1.05, 0.22], [NX + 2.6, NY + 1.25, -1.0, 0.22]],
	vlakna: BUNKY.filter((_, i) => i % 2 === 0 && i < 20).map((s) => { const m = misto(s), k = 0.72, a = [m.c[0] - m.n[0] * m.r * k, m.c[1] - m.n[1] * m.r * k, m.c[2] - m.r * k]; return [[...a, 0.03], [NX + m.n[0] * 0.33, NY + m.n[1] * 0.33, Math.min(a[2], -0.25), 0.035]]; }),
};

// ── hladká křivka a roura s proměnným poloměrem ──
export function krivka(b, dil = 8) {
	const v = [], p = (i, k) => { if (i < 0) return 2 * b[0][k] - b[1][k]; if (i >= b.length) return 2 * b[b.length - 1][k] - b[b.length - 2][k]; return b[i][k]; };
	for (let i = 0; i < b.length - 1; i++) for (let j = 0; j < dil; j++) { const u = j / dil; v.push([0, 1, 2, 3].map((k) => 0.5 * (2 * p(i, k) + (p(i + 1, k) - p(i - 1, k)) * u + (2 * p(i - 1, k) - 5 * p(i, k) + 4 * p(i + 1, k) - p(i + 2, k)) * u * u + (3 * p(i, k) - p(i - 1, k) - 3 * p(i + 1, k) + p(i + 2, k)) * u ** 3))); }
	v.push([...b[b.length - 1]]); return v;
}
const kriz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], jedn = (a) => { const d = Math.hypot(...a) || 1; return a.map((x) => x / d); };
/** Roura kolem křivky se zaoblenými konci. */
export function roura(body, { dil = 8, kolem = 16 } = {}) {
	const k = krivka(body, dil), prstence = [];
	const smer = k.map((_, i) => { const a = k[Math.max(0, i - 1)], b = k[Math.min(k.length - 1, i + 1)]; return jedn([b[0] - a[0], b[1] - a[1], b[2] - a[2]]); });
	let u = jedn(kriz(smer[0], Math.abs(smer[0][2]) < 0.8 ? [0, 0, 1] : [0, 1, 0]));
	const pridej = (c, t, r, sklon) => { const v = kriz(t, u); prstence.push({ c, u: [...u], v, t, r, sklon }); };
	const cep = (i, zn) => { for (const h of zn < 0 ? [1.55, 1.1, 0.7, 0.35] : [0.35, 0.7, 1.1, 1.55]) { const q = k[i], t = smer[i]; pridej([0, 1, 2].map((j) => q[j] + zn * t[j] * q[3] * Math.sin(h)), t, q[3] * Math.cos(h), zn * Math.sin(h)); } };
	cep(0, -1);
	k.forEach((q, i) => { const t = smer[i], d = u[0] * t[0] + u[1] * t[1] + u[2] * t[2]; u = jedn(u.map((x, j) => x - d * t[j])); pridej(q.slice(0, 3), t, q[3], 0); });
	cep(k.length - 1, 1);
	const pos = [], nor = [], idx = [];
	prstence.forEach((p, i) => { for (let j = 0; j <= kolem; j++) { const f = (j / kolem) * TAU, c = Math.cos(f), s = Math.sin(f), w = [0, 1, 2].map((m) => p.u[m] * c + p.v[m] * s), kr = Math.sqrt(1 - p.sklon ** 2); pos.push(...w.map((x, m) => p.c[m] + x * p.r)); nor.push(...w.map((x, m) => x * kr + p.t[m] * p.sklon));
		if (i && j) { const a = (i - 1) * (kolem + 1) + j - 1, b = a + 1, d = a + kolem + 1, e = d + 1; idx.push(a, b, d, b, e, d); } } });
	return { pos, nor, idx };
}

// ── rozložení: kam díl patří na konci a cesta bez srážek ──
export const CIL = {
	boltec: [-1.4, 0.95, 0], zvukovod: [0, 3.5, 0], bubinek: [1.0, 3.5, 0], kladivko: [3.1, 2.6, 0], kovadlinka: [4.2, 2.35, 0], trminek: [6.1, 3.7, 0], okenko: [8.05, 4.0, 0],
	hlemyzd: [-6.2, -0.2, 0], kapalina: [-2.0, -0.2, 0], bunky: [1.7, -0.2, 0], nerv: [4.5, -0.6, 0],
};
const ODSTUP = { hlemyzd: 0, kapalina: 1.7, bunky: 3.4, nerv: -1.7 }, DOLU = -4.2;
const cast = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
export function cesta(id, t) {
	const [x, y] = CIL[id];
	if (!(id in ODSTUP)) return [x * cast(t, id === 'boltec' ? 0 : 0.22, 0.42), y * cast(t, 0.42, 0.6), 0]; // vnější část: nejdřív od sebe, pak nahoru
	const k = cast(t, 0.45, 0.8), dolu = DOLU * cast(t, 0, 0.22);                                     // hlemýžď: dolů, vysunout z ulity, na místo
	return [x * k, dolu + (y - DOLU) * k, ODSTUP[id] * (cast(t, 0.22, 0.45) - cast(t, 0.8, 1))];
}
/** Obrysy složených dílů [x0, y0, x1, y1] pro záběr. */
export const OBRYS = {
	boltec: [-4.75, -2.7, -3.2, 3.35], zvukovod: [-3.2, -1.17, -0.27, 1.17], bubinek: [-0.6, -1, 0.1, 1], kladivko: [-0.3, -0.1, 0.55, 2], kovadlinka: [0.55, 0.36, 1.52, 1.93], trminek: [0.84, 0.13, 2, 0.77], okenko: [1.95, 0.08, 2.05, 0.82],
	hlemyzd: [2, -1.75, 6.05, 1.35], kapalina: [2, -1.7, 6, 1.3], bunky: [2.6, -1.65, 5.9, 1.25], nerv: [3.9, -0.65, 7.2, 1.4],
};
export function zaber(dily, t, vyrez) {
	if (t < 0.02 && vyrez) return vyrez;
	const b = [9, 9, -9, -9];
	for (const id of dily) { const [x, y] = cesta(id, t), o = OBRYS[id]; b[0] = Math.min(b[0], o[0] + x); b[1] = Math.min(b[1], o[1] + y); b[2] = Math.max(b[2], o[2] + x); b[3] = Math.max(b[3], o[3] + y); }
	const h = t < 0.02 ? 0.5 : 0.45 + 2 * Math.min(1, 4 * t * (1 - t));
	return [[b[0], b[1] - 0.5 * t, -h], [b[2], b[3] + 0.8 * t, h]]; // nahoře i dole místo na jmenovky
}
