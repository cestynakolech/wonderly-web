// Vztah mezi dodaným teplem, teplotou a skupenstvím. t = teplota ve °C (jen kde ji uvádí výklad), kT = rychlost pohybu v modelu.
import { A } from './pohyb.js';
const K = 5 * A;
export const KRIVKY = {
	prehledKrystal: [{ typ: 'pevna', delka: 0.16, t: [0, 0], kT: [0.15, 0.6] }, { typ: 'tani', delka: 0.24, t: [0, 0], kT: [0.6, 0.6] }, { typ: 'kapalina', delka: 0.16, t: [0, 0], kT: [0.6, 0.8] }, { typ: 'var', delka: 0.3, t: [0, 0], kT: [0.8, 0.8] }, { typ: 'plyn', delka: 0.14, t: [0, 0], kT: [0.8, 1.5] }],
	prehledAmorf: [{ typ: 'pevna', delka: 0.12, t: [0, 0], kT: [0.15, 0.4] }, { typ: 'mekne', delka: 0.32, t: [0, 0], kT: [0.4, 0.68] }, { typ: 'kapalina', delka: 0.12, t: [0, 0], kT: [0.68, 0.8] }, { typ: 'var', delka: 0.3, t: [0, 0], kT: [0.8, 0.8] }, { typ: 'plyn', delka: 0.14, t: [0, 0], kT: [0.8, 1.5] }],
	voda: [{ typ: 'pevna', delka: 0.2, t: [-20, 0], kT: [0.4, 0.6] }, { typ: 'tani', delka: 0.5, t: [0, 0], kT: [0.6, 0.6] }, { typ: 'kapalina', delka: 0.3, t: [0, 20], kT: [0.6, 0.74] }],
	parafin: [{ typ: 'pevna', delka: 0.2, t: [20, 34], kT: [0.26, 0.4] }, { typ: 'mekne', delka: 0.55, t: [34, 56], kT: [0.4, 0.68] }, { typ: 'kapalina', delka: 0.25, t: [56, 70], kT: [0.68, 0.82] }],
};
export const NADOBA = [K, 9, K];
export const SIRKA_PLYNU = 21;
/** Zadání pro výpočet pohybu ke každému stavu, který model umí ukázat. */
export const zadani = {
	latka: (krivka, q, navic = {}) => ({ rezim: 'latka', pocet: 125, latka: /amorf|parafin/i.test(krivka) ? 'amorf' : 'krystal', krivka: KRIVKY[krivka], q, rozmer: NADOBA, sirkaPlynu: SIRKA_PLYNU, ...navic }),
	plyn: (kT = 0.6, pocet = 50) => ({ rezim: 'plyn', pocet, max: 100, kT, rozmer: [13, 8, K] }),
	smes: (kT = 0.7, prepazka = true) => { const n = { rezim: 'smes', pocet: 160, max: 160, kT, prepazka, rozmer: [9.6, 5.2, 4.9], deleni: [8, 5, 4] }; n.barva = (i) => i >= 80; return n; },
	zrnko: (kT = 1) => ({ rezim: 'smes', pocet: 160, max: 160, kT, zrnko: 1.3, rozmer: [9.6, 5.2, 4.9], deleni: [8, 5, 4], barva: () => false }),
};
