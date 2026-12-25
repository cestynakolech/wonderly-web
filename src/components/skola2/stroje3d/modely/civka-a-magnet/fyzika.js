// Výpočty polí a indukovaného napětí, bez three.js. Souřadnice osově souměrné: x = podél osy, r = od osy.
// Magnet i cívka = řada kruhových proudových smyček; pole smyčky přesně (úplné eliptické integrály přes AGM).

export const MAGNET = { pul: 1.2, strana: 0.7, polomer: 0.395 }; // půl délky, strana hranolu, poloměr stejně velkého kruhu
export const CIVKA = { pul: 0.8, polomer: 0.78 };
export const VYCHOZI = -2.5; // střed magnetu, když je celý venku z cívky
export const POMALU = 0.2, RYCHLE = 0.4; // cykly za sekundu
export const MALO = 6, HODNE = 12; // závity

function KE(m) { // m = k²
	let a = 1, b = Math.sqrt(1 - m), c = Math.sqrt(m), s = (c * c) / 2, p = 0.5;
	for (let i = 0; i < 12 && Math.abs(c) > 1e-12; i++) { const an = (a + b) / 2; c = (a - b) / 2; b = Math.sqrt(a * b); a = an; p *= 2; s += p * c * c; }
	const K = Math.PI / (2 * a);
	return [K, K * (1 - s)];
}
/** Pole [Bx, Br] smyčky o poloměru a v počátku. Kladný proud = pravotočivě kolem +x, pole uvnitř míří k +x. */
export function smycka(a, x, r) {
	const q = (a + r) ** 2 + x * x, z = (a - r) ** 2 + x * x + 1e-9, [K, E] = KE(Math.min(1 - 1e-12, (4 * a * r) / q)), c = 1 / (2 * Math.PI * Math.sqrt(q));
	return [c * (K + ((a * a - r * r - x * x) / z) * E), r < 1e-6 ? 0 : ((c * x) / r) * (-K + ((a * a + r * r + x * x) / z) * E)];
}
/** Magnetický tok smyčky a kruhem o poloměru r ve vzdálenosti x (kladný ve směru +x). */
export function tokSmycky(a, x, r) {
	const m = (4 * a * r) / ((a + r) ** 2 + x * x), k = Math.sqrt(m), [K, E] = KE(m);
	return 2 * Math.PI * r * (1 / (Math.PI * k)) * Math.sqrt(a / r) * ((1 - m / 2) * K - E);
}

/** zdroje = [{ x, pul, a, znam, smycek }]; znam +1 = severní pól na straně +x */
export function pole(zdroje, x, r) {
	let bx = 0, br = 0;
	for (const z of zdroje) { const n = z.smycek ?? 10; for (let i = 0; i < n; i++) { const [p, q] = smycka(z.a, x - z.x - z.pul * ((2 * i + 1) / n - 1), r); bx += (z.znam * p) / n; br += (z.znam * q) / n; } }
	return [bx, br];
}

/** Indukční čára procházející bodem [x0, r0], ve směru pole. Končí v těle zdroje (stop), uzavřením, nebo na kraji. */
export function cara(zdroje, x0, r0, { krok = 0.06, meze = [4.6, 2.6], stop = true, delka = 260 } = {}) {
	const uvnitr = (x, r) => stop && zdroje.some((z) => Math.abs(x - z.x) < z.pul - 0.02 && Math.abs(r) < z.a);
	const smer = (x, r, s) => { let [a, b] = pole(zdroje, x, Math.abs(r)); if (r < 0) b = -b; const d = Math.hypot(a, b) || 1; return [(s * a) / d, (s * b) / d]; };
	const jdi = (s) => {
		const body = []; let x = x0, r = r0, byla = false;
		for (let i = 0; i < delka; i++) {
			const [a, b] = smer(x, r, s), [c, d] = smer(x + (a * krok) / 2, r + (b * krok) / 2, s);
			x += c * krok; r += d * krok;
			if (Math.abs(x) > meze[0] || Math.abs(r) > meze[1]) return { body, konec: 'kraj' };
			body.push([x, r]);
			if (uvnitr(x, r)) { body.pop(); return { body, konec: 'telo' }; }
			// kruh: čára prošla dutinou zdroje a zase protíná výchozí rovinu venku
			const p = body.at(-2)?.[0] ?? x0; if (Math.abs(r) < Math.abs(r0) && (p - x0) * (x - x0) <= 0 && i > 3) byla = true;
			else if (byla && (p - x0) * (x - x0) <= 0) return { body, konec: Math.abs(r - r0) < 0.12 ? 'kruh' : 'delka' };
		}
		return { body, konec: 'delka' };
	};
	const vpred = jdi(1);
	if (vpred.konec === 'kruh') return { body: [[x0, r0], ...vpred.body.slice(0, -1), [x0, r0]], uzavrena: true };
	return { body: [...jdi(-1).body.reverse(), [x0, r0], ...vpred.body], uzavrena: false };
}

