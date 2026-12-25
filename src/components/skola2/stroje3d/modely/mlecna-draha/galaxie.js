// Mléčná dráha: rozložení hvězd a výpočet mléčného pásu. Bez three.js, stejná čísla používá model, náhradní obrázek i zkouška.
// Rovina disku je xz, osa y míří „nahoru“. Poloměr disku 5 = 50 000 světelných let, tloušťka 0,3 = 3 000 světelných let.
// Úhel se měří proti směru hodinových ručiček při pohledu shora: x = r cos u, z = −r sin u.
export const TAU = Math.PI * 2, R = 5, TL = 0.15; // TL = polovina tloušťky disku
const STUPEN = Math.PI / 180;
export const SKLON = 16 * STUPEN, R0 = 1.45, SLUNCE_R = 2.6, SLUNCE_U = -25 * STUPEN, PRICKA_U = SLUNCE_U - 27 * STUPEN; // sklon ramen, začátek ramen = konec příčky
export const PRICKA = { a: 1.5, b: 0.46, v: 0.34 }; // poloosy příčky: délka, šířka, výška
export const RAMENA = [0, 1, 2, 3].map((k) => ({ u0: PRICKA_U + (k * TAU) / 4, sila: k % 2 ? 0.75 : 1 })); // dvě výraznější, dvě slabší
export const bod = (r, u, y = 0) => [r * Math.cos(u), y, -r * Math.sin(u)];
export const SLUNCE = bod(SLUNCE_R, SLUNCE_U);
const zabal = (u) => u - TAU * Math.round(u / TAU), hladce = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Úhel, kterým prochází rameno k ve vzdálenosti r od středu (logaritmická spirála). */
export const uhelRamene = (k, r) => RAMENA[k].u0 + Math.log(r / R0) / Math.tan(SKLON);
/** Kolmá vzdálenost bodu od nejbližšího ramene a jeho číslo. */
export function kRameni(x, z) {
	const r = Math.hypot(x, z), u = Math.atan2(-z, x); let nej = 99, k = -1;
	for (let i = 0; i < RAMENA.length; i++) { const d = r * Math.abs(zabal(u - uhelRamene(i, Math.max(r, 0.05)))) * Math.sin(SKLON); if (d < nej) { nej = d; k = i; } }
	return { d: nej, k, r };
}
export const sirkaRamene = (r) => 0.09 + 0.03 * r;
/** Souřadnice podél příčky a napříč. */
export const vPricce = (x, z) => { const c = Math.cos(PRICKA_U), s = Math.sin(PRICKA_U); return [x * c - z * s, x * s + z * c]; };

/** Hustota hvězd v rovině disku: [příčka, ramena, zbytek disku]. */
export function hustota(x, z) {
	const { d, k, r } = kRameni(x, z), [p, n] = vPricce(x, z), okraj = 1 - hladce(R * 0.86, R, r);
	return [
		1.5 * Math.exp(-0.5 * ((p / (PRICKA.a * 0.5)) ** 2 + (n / (PRICKA.b * 0.5)) ** 2)),
		RAMENA[k].sila * Math.exp(-0.5 * (d / sirkaRamene(r)) ** 2) * hladce(R0 * 0.75, R0 * 1.15, r) * Math.exp(-(r - R0) / 3.2) * okraj,
		0.34 * Math.exp(-r / 2.6) * okraj,
	];
}

