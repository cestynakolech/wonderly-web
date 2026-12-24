// Tlakoměry: texty a kroky dvou nastavení. Bez three.js, aby šly použít i při sestavení stránky.
// Texty vycházejí jen z výkladu stránek Atmosférický tlak (aneroid) a Přetlak, podtlak, vakuum (manometr), 7. ročník.
import { nahrada } from './nahrada.js';
import { PRISTROJE } from './mechanika.js';

const UVNITR = ['krabicka', 'viko', 'paka', 'tahlo', 'trubicka', 'kapalina']; // v zavřeném přístroji je odkryje průhledné pouzdro
const dil = (id, nazev, pohyb, barva, veta) => ({ id, nazev, pohyb, barva, veta, ...(UVNITR.includes(id) && { odkryj: ['pouzdro', 'cifernik'], odkryjVRezu: [] }) });
// Kam se díl posune při rozložení: vlevo pouzdro, uprostřed nad sebou díly, které si předávají pohyb, vpravo stupnice a pod ní ručička.
const ROZLOZENI = {
	aneroid: { pouzdro: [-5.2, 0, 0], krabicka: [0, -1.5, 0], viko: [0, -0.7, 0], paka: [0, 1.2, 0], tahlo: [0, 2.85, 0], cifernik: [3.9, -0.6, 0], rucicka: [3.9, -2.7, 0] },
	manometr: { pouzdro: [-5.9, 1.1, 0], nadoba: [0, -1.2, 0], trubicka: [0, 0, 0], kapalina: [0, 0, 0], tahlo: [0, 3.6, 0], cifernik: [4.7, -0.5, 0], rucicka: [4.7, -2.6, 0] }, // kapalina zůstává v trubičce
};
const DOLE = ['krabicka', 'rucicka', 'nadoba', 'kapalina'], STITEK = { krabicka: [0, -0.4, 0], kapalina: [-0.7, 0, 0] }; // jmenovka pod dílem; o kolik je posunutá, aby nic nezakryla
const krok = (nazev, dily, faze, stoj, trvani, sipky, veta) => ({ nazev, dily, faze, stoj, trvani, sipky, veta });
const STYL = `.m3 .tl-panel{border:2px solid #2b2a26;border-radius:10px;background:#fff;padding:.2rem .7rem}
.m3 .tl-panel label{display:flex;align-items:center;gap:.6rem;font-weight:700;min-width:0;white-space:nowrap}
.m3 .tl-panel input{flex:1;min-width:60px;width:100%;height:44px;margin:0;accent-color:#e8590c;cursor:pointer;touch-action:pan-y}
.m3 .tl-panel output{min-width:5.2rem;text-align:right}
@media(min-width:1000px){.m3 .tl-panel{grid-column:1/3}}
@media(min-width:641px) and (max-width:999px){.m3[data-m3^=tlakomery] .m3-karta{order:1}.m3[data-m3^=tlakomery] .m3-postup{order:2}.m3[data-m3^=tlakomery] .m3-ovladani{order:3}.m3[data-m3^=tlakomery] .m3-dily{order:4}}
/* posuvník rozložení hned pod obrazem, aby byl při tažení vidět model; Spustit a Řez zůstanou pod kroky */
@media(max-width:999px){.m3[data-m3^=tlakomery] .m3-hlavni{grid-template-columns:auto minmax(0,1fr)}.m3[data-m3^=tlakomery] .m3-hlavni>*{grid-column:1/-1}.m3[data-m3^=tlakomery] .m3-ovladani{display:contents}.m3[data-m3^=tlakomery] .m3-posuv{grid-column:1/-1;order:0}.m3[data-m3^=tlakomery] [data-akce=chod],.m3[data-m3^=tlakomery] [data-akce=rez]{order:3;justify-self:start}}
@media(max-width:640px){.m3 .tl-panel{order:0;padding:0 .5rem}.m3 .tl-panel label{gap:.35rem}.m3 .tl-panel output{min-width:4rem}}`;
const panel = (nazev, p, krokPosuvu, udaj) => `<div class="tl-panel"><style>${STYL}</style><label>${nazev}<input type="range" min="${p.od}" max="${p.do}" step="${krokPosuvu}" value="${p.tlak(0)}" data-tl="tlak" />${udaj ? '<output data-tl="udaj"></output>' : ''}</label></div>`;

