// Kudy vedou vodiče: pro každý úsek a fázi body závěsů. Bez three.js, aby trasu mohla měřit i zkouška.
const R = Math.SQRT1_2;
/** Transformátor: střed, natočení osy vstup → výstup (jednotkový vektor), rozměry. rada = směr, ve kterém jdou fáze za sebou. */
export const TRAFA = {
	trafo: { x: -4.1, z: -3, osa: [1, 0], rada: [0, 1], m: 1, vstup: { y: 1.3, roztec: 0.28 }, vystup: { y: 1.75, roztec: 0.44 } },
	rozvodna: { x: 6.3, z: -3, osa: [R, R], rada: [-R, R], m: 0.95, vstup: { y: 1.7, roztec: 0.44 }, vystup: { y: 1.45, roztec: 0.4 } },
	stanice: { x: 6.3, z: 2.1, osa: [-R, R], rada: [-R, -R], m: 0.85, vstup: { y: 1.4, roztec: 0.4 }, vystup: { y: 1.2, roztec: 0.32 } },
};
export const OD_STREDU = 0.36; // vzdálenost řady průchodek od středu nádoby
export function pruchodka(id, strana, k) {
	const t = TRAFA[id], q = t[strana], d = (strana === 'vstup' ? -1 : 1) * OD_STREDU * t.m, o = (k - 1) * q.roztec;
	return [t.x + t.osa[0] * d + t.rada[0] * o, q.y, t.z + t.osa[1] * d + t.rada[1] * o];
}
// stožáry: x, z, měřítko, směr řady fází
export const STOZAR = { zaves: 3, roztec: 0.85, vrch: 3.3, pas: 2.3 };
export const VELKE = [-2.1, 0.6, 3.3].map((x) => ({ x, z: -3, m: 1, rada: [0, 1] }));
export const STREDNI = [{ x: 6.3, z: -0.5, m: 0.7, rada: [-1, 0] }];
export const SLOUP = { zaves: 1.78, roztec: 0.36 };
export const SLOUPY = [3.9, 2.1, 0.3].map((x) => ({ x, z: 2.1, m: 1, rada: [0, -1] })); // na posledním je transformátor
export const PORTALY = {
	rozvodna: [{ x: 5.25, z: -3, y: 2.1, roztec: 0.55, rada: [0, 1] }, { x: 6.3, z: -1.95, y: 1.85, roztec: 0.5, rada: [-1, 0] }],
	stanice: [{ x: 6.3, z: 1.05, y: 1.75, roztec: 0.5, rada: [-1, 0] }, { x: 5.25, z: 2.1, y: 1.55, roztec: 0.4, rada: [0, -1] }],
};
const zaves = (s, k, y, roztec) => [s.x + s.rada[0] * (k - 1) * roztec, y, s.z + s.rada[1] * (k - 1) * roztec];
export const naStozaru = (s, k) => zaves(s, k, STOZAR.zaves * s.m, STOZAR.roztec * s.m);
export const naSloupu = (s, k) => zaves(s, k, SLOUP.zaves * s.m, SLOUP.roztec * s.m);
export const naPortalu = (p, k) => zaves(p, k, p.y, p.roztec);
export const TRAFO_SLOUP = { x: 0.3, z: 2.1, y: 0.95, vrch: 1.42, roztec: 0.24 }; // transformátor na sloupu
export const naTrafuSloupu = (k) => [TRAFO_SLOUP.x + 0.3, TRAFO_SLOUP.vrch, TRAFO_SLOUP.z - (k - 1) * TRAFO_SLOUP.roztec];

