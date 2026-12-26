// Nastavení „tření“ (6. ročník): jeden atom z vlasů a jeden z hřebene, přechod elektronu při česání. Jen výpočty, bez three.js.
import { hladce, mezi, shluk, smerElektronu } from './shluk.js';
export const PROTONU = 6, NEUTRONU = 6, NEUTRAL = 6;
export const R_NUKLEON = 0.34, R_ELEKTRON = 0.25, R_DRAHA = 1.95, R_OBAL = 2.35, DOBA_LETU = 2.6, DOBA_CESANI = 4.2;
const R_OBLET = 2.72, START = 0.35; // za jak dlouho po začátku česání elektron vyletí (s)
/** Středy atomů: vlevo atom z vlasů, vpravo atom z hřebene. */
export const STREDY = [[-2.75, 0.75, 0], [2.75, 0.75, 0]];

const S = shluk(R_NUKLEON, [-0.3, 0.5, -0.8], 0.4);
/** Jádro ze 6 protonů a 6 neutronů, jeden neutron je uprostřed. Obě jádra jsou stejná. */
export const nukleony = [[0, S.stred], [1, S.horni[0]], [0, S.horni[1]], [1, S.horni[2]], [0, S.horni[3]], [1, S.horni[4]], [0, S.dolni[0]], [1, S.dolni[1]], [0, S.dolni[2]], [1, S.dolni[3]], [0, S.dolni[4]], [1, S.dolni[5]]].map(([p, misto]) => ({ proton: !!p, misto }));

const kam = (a, smer, r) => STREDY[a].map((x, k) => x + smer[k] * r);
/** Elektron číslo i (0 až 5) v obalu atomu a (0 = vlasy, 1 = hřeben); číslo 6 je volné místo v obalu atomu hřebene. */
export const vObalu = (a, i, uhel) => kam(a, smerElektronu(i, uhel), R_DRAHA);
/** Který elektron atomu vlasů je nejblíž druhému atomu: ten při tření přejde. */
export const nejblizsi = (uhel) => [0, 1, 2, 3, 4, 5].reduce((n, i) => (smerElektronu(i, uhel)[0] > smerElektronu(n, uhel)[0] ? i : n), 0);
/** Cesta přecházejícího elektronu, p = 0 (obal atomu vlasů) až 1 (obal atomu hřebene). Obal se obletí zvenku, aby se elektron s jiným nesrazil. */
export function cesta(i, p, uhel) {
	const r = (q) => R_DRAHA + (R_OBLET - R_DRAHA) * hladce(q / 0.3), smer = (j, kde, q) => mezi(smerElektronu(j, uhel), kde, hladce((q - 0.12) / 0.88));
	if (p < 0.4) { const q = p / 0.4; return kam(0, smer(i, [1, 0, 0], q), r(q)); }
	if (p < 0.46) { const a = kam(0, [1, 0, 0], R_OBLET), b = kam(1, [-1, 0, 0], R_OBLET), q = (p - 0.4) / 0.06; return a.map((x, k) => x + (b[k] - x) * q); }
	const q = (1 - p) / 0.54; return kam(1, smer(6, [-1, 0, 0], q), r(q));
}

// ── česání: poloha hřebene [x, výška nad vlasy] v čase 0 až 1; první tah začíná hned ──
export const VLASY = { od: -5.2, delka: 4.7, y: -3.05, pramenu: 9, rozestup: 0.135, previs: 0.62 };
export const HREBEN = { daleko: 3.3, blizko: 1.35, y: -3.05 };
const TAHY = [[0, HREBEN.daleko, 1.1], [0.2, -4.2, 1.1], [0.27, -4.2, 0], [0.52, 0.5, 0], [0.58, 0.5, 1.1], [0.68, -4.2, 1.1], [0.73, -4.2, 0], [0.93, 0.5, 0], [1, HREBEN.blizko, 0]];
export function hreben(t) {
	const k = Math.max(1, TAHY.findIndex((b) => b[0] >= t)), [a, b] = [TAHY[k - 1], TAHY[k]], q = hladce((t - a[0]) / (b[0] - a[0]));
	return [a[1] + (b[1] - a[1]) * q, a[2] + (b[2] - a[2]) * q];
}

/** Děj: nenabitá tělesa → česání s přechodem jednoho elektronu → nabitá tělesa. */
export function vytvorDej(nabito = false) {
	const D = {
		nabito, cesani: null, elektron: 0, p: 0, zved: 0, blizko: 0,
		nastav(ano) { D.nabito = ano; D.cesani = null; D.p = ano ? 1 : 0; D.zved = D.blizko = ano ? 1 : 0; },
		ucesej(uhel) { D.nastav(false); D.cesani = 0; D.elektron = nejblizsi(uhel); },
		/** Ukaž přitahování od začátku: tělesa už jsou nabitá, hřeben se teprve blíží. */
		pribliz() { D.nastav(true); D.zved = D.blizko = 0; },
		dokonci() { if (D.cesani !== null) D.nastav(true); D.zved = D.blizko = D.nabito ? 1 : 0; },
		posun(dt, uhel) {
			if (D.cesani !== null) {
				const min = D.cesani; D.cesani += dt; if (min === 0) D.elektron = nejblizsi(uhel);
				D.p = Math.min(1, Math.max(0, (D.cesani - START) / DOBA_LETU));
				if (D.cesani >= DOBA_CESANI) { D.cesani = null; D.nabito = true; D.p = 1; D.blizko = 1; }
			} else if (D.nabito) {
				D.blizko = Math.min(1, D.blizko + dt / 1.1); D.zved = Math.min(1, D.zved + dt / 1.8);
			}
		},
		/** Kolik elektronů mají v obalu oba atomy: tohle ukazuje panel. */
		get pocty() { return [D.p > 0.1 ? NEUTRAL - 1 : NEUTRAL, D.p > 0.9 ? NEUTRAL + 1 : NEUTRAL]; },
		get leti() { return D.p > 0 && D.p < 1; },
		get hreben() { if (D.cesani !== null) return hreben(D.cesani / DOBA_CESANI); return [HREBEN.daleko + (HREBEN.blizko - HREBEN.daleko) * hladce(D.blizko), 0]; },
		get klid() { return D.cesani === null && (!D.nabito || (D.blizko === 1 && D.zved === 1)); },
	};
	D.nastav(nabito);
	return D;
}
/** Tvar pramene číslo i v místě t (0 = u hlavy, 1 = volný konec): nenabité visí, nabité se zvednou k hřebeni. */
export function pramen(i, t, zved) {
	const k = i - (VLASY.pramenu - 1) / 2, z = 0.16 * Math.sin(i * 2.4), vlna = 0.05 * Math.sin(t * 9 + i * 1.7), svis = VLASY.previs * (1 - hladce(zved)) * t * t * t;
	return [VLASY.od + VLASY.delka * t * (1 - 0.06 * (1 - hladce(zved)) * t * t) - 0.12 * Math.abs(k) * t, VLASY.y + 0.12 + k * VLASY.rozestup * (1 - 0.15 * t) + vlna - svis, z];
}