export const NASTAVENI = {
	aneroid: {
		nadpis: 'Aneroid zevnitř',
		uvod: 'Aneroid je kovový barometr. Sleduj, jak vzduch prohne víko krabičky a pohne ručičkou.',
		zjednoduseni: 'Model je zjednodušený: víko se ve skutečnosti pohne jen nepatrně, tady je jeho pohyb mnohem větší. Přístroj není vzduchotěsný, kolem krabičky je tedy stejný tlak jako venku. Delší šipky znamenají větší tlak vzduchu, rozdíl jejich délek je zvětšený.',
		popisObrazu: 'Trojrozměrný model aneroidu v řezu. Krabička s pružným víkem je pákou a táhlem spojená s ručičkou.',
		vyzva: ['Vyzkoušej to', 'Posuvníkem měň tlak vzduchu, nebo pusť kroky. Klepnutím do modelu zjistíš, co v něm je.'],
		panel: panel('Tlak vzduchu', PRISTROJE.aneroid, 1, true),
		dily: [
			dil('krabicka', 'Krabička', 'stojí', '#8fa3b5', 'Je z ní vyčerpaný vzduch. Zevnitř proto na víko žádný vzduch netlačí.'),
			dil('viko', 'Pružné víko', 'prohýbá se', '#e8730c', 'Vzduch na něj tlačí shora. Čím větší je tlak, tím víc se víko prohne dovnitř.'),
			dil('paka', 'Páka', 'naklání se', '#2f9e44', 'Leží na sloupku víka. Její volný konec se pohne víc než víko.'),
			dil('tahlo', 'Táhlo', 'jde nahoru a dolů', '#7048e8', 'Přenáší pohyb páky na ručičku.'),
			dil('rucicka', 'Ručička', 'otáčí se', '#343a40', 'Při větším tlaku se otočí doprava, při menším doleva.'),
			dil('cifernik', 'Stupnice', 'stojí', '#e9ecef', 'Ukazuje tlak v hektopascalech (hPa). Oranžová značka je normální tlak.'),
			dil('pouzdro', 'Pouzdro', 'stojí', '#b08043', 'Drží všechny díly na svém místě.'),
		],
		kroky: [
			krok('Normální tlak', ['rucicka', 'cifernik'], [0, 0.08], 0.07, 1.2, false, 'Ručička ukazuje normální tlak, přibližně 1 013 hPa.'),
			krok('Krabička bez vzduchu', ['krabicka', 'viko'], [0.08, 0.16], 0.15, 1.2, true, 'V krabičce není vzduch. Vzduch zvenku tlačí na její pružné víko, a tak je víko prohnuté dovnitř.'),
			krok('Tlak stoupá', ['viko', 'paka'], [0.16, 0.42], 0.39, 5, true, 'Větší tlak prohne víko víc. Páka i táhlo jdou dolů a ručička se otočí doprava.'),
			krok('Tlak klesá', ['paka', 'tahlo'], [0.42, 0.66], 0.63, 5, true, 'Tlak se zmenšil. Pružné víko se vrací nahoru, zvedne páku i táhlo a ručička se otočí doleva.'),
			krok('Výš na kopci', ['rucicka', 'viko'], [0.66, 0.9], 0.88, 5, true, 'Aneroid vyneseme na kopec. S výškou tlak vzduchu klesá, víko je prohnuté méně a ručička ukazuje menší tlak.'),
		],
		pohled: { slozeny: [-14, 9], rozlozeny: [-14, 9], rez: [-12, 8] },
	},
	manometr: {
		nadpis: 'Manometr zevnitř',
		uvod: 'Manometr měří přetlak v nádobě. Sleduj, jak se ohnutá trubička narovnává a posouvá ručičku.',
		zjednoduseni: 'Model je zjednodušený: trubička se ve skutečnosti narovná jen mírně, tady je její pohyb mnohem větší. Šipky v nádobě ukazují přetlak. Čím jsou delší, tím je přetlak větší.',
		popisObrazu: 'Trojrozměrný model manometru v řezu. Kovová trubička ohnutá do oblouku je jedním koncem připojená k nádobě a druhým spojená s ručičkou.',
		vyzva: ['Vyzkoušej to', 'Posuvníkem měň přetlak v nádobě a čti ho na stupnici, nebo pusť kroky.'],
		panel: panel('Přetlak v nádobě', PRISTROJE.manometr, 0.05, false),
		dily: [
			dil('nadoba', 'Nádoba', 'stojí', '#a3a19c', 'Je v ní vzduch, jehož přetlak měříme. Trubička je k ní připojená jedním koncem.'),
			dil('trubicka', 'Trubička', 'narovnává se', '#e8a33d', 'Je kovová a ohnutá do oblouku. Když tlak v nádobě vzroste, mírně se narovná jako papírová frkačka, do které foukneme.'),
			dil('kapalina', 'Kapalina', 'pohybuje se s trubičkou', '#339af0', 'Trubička je jí částečně naplněná.'),
			dil('tahlo', 'Táhlo', 'posouvá se', '#7048e8', 'Spojuje uzavřený konec trubičky s ručičkou.'),
			dil('rucicka', 'Ručička', 'otáčí se', '#343a40', 'Čím větší je přetlak, tím dál doprava se otočí.'),
			dil('cifernik', 'Stupnice', 'stojí', '#e9ecef', 'Ukazuje přetlak v barech. 1 bar = 100 000 Pa.'),
			dil('pouzdro', 'Pouzdro', 'stojí', '#b08043', 'Drží všechny díly na svém místě.'),
		],
		kroky: [
			krok('Bez přetlaku', ['rucicka', 'cifernik'], [0, 0.08], 0.07, 1.2, false, 'V nádobě je stejný tlak jako venku. Ručička ukazuje nulu.'),
			krok('Přetlak 1 bar', ['nadoba', 'trubicka'], [0.08, 0.27], 0.26, 4, true, 'Do nádoby jsme vtlačili víc vzduchu a tlak v ní vzrostl. Trubička se mírně narovnala a posunula ručičku na 1 bar.'),
			krok('Přetlak 3 bary', ['trubicka', 'tahlo'], [0.27, 0.5], 0.48, 5, true, 'Tlak dál roste. Trubička se narovná víc a její uzavřený konec táhlem otočí ručičku na 3 bary.'),
			krok('Celkový tlak', ['cifernik', 'nadoba'], [0.5, 0.62], 0.56, 1.2, true, 'Manometr ukazuje jen rozdíl proti okolí, tedy 3 bary. Okolní vzduch má asi 1 bar, celkový tlak v nádobě je proto asi 4 bary.'),
			krok('Tlak klesá', ['trubicka', 'rucicka'], [0.62, 0.92], 0.89, 5, true, 'Vzduch z nádoby vypustíme. Trubička se zase ohne a ručička se vrátí na nulu.'),
		],
		pohled: { slozeny: [-14, 9], rozlozeny: [-14, 9], rez: [-12, 7] },
	},
};

export function popisPro(nastaveni = 'aneroid') {
	return { id: nastaveni === 'aneroid' ? 'tlakomery' : 'tlakomery--' + nastaveni, ...NASTAVENI[nastaveni], dily: NASTAVENI[nastaveni].dily.map((d) => ({ ...d, rozlozeni: ROZLOZENI[nastaveni][d.id], stitek: DOLE.includes(d.id) ? 'dole' : 'nahore', ...(STITEK[d.id] && { stitekPosun: STITEK[d.id] }) })), rezNaZacatku: true, chodRusiKrok: true, lupaDole: true, nahrada: () => nahrada(nastaveni) };
}
export const popis = popisPro('aneroid');
