// Hranol a kapka duhy: texty a kroky. Bez three.js, aby šly použít i při sestavení stránky.
// Texty vycházejí jen ze stránky Rozklad světla a duha, 7. ročník.
import { nahrada } from './nahrada.js';
import { NATOCENI, MISTA } from './fyzika.js';

const dil = (id, varianta, nazev, pohyb, barva, veta) => ({ id, nazev, pohyb, barva, veta, varianty: [varianta], rozlozeni: [0, 0, 0], stitek: 'nahore' });
const krok = (varianta, nazev, dily, kam, veta) => ({ varianta, nazev, dily, kam, veta }); // kam: natoceni, spojka, cesta (0 až 3), misto; od = odkud světlo vyrazí
const ID = '.m3[data-m3=hranol-a-duha]';
const STYL = `${ID} .m3-scena{background:linear-gradient(#262e3a,#12161d)}${ID} .m3-scena.hd-venku{background:linear-gradient(#39434f,#66717d 80%)}
${ID} .m3-lupa{top:auto;bottom:8px}
.m3 .hd-panel{display:grid;gap:.1rem .9rem;border:2px solid #2b2a26;border-radius:10px;background:#fff;padding:.3rem .7rem}
.m3 .hd-panel label{display:flex;align-items:center;gap:.6rem;font-weight:700;min-width:0;white-space:nowrap}
.m3 .hd-panel input{flex:1;min-width:60px;width:100%;height:44px;margin:0;accent-color:#e8590c;cursor:pointer;touch-action:pan-y}
.m3 .hd-panel output{min-width:3.2rem;text-align:right}
.m3 .hd-dole{display:flex;align-items:center;gap:.7rem}.m3 .hd-dole button{flex:none}
.m3 .hd-stav{margin:0;line-height:1.25;min-height:2.5em;display:flex;align-items:center}
@media(min-width:1000px){.m3 .hd-panel{grid-column:1/3;grid-template-columns:1fr 1.25fr;align-items:center}.m3 .hd-panel label,.m3 .hd-stav{font-size:1.15rem}}
@media(min-width:641px) and (max-width:999px){${ID} .m3-karta{order:1}${ID} .m3-postup{order:2}${ID} .m3-ovladani{order:3}${ID} .m3-dily{order:4}}
@media(max-width:640px){${ID} .m3-varianta button{font-size:.9rem;padding:.3rem .45rem}.m3 .hd-panel{order:0;padding:0 .5rem .2rem}.m3 .hd-panel input{min-width:44px}.m3 .hd-panel label{gap:.4rem;font-size:.95rem}.m3 .hd-panel output{min-width:2.4rem}.m3 .hd-dole{gap:.5rem}.m3 .hd-dole button{max-width:6.4rem;font-size:.88rem;line-height:1.1}.m3 .hd-stav{font-size:.92rem;line-height:1.12;min-height:3.36em}${ID} .m3-karta{order:1;min-height:6.7rem;padding:.25rem .6rem}${ID} .m3-karta p{line-height:1.18}${ID} .m3-hlavni{gap:.4rem}${ID} .m3-postup ol{flex-basis:230px}}
@media(max-width:340px){${ID} .m3-dily{grid-template-columns:1fr}}`;

