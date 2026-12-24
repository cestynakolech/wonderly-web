// Přenos elektrické energie: čísla a výpočty. Stejné hodnoty jako simulace na stránce (výkon 8 800 kW, odpor vedení 5 Ω).
export const VYKON = 8800000; // W
export const ODPOR = 5;       // Ω
/** Napětí v jednotlivých úsecích cesty (V), podle výkladu stránky. */
export const NAPETI = { elektrarna: 10000, dalkove: 400000, stredni: 110000, mistni: 22000, dum: 230 };
export const proud = (U) => VYKON / U;                 // I = P : U
export const ztraty = (U) => ODPOR * proud(U) ** 2;    // P = R · I²
/** Okamžitý proud tří fází, posunutých o třetinu periody (podíl největší hodnoty). */
export const faze = (uhel) => [0, 1, 2].map((k) => Math.cos(uhel - (k * 2 * Math.PI) / 3));
/** Česky psané číslo s nezlomitelnou mezerou po tisících. */
export const cislo = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0');
/** Výška sloupku ztrát: přesně v poměru, 800 000 W = 2,8. */
export const sloupek = (U) => (2.8 * ztraty(U)) / ztraty(NAPETI.mistni);
