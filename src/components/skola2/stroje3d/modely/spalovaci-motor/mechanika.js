// Mechanika čtyřtaktního motoru: jen výpočty, bez three.js. Z tohoto souboru čte model, náhradní obrázek i zkouška.
// Úhel kliky a je ve stupních celého cyklu 0 až 720; 0 = píst nahoře, začátek sání. Délky jsou v jednotkách modelu.
export const R = 1, L = 3;             // rameno kliky, délka ojnice (střed čepu ke středu čepu)
export const VALEC = 1;                // vnitřní poloměr válce
export const DNO = 0.6, PLAST = 0.45;  // od čepu pístu nahoru ke dnu a dolů k okraji pístu
export const HLAVA = 4.85, HLAVA_V = 1.25; // spodek hlavy (strop válce) a její výška
export const VALEC_DOLE = 1.5;
export const VYSSI = 0.25 - 2 / 17;    // o kolik je píst vznětového motoru vyšší, aby vzduch stlačil víc
export const VENTIL = { x: 0.55, r: 0.34, zdvih: 0.34 };
export const JISKRA = [347, 358], HORI_OD = 356;    // jiskra těsně před horní polohou
export const VSTRIK = [360, 390], VZNICENI = 367;   // nafta jde do stlačeného vzduchu a sama se vznítí

const S = Math.PI / 180;
const hladce = (t) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };

export const cepKliky = (a) => [R * Math.sin(a * S), R * Math.cos(a * S)];
export const cepPistu = (a) => { const [x, y] = cepKliky(a); return y + Math.sqrt(L * L - x * x); };
export const dnoPistu = (a, vznetovy = false) => cepPistu(a) + DNO + (vznetovy ? VYSSI : 0);
export const vyskaPlynu = (a, vznetovy) => HLAVA - dnoPistu(a, vznetovy);
export const stlaceni = (a, vznetovy) => vyskaPlynu(180, vznetovy) / vyskaPlynu(a, vznetovy); // kolikrát je plyn hustší než dole

/** Zdvih ventilu v jeho době: b = stupně od začátku doby (0 až 180), jinde nula. */
const zdvih = (b) => (b <= 0 || b >= 180 ? 0 : VENTIL.zdvih * hladce(b / 55) * hladce((180 - b) / 55));
export const saci = (a) => zdvih(a);
export const vyfukovy = (a) => zdvih(a - 540);
