// Stavebnice obvodu: kam jede která součástka při rozložení. Jen čísla, bez three.js.
// Odspodu: podložka, vodiče, baterie se spínačem, nahoře pojistka a to, co je ještě v obvodu. Žárovky se rozpadnou na části vlevo.
import { ZAROVKY, ZH } from './zapojeni.js';

export const SLOZENO = 0.02; // do téhle hodnoty posuvníku je obvod složený; pak je rozpojený a proud v něj nejde
const RADA = 2.1, NAHORE = 5.1, DOLE = -2.7, LEVA = -9.6, PRAVA = -7.1, ZDVIH = 1.5; // výšky řad, dolní konec žárovky, místa žárovek, výška přejezdu
/** Konečný posun dílů (žárovka platí pro zapojení s jednou žárovkou, ostatní opravuje `posun`). */
export const KONEC = {
	vodice: [0, 0, 0], baterie: [0, RADA, 0], spinac: [0.3, RADA, 0], pojistka: [-1.4, NAHORE, 0], uzly: [0, NAHORE, 0], zkrat: [0, NAHORE, 0], ampermetr: [0.7, NAHORE, 0], voltmetr: [2.5, NAHORE, 0],
	zarovka: [PRAVA - ZAROVKY.jedna[0][0], DOLE, 0], zarovka2: [PRAVA, DOLE, ZH],
};
/** O kolik se ještě zvlášť posunou části uvnitř dílu. */
export const CASTI = { clanky: [0, 0.95, 0], trubicka: [0, 0.8, 0], objimka: [0, 1.1, 0], patice: [0, 2.65, 0], vlakno: [0, 3.45, 0], banka: [0, 4.7, 0] };
export const PODLOZKA = -3.15;

const po = (a, b) => (t) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
const zdvih = po(0, 0.3), stranou = po(0.25, 0.7), zbytek = po(0.65, 1);
const naMisto = { zarovka: (v) => (ZAROVKY[v].length > 1 ? LEVA : PRAVA), zarovka2: () => PRAVA };
/** Posun dílu, aby jeden neprojel druhým: žárovky nejdřív nad ostatní a stranou, teprve pak se zvedne horní řada. */
export function posun(id, varianta, t) {
	if (naMisto[id]) {
		const [x, z] = ZAROVKY[varianta][id === 'zarovka' ? 0 : 1] ?? [0, 0];
		return [(naMisto[id](varianta) - x) * stranou(t), ZDVIH * zdvih(t) + (DOLE - ZDVIH) * zbytek(t), (ZH - z) * zbytek(t)];
	}
	const k = KONEC[id][1] === NAHORE ? zbytek(t) : t;
	return KONEC[id].map((x) => x * k);
}
/** Jmenovka pod žárovkou: samotná uhne podložce, levá ze dvou jede s ní (jádro ji počítá z místa samotné žárovky). */
export const jmenovkaZarovky = (varianta) => [ZAROVKY[varianta].length > 1 ? LEVA - PRAVA : -1.85, -0.6, 0];
/** Prostor pro záběr kamery: od složeného obvodu k rozloženému. Na telefonu je dole místo pro tlačítka lupy. */
export function zaber(varianta, t, slozeny, telefon) {
	const vlevo = naMisto.zarovka(varianta) - 4.2, dolu = telefon ? 1.5 : 0, cil = [[vlevo, -4 - dolu, 0], [6.2, 7.5 - dolu, 0]], k = Math.min(1, t / 0.6);
	return slozeny.map((b, i) => b.map((x, j) => x + (cil[i][j] - x) * k));
}
/** Názvy částí žárovky [text, výška] a místo vedle krajní žárovky. */
export const POPISKY = [['podstavec', 0.16, 0], ['objímka', 0.65, CASTI.objimka[1]], ['patice', 0.65, CASTI.patice[1]], ['vlákno', 1.4, CASTI.vlakno[1]], ['baňka', 1.7, CASTI.banka[1]]].map(([t, y, posunuti]) => [t, y + posunuti + DOLE]);
export const popiskyX = (varianta) => naMisto.zarovka(varianta) - 3.25;
