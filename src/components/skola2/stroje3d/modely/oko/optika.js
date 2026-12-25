// Optika oka: rozměry a průchod paprsků. Jen čísla, bez three.js: používá ji model, náhradní obrázek i zkoušky.
// Osa x = optická osa, světlo jde zleva doprava. Lom počítáme na třech tenkých čočkách: brýle, rohovka, oční čočka.
// Mohutnost P (1/délka): paprsek ve výšce y se odkloní o −P · y. P > 0 spojka, P < 0 rozptylka.
export const R = { stena: 1.9, stenaIn: 1.76, sitnice: 1.76, sitniceIn: 1.65, sklivec: 1.63 }; // poloměry, střed oka je v počátku
export const X = { bryle: -2.8, rohovka: -2.2, duhovka: -1.5, cocka: -1.05, sitnice: R.sitniceIn };
export const PREDMET = { strom: { x: -7.6, h: 1.05 }, kvetina: { x: -5.6, h: 0.62 } }; // sahá od −h do +h
export const PAPRSEK = 0.37, ZORNICE = 0.52; // krajní paprsky protínají čočku ve výšce ±PAPRSEK; poloměr zornice
const P_ROHOVKA = 0.25, // jako ve skutečnosti: rohovka láme víc než čočka
	PRED = 0.6, ZA = 0.8; // jak daleko před sítnicí a za ní vzniká obraz u vad

/** Vnější plocha rohovky: koule se středem [x, 0] a poloměrem r. Paprsek se na obrázku láme přímo na ní. */
export const OTVOR = 0.95, ROHOVKA = { x: -Math.sqrt(R.stena ** 2 - OTVOR ** 2) + Math.sqrt(1.05 ** 2 - OTVOR ** 2), r: 1.05 };
function naRohovce(y0, u) { // průsečík přímky y = y0 + u · (x − X.bryle) s rohovkou
	const q = y0 + u * (ROHOVKA.x - X.bryle), A = 1 + u * u, t = (-u * q - Math.sqrt(u * u * q * q - A * (q * q - ROHOVKA.r ** 2))) / A;
	return [ROHOVKA.x + t, q + u * t];
}

/** Paprsek z bodu [xo, yo] se sklonem u: výšky na brýlích, rohovce a čočce, sklon před čočkou a za ní. */
function pust(xo, yo, u, Pb, Pl) {
	const yb = yo + u * (X.bryle - xo), u1 = u - Pb * yb, yr = yb + u1 * (X.rohovka - X.bryle), u2 = u1 - P_ROHOVKA * yr, yc = yr + u2 * (X.cocka - X.rohovka);
	return { yb, yr, yc, u1, uPred: u2, u: u2 - Pl * yc };
}
/** Mohutnost oční čočky, se kterou padne obraz předmětu do místa x. */
function mohutnost(xo, Pb, x = X.sitnice) { const p = pust(xo, 0, 0.1, Pb, 0); return p.uPred / p.yc + 1 / (x - X.cocka); }
/** Mohutnost brýlí, se kterými oko s čočkou Pl zobrazí předmět přesně na sítnici. */
function bryle(xo, Pl) { const f = (Pb) => { const p = pust(xo, 0, 0.1, Pb, Pl); return p.yc + p.u * (X.sitnice - X.cocka); }, a = f(0); return a / (a - f(1)); }

const T = PREDMET.strom.x, K = PREDMET.kvetina.x;
export const COCKA = { dalka: mohutnost(T, 0), blizko: mohutnost(K, 0), kratko: mohutnost(T, 0, X.sitnice - PRED), daleko: mohutnost(K, 0, X.sitnice + ZA) };
export const BRYLE = { kratko: bryle(T, COCKA.kratko), daleko: bryle(K, COCKA.daleko) };

/** Mohutnost oční čočky podle oka a předmětu. Vada: oko láme moc (při pohledu do dálky), nebo málo (při pohledu zblízka). */
export function cocka(vada, predmet) {
	if (rozmazane(vada, predmet)) return COCKA[vada];
	return predmet === 'strom' ? COCKA.dalka : COCKA.blizko; // zbylé dvojice oko zaostří samo
}
/** Který předmět vidí oko s vadou bez brýlí rozmazaně. Jen na něj se v modelu brýle nasazují. */
export const rozmazane = (vada, predmet) => (vada === 'kratko' && predmet === 'strom') || (vada === 'daleko' && predmet === 'kvetina');

/** Všech šest paprsků (tři z vrcholu, tři z paty), místo obrazu a rozmazání na sítnici. */
export function chod(predmet, Pl, Pb) {
	const { x: xo, h } = PREDMET[predmet], vys = (yo, u) => pust(xo, yo, u, Pb, Pl), paprsky = [];
	for (const s of [1, -1]) for (const v of [PAPRSEK, 0, -PAPRSEK]) {
		const a = vys(s * h, 0).yc, u = (v - a) / (vys(s * h, 1).yc - a), p = vys(s * h, u);
		// dopad na kulovou sítnici: y = q + u · x a zároveň x² + y² = r²
		const q = p.yc - p.u * X.cocka, A = 1 + p.u * p.u, B = p.u * q, C = q * q - R.sitniceIn ** 2, xs = (-B + Math.sqrt(B * B - A * C)) / A;
		paprsky.push({ s, v, u: p.u, body: [[xo, s * h], [X.bryle, p.yb], naRohovce(p.yb, p.u1), [X.cocka, p.yc], [xs, q + p.u * xs]] });
	}
	const o = pust(xo, 0, 0.1, Pb, Pl), ohnisko = X.cocka - o.yc / o.u; // kde se paprsky z jednoho bodu protnou
	const kraj = (p) => p.body[4][1];
	return {
		paprsky, ohnisko, naSitnici: Math.abs(ohnisko - X.sitnice) < 0.02,
		vyskaObrazu: paprsky[1].body[3][1] + paprsky[1].u * (ohnisko - X.cocka), // kam se zobrazí vrchol předmětu (záporné = převrácený obraz)
		vrcholNaSitnici: kraj(paprsky[1]), pataNaSitnici: kraj(paprsky[4]),
		rozmazani: Math.abs(kraj(paprsky[0]) - kraj(paprsky[2])) / 2, // poloměr skvrny, kterou na sítnici udělá jeden bod předmětu
	};
}
/** Poloviční tloušťka oční čočky na ose: čím větší mohutnost, tím kulatější. */
export const tloustka = (Pl) => 0.17 + (0.2 * (Pl - COCKA.dalka)) / (COCKA.blizko - COCKA.dalka);
