// Postavy a orgány: hladké tvary počítané ze vzdálenosti od povrchu (bez three.js, bez cizích modelů).
// Rozměry „velké“ postavy: výška asi 6, čelem k divákovi (+z), její LEVÁ ruka je tedy vpravo (+x).
const { hypot, min, max } = Math;
const mez = (a, lo, hi) => min(hi, max(lo, a));

/** Kužel se zaoblenými konci mezi body a, b s poloměry ra, rb. */
export const kapsle = (a, b, ra, rb = ra) => {
	const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], d2 = u[0] ** 2 + u[1] ** 2 + u[2] ** 2 || 1e-9;
	return { f: (x, y, z) => { const p = x - a[0], q = y - a[1], r = z - a[2], t = mez((p * u[0] + q * u[1] + r * u[2]) / d2, 0, 1); return hypot(p - u[0] * t, q - u[1] * t, r - u[2] * t) - (ra + (rb - ra) * t); },
		lo: a.map((v, i) => min(v - ra, b[i] - rb)), hi: a.map((v, i) => max(v + ra, b[i] + rb)) };
};
export const elipsoid = (c, r) => ({ f: (x, y, z) => { const p = (x - c[0]) / r[0], q = (y - c[1]) / r[1], s = (z - c[2]) / r[2], k = hypot(p, q, s), g = hypot(p / r[0], q / r[1], s / r[2]); return g < 1e-9 ? -min(...r) : (k * (k - 1)) / g; }, lo: c.map((v, i) => v - r[i]), hi: c.map((v, i) => v + r[i]) });
/** Hladké spojení tvarů; k = jak široký je přechod. */
export const spoj = (tvary, k = 0.12) => ({
	f: (x, y, z) => { let d = 1e9; for (const t of tvary) { const e = t.f(x, y, z), h = max(k - Math.abs(d - e), 0) / k; d = min(d, e) - (h * h * k) / 4; } return d; },
	lo: [0, 1, 2].map((i) => min(...tvary.map((t) => t.lo[i]))), hi: [0, 1, 2].map((i) => max(...tvary.map((t) => t.hi[i]))),
});

/** Povrch tvaru jako síť trojúhelníků (jeden bod na buňku mřížky). */
export function sit(tvar, krok) {
	const lo = tvar.lo.map((v) => v - 2.5 * krok), n = tvar.hi.map((v, i) => Math.ceil((v + 2.5 * krok - lo[i]) / krok) + 1), [nx, ny, nz] = n;
	const F = new Float32Array(nx * ny * nz), I = (i, j, k) => (k * ny + j) * nx + i;
	const B = 5, daleko = (B * krok * Math.sqrt(3)) / 2 + 2 * krok; // po kostkách: daleko od povrchu stačí jedna hodnota
	for (let k0 = 0; k0 < nz; k0 += B) for (let j0 = 0; j0 < ny; j0 += B) for (let i0 = 0; i0 < nx; i0 += B) {
		const d = tvar.f(lo[0] + (i0 + B / 2) * krok, lo[1] + (j0 + B / 2) * krok, lo[2] + (k0 + B / 2) * krok), stejne = Math.abs(d) > daleko * 1.25;
		for (let k = k0; k < min(nz, k0 + B); k++) for (let j = j0; j < min(ny, j0 + B); j++) for (let i = i0; i < min(nx, i0 + B); i++) F[I(i, j, k)] = stejne ? d : tvar.f(lo[0] + i * krok, lo[1] + j * krok, lo[2] + k * krok);
	}
	const bod = new Int32Array(nx * ny * nz).fill(-1), pos = [], nor = [], idx = [];
	const HRANY = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
	for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
		const h = [0, 1, 2, 3, 4, 5, 6, 7].map((q) => F[I(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))]); let vne = 0; for (const v of h) if (v > 0) vne++;
		if (!vne || vne === 8) continue;
		let sx = 0, sy = 0, sz = 0, m = 0;
		for (const [a, b] of HRANY) { if (h[a] > 0 === h[b] > 0) continue; const t = h[a] / (h[a] - h[b]); sx += (a & 1) + ((b & 1) - (a & 1)) * t; sy += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; sz += (a >> 2) + ((b >> 2) - (a >> 2)) * t; m++; }
		const p = [lo[0] + (i + sx / m) * krok, lo[1] + (j + sy / m) * krok, lo[2] + (k + sz / m) * krok], e = krok * 0.5;
		const g = [0, 1, 2].map((q) => { const a = [...p], b = [...p]; a[q] += e; b[q] -= e; return tvar.f(...a) - tvar.f(...b); }), l = hypot(...g) || 1;
		bod[I(i, j, k)] = pos.length / 3; pos.push(...p); nor.push(g[0] / l, g[1] / l, g[2] / l);
	}
	const ctverec = (a, b, c, d, obratit) => { if (min(a, b, c, d) < 0) return; if (obratit) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); };
	for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
		const v = F[I(i, j, k)] > 0;
		if (v !== F[I(i + 1, j, k)] > 0) ctverec(bod[I(i, j - 1, k - 1)], bod[I(i, j, k - 1)], bod[I(i, j - 1, k)], bod[I(i, j, k)], v);
		if (v !== F[I(i, j + 1, k)] > 0) ctverec(bod[I(i - 1, j, k - 1)], bod[I(i, j, k - 1)], bod[I(i - 1, j, k)], bod[I(i, j, k)], !v);
		if (v !== F[I(i, j, k + 1)] > 0) ctverec(bod[I(i - 1, j - 1, k)], bod[I(i, j - 1, k)], bod[I(i - 1, j, k)], bod[I(i, j, k)], v);
	}
	return { pos, nor, idx };
}

