// Svah s vrstvami sněhu: texty a kroky. Bez three.js, aby šly použít i při sestavení stránky. Učivo je z výkladu podtématu Laviny.
import { nahrada } from './nahrada.js';
import { SKLON } from './vypocet.js';

export const BARVY = { tah: '#c92a2a', drzi: '#1864ab', prasklina: '#b03a00' };
const N = Math.sin((SKLON * Math.PI) / 180), K = Math.cos((SKLON * Math.PI) / 180), kolmo = (d) => [N * d, K * d, 0]; // vrstvy se rozkládají kolmo na svah
const dil = (id, nazev, pohyb, barva, veta, kam, navic) => ({ id, nazev, pohyb, barva, veta, rozlozeni: kolmo(kam), stitek: 'nahore', ...navic });
/** Krok přehraje kus děje a zastaví se (prázdná fáze, aby se tlačítko nerozsvěcelo samo). */
const krok = (nazev, dily, sily, od, stoj, trvani, veta, navic) => ({ nazev, dily, sily, faze: [od, od], stoj, trvani, veta, ...navic });
export const VAROVANI = 'Podle sklonu se nedá říct, že je svah bezpečný.';

const M = '.m3[data-m3=laviny]';
const STYL = `${M} .la-panel{border:2px solid #2b2a26;border-radius:10px;background:#fff;color:#2b2a26;padding:.3rem .7rem;text-align:center;line-height:1.25}
${M} .la-panel p{margin:0}${M} .la-panel .la-stav{font-size:1.1em;font-weight:700}
@media(min-width:1000px){${M} .la-panel{grid-column:1/3}}
@media(max-width:640px){${M} .m3-sila{font-size:.8rem;line-height:1.1;padding:0 .25rem}${M} .la-panel{padding:.2rem .4rem}}
@media(max-width:999px){${M} .m3-lupa{right:auto;left:8px;top:auto;bottom:8px}${M} .m3-scena{order:-3}${M} .la-panel{order:-2}${M} .la-panel .la-stav{min-height:2.5em;display:flex;align-items:center;justify-content:center}${M} .m3-ovladani{order:-1}}
@media(max-height:480px){${M} .m3-sila{font-size:.75rem;line-height:1.1;padding:0 .2rem}${M} .m3-jmeno{font-size:.7rem;padding:0;border-radius:50%;height:14px}${M} .m3-jmeno b{font-size:.75em}${M} .m3-jmeno i{display:none}}`;

export const popis = {
	id: 'laviny',
	nadpis: 'Svah s vrstvami sněhu',
	uvod: 'Podívej se dovnitř zasněženého svahu. Rozlož vrstvy a najdi tu, která praskne.',
	zjednoduseni: `Model je zjednodušený: ukazuje jen kousek svahu a jen jeden druh laviny, deskovou. Zrnka jsou mnohokrát zvětšená a slabá vrstva je silnější než ve skutečnosti. Barvy jen odlišují vrstvy. Sklon je jen příklad. ${VAROVANI}`,
	popisObrazu: 'Trojrozměrný model: výřez zasněženého svahu. Na zemi leží pevná vrstva sněhu, na ní slabá vrstva z větších zrnek, nad ní deska pevnějšího sněhu a nahoře nový sníh.',
	vyzva: ['Vyzkoušej to', 'Spusť model, nebo vrstvy rozlož posuvníkem. Klepni na vrstvu a dozvíš se o ní víc.'],
	vychoziNastaveni: {},
	panel: `<div class="la-panel"><style>${STYL}</style><p class="la-stav" data-la="stav"></p><p>${VAROVANI}</p></div>`,
	nazevDilu: 'Vrstvy',
	dily: [
		dil('novy', 'Nový sníh', 'přibývá', '#d0ebff', 'Napadl naposledy. Zvětší tíhu, která táhne sníh po svahu dolů.', 2.8),
		dil('deska', 'Deska', 'může sjet', '#74b0e4', 'Pevnější sníh: krystalky jsou k sobě přimrzlé. Leží na slabé vrstvě, a když ta praskne, celá deska sjede.', 1.4),
		dil('slaba', 'Slabá vrstva', 'může prasknout', '#9775fa', 'Má větší zrnka a mezi nimi mezery. Zrnka u sebe špatně drží.', 0, { odkryj: ['deska', 'novy'] }),
		dil('pevna', 'Pevná vrstva', 'zůstane ležet', '#a9cdec', 'Má drobná zrnka, která jsou k sobě přimrzlá. Při této lavině zůstane ležet.', -1.4),
		dil('zeme', 'Země', 'svah pod sněhem', '#b08d6a', 'Při delším mrazu je u země tepleji než výš ve sněhu. Tehdy mohou ve sněhu vznikat větší zrnka.', -2.8),
	],
	kroky: [
		krok('Vrstvy', ['novy', 'deska', 'slaba', 'pevna'], false, 0, 0.12, 2, 'Sníh napadne postupně, a proto leží ve vrstvách. Některé jsou pevné, jiné slabé. Zatím sníh leží, ale to neznamená, že je tu bezpečno.'),
		krok('Slabá vrstva', ['slaba'], false, 0, 0.12, 2, 'Podívej se skrz desku. Slabá vrstva má větší zrnka a mezi nimi mezery. Taková zrnka u sebe špatně drží.', { odkryj: ['deska', 'novy'] }),
		krok('Nový sníh', ['novy', 'deska'], true, 0, 0.22, 3, 'Část tíhové síly táhne sníh po svahu dolů, soudržnost a tření ho drží. Nový sníh tíhu zvětší.'),
		krok('Prasklina', ['slaba'], true, 0.24, 0.41, 2.4, 'Slabá vrstva nevydrží a praskne. Prasklá zrnka jsou oranžová.'),
		krok('Deska sjede', ['deska', 'novy'], true, 0.43, 0.632, 3, 'Tah převážil. Celá deska i s novým sněhem se utrhla a sjíždí. Lavina se někdy utrhne i na mírnějším svahu.'),
	],
	pohled: { slozeny: [24, 16], rozlozeny: [24, 12] },
	bez: ['rez'], chodRusiKrok: true, lupaDole: true, proudJde: (s) => !(s.rozlozeniCil > 0), proud: 'Síly', nahrada,
};
