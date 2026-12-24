// Děj první pomoci podle fáze 0 až 1, čistý výpočet bez three.js (zkouší ho testy/fyzika.mjs). Úsek 1 (vypnout nejde) je jiný případ; úseky 2 a 3 navazují na úsek 0: proud vypnul jistič, drát leží na původním místě a dospělý s tyčí stojí stranou.
export const M = 0.5; // postavy v místnosti jsou poloviční proti velké postavě
export const USEKY = [[0, 0.25], [0.25, 0.5], [0.5, 0.7], [0.7, 1]]; // vypnout, nejde vypnout, volat, stlačovat hrudník
export const STLACENI = 7, KLEKNE = 0.77, JISTIC = { x: -3.2, y: 2.1, z: -1.35 };
export const ZRANENY = { x: -1, z: 0.55, hrud: -1 + 4.05 * M, ruka: [-1 + 3.75 * M, 0.55 + 2.3 * M] }; // leží na zádech, hlavou doprava, levou ruku má k divákovi
export const DOSPELY = { z: 1.2, daleko: 4.35, blizko: 3.45 };
const hladce = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const cesta = (body, t) => { const u = Math.min(0.99999, Math.max(0, t)) * (body.length - 1), i = Math.floor(u), k = u - i, [a, b] = [body[i], body[i + 1]]; return { x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k, ry: Math.atan2(b[0] - a[0], b[1] - a[1]) }; };
const STRED = [-1.9, 0.9], U_JISTICE = [JISTIC.x + 1.5 * M, JISTIC.z + 0.2 + 1.0 * M], U_ZRANENEHO = [ZRANENY.hrud, ZRANENY.z - 1.74 * M];

export function dej(f) {
	const s = { usek: USEKY.findIndex(([a, b]) => f >= a && f < b), paka: 1, proud: true, drat: f < 0.5 ? hladce(0.4, 0.47, f) : 0, stlaceni: 0, telefon: 'ruka' }, z = {};
	if (s.usek < 0) s.usek = 3;
	if (s.usek === 0) { // dojde k jističi a vypne ho
		if (f < 0.1) Object.assign(z, cesta([STRED, U_JISTICE], hladce(0, 0.1, f)), { poza: 'stoji' }); else Object.assign(z, { x: U_JISTICE[0], z: U_JISTICE[1], ry: Math.PI, poza: 'jistic' });
		s.paka = 1 - hladce(0.14, 0.17, f); s.drat = 0;
	} else if (s.usek === 1) { // vypnout nejde: zůstane stranou a přivolá dospělého
		if (f < 0.31) Object.assign(z, cesta([U_JISTICE, STRED], hladce(0.25, 0.31, f)), { poza: 'stoji' }); else Object.assign(z, { x: STRED[0], z: STRED[1], ry: 1.2, poza: 'stoji' });
	} else if (s.usek === 2) { Object.assign(z, { x: STRED[0], z: STRED[1], ry: 0.25, poza: 'vola' }); s.paka = 0; } else {
		s.paka = 0;
		if (f < KLEKNE) Object.assign(z, cesta([STRED, [-1.5, U_ZRANENEHO[1]], [-0.3, U_ZRANENEHO[1]], U_ZRANENEHO], hladce(0.7, KLEKNE, f)), { poza: 'stoji' });
		else { Object.assign(z, { x: U_ZRANENEHO[0], z: U_ZRANENEHO[1], ry: 0, poza: 'kleci' }); s.telefon = 'zem'; s.stlaceni = (1 - Math.cos((2 * Math.PI * STLACENI * (f - KLEKNE)) / (1 - KLEKNE))) / 2; }
	}
	s.proud = s.paka > 0.5;
	s.zachrance = z;
	const prisel = f < 0.5 ? hladce(0.27, 0.34, f) : 0, sklon = f < 0.5 ? hladce(0.34, 0.39, f) : 0;
	s.dospely = { x: DOSPELY.daleko + (DOSPELY.blizko - DOSPELY.daleko) * prisel, z: DOSPELY.z, uhel: 0.245 + 0.47 * s.drat, sklon }; // uhel = o kolik je natočený dopředu od směru doleva
	return s;
}
/** Tyč v rukou dospělého, v jeho souřadnicích (dopředu je +z): dolní a horní konec. Sklopená dosáhne na drát. */
export const TYC = { rukojet: [0, 3.28 * M, 0.92 * M], delka: 3 };
export function tyc(sklon) { const dolu = 1.56 + 0.86 * sklon, u = Math.acos(Math.min(1, (TYC.rukojet[1] - 0.09) / dolu)), [x, y, z] = TYC.rukojet, nahoru = TYC.delka - dolu; return [[x, y - dolu * Math.cos(u), z + dolu * Math.sin(u)], [x, y + nahoru * Math.cos(u), z - nahoru * Math.sin(u)]]; }
/** Místo na podlaze, kde je konec sklopené tyče. */
export function hrotTyce(d) { const [, , z] = tyc(d.sklon)[0], u = d.uhel; return [d.x - z * Math.cos(u), d.z + z * Math.sin(u)]; }
/** Osa drátu na podlaze. posun 0 = leží u ruky, 1 = odsunutý. */
export function drat(posun) {
	const Y = 0.07, [rx, rz] = ZRANENY.ruka, d = [0.62 * posun, 0.98 * posun];
	const b = [[rx + 0.02, rz + 0.13, 1], [rx + 0.35, rz + 0.17, 1], [rx + 1.1, rz + 0.5, 0.85], [rx + 2.3, rz + 0.85, 0.35], [5, rz + 1.05, 0]];
	return b.map(([x, z, k]) => [x + d[0] * k, Y, z + d[1] * k]);
}
