// Částice nad hladinou: texty a nastavení pro dvě stránky. Bez three.js, aby šly použít i při sestavení stránky.
// Texty vycházejí jen z výkladu stránek Vypařování a Kondenzace (kapalnění), 8. ročník.
import { nahrada } from './nahrada.js';

const MODRA = '#4c9be8', ORANZ = '#f76707', FIALOVA = '#845ef7';
const dil = (id, nazev, pohyb, barva, veta, navic = {}) => ({ id, nazev, pohyb, barva, veta, rozlozeni: [0, 0, 0], stitek: 'nahore', ...navic });
const krok = (nazev, veta, stav, varianta) => ({ nazev, veta, dily: [], rez: false, stav, ...(varianta && { varianta }) });

const STYL = `.m3 .hl-panel{border:2px solid #2b2a26;border-radius:10px;background:#fff;padding:.35rem .7rem;display:grid;gap:.3rem}
.m3 .hl-panel p{margin:0;line-height:1.25}.m3 .hl-radek{display:flex;align-items:center;gap:.4rem .6rem;flex-wrap:wrap}.m3 .hl-radek label{flex:1 1 15rem;display:flex;align-items:center;gap:.6rem;font-weight:700;min-width:0;white-space:nowrap}
.m3 .hl-panel input{flex:1;min-width:60px;width:100%;height:44px;margin:0;accent-color:#e8590c;cursor:pointer;touch-action:pan-y;box-sizing:border-box}
.m3 .hl-sloupec{display:flex;align-items:center;gap:.6rem;flex:1 1 9rem;font-weight:700;white-space:nowrap}.m3 .hl-sloupec i{flex:1;display:block;height:18px;border:2px solid #2b2a26;border-radius:6px;background:#f1f3f5;overflow:hidden}.m3 .hl-sloupec b{display:block;height:100%;width:0;background:#e8590c}
.m3 .hl-cisla{flex:0 1 auto;font-weight:700}.m3 .hl-srovnani{font-size:.9em;min-height:1.25em}
@media(min-width:1000px){.m3 .hl-panel{grid-column:1/3}}
@media(min-width:641px) and (max-width:999px){.m3[data-m3^=hladina] .m3-ovladani,.m3[data-m3^=hladina] .m3-dily{order:1}}
@media(max-width:640px){.m3 .hl-panel{order:0;padding:.25rem .5rem;gap:.15rem}.m3 .hl-radek{gap:.15rem .4rem}.m3 .hl-radek label{flex:1 1 8rem;flex-direction:column;align-items:stretch;gap:0;line-height:1.1}.m3 .hl-panel input{flex:none;margin-top:-9px}.m3 .hl-sloupec i{height:14px}.m3 .hl-srovnani{font-size:.82em;white-space:nowrap}.m3 .hl-sloupec{flex:1 1 6rem}}`;
const posuv = (text) => `<label>${text}<input type="range" min="0" max="100" value="50" step="1" data-hl="teplota" /></label>`;

