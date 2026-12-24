// Fyzika transformátoru: čisté funkce bez three.js a bez stránky. Čte je model i zkouška.
// Kladný smysl: pole jde levým sloupkem jádra vzhůru, horem doprava a pravým sloupkem dolů.
// Kladný proud v kterékoli cívce budí pole v tomto kladném smyslu (takhle jsou obě cívky navinuté).
export const TAU = Math.PI * 2;
export const KMITY = 0.2; // zpomalené střídání: kmity za sekundu
export const ZATEZ = 0.35; // jak velkou část magnetizačního proudu přidá odběr žárovky
export const NABEH = 0.5; // za jak dlouho (s) se ustálí stejnosměrný proud a pole
export const VARIANTY = { // N = závity ze stránky, kresleno = závity v modelu (1 za 50)
	dolu: { N1: 500, N2: 100, U1: 200, kresleno: [10, 2] },
	nahoru: { N1: 100, N2: 500, U1: 200, kresleno: [2, 10] },
	baterka: { N1: 500, N2: 100, U1: null, kresleno: [10, 2] },
};
export const napeti2 = (v) => (v.U1 === null ? 0 : (v.U1 * v.N2) / v.N1);

/** Střídavý chod v ustáleném stavu; uhel = 2π · kmity. Vše v poměru k největší hodnotě pole (proudy krát závity). */
export function stridavy(uhel) {
	const pole = Math.sin(uhel), zmena = Math.cos(uhel); // u₁ i u₂ sledují změnu pole
	const i2 = -ZATEZ * zmena; // proud v sekundární cívce působí proti změně, která ho vyvolala
	return { pole, zmena, i1: pole - i2, i2 }; // součet obou proudů krát závity udržuje pole
}
/**
 * Zapínání a vypínání zdroje: v = 0 až 1 je náběh z jádra, dv jeho změna za sekundu; kmit při něm běží rychlostí v · 2π · KMITY.
 * Velikost pole a = v²(3 − 2v) roste i klesá plynule. Změna pole má dvě části: střídání a samotný náběh (a′ · sin).
 * Obě budí proud v druhé cívce, proto i při zapnutí a vypnutí působí proti změně, která je vidět. Při v = 1 je to přesně `stridavy`.
 */
export function nabeh(uhel, v, dv) {
	const a = v * v * (3 - 2 * v), da = 6 * v * (1 - v) * dv, f = stridavy(uhel);
	const pole = a * f.pole, zmena = a * v * f.zmena + (da * f.pole) / (TAU * KMITY), i2 = -ZATEZ * zmena;
	return { a, pole, zmena, i1: pole - i2, i2 };
}
/** Kolik náboje prošlo od začátku kmitu (součet proudu v čase). */
export const naboj = (uhel) => ({ q1: -Math.cos(uhel) + ZATEZ * Math.sin(uhel), q2: -ZATEZ * Math.sin(uhel) });

/** Stejnosměrný proud: pole se k cíli (1 zapnuto, 0 vypnuto) blíží plynule, pak se nemění. */
export function stejnosmerny(pole, cil) {
	const zmena = cil - pole, i2 = -ZATEZ * zmena;
	return { pole, zmena, i1: pole - i2, i2 };
}
export const krokPole = (pole, cil, dt) => { const n = cil + (pole - cil) * Math.exp(-dt / NABEH); return Math.abs(n - cil) < 0.004 ? cil : n; };
