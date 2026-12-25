// Nastavení „graf“ pro podtéma Vlastnosti střídavého proudu: jedna cívka a bod, který kreslí sinusoidu. Texty vycházejí z jeho výkladu.
import { nahrada } from './nahrada.js';

const M = '[data-m3="alternator--graf"]';
// do 999 px: obraz, hned pod ním posuvník rozložení, pak graf, karta a kroky; telefon naležato: graf vedle obrazu
const STYL = `${M} .ag-panel{border:2px solid #2b2a26;border-radius:10px;background:#fff;color:#2b2a26;padding:.3rem .6rem;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:.1rem .8rem;align-items:center;box-sizing:border-box}
${M} .ag-graf{grid-column:1/3;display:block;width:100%;height:132px}${M} .ag-graf text{font-weight:700;font-size:16px;fill:#2b2a26}
${M} .ag-stav,${M} .ag-cisla{margin:0;line-height:1.15}${M} .ag-cisla{font-weight:700;white-space:nowrap}${M} .ag-cisla span+span{margin-left:.9em}
@media(min-width:1000px){${M} .ag-panel{grid-column:1/3}}@media(min-width:1000px) and (max-height:800px){${M} .m3-scena{height:clamp(250px,48vh,420px)}}
@media(max-width:999px){${M} .m3-hlavni{display:flex;flex-wrap:wrap;column-gap:.5rem}${M} .m3-hlavni>*{flex:0 0 100%;min-width:0;box-sizing:border-box}${M} .m3-scena{order:-3;flex-basis:calc(100% - 6px);box-sizing:content-box}${M} .m3-ovladani{display:contents}${M} .m3-posuv{flex:0 0 100%;order:-2}${M} .ag-panel{order:-1}${M} :is(.m3-dily,.m3-postup){order:1}}
@media(min-width:641px) and (max-width:999px){${M} .m3-karta p{font-size:1.2rem;line-height:1.25}${M} .ag-stav,${M} .ag-cisla{font-size:1.15rem}}
@media(max-width:640px){${M} .m3-hlavni{gap:.45rem}${M} .m3-scena{flex-basis:calc(100vw - 16px);box-sizing:border-box;height:clamp(215px,36vh,330px)}${M} .m3-scena canvas{width:calc(100% - 52px)}${M} .m3-lupa{flex-direction:column;top:8px;right:4px}${M} .m3-postup{order:2}${M} .m3-ovladani>*{order:3}${M} .m3-dily{order:4}${M} .m3-posuv{order:-2}${M} .m3-karta{min-height:6.6rem}
${M} .ag-panel{padding:.2rem .4rem}${M} .ag-graf{height:122px}${M} .ag-graf text{font-size:14px}${M} .ag-stav,${M} .ag-cisla{font-size:.9rem}${M} .ag-cisla span+span{margin-left:.4em}${M} .ag-panel{column-gap:.2rem}
${M} .m3-postup{flex-wrap:nowrap;gap:.3rem}${M} .m3-postup ol{gap:0}${M} .m3-postup li button{width:35px}${M} .m3-postup>button{padding:.3rem;white-space:nowrap}}
@media(max-width:374px){${M} .ag-stav{min-height:2.3em}}@media(max-width:340px){${M} .m3-posuv{gap:.3rem}${M} .m3-posuv button{padding:.3rem .2rem}}
@media(max-width:999px) and (max-height:500px){${M} .m3-jmeno i{display:none}${M} .m3-popisky .m3-jmeno{padding:0;border-radius:50%}}
@media(min-width:560px) and (max-width:999px) and (max-height:500px) and (orientation:landscape){${M} .m3-scena{flex:0 0 calc(60% - .5rem - 6px);width:auto;margin-left:0;box-sizing:content-box}${M} .m3-scena canvas{width:calc(100% - 52px)}${M} .m3-lupa{flex-direction:column;top:8px;right:4px}${M} .ag-panel{order:-3;flex:0 0 40%;grid-template-columns:minmax(0,1fr);align-content:space-evenly;padding:.2rem .4rem}${M} .ag-graf{grid-column:1;height:120px}${M} .ag-graf text{font-size:14px}${M} .ag-stav,${M} .ag-cisla{font-size:.95rem;min-height:1.15em}${M} .ag-stav{min-height:2.3em}}`;