/** Opakovatelná náhodná čísla: galaxie vypadá při každém načtení stejně. */
function nahoda(q) { return () => (q = (Math.imul(q, 1664525) + 1013904223) >>> 0) / 4294967296; }
export const POCET = [2600, 8200, 3600]; // příčka, ramena, zbytek disku
/** Místa hvězd [x, y, z] a druh (0 příčka, 1 ramena, 2 zbytek disku). */
export function hvezdy() {
	const h = nahoda(20261224), g = () => Math.sqrt(-2 * Math.log(1 - h())) * Math.cos(TAU * h()), celkem = POCET[0] + POCET[1] + POCET[2];
	const misto = new Float32Array(celkem * 3), druh = new Float32Array(celkem), vel = new Float32Array(celkem); let i = 0;
	const vyska = () => { let y; do y = g() * TL * 0.42; while (Math.abs(y) > TL); return y; };
	const dej = (x, y, z, d) => { misto.set([x, y, z], i * 3); druh[i] = d; vel[i] = 0.6 + 1.1 * h() ** 4; i++; };
	const c = Math.cos(PRICKA_U), s = Math.sin(PRICKA_U);
	while (i < POCET[0]) { const p = g() * 0.5, n = g() * 0.5, v = g() * 0.42; if (p * p + n * n + v * v > 1) continue; const a = p * PRICKA.a, b = n * PRICKA.b, uz = Math.sqrt(1 - p * p); dej(a * c + b * s, v * PRICKA.v * uz, -a * s + b * c, 0); }
	const vse = RAMENA.reduce((a, x) => a + x.sila, 0);
	while (i < POCET[0] + POCET[1]) {
		let k = 0, q = h() * vse; while (q > RAMENA[k].sila) q -= RAMENA[k++].sila;
		const r = R0 * 0.9 + (R - R0 * 0.9) * h(); if (h() * 1.7 > r * Math.exp(-(r - R0) / 3.2) * (1 - hladce(R * 0.86, R, r))) continue;
		const u = uhelRamene(k, r) + (g() * sirkaRamene(r)) / (r * Math.sin(SKLON)), [x, , z] = bod(r, u); dej(x, vyska(), z, 1);
	}
	while (i < celkem) { const r = R * h(); if (h() * 1.1 > r * Math.exp(-r / 2.6) * (1 - hladce(R * 0.86, R, r))) continue; const [x, , z] = bod(r, TAU * h()); dej(x, vyska(), z, 2); }
	return { misto, druh, vel };
}

/** Jak je obloha u Slunce jasná v každém směru: sečte hvězdy podél pohledu. Délka l od směru ke středu galaxie, šířka b od roviny disku. */
export const OBLOHA = { sirka: 360, vyska: 96, mez: 48 * STUPEN };
export function obloha({ sirka = OBLOHA.sirka, vyska = OBLOHA.vyska, mez = OBLOHA.mez } = {}) {
	const KROKU = 56, data = new Float32Array(sirka * vyska * 2), t = [], w = []; let max = 0;
	for (let i = 0; i < KROKU; i++) { const a = (i / KROKU) ** 2 * 7.8, b = ((i + 1) / KROKU) ** 2 * 7.8; t.push((a + b) / 2); w.push(b - a); } // blízko jemně, daleko hrubě
	for (let i = 0; i < sirka; i++) {
		const u = SLUNCE_U + Math.PI + ((i + 0.5) / sirka) * TAU, dx = Math.cos(u), dz = -Math.sin(u), ro = t.map((q) => hustota(SLUNCE[0] + dx * q, SLUNCE[2] + dz * q));
		for (let j = 0; j < vyska; j++) {
			const b = ((j + 0.5) / vyska) * 2 * mez - mez, tg = Math.tan(b), k = 1 / Math.cos(b); let mod = 0, zlu = 0;
			for (let n = 0; n < KROKU; n++) { const y = t[n] * tg; mod += (ro[n][1] + ro[n][2]) * Math.exp(-0.5 * (y / (TL * 0.42)) ** 2) * w[n] * k; zlu += ro[n][0] * Math.exp(-0.5 * (y / (PRICKA.v * 0.42)) ** 2) * w[n] * k; }
			const q = (j * sirka + i) * 2; data[q] = mod; data[q + 1] = zlu; max = Math.max(max, mod + zlu);
		}
	}
	return { data, max, sirka, vyska, mez };
}
export const PAS_MEZ = 11 * STUPEN; // kam až sahá díl „mléčný pás“ při klepnutí
