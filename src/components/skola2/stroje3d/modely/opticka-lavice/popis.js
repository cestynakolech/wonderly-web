// Optická lavice: texty a kroky dvou nastavení. Bez three.js, aby šly použít i při sestavení stránky.
// Texty vycházejí jen ze stránek Kulová zrcadla a duté zrcadlo (zrcadlo) a Optická čočka (cocka), 7. ročník.
import { nahrada } from './nahrada.js';
import { MISTA, STINITKO, PRVKY, F, obraz, ostry } from './fyzika.js';

const dil = (id, nazev, pohyb, barva, veta, varianty) => ({ id, nazev, pohyb, barva, veta, rozlozeni: [0, 0, 0], stitek: 'nahore', ...(varianty && { varianty }) });
const krok = (varianta, nazev, dily, kam, veta) => ({ varianta, nazev, dily, kam, veta }); // kam: a = svíčka, s = stínítko, rovne = rovnoběžné paprsky, od = odkud se svíčka rozjede
const STYL = `.m3 .ol-panel{display:grid;gap:.1rem .9rem;border:2px solid #2b2a26;border-radius:10px;background:#fff;padding:.3rem .7rem}
.m3 .ol-panel label{display:flex;align-items:center;gap:.6rem;font-weight:700;min-width:0;white-space:nowrap}
.m3 .ol-panel input{flex:1;min-width:60px;width:100%;height:44px;margin:0;accent-color:#e8590c;cursor:pointer;touch-action:pan-y}
.m3 .ol-panel output{min-width:3.4rem;text-align:right}
.m3 .ol-stav{margin:0;line-height:1.25;min-height:2.5em;display:flex;align-items:center}
.m3[data-m3^=opticka-lavice] .m3-lupa{top:auto;bottom:8px}
.m3 .ol-dole{display:flex;align-items:center;gap:.7rem}.m3 .ol-dole button{flex:none}
@media(min-width:1000px){.m3 .ol-panel{grid-column:1/3}.m3 .ol-panel.ol-dva{grid-template-columns:1fr 1fr}.m3 .ol-dva .ol-dole{grid-column:1/3}.m3 .ol-stav{min-height:1.25em}}
@media(min-width:641px) and (max-width:999px){.m3[data-m3^=opticka-lavice] .m3-karta{order:1}.m3[data-m3^=opticka-lavice] .m3-postup{order:2}.m3[data-m3^=opticka-lavice] .m3-ovladani{order:3}.m3[data-m3^=opticka-lavice] .m3-dily{order:4}}
@media(max-width:640px){.m3[data-m3^=opticka-lavice] .m3-varianta button{font-size:.88rem;padding:.3rem .4rem}.m3 .ol-panel{order:1;padding:0 .5rem .2rem}.m3 .ol-panel label{gap:.4rem;font-size:.95rem}.m3 .ol-panel output{min-width:2.9rem}.m3 .ol-dole{gap:.5rem}.m3 .ol-dole button{max-width:6.4rem;font-size:.85rem;line-height:1.1}.m3 .ol-stav{font-size:.92rem;line-height:1.12;min-height:3.36em}.m3[data-m3^=opticka-lavice] .m3-karta{order:0;min-height:6.7rem;padding:.25rem .6rem}.m3[data-m3^=opticka-lavice] .m3-karta p{line-height:1.18}.m3[data-m3^=opticka-lavice] .m3-hlavni{gap:.4rem}}`;
const posuv = (co, nazev, od, kam, po, ted) => `<label><span data-ol="nazev-${co}">${nazev}</span><input type="range" min="${od}" max="${kam}" step="${po}" value="${ted}" data-ol="${co}" /><output data-ol="cislo-${co}">${ted} cm</output></label>`;
const panel = (posuvy) => `<div class="ol-panel${posuvy.length > 1 ? ' ol-dva' : ''}"><style>${STYL}</style>${posuvy.join('')}<div class="ol-dole"><button type="button" data-ol="rovne" aria-pressed="false">Rovnoběžné paprsky</button><p class="ol-stav" data-ol="stav" aria-live="polite"></p></div></div>`;
const SVICKA = (co) => posuv('svicka', `Svíčka od ${co}`, MISTA[0], MISTA[MISTA.length - 1], 6, 30);

