// Jaderná elektrárna: kudy vedou okruhy a jak na sebe navazuje teplo, pára a elektřina. Bez three.js, aby to mohla měřit i zkouška.
// Osa y míří vzhůru, z k divákovi. Čísla jsou v dílcích modelu, ne v metrech.
export const ZACATEK = 50; // zasunutí regulačních tyčí na začátku (%)
/** Výkon reaktoru v % podle výkladu: zasunuté úplně 0, do poloviny asi 50, vysunuté 100. */
export const vykon = (zasunuti) => 100 - Math.min(100, Math.max(0, zasunuti));

export const REAKTOR = { x: -4.75, r: 0.72, stena: 0.13, dno: 0.75, vrch: 3.15, zona: [1.3, 2.4], hrdlo: 2.85 };
export const KONTEJNMENT = { x: -3.9, r: 2.4, stena: 0.15, vrch: 3.2 };
export const PARO = { x: -2.55, r: 0.54, stena: 0.08, dno: 0.98, vrch: 3.3, hladina: 3.0 };
export const TURBINA = { y: 4.2, od: 0.25, do: 2.15, r: [0.42, 0.9], svody: [0.95, 1.75] };
export const GENERATOR = { od: 2.75, do: 4.35, r: 0.78 };
export const KOND = { od: 0.2, do: 2.3, y: 2.0, r: 0.72, hladina: 1.62 };
export const VEZ = { x: 5.95, z: -1.2, rozstrik: 1.7, hladina: 0.28, vrch: 4.2, profil: [[0.45, 1.6], [1.2, 1.32], [2.2, 1.06], [3.2, 0.95], [4.2, 1.04]] };
export const REKA = { x: [2.2, 7.5], z: [1.1, 1.9] };
export const TRUBKA = 0.12, TENKA = 0.065; // poloměry trubek

const had = () => { const b = []; for (let i = 0; i <= 160; i++) { const a = Math.PI + (i / 160) * 10 * Math.PI; b.push([PARO.x + 0.31 * Math.cos(a), 2.7 - (1.4 * i) / 160, 0.31 * Math.sin(a)]); } return b; };
const H = REAKTOR.hrdlo, RL = REAKTOR.x - REAKTOR.r - REAKTOR.stena, RP = REAKTOR.x + REAKTOR.r + REAKTOR.stena, HX = PARO.x - 0.31;
/**
 * Trubky tří okruhů po úsecích v pořadí, jak voda teče. teplo = [na začátku, na konci]: 1 teplejší, 0 chladnější voda; para = vede páru;
 * uvnitr = úsek uvnitř reaktoru, trubka tam není. cesta = šipky jdou za sebou přes všechny úseky se stejnou cestou.
 */
export const OKRUHY = {
	okruh1: [
		{ cesta: 'okruh1', body: [[RP, H, 0], [HX, H, 0], [HX, 2.7, 0]], teplo: [1, 1] },
		{ cesta: 'okruh1', body: had(), teplo: [1, 0], r: TENKA, hladka: true },
		{ cesta: 'okruh1', body: [[HX, 1.3, 0], [HX, 0.4, 0], [-5.95, 0.4, 0], [-5.95, H, 0], [RL, H, 0]], teplo: [0, 0] },
		{ cesta: 'okruh1', body: [[RL, H, 0], [-5.36, H, 0.16], [-5.36, 0.98, 0.16], [-4.59, 0.98, 0.16], [-4.59, H, 0.16], [RP, H, 0]], teplo: [0, 1], uvnitr: true },
	],
	okruh2: [
		{ cesta: 'para', body: [[PARO.x, PARO.vrch, 0], [PARO.x, TURBINA.y, 0], [TURBINA.od, TURBINA.y, 0]], para: true },
		{ cesta: 'voda2', body: [[KOND.od, 1.5, 0], [PARO.x + PARO.r, 1.5, 0]], teplo: [0, 0] },
		...TURBINA.svody.map((x, i) => ({ cesta: 'svod' + i, body: [[x, TURBINA.y - 0.5, 0.05], [x, 2.6, 0.05]], para: true, uvnitr: true })),
	],
	okruh3: [
		{ cesta: 'okruh3', body: [[4.75, 0.3, VEZ.z], [4.1, 0.3, VEZ.z], [4.1, 0.3, 0], [2.7, 0.3, 0], [2.7, 1.8, 0], [KOND.do, 1.8, 0]], teplo: [0, 0] },
		{ cesta: 'okruh3', body: [[KOND.do, 1.8, 0], [0.45, 1.8, 0], [0.45, 2, 0], [2, 2, 0], [2, 2.2, 0], [0.45, 2.2, 0], [0.45, 2.4, 0], [KOND.do, 2.4, 0]], teplo: [0, 1], r: TENKA },
		{ cesta: 'okruh3', body: [[KOND.do, 2.4, 0], [3.4, 2.4, 0], [3.4, VEZ.rozstrik, 0], [3.4, VEZ.rozstrik, VEZ.z], [6.9, VEZ.rozstrik, VEZ.z]], teplo: [1, 1] },
		{ cesta: 'reka', body: [[4.35, 0.05, 1.4], [4.35, 0.3, 1.05], [4.35, 0.3, 0.35], [4.1, 0.3, 0]], teplo: [0, 0], r: 0.08 },
	],
};
/** Vedení od generátoru přes dva stožáry. */
export const VEDENI = [[3.55, 4.95, 0], [3.55, 5.35, -0.3], [2.5, 5.75, -2.4], [-1.3, 5.75, -4.2]];
export const CERPADLA = { okruh1: [-3.75, 0.4, 0], okruh2: [-0.65, 1.5, 0], okruh3: [3.35, 0.3, 0] };

