// Hřebík a lyže: texty a kroky. Bez three.js, aby šly použít i při sestavení stránky. Učivo je z výkladu podtématu Tlak.
import { nahrada } from './nahrada.js';
import * as V from './vypocet.js';

export const BARVY = { F: '#1971c2', p: '#b03a00', S: '#c92a2a' };
/** Číslo a jednotka zůstanou na jednom řádku. */
export const spoj = (t) => t.replace(/(\d) (N|Pa|kPa|MPa|mm²|cm²|m²|cm|\d{3})(?![\p{L}\d])/gu, '$1\u00a0$2').replace(/(\d) (?=\d{3}(?!\d))/g, '$1\u00a0');
const dil = (id, nazev, pohyb, barva, veta, rozlozeni, navic) => ({ id, nazev, pohyb, barva, veta: spoj(veta), rozlozeni, stitek: 'nahore', ...navic });
/** Krok přehraje jedno zatlačení a zastaví se, když je těleso nejhlouběji (prázdná fáze, aby se tlačítko nerozsvěcelo samo). */
const krok = (varianta, nazev, dily, F, veta) => ({ varianta, nazev, dily, nastav: { F }, faze: [0, 0], stoj: V.STOJ, trvani: 2.9, veta: spoj(veta) });

const M = '.m3[data-m3=tlak-na-plochu]';
const STYL = `${M} .tl-panel{border:2px solid #2b2a26;border-radius:10px;background:#fff;color:#2b2a26;padding:.3rem .7rem;text-align:center;line-height:1.25}
${M} .tl-panel p{margin:0}${M} .tl-panel .tl-hlavni{font-size:1.15em;font-weight:700}
${M} .m3-lupa{top:auto;bottom:8px}
@media(min-width:1000px){${M} .tl-panel,${M} .tl-volby{grid-column:1/3}}
@media(max-width:999px){${M} .m3-varianta{order:-5}${M} .m3-scena{order:-4}${M} .m3-ovladani{order:-3}${M} .tl-volby{order:-2}${M} .tl-panel{order:-1}}
@media(max-width:640px){${M} .m3-hlavni{grid-template-columns:auto minmax(0,1fr);gap:.35rem}${M} .m3-hlavni>*,${M} .m3-posuv{grid-column:1/-1}${M} .m3-scena{height:clamp(220px,36vh,300px)}${M} .m3-ovladani{display:contents}${M} .m3-posuv{order:-4}${M} .m3-ovladani>button{order:-3;grid-column:auto;justify-self:start}${M} .tl-panel{padding:.15rem .4rem;min-height:5.2rem}${M} .m3-sila{font-size:.78rem;line-height:1.1;padding:0 .25rem}${M} .m3-karta{min-height:6.6rem}}
@media(max-width:999px) and (max-height:500px){${M} .m3-jmeno i{display:none}${M} .m3-popisky .m3-jmeno{padding:0;border-radius:50%}${M} .m3-sila{font-size:.75rem;line-height:1.05;padding:0 .25rem}}`;
const PANEL = `<div class="tl-panel"><style>${STYL}</style><p class="tl-hlavni" data-tl="hlavni"></p><p data-tl="plocha"></p><p data-tl="stav"></p></div><div class="tl-volby"><div class="m3-volba" role="group" aria-label="Síla lisu"><span>Síla lisu:</span>${V.SILY.map((F) => `<button type="button" data-tl-sila="${F}" aria-pressed="false">${F}\u00a0N</button>`).join('')}</div></div>`;
const S_HREBIKEM = ['spolu', 'hrot', 'hlavicka'], S_LYZI = ['spolu', 'lyze'], BLIZKO = ['hrot', 'hlavicka'];

