// Drát zblízka: rozměry, mřížka a výpočet obvodu. Bez three.js, používá to scéna, náhradní obrázek i zkoušky.
// Osa drátu je x. Vlevo je záporný pól, vpravo kladný: elektrony jdou doprava (+x), dohodnutý směr proudu je doleva (−x).

export const ATOM_R = 0.27, ELEKTRON_R = 0.15;

/** Řady atomů v průřezu [y, z]: středy v polovinách, osou drátu tak vede volná cesta pro průlet. */
export const RAD = { 1: 4, 3: 12, 6: 24 }; // plocha průřezu : počet řad = stále 1 : 4
export function rady(S) {
	const v = [];
	for (let y = -3.5; y < 4; y++) for (let z = -3.5; z < 4; z++) v.push([y, z]);
	return v.sort((a, b) => Math.hypot(...a) - Math.hypot(...b)).slice(0, RAD[S]);
}
/** Poloměr drátu: plocha π·r² roste přesně s S. */
export const polomer = (S) => 1.17 * Math.sqrt(S);
/** Atomy mřížky pro délku L (v rozestupech atomů) a průřez S. */
export function mrizka(L, S) {
	const v = [];
	for (let i = 0; i < L; i++) for (const [y, z] of rady(S)) v.push([i + 0.5 - L / 2, y, z]);
	return v;
}

// ── nastavení odpor: obvod se žárovkou, baterie dává stále stejné napětí ──
// Hodnoty jsou poměrné, na obrazovce žádné číslo není. Skutečný rozdíl mědi a konstantanu je mnohem větší.
export const ZAROVKA = 3;
export const odporDratu = (latka, t) => (latka === 'konstantan' ? 3 : 0.5 + 1.5 * t); // t: 0 studený, 1 horký drát
export const proud = (R) => 1 / (ZAROVKA + R);
export const PROUD0 = proud(odporDratu('med', 0));
/** Ustálené ohřátí drátu procházejícím proudem, úměrné R · I². */
export const ohrev = (R) => 4 * R * proud(R) ** 2;

// ── nastavení rozmery: konstantan, ρ = 0,50 Ω·mm²/m ──
export const DELKY = [12, 24, 36], PRUREZY = [1, 3, 6];
export const naAtomy = (l) => l / 3; // 12 m → 4 rozestupy, 24 m → 8, 36 m → 12
export const ohmy = (l, S) => (l / 2) / S; // 0,50 · l : S

// ── rychlosti (rozestupů za sekundu) ──
export const NEUSPORADANA = 2.2;
export const POSUN = 0.95; // usměrněný posun studeným měděným drátem v obvodu se žárovkou
export const posunRozmery = (l) => (0.95 * 12) / l; // stejné napětí na delším drátu: slabší pole, pomalejší posun

/** Obvod pod drátem: výška drátu u baterie, spínač, baterie, žárovka. */
export const OBVOD = { x: 6, spinac: [-4.5, -3.1], baterie: 1.45, zarovka: 2.4 };
export const spodek = (nastaveni) => (nastaveni === 'rozmery' ? -4.3 : -3.75);
