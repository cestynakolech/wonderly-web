// Tlakoměry: průběh tlaku a převod na ručičku. Jen výpočty, bez knihovny three.js.
// Obrazovka je rovina xy, osa ručičky je v počátku. Stupnice není nakreslená od oka: každá čárka leží tam, kam ručičku při daném tlaku dovede mechanismus.
const hladce = (t) => t * t * (3 - 2 * t);

/** Tlak podle fáze děje. body = [fáze, tlak], mezi nimi plynule. */
const prubeh = (body) => (f) => { for (let i = 1; i < body.length; i++) if (f <= body[i][0]) { const [a, p] = body[i - 1], [b, q] = body[i]; return p + (q - p) * hladce((f - a) / (b - a)); } return body[body.length - 1][1]; };
/** Fáze, ve které má tlak hodnotu p, hledaná v úseku a až b, kde se tlak mění jedním směrem. */
const obracene = (tlak, a, b) => (p) => { const roste = tlak(b) > tlak(a); let x = a, y = b; for (let i = 0; i < 40; i++) { const m = (x + y) / 2; if (tlak(m) < p === roste) x = m; else y = m; } return (x + y) / 2; };

/** Klika délky b na ose v počátku a tyč délky l do bodu T: úhel kliky nejblíž k `blizko`. */
function klika(T, b, l, blizko) {
	const d = Math.hypot(...T), u = Math.atan2(T[1], T[0]), g = Math.acos(Math.max(-1, Math.min(1, (b * b + d * d - l * l) / (2 * b * d))));
	const k = (x) => { while (x - blizko > Math.PI) x -= 2 * Math.PI; while (x - blizko < -Math.PI) x += 2 * Math.PI; return x; };
	const [p, q] = [k(u + g), k(u - g)]; return Math.abs(p - blizko) < Math.abs(q - blizko) ? p : q;
}
const naKlice = (b, u) => [b * Math.cos(u), b * Math.sin(u)];

// ── aneroid (tlak v hPa) ─────────────────────────────────────────────────
export const KRABICKA = { x: -0.35, r: 1.1, dno: -2.15, okraj: -1.35, stena: 0.08, viko: 0.05 };
export const PAKA = { x: -1.75, y: -0.75, delka: 2.17 };
const KLIKA_A = 0.42, TYC_A = 0.75, SLOUPEK = 0.865;
/** O kolik je střed víka prohnutý dovnitř. Venku tlačí vzduch vždycky, uvnitř nic, proto je prohnuté pořád. */
export const pruhyb = (p) => 0.02 + (0.49 * (p - 960)) / 100;
/** Výška víka ve vzdálenosti r od středu: prohnutí desky upevněné po okraji a jemné vlnky. */
export const vikoY = (r, p) => { const q = Math.min(1, r / KRABICKA.r), t = 1 - q * q; return KRABICKA.okraj - pruhyb(p) * t * t + 0.022 * Math.sin(q * 5 * Math.PI) ** 2 * (1 - q); };
function aneroid(p) {
	const vrch = KRABICKA.okraj - pruhyb(p) + SLOUPEK, naklon = Math.atan2(vrch - PAKA.y, KRABICKA.x - PAKA.x);
	const F = [PAKA.x + PAKA.delka * Math.cos(naklon), PAKA.y + PAKA.delka * Math.sin(naklon)], u = klika(F, KLIKA_A, TYC_A, 0);
	return { p, vrch, naklon, tyc: [F, naKlice(KLIKA_A, u)], klika: u, rucicka: u }; // rucicka = o kolik je otočená doleva od svislice
}