const rozdil = (a, b) => a.map((x, i) => x - b[i]), delka = (a) => Math.hypot(...a);
/** Lomená čára se zaoblenými rohy. */
export function zaobli(body, r = 0.16, kroku = 6) {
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
export const bodyUseku = (u) => (u.hladka ? u.body : zaobli(u.body));
/** Šipky jedné cesty: čára přes všechny její úseky a meze úseků, kde trubka není nebo je tenká. */
export function cesta(okruh, jmeno) {
	const body = [], meze = []; let od = 0;
	for (const u of OKRUHY[okruh].filter((x) => x.cesta === jmeno)) { const b = bodyUseku(u), l = cara(b).delka; meze.push({ od, do: od + l, tenka: u.r === TENKA, uvnitr: !!u.uvnitr }); od += l; body.push(...b); }
	return { ...cara(body), meze };
}

/** Poloha tyčí slovy; výklad i učebnice mluví o tyčích zasunutých úplně, do poloviny a vysunutých. */
export const poloha = (z) => (z >= 100 ? 'úplně zasunuté' : z > 50 ? 'hodně zasunuté' : z === 50 ? 'zasunuté do poloviny' : z > 0 ? 'málo zasunuté' : 'úplně vysunuté');

/** Teplo → pára → elektřina: každý článek dohání ten před sebou. Vrací true, dokud se něco mění. */
export function novyStav() { const v = vykon(ZACATEK) / 100; return { zasunuti: ZACATEK, tyce: ZACATEK, teplo: v, para: v, elektrina: v, otacky: 1 }; }
export function dohon(st, dt, hned) {
	const cile = [['tyce', () => st.zasunuti, 0.25, 100], ['teplo', () => vykon(st.tyce) / 100, 0.4, 1], ['para', () => st.teplo, 0.5, 1], ['elektrina', () => st.para, 0.4, 1], ['otacky', () => (st.para > 0.04 ? 1 : 0), 0.6, 1]];
	let hybe = false;
	for (const [k, cil, doba, rozsah] of cile) { const c = cil(), r = c - st[k]; if (hned || Math.abs(r) < 0.004 * rozsah) st[k] = c; else { st[k] += r * (1 - Math.exp(-dt / doba)); hybe = true; } }
	return hybe;
}
/** Věta v panelu: musí sedět s tím, co je právě vidět. */
export function veta(st, jede) {
	const v = vykon(st.zasunuti);
	if (!jede) return v ? 'Obraz stojí. Šipky ukazují, kam teče voda a pára.' : 'Obraz stojí. Tyče jsou zasunuté, reaktor nevyrábí teplo.';
	if (!v) return st.otacky > 0.03 ? 'Řetězová reakce končí. Páry ubývá a turbína se zastavuje.' : 'Řetězová reakce se zastavila. Pára nevzniká a turbína stojí.';
	if (st.otacky < 0.5) return 'Reaktor znovu hřeje. Vzniká pára a turbína se roztáčí.';
	return v < 35 ? 'Reaktor hřeje málo. Vzniká málo páry a málo elektřiny.' : v > 65 ? 'Reaktor hodně hřeje. Vzniká hodně páry a hodně elektřiny.' : 'Reaktor hřeje. Pára roztáčí turbínu a vzniká elektřina.';
}
