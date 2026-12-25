// Pohled ze Země: Měsíc (a při novu i Slunce) tak, jak je vidět na obloze. Kreslí se bod po bodu z fyzika.js, bez three.js.
import { RM, RZ, ZEME, SKVRNY, R_SLUNCE_NEBE, mez, mistoMesice, osyPohledu, smerSlunce, castSlunce, slunceNaObloze } from './fyzika.js';

export const POLOMER = 0.3; // poloměr Měsíce vůči šířce obrázku
const NOC = [18, 26, 54], DEN = [92, 158, 220], hladce = (t) => { const x = mez(t); return x * x * (3 - 2 * x); };
/** Barvy obrázku n × n (RGBA) pro část oběhu f. */
export function obloha(f, varianta, n, ven = new Uint8ClampedArray(n * n * 4)) {
	const R = n * POLOMER, S = smerSlunce(f), O = osyPohledu(f), M = mistoMesice(f, varianta), slunce = slunceNaObloze(f, varianta), zaZemi = M[0] > 0 && varianta === 'zatmeni';
	const videt = slunce ? mez((Math.hypot(...slunce) - (1 - R_SLUNCE_NEBE)) / (2 * R_SLUNCE_NEBE)) : 1, den = slunce ? mez((3.1 - Math.hypot(...slunce)) / 0.5) * videt ** 0.5 : 0, korona = slunce ? mez(1 - videt / 0.04) : 0;
	const nebe = NOC.map((x, i) => x + (DEN[i] - x) * den), hrana = 1 / R;
	for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k += 4) {
		const x = (i + 0.5 - n / 2) / R, y = (n / 2 - j - 0.5) / R, r = Math.hypot(x, y);
		let c = [...nebe];
		if (slunce) {
			const s = Math.hypot(x - slunce[0], y - slunce[1]), a = mez((R_SLUNCE_NEBE - s) / hrana + 0.5);
			if (korona) { const z = korona * Math.exp(-(r - 1) * 4.5) * 0.9; c = c.map((v, q) => v + ([255, 250, 235][q] - v) * mez(z)); }
			else c = c.map((v, q) => v + ([255, 236, 170][q] - v) * 0.6 * mez(1 - (s - R_SLUNCE_NEBE) / 0.5) * den);
			c = c.map((v, q) => v + ([255, 222, 70][q] - v) * a);
		}
		const kryje = mez((1 - r) / hrana + 0.5);
		if (kryje > 0) {
			const z = Math.sqrt(Math.max(0, 1 - r * r)), px = r > 1 ? x / r : x, py = r > 1 ? y / r : y;
			const svetlo = hladce((px * S[0] + py * S[1] + z * S[2]) / 0.06 + 0.5);
			let sed = 1; for (const [a, b, d, m] of SKVRNY) sed -= 0.17 * hladce((px * a + py * b + z * d - m) / 0.03 + 0.5);
			const cast = zaZemi ? castSlunce([0, 1, 2].map((q) => M[q] + RM * (px * O.vpravo[q] + py * O.nahoru[q] + z * O.kOku[q])), ZEME, RZ) : 1;
			const jas = [246, 243, 232].map((v, q) => v * sed * (cast + (1 - cast) * [0.5, 0.16, 0.1][q])); // ve stínu Země zčervená
			const tma = [50, 58, 84].map((v) => v * (0.75 + 0.25 * sed) * (slunce ? 0.45 : 1));
			c = c.map((v, q) => v + (tma[q] + (jas[q] - tma[q]) * svetlo - v) * kryje);
		}
		ven[k] = c[0]; ven[k + 1] = c[1]; ven[k + 2] = c[2]; ven[k + 3] = 255;
	}
	return ven;
}
