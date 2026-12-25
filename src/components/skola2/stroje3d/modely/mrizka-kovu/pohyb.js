// Pohyb volných elektronů v mřížce. Jen výpočet, bez three.js, aby šel zkoušet bez prohlížeče.
// Elektron letí neuspořádaně, elektrické pole ho urychluje ke kladnému pólu (+x), srážka s atomem mu dá nový náhodný směr
// a původní rychlost; co získal od pole, předá atomu. Z toho sám vznikne pomalý společný posun.
import { ATOM_R, ELEKTRON_R, NEUSPORADANA, mrizka, polomer } from './rozmery.js';

export const KROK = 0.01, VZOREK = 0.05, STOPA = 44; // s; po kolika s se ukládá stopa; kolik bodů má
const DOTEK = ATOM_R + ELEKTRON_R;
/** Kolik posunu dá jednotkové pole (změřeno výpočtem, hlídá testy/fyzika.mjs). Závisí na průřezu a na kmitání. */
const POHYBLIVOST = { 1: 0.2, 3: 0.253, 6: 0.285 };
export const pole = (posun, S) => posun / POHYBLIVOST[S];

export function vytvorPohyb({ L, S, hustota, zrno = 7 }) {
	let a = zrno >>> 0;
	const nah = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
	const smer = () => { const z = 2 * nah() - 1, f = 2 * Math.PI * nah(), q = Math.sqrt(1 - z * z); return [z, q * Math.cos(f), q * Math.sin(f)]; };
	const zaklad = mrizka(L, S), M = zaklad.length, r = polomer(S) - ELEKTRON_R;
	const mapa = new Map(zaklad.map((p, i) => [p.join(), i]));
	const atomy = Float64Array.from(zaklad.flat()), kmit = zaklad.map(() => [0, 1, 2].map(() => [8 + 5 * nah(), 2 * Math.PI * nah()]));
	const zablesk = new Float32Array(M), srazkyAtomu = new Uint32Array(M);
	const N = Math.round(M * hustota), X = new Float64Array(3 * N), V = new Float64Array(3 * N), stopa = new Float32Array(3 * N * STOPA);
	const P = { L, S, M, N, X, V, atomy, zaklad, zablesk, srazkyAtomu, stopa, bodu: 0, cas: 0, srazek: 0, proslo: 0, draha: 0, pole: 0, kmitani: 0.03 };

	const atomU = (x, y, z) => mapa.get([Math.floor(x + L / 2) + 0.5 - L / 2, Math.floor(y) + 0.5, Math.floor(z) + 0.5].join()) ?? -1;
	const uloz = () => { stopa.copyWithin(3 * N, 0, 3 * N * (STOPA - 1)); stopa.set(X, 0); P.bodu = Math.min(STOPA, P.bodu + 1); };
	for (let i = 0; i < N; i++) {
		for (;;) { // místo mimo atomy a uvnitř drátu
			const x = (nah() - 0.5) * L, y = (2 * nah() - 1) * r, z = (2 * nah() - 1) * r, j = atomU(x, y, z);
			if (Math.hypot(y, z) > r || (j >= 0 && Math.hypot(x - atomy[3 * j], y - atomy[3 * j + 1], z - atomy[3 * j + 2]) < DOTEK + 0.03)) continue;
			X.set([x, y, z], 3 * i); break;
		}
		V.set(smer().map((q) => q * NEUSPORADANA), 3 * i);
	}
	uloz();

	let doVzorku = VZOREK;
	function krok() {
		P.cas += KROK;
		for (let j = 0; j < M; j++) {
			for (let k = 0; k < 3; k++) atomy[3 * j + k] = zaklad[j][k] + P.kmitani * Math.sin(kmit[j][k][0] * P.cas + kmit[j][k][1]);
			zablesk[j] = Math.max(0, zablesk[j] - KROK / 0.35);
		}
		for (let i = 0; i < N; i++) {
			const o = 3 * i;
			V[o] += P.pole * KROK;
			X[o] += V[o] * KROK; X[o + 1] += V[o + 1] * KROK; X[o + 2] += V[o + 2] * KROK;
			P.draha += V[o] * KROK;
			const q = Math.hypot(X[o + 1], X[o + 2]);
			if (q > r) { // povrch drátu elektron neopustí
				const ny = X[o + 1] / q, nz = X[o + 2] / q, vn = V[o + 1] * ny + V[o + 2] * nz;
				if (vn > 0) { V[o + 1] -= 2 * vn * ny; V[o + 2] -= 2 * vn * nz; }
				X[o + 1] = ny * r; X[o + 2] = nz * r;
			}
			// obvod pokračuje dál: kdo odejde jedním koncem, toho nahradí jiný na druhém
			if (Math.abs(X[o]) > L / 2) { const p = -Math.sign(X[o]) * L; X[o] += p; P.proslo -= Math.sign(p); const s = smer(); V.set([-Math.sign(p) * Math.abs(s[0]) * NEUSPORADANA, s[1] * NEUSPORADANA, s[2] * NEUSPORADANA], o); for (let b = 0; b < STOPA; b++) stopa[3 * N * b + o] += p; }
			const j = atomU(X[o], X[o + 1], X[o + 2]);
			if (j < 0) continue;
			const n = [0, 1, 2].map((k) => X[o + k] - atomy[3 * j + k]), d = Math.hypot(...n) || 1e-9;
			if (d >= DOTEK) continue;
			for (let k = 0; k < 3; k++) n[k] /= d;
			if (V[o] * n[0] + V[o + 1] * n[1] + V[o + 2] * n[2] < 0) {
				const s = smer(), w = s.map((x, k) => x + n[k]), e = Math.hypot(...w) || 1; // náhodně od atomu pryč
				for (let k = 0; k < 3; k++) V[o + k] = (w[k] / e) * NEUSPORADANA;
				zablesk[j] = 1; srazkyAtomu[j]++; P.srazek++;
			}
			for (let k = 0; k < 3; k++) X[o + k] = atomy[3 * j + k] + n[k] * DOTEK;
			const w = Math.hypot(X[o + 1], X[o + 2]); if (w > r) { X[o + 1] *= r / w; X[o + 2] *= r / w; } // mezi krajním atomem a povrchem je těsno
		}
		if ((doVzorku -= KROK) <= 1e-9) { doVzorku = VZOREK; uloz(); }
	}
	let zbytek = 0;
	P.jed = (dt) => { zbytek = Math.min(0.12, zbytek + dt); while (zbytek >= KROK) { krok(); zbytek -= KROK; } };
	P.kroku = (n) => { while (n-- > 0) krok(); };
	return P;
}