export const popis = {
	id: 'tlak-na-plochu',
	nadpis: 'Hřebík a lyže',
	uvod: 'Lis zatlačí do sněhu hrot hřebíku, jeho hlavičku nebo lyži. Měň sílu i plochu a sleduj, jak hluboký otisk zůstane.',
	zjednoduseni: spoj('Model je zjednodušený: sníh je rozříznutý, aby byl otisk vidět, a počítáme jen se silou lisu. Lyže je krátká, její rovná část měří 100 cm × 10 cm. Hrot hřebíku má plochu 1 mm², počítáme jen jeho konec. Hloubka otisku ukazuje, kde je tlak větší a kde menší, nedá se z ní ale spočítat, kolikrát. Vrstvy sněhu jsou všude stejně silné, pomůžou ti otisky porovnat.'),
	popisObrazu: 'Trojrozměrný model: ruční lis tlačí na hřebík a na lyži, které stojí na rozříznutém sněhu. Hřebík se zaboří hluboko, lyže jen málo.',
	vyzva: ['Vyzkoušej to', 'Vyber, co lis zatlačí do sněhu a jakou silou. Porovnej otisky.'],
	nazevVariant: 'Co tlačí na sníh',
	varianty: [{ id: 'spolu', nazev: 'Hrot a lyže' }, { id: 'hrot', nazev: 'Hrot hřebíku' }, { id: 'hlavicka', nazev: 'Hlavička' }, { id: 'lyze', nazev: 'Lyže' }],
	vychoziVarianta: 'spolu',
	vychoziNastaveni: { F: 100 },
	panel: PANEL,
	dily: [
		dil('hrebik', 'Hřebík', 'jede s lisem', '#5c677d', 'Hrot má malou plochu, hlavička 100krát větší. Stejná síla proto vyvolá pod hrotem 100krát větší tlak.', [0, 0.3, 0], { varianty: S_HREBIKEM }),
		dil('lyze', 'Lyže', 'jede s lisem', '#2f9e44', 'Má velkou plochu, na kterou se síla rozloží. Proto se ve sněhu boří jen málo.', [0, 0.3, 0], { varianty: S_LYZI }),
		dil('plocha', 'Plocha', 'dotýká se sněhu', '#e03131', 'Červeně je plocha S, na kterou tlaková síla působí. Síla míří kolmo na ni.', [0, -0.2, 0], { stitek: 'dole', varianty: S_LYZI }),
		dil('plocha-hrebiku', 'Plocha', 'pod lupou', '#e03131', 'Červeně je plocha S, na kterou tlaková síla působí. Lupa ji ukazuje zvětšenou.', [0.6, 0.2, 0.9], { stitek: 'dole', varianty: BLIZKO }),
		dil('snih', 'Sníh', 'zůstane v něm otisk', '#a5cdf0', 'Tlaková síla ho deformuje. Čím větší je tlak, tím hlubší je otisk.', [0, -0.9, 0], { stitek: 'dole' }),
		dil('lis', 'Lis', 'tlačí dolů', '#f59f00', 'Tlačí svisle dolů silou, kterou si nastavíš.', [0, 0.9, 0]),
		dil('lupa', 'Lupa', 'zvětšuje', '#1098ad', 'Ukazuje zvětšený čtverec 1 cm². Je rozdělený na 100 malých čtverečků, každý má 1 mm².', [0.6, 0.3, 0], { varianty: BLIZKO }),
	],
	kroky: [
		krok('spolu', 'Stejná síla', ['hrebik', 'lyze', 'snih'], 100, 'Lis tlačí na hrot hřebíku i na lyži stejnou silou 100 N. Hrot se zaboří hluboko, lyže jen málo. Rozhoduje plocha.'),
		krok('hrot', 'Hrot', ['hrebik', 'plocha-hrebiku', 'lupa', 'snih'], 100, 'Hrot má plochu jen 1 mm² = 0,000001 m². Tlak je 100 : 0,000001 = 100 000 000 Pa = 100 MPa.'),
		krok('hlavicka', 'Hlavička', ['hrebik', 'plocha-hrebiku', 'lupa', 'snih'], 100, 'Hřebík jsme otočili. Hlavička má plochu 1 cm², to je 100krát víc než hrot. Tlak je 100krát menší: 1 MPa.'),
		krok('lyze', 'Lyže', ['lyze', 'plocha', 'snih'], 100, 'Lyže má plochu 1 000 cm² = 0,1 m². Tlak je jen 100 : 0,1 = 1 000 Pa = 1 kPa.'),
		krok('lyze', 'Větší síla', ['lyze', 'plocha', 'snih'], 400, 'Plocha je stejná, ale síla je 4krát větší. Tlak je také 4krát větší: 400 : 0,1 = 4 000 Pa = 4 kPa. Otisk je hlubší.'),
	],
	pohled: { slozeny: [14, 17], rozlozeny: [18, 17] },
	bez: ['rez'], chodRusiKrok: true, lupaDole: true, proudJde: (s) => !(s.rozlozeniCil > 0), proud: 'Šipky', nahrada,
};
