// Siloměr: síly, natažení pružiny a rozměry. Bez three.js, používá ho model, náhradní obrázek i zkoušky.
// Délky jsou v jednotkách scény, síly v newtonech. Jedno závaží: 100 g, Země ho přitahuje silou přibližně 1 N (výklad 6. ročníku), model počítá přesně s 1 N.
export const L0 = 0.55, ROZSAH = 5; // délka nenatažené pružiny a rozsah stupnice
export const NASTAVENI = {
	sila: { k: 0.36, sipka: 0.36, max: 5, zacatek: 2, kryt: true }, // k = natažení na 1 N, sipka = délka šipky na 1 N
	deformace: { k: 0.3, sipka: 0.2, max: 8, zacatek: 2, kryt: false },
	vzajemne: { k: 0.32, sipka: 0.32, max: 5, zacatek: 3, kryt: true },
};
const mez = (x) => Math.min(1, Math.max(0, x)), hladce = (x) => x * x * (3 - 2 * x);
export const PRISUN = 0.4; // první část pohybu závaží: teprve přijíždí a za háček ještě netáhne

/** Síla při g závažích; g roste plynule, i-té závaží (od nuly) nejdřív přijede a pak postupně zatíží háček. */
export const silaZavazi = (g) => { let F = 0; for (let i = 0; i < g; i++) F += hladce(mez((g - i - PRISUN) / (1 - PRISUN))); return F; };
/** Jak daleko od nosiče ještě je i-té závaží (1 = teprve se objevilo, 0 = sedí). */
export const prijezd = (g, i) => 1 - hladce(mez((g - i) / PRISUN));
/** Trvalé protažení po největší síle `nej`, vyjádřené v dílcích stupnice. Do rozsahu žádné, po 8 N přesně 2 dílky. */
export const trvale = (nej) => (nej <= ROZSAH ? 0 : 2 * ((nej - ROZSAH) / 3) ** 2);
/** Natažení pružiny: přímo úměrné síle, po překročení rozsahu k němu přibude trvalé protažení. */
export const natazeni = (co, F, nej = F) => NASTAVENI[co].k * (F + trvale(nej));
/** Kam až pružina v daném nastavení dojde. */
export const nejvic = (co) => natazeni(co, NASTAVENI[co].max);

// ── rozměry siloměru; osa míří dolů, pružina visí na výšce 0 ──
export const SIRKA = 1.64, POUZDRO = { nahore: 0.2, dole: 0.2 };
export const spodek = (co) => -(L0 + nejvic(co) + POUZDRO.dole);
export const tycka = (co) => (NASTAVENI[co].kryt ? nejvic(co) + 0.3 : 0.25); // od ukazatele k oku háčku
export const HACEK = { r: 0.16, drat: 0.035 };
/** Výška, ve které háček drží to, co na něm visí = působiště síly. */
export const pusobiste = (co, x) => -(L0 + x + tycka(co) + 2 * HACEK.r - HACEK.drat);
export const znacka = (co, N) => -(L0 + NASTAVENI[co].k * N); // výška čárky na stupnici

// ── závaží ──
export const KOTOUC = { r: 0.44, vyska: 0.135, krok: 0.16 };
export const nosic = (co) => 0.42 + NASTAVENI[co].max * KOTOUC.krok; // od působiště k talířku

// ── dva siloměry: háčky se drží v místě x, siloměr je od něj k oku dlouhý `delka` ──
export const OKO = 0.5; // od závěsu pružiny nahoru ke konci oka
export const delka = (co, x) => OKO - pusobiste(co, x);
export function dvojice(varianta, F) { // kde jsou háčky a oba konce
	const d = delka('vzajemne', natazeni('vzajemne', F)), kraj = delka('vzajemne', nejvic('vzajemne'));
	const stred = varianta === 'jeden' ? kraj - d : 0; // pravý siloměr je připevněný: jeho konec stojí a háčky se posunou
	return { stred, vlevo: stred - d, vpravo: stred + d, kraj };
}

// ── děj při Měnit sílu: kolik newtonů (závaží) má být v které části cyklu ──
export const KONEC_DEJE = 0.9; // dál jsou jen místa kroků, děj je přeskočí
export const DEJ = { sila: [1, 2, 3, 4, 5, 4, 3, 2, 1, 0], vzajemne: [1, 2, 3, 4, 5, 4, 3, 2, 1, 0], deformace: [2, 4, 4, 0, 0, 8, 8, 0, 0, 0] };
export const usekDeje = (co, faze) => Math.min(DEJ[co].length - 1, Math.floor((faze / KONEC_DEJE) * DEJ[co].length));
