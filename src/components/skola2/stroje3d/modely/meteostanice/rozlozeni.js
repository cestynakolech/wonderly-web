// Meteorologická stanice: kam jede který díl při rozložení. Jen čísla, bez three.js.
// Přístroje se od sebe odsunou a jejich části vyjedou ven: teploměr a vlhkoměr z budky, kříž a korouhev nad stožár, odměrná nádoba a papírek vedle svého přístroje.
export const SLOZENO = 0.02; // do téhle hodnoty posuvníku je stanice složená; pak na ní neběží počasí
export const KONEC = {
	budka: [-1, 0, 0], teplomer: [-1.21, 1.35, 0], vlhkomer: [-0.72, 1.35, 0], stozar: [-0.15, 0, 0], kriz: [-0.15, 0.45, 0], korouhev: [-0.15, 0.45, 0],
	srazkomer: [0.8, 0, 0], odmerka: [1.8, 0, 0], heliograf: [0.85, 0, 0], papir: [0.85, 1.35, 0],
};
/** Zastávky na cestě [poloha posuvníku, bod], aby jeden díl neprojel druhým. Díly, které tu nejsou, jedou rovně. */
const CESTY = {
	teplomer: [[0.15, [-0.15, 0, 0]], [0.45, [-0.45, 0, 0.9]], [0.8, [-1.1, 1.35, 0.9]]], vlhkomer: [[0.15, [-0.15, 0, 0]], [0.45, [-0.45, 0, 0.9]], [0.8, [-0.68, 1.35, 0.9]]], // dveřmi ven a nahoru
	odmerka: [[0.45, [0.36, 0, 0.8]]], // výřezem v plášti
	papir: [[0.4, [0.34, 0, -0.6]], [0.8, [0.68, 1.35, -0.6]]], // dozadu od koule a nahoru
};
export function posun(id, t) {
	const body = [[0, [0, 0, 0]], ...(CESTY[id] ?? []), [1, KONEC[id]]];
	let i = 1; while (i < body.length - 1 && t > body[i][0]) i++;
	const [[t0, a], [t1, b]] = [body[i - 1], body[i]], k = (t - t0) / (t1 - t0);
	return a.map((x, j) => x + (b[j] - x) * k);
}

/** Místa jmenovek v rozloženém pohledu [bod, 'nahore' | 'dole']. */
export const JMENOVKY = {
	budka: [[-3.1, -0.05, 0.6], 'dole'], teplomer: [[-3.4, 3.95, 0.2], 'nahore'], vlhkomer: [[-2.38, 3.95, 0.2], 'nahore'], stozar: [[-0.6, -0.05, 0.5], 'dole'], kriz: [[-1.15, 3.95, 0.2], 'nahore'], korouhev: [[-0.05, 3.95, 0.2], 'nahore'],
	srazkomer: [[2.52, 1.6, 0.3], 'nahore'], odmerka: [[3.52, 0, 0.45], 'dole'], heliograf: [[1.2, -0.05, 0.1], 'dole'], papir: [[1.2, 2.75, -0.5], 'nahore'],
};
const ROZLOZENY = [[-4, 0, 0.2], [3.8, 4.4, 0.2]];
/** Prostor pro záběr kamery: od přístroje, na který se žák díval, k celé rozložené stanici. Na telefonu je nahoře místo pro tlačítka lupy. */
export const zaber = (t, slozeny, telefon) => { const [a, b] = ROZLOZENY, cil = telefon ? [a, [b[0], b[1] + 0.8, b[2]]] : [a, b], k = Math.min(1, t / 0.6); return slozeny.map((s, i) => s.map((x, j) => x + (cil[i][j] - x) * k)); };
