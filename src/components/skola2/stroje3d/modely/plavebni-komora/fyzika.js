// Plavební komora a spojené nádoby: rozměry a děj. Jen výpočty, bez three.js.
// x = po proudu nahoru (vlevo nižší, vpravo vyšší část řeky), y = výška, z = k divákovi. Vše závisí jen na fázi f (0 až 1).
const orez = (t) => Math.min(1, Math.max(0, t)), hladce = (t) => { t = orez(t); return t * t * (3 - 2 * t); };
const usek = (f, a, b) => orez((f - a) / (b - a)), zlom = (f) => ((f % 1) + 1) % 1;

// ── plavební komora ───────────────────────────────────────────────────────
export const KRAJ = [-5.6, 6.7];      // okraje výřezu řeky
export const SIRKA = 1.2;             // půlka šířky komory
export const DOLNI = -2.25, HORNI = 2.25; // kde jsou závěsy dolních a horních vrat
export const PRAH = 1.75, VRSEK = 3.6, SPODEK = -0.95; // dno vyšší části řeky, horní okraj stěn, spodek výřezu (dno komory a nižší části = 0)
export const NIZKA = 1.15, VYSOKA = 3.05; // stálé hladiny nižší a vyšší části řeky
export const VRATA = { uhel: (20 * Math.PI) / 180, tl: 0.13, osa: SIRKA - 0.07, vrch: 3.42 };
VRATA.delka = VRATA.osa / Math.cos(VRATA.uhel);
export const HROT = VRATA.osa * Math.tan(VRATA.uhel); // o kolik je střed zavřených vrat blíž k vyšší hladině
export const LOD = { pul: 1.4, pulSirky: 0.7, ponor: 0.45, bok: 0.85 }; // bok = výška paluby nad dnem lodi
const X_CEKA = -4.05, X_KOMORA = 0.7, X_NAHORE = 5.05, X_VEN = 8.25, X_PRED = -7.15;

export const CASY = {
	vpluje: [0.02, 0.13], dolniZavre: [0.15, 0.2], horniKanal: [0.225, 0.235, 0.405, 0.415], napousti: [0.235, 0.4],
	horniOtevre: [0.435, 0.485], vypluje: [0.505, 0.62], odpluje: [0.65, 0.715], horniZavre: [0.69, 0.74],
	dolniKanal: [0.75, 0.76, 0.905, 0.915], vypousti: [0.76, 0.9], dolniOtevre: [0.92, 0.97], dalsi: [0.85, 0.985],
};
const kanal = (f, [a, b, c, d]) => orez(Math.min((f - a) / (b - a), (d - f) / (d - c)));
export function komora(faze) {
	const f = zlom(faze), C = CASY, mezi = (a, b, [t0, t1]) => a + (b - a) * hladce(usek(f, t0, t1));
	// výtok otvorem: rychlost je úměrná odmocnině z rozdílu hladin, rozdíl proto klesá jako (1 − t)²
	const n = usek(f, ...C.napousti), v = usek(f, ...C.vypousti), R = VYSOKA - NIZKA;
	const hladina = v > 0 ? NIZKA + R * (1 - v) ** 2 : VYSOKA - R * (1 - n) ** 2;
	const x = f < C.dalsi[0] ? (f < C.vypluje[0] ? mezi(X_CEKA, X_KOMORA, C.vpluje) : f < C.odpluje[0] ? mezi(X_KOMORA, X_NAHORE, C.vypluje) : X_NAHORE + (X_VEN - X_NAHORE) * usek(f, ...C.odpluje) ** 2)
		: X_PRED + (X_CEKA - X_PRED) * (1 - (1 - usek(f, ...C.dalsi)) ** 2);
	return {
		hladina, x, naHladine: f < C.vypluje[0] ? hladina : f < C.dalsi[0] ? VYSOKA : NIZKA,
		dolni: f < 0.5 ? 1 - hladce(usek(f, ...C.dolniZavre)) : hladce(usek(f, ...C.dolniOtevre)), // 0 zavřeno, 1 otevřeno
		horni: f < 0.6 ? hladce(usek(f, ...C.horniOtevre)) : 1 - hladce(usek(f, ...C.horniZavre)),
		horniKanal: kanal(f, C.horniKanal), dolniKanal: kanal(f, C.dolniKanal),
		pritok: n > 0 && n < 1 ? 1 - n : 0, odtok: v > 0 && v < 1 ? 1 - v : 0, // rychlost vody v propojení, 1 = na začátku
		posunPritoku: 1 - (1 - n) ** 2, posunOdtoku: 1 - (1 - v) ** 2,          // jaký díl vody už protekl
	};
}
// propojení u dna: cesta vody shora dolů [x, y]
export const KANAL = { sirka: 0.42, horni: [[4.4, PRAH], [4.4, 0.4], [HORNI, 0.4]], dolni: [[-0.3, 0], [-0.3, -0.5], [-3.4, -0.5], [-3.4, 0]], uzaverHorni: 3.35, uzaverDolni: -1.7 };

