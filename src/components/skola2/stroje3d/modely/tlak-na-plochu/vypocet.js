// Hřebík a lyže: plochy, tlak a pohyb lisu. Bez three.js, délky v centimetrech, sníh má povrch ve výšce 0.
export const SILY = [100, 200, 400];
/** Stykové plochy: mm2 pro přesné počítání v celých číslech, text pro děti. */
export const PLOCHY = {
	hrot: { mm2: 1, text: '1 mm²', m2: '0,000001 m²' },
	hlavicka: { mm2: 100, text: '1 cm²', m2: '0,0001 m²' },
	lyze: { mm2: 100000, text: '1 000 cm²', m2: '0,1 m²' },
};
export const HREBIK = { delka: 17, r: 0.4, hrot: Math.sqrt(0.01 / Math.PI), hlava: Math.sqrt(1 / Math.PI), kuzel: 2.4, uchyt: 2 };
export const LYZE = { delka: 100, sirka: 10, tloustka: 1, spicka: 9, zdvih: 7, vazani: 3 };
export const SNIH = { vrstva: 4, vrstev: 5, hloubka: 20 };

/** Tlak v pascalech: p = F : S. 1 m² = 1 000 000 mm². */
export const tlak = (F, co) => (F * 1000000) / PLOCHY[co].mm2;
/** 1234567 → „1 234 567“ s nezlomitelnými mezerami. */
export const cislo = (x) => String(x).replace(/\B(?=(\d{3})+$)/g, '\u00a0');
/** Tlak v jednotce, ve které vyjde malé celé číslo. */
export const tlakText = (p) => (p >= 1000000 ? `${cislo(p / 1000000)} MPa` : `${cislo(p / 1000)} kPa`);
/** Hloubka otisku v modelu. Záleží jen na tlaku a s tlakem vždy roste, poměr hloubek ale není poměr tlaků. */
export const hloubka = (p) => 2.6 + 2 * Math.log10(p / 1000);

// ── děj: lis sjede, tlačí, zvedne se a sníh se urovná; nic v něm nestojí déle než 0,15 s ──
export const CYKLUS = 6, NAD = 2, HORE = 3.5;
export const DOBY = { dotyk: 0.1, dole: 0.56, konec: 0.585, nahore: 0.85 };
export const STOJ = 0.58; // tady se krok zastaví: lis ještě tlačí
/** h = výška spodku tělesa nad sněhem, otisk = hloubka důlku, tlaci = lis působí silou na těleso. */
export function lisVeFazi(f, D) {
	const { dotyk, dole, konec, nahore } = DOBY, mezi = (a, b, x, y) => x + ((y - x) * (f - a)) / (b - a);
	if (f < dotyk) return { h: mezi(0, dotyk, HORE, 0), otisk: 0, tlaci: false, doba: 'dolu' };
	if (f < dole) { const d = mezi(dotyk, dole, 0, D); return { h: -d, otisk: d, tlaci: true, doba: 'tlaci' }; }
	if (f < konec) return { h: -D, otisk: D, tlaci: true, doba: 'tlaci' };
	if (f < nahore) return { h: mezi(konec, nahore, -D, NAD), otisk: D, tlaci: false, doba: 'otisk' };
	return { h: mezi(nahore, 1, NAD, HORE), otisk: mezi(nahore, 1, D, 0), tlaci: false, doba: 'urovnani' };
}
/** O kolik je spodek tělesa v místě x výš než jeho styková plocha (špička lyže, kužel hrotu). */
export function zvyseni(co, x) {
	if (co === 'lyze') { const t = (x - LYZE.delka / 2) / LYZE.spicka; return t > 0 ? LYZE.zdvih * t ** 1.5 : x < -LYZE.delka / 2 ? 1e3 : 0; }
	const a = Math.abs(x); if (co === 'hlavicka') return a <= HREBIK.hlava ? 0 : 1e3;
	return a > HREBIK.r ? 1e3 : Math.max(0, ((a - HREBIK.hrot) / (HREBIK.r - HREBIK.hrot)) * HREBIK.kuzel);
}
