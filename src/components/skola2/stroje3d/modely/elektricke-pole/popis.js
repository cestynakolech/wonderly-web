// Elektrické pole v prostoru: texty a kroky. Bez three.js.
// Texty vycházejí jen z výkladu stránky Elektrické pole, 8. ročník (oddíly Síla působí i na dálku, Jak pole kreslíme, Různé tvary pole).
import { nahrada } from './nahrada.js';

const dil = (id, nazev, pohyb, barva, varianty, veta) => ({ id, nazev, pohyb, barva, ...(varianty && { varianty }), veta, rozlozeni: [0, 0, 0], stitek: 'nahore' });
/** znam = malý náboj kladný (1) nebo záporný (−1); vRovine = siločáry jen v rovině. */
const krok = (varianta, nazev, dily, stoj, trvani, veta, { znam = 1, vRovine = false } = {}) => ({ varianta, nazev, dily, faze: [0, 0.9], stoj, trvani, rez: false, znam, vRovine, veta });
const volba = (nazev, data, a, b) => `<div class="m3-volba" role="group" aria-label="${nazev}"><span>${nazev}:</span>${[a, b].map(([h, t], i) => `<button type="button" data-${data}="${h}" aria-pressed="${!i}">${t}</button>`).join('')}</div>`;
const STYL = '.m3 .ep-panel{display:flex;flex-wrap:wrap;gap:.5rem 1.4rem}'
	+ '[data-m3=elektricke-pole] .m3-ted{box-shadow:none}' // krok ukazuje stisknuté tlačítko, za volného chodu nemá svítit žádný
	+ '@media(min-width:1000px){.m3 .ep-panel{grid-column:1;gap:.5rem 1rem}.m3 .ep-panel+.m3-ovladani{grid-column:2}}@media(max-width:640px){.m3 .ep-panel{order:3;gap:.4rem .8rem}.m3 .m3-varianta{display:grid;grid-template-columns:1fr 1fr}}';

export const popis = {
	id: 'elektricke-pole',
	nadpis: 'Elektrické pole ve 3D',
	uvod: 'Klepni do pole a malý náboj se tam přesune. Šipka ukáže, kam na něj pole působí.',
	zjednoduseni: 'Model je zjednodušený: pole je ve skutečnosti neviditelné a siločáry jsou jen naše kresba. Nakreslili jsme jich jen několik. Malý náboj se tu posouvá pomalu a pořád stejně rychle, aby šlo sledovat sílu. Délky šipek síly porovnávej jen v jednom obrázku. U desek je nakreslená jen prostřední oblast pole.',
	popisObrazu: 'Trojrozměrný model elektrického pole. Dá se přepnout na kladnou kuličku, zápornou kuličku, dvojici kuliček a dvě desky.',
	nazevVariant: 'Čí pole chceš vidět',
	varianty: [{ id: 'kladna', nazev: 'Kladná kulička' }, { id: 'zaporna', nazev: 'Záporná kulička' }, { id: 'dve', nazev: 'Dvě kuličky' }, { id: 'desky', nazev: 'Dvě desky' }],
	vychoziVarianta: 'kladna',
	bez: ['rez', 'rozlozeni'],
	chodRusiKrok: true, lupaDole: true,
	vyzva: ['Klepni do pole', 'Malý náboj se přesune tam, kam klepneš. Když stiskneš Spustit, začne se posouvat.'],
	panel: `<div class="ep-panel"><style>${STYL}</style>${volba('Malý náboj', 'znam', [1, 'kladný +'], [-1, 'záporný −'])}${volba('Siločáry', 'cary', ['prostor', 'v prostoru'], ['rovina', 'jen v rovině'])}</div>`,
	nazevDilu: 'Co v modelu vidíš',
	dily: [
		dil('plus', 'Kladná kulička', 'stojí', '#c92a2a', ['kladna', 'dve'], 'Siločáry od ní míří ven. Malý kladný náboj odpuzuje, záporný přitahuje.'),
		dil('minus', 'Záporná kulička', 'stojí', '#1864ab', ['zaporna', 'dve'], 'Siločáry k ní míří dovnitř. Malý kladný náboj přitahuje, záporný odpuzuje.'),
		dil('deskaPlus', 'Kladná deska', 'stojí', '#c92a2a', ['desky'], 'Siločáry vedou od ní k záporné desce. Malý kladný náboj odpuzuje.'),
		dil('deskaMinus', 'Záporná deska', 'stojí', '#1864ab', ['desky'], 'Siločáry vedou k ní od kladné desky. Malý kladný náboj přitahuje.'),
		dil('silocary', 'Siločáry', 'stojí', '#495057', null, 'Šipka na nich ukazuje, kam pole působí na malý kladný náboj. Kde jsou hustší, je pole silnější.'),
		dil('naboj', 'Malý náboj', 'posouvá se', '#ffd43b', null, 'Ukazuje, co pole v daném místě dělá.'),
		dil('sila', 'Elektrická síla', 'mění se', '#d9480f', null, 'Působí na malý náboj i bez dotyku. Čím delší šipka, tím větší síla.'),
	],
	kroky: [
		krok('kladna', 'V rovině', ['plus', 'silocary'], 0.05, 0.8, 'Takhle pole kreslíme do sešitu. Od kladné kuličky míří siločáry ven.', { vRovine: true }),
		krok('kladna', 'V prostoru', ['plus', 'silocary'], 0.05, 0.8, 'Pole je ale kolem celé kuličky. Siločáry od ní míří ven do všech stran.'),
		krok('kladna', 'Pole slábne', ['naboj', 'sila'], 0.86, 6, 'Kladná kulička malý kladný náboj odpuzuje. Čím je dál, tím je síla menší a siločáry jsou řidší.'),
		krok('zaporna', 'Dovnitř', ['naboj', 'sila', 'minus'], 0.86, 6, 'K záporné kuličce míří siločáry dovnitř. Kulička malý kladný náboj přitahuje. Čím je blíž, tím je síla větší.'),
		krok('dve', 'Od + k −', ['silocary', 'naboj', 'sila'], 0.86, 7, 'U dvojice se siločáry zakřivují a vedou od kladné kuličky k záporné. Síla na malý kladný náboj má všude jejich směr.'),
		krok('desky', 'Všude stejné', ['naboj', 'sila', 'silocary'], 0.86, 6, 'Mezi deskami jsou siločáry rovné, rovnoběžné a stejně husté. Síla je tu všude stejná a míří k záporné desce.'),
		krok('desky', 'Záporný náboj', ['naboj', 'sila', 'deskaPlus'], 0.86, 6, 'Na malý záporný náboj působí pole opačně, proti šipkám siločar. Přitahuje ho kladná deska.', { znam: -1 }),
	],
	pohled: { slozeny: [-24, 18], rozlozeny: [-24, 18] },
	nahrada,
};
export const POHLED_DESEK = { slozeny: [-7, 13], rozlozeny: [-7, 13] }; // skoro zepředu, aby deska nezakryla vnitřek
