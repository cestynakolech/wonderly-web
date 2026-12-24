// Optická lavice: výpočet obrazu a paprsků. Jen čísla (v cm), bez three.js: používá je model, náhradní obrázek i zkoušky.
// Osa x je optická osa. Zrcadlo nebo čočka je v bodě 0, předmět vlevo v x = −a. Zobrazovací rovnice 1/f = 1/a + 1/a′, tedy a′ = a · f / (a − f).
export const F = 12, R = 24, VYSKA = 4.5;                    // ohnisková vzdálenost, poloměr křivosti, výška svíčky nad osou
export const MISTA = [6, 12, 18, 24, 30];                    // zarážky svíčky: vzdálenost skutečného obrazu vychází vždy celá
export const STINITKO = { od: 12, do: 38, krok: 2, pul: 11 }; // posuv stínítka a polovina jeho strany
export const OTVOR = { zrcadlo: 10.5, cocka: 8.5 }, PRSTENEC = 7; // poloměr zrcadla a čočky; kružnice, na kterou míří kreslené paprsky
export const KONEC = 12.5;                                   // dál od osy se paprsky nekreslí
export const PRVKY = {
	dute: { f: F, zrcadlo: true, od: -38, do: 14 }, vypukle: { f: -F, zrcadlo: true, od: -33, do: 27 }, reflektor: { f: F, zrcadlo: true, bod: true, od: -38, do: 5 },
	spojka: { f: F, od: -33, do: 40 }, rozptylka: { f: -F, od: -33, do: 40 },
};

/** Obraz předmětu ve vzdálenosti a: druh, vzdálenost a2 (záporná = zdánlivý), zvětšení m (záporné = převrácený). */
export function obraz(f, a) {
	if (Math.abs(a - f) < 1e-6) return { druh: 'zadny', a2: Infinity, m: Infinity };
	const a2 = (a * f) / (a - f), m = -a2 / a, v = Math.abs(m);
	return { druh: a2 > 0 ? 'skutecny' : 'zdanlivy', a2, m, velikost: Math.abs(v - 1) < 1e-6 ? 'stejny' : v > 1 ? 'zvetseny' : 'zmenseny' };
}
/** Kde obraz leží na ose x: skutečný před zrcadlem nebo za čočkou, zdánlivý naopak. */
export const mistoObrazu = (prvek, a) => (PRVKY[prvek].zrcadlo ? -1 : 1) * obraz(PRVKY[prvek].f, a).a2;

/** Kulová plocha zrcadla: x podle vzdálenosti od osy; okraj dutého je blíž k předmětu, okraj vypuklého dál. */
export const plochaZrcadla = (f, q) => -Math.sign(f) * (R - Math.sqrt(R * R - q * q));

/**
 * Paprsek z bodu [y, z] ve vzdálenosti a (a = null: rovnoběžný s osou) na místo q = [y, z] zrcadla nebo čočky.
 * Vrací místo odrazu nebo lomu Q a směr dál. Směr plyne přímo ze zobrazovací rovnice, platí tedy i s předmětem v ohnisku.
 */
export function paprsek(prvek, a, bod, q) {
	const { f, zrcadlo } = PRVKY[prvek], sm = [0, 1].map((i) => (a === null ? 0 : (q[i] - bod[i]) / a) - q[i] / f), dir = [zrcadlo ? -1 : 1, ...sm];
	let t = 0; // u zrcadla začíná odražený paprsek na jeho zakřivené ploše
	if (zrcadlo) for (let k = 0; k < 15; k++) t = -plochaZrcadla(f, Math.min(R, Math.hypot(q[0] + sm[0] * t, q[1] + sm[1] * t)));
	return { Q: [dir[0] * t, q[0] + sm[0] * t, q[1] + sm[1] * t], dir };
}
export const naPaprsku = ({ Q, dir }, t) => Q.map((v, i) => v + dir[i] * t);
/** Kam až paprsek kreslit: na konec lavice, na stínítko, nebo dokud se příliš nevzdálí od osy. */
export function konec(prvek, p, s = null) {
	const { zrcadlo, od, do: kam } = PRVKY[prvek]; let t = zrcadlo ? -od + p.Q[0] : kam - 1;
	if (s !== null && s < t && naPaprsku(p, s).slice(1).every((v) => Math.abs(v) <= STINITKO.pul)) t = s;
	for (const i of [1, 2]) if (Math.abs(p.dir[i]) > 1e-9) { const k = (Math.sign(p.dir[i]) * KONEC - p.Q[i]) / p.dir[i]; if (k > 0) t = Math.min(t, k); }
	return naPaprsku(p, Math.max(0, t));
}
/** Význačné paprsky z vrcholu svíčky: místo, kde dopadnou. Ohniskový jde (sám nebo prodloužený) ohniskem, středový středem čočky. */
export function vyznacne(prvek, a) {
	const { f, zrcadlo } = PRVKY[prvek]; let y0 = VYSKA;
	if (zrcadlo) for (let k = 0; k < 20; k++) y0 += VYSKA - paprsek(prvek, a, [VYSKA, 0], [y0, 0]).Q[1]; // na zakřivenou plochu dopadne přesně ve výšce svíčky
	const v = [{ druh: 'rovnobezny', q: [y0, 0] }];
	if (!zrcadlo) v.push({ druh: 'stredovy', q: [0, 0] });
	else { const y = Math.abs(a - f) < 1e-6 ? Infinity : obraz(f, a).m * VYSKA; if (Math.abs(y) <= OTVOR.zrcadlo - 1) v.push({ druh: 'ohniskovy', q: [y, 0] }); }
	return v;
}
/** Místa, na která míří žluté paprsky. U zrcadla jsou pro svíčku kousek nad osou: tam se i skutečné kulové zrcadlo od výpočtu liší nejvýš o 3°. */
export const svazekR = (a) => PRSTENEC * (a === null ? 1 : Math.min(1, a / F)); // svazek kolem osy: blízká žárovka svítí jen na střed zrcadla
export function zlute(prvek, a) {
	const osove = a === null || PRVKY[prvek].bod, r = svazekR(a);
	const kruh = (stred, r, k, od = 0) => Array.from({ length: k }, (_, i) => [stred + r * Math.sin((2 * Math.PI * i) / k + od), r * Math.cos((2 * Math.PI * i) / k + od)]);
	return osove ? [...kruh(0, r, 8), ...kruh(0, r / 2, 4, Math.PI / 4)] : PRVKY[prvek].zrcadlo ? kruh(3, 4, 8) : kruh(0, PRSTENEC, 8);
}
/** Co je na stínítku ve vzdálenosti s: měřítko (záporné = převrácené svisle i stranově) a průměr rozmazání každého bodu. */
export function naStinitku(prvek, a, s) {
	const b = a === null ? 1 / PRVKY[prvek].f : 1 / PRVKY[prvek].f - 1 / a; // 1/a′
	return { meritko: a === null ? 0 : -s / a, rozmazani: 2 * PRSTENEC * Math.abs(1 - s * b) };
}
export const ostry = (prvek, a, s) => { const o = obraz(PRVKY[prvek].f, a); return o.druh === 'skutecny' && Math.abs(o.a2 - s) < 0.01; };
