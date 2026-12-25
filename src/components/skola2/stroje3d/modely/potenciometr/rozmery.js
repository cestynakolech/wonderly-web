// Výpočty obvodu, rozměry a cesty vodičů. Jen čísla, bez three.js: používá je model, náhradní obrázek i zkoušky.
// Stejné hodnoty jako simulace na stránce: zdroj 12 V, odporový drát 40 Ω, žárovka 10 Ω. f = poloha jezdce zleva, 0 až 1.
export const U = 12, R_DRAT = 40, R_ZAROVKA = 10, ZAVITU = 40; // jeden závit = 1 Ω

/** Proud v mA, odpory v Ω, napětí ve V. Voltmetr odebírá zanedbatelný proud, proto se u děliče počítá naprázdno. */
export function obvod(varianta, f, sepnuto = true) {
	const zapojeno = R_DRAT * f, z = sepnuto ? 1 : 0;
	if (varianta === 'delic') return { zapojeno, odpor: R_DRAT, proud: (z * 1000 * U) / R_DRAT, vystup: z * U * f, jas: 0 };
	const odpor = R_ZAROVKA + zapojeno, proud = (z * 1000 * U) / odpor;
	return { zapojeno, odpor, proud, vystup: 0, jas: (proud / ((1000 * U) / R_ZAROVKA)) ** 2 }; // jas podle výkonu žárovky: P = R · I²
}

const TAU = Math.PI * 2;
// posuvný reostat: válec leží podél osy x
export const REOSTAT = { x0: -2.5, x1: 2.5, y: 1.25, z: -1.2, valec: 0.69, navin: 0.74, drat: 0.045, tyc: 2.5, kraj: 2.8 };
// otočné provedení: střed, poloměr oblouku, oblouk od 45° do 315° po směru hodin při pohledu shora (0° = k divákovi)
export const OTOC = { z: -1.2, r: 1.3, y: 0.42, jadro: 0.19, navin: 0.24, drat: 0.04, od: TAU / 8, uhel: (TAU * 3) / 4, pouzdro: 1.7, svorkyZ: 0.8, svorkyX: 0.9 };
export const uhel = (f) => OTOC.od + OTOC.uhel * f;
/** Místo [x, z] na oblouku ve vodorovné vzdálenosti r od středu. */
export const naOblouku = (f, r = OTOC.r) => { const u = uhel(f); return [-r * Math.sin(u), OTOC.z + r * Math.cos(u)]; };

/** Bod odporového drátu: t = 0 levý konec, 1 pravý konec. Po celých závitech je drát nahoře, tedy pod jezdcem. */
export const DRAT = {
	reostat(t) { const q = REOSTAT, a = TAU * ZAVITU * t; return [q.x0 + (q.x1 - q.x0) * t, q.y + q.navin * Math.cos(a), q.z + q.navin * Math.sin(a)]; },
	otocny(t) { const q = OTOC, a = TAU * ZAVITU * t, [x, z] = naOblouku(t, q.r + q.navin * Math.sin(a)); return [x, q.y + q.navin * Math.cos(a), z]; },
};
export const druh = (varianta) => (varianta === 'reostat' ? 'reostat' : 'otocny');
/** Bod, ve kterém se jezdec dotýká drátu. */
export function dotyk(varianta, f) {
	if (varianta === 'reostat') return [REOSTAT.x0 + (REOSTAT.x1 - REOSTAT.x0) * f, REOSTAT.y + REOSTAT.navin, REOSTAT.z];
	const [x, z] = naOblouku(f); return [x, OTOC.y + OTOC.navin, z];
}