/** Úseky holých vodičů: id dílu → funkce fáze → body závěsů. */
export const VODICE = {
	trafo: (k) => [[-5.2, 1.05, -3 + (k - 1) * 0.28], pruchodka('trafo', 'vstup', k)],
	dalkove: (k) => [pruchodka('trafo', 'vystup', k), ...VELKE.map((s) => naStozaru(s, k)), naPortalu(PORTALY.rozvodna[0], k)],
	rozvodna: (k) => [naPortalu(PORTALY.rozvodna[0], k), pruchodka('rozvodna', 'vstup', k)],
	rozvodnaVen: (k) => [pruchodka('rozvodna', 'vystup', k), naPortalu(PORTALY.rozvodna[1], k)],
	stredni: (k) => [naPortalu(PORTALY.rozvodna[1], k), ...STREDNI.map((s) => naStozaru(s, k)), naPortalu(PORTALY.stanice[0], k)],
	stanice: (k) => [naPortalu(PORTALY.stanice[0], k), pruchodka('stanice', 'vstup', k)],
	staniceVen: (k) => [pruchodka('stanice', 'vystup', k), naPortalu(PORTALY.stanice[1], k)],
	mistni: (k) => [naPortalu(PORTALY.stanice[1], k), ...SLOUPY.map((s) => naSloupu(s, k))],
	naSloupu: (k) => [naSloupu(SLOUPY[2], k), naTrafuSloupu(k)],
};
/** Prověšený vodič mezi závěsy: body lomené čáry. */
export function pruves(zavesy, dilku = 10) {
	const b = [];
	for (let i = 1; i < zavesy.length; i++) {
		const [p, q] = [zavesy[i - 1], zavesy[i]], d = Math.hypot(p[0] - q[0], p[2] - q[2]), s = d > 1.2 ? 0.035 * d * d : 0;
		for (let j = i > 1 ? 1 : 0; j <= dilku; j++) { const t = j / dilku; b.push([0, 1, 2].map((o) => p[o] + (q[o] - p[o]) * t - (o === 1 ? 4 * s * t * (1 - t) : 0))); }
	}
	return b;
}
// ── kabely (izolované vodiče v jednom kabelu) ──
export const DUM = { x: -2.7, z: 2.3, sirka: 2.3, hloubka: 1.6, okap: 1.3, hreben: 2 };
export const DOMKY = [{ x: -5.7, z: 2.6 }].map((d) => ({ sirka: 1.5, hloubka: 1.2, okap: 0.85, hreben: 1.4, ...d }));
export const KABELY = {
	dum: [[TRAFO_SLOUP.x - 0.2, 1.15, TRAFO_SLOUP.z], [DUM.x + DUM.sirka / 2 - 0.12, DUM.hreben + 0.12, DUM.z]],
	domky: DOMKY.map((d) => [[DUM.x + DUM.sirka / 2 - 0.12, DUM.hreben + 0.12, DUM.z], [DUM.x - DUM.sirka / 2 + 0.12, DUM.hreben + 0.12, DUM.z], [d.x + 0.6, d.hreben + 0.1, d.z]]),
	vZemi: [[6.55, 0.42, 2.45], [6.7, 0.03, 2.7], [6.8, -0.06, 3.1], [6.8, -0.06, 4.3]], // z nádoby transformátoru do výkopu
};
/** Hlavní cesta energie: prostřední vodič celou sítí a kabel do domu. */
export const cestaEnergie = () => [...['trafo', 'dalkove', 'rozvodna', 'rozvodnaVen', 'stredni', 'stanice', 'staniceVen', 'mistni', 'naSloupu'].flatMap((u) => pruves(VODICE[u](1))), ...pruves(KABELY.dum)];
// ── srovnání dvou vedení ──
export const SROVNANI = { delka: 5.1, velkeZ: -1.7, maleZ: 1.9, velkeX: [-3.4, 0, 3.4], maleX: [-3.4, -1.13, 1.13, 3.4], mMale: 1.25, sloupekX: (z) => (z < 0 ? 6.9 : 5.8) };
export function vodicSrovnani(velke, k) {
	const S = SROVNANI, s = velke ? { z: S.velkeZ, m: 0.95, rada: [0, 1] } : { z: S.maleZ, m: S.mMale, rada: [0, 1] }, f = velke ? naStozaru : naSloupu;
	return [-S.delka, ...(velke ? S.velkeX : S.maleX), S.delka].map((x) => f({ ...s, x }, k));
}
