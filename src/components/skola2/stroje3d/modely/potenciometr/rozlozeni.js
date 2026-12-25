// Reostat a otočný potenciometr: kam jede která součástka při rozložení. Jen čísla, bez three.js.
// Vodiče zůstanou ležet na desce, žárovka nebo voltmetr odjede vlevo, baterie a spínač vpravo, reostat se zvedne po částech.
import { druh } from './rozmery.js';

export const SLOZENO = 0.02; // do téhle hodnoty posuvníku je obvod složený; pak je rozpojený a proud v něj nejde
const VEDLE = { zarovka: [-3.6, 0, -0.6], voltmetr: [-2.9, 0, -0.6], zdroj: [5.1, -0.35, -0.6], spinac: [2.8, 1.9, -0.6], vodice: [0, 0, 0] };
const KONCE = {
	reostat: { ...VEDLE, nosic: [0, 0.45, 0], drat: [0, 2.4, 0], jezdec: [0, 3, 0], svorky: [0, 0, 0], hridelka: [0, 0, 0], pouzdro: [0, 0, 0] },
	otocny: { ...VEDLE, svorky: [0, 0.5, 0], nosic: [0, 2.3, 0], drat: [0, 3.4, 0], pouzdro: [-3.9, 1.2, 0], jezdec: [3.6, 1.6, 0], hridelka: [3.6, 2.2, 0] },
};
/** Svorky reostatu nejsou pohromadě, každá jede zvlášť. */
export const SVORKY = { leva: [-0.7, 0.3, 0], prava: [0.7, 0.3, 0], jezdec: [0, 1.1, 0] };
/** Konečný posun dílů pro první variantu; ostatní počítá `posun`. */
export const KONEC = KONCE.reostat;
/** Zastávky na cestě [poloha posuvníku, bod], aby jeden díl neprojel druhým. Díly, které tu nejsou, jedou rovně. */
const CESTY = {
	oba: { spinac: [[0.3, [0.84, 1.9, -0.18]]], zdroj: [[0.25, [0, 0, 0]], [0.9, [5.1, 0, -0.6]]] }, // spínač se nejdřív zvedne, pak pod ním projede baterie
	reostat: {},
	otocny: { // nejdřív knoflík a pouzdro, potom jezdec, nakonec drát s nosičem
		hridelka: [[0.25, [0, 2.2, 0]], [0.6, [3.6, 2.2, 0]]], pouzdro: [[0.25, [0, 1.6, 0]], [0.6, [-3.9, 1.6, 0]]],
		jezdec: [[0.35, [0, 0, 0]], [0.5, [0, 0.6, 0]], [0.75, [3.6, 0.6, 0]]], drat: [[0.65, [0, 0, 0]]], nosic: [[0.65, [0, 0, 0]]], svorky: [[0.65, [0, 0, 0]]],
	},
};
export function posun(id, varianta, t) {
	const v = druh(varianta), body = [[0, [0, 0, 0]], ...(CESTY[v][id] ?? CESTY.oba[id] ?? []), [1, KONCE[v][id]]];
	let i = 1; while (i < body.length - 1 && t > body[i][0]) i++;
	const [[t0, a], [t1, b]] = [body[i - 1], body[i]], k = (t - t0) / (t1 - t0);
	return a.map((x, j) => x + (b[j] - x) * k);
}

/** Místa jmenovek v rozloženém pohledu [bod, 'nahore' | 'dole']; díly, které tu nejsou, ji mají u svého kraje. */
export const JMENOVKY = {
	reostat: { drat: [[-3.4, 2.8, -1.2], 'nahore'], nosic: [[0, 1.3, -0.4], 'nahore'], jezdec: [[-2.2, 5.7, -1.2], 'nahore'], svorky: [[-4.3, 0.9, -0.3], 'nahore'], vodice: [[-3.1, 0.1, 1.9], 'nahore'] },
	otocny: { drat: [[0, 4.1, -2.7], 'nahore'], nosic: [[0, 2.25, -0.9], 'nahore'], jezdec: [[3.7, 2, -1.2], 'dole'], svorky: [[1.75, 0.1, 0.3], 'nahore'], vodice: [[-2.4, 0.1, 1.6], 'nahore'], hridelka: [[2.4, 2.6, -1.2], 'nahore'], pouzdro: [[-3.9, 2.2, -1.2], 'nahore'] },
};
/** Kde se do obrazu vejdou celé názvy, je jmenovka hřídelky nad knoflíkem; v malém obraze by ležela pod tlačítky lupy. Jmenovka svorek s celým názvem stojí vpravo od nich, jinak by zakryla pravou svorku; v obraze užším než `uzsi` o kus dál. */
export const VELKY = { sirka: 560, vyska: 300, hridelka: [[3.9, 3.4, -1.2], 'nahore'], uzsi: 800, svorky: { 2: [[2.45, 0.1, 0.3], 'nahore'], 3: [[2.25, 0.2, 0.3], 'nahore'] } };
/** Okna, kde jsou jmenovky jen čísla (stejná podmínka platí ve stylu). */
export const JEN_CISLA = '(max-width:767px),(max-height:700px),(min-width:1000px) and (max-width:1279px)';
export const VZDY_DOLE = ['zarovka', 'voltmetr', 'zdroj'];

const ROZLOZENY = { reostat: [[-6.6, -1.1, 1], [6.9, 6.2, 1]], otocny: [[-6.6, -1.1, 1], [6.9, 5, 1]] };
/** Prostor pro záběr kamery: od složeného obvodu k rozloženému. Na telefonu je nahoře místo pro tlačítka lupy. */
export const zaber = (varianta, t, slozeny, telefon) => { const [a, b] = ROZLOZENY[druh(varianta)], cil = telefon ? [a, [b[0], b[1] + 2, b[2]]] : [a, b], k = Math.min(1, t / 0.6); return slozeny.map((b, i) => b.map((x, j) => x + (cil[i][j] - x) * k)); };
