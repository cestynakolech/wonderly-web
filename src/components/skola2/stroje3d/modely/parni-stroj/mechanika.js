// Parní stroj a parní turbína: jen výpočty, bez three.js. Čte odsud model, náhradní obrázek i zkouška.
// Parní stroj: a = úhel ve stupních, 0 = píst úplně vlevo, 180 = úplně vpravo. Délky jsou v jednotkách modelu.
const S = Math.PI / 180;
export const hladce = (t) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };

export const KX = 2.8;                       // střed hřídele [KX, 0]
export const R = 1, L = 2.7, TYC = 3.2;      // rameno kliky, délka ojnice, vzdálenost pístu od čepu ojnice
export const CX = KX - L - TYC;              // střed válce
export const PUL = 1.38, PIST = 0.2, VRT = 1; // půlka vnitřní délky válce, půlka tloušťky pístu, vnitřní poloměr
export const SEDLO = 1.85;                   // výška plochy, po které klouže šoupátko
export const KANAL = [0.43, 0.67], VYFUK = 0.15, USTI = [1.16, 1.38]; // kanály k válci u šoupátka, půlka výfuku, ústí ve válci (od středu)
export const DUTINA = 0.41, OKRAJ = 0.69;    // půlka dutiny a celého šoupátka
export const TV = 2.08, CEP_Y = TV;          // výška tyče šoupátka

/** Čep kliky; stroj se při pohledu zepředu točí po směru hodinových ručiček. */
export const cepKliky = (a) => [KX - R * Math.cos(a * S), R * Math.sin(a * S)];
export const cepOjnice = (a) => { const [x, y] = cepKliky(a); return x - Math.sqrt(L * L - y * y); };
export const pist = (a) => cepOjnice(a) - TYC;

// výstředník na hřídeli posouvá šoupátko: čtvrt otáčky před klikou, opraveno o sklon jeho tyče
export const CEP_X = CX + 2.35, VYSTR = 0.257;       // kde je čep tyče šoupátka uprostřed zdvihu, výstřednost
const SKLON = Math.atan2(CEP_Y, KX - CEP_X);
export const stredVystredniku = (a) => [KX + VYSTR * Math.sin(a * S + SKLON), VYSTR * Math.cos(a * S + SKLON)];
const e0 = stredVystredniku(0);
export const TYC_V = Math.hypot(e0[0] - CEP_X, e0[1] - CEP_Y); // délka tyče výstředníku
/** Posun šoupátka od středu; + doprava = pára jde vlevo od pístu. */
export const soupatko = (a) => { const [x, y] = stredVystredniku(a), d = CEP_Y - y; return x - Math.sqrt(TYC_V * TYC_V - d * d) - CEP_X; };

const prunik = (a, b, c, d) => Math.max(0, Math.min(b, d) - Math.max(a, c));
/** Jak široko je otevřený kanál (strana −1 vlevo, +1 vpravo) do prostoru s párou a do výfuku. */
export const otevreno = (a, strana) => {
	const v = soupatko(a), k = strana < 0 ? [-KANAL[1], -KANAL[0]] : KANAL;
	return { para: prunik(...k, -9, v - OKRAJ) + prunik(...k, v + OKRAJ, 9), vyfuk: prunik(...k, v - DUTINA, v + DUTINA) };
};
/** Prostor vlevo a vpravo od pístu [od, do] na ose x. */
export const prostor = (a, strana) => (strana < 0 ? [CX - PUL, pist(a) - PIST] : [pist(a) + PIST, CX + PUL]);

// ── turbína: osa x, úhel 0 nahoře, kladné otáčení nahoře k divákovi ──
export const NABOJ = 0.7, TETIVA = 0.36;
export const TRYSKY = [-2.55, -1.6, -0.65], KOLA = [-2.1, -1.15, -0.2];
const OBRYS = [[-2.8, 1.05], [-2.1, 1.2], [-1.15, 1.48], [-0.2, 1.8], [0.1, 1.9]];
export const PLAST = OBRYS;
export const polomer = (x) => { if (x <= OBRYS[0][0]) return OBRYS[0][1]; for (let i = 1; i < OBRYS.length; i++) if (x <= OBRYS[i][0]) { const [a, b] = [OBRYS[i - 1], OBRYS[i]]; return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]); } return OBRYS.at(-1)[1]; };
export const PREVOD = 1.5;                   // turbína se točí rychleji než parní stroj
export const LOP_TRYSKA = { uhel0: -27.5, uhel1: -27.5, prohnuti: -0.13 }; // stojící: páru stočí do směru otáčení
export const LOP_KOLO = { uhel0: 17, uhel1: 28, prohnuti: 0.15 };         // otáčivé: páru stočí zpátky
/** Sklon dráhy páry (posun po obvodu na jednotku délky) v místě x. */
export const STOCENI = Math.tan(55 * S);
export function sklon(x) {
	const p = TETIVA * 0.45;
	for (let i = 0; i < TRYSKY.length; i++) {
		if (x < TRYSKY[i] - p) return 0;
		if (x < TRYSKY[i] + p) return STOCENI * hladce((x - TRYSKY[i] + p) / (2 * p));
		if (x < KOLA[i] - p) return STOCENI;
		if (x < KOLA[i] + p) return STOCENI * (1 - hladce((x - KOLA[i] + p) / (2 * p)));
	}
	return 0;
}
const KROKU = 200, X0 = -2.85, X1 = 0.15, tabulka = [0];
for (let i = 0; i < KROKU; i++) { const x = X0 + ((X1 - X0) * (i + 0.5)) / KROKU; tabulka.push(tabulka[i] + (sklon(x) * (X1 - X0)) / KROKU / ((NABOJ + polomer(x)) / 2)); }
/** O jaký úhel se pára stočila kolem osy, než došla do místa x. */
export const stoceni = (x) => { const t = Math.min(KROKU, Math.max(0, ((x - X0) / (X1 - X0)) * KROKU)), i = Math.min(KROKU - 1, Math.floor(t)); return tabulka[i] + (tabulka[i + 1] - tabulka[i]) * (t - i); };
export const OSOVA = 0.92;                   // o kolik se pára posune podél osy, když se kolo otočí o 1 radián
