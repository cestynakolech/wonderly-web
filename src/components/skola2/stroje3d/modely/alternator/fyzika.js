// Fyzika alternátoru: čisté funkce bez three.js a bez stránky. Čte je model, graf i zkouška.
// uhel = natočení rotoru v radiánech; 0 = severní pól míří přesně na cívku 1.
export const TAU = Math.PI * 2;
export const CIVKY = [0, TAU / 3, (2 * TAU) / 3]; // kde na statoru cívky stojí
export const POMALU = 0.5, RYCHLE = 1; // otáčky za sekundu
export const DILKU = 4; // napětí v dílcích při jedné otáčce za sekundu
export const OKNO = 4; // kolik sekund je v grafu

/** Magnetické pole v cívce i, −1 až 1. Kladné = míří od rotoru ven. */
export const pole = (uhel, i = 0) => Math.cos(uhel - CIVKY[i]);

/** Indukované napětí cívky i v dílcích = minus rychlost změny pole; roste s otáčkami (ot/s). */
export const napeti = (uhel, otacky, i = 0) => DILKU * otacky * Math.sin(uhel - CIVKY[i]);

/** O kolik se posune náboj ve vodiči (součet proudu v čase), 0 až 2. Závisí jen na poloze rotoru. */
export const posunNaboje = (uhel, i = 0) => 1 - Math.cos(uhel - CIVKY[i]);

/** Čas v grafu, který odpovídá poloze rotoru při stálých otáčkách. */
export const casVGrafu = (cykly, otacky) => { const n = OKNO * otacky; return (((cykly % n) + n) % n) / otacky; };