const LAVICE = 'Díly na ní stojí v jedné ose. Malé dílky jsou po 2 cm, velké po 6 cm.';
export const NASTAVENI = {
	zrcadlo: {
		nadpis: 'Optická lavice: kulová zrcadla',
		uvod: 'Posouvej svíčku před zrcadlem a sleduj, kde se odražené paprsky setkají a jaký vznikne obraz.',
		zjednoduseni: 'Čárkovaná čára uprostřed je optická osa. Oranžový paprsek je rovnoběžný s osou, modrý je ohniskový, žluté míří na další místa zrcadla. Tečkovaná jsou jen prodloužení za zrcadlo, světlo tam nejde. Model je zjednodušený: všechny paprsky se v něm setkají přesně v jednom bodě. Skutečné kulové zrcadlo zobrazuje ostře jen předměty u osy. Obraz svíčky je nakreslený průsvitně, stojánky v něm chybí.',
		popisObrazu: 'Trojrozměrný model optické lavice se svíčkou a kulovým zrcadlem. Paprsky ze svíčky se odrážejí a vytvářejí obraz.',
		nazevVariant: 'Na lavici je', vychoziVarianta: 'dute',
		varianty: [
			{ id: 'dute', nazev: 'Duté zrcadlo' },
			{ id: 'vypukle', nazev: 'Vypuklé zrcadlo', dily: {
				zrcadlo: { nazev: 'Vypuklé zrcadlo', pohyb: 'odráží vnější stranou', veta: 'Odráží vnější, vypouklou stranou. Paprsky rozptyluje. Proto se hodí jako dopravní zrcadlo, zachytí velkou část prostoru.' },
				obraz: { veta: 'Je vždy zdánlivý, vzpřímený a zmenšený. Leží za zrcadlem.' },
				ohnisko: { pohyb: 'za zrcadlem', veta: 'Je zdánlivé, paprsky jím nikdy neprocházejí. Po odrazu jdou tak, jako by z něj vycházely.' },
				stred: { veta: 'Je to střed koule, ze které je zrcadlo vyrobené. U vypuklého zrcadla leží za zrcadlem.' } } },
			{ id: 'reflektor', nazev: 'Reflektor', dily: { zrcadlo: { veta: 'Odráží vnitřní, vydutou stranou. Když je žárovka v ohnisku, vytvoří rovnoběžný svazek.' } } },
		],
		panel: panel([SVICKA('zrcadla')]),
		dily: [
			dil('zrcadlo', 'Duté zrcadlo', 'odráží vnitřní stranou', '#a5b4c3', 'Odráží vnitřní, vydutou stranou. Je to malá část povrchu koule. V modelu má poloměr 24 cm.'),
			dil('svicka', 'Svíčka', 'předmět', '#ffd43b', 'Je to předmět, který zrcadlo zobrazuje. Její vzdálenost od zrcadla měníš posuvníkem.', ['dute', 'vypukle']),
			dil('zarovka', 'Žárovka', 'svítí na zrcadlo', '#ffd43b', 'Když ji dáš do ohniska, paprsky se odrazí jako rovnoběžný svazek. Tak svítí reflektory aut a svítilny.', ['reflektor']),
			dil('obraz', 'Obraz', 'vytváří ho zrcadlo', '#b197fc', 'Skutečný obraz vznikne tam, kde se odražené paprsky protnou. Zdánlivý obraz je za zrcadlem, tam se protnou jen prodloužení paprsků.', ['dute', 'vypukle']),
			dil('ohnisko', 'Ohnisko F', 'před zrcadlem', '#ff922b', 'Leží přesně uprostřed mezi středem S a vrcholem V. Ohnisková vzdálenost je tady 24 : 2 = 12 cm.'),
			dil('stred', 'Střed křivosti S', 'střed koule', '#74c0fc', 'Je to střed koule, ze které je zrcadlo vyrobené. Od vrcholu V je vzdálený o poloměr r, tady 24 cm.'),
			dil('lavice', 'Lavice se stupnicí', 'stojí', '#ced4da', LAVICE),
		],
		kroky: [
			krok('dute', 'Rovnoběžné paprsky', ['zrcadlo', 'ohnisko'], { rovne: true }, 'Paprsky rovnoběžné s osou se po odrazu setkají v ohnisku F. Tak jde soustředit třeba sluneční světlo.'),
			krok('dute', 'Dál než poloměr', ['svicka', 'obraz'], { a: 30, od: 18 }, 'Svíčka je od zrcadla dál než poloměr r. Obraz je skutečný, převrácený a zmenšený.'),
			krok('dute', 'Mezi poloměrem a ohniskem', ['svicka', 'obraz'], { a: 18, od: 30 }, 'Svíčka je blíž než poloměr r, ale dál než ohnisko. Obraz je skutečný, převrácený a zvětšený.'),
			krok('dute', 'Blíž než ohnisko', ['svicka', 'obraz'], { a: 6, od: 18 }, 'Odražené paprsky se neprotnou. Obraz je zdánlivý, vzpřímený a zvětšený. Tak funguje kosmetické zrcátko.'),
			krok('reflektor', 'Žárovka v ohnisku', ['zarovka', 'ohnisko'], { a: 12, od: 24 }, 'Paprsky z ohniska se po odrazu šíří jako rovnoběžný svazek. Proto je v reflektoru auta žárovka v ohnisku.'),
			krok('vypukle', 'Vypuklé zrcadlo', ['zrcadlo', 'ohnisko'], { rovne: true }, 'Rovnoběžné paprsky se po odrazu rozbíhají, jako by vycházely z ohniska za zrcadlem.'),
			krok('vypukle', 'Vždy zmenšený obraz', ['svicka', 'obraz'], { a: 6, od: 24 }, 'Obraz ve vypuklém zrcadle je vždy zdánlivý, vzpřímený a zmenšený, i když je svíčka blízko.'),
		],
		pohled: { slozeny: [-40, 15], rozlozeny: [-40, 15] },
	},
	cocka: {
		nadpis: 'Optická lavice: spojka a rozptylka',
		uvod: 'Posuň svíčku a pak posouvej stínítko, dokud na něm není její obraz ostrý.',
		zjednoduseni: 'Čárkovaná čára uprostřed je optická osa. Oranžový paprsek je rovnoběžný s osou, zelený je středový, žluté míří na další místa čočky. Tečkovaná jsou jen prodloužení paprsků, světlo tam nejde. Model je zjednodušený: všechny paprsky se v něm setkají přesně v jednom bodě a lámou se jen jednou, uprostřed čočky. Stínítko je tmavé, aby byl obraz dobře vidět, ve skutečnosti bývá bílé. Obraz stojánků model nekreslí.',
		popisObrazu: 'Trojrozměrný model optické lavice se svíčkou, čočkou a stínítkem. Na stínítku vzniká převrácený obraz svíčky.',
		nazevVariant: 'Na lavici je', vychoziVarianta: 'spojka',
		varianty: [
			{ id: 'spojka', nazev: 'Spojka' },
			{ id: 'rozptylka', nazev: 'Rozptylka', dily: {
				cocka: { nazev: 'Rozptylka', pohyb: 'světlo rozptyluje', veta: 'Uprostřed je nejtenčí, na okrajích nejširší. Rovnoběžné paprsky rozptyluje, jako by vycházely z jednoho bodu.' },
				obraz: { veta: 'Je vždy zdánlivý, vzpřímený a zmenšený. Leží před čočkou a na stínítku se zachytit nedá.' },
				stinitko: { veta: 'U rozptylky na něm ostrý obraz nevznikne nikde, ať ho posuneš kamkoli.' },
				ohniska: { veta: 'Ohniska rozptylky jsou zdánlivá, rovnoběžné paprsky jimi nikdy neprocházejí. Od čočky jsou tady 12 cm.' } } },
		],
		panel: panel([SVICKA('čočky'), posuv('stinitko', 'Stínítko od čočky', STINITKO.od, STINITKO.do, STINITKO.krok, 32)]),
		dily: [
			dil('svicka', 'Svíčka', 'předmět', '#ffd43b', 'Je to předmět, který čočka zobrazuje. Podle ouška na svícnu poznáš, že se obraz převrátil i do stran.'),
			dil('cocka', 'Spojka', 'světlo spojuje', '#74c0fc', 'Uprostřed je nejširší, na okrajích nejtenčí. Rovnoběžné paprsky spojí do ohniska.'),
			dil('stinitko', 'Stínítko', 'zachytí obraz', '#868e96', 'Ostrý obraz je na něm jen tam, kde se paprsky protnou. Jinde je obraz rozmazaný.'),
			dil('obraz', 'Obraz', 'vytváří ho čočka', '#b197fc', 'Skutečný obraz zachytíme na stínítku. Je převrácený: plamen je dole a ouško svícnu na druhé straně. Zdánlivý obraz vidí jen oko.'),
			dil('ohniska', 'Ohniska F a F´', '12 cm od čočky', '#ff922b', 'Čočka má dvě ohniska. Značky 2f jsou od čočky dvakrát dál než ohniska, tady 24 cm.'),
			dil('lavice', 'Lavice se stupnicí', 'stojí', '#ced4da', LAVICE),
		],
		kroky: [
			krok('spojka', 'Spojka a ohnisko', ['cocka', 'ohniska'], { rovne: true, s: 32 }, 'Spojka spojí paprsky rovnoběžné s osou do jednoho bodu, do ohniska F´.'),
			krok('spojka', 'Dál než 2f', ['stinitko', 'obraz'], { a: 30, s: 20, odS: 38 }, 'Stínítko posouváme, dokud není obraz ostrý. Je skutečný, převrácený a zmenšený jako ve fotoaparátu.'),
			krok('spojka', 'Přesně ve 2f', ['svicka', 'obraz'], { a: 24, s: 24, od: 30 }, 'Svíčka stojí přesně ve 2f. Obraz je skutečný, převrácený a stejně velký.'),
			krok('spojka', 'Mezi f a 2f', ['svicka', 'obraz'], { a: 18, s: 36, od: 30 }, 'Svíčka je mezi f a 2f. Obraz je skutečný, převrácený a zvětšený, jako z dataprojektoru.'),
			krok('spojka', 'Blíž než f', ['svicka', 'obraz'], { a: 6, od: 18 }, 'Spojka teď slouží jako lupa. Obraz je zdánlivý, vzpřímený a zvětšený. Na stínítku ostrý obraz není.'),
			krok('rozptylka', 'Rozptylka', ['cocka', 'ohniska'], { rovne: true, s: 32 }, 'Rozptylka paprsky rozptýlí. Rozbíhají se, jako by vycházely z ohniska F´ před čočkou.'),
			krok('rozptylka', 'Obraz rozptylky', ['svicka', 'obraz'], { a: 12, od: 30 }, 'Obraz je vždy zdánlivý, vzpřímený a zmenšený. Takový vidíme ve dveřním kukátku.'),
		],
		pohled: { slozeny: [-46, 15], rozlozeny: [-46, 15] },
	},
};

