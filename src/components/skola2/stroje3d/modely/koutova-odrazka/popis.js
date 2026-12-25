// Odrazka z koutů: texty a kroky. Bez three.js.
// Texty vycházejí jen ze stránky Odraz světla, zákon odrazu, 7. ročník (oddíly Odrazka na kole, Zákon odrazu, Odraz na různých površích).
import { nahrada } from './nahrada.js';
import { MAX_NATOCENI } from './fyzika.js';

const K = ['kout'], Z = ['zrcadlo'], O = ['odrazka'], NIC = [0, 0, 0];
const dil = (id, nazev, pohyb, barva, veta, varianty) => ({ id, nazev, pohyb, barva, veta, ...(varianty && { varianty }), rozlozeni: NIC });
/** svetlo = svítí se, useku = kolik úseků dráhy je vidět, natoc = kam se odrazka natočí (stupně). */
const krok = (varianta, nazev, dily, svetlo, natoc, veta, useku = 9) => ({ varianta, nazev, dily, svetlo, natoc, useku, rez: false, veta });

export const popis = {
	id: 'koutova-odrazka',
	nadpis: 'Odrazka z koutů',
	uvod: 'Posviť do koutu ze tří plošek a otáčej jím posuvníkem. Pak zkus totéž s rovným zrcadlem.',
	zjednoduseni: 'Model je zjednodušený. Velký kout je mnohokrát zvětšený, ve skutečné odrazce jsou kouty drobné. Proto se tady paprsek vrací kousek vedle místa, kudy přišel. Světlo je v modelu zpomalené a z celého svazku kreslíme jen jeden nebo tři paprsky. Plošky tu neukazují obrazy okolí.',
	popisObrazu: 'Trojrozměrný model světlometu, který svítí do koutu ze tří na sebe kolmých plošek. Dá se přepnout na rovné zrcadlo a na celou odrazku.',
	nazevVariant: 'Kam svítíme',
	varianty: [{ id: 'kout', nazev: 'Jeden kout' }, { id: 'zrcadlo', nazev: 'Rovné zrcadlo' }, { id: 'odrazka', nazev: 'Celá odrazka' }],
	vychoziVarianta: 'kout',
	bez: ['rez', 'rozlozeni'], lupaDole: true,
	textChodu: ['▶ Posvítit', '■ Zhasnout'],
	proud: 'Kolmice a úhly', proudJde: (s) => !!s.bezi && s.varianta !== 'odrazka',
	panel: `<div class="ko-panel"><label><span>Natočení: <b class="ko-cislo">0°</b></span><input type="range" min="${-MAX_NATOCENI}" max="${MAX_NATOCENI}" value="0" step="1" aria-label="Natočení ve stupních" /></label><p class="ko-vysledek" aria-live="polite"></p></div>`
		+ '<style>.m3 .ko-panel{border:2px solid #2b2a26;border-radius:10px;background:#fff;padding:.2rem .8rem .35rem}.m3 .ko-panel label{display:flex;align-items:center;gap:.7rem;font-weight:700}.m3 .ko-panel span{flex:none;min-width:8.2em}.m3 .ko-panel input{flex:1;min-width:60px;height:44px;margin:0;accent-color:#e8590c;cursor:pointer;touch-action:pan-y}.m3 .ko-panel p{margin:0;line-height:1.25}@media(min-width:1000px){.m3 .ko-panel{grid-column:1/3}}@media(min-width:641px) and (max-width:999px){.m3[data-m3^=koutova-odrazka] .m3-varianta{order:-3}.m3[data-m3^=koutova-odrazka] .m3-scena{order:-2}.m3[data-m3^=koutova-odrazka] .ko-panel{order:-1}}@media(max-width:640px){.m3 .ko-panel{padding:0 .6rem .25rem}.m3 .ko-panel p{min-height:2.5em}[data-m3=koutova-odrazka] .m3-karta{min-height:7.3rem}}@media(max-width:360px){.m3 .ko-panel label{flex-wrap:wrap;gap:0 .7rem}.m3 .ko-panel input{flex-basis:100%}}@media(max-width:340px){.m3[data-m3^=koutova-odrazka] .m3-dily{grid-template-columns:1fr}}</style>',
	dily: [
		dil('svetlomet', 'Světlomet', 'zdroj světla', '#ffd43b', 'Světlo z něj dopadá na odrazku. Řidič sedí hned u svých světlometů, proto odrazku vidí svítit.'),
		dil('paprsek', 'Paprsek světla', 'letí a odráží se', '#ff9a5c', 'Mezi ploškami letí rovně. Směr mění jen při odrazu.'),
		dil('kolmice', 'Kolmice dopadu', 'měříme od ní úhly', '#7aa7f0', 'Je kolmá k plošce v místě, kam paprsek dopadl. Modře je úhel dopadu, zeleně úhel odrazu. Jsou stejně velké.', ['kout', 'zrcadlo']),
		dil('ploska1', 'První ploška', '1. odraz', '#a5d8ff', 'Na ni paprsek dopadne nejdřív. Odrazí ho na druhou plošku.', K),
		dil('ploska2', 'Druhá ploška', '2. odraz', '#d0bfff', 'Odrazí paprsek na třetí plošku. S oběma sousedními ploškami svírá pravý úhel.', K),
		dil('ploska3', 'Třetí ploška', '3. odraz', '#96f2d7', 'Po třetím odrazu paprsek z koutu vyletí zpátky ke světlometu.', K),
		dil('zrcadlo', 'Rovné zrcadlo', '1 odraz', '#a5d8ff', 'Paprsek se na něm odrazí jen jednou. Stejnou cestou se vrátí, jen když na zrcadlo dopadne kolmo.', Z),
		dil('odrazka', 'Odrazka', 'mnoho koutů', '#ffc9c9', 'Je poskládaná z drobných koutů. Každý má tři na sebe kolmé plošky a vrací světlo sám.', O),
	],
	kroky: [
		krok('kout', 'Tři plošky', ['ploska1', 'ploska2', 'ploska3'], false, 0, 'Tři plošky jsou na sebe kolmé, jako roh krabice. Říkáme jim kout.'),
		krok('kout', 'První odraz', ['ploska1'], true, 0, 'Paprsek dopadne na první plošku a odrazí se. Úhel odrazu je roven úhlu dopadu.', 2),
		krok('kout', 'Třikrát a zpátky', ['paprsek'], true, 0, 'Zákon odrazu platí na každé plošce. Po třech odrazech se paprsek vrací směrem, odkud přišel.'),
		krok('kout', 'Natočený kout', ['ploska1', 'ploska2', 'ploska3'], true, 15, 'Kout se natočil o 15°. Paprsek uvnitř letí jinudy, ale ven vyjde zase stejným směrem.'),
		krok('zrcadlo', 'Natočené zrcadlo', ['zrcadlo'], true, 15, 'Rovné zrcadlo natočené o 15° pošle paprsek jinam. Úhel dopadu je 15°, úhel odrazu také 15°.'),
		krok('odrazka', 'Celá odrazka', ['odrazka'], true, 15, 'Každý kout vrátí svůj paprsek. Proto odrazka svítí právě řidiči, jehož světla na ni dopadla. Stejně fungují patníky u silnice.'),
	],
	pohled: { slozeny: [-56, 12], rozlozeny: [-56, 12] },
	nahrada,
};