export const NASTAVENI = {
	vyparovani: {
		nadpis: 'Částice nad hladinou',
		uvod: 'Sleduj, které částice odletí z vody. Měň teplotu, povrch a vítr.',
		zjednoduseni: 'Model je zjednodušený: skutečných částic je nesmírně mnoho a jsou mnohem menší. Tady je jich málo, a tak čísla při každém pokusu trochu kolísají. Některé částice se vrátí do vody, proto může počet odpařených i klesnout. Skutečná voda má v klidu vodorovnou hladinu, tady je částic tak málo, že tvoří kopeček. Částice vzduchu nejsou nakreslené, ale do páry narážejí. V krocích 1 až 5 dodává okolí vodě teplo, proto její teplota zůstává skoro stejná.',
		popisObrazu: 'Trojrozměrný model částic vody v hrnečku nebo v louži. Rychlejší částice odlétají z povrchu do vzduchu.',
		nazevVariant: 'Stejné množství vody', varianty: [{ id: 'hrnecek', nazev: 'V hrnečku' }, { id: 'louze', nazev: 'Rozlité po podlaze' }],
		vyzva: ['Vyzkoušej to', 'Pusť kroky, nebo sám měň teplotu, povrch a vítr. Vždy změň jen jednu věc.'],
		panel: `<div class="hl-panel"><style>${STYL}</style><div class="hl-radek">${posuv('Teplota vody')}<button type="button" data-hl="vitr" aria-pressed="false">Vítr</button><button type="button" data-hl="znovu" aria-label="Dolít vodu">Dolít</button></div><div class="hl-radek"><div class="hl-sloupec"><span>Teploměr</span><i><b></b></i></div><p class="hl-cisla"></p></div><p class="hl-srovnani"></p></div>`,
		pohled: { slozeny: [-22, 17], rozlozeny: [-22, 17] },
		dily: [
			dil('kapalina', 'Částice vody', 'drží pohromadě', MODRA, 'Stále se pohybují, ale navzájem se přitahují. Proto zůstávají u sebe.'),
			dil('rychle', 'Rychlejší částice', 'mají víc energie', ORANZ, 'Z povrchu mohou uniknout do vzduchu. Uvnitř vody uniknout nemohou.'),
			dil('para', 'Částice páry', 'letí vzduchem', FIALOVA, 'Odletěly z povrchu. Jsou to stejné částice jako ve vodě, jen jinak obarvené. Skutečná vodní pára není vidět.'),
			dil('nadoba', 'Hrneček', 'stojí', '#adb5bd', 'Voda v něm má malý povrch.', { varianty: ['hrnecek'] }),
			dil('podlaha', 'Podlaha', 'stojí', '#d9b98a', 'Voda rozlitá po podlaze má větší povrch než v hrnečku.', { varianty: ['louze'] }),
		],
		kroky: [
			krok('Studená voda', 'Voda nemusí vřít. Vypařuje se při každé teplotě, při které je kapalná. Ve studené vodě to jde pomalu.', { t: 0 }, 'hrnecek'),
			krok('Kdo odletí', 'Některé částice na povrchu získají dost energie, překonají přitahování ostatních a odletí.', { t: 0 }, 'hrnecek'),
			krok('Teplejší voda', 'Voda je teplejší a rychlých částic je v ní víc. Vypařování je rychlejší.', { t: 1 }, 'hrnecek'),
			krok('Větší povrch', 'Voda je stejně teplá jako v kroku 2 a je jí stejně. V louži má ale větší povrch, a proto se vypařuje rychleji.', { t: 0 }, 'louze'),
			krok('Vítr', 'Proti kroku 4 přibyl jen vítr. Odnáší páru nad vodou, a tak vypařování urychlí.', { t: 0, vitr: true }, 'louze'),
			krok('Ochlazování', 'Teplo teď nikdo nedodává. Odcházejí hlavně rychlejší částice, a tak se zbylá voda ochlazuje.', { t: 1, bezTepla: true }, 'louze'),
		],
	},
	kondenzace: {
		nadpis: 'Jak vznikají kapičky',
		uvod: 'Ochlaď stěnu a sleduj, co udělají částice páry.',
		zjednoduseni: 'Model je zjednodušený: skutečná kapička má nesmírně mnoho částic. Částice vzduchu nejsou nakreslené, ale do páry narážejí.',
		popisObrazu: 'Trojrozměrný model částic vodní páry ve vzduchu. U chladné stěny vlevo se částice shlukují do kapiček.',
		vyzva: ['Vyzkoušej to', 'Pusť kroky, nebo posuvníkem měň teplotu stěny. Klepnutím do modelu zjistíš, co v něm je.'],
		panel: `<div class="hl-panel"><style>${STYL}</style><div class="hl-radek">${posuv('Teplota stěny')}<button type="button" data-hl="znovu">Začít znovu</button></div><div class="hl-radek"><div class="hl-sloupec"><span>V kapičkách</span><i><b style="background:${MODRA}"></b></i></div><p class="hl-cisla"></p></div></div>`,
		pohled: { slozeny: [33, 14], rozlozeny: [33, 14] },
		dily: [
			dil('para', 'Částice páry', 'letí vzduchem', FIALOVA, 'Vodní pára je ve vzduchu, ale skutečná není vidět. Tady je obarvená, aby šla sledovat.'),
			dil('kapalina', 'Částice v kapičce', 'drží pohromadě', MODRA, 'Přitažlivé síly je udržely blízko sebe. Jsou to stejné částice jako v páře, jen jinak obarvené.'),
			dil('stena', 'Stěna', 'stojí', '#cfe8f7', 'Je jako studená sklenice. Vzduch se u ní ochladí a pára z něj může zkondenzovat.'),
		],
		kroky: [
			krok('Vlhký vzduch', 'Ve vzduchu létají částice vodní páry. Stěna je teplá. Když se částice potkají, většinou se zase rozletí.', { od: -1 }),
			krok('Stěna se ochladí', 'Vzduch u chladné stěny se ochladí. Částice páry se tam pohybují pomaleji.', { od: 0 }),
			krok('Shluky', 'Pomalejší částice udrží přitažlivé síly blízko sebe. Vznikají shluky.', { od: 8 }),
			krok('Kapičky', 'Shluky rostou a spojují se v kapičky kapaliny. Voda na stěně je tedy ze vzduchu.', { od: 28 }),
			krok('Stěna se ohřeje', 'Kapičky se zase vypařují. Vypařování je opačná změna než kondenzace.', { od: 44, hrej: true }),
		],
	},
};

export function popisPro(nastaveni = 'vyparovani') {
	const p = NASTAVENI[nastaveni]; if (!p) throw new Error('Neznámé nastavení hladiny: ' + nastaveni);
	return { id: 'hladina' + (nastaveni === 'vyparovani' ? '' : '--' + nastaveni), nastaveni, bez: ['rez', 'rozlozeni'], samoSpustit: true, nazevDilu: 'Co v modelu vidíš', ...p, nahrada: () => nahrada(nastaveni) };
}
export const popis = popisPro('vyparovani');