// ── klouby ──
const NOHY = { kycelL: [0.32, 2.85, 0], kolenoL: [0.4, 1.55, 0.05], kotnikL: [0.42, 0.28, -0.02], spickaL: [0.5, 0.14, 0.42], kycelP: [-0.32, 2.85, 0], kolenoP: [-0.4, 1.55, 0.05], kotnikP: [-0.42, 0.28, -0.02], spickaP: [-0.5, 0.14, 0.42] };
const RUCE = { ramenoL: [0.68, 4.42, 0], loketL: [0.95, 3.5, -0.04], rukaL: [1.02, 2.6, 0.14], ramenoP: [-0.68, 4.42, 0], loketP: [-0.95, 3.5, -0.04], rukaP: [-1.02, 2.6, 0.14] };
const TRUP = { hlava: [0, 5.45, 0.03], krk: [0, 4.75, 0], hrud: [0, 4.05, 0], pas: [0, 3.35, 0], panev: [0, 2.95, 0] };
export const STOJI = { ...TRUP, ...RUCE, ...NOHY };
/** Hlavní postava: levou ruku má nataženou do strany. */
export const HLAVNI = { ...STOJI, loketL: [1.5, 3.95, 0.12], rukaL: [2.3, 4.3, 0.34] };
export const LEZI = { ...STOJI, loketL: [1.45, 4.0, -0.12], rukaL: [2.3, 3.75, -0.16], loketP: [-0.86, 3.5, -0.1], rukaP: [-0.82, 2.6, -0.1], spickaL: [0.62, 0.02, 0.28], spickaP: [-0.62, 0.02, 0.28] };
export const U_JISTICE = { ...STOJI, loketL: [1.25, 4.05, 0.45], rukaL: [1.5, 4.2, 1.0] };
export const VOLA = { ...STOJI, loketL: [0.95, 3.6, 0.3], rukaL: [0.42, 4.0, 1.0], loketP: [-0.95, 3.55, 0.1], rukaP: [-0.9, 2.75, 0.4] };
export const S_TYCI = { ...STOJI, loketL: [0.85, 3.6, 0.35], rukaL: [0.35, 3.45, 1.1], loketP: [-0.85, 3.55, 0.25], rukaP: [-0.4, 3.1, 0.75] };
/** Klečí, propnuté paže míří dolů před tělo. */
export const KLECI = { hlava: [0, 3.55, 1.35], krk: [0, 3.05, 0.95], hrud: [0, 2.55, 0.62], pas: [0, 1.95, 0.22], panev: [0, 1.6, 0], ramenoL: [0.62, 2.85, 0.85], loketL: [0.36, 1.98, 1.35], rukaL: [0.07, 1.08, 1.74], ramenoP: [-0.62, 2.85, 0.85], loketP: [-0.36, 1.98, 1.35], rukaP: [-0.07, 1.08, 1.74],
	kycelL: [0.32, 1.5, 0], kolenoL: [0.42, 0.27, 0.35], kotnikL: [0.42, 0.18, -0.85], spickaL: [0.42, 0.14, -1.15], kycelP: [-0.32, 1.5, 0], kolenoP: [-0.42, 0.27, 0.35], kotnikP: [-0.42, 0.18, -0.85], spickaP: [-0.42, 0.14, -1.15] };

