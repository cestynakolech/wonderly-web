// Hydraulický zvedák: rozměry, dráhy a síly. Jen výpočty, bez three.js. Osa y míří nahoru, 0 = dno nádob.
export const DILEK = 0.25;            // jeden dílek stupnice
export const DILKU = 8;               // dráha malého pístu v dílcích (jako 8 cm u stříkaček na stránce)
export const ZDVIH = DILEK * DILKU;   // 2
export const R1 = 0.6;                // poloměr malého pístu
export const POMERY = { dva: 2, ctyri: 4 }; // S₂ : S₁
export const r2 = (v) => R1 * Math.sqrt(POMERY[v]);
export const X1 = -2.6, X2 = 1.5;     // osy nádob
export const STENA = 0.14, PIST = 0.35, DNO = 0.15;
export const H1 = 3, H2 = 0.9;        // výška kapaliny v klidu (auto dole)
export const VRCH1 = 3.45, VRCH2 = 2.35; // horní okraje nádob; na VRCH2 v klidu leží plošina
export const DRZADLO = 5.5, PLOSINA = 0.15, KOLA = VRCH2 + PLOSINA; // spodek držadla, tloušťka plošiny, kde stojí kola
export const KANAL = { y0: 0.1, y1: 0.5, z: 0.2, stena: 0.1 }; // čtyřhranná trubka mezi nádobami
export const TIHA = 1.8;              // délka šipky F₂ = tíha auta (při pomalém zvedání)

// Jeden cyklus: klid, zatlačení, držení, pomalé povolování, klid.
export const CAS = { od: 0.05, dole: 0.5, drzet: 0.62, konec: 0.95 };
const plynule = (t) => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, t)))) / 2;
/** Dráha malého pístu dolů. */
export const s1 = (f) => ZDVIH * (f < CAS.drzet ? plynule((f - CAS.od) / (CAS.dole - CAS.od)) : 1 - plynule((f - CAS.drzet) / (CAS.konec - CAS.drzet)));
/** Dráha velkého pístu nahoru: stejný objem, S₁ · s₁ = S₂ · s₂. */
export const s2 = (v, dolu) => dolu / POMERY[v];
/** Na malý píst se tlačí; v klidu leží plošina na okraji nádoby a kapalina auto nenese. */
export const tlaci = (f) => f > CAS.od && f < CAS.konec;
export const F1 = (v) => TIHA / POMERY[v]; // F₂ = F₁ · (S₂ : S₁)