const ODKRYJ = ['stator', 'civka1'], DVA = ['civka1', 'rotor'];
/** Krok svázaný s polohou rotoru: od, do = část otočky. */
const cast = (nazev, od, doKdy, trvani, veta) => ({ nazev, dily: DVA, odkryj: [], faze: [od, doKdy], stoj: doKdy, trvani, veta });

export const popisGraf = {
	id: 'alternator--graf',
	nadpis: 'Otočka alternátoru a graf',
	uvod: 'Roztoč rotor a sleduj bod v grafu. Jeho polohu určuje natočení rotoru. Tmavá šipka ukazuje magnetické pole v cívce, žluté šipky proud.',
	zjednoduseni: 'Ve výkladu se otáčí cívka, tady se otáčí magnet a cívka stojí. Graf vyjde stejně. Rotor má jeden pól N a jeden pól S, proto jedna otočka nakreslí jednu vlnu. Model má jen jednu cívku a točí se mnohem pomaleji než alternátor pro síť s frekvencí 50 Hz. Aby proud tekl, musí být k cívce připojený spotřebič. Ten tu nekreslíme.',
	popisObrazu: 'Trojrozměrný model alternátoru. Uprostřed se otáčí magnet, nad ním stojí cívka.',
	vyzva: ['Vyzkoušej to', 'Spusť rotor, nebo klepni na krok 1. Klepnout můžeš i na díl modelu.'],
	proud: 'Pole a proud',
	bez: ['rez'],
	chodRusiKrok: true,
	nazevRychlosti: 'Otočky za sekundu',
	rychlosti: [{ nasobek: 1, nazev: '1' }, { nasobek: 2, nazev: '2' }],
	panel: `<div class="ag-panel"><style>${STYL}</style><svg class="ag-graf" role="img" aria-label="Graf střídavého napětí v čase. Bod kreslí vlnu podle natočení rotoru."></svg><p class="ag-stav">Rotor stojí, napětí je nulové.</p><p class="ag-cisla"></p></div>`,
	dily: [
		{ id: 'stator', nazev: 'Stator', pohyb: 'stojí', barva: '#aab4bd', rozlozeni: [0, 0, 0], stitek: 'nahore', stitekPosun: [0, -0.35, 0],
			veta: 'Pevná část alternátoru. Drží cívku.' },
		{ id: 'civka1', nazev: 'Cívka', pohyb: 'stojí', barva: '#f08c4a', rozlozeni: [-3.95, 0, 0], stitek: 'nahore', odkryj: ['stator'],
			veta: 'Indukuje se v ní střídavé napětí. Jeho průběh kreslí bod v grafu.' },
		{ id: 'rotor', nazev: 'Rotor', pohyb: 'točí se', barva: '#ee6b6b', rozlozeni: [-8, 0, 0], stitek: 'nahore', odkryj: ODKRYJ,
			veta: 'Magnet se severním pólem N a jižním pólem S. Podle jeho natočení se pohybuje bod v grafu.' },
		{ id: 'klika', nazev: 'Klika', pohyb: 'točí se', barva: '#e9c46a', rozlozeni: [1.2, 0, 0], stitek: 'dole', odkryj: ODKRYJ,
			veta: 'Klikou otáčíš rotorem. Doba jedné otočky je perioda.' },
	],
	kroky: [
		cast('Od nuly', 0, 0.25, 3, 'Na začátku je pól N u cívky a napětí je nulové. Po čtvrt otočky je největší a bod je na vrcholu.'),
		cast('K nule', 0.25, 0.5, 3, 'Po půl otočky je u cívky pól S. Napětí je zase nulové a proud právě mění směr.'),
		cast('Opačně', 0.5, 0.75, 3, 'Proud teče opačným směrem, vlna jde pod osu. Po třech čtvrtinách otočky je napětí zase největší.'),
		cast('Zpátky', 0.75, 1, 3, 'Pól N je zpátky u cívky a napětí je nulové. Proud znovu mění směr a všechno se opakuje.'),
		cast('Celá otočka', 0, 1, 6, 'Jedna otočka je jedna celá vlna. Doba jedné otočky je perioda T, tady 1\u00a0sekunda. Záběr je zpomalený.'),
		{ nazev: 'Rychleji', dily: DVA, odkryj: [],
			veta: 'Perioda je poloviční, frekvence dvojnásobná. Frekvenci poznáš podle počtu vln, ne podle jejich výšky.' },
	],
	pohled: { slozeny: [-61, 12], rozlozeny: [-14, 8] },
	nahrada: () => nahrada(true),
};