// ── přední řada: žárovka nebo voltmetr vlevo, baterie uprostřed, spínač vpravo ──
const D = 0.08, S = 0.2; // výška vodičů a svorek nad deskou
export const PREDEK = { z: 2.1, zarovka: -1.95, plus: 1.7, minus: -0.5, spinac: [2.35, 3.45], voltmetr: [-2.7, 2.15] };
const Z = PREDEK.z, K = 4;
export const SVORKY = {
	reostat: { leva: [-2.8, 0.3, -0.3], prava: [2.8, 0.3, -0.3], jezdec: [3.35, REOSTAT.tyc, REOSTAT.z] },
	otocny: { leva: [-OTOC.svorkyX, S, OTOC.svorkyZ], prava: [OTOC.svorkyX, S, OTOC.svorkyZ], jezdec: [0, S, OTOC.svorkyZ] },
};
const zdroj = [[PREDEK.plus, D, Z], [PREDEK.spinac[0], D, Z]], zeSpinace = [[PREDEK.spinac[1], D, Z], [K, D, Z]];
const kZarovce = [[-K, D, Z], [PREDEK.zarovka - 0.72, D, Z]], zeZarovky = [[PREDEK.zarovka + 0.72, D, Z], [PREDEK.minus, D, Z]];
const { reostat: r, otocny: o } = SVORKY;
/** Vodiče mezi svorkami. Pořadí bodů je dohodnutý směr proudu; `meri` = přívody voltmetru, ty proud téměř nevedou. */
export const VODICE = {
	reostat: { draty: [zdroj, [...zeSpinace, [K, D, r.jezdec[2]], [K, r.jezdec[1], r.jezdec[2]], r.jezdec], [r.leva, [-2.8, D, 0.2], [-K, D, 0.2], ...kZarovce], zeZarovky], meri: [] },
	otocny: { draty: [zdroj, [...zeSpinace, [K, D, 1.4], [0, D, 1.4], o.jezdec], [o.leva, [-0.9, D, 1.15], [-K, D, 1.15], ...kZarovce], zeZarovky], meri: [] },
	delic: {
		draty: [zdroj, [...zeSpinace, [K, D, 1.15], [0.9, D, 1.15], o.prava], [o.leva, [-0.9, D, 1.05], [-K, D, 1.05], [-K, D, 3], [-0.9, D, 3], [-0.9, D, Z], [PREDEK.minus, D, Z]]],
		meri: [[o.jezdec, [0, D, 1.36], [-2.25, D, 1.36], [-2.25, D, 1.62]], [[-3.15, D, 1.05], [-3.15, D, 1.62]]],
	},
};
/** Dvě části cesty proudu mimo odporový drát: od + zdroje k drátu a od drátu k − zdroje. V bodě dotyku na sebe s drátem navazují. */
export function cesty(varianta, f) {
	const [a, b, ...zbytek] = VODICE[varianta].draty, d = dotyk(varianta, f);
	const konec = varianta === 'delic' ? [DRAT.otocny(1)] : varianta === 'reostat' ? [[d[0], REOSTAT.tyc, d[2]], d] : [[0, S, OTOC.z], [0, 0.8, OTOC.z], [d[0], 0.8, d[2]], d];
	return [[...a, ...b, ...konec], [DRAT[druh(varianta)](0), ...zbytek.flat()]];
}
/** Lomená čára v prostoru: délka, místo a směr ve vzdálenosti q od začátku. */
export function cara(body) {
	const b = body.filter((p, i) => !i || Math.hypot(...p.map((x, j) => x - body[i - 1][j])) > 1e-6), d = [0];
	for (let i = 1; i < b.length; i++) d.push(d[i - 1] + Math.hypot(...b[i].map((x, j) => x - b[i - 1][j])));
	return { delka: d[d.length - 1], misto(q) { let i = 1; while (i < d.length - 1 && d[i] < q) i++; const l = d[i] - d[i - 1], smer = b[i].map((x, j) => (x - b[i - 1][j]) / l); return { bod: b[i - 1].map((x, j) => x + smer[j] * (q - d[i - 1])), smer }; } };
}
export const ZABER = { reostat: [[-4.45, -0.2, -3.1], [4.45, 2.75, 3.3]], otocny: [[-4.45, -0.2, -3.1], [4.45, 1.5, 3.3]], delic: [[-4.45, -0.2, -3.1], [4.45, 1.5, 3.3]] };