// ── indukce ──────────────────────────────────────────────────────────────
/** Průměrný tok jedním závitem, když je střed magnetu v poloze x vůči středu cívky (severní pól vpravo). */
export function tok(x) {
	const zavitu = 12, smycek = 12; let s = 0;
	for (let i = 0; i < zavitu; i++) for (let j = 0; j < smycek; j++)
		s += tokSmycky(MAGNET.polomer, x + MAGNET.pul * ((2 * j + 1) / smycek - 1) - CIVKA.pul * ((2 * i + 1) / zavitu - 1), CIVKA.polomer);
	return s / zavitu / smycek;
}
const DX = 0.04, MEZ = 6;
let tab = null;
function tabulka() {
	if (!tab) { const n = Math.round((2 * MEZ) / DX) + 1; tab = { t: Array.from({ length: n }, (_, i) => tok(-MEZ + i * DX)) }; tab.d = tab.t.map((_, i, a) => (i && i < n - 1 ? (a[i + 1] - a[i - 1]) / (2 * DX) : 0)); }
	return tab;
}
const cti = (p, x) => { const u = Math.min(p.length - 1.001, Math.max(0, (x + MEZ) / DX)), i = Math.floor(u); return p[i] + (p[i + 1] - p[i]) * (u - i); };
export const tokV = (x) => cti(tabulka().t, x), sklonV = (x) => cti(tabulka().d, x);

const hladce = (t) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };
/** Poloha magnetu a cívky [m, c] v dané fázi cyklu. */
export const CESTY = {
	dovnitr: (f) => [VYCHOZI * (1 - hladce(f / 0.35) + hladce((f - 0.5) / 0.35)), 0],
	pruchod: (f) => [VYCHOZI * (1 - 2 * hladce(f / 0.4) + 2 * hladce((f - 0.5) / 0.4)), 0],
	civka: (f) => [-2.2, -2.2 * (hladce(f / 0.35) - hladce((f - 0.5) / 0.35))],
};
/** Napětí v dílcích. Faradayův zákon U = N · změna toku / čas; znaménko viz model.js (levotočivé vinutí, + na pravém konci). */
let meritko = 0;
export function napeti({ zavity, x0, x1, c0 = 1, c1 = 1, dt }) { // x = magnet vůči cívce, c = kosinus natočení (1 = N vpravo, −1 = N vlevo)
	if (!meritko) { let m = 0; for (let f = 0; f < 0.35; f += 0.002) { const a = CESTY.dovnitr(f)[0], b = CESTY.dovnitr(f + 0.002)[0]; m = Math.max(m, (MALO * sklonV((a + b) / 2) * (b - a) * POMALU) / 0.002); } meritko = 2 / m; } // pomalu a málo závitů = 2 dílky
	const xs = (x0 + x1) / 2;
	return dt > 0 ? (meritko * zavity * (sklonV(xs) * (x1 - x0) * ((c0 + c1) / 2) + tokV(xs) * (c1 - c0))) / dt : 0;
}

/** Síla mezi čely dvou magnetů v mezeře g (kladná velikost, čtyři póly). */
export const silaMagnetu = (g) => { const L = 2 * MAGNET.pul, e = 0.3; return 1 / (g + e) ** 2 - 2 / (g + L + e) ** 2 + 1 / (g + 2 * L + e) ** 2; };
