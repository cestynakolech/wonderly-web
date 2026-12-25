// Jízdní kolo: rozměry a pohyb. Jen výpočty, bez three.js. Jednotka = metr, x = směr jízdy, y nahoru, 0 = silnice, z k divákovi.
export const TAU = Math.PI * 2;
const mez = (x, a, b) => Math.min(b, Math.max(a, x));
export const plynule = (t) => (1 - Math.cos(Math.PI * mez(t, 0, 1))) / 2;

/** Jedna otáčka kola = přesně 2 m silnice, tolik ujede kolo za jeden cyklus. */
export const JIZDA = 2;
export const R = JIZDA / TAU;
export const K = {
	pneu: 0.026, vzduch: 0.018, rafek: 0.262, ventilek: 0.235, odrazka: 0.1175,  // poloměry: průřez pneumatiky a vzduchu; vzdálenost od osy (odrazka v polovině)
	zadni: [-0.5, R], predni: [0.5, R],                                          // osy kol
	zubyVpredu: 36, zubyVzadu: 18, clanek: 0.016, clanku: 80,                    // převod 2 : 1, rozteč a počet článků řetězu
	klika: 0.15, stredY: 0.275, retezZ: 0.052, klikaZ: 0.078, pedalZ: 0.135,
	hlavaDole: [0.375, 0.665], hlavaNahore: [0.343, 0.77], zdvih: 0.09,          // zdvih = o kolik drží stojan kolo nad zemí
};
export const r1 = (K.zubyVpredu * K.clanek) / TAU, r2 = (K.zubyVzadu * K.clanek) / TAU; // roztečné poloměry převodníku a pastorku

// ── řetěz: dvě tečny a dva oblouky; vzdálenost os vychází z celého počtu článků ──
const uhelB = (c) => Math.asin((r1 - r2) / c);
export const delkaRetezu = (c) => 2 * c * Math.cos(uhelB(c)) + r1 * (Math.PI + 2 * uhelB(c)) + r2 * (Math.PI - 2 * uhelB(c));
export const rozestup = (() => { let a = 0.2, b = 0.8; for (let i = 0; i < 60; i++) { const c = (a + b) / 2; if (delkaRetezu(c) < K.clanku * K.clanek) a = c; else b = c; } return (a + b) / 2; })();
export const STRED = [K.zadni[0] + Math.sqrt(rozestup ** 2 - (R - K.stredY) ** 2), K.stredY]; // osa klik
K.sedlovka = [STRED[0] - 0.135, 0.715];
const B = uhelB(rozestup), osa = Math.atan2(STRED[1] - R, STRED[0] - K.zadni[0]), tecna = rozestup * Math.cos(B);
const USEKY = [tecna, r1 * (Math.PI + 2 * B), tecna, r2 * (Math.PI - 2 * B)], CELY = K.clanku * K.clanek;
const nahore = osa + Math.PI / 2 + B, dole = osa - Math.PI / 2 - B; // směry od os k bodům, kde řetěz nabíhá
const kruh = (s, r, u) => [s[0] + r * Math.cos(u), s[1] + r * Math.sin(u)];
/** Bod řetězu ve vzdálenosti s; řetěz jde nahoře dopředu a dole dozadu. */
export function bodRetezu(s) {
	s = ((s % CELY) + CELY) % CELY;
	if (s < USEKY[0]) { const a = kruh(K.zadni, r2, nahore), b = kruh(STRED, r1, nahore), k = s / USEKY[0]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }
	s -= USEKY[0]; if (s < USEKY[1]) return kruh(STRED, r1, nahore - s / r1);
	s -= USEKY[1]; if (s < USEKY[2]) { const a = kruh(STRED, r1, dole), b = kruh(K.zadni, r2, dole), k = s / USEKY[2]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }
	return kruh(K.zadni, r2, dole - (s - USEKY[2]) / r2);
}
/** Úhel, ve kterém je při nulovém natočení mezera mezi zuby, aby do ní sedl článek. */
export const mezera = { vpredu: nahore - (Math.ceil(USEKY[0] / K.clanek) * K.clanek - USEKY[0]) / r1, vzadu: dole - (Math.ceil((USEKY[0] + USEKY[1] + USEKY[2]) / K.clanek) * K.clanek - USEKY[0] - USEKY[1] - USEKY[2]) / r2 };

/** Natočení všeho po ujeté (nebo na stojanu odtočené) vzdálenosti d. Záporný úhel = po směru hodin, kolo jede doprava. */
export function otoceni(d) {
	const kolo = -d / R;
	return { kolo, retez: -kolo * r2, klika: (kolo * r2) / r1 };
}
/** Bod na zadním kole vůči jeho ose; při d = 0 je dole. */
export const bodKola = (d, r) => { const u = -Math.PI / 2 - d / R; return [r * Math.cos(u), r * Math.sin(u)]; };
/** Střed pedálu vůči kolu, strana 1 = pravá (blíž), −1 = levá. */
export const pedal = (d, strana) => { const u = Math.PI / 2 + otoceni(d).klika + (strana > 0 ? 0 : Math.PI); return [STRED[0] + K.klika * Math.cos(u), STRED[1] + K.klika * Math.sin(u)]; };

// ── jezdec: kyčel, ramena a ruce drží, nohy šlapou ──
export const J = { kycel: [-0.232, 0.91, 0.08], rameno: [0.02, 1.27, 0.16], ruka: [0.27, 0.885, 0.25], hlava: [0.085, 1.47, 0], stehno: 0.375, lytko: 0.365, paze: 0.26, predlokti: 0.25, kotnik: [-0.07, 0.085], bod: [0.085, 1.45] };
/** Kloub mezi a a b, délky kostí l1 a l2, ohnutý směrem `kam`. */
export function kloub(a, b, l1, l2, kam) {
	const d = b.map((x, i) => x - a[i]), l = Math.hypot(...d), u = d.map((x) => x / l), k = (l1 * l1 - l2 * l2 + l * l) / (2 * l), v = Math.sqrt(Math.max(0, l1 * l1 - k * k));
	const s = kam.reduce((q, x, i) => q + x * u[i], 0), p = kam.map((x, i) => x - s * u[i]), m = Math.hypot(...p);
	return a.map((x, i) => x + u[i] * k + (p[i] / m) * v);
}
export function noha(d, strana) {
	const [px, py] = pedal(d, strana), kotnik = [px + J.kotnik[0], py + J.kotnik[1], strana * K.pedalZ], kycel = [J.kycel[0], J.kycel[1], strana * J.kycel[2]];
	return { kycel, kotnik, pedal: [px, py, strana * K.pedalZ], koleno: kloub(kycel, kotnik, J.stehno, J.lytko, [1, 0.25, 0]) };
}

// ── kde je co na obrazovce ──
/** Poloha kola při jízdě po stojící silnici: −1 až 1 m, pak jízda začíná znovu. */
export const naSilnici = (cykly) => -JIZDA / 2 + JIZDA * (((cykly % 1) + 1) % 1);
export const STROM = 0.8, OKRAJ = 1.95, STROM_OD = 1.3, STROM_DO = 1.55;
/** Posun krajiny: o co ujelo kolo, o to je krajina vůči němu pozadu. */
export const krajina = (xKola, cykly) => xKola - JIZDA * cykly;
/** Nejmenší posun se stejným obrazem (krajina se opakuje po 2 m), od −1 do 1. */
export const zbytek = (x, po = JIZDA) => x - po * Math.round(x / po);