/** Jediný posuvník má v každé variantě jiný úkol. */
export const POSUVNIK = {
	hranol: { nazev: 'Natočení hranolu', od: NATOCENI.od, do: NATOCENI.do, krok: NATOCENI.krok, co: 'natoceni', cislo: (v) => `${v}°`.replace('-', '−') },
	kapka: { nazev: 'Cesta světla', od: 0, do: 3, krok: 1, co: 'cesta', cislo: (v) => `${v + 1}. část` },
	pohled: { nazev: 'Pozorovatel', od: 0, do: MISTA.length - 1, krok: 1, co: 'misto', cislo: (v) => `${v + 1}. místo` },
};
export function stavovaVeta(varianta, st) {
	if (varianta === 'hranol') return st.spojka ? 'Spojka svedla barevné paprsky k sobě. Na stínítku je zase bílé světlo.' : st.natoceni ? 'Barvy dopadly na jiné místo stínítka. Jejich pořadí je pořád stejné.' : 'Na stínítku je spektrum: nahoře červená, dole fialová.';
	if (varianta === 'kapka') return ['Bílé světlo ze Slunce letí ke kapce.', 'Světlo se při vstupu do kapky láme a rozkládá.', 'Světlo se uvnitř kapky jednou odrazilo.', 'Světlo se při výstupu láme podruhé a barvy se rozbíhají ještě víc.'][st.cesta];
	return st.misto ? 'Pozorovatel popošel. Barvy mu teď posílají jiné kapky.' : 'Slunce je za zády, déšť je vpředu. Každou barvu posílá do oka jiná kapka.';
}

