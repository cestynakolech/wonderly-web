// Stavebnice obvodu: výpočet proudů a napětí. Bez three.js.
// Zdroj 4 · 1,5 V = 6 V, žárovka se stálým odporem 30 Ω, dráty, spínač, pojistka a ampérmetr bez odporu, voltmetrem proud neprochází.
export const U = 6, R = 30, CLANKU = 4;
/** Zkratový proud není na stránce číslem uvedený („velmi velký“); tahle hodnota jen určuje rychlost šipek. */
export const ZKRAT = 1600;

/** sepnuto, pojistka = vede proud; venku = [levá, pravá] žárovka není zašroubovaná. Proudy v mA, napětí ve V. */
export function obvod({ varianta, sepnuto, pojistka, venku }) {
	const nic = { I: 0, I1: 0, I2: 0, U1: 0, U2: 0, zkrat: false };
	if (!sepnuto || !pojistka) return nic;
	const [a, b] = venku.map((v) => !v), i = (u, r) => (u / r) * 1000;
	if (varianta === 'zkrat') return { ...nic, I: ZKRAT, zkrat: true }; // drát bez odporu: na žárovce není napětí
	if (varianta === 'zasebou') { if (!a || !b) return nic; const I = i(U, R + R); return { ...nic, I, I1: I, I2: I, U1: (I / 1000) * R, U2: (I / 1000) * R }; }
	if (varianta === 'vedle') { const I1 = a ? i(U, R) : 0, I2 = b ? i(U, R) : 0; return { ...nic, I: I1 + I2, I1, I2, U1: a ? U : 0, U2: b ? U : 0 }; }
	return a ? { ...nic, I: i(U, R), I1: i(U, R), U1: U } : nic;
}
