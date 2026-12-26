// Bedna na rampě: texty a kroky. Bez three.js, aby šly použít i při sestavení stránky.
// `rampa` patří podtématu Nakloněná rovina, `prace` podtématu Mechanická práce, `lana` podtématu Skládání sil. Texty vycházejí jen z jejich výkladu.
import { nahrada } from './nahrada.js';
import * as V from './vypocet.js';

export const BARVY = { F: '#1971c2', G: '#5f3dc4', F1: '#1971c2', F2: '#2b8a3e', R: '#d9480f', s: '#2b8a3e' };
/** Číslo a jednotka zůstanou na jednom řádku. */
export const spoj = (t) => t.replace(/(\d) (J|m|kg|N|N\/kg)(?![\p{L}])/gu, '$1\u00a0$2').replace(/ ([·:=]) (?=\d)/g, '\u00a0$1\u00a0');
const dil = (id, nazev, pohyb, barva, veta, rozlozeni, navic) => ({ id, nazev, pohyb, barva, veta: spoj(veta), rozlozeni, stitek: 'nahore', ...navic });
/** Krok: nastav = co se před ním nastaví; od a stoj = odkud a kam se děj přehraje (prázdná fáze, aby se tlačítko nerozsvěcelo samo). */
const krok = (varianta, nazev, dily, nastav, od, stoj, trvani, veta) => ({ varianta, nazev, dily, nastav, faze: [od, od], stoj, trvani, veta: spoj(veta) });

const M = '.m3[data-m3^=rampa]';
const STYL = `${M} [hidden]{display:none!important}
${M} .ra-panel{border:2px solid #2b2a26;border-radius:10px;background:#fff;color:#2b2a26;padding:.3rem .7rem;text-align:center;line-height:1.25}
${M} .ra-panel p{margin:0}${M} .ra-panel .ra-hlavni{font-size:1.15em;font-weight:700}
${M} .ra-volby{display:flex;flex-wrap:wrap;gap:.4rem 1.2rem}
${M} .m3-lupa{top:auto;bottom:8px}
@media(min-width:1000px){${M} .ra-panel,${M} .ra-volby{grid-column:1/3}}
@media(max-width:999px){${M} .m3-varianta{order:-5}${M} .m3-scena{order:-4}${M} .m3-ovladani{order:-3}${M} .ra-volby{order:-2}${M} .ra-panel{order:-1}}
@media(max-width:640px){${M} .m3-hlavni{grid-template-columns:auto minmax(0,1fr);gap:.35rem}${M} .m3-hlavni>*,${M} .m3-posuv{grid-column:1/-1}${M} .m3-scena{height:clamp(220px,36vh,300px)}${M} .m3-ovladani{display:contents}${M} .m3-posuv{order:-4}${M} .m3-ovladani>button{order:-3;grid-column:auto;justify-self:start}${M} .ra-panel{padding:.15rem .4rem;min-height:5.2rem}${M} .m3-sila{font-size:.78rem;line-height:1.1;padding:0 .25rem}${M} .m3-karta{min-height:6.6rem}}
@media(max-width:999px) and (max-height:500px){${M} .m3-jmeno i{display:none}${M} .m3-popisky .m3-jmeno{padding:0;border-radius:50%}${M} .m3-sila{font-size:.75rem;line-height:1.05;padding:0 .25rem}}`;
const volba = (pole, nazev, moznosti) => `<div class="m3-volba" role="group" aria-label="${nazev}" data-ra-volba="${pole}"><span>${nazev}:</span>${moznosti.map(([h, t]) => `<button type="button" data-ra-${pole}="${h}" aria-pressed="false">${t}</button>`).join('')}</div>`;
const panel = (volby = '') => `<div class="ra-panel"><style>${STYL}</style><p class="ra-hlavni" data-ra="hlavni"></p><p data-ra="veta"></p></div>${volby ? `<div class="ra-volby">${volby}</div>` : ''}`;

