// Dráha paprsku počítaná vektorově ze zákona odrazu. Jen čísla, bez three.js: používá je model, náhradní obrázek i zkoušky.
// Paprsek letí od světlometu ve směru +x. Kout, zrcadlo i odrazka se otáčejí kolem svislé osy y, která prochází vrcholem koutu.
export const MAX_NATOCENI = 20;          // stupně na každou stranu, posuvník má celá čísla
export const HRANA = 2.2, MALA = 0.6;    // hrana velkého koutu a drobných koutů odrazky
export const ZRCADLO = 2.6;              // strana rovného zrcadla
export const SKLO = -7;                  // kde na ose x svítí sklo světlometu
export const SMER = [1, 0, 0];
export const POSUN = [1, 0];             // kudy jde paprsek vedle vrcholu koutu [y, z]
export const PORADI = [1, 2, 0];         // v tomhle pořadí paprsek plošky koutu zasáhne

export const krat = (a, k) => a.map((x) => x * k), plus = (a, b) => a.map((x, i) => x + b[i]), minus = (a, b) => a.map((x, i) => x - b[i]);
export const skal = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], delka = (a) => Math.sqrt(skal(a, a));
/** Otočení kolem svislé osy o úhel ve stupních. */
export function otoc([x, y, z], st) { const u = (st * Math.PI) / 180, c = Math.cos(u), s = Math.sin(u); return [x * c + z * s, y, z * c - x * s]; }
/** Zákon odrazu ve vektorech: složka ve směru kolmice se obrátí, zbytek zůstane. */
export const odraz = (smer, kolmice) => minus(smer, krat(kolmice, 2 * skal(smer, kolmice)));

// tři na sebe kolmé hrany koutu; kout se otevírá proti paprsku (−x)
const T = 1 / Math.sqrt(3), D = 1 / Math.sqrt(2), S = 1 / Math.sqrt(6);
export const HRANY = [[-T, D, -S], [-T, -D, -S], [-T, 0, 2 * S]];
/** Tři čtvercové plošky koutu s vrcholem v bodě `vrchol`: roh, dvě hrany a kolmice. Ploška i je kolmá na hranu i. */
const plosky = (vrchol, a) => [0, 1, 2].map((i) => ({ id: i, roh: vrchol, u: HRANY[(i + 1) % 3], v: HRANY[(i + 2) % 3], n: HRANY[i], a }));
/** Vrcholy drobných koutů odrazky: leží v jedné rovině a na sebe navazují bez mezer. */
export const VRCHOLY = [];
for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const p = krat(plus(krat(minus(HRANY[0], HRANY[1]), i), krat(minus(HRANY[2], HRANY[1]), j)), MALA); if (delka(p) < 1.75) VRCHOLY.push(p.map((x) => (Math.abs(x) < 1e-12 ? 0 : x))); }
export const PLOCHY = {
	kout: plosky([0, 0, 0], HRANA),
	zrcadlo: [{ id: 0, roh: [0, -ZRCADLO / 2, -ZRCADLO / 2], u: [0, 1, 0], v: [0, 0, 1], n: [-1, 0, 0], a: ZRCADLO }],
	odrazka: VRCHOLY.flatMap((p) => plosky(p, MALA)),
};
/** Kudy paprsky vycházejí ze světlometu [y, z]. Odrazka má tři, každý jde do jiného koutu. */
const k = MALA / HRANA, ROZTEC = MALA * Math.SQRT2;
export const STARTY = { kout: [POSUN], zrcadlo: [[0, 0]], odrazka: [1, 0, -1].map((i) => [POSUN[0] * k + i * ROZTEC, POSUN[1] * k]) };

/** Sleduje paprsek od plochy k ploše. Vrátí body dráhy, zásahy a směr, kterým paprsek odejde. */
export function draha(varianta, natoceni, start) {
	const u = natoceni, P = PLOCHY[varianta].map((p) => ({ ...p, roh: otoc(p.roh, u), u: otoc(p.u, u), v: otoc(p.v, u), n: otoc(p.n, u) }));
	let bod = [SKLO, ...start], smer = SMER;
	const body = [bod], zasahy = [];
	for (let i = 0; i < 12; i++) {
		let nej = null;
		for (const p of P) {
			const c = skal(smer, p.n); if (Math.abs(c) < 1e-12) continue;
			const t = skal(minus(p.roh, bod), p.n) / c; if (t < 1e-7 || (nej && t >= nej.t)) continue;
			const b = plus(bod, krat(smer, t)), r = minus(b, p.roh), x = skal(r, p.u), y = skal(r, p.v);
			if (x >= 0 && x <= p.a && y >= 0 && y <= p.a) nej = { t, b, p, x, y, zezadu: c > 0 };
		}
		if (!nej) break;
		const dal = odraz(smer, nej.p.n);
		zasahy.push({ bod: nej.b, ploska: nej.p.id, n: nej.p.n, dovnitr: smer, ven: dal, okraj: Math.min(nej.x, nej.y, nej.p.a - nej.x, nej.p.a - nej.y), zezadu: nej.zezadu });
		body.push(nej.b); bod = nej.b; smer = dal;
		if (nej.zezadu) break;
	}
	// ven: zpátky ke sklu světlometu, nejvýš kus do volna
	const ke = smer[0] < 0 ? (SKLO - bod[0]) / smer[0] : Infinity, trefi = ke < Infinity && Math.hypot(...plus(bod, krat(smer, ke)).slice(1)) <= SVETLOMET_R, konec = plus(bod, krat(smer, trefi ? ke : 5.6));
	body.push(konec);
	return { body, zasahy, smer, trefi };
}
export const SVETLOMET_R = 1.15;
/** Úhel mezi paprskem a kolmicí ve stupních: dopadu a odrazu. */
export const uhly = (z) => [-skal(z.dovnitr, z.n), skal(z.ven, z.n)].map((c) => (Math.acos(Math.min(1, c)) * 180) / Math.PI);