// ── manometr (přetlak v barech) ──────────────────────────────────────────
export const TRUBICKA = { r: 1.3, delka: (1.3 * 290 * Math.PI) / 180, ven: 0.17, dovnitr: 0.115, kapalina: 1.05, narovnani: 0.03 };
export const ZACATEK = [0, -1.3], OHYB = 0.35; // pevný konec trubičky a poloměr ohybu přípojky
export const NADOBA = { x: -0.95, y: -3.75, r: 0.6, pul: 1.5, stena: 0.08 };
const KLIKA_M = 0.3, KLIKA_M0 = (-15 * Math.PI) / 180;
/** Tvar trubičky: část kružnice. Délka je stálá, s přetlakem roste poloměr, tedy se narovnává. */
export const oblouk = (p) => { const r = TRUBICKA.r * (1 + TRUBICKA.narovnani * p); return { r, uhel: TRUBICKA.delka / r, stred: [ZACATEK[0], ZACATEK[1] + r] }; };
/** Bod trubičky: u = úhel od pevného konce, n = posun směrem ven z oblouku. */
export const bodTrubicky = (o, u, n = 0) => [o.stred[0] + (o.r + n) * Math.sin(u), o.stred[1] - (o.r + n) * Math.cos(u)];
const TYC_M = (() => { const T = bodTrubicky(oblouk(0), oblouk(0).uhel), E = naKlice(KLIKA_M, KLIKA_M0); return Math.hypot(T[0] - E[0], T[1] - E[1]); })();
const klikaM = (p) => { let u = KLIKA_M0; for (let i = 1; i <= 20; i++) { const o = oblouk((p * i) / 20); u = klika(bodTrubicky(o, o.uhel), KLIKA_M, TYC_M, u); } return u; }; // po malých krocích, ať nepřeskočí na druhé řešení
const STRED_M = klikaM(2);
function manometr(p) { const o = oblouk(p), u = klikaM(p); return { p, oblouk: o, tyc: [bodTrubicky(o, o.uhel), naKlice(KLIKA_M, u)], klika: u, rucicka: u - STRED_M }; }

/** Odkud se rozjet, aby byl pohyb vidět hned: z prodlevy (a z posledního kousku před ní) rovnou za začátek další změny tlaku. Jinde beze změny. Výsledek nad 1 = další opakování děje. */
const rozjezd = (body) => (f) => {
	const delka = (j) => body[j][0] - body[j - 1][0], stoji = (j) => body[j][1] === body[j - 1][1];
	let kolo = 0, i = body.findIndex(([b], j) => j && f < b); const dal = () => { if (++i === body.length) { i = 1; kolo++; } };
	if (!stoji(i) && body[i][0] - f < 0.15 * delka(i)) dal();
	while (stoji(i)) dal();
	return Math.max(f, kolo + body[i - 1][0] + Math.min(0.02, 0.12 * delka(i)));
};
const BODY_A = [[0, 1013], [0.16, 1013], [0.36, 1040], [0.42, 1040], [0.6, 1013], [0.66, 1013], [0.86, 970], [0.9, 970], [1, 1013]], tlakA = prubeh(BODY_A);
const BODY_M = [[0, 0], [0.1, 0], [0.24, 1], [0.28, 1], [0.46, 3], [0.62, 3], [0.86, 0], [1, 0]], tlakM = prubeh(BODY_M);
const A1 = obracene(tlakA, 0.16, 0.36), A2 = obracene(tlakA, 0.66, 0.86), M1 = obracene(tlakM, 0.1, 0.24), M2 = obracene(tlakM, 0.28, 0.46);
export const PRISTROJE = {
	aneroid: { hloubka: 1.25, tlak: tlakA, rozjezd: rozjezd(BODY_A), faze: (p) => (p >= 1013 ? A1(p) : A2(p)), stav: aneroid, od: 970, do: 1040, stupnice: { od: 960, do: 1050, dilek: 5, cisla: 20, jednotka: 'hPa', znacka: 1013 } },
	manometr: { hloubka: 0.6, tlak: tlakM, rozjezd: rozjezd(BODY_M), faze: (p) => (p <= 1 ? M1(p) : M2(p)), stav: manometr, od: 0, do: 3, stupnice: { od: 0, do: 4, dilek: 0.5, cisla: 1, jednotka: 'bar' } },
};
export const cislo = (p) => String(Math.round(p)).replace(/^(\d)(\d{3})$/, '$1\u00a0$2');