const NA_RAMPE = V.BEDNA.naprav / 2 + 0.03; // odtud stojí na rampě všechna kola
const rampa = (nazev, l, veta) => krok('rampa', nazev, ['bedna', 'rampa'], { l }, V.fazeRampy(l, NA_RAMPE), V.fazeRampy(l, l * 0.62), 1.6 + l * 0.3, veta);
const kopec = (nazev, dily, cesta, kam, trvani, veta) => krok('kopec', nazev, dily, { cesta }, V.fazeCesty(cesta, 0), V.fazeCesty(cesta, kam), trvani, veta);
const prace = (varianta, nazev, dily, s, veta) => krok(varianta, nazev, dily, { s }, 0, V.konecPrace(s), s / 0.6, veta);
const lana = (varianta, nazev, dily, veta) => krok(varianta, nazev, dily, {}, 0, V.KONEC_LAN, 2.9, veta);
const ZBOZI = ['svisle', 'rampa'], HORY = ['kopec'];

export const NASTAVENI = {
	rampa: {
		nadpis: 'Bedna na rampě',
		uvod: 'Dostaň bednu o 1 m výš. Vyzkoušej různě dlouhé rampy a pak vyjeď autem na kopec.',
		zjednoduseni: spoj('Model je zjednodušený: počítáme bez tření a bedna i auto jedou stále stejně rychle. Šipka F ukazuje sílu, která bednu nebo auto táhne do kopce. Cestou dolů je stejně velká síla přidržuje. Šipka G je tíhová síla, další síly neukazujeme. Auto a kopec nejsou ve skutečném poměru velikostí, délku šipky F u nich porovnávej jen mezi oběma cestami.'),
		popisObrazu: 'Trojrozměrný model: bedna na kolečkách jede po rampě na plošinu vysokou 1 m. Šipky ukazují tíhovou sílu a sílu, která bednu táhne.',
		vyzva: ['Vyzkoušej to', 'Vyber délku rampy a sleduj, jak dlouhá je šipka síly.'],
		nazevVariant: 'Cesta nahoru',
		varianty: [{ id: 'svisle', nazev: 'Svisle' }, { id: 'rampa', nazev: 'Po rampě' }, { id: 'kopec', nazev: 'Na kopec' }],
		vychoziVarianta: 'rampa',
		vychoziNastaveni: { l: 3, cesta: 'okolo' },
		panel: panel(volba('l', 'Délka rampy', V.DELKY.map((l) => [l, l + ' m'])) + volba('cesta', 'Auto jede', [['prima', 'přímo'], ['okolo', 'serpentinami']])),
		dily: [
			dil('bedna', 'Bedna', 'jede nahoru a dolů', '#e0a458', 'Její tíhová síla je 600 N. Má kolečka, protože počítáme bez tření.', [0, 0.9, 0], { varianty: ZBOZI }),
			dil('rampa', 'Rampa', 'stojí', '#74c0fc', 'Je to nakloněná rovina. Každý barevný pruh je dlouhý 1 m, takže její délku můžeš spočítat.', [-0.7, 0, 0], { varianty: ['rampa'], stitek: 'dole' }),
			dil('plosina', 'Plošina', 'stojí', '#adb5bd', 'Bednu chceme dostat sem. Plošina je pořád stejně vysoká, 1 m.', [0.6, 0, 0], { varianty: ZBOZI, stitek: 'dole' }),
			dil('metr', 'Měřítko výšky', 'stojí', '#ffd43b', 'Ukazuje výšku plošiny: 1 m.', [1.1, 0.9, 0], { varianty: ZBOZI }),
			dil('auto', 'Auto', 'jede nahoru a dolů', '#e03131', 'Na mírné cestě stačí menší síla než na prudké.', [2.2, 3.2, -2.2], { varianty: HORY }),
			dil('prima', 'Přímá cesta', 'stojí', '#868e96', 'Je krátká, ale prudká. Auto na ní potřebuje velkou sílu.', [3.7, 0.3, -3.7], { varianty: HORY }),
			dil('okolo', 'Serpentiny', 'stojí', '#495057', 'Zatáčky prodlužují dráhu, aby auto nemuselo do prudkého kopce.', [-3.7, 0.3, 3.7], { varianty: HORY }),
			dil('kopec', 'Kopec', 'stojí', '#69b34c', 'Obě cesty vedou na stejný vrchol, do stejné výšky.', [0, -0.6, 0], { varianty: HORY, stitek: 'dole' }),
		],
		kroky: [
			krok('svisle', 'Svisle', ['bedna'], {}, 0, 0.5, 2.4, 'Tíhová síla bedny je 600 N. Když ji zvedáme svisle o 1 m, potřebujeme sílu 600 N.'),
			rampa('Rampa 2 m', 2, 'Rampa je 2krát delší než výška. Stačí 2krát menší síla: 600 · 1 : 2 = 300 N.'),
			rampa('Rampa 3 m', 3, 'Delší rampa je mírnější. Bedna po ní urazí 3krát delší dráhu a síla je 3krát menší: 600 · 1 : 3 = 200 N.'),
			rampa('Rampa 6 m', 6, 'Výška je pořád 1 m. Síla je jen 600 · 1 : 6 = 100 N, dráha je ale 6krát delší. Práci si neušetříme.'),
			kopec('Přímo do kopce', ['auto', 'prima'], 'prima', 0.6, 2, 'Přímá cesta na kopec je krátká, ale prudká. Auto na ní potřebuje velkou sílu.'),
			kopec('Serpentinami', ['auto', 'okolo'], 'okolo', 0.8, 5, 'Serpentiny vedou na stejný kopec. Cesta je 4krát delší a mírná, proto stačí 4krát menší síla.'),
		],
		pohled: { slozeny: [14, 12], rozlozeny: [14, 14] }, pohledKopce: [45, 44],
	},
	prace: {
		nadpis: 'Kdy síla koná práci',
		uvod: 'Zvedni bednu jeřábem, převez ji vodorovně nebo ji táhni po zemi. Sleduj, kdy práce přibývá.',
		zjednoduseni: spoj('Model je zjednodušený: ukazujeme jen sílu, o které mluví text, a posunutí bedny. Bedna se pohybuje stále stejně rychle. Když se vrací na začátek, práci nepočítáme. Číslo práce během pohybu je zaokrouhlené dolů na celé jouly.'),
		popisObrazu: 'Trojrozměrný model: jeřáb s hákem a bedna na kolečkách. Modrá šipka ukazuje sílu, zelená posunutí bedny.',
		vyzva: ['Vyzkoušej to', 'Vyber, co se s bednou děje, a sleduj směr obou šipek.'],
		nazevVariant: 'Co děláme s bednou',
		varianty: [{ id: 'zvedani', nazev: 'Zvedáme' }, { id: 'neseni', nazev: 'Neseme vodorovně' }, { id: 'posun', nazev: 'Táhneme', dily: { hak: { pohyb: 'visí', veta: 'Teď visí volně, bednu netáhne.' }, jerab: { veta: 'Teď nic nezvedá. Bednu táhneme po zemi provazem.' }, bedna: { veta: 'Provaz ji táhne silou 20 N vodorovně.' } } }],
		vychoziVarianta: 'zvedani',
		vychoziNastaveni: { s: 1 },
		panel: panel(volba('s', 'Dráha', V.DRAHY.map((s) => [s, s + ' m']))),
		dily: [
			dil('bedna', 'Bedna', 'posouvá se', '#e0a458', 'Má hmotnost 5 kg. Jeřáb ji zvedá silou 5 · 10 = 50 N.', [0, 0, 1.2], { stitek: 'dole' }),
			dil('hak', 'Lano s hákem', 'drží bednu', '#868e96', 'Lano táhne bednu vždy svisle nahoru.', [-1.3, 0, 0]),
			dil('jerab', 'Jeřáb', 'stojí', '#ffd43b', 'Když bednu zvedá, koná práci. Když ji převáží vodorovně, síla lana práci nekoná.', [0, 0.5, -0.6]),
			dil('provaz', 'Provaz', 'táhne', '#a0622d', 'Táhne bednu stejným směrem, jakým se bedna posouvá.', [0.7, 0, 1.2], { varianty: ['posun'], stitek: 'dole' }),
		],
		kroky: [
			prace('zvedani', 'Zvedání', ['bedna', 'hak'], 1, 'Lano táhne nahoru silou 50 N a bedna se posune o 1 m nahoru. Síla koná práci: 50 · 1 = 50 J.'),
			prace('zvedani', 'Dvakrát výš', ['bedna', 'hak'], 2, 'Síla je stejná, ale dráha je dvakrát delší. Práce je také dvakrát větší: 50 · 2 = 100 J.'),
			prace('neseni', 'Vodorovně', ['bedna', 'hak'], 2, 'Lano drží bednu silou 50 N nahoru, bedna ale jede vodorovně. Síla míří kolmo na směr pohybu, práci nekoná: 0 J.'),
			prace('posun', 'Po zemi', ['bedna', 'provaz'], 2, 'Bednu táhneme silou 20 N a posune se o 2 m stejným směrem. Síla koná práci: 20 · 2 = 40 J.'),
		],
		pohled: { slozeny: [16, 10], rozlozeny: [24, 14] },
	},
	lana: {
		nadpis: 'Bedna na dvou lanech',
		uvod: 'Dvě lana táhnou bednu silou 40 N a 30 N. Měň jejich směr a sleduj výslednici.',
		zjednoduseni: spoj('Model je zjednodušený: měřítko šipek je 1 dílek = 10 N a další síly neukazujeme. Jak rychle se bedna rozjede, model také neukazuje. Síly v jedné přímce mají stejné působiště, šipky jsou jen nakreslené kousek vedle sebe, aby se nekryly.'),
		popisObrazu: 'Trojrozměrný model: bedna shora, z kroužku na víku vedou dvě lana. Šipky ukazují obě síly a jejich výslednici.',
		vyzva: ['Vyzkoušej to', 'Vyber, kam lana táhnou. Bedna se rozjede ve směru výslednice.'],
		nazevVariant: 'Kam lana táhnou',
		varianty: [{ id: 'stejne', nazev: 'Stejným směrem' }, { id: 'maly', nazev: 'Pod malým úhlem' }, { id: 'velky', nazev: 'Pod větším úhlem' }, { id: 'opacne', nazev: 'Proti sobě' }],
		vychoziVarianta: 'maly',
		vychoziNastaveni: {},
		panel: panel(),
		dily: [
			dil('bedna', 'Bedna', 'jede', '#e0a458', 'Jede ve směru výslednice, jako by ji táhla jen tato jedna síla.', [0, -0.5, 0], { stitek: 'dole' }),
			dil('krouzek', 'Kroužek', 'jede s bednou', '#ffd43b', 'Obě síly působí ve stejném bodě. Říkáme mu působiště.', [0, 0.9, 0]),
			dil('lano1', 'Modré lano', 'táhne', '#4dabf7', 'Táhne silou F₁ = 40 N.', [0.7, 0.3, -0.4]),
			dil('lano2', 'Zelené lano', 'táhne', '#69db7c', 'Táhne silou F₂ = 30 N.', [0.7, 0.3, 0.6], { stitek: 'dole' }),
		],
		kroky: [
			lana('stejne', 'Stejný směr', ['lano1', 'lano2'], 'Obě lana táhnou stejným směrem, síly sečteme. Výslednice je 40 + 30 = 70 N.'),
			lana('opacne', 'Proti sobě', ['lano1', 'lano2'], 'Lana táhnou proti sobě, od větší síly odečteme menší. Výslednice je 40 − 30 = 10 N a míří jako větší síla.'),
			lana('maly', 'Různé směry', ['lano1', 'lano2'], 'Síly doplníme na rovnoběžník. Výslednice je jeho úhlopříčka a vyjde asi 65 N. Je to méně než součet a více než rozdíl.'),
			lana('velky', 'Větší úhel', ['lano1', 'lano2'], 'Lana táhnou stejně silně, ale úhel mezi nimi je větší. Výslednice se zmenšila na 50 N.'),
		],
		pohled: { slozeny: [0, 72], rozlozeny: [0, 50] },
	},
};

export function popisPro(nastaveni = 'rampa') {
	return { id: nastaveni === 'rampa' ? 'rampa' : 'rampa--' + nastaveni, nastaveni, ...NASTAVENI[nastaveni], bez: ['rez'], chodRusiKrok: true, lupaDole: true, proudJde: (s) => !(s.rozlozeniCil > 0), proud: 'Šipky', nahrada: () => nahrada(nastaveni) };
}
export const popis = popisPro();
