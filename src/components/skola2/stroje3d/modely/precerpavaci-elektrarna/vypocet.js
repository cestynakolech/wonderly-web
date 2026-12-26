// Přečerpávací elektrárna: rozměry, trasy a děj. Bez three.js, aby to mohla měřit i zkouška.
// Osa y míří vzhůru, z k divákovi, řez je v rovině z = 0. Čísla jsou v dílcích modelu, ne v metrech.
export const MIN = 10, MAX = 90, ZACATEK = 50; // hladina horní nádrže v %
export const RYCHLOST = 1.2; // o kolik % se za sekundu změní hladiny
export const SMER = { den: 1, noc: -1 }; // 1 = voda teče dolů, -1 = čerpá se nahoru
const REZERVA = 6; // blíž ke konci už děj nezačíná, místo toho se obrátí

/** Obě nádrže mají stejný půdorys i hloubku: co v jedné ubude, v druhé o stejný kus přibude. */
export const HORNI = { x: [-5.2, -2.4], dno: 3.9, hloubka: 1.5, z: 1.15 };
export const DOLNI = { x: [3, 5.8], dno: 0.2, hloubka: 1.5, z: 1.15 };
export const STENA = 0.1;
export const STROJ = { x: 0.9, od: -1, do: -0.1, r: 0.5, kolo: -0.72 };
export const GENERATOR = { od: 0.62, do: 1.9, r: 0.78 };
export const HALA = { x: [-0.05, 1.85], y: [0, 2.2] };
export const TRUBKA = 0.2, PLAST = 0.06;
export const HORA = { x: [-5.9, 6.4], dno: -2, z: 2.2, svah: [[-1.7, 5.4], [2, 2.95], [2.7, 1.7]] };
/** Trasy ve směru, kterým teče voda dolů: z horní nádrže do turbíny a z turbíny do dolní nádrže. */
export const PRIVOD = [[-2.75, 3.9, 0], [-2.75, 3.3, 0], [-0.35, -0.35, 0], [0.42, -0.35, 0]];
export const ODPAD = [[0.9, -1, 0], [0.9, -1.45, 0], [3.26, -1.45, 0], [3.26, 0.2, 0]];
/** Vedení ve směru od generátoru do sítě. */
export const VEDENI = [[0.9, 1.95, 0], [0.9, 4.3, 0], [1.6, 5.3, -1.7], [5.6, 4.1, -1.7], [6.4, 4, -1.7]];
export const STOZARY = [[1.6, 2.9, 5.3, -1.7], [5.6, 1.7, 4.1, -1.7]]; // x, pata, vrch, z

const rozdil = (a, b) => a.map((x, i) => x - b[i]), delka = (a) => Math.hypot(...a);
/** Lomená čára se zaoblenými rohy. */
export function zaobli(body, r = 0.3, kroku = 8) {
	const v = [body[0]];
	for (let i = 1; i < body.length - 1; i++) {
		const p = body[i], a = rozdil(body[i - 1], p), b = rozdil(body[i + 1], p), da = delka(a), db = delka(b), k = Math.min(r, da * 0.49, db * 0.49);
		const A = p.map((x, j) => x + (a[j] / da) * k), B = p.map((x, j) => x + (b[j] / db) * k);
		for (let s = 0; s <= kroku; s++) { const t = s / kroku; v.push(p.map((x, j) => (1 - t) ** 2 * A[j] + 2 * t * (1 - t) * x + t * t * B[j])); }
	}
	v.push(body[body.length - 1]); return v;
}
/** Čára s mírou: misto(q) = [bod, směr] ve vzdálenosti q od začátku. */
export function cara(body) {
	const v = body.filter((p, i) => !i || delka(rozdil(p, body[i - 1])) > 1e-6), d = [0];
	for (let i = 1; i < v.length; i++) d.push(d[i - 1] + delka(rozdil(v[i], v[i - 1])));
	return { delka: d[d.length - 1], misto(q) { let i = 1; while (i < d.length - 1 && d[i] < q) i++; const s = rozdil(v[i], v[i - 1]), l = d[i] - d[i - 1]; return [v[i - 1].map((x, j) => x + (s[j] * (q - d[i - 1])) / l), s.map((x) => x / l)]; } };
}
/** Okraje trubky v rovině řezu: [bod, normála v rovině] po celé trase. Normála míří vlevo od směru toku. */
export function okraje(body) {
	const v = zaobli(body);
	return v.map((p, i) => { const s = rozdil(v[Math.min(i + 1, v.length - 1)], v[Math.max(i - 1, 0)]), l = delka(s); return [p, [-s[1] / l, s[0] / l]]; });
}