export const popis = {
	id: 'hranol-a-duha',
	nadpis: 'Hranol a kapka duhy',
	uvod: 'Natoč hranol, vlož za něj spojku a pak se podívej, co udělá se světlem dešťová kapka.',
	zjednoduseni: 'Světlo ve skutečnosti ze strany nevidíme, model jeho cestu kreslí. Hranol je z těžkého optického skla, které barvy rozkládá výrazně. V kapkách je rozdíl mezi barvami zvětšený, jinak by na obrazovce splynuly. Část světla se od skla i vody odráží nebo jde jinudy, tu model nekreslí. Slunce je velmi daleko, jeho paprsky jsou proto rovnoběžné. Velikosti a vzdálenosti nejsou ve správném poměru. V pohledu Slunce a déšť svítí jen kapky přímo před pozorovatelem.',
	popisObrazu: 'Trojrozměrný model rozkladu světla: skleněný hranol se spojkou a stínítkem, dešťová kapka a pozorovatel mezi Sluncem a deštěm.',
	nazevVariant: 'Podívej se na', vychoziVarianta: 'hranol',
	varianty: [{ id: 'hranol', nazev: 'Hranol' }, { id: 'kapka', nazev: 'Kapka' }, { id: 'pohled', nazev: 'Slunce a déšť' }],
	panel: `<div class="hd-panel"><style>${STYL}</style><label><span data-hd="nazev">${POSUVNIK.hranol.nazev}</span><input type="range" min="${NATOCENI.od}" max="${NATOCENI.do}" step="${NATOCENI.krok}" value="0" data-hd="posuv" /><output data-hd="cislo">0°</output></label><div class="hd-dole"><button type="button" data-hd="spojka" aria-pressed="false">Vložit spojku</button><p class="hd-stav" data-hd="stav" aria-live="polite"></p></div></div>`,
	dily: [
		dil('svetlo', 'hranol', 'Bílé světlo', 'dopadá na hranol', '#ffffff', 'Sluneční světlo vnímáme jako bílé. Ve skutečnosti je složené z barev.'),
		dil('hranol', 'hranol', 'Optický hranol', 'rozkládá světlo', '#a5d8ff', 'Rozloží bílé světlo na barevné paprsky, protože každá barva se láme jinak.'),
		dil('spektrum', 'hranol', 'Barevné spektrum', 'pás barev', '#ff922b', 'Má sedm barev, které do sebe plynule přecházejí: červená, oranžová, žlutá, zelená, modrá, indigová a fialová.'),
		dil('spojka', 'hranol', 'Spojka', 'skládá barvy zpět', '#74c0fc', 'Složí barevné paprsky zpět do bílého světla. Tak to udělal Isaac Newton.'),
		dil('stinitko', 'hranol', 'Stínítko', 'ukáže barvy', '#dee2e6', 'Dopadá na něj světlo, které prošlo hranolem. Bez spojky je na něm spektrum, se spojkou bílé světlo.'),
		dil('paprsek', 'kapka', 'Sluneční světlo', 'letí ke kapce', '#ffffff', 'Je bílé, tedy složené ze všech barev spektra.'),
		dil('kapka', 'kapka', 'Dešťová kapka', 'rozkládá světlo', '#74c0fc', 'Světlo se v ní láme, odráží a znovu láme. Přitom se rozloží na barvy.'),
		dil('lom', 'kapka', 'Místa lomu', 'při vstupu a výstupu', '#ffd43b', 'Světlo se láme dvakrát: když do kapky vstoupí a když z ní vystoupí. Červená se láme nejméně, fialová nejvíce.'),
		dil('odraz', 'kapka', 'Místo odrazu', 'uvnitř kapky', '#ff8787', 'Na zadní straně kapky se světlo jednou odrazí a letí zase ven.'),
		dil('barvy', 'kapka', 'Barevné paprsky', 'vycházejí z kapky', '#ff922b', 'Každá barva se láme jinak, proto letí z kapky trochu jiným směrem.'),
		dil('slunce', 'pohled', 'Slunce', 'za zády', '#ffd43b', 'Duhu uvidíme, jen když máme Slunce za zády a déšť před sebou.'),
		dil('pozorovatel', 'pohled', 'Pozorovatel', 'dívá se na déšť', '#ffa8a8', 'Slunce má za zády a déšť před sebou. Každý pozorovatel vidí duhu z jiných kapek.'),
		dil('dest', 'pohled', 'Dešťové kapky', 'rozkládají světlo', '#a5d8ff', 'Barevně svítí jen kapky, ze kterých jde světlo právě do oka. Ostatní posílají barvy jinam.'),
		dil('duha', 'pohled', 'Barvy duhy', 'míří do oka', '#ff922b', 'Červenou vidíme nahoře, fialovou dole. Duha je optický jev, ne hmotný předmět.'),
	],
	kroky: [
		krok('hranol', 'Rozklad v hranolu', ['hranol', 'spektrum'], { natoceni: 0, spojka: false, od: 0 }, 'Bílé světlo projde hranolem a rozloží se na barvy. Červená se láme nejméně, fialová nejvíce.'),
		krok('hranol', 'Natočený hranol', ['hranol', 'stinitko'], { natoceni: 10, spojka: false }, 'Barvy se na stínítku posunuly. Pořadí zůstalo stejné: nahoře červená, dole fialová.'),
		krok('hranol', 'Spojka skládá barvy', ['spojka', 'stinitko'], { natoceni: 0, spojka: true, od: 0 }, 'Spojka složí barevné paprsky zpět do bílého světla. To je důkaz, že bílé světlo je složené.'),
		krok('kapka', 'Lom při vstupu', ['paprsek', 'lom'], { cesta: 1, od: 0 }, 'Bílé sluneční světlo vstoupí do kapky. Láme se a rozkládá na barvy.'),
		krok('kapka', 'Odraz v kapce', ['kapka', 'odraz'], { cesta: 2, od: 1 }, 'Na zadní straně kapky se světlo jednou odrazí.'),
		krok('kapka', 'Lom při výstupu', ['lom', 'barvy'], { cesta: 3, od: 2 }, 'Při výstupu z kapky se světlo láme podruhé. Spektrum se přitom ještě rozšíří.'),
		krok('pohled', 'Slunce za zády', ['slunce', 'duha'], { misto: 0, od: 0 }, 'Slunce je za zády, déšť před námi. Každou barvu posílají jiné kapky. Červenou vidíme nahoře, fialovou dole.'),
		krok('pohled', 'K duze nedojdeš', ['pozorovatel', 'duha'], { misto: 2 }, 'Když popojdeš, posílají ti barvy jiné kapky. Proto se k duze nikdy nedá přiblížit.'),
	],
	bez: ['rez', 'rozlozeni'], proud: 'Světlo',
	vyzva: ['Vyzkoušej to', 'Posuň posuvník, nebo pusť kroky. Klepnutím do modelu zjistíš, co v něm je.'],
	pohled: { slozeny: [-33, 14], rozlozeny: [-33, 14] },
	nahrada,
};