export function telo(k) {
	const nad = [k.hlava[0], k.hlava[1] + 0.1, k.hlava[2]], c = [];
	c.push(kapsle([k.hlava[0], k.hlava[1] - 0.12, k.hlava[2] + 0.03], nad, 0.35, 0.44), kapsle(k.krk, k.hlava, 0.2, 0.22), kapsle(k.krk, k.hrud, 0.24, 0.44));
	const u = (a, x) => [a[0] + x, a[1], a[2]];
	for (const s of [-1, 1]) c.push(kapsle(u(k.hrud, s * 0.24), u(k.pas, s * 0.16), 0.38, 0.33), kapsle(u(k.pas, s * 0.16), u(k.panev, s * 0.2), 0.33, 0.37));
	for (const s of ['L', 'P']) c.push(kapsle(k.krk, k['rameno' + s], 0.2, 0.27), kapsle(k['rameno' + s], k['loket' + s], 0.27, 0.2), kapsle(k['loket' + s], k['ruka' + s], 0.2, 0.14), kapsle(k['ruka' + s], k['ruka' + s], 0.19),
		kapsle(k['kycel' + s], k['koleno' + s], 0.37, 0.25), kapsle(k['koleno' + s], k['kotnik' + s], 0.25, 0.16), kapsle(k['kotnik' + s], k['spicka' + s], 0.17, 0.13));
	return spoj(c, 0.16);
}

