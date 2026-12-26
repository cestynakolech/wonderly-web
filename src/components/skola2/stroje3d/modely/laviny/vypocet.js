// Svah s vrstvami sněhu: rozměry, průběh děje a síly. Bez three.js, ať to jde zkoušet i kreslit do náhradního obrázku.
// Osa x míří po svahu dolů, y kolmo od svahu, z k divákovi. 1 jednotka odpovídá asi půl metru.
export const SKLON = 35; // stupňů, příklad ze svahů „30° a víc“
export const D = 5, HL = 2.2; // výřez svahu: x od −D do D, z od −HL do HL
export const ZEME = 0.8, PEVNA = 1, SLABA = 0.6, DESKA = 1, NOVY = [0.2, 0.9]; // tloušťky vrstev, nový sníh od–do
export const Y = { pevna: 0, slaba: PEVNA, deska: PEVNA + SLABA, novy: PEVNA + SLABA + DESKA };
export const CYKLUS = 12; // s
export const DOBA = { snezi: 0.25, praska: 0.45, sjizdi: 0.73, zrnka: 0.79 }; // konce dob; do 1 se svah znovu zasněží
export const START = [0, HL]; // kde prasklina začne: uprostřed, běží na obě strany
export const PRYC = 2 * D + 0.6;

const mezi = (f, a, b) => Math.min(1, Math.max(0, (f - a) / (b - a)));
/** Vzdálenost zrnka od začátku praskliny. Dozadu se počítá jen málo, aby prasklina nekončila skrytě pod deskou. */
export const odZacatku = (x, z) => Math.abs(x - START[0]) + 0.05 * (START[1] - z);
export const NEJDAL = odZacatku(4.75, -HL); // za posledním zrnkem

export function stav(f) {
	const doba = f < DOBA.snezi ? 'lezi' : f < DOBA.praska ? 'praska' : f < DOBA.sjizdi ? 'sjizdi' : 'znovu';
	const u = mezi(f, DOBA.praska, DOBA.sjizdi), posun = PRYC * u * u; // rovnoměrně zrychlený pohyb
	const v = mezi(f, DOBA.zrnka, 0.97), nova = doba === 'znovu';
	return {
		doba, posun: nova ? 0 : posun, // o kolik deska sjela
		prasklo: doba === 'lezi' || nova ? 0 : NEJDAL * mezi(f, DOBA.snezi, DOBA.praska), // kam prasklina došla
		horni: nova ? mezi(f, DOBA.sjizdi, DOBA.zrnka) : 1, // doplněné horní půlky zrnek
		deska: nova ? DESKA * v : DESKA,
		novy: nova ? NOVY[0] * mezi(f, 0.97, 1) : NOVY[0] + (NOVY[1] - NOVY[0]) * mezi(f, 0, DOBA.snezi),
	};
}
/** Síly v jednotkách délky šipky: nový sníh je asi dvakrát lehčí než deska. Dokud deska leží, drží ji právě tolik, kolik ji táhne. */
export function sily(q) {
	const tah = 2.2 * (DESKA + 0.5 * q.novy);
	return { tah, drzi: q.doba === 'sjizdi' ? 0.45 * tah : tah };
}
/** Vločky: výška nad povrchem 0–1, nebo null, když právě nepadá. Padá jen sníh, který začal padat v době sněžení. */
export const PADU = 8;
export function vlocka(f, zrno) {
	const u = PADU * f + zrno, od = (Math.floor(u) - zrno) / PADU, [a, b] = f < 0.5 ? [DOBA.sjizdi - 1, DOBA.snezi - 0.03] : [DOBA.sjizdi, 2];
	return od >= a && od < b ? 1 - (u - Math.floor(u)) : null;
}
/** Opakovatelná „náhoda“. */
export const nahoda = (i) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
