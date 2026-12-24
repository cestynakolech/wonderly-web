// Rozměry, cesty proudu a dráhy dílů při rozložení. Jen čísla, bez three.js: používá je model, náhradní obrázek i zkoušky.
// Suchý článek leží podél osy x, dno zinkové nádoby (záporný pól) je vlevo, čepička (kladný pól) vpravo.
export const NAPETI = { clanek: 1.5, baterie: 4.5 };
export const CLANEK = {
	zinek: [[-1.5, 0], [-1.5, 1], [1.3, 1], [1.3, 0.9], [-1.38, 0.9], [-1.38, 0]],
	pasta: [[-1.38, 0], [-1.38, 0.9], [0.95, 0.9], [0.95, 0.6], [-1.2, 0.6], [-1.2, 0]],
	oxid: [[-1.2, 0], [-1.2, 0.6], [0.95, 0.6], [0.95, 0.2], [-1, 0.2], [-1, 0]],
	izolace: [[0.95, 0.2], [0.95, 0.9], [1.2, 0.9], [1.2, 0.2]],
	tycinka: [[-1, 0], [-1, 0.2], [1.4, 0.2], [1.4, 0]],
	cepicka: [[1.33, 0], [1.33, 0.32], [1.36, 0.35], [1.53, 0.35], [1.57, 0.31], [1.57, 0.17], [1.66, 0.15], [1.68, 0.12], [1.68, 0]],
};
// plochá baterie: tři stejné články nastojato, zmenšené
export const MERITKO = 0.62, STREDY = [-1.65, 0, 1.65], R = MERITKO, VRCH = 1.68 * MERITKO;
export const OBAL = { x: 2.65, z: 0.82, dole: -1.12, nahore: 1.2, tl: 0.12 };
export const VYVOD = { minus: { x: STREDY[0] - R - 0.03, nahore: 2.2 }, plus: { x: STREDY[2], nahore: 1.78 } };

/** Obvody: `cesta` vede od záporného pólu ke kladnému, tedy tak, jak jdou elektrony. */
export const OBVOD = {
	clanek: { spinac: [0.45, 1.45], zarovka: -1, y: 2.1, cesta: [[-1.5, 0], [-2.4, 0], [-2.4, 2.1], [2.4, 2.1], [2.4, 0], [1.68, 0]],
		sipky: [[2.82, 1.05, 0, 1], [-0.12, 1.8, -1, 0], [-2.82, 1.05, 0, -1]] },
	baterie: { spinac: [0.6, 1.6], zarovka: -1.15, y: 3.2, cesta: [[VYVOD.minus.x - 0.03, 2.02, 0], [-3.2, 2.02], [-3.2, 3.2], [3.2, 3.2], [3.2, 1.6], [VYVOD.plus.x + 0.03, 1.6]],
		sipky: [[3.62, 2.4, 0, 1], [-0.12, 2.9, -1, 0], [-3.62, 2.6, 0, -1]] },
};

// ── rozložení: nejdřív se odpojí obvod, teprve potom se rozjedou díly, aby jeden neprojížděl druhým ──
export const ODPOJENI = 0.25;
const po = (a, b) => (t) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const zdvih = po(0, ODPOJENI), zbytek = po(ODPOJENI, 1), vpravo = po(ODPOJENI, 0.7), dolu = po(0.7, 1);
const rovne = (x, y) => (t) => [x * zbytek(t), y * zbytek(t), 0];
export const DRAHY = {
	zinek: rovne(-5.1, 0), pasta: rovne(-1.67, 0), oxid: rovne(1.23, 0), izolace: rovne(1.98, 0), uhlik: rovne(4.93, 0), obvod: (t) => [0, 1.6 * zdvih(t), 0],
	clanky: () => [0, 0, 0], propojky: rovne(0, 1.15), vyvody: rovne(0, 1.15), obal: (t) => [0, -2.75 * t, 0],
	obvod2: (t) => [6.35 * vpravo(t), 2 * zdvih(t) - 4.3 * dolu(t), 0],
};
/** Obálky dílů ve složeném stavu [od, do] pro záběr kamery. */
const OBALKY = {
	clanek: { zinek: [[-1.5, -1, -1], [1.3, 1, 1]], pasta: [[-1.38, -0.9, -0.9], [0.95, 0.9, 0.9]], oxid: [[-1.2, -0.6, -0.6], [0.95, 0.6, 0.6]], uhlik: [[-1, -0.35, -0.35], [1.68, 0.35, 0.35]], obvod: [[-2.95, -0.2, -0.5], [2.95, 3.5, 0.5]] },
	baterie: { clanky: [[-2.27, -0.93, -0.62], [2.27, 1.04, 0.62]], vyvody: [[-2.35, 0.2, -0.2], [1.8, 2.2, 0.2]], obal: [[-OBAL.x, OBAL.dole, -OBAL.z], [OBAL.x, OBAL.nahore, OBAL.z]], obvod2: [[-3.75, 1.5, -0.5], [3.75, 4.6, 0.5]] },
};
export function obalka(varianta, t) {
	const od = [9, 9, 9], ven = [-9, -9, -9];
	for (const [id, [a, b]] of Object.entries(OBALKY[varianta])) { const p = DRAHY[id](t); for (let i = 0; i < 3; i++) { od[i] = Math.min(od[i], a[i] + p[i]); ven[i] = Math.max(ven[i], b[i] + p[i]); } }
	return [od, ven];
}

/** Lomená čára se zaoblenými rohy a čtení místa a směru ve vzdálenosti d od začátku. */
export function cesta(body, r = 0.22) {
	const v = body.map(([x, y]) => [x, y]), b = [v[0]], delkaUseku = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
	for (let i = 1; i < v.length - 1; i++) {
		const [p, q, s] = [v[i - 1], v[i], v[i + 1]], a = delkaUseku(p, q), c = delkaUseku(q, s), k = Math.min(r, a / 2, c / 2);
		const od = q.map((x, j) => x + ((p[j] - x) * k) / a), ke = q.map((x, j) => x + ((s[j] - x) * k) / c);
		for (let j = 0; j <= 6; j++) { const t = j / 6; b.push([0, 1].map((o) => (1 - t) ** 2 * od[o] + 2 * t * (1 - t) * q[o] + t * t * ke[o])); }
	}
	b.push(v[v.length - 1]);
	const d = [0]; for (let i = 1; i < b.length; i++) d.push(d[i - 1] + delkaUseku(b[i - 1], b[i]));
	return { body: b, delka: d[d.length - 1], misto(q) { let i = 1; while (i < d.length - 1 && d[i] < q) i++; const l = d[i] - d[i - 1] || 1, s = [0, 1].map((o) => (b[i][o] - b[i - 1][o]) / l); return { bod: [0, 1].map((o) => b[i - 1][o] + s[o] * (q - d[i - 1])), smer: s }; } };
}
