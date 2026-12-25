// Kladky: vedení lana, dráhy, otáčení kol a síly. Jen výpočty, bez three.js.
// x doprava, y nahoru, y = 0 je spodek stropu, osy kol míří k divákovi. Úhel kladný proti směru hodinových ručiček.
const PI = Math.PI;
export const METR = 1.25;             // jeden metr dráhy v modelu
export const ZDVIH = 1;               // o kolik metrů se břemeno zvedne (výklad: 1 m)
export const R = 0.62;                // vzdálenost středu lana od osy kladky
export const LANO = 0.055;            // poloměr lana
export const TIHA = 20;               // N, závaží 2 kg
export const PEVNA_Y = -0.95;         // výška osy pevné kladky
export const VOLNA_Y = -3.5;          // výška osy volné kladky, když je břemeno dole
export const ZAVES = 0.9;             // břemeno visí tak hluboko pod osou volné kladky
export const KOLO = { drazka: R - LANO, okraj: 0.72, sirka: 0.16, vnitrek: 0.46, hlava: 0.24, dira: 0.115, osa: 0.105 };

const usecka = (x, y0, y1) => ({ druh: 'usecka', x, y0, y1, delka: Math.abs(y1 - y0) });
const oblouk = (x, y, a0, a1) => ({ druh: 'oblouk', x, y, a0, a1, delka: R * Math.abs(a1 - a0) });

// Každá sestava: `nosne` = počet částí lana, které nesou břemeno, `smer` = kam jde držadlo,
// `zacatek(h)` = lano od začátku až k poslednímu rovnému kusu, `konec` = kde ten kus začíná, `drzadlo0` = jeho výška dole.
export const SESTAVY = {
	pevna: { nosne: 1, smer: -1, drzadlo0: -2.0, zacatekStoji: false,
		kola: () => [{ druh: 'pevna', x: 0, y: PEVNA_Y }],
		bremeno: (h) => [-R, -3.9 + h],
		zacatek: (h) => [usecka(-R, -3.9 + h, PEVNA_Y), oblouk(0, PEVNA_Y, PI, 0)], konec: () => [R, PEVNA_Y] },
	volna: { nosne: 2, smer: 1, drzadlo0: -2.8, zacatekStoji: true,
		kola: (h) => [{ druh: 'volna', x: 0, y: VOLNA_Y + h }],
		bremeno: (h) => [0, VOLNA_Y - ZAVES + h],
		zacatek: (h) => [usecka(R, 0, VOLNA_Y + h), oblouk(0, VOLNA_Y + h, 0, -PI)], konec: (h) => [-R, VOLNA_Y + h] },
	kladkostroj: { nosne: 2, smer: -1, drzadlo0: -1.7, zacatekStoji: true,
		kola: (h) => [{ druh: 'volna', x: -R, y: VOLNA_Y + h }, { druh: 'pevna', x: R, y: PEVNA_Y }],
		bremeno: (h) => [-R, VOLNA_Y - ZAVES + h],
		zacatek: (h) => [usecka(-2 * R, 0, VOLNA_Y + h), oblouk(-R, VOLNA_Y + h, PI, 2 * PI), usecka(0, VOLNA_Y + h, PEVNA_Y), oblouk(R, PEVNA_Y, PI, 0)], konec: () => [2 * R, PEVNA_Y] },
};
const soucet = (c) => c.reduce((a, u) => a + u.delka, 0);
/** Stálá délka lana: určí ji poloha, když je břemeno dole. */
export const DELKA = Object.fromEntries(Object.entries(SESTAVY).map(([id, q]) => [id, soucet(q.zacatek(0)) + Math.abs(q.drzadlo0 - q.konec(0)[1])]));

/** Bod lana ve vzdálenosti s od začátku a směr lana v něm. */
export function bodLana(cesta, s) {
	let i = 0;
	while (i < cesta.length - 1 && s > cesta[i].delka) s -= cesta[i++].delka;
	const u = cesta[i];
	if (u.druh === 'usecka') { const m = Math.sign(u.y1 - u.y0); return [u.x, u.y0 + m * s, 0, m]; }
	const m = Math.sign(u.a1 - u.a0), a = u.a0 + (m * s) / R;
	return [u.x + R * Math.cos(a), u.y + R * Math.sin(a), -m * Math.sin(a), m * Math.cos(a)];
}

/** Celá sestava, když je břemeno zvednuté o `zdvih` metrů. Poloha držadla i otočení kol plyne ze stálé délky lana. */
export function poloha(id, zdvih) {
	const q = SESTAVY[id], h = zdvih * METR, zac = q.zacatek(h), klid = q.zacatek(0), [x, y] = q.konec(h);
	const drzadlo = [x, y + q.smer * (DELKA[id] - soucet(zac))], cesta = [...zac, usecka(x, y, drzadlo[1])], kola = q.kola(h);
	// Kolo se po laně neklouže: natočí se o tolik, o kolik lana se před jeho obloukem ubylo.
	let k = 0, ubylo = 0;
	zac.forEach((u, i) => { ubylo += klid[i].delka - u.delka; if (u.druh === 'oblouk') kola[k++].uhel = (Math.sign(u.a1 - u.a0) * ubylo) / R; });
	return { cesta, kola, bremeno: q.bremeno(h), drzadlo, vytazeno: (q.smer * (drzadlo[1] - q.drzadlo0)) / METR };
}
/** Tah v laně bez tření a bez hmotnosti kladky. */
export const tah = (id) => TIHA / SESTAVY[id].nosne;

// Jeden cyklus: dole, zvedání, nahoře, spouštění, dole.
// od: jen krátký klid dole, aby se po Spustit obraz hnul do půl vteřiny (jádro samo ještě 1,2 s zrychluje)
export const CAS = { od: 0.004, nahore: 0.5, drzet: 0.66, konec: 0.96 };
const plynule = (t) => (1 - Math.cos(PI * Math.min(1, Math.max(0, t)))) / 2;
// zvedání: hned plynulý tah, posledních 20 % doby zpomaluje do klidu
const BRZDA = 0.2;
const TAH = 1 / (1 - BRZDA / 2);
const tahni = (t) => { const x = Math.min(1, Math.max(0, t)); return x < 1 - BRZDA ? TAH * x : 1 - (TAH * (1 - x) ** 2) / (2 * BRZDA); };
export const zdvih = (f) => ZDVIH * (f < CAS.drzet ? tahni((f - CAS.od) / (CAS.nahore - CAS.od)) : 1 - plynule((f - CAS.drzet) / (CAS.konec - CAS.drzet)));
/** Kam přeskočit, když se po Spustit závaží skoro nehýbe (stojí, nebo zbývá pár centimetrů): hned na opačný pohyb ve stejné výšce, obraz tedy neposkočí. Jinak totéž f. */
const KOUSEK = 0.04;
export const hnedPohyb = (f) => {
	const z = zdvih(f) / ZDVIH;
	if (f < CAS.drzet) return z > 1 - KOUSEK ? CAS.drzet + ((CAS.konec - CAS.drzet) * Math.acos(2 * z - 1)) / PI : Math.max(f, CAS.od);
	return z < KOUSEK ? 1 + CAS.od + ((CAS.nahore - CAS.od) * z) / TAH : f;
};
export const zvedaSe = (f) => f > CAS.od && f < CAS.nahore;
