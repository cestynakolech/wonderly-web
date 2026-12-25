// Ucho: jak kmitají jednotlivé díly. Bez three.js, vše se dopočítá z času.
// Zdroj zvuku je vlevo. Každé místo dělá totéž co zdroj, jen o své zpoždění později: vzduch, bubínek s kůstkami, kapalina, vlásky, signál.
import { OSA, KLOUB, OKENKO, DELKA } from './tvar.js';

export const T = 1.4, OMEGA = (2 * Math.PI) / T;       // perioda na obrazovce; pro všechny hlasitosti stejná (mění se jen výchylka)
export const V_VZDUCH = 2.3, V_KAPALINA = 6, V_SIGNAL = 1.5; // rychlosti v modelu
export const ZDROJ = -6.1, NABEH = 0.5;
export const HLASITOST = [0.045, 0.09, 0.16];          // největší pootočení kladívka v radiánech
export const RAMENO = OSA[1];                          // svislá vzdálenost středu bubínku od osy kůstek
const SKLUZ = 0.04 * T;                                // kovadlinka se za kladívkem nepatrně opozdí, kloub má vůli
const S = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };

export const zpozdeni = {
	vzduch: (x) => (x - ZDROJ) / V_VZDUCH,
	bubinek: -ZDROJ / V_VZDUCH,
	kovadlinka: -ZDROJ / V_VZDUCH + SKLUZ,
	kapalina: (s) => -ZDROJ / V_VZDUCH + SKLUZ + s / V_KAPALINA,
	signal: -ZDROJ / V_VZDUCH + SKLUZ + 0.5,
};
export const POSLEDNI = zpozdeni.kapalina(DELKA);

/** Paměť zdroje: kdy začal, zesílil, ztichl. `od` = místo, kde vlna při zapnutí začíná. */
export function pamet() {
	let h = [{ t: -1e9, z: 0, a: 0 }];
	const v = (t) => { let i = h.length - 1; while (i > 0 && h[i].t > t) i--; const q = h[i]; return q.z + (q.a - q.z) * S((t - q.t) / NABEH); };
	return {
		v, get cil() { return h[h.length - 1].a; }, get zmena() { return h[h.length - 1].t; },
		nastav(t, a) { h.push({ t, z: v(t), a }); if (h.length > 40) h.shift(); },
		znovu(t, a) { h = [{ t: -1e9, z: 0, a: 0 }, { t, z: 0, a }]; },
		ustalene(a) { h = [{ t: -1e9, z: a, a }]; },
	};
}
/** Pootočení v čase t v místě se zpožděním d; z = zpoždění místa, kde vlna začínala. */
export const vychylka = (p, t, d, z) => p.v(t - Math.max(0, d - z)) * Math.sin(OMEGA * (t - d));

/** Bod pevně spojený s kladívkem nebo kovadlinkou po pootočení o uhel (kladný = dovnitř ucha). */
export const otoc = ([x, y], uhel) => { const c = Math.cos(uhel), s = Math.sin(uhel), a = x - OSA[0], b = y - OSA[1]; return [OSA[0] + a * c - b * s, OSA[1] + a * s + b * c]; };
const L = OKENKO.x - KLOUB[0];
/** Třmínek: hlavička jde s kovadlinkou, deska jen dovnitř a ven v ose okénka. posun = o kolik, naklon = nepatrné naklopení. */
export function trminek(uhel) {
	const [hx, hy] = otoc(KLOUB, uhel), dy = hy - OKENKO.y;
	return { posun: hx + Math.sqrt(L * L - dy * dy) - OKENKO.x, naklon: -Math.asin(dy / L), kloub: [hx, hy] };
}
/** Posun kapaliny podél trubice ve vzdálenosti s: u okénka stejný jako třmínek, dál slábne. */
export const kapalina = (p, t, s, z) => trminek(vychylka(p, t, zpozdeni.kapalina(s), z)).posun * (1 - (0.45 * s) / DELKA);