const DRUH = { skutecny: 'skutečný, převrácený', zdanlivy: 'zdánlivý, vzpřímený' }, VELIKOST = { zmenseny: 'zmenšený', stejny: 'stejně velký', zvetseny: 'zvětšený' };
/** Věta pod posuvníky: co je právě na lavici. s = stínítko (jen u čoček). */
export function stavovaVeta(prvek, a, s, rovne) {
	const { f, zrcadlo, bod } = PRVKY[prvek];
	if (rovne) return { dute: 'Rovnoběžné paprsky se po odrazu setkají v ohnisku F.', vypukle: 'Rovnoběžné paprsky se po odrazu rozbíhají, jako by vycházely z ohniska F.', spojka: 'Paprsky se za spojkou setkají v ohnisku F´.', rozptylka: 'Paprsky se za rozptylkou rozbíhají, jako by vycházely z ohniska F´.' }[prvek];
	if (bod) return a === F ? 'Žárovka je v ohnisku. Odražené paprsky tvoří rovnoběžný svazek.' : 'Žárovka není v ohnisku. Odražené paprsky nejsou rovnoběžné.';
	const o = obraz(f, a);
	if (o.druh === 'zadny') return zrcadlo ? 'Svíčka je v ohnisku. Odražené paprsky se neprotnou a obraz nevznikne.' : 'Svíčka je v ohnisku. Paprsky se za čočkou neprotnou a obraz nevznikne.';
	const jaky = `${DRUH[o.druh]} a ${VELIKOST[o.velikost]}`, d = Math.abs(o.a2), cele = Math.abs(d - Math.round(d)) < 1e-9 && f > 0 ? `, ${Math.round(d)}\u00a0cm` : '';
	if (zrcadlo) return `Obraz je ${jaky}${cele || ', leží'} ${o.druh === 'skutecny' ? 'před zrcadlem' : 'za zrcadlem'}.`;
	if (o.druh === 'zdanlivy') return `Obraz je ${jaky}, na stínítku nevznikne.`;
	return ostry(prvek, a, s) ? `Na stínítku je ostrý obraz: ${jaky}.` : 'Obraz na stínítku je rozmazaný. Posuň stínítko.';
}

export function popisPro(nastaveni = 'zrcadlo') {
	return { id: nastaveni === 'zrcadlo' ? 'opticka-lavice' : 'opticka-lavice--' + nastaveni, ...NASTAVENI[nastaveni], bez: ['rez', 'rozlozeni'], proud: 'Paprsky', vyzva: ['Vyzkoušej to', nastaveni === 'zrcadlo' ? 'Pohni posuvníkem, nebo pusť kroky. Klepnutím do modelu zjistíš, co v něm je.' : 'Posuň svíčku a stínítko, nebo pusť kroky. Klepnutím do modelu zjistíš, co v něm je.'], nahrada: () => nahrada(nastaveni) };
}
export const popis = popisPro('zrcadlo');