// ── orgány hlavní postavy ──
export const SRDCE = [0.17, 4.02, 0.12]; // trochu vlevo od středu těla (pro diváka vpravo)
export const srdce = () => { const [x, y, z] = SRDCE; return spoj([elipsoid([x - 0.06, y + 0.07, z], [0.21, 0.22, 0.18]), elipsoid([x + 0.08, y - 0.04, z + 0.03], [0.2, 0.25, 0.18]), kapsle([x + 0.08, y - 0.1, z + 0.04], [x + 0.17, y - 0.3, z + 0.06], 0.14, 0.05), kapsle([x - 0.03, y + 0.2, z], [x - 0.04, y + 0.38, z - 0.02], 0.075), kapsle([x - 0.16, y + 0.16, z - 0.02], [x - 0.19, y + 0.36, z - 0.03], 0.055)], 0.08); };
export const MOZEK = [0, 5.62, 0.02];
export const mozek = () => { const [x, y, z] = MOZEK, t = spoj([elipsoid([x - 0.14, y, z], [0.17, 0.22, 0.29]), elipsoid([x + 0.14, y, z], [0.17, 0.22, 0.29]), kapsle([x, y - 0.12, z - 0.1], [x, y - 0.32, z - 0.1], 0.1, 0.07)], 0.03); return { ...t, f: (a, b, c) => t.f(a, b, c) + 0.012 * Math.sin(26 * a + 3 * Math.sin(9 * c)) * Math.sin(24 * b) * Math.cos(22 * c) }; };
const mezi = (a, b, t, d = [0, 0, 0]) => a.map((v, i) => v + (b[i] - v) * t + d[i]);
/** Svaly: v každé paži, předloktí, stehně a lýtku jeden. [začátek, konec] */
export const SVALY = (() => { const k = HLAVNI, o = []; for (const s of ['L', 'P']) { const v = s === 'L' ? 1 : -1; o.push([mezi(k['rameno' + s], k['loket' + s], 0.22, [0, 0.03, -0.05]), mezi(k['rameno' + s], k['loket' + s], 0.86, [0, 0.03, -0.05]), 0.1], [mezi(k['loket' + s], k['ruka' + s], 0.14, [0, 0.02, -0.04]), mezi(k['loket' + s], k['ruka' + s], 0.72, [0, 0.02, -0.04]), 0.075], [mezi(k['kycel' + s], k['koleno' + s], 0.12, [v * 0.1, 0, 0.02]), mezi(k['kycel' + s], k['koleno' + s], 0.85, [v * 0.05, 0, 0.02]), 0.13], [mezi(k['koleno' + s], k['kotnik' + s], 0.1, [v * 0.06, 0, -0.04]), mezi(k['koleno' + s], k['kotnik' + s], 0.68, [v * 0.03, 0, -0.04]), 0.095]); } return o; })();
/** Nervy: od mozku páteří dolů a do rukou a nohou, za cestou proudu. */
export const NERVY = (() => { const k = HLAVNI, Z = -0.17, o = [[[0, 5.4, -0.1], [0, 4.7, -0.1], [0, 4.0, Z], [0, 3.4, Z], [0, 2.95, Z]]];
	for (const s of ['L', 'P']) { const v = s === 'L' ? 1 : -1, d = [0, -0.1, -0.05]; o.push([[0, 4.62, -0.11], mezi(k['rameno' + s], k['rameno' + s], 0, d), mezi(k['loket' + s], k['loket' + s], 0, [0, -0.09, -0.04]), mezi(k['ruka' + s], k['ruka' + s], 0, [-v * 0.05, -0.05, -0.02])], [[0, 3.02, Z], mezi(k['kycel' + s], k['kycel' + s], 0, [-v * 0.12, -0.1, -0.1]), mezi(k['koleno' + s], k['koleno' + s], 0, [-v * 0.11, 0, -0.05]), mezi(k['kotnik' + s], k['kotnik' + s], 0, [-v * 0.05, 0, -0.02])]); } return o; })();
/** Cesty proudu tělem. Přes levou ruku: ruka, hrudník, srdce, nohy. Přes hlavu: hlava, mozek, trup, nohy. */
export const CESTY = (() => { const k = HLAVNI, d = 0.09, dolu = (s) => { const v = s === 'L' ? 1 : -1; return [[v * 0.06, 2.95, d], [v * 0.3, 2.6, d], [v * 0.37, 1.55, 0.13], [v * 0.41, 0.4, 0.04], [v * 0.45, 0.16, 0.12]]; };
	const rameno = [k.ramenoL[0], k.ramenoL[1] - 0.02, d], S = [SRDCE[0] + 0.02, SRDCE[1], SRDCE[2] + 0.02];
	return { ruka: [[[2.38, 4.33, 0.4], [1.9, 4.12, 0.26], [1.5, 3.95, 0.2], [1.1, 4.19, 0.14], rameno, [0.42, 4.28, 0.13], S, [0.1, 3.6, d], [0, 3.15, d]], dolu('L'), dolu('P')], hlava: [[[0.1, 5.96, 0.06], [0.13, 5.62, 0.04], [0.03, 5.2, 0.02], [0, 4.7, 0.06], [-0.05, 4.1, d], [0, 3.5, d], [0, 3.15, d]], dolu('L'), dolu('P')] }; })();
for (const c of Object.values(CESTY)) for (const n of c.slice(1)) n.unshift(c[0][c[0].length - 1]);