export const hladiny = (st) => { const h = Math.round(st.horni); return { horni: h, dolni: 100 - h }; };
/** Výška hladiny nad dnem nádrže; součet obou je stálý. */
export const vysky = (st) => ({ horni: (HORNI.hloubka * st.horni) / 100, dolni: (DOLNI.hloubka * (100 - st.horni)) / 100 });
/** Kolik % hladiny ještě zbývá, než v tomto režimu dojde voda nebo místo. */
export const zbyva = (st, rezim) => (rezim === 'den' ? st.horni - MIN : MAX - st.horni);
export const konec = (st, rezim) => zbyva(st, rezim) < REZERVA;

export function novyStav(horni = ZACATEK) { return { horni, tok: 1, rezim: null, uhel: 0, draha: 0, bezelo: false, krok: -1, navrat: false }; }
/**
 * Jeden snímek děje. Voda, kolo i elektřina jedou podle jediného čísla st.tok (1 dolů, -1 nahoru), proto se obracejí společně.
 * Vrací { hybe, stop, prepni }: stop = došla voda nebo místo, prepni = spuštěno na konci, začíná opačný režim.
 */
export function posun(st, { dt, vykon, bezi, varianta, krok, omezeny }) {
	const v = { hybe: false, stop: false, prepni: null }, cil = SMER[varianta];
	if (st.rezim === null || omezeny) st.tok = cil;
	st.rezim = varianta;
	if (krok !== st.krok) { st.krok = krok; if (krok >= 0 && zbyva(st, varianta) < 25) st.navrat = true; } // krok potřebuje dost vody na celé vysvětlení
	if (st.navrat) { const r = ZACATEK - st.horni; if (omezeny || Math.abs(r) < 0.3) { st.horni = ZACATEK; st.navrat = false; } else st.horni += r * (1 - Math.exp(-dt * 7)); v.hybe = true; }
	const r = cil - st.tok; if (Math.abs(r) < 0.01) st.tok = cil; else { st.tok += r * (1 - Math.exp(-dt / 0.2)); v.hybe = true; }
	if (bezi && !st.navrat) { if (!st.bezelo && konec(st, varianta)) v.prepni = varianta === 'den' ? 'noc' : 'den'; else if (zbyva(st, varianta) <= RYCHLOST * 0.8 + 0.05) v.stop = true; }
	st.bezelo = bezi && !v.stop;
	const d = dt * vykon * st.tok;
	if (!st.navrat) st.horni = Math.min(MAX, Math.max(MIN, st.horni - RYCHLOST * d));
	st.uhel -= d * 4.2; st.draha += d;
	return v;
}
/** Přeměna energie v pořadí, v jakém právě probíhá. */
export const PREMENY = { den: ['polohová', 'pohybová', 'elektrická'], noc: ['elektrická', 'pohybová', 'polohová'] };
/** Věta v panelu: musí sedět s tím, co je právě vidět. */
export function veta(st, rezim, jede) {
	const den = rezim === 'den';
	if (jede) return den ? 'Den: voda teče dolů, roztáčí turbínu a elektřina odchází do sítě.' : 'Noc: elektřina ze sítě pohání čerpadlo a to tlačí vodu nahoru.';
	if (konec(st, rezim)) return den ? 'Turbína stojí, horní nádrž je skoro prázdná. Po spuštění začne noc.' : 'Čerpadlo stojí, horní nádrž je skoro plná. Po spuštění začne den.';
	return den ? 'Obraz stojí. Ve dne voda teče dolů a roztáčí turbínu.' : 'Obraz stojí. V noci čerpadlo tlačí vodu nahoru.';
}