// ── spojené nádoby ────────────────────────────────────────────────────────
export const PATA = 0.5, VYSKA = 2.6, ZDVIH = 1.5, POCATEK = 1.8; // výška dna nádob, jejich výška, o kolik se jedna zvedne, hladina na začátku
export const NADOBY = [
	{ x: -4, r: () => 0.85, posun: () => 0 },                                    // široká, zvedá se
	{ x: -2.25, r: () => 0.3, posun: () => 0 },                                  // úzká
	{ x: -0.65, r: (y) => 0.3 + 0.25 * y, posun: () => 0 },                       // nahoru se rozšiřuje
	{ x: 0.8, r: () => 0.38, posun: (y) => 0.35 * y },                           // šikmá
	{ x: 2.85, r: (y) => (y < 2 ? 0.32 + 0.55 * Math.sin((Math.PI * y) / 2) : 0.32), posun: () => 0 }, // baňatá
];
export const TRUBICE = { y: 0.16, r: 0.13, zacatek: -2.75 };
export const CASY_NADOB = { nahoru: [0.05, 0.1], dolu: [0.55, 0.6] };
export const zdvih = (f) => ZDVIH * (hladce(usek(zlom(f), ...CASY_NADOB.nahoru)) - hladce(usek(zlom(f), ...CASY_NADOB.dolu)));

// objem vody od dna do výšky y: tabulka, zpětné čtení půlením
const DILKU = 1300, dy = VYSKA / DILKU;
const objemy = NADOBY.map((n) => { const t = new Float64Array(DILKU + 1); for (let i = 0; i < DILKU; i++) t[i + 1] = t[i] + (Math.PI * dy * (n.r(i * dy) ** 2 + 4 * n.r((i + 0.5) * dy) ** 2 + n.r((i + 1) * dy) ** 2)) / 6; return t; });
export function vyskaVody(k, V) { const t = objemy[k]; let a = 0, b = DILKU; while (b - a > 1) { const c = (a + b) >> 1; if (t[c] <= V) a = c; else b = c; } return (a + (V - t[a]) / (t[b] - t[a])) * dy; }
export const objem = (k, y) => { const i = Math.min(DILKU - 1, Math.floor(y / dy)), t = objemy[k]; return t[i] + (t[i + 1] - t[i]) * (y / dy - i); };

// Voda teče trubicí tím rychleji, čím větší je rozdíl hladin. Vedení je u všech stejné, součet přítoků je nula, objem se proto nemění.
const VEDENI = 47, BODU = 1000, JEMNE = 5;
const tabulka = (() => {
	const V = NADOBY.map((_, k) => objem(k, POCATEK - PATA)), h = 1 / (BODU * JEMNE), T = [];
	const hladiny = (f) => V.map((v, k) => PATA + vyskaVody(k, v) + (k ? 0 : zdvih(f)));
	let proteklo = NADOBY.map(() => 0);
	for (let kolo = 0; kolo < 2; kolo++) { // druhé kolo už navazuje samo na sebe
		proteklo = proteklo.map(() => 0);
		for (let i = 0; i <= BODU * JEMNE; i++) {
			const y = hladiny(i * h), stred = y.reduce((a, b) => a + b) / y.length, Q = y.map((q) => VEDENI * (stred - q)); // + = přitéká
			if (kolo && i % JEMNE === 0) T.push({ V: [...V], Q, proteklo: [...proteklo] });
			for (let k = 0; k < V.length; k++) { V[k] += Q[k] * h; proteklo[k] += Q[k] * h; }
		}
	}
	return T;
})();
export function nadoby(faze) {
	const f = zlom(faze) * BODU, i = Math.min(BODU - 1, Math.floor(f)), t = f - i, A = tabulka[i], B = tabulka[i + 1], m = (p) => A[p].map((a, k) => a + (B[p][k] - a) * t);
	const V = m('V'), z = zdvih(faze), Q = m('Q');
	return { zdvih: z, V, Q, proteklo: m('proteklo'), vody: V.map((v, k) => vyskaVody(k, v)), hladiny: V.map((v, k) => PATA + vyskaVody(k, v) + (k ? 0 : z)) };
}
