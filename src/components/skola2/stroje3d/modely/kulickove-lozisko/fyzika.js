// Kuličkové ložisko: rozměry a pohyb. Jen výpočty, bez three.js.
// Osa hřídele je x, úhel 0 = nahoru, kladné otáčení y → z (jako v jádru).
export const HRIDEL = 0.85;      // poloměr hřídele = otvor vnitřního prstence = otvor pouzdra
export const KULICKA = 0.4;      // poloměr kuličky
export const ROZTEC = 1.6;       // vzdálenost středu kuličky od osy
export const POCET = 8;
export const VNITRNI = ROZTEC - KULICKA; // 1,2 = dotyk s vnitřním prstencem
export const VNEJSI = ROZTEC + KULICKA;  // 2,0 = dotyk s vnějším prstencem
export const DRAZKA = 0.416;     // poloměr drážky, o 4 % větší než kulička: dotyk jen v jednom místě
export const RAMENO_IN = 1.32, RAMENO_OUT = 1.88, OBVOD = 2.35, PUL = 0.62; // okraje drážek, vnější poloměr, půlka šířky
export const KLEC = { r0: 1.48, r1: 1.72, prst: 0.12, x0: -0.3, x1: 0.46, x2: 0.58 }; // prst = půlka úhlu můstku

// Odvalování bez prokluzu. Dotyk s vnějším prstencem stojí: K·ROZTEC + S·KULICKA = 0.
// Dotyk s vnitřním má jeho rychlost: K·ROZTEC − S·KULICKA = VNITRNI. Odtud (na 1 otočku hřídele):
export const POMER_KLECE = VNITRNI / (2 * ROZTEC);      // 3/8
export const POMER_KULICKY = -VNITRNI / (2 * KULICKA);  // −3/2, kulička se točí opačně než hřídel

export const uhelKlece = (hridel) => hridel * POMER_KLECE;
export const uhelKulicky = (k, hridel) => (k * 2 * Math.PI) / POCET + hridel * POMER_KULICKY;
export const polohaKulicky = (k, hridel) => (k * 2 * Math.PI) / POCET + uhelKlece(hridel);

/** Profily [x, r] prstenců s drážkou. */
export function profily() {
	const kraj = Math.sqrt(DRAZKA ** 2 - (VNITRNI + DRAZKA - RAMENO_IN) ** 2), z = 0.05, n = 14;
	const oblouk = Array.from({ length: n + 1 }, (_, i) => kraj * (1 - (2 * i) / n)); // liché n+1: x = 0 je vrchol
	const hl = (x) => Math.sqrt(DRAZKA ** 2 - x * x);
	return {
		vnitrni: [[-PUL, HRIDEL], [PUL, HRIDEL], [PUL, RAMENO_IN - z], [PUL - z, RAMENO_IN], ...oblouk.map((x) => [x, VNITRNI + DRAZKA - hl(x)]), [-PUL + z, RAMENO_IN], [-PUL, RAMENO_IN - z]],
		vnejsi: [[PUL, OBVOD - z], [PUL - z, OBVOD], [-PUL + z, OBVOD], [-PUL, OBVOD - z], [-PUL, RAMENO_OUT + z], [-PUL + z, RAMENO_OUT], ...oblouk.map((x) => [-x, VNEJSI - DRAZKA + hl(x)]), [PUL - z, RAMENO_OUT], [PUL, RAMENO_OUT + z]],
		pouzdro: [[-PUL, HRIDEL], [PUL, HRIDEL], [PUL, OBVOD - z], [PUL - z, OBVOD], [-PUL + z, OBVOD], [-PUL, OBVOD - z]],
		hridel: [[-1.1, 0], [-1.1, HRIDEL - z], [-1.1 + z, HRIDEL], [2.4 - z, HRIDEL], [2.4, HRIDEL - z], [2.4, 0]],
	};
}
