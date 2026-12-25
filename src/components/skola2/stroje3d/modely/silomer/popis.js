// Siloměr s pružinou: texty a kroky tří nastavení. Bez three.js, aby šly použít i při sestavení stránky.
// Texty vycházejí jen z výkladu: Síla (7. r.), Působení těles a deformace (7. r.), Vzájemné působení těles, síla (6. r.).
import { nahrada } from './nahrada.js';
import { NASTAVENI as S, KONEC_DEJE } from './sila.js';

const dil = (id, nazev, pohyb, barva, veta, varianty) => ({ id, nazev, pohyb, barva, veta, ...(varianty && { varianty }) });
/** Rozložení: posun dílu a strana jmenovky. Stupnice, pružina a ukazatel zůstávají ve stejné výšce, aby ukazatel mířil na svou čárku i rozložený. */
const UHYB = { levy: 1, pravy: 1, pruziny: -0.9, hacky: 0.5 }; // jmenovky u dvojice uhýbají provázku a sobě navzájem
const rozloz = (dily, kam) => dily.map((d) => ({ ...d, rozlozeni: [...kam[d.id].slice(0, 2), 0], stitek: kam[d.id][2] ?? 'nahore', ...(UHYB[d.id] && { stitekPosun: [UHYB[d.id], 0, 0] }) }));
const DOLU = { zaves: [-4.9, 0.7], pouzdro: [-4.9, 0, 'dole'], stupnice: [-2.95, 0, 'dole'], pruzina: [-1.55, 0], ukazatel: [-0.2, 0, 'dole'], hacek: [0.75, 2.4, 'dole'], sipka: [2.2, 3], zavazi: [3.2, 3], provazek: [0, 0] };
const STRANOU = { zaves: [-2.9, 2.35], pouzdro: [-3.6, -1.2], stupnice: [-3.6, 1], pruzina: [-0.4, 2.35], ukazatel: [-1, 0.95, 'nahore'], hacek: [-3, -0.8], sipka: [-2.4, -0.8], provazek: [-2.2, -2.55] };
const BEZ_KRYTU = { zaves: [-3.4, 0.7], stupnice: [-3.4, 0, 'dole'], pruzina: [-1.9, 0], ukazatel: [-0.5, 0, 'dole'], hacek: [0.8, 0.9], sipka: [2.15, 1.5], zavazi: [3.1, 1.5] };
const DVOJICE = { levy: [0, 1.25], pravy: [0, 1.25], pruziny: [0, -0.85], ukazatele: [0, -2.15, 'dole'], hacky: [0, -0.85], provazky: [0, 1.25], sloupek: [0.7, 1.25, 'dole'], sipky: [0, 3.45] };
const ZAVES = dil('zaves', 'Závěs', 'stojí', '#adb5bd', 'Siloměr za něj visí nebo ho za něj držíme.');
/** cesta = kolik newtonů postupně nastavit; od = z jaké hodnoty začít; nova = vyměnit pružinu za nepoškozenou */
const krok = (nazev, dily, cesta, veta, navic) => ({ nazev, dily, cesta, veta, trvani: 0.2, ...navic });
const kroky = (k) => k.map((x, i) => { const od = KONEC_DEJE + 0.01 * (i + 1); return { ...x, faze: [od, od + 0.004], stoj: od + 0.004 }; });
const STYL = `.m3 .si-panel{display:flex;align-items:center;gap:.6rem;border:2px solid #2b2a26;border-radius:10px;background:#fff;color:#2b2a26;padding:.2rem .7rem}
.m3 .si-panel label{flex:1;display:flex;align-items:center;gap:.6rem;font-weight:700;min-width:0;white-space:nowrap}
.m3 .si-panel input{flex:1;min-width:60px;width:100%;height:44px;margin:0;accent-color:#e8590c;cursor:pointer;touch-action:pan-y}
.m3 .si-panel output{min-width:3.4rem;text-align:right}
.m3[data-m3^=silomer] .m3-lupa{top:auto;bottom:8px}
@media(min-width:1000px){.m3 .si-panel{grid-column:1/3}}
@media(min-width:641px) and (max-width:999px){.m3[data-m3^=silomer] :is(.m3-karta,.m3-dily,.m3-postup){order:1}.m3[data-m3^=silomer] .m3-posuv{order:-1}}
@media(max-width:999px) and (max-height:500px){.m3[data-m3^=silomer] .m3-jmeno i{display:none}.m3[data-m3^=silomer] .m3-popisky .m3-jmeno{padding:0;border-radius:50%}}
@media(max-width:640px){.m3 .si-panel{order:0;padding:0 .4rem;gap:.4rem}.m3 .si-panel label{gap:.4rem}.m3 .si-panel output{min-width:2.9rem}.m3 .si-panel button{flex:none;width:3.9rem;padding:0;font-size:.85rem;line-height:1.05}
.m3[data-m3^=silomer] .m3-hlavni{grid-template-columns:auto auto minmax(0,1fr)}.m3[data-m3^=silomer] .m3-hlavni>*,.m3[data-m3^=silomer] .m3-posuv{grid-column:1/-1}
.m3[data-m3^=silomer] .m3-ovladani{display:contents}.m3[data-m3^=silomer] .m3-ovladani>*{order:3}.m3[data-m3^=silomer] .m3-ovladani>button{justify-self:start}.m3[data-m3^=silomer] .m3-ovladani>.m3-posuv{order:0}}`;
const panel = (co, nazev, navic = '') => `<div class="si-panel"><style>${STYL}</style><label><span data-si="nazev">${nazev}</span><input type="range" min="0" max="${S[co].max}" step="1" value="${S[co].zacatek}" data-si="sila" /><output data-si="udaj"></output></label>${navic}</div>`;

const PRUZINA = 'Čím větší síla na siloměr působí, tím víc se pružina natáhne.';
export const POPISY = {
	sila: {
		nadpis: 'Siloměr zevnitř',
		uvod: 'Přidávej závaží a sleduj pružinu, ukazatel a šipku síly. Pak zkus zatáhnout do strany.',
		zjednoduseni: 'Model je zjednodušený. Závaží o hmotnosti 100 g přitahuje Země silou přibližně 1 N, model počítá přesně s 1 N. Nosič závaží je velmi lehký, proto ho nepočítáme. Všechny šipky mají stejné měřítko. V rozloženém siloměru jsou díly jen odsunuté od sebe, síla i natažení pružiny zůstávají stejné.',
		popisObrazu: 'Trojrozměrný model siloměru v řezu. Uvnitř je pružina s ukazatelem, na háčku visí závaží a od háčku vede šipka síly.',
		vyzva: ['Vyzkoušej to', 'Posuvníkem měň sílu, nebo pusť kroky. Klepnutím do modelu zjistíš, co v něm je.'],
		nazevVariant: 'Za háček táhne',
		varianty: [{ id: 'dolu', nazev: 'Závaží dolů' }, { id: 'stranou', nazev: 'Provázek do strany', dily: { ...Object.fromEntries(Object.entries(STRANOU).map(([id, [x, y, stitek]]) => [id, { rozlozeni: [x, y, 0], ...(stitek && { stitek }) }])), provazek: { rozlozeni: [...STRANOU.provazek, 0], stitekPosun: [1.2, 0, 0] }, ukazatel: { rozlozeni: [...STRANOU.ukazatel.slice(0, 2), 0], stitek: 'nahore', stitekPosun: [0.9, 0, 0] }, hacek: { rozlozeni: [...STRANOU.hacek, 0], stitekPosun: [-0.4, 0, 0] }, sipka: { rozlozeni: [...STRANOU.sipka, 0], veta: 'Začíná v působišti na háčku a míří vodorovně vpravo, kam táhne provázek. Její délka ukazuje velikost síly.' } } }],
		vychoziVarianta: 'dolu',
		textChodu: ['▶ Měnit sílu', '■ Zastavit'],
		proud: 'Šipka síly',
		rezNaZacatku: true,
		panel: panel('sila', 'Závaží'),
		dily: rozloz([
			dil('pruzina', 'Pružina', 'natahuje se', '#868e96', PRUZINA),
			dil('ukazatel', 'Ukazatel', 'jede s pružinou', '#1971c2', 'Je na konci pružiny. Na stupnici ukazuje velikost síly. Tyčka ho spojuje s háčkem.'),
			dil('stupnice', 'Stupnice', 'stojí', '#f1f3f5', 'Je v newtonech (N). Newton je jednotka síly.'),
			dil('hacek', 'Háček', 'jede s pružinou', '#495057', 'Je spojený s pružinou. Tady síla na siloměr působí, je tu působiště.'),
			dil('zavazi', 'Závaží', 'visí na háčku', '#c9a227', 'Každé má hmotnost 100 g. Země ho přitahuje silou přibližně 1 N, a tak táhne za háček dolů.', ['dolu']),
			dil('provazek', 'Provázek', 'táhne do strany', '#a0673a', 'Táhneme za něj a on táhne za háček vodorovně vpravo.', ['stranou']),
			dil('sipka', 'Šipka síly', 'znázorňuje sílu', '#e03131', 'Začíná v působišti na háčku a míří svisle dolů, kam táhne závaží. Její délka ukazuje velikost síly.'),
			dil('pouzdro', 'Pouzdro', 'stojí', '#7c93a8', 'Drží horní konec pružiny a stupnici.'),
			ZAVES,
		], DOLU),
		kroky: kroky([
			krok('Nula', ['ukazatel'], [0], 'Na nosiči není žádné závaží. Pružina není natažená a ukazatel je na nule.', { varianta: 'dolu' }),
			krok('Jedno závaží', ['zavazi', 'ukazatel'], [1], 'Závaží má hmotnost 100 g. Země ho přitahuje silou přibližně 1 N, proto siloměr ukazuje 1 N.', { varianta: 'dolu' }),
			krok('Větší síla', ['pruzina', 'ukazatel'], [3], 'Tři závaží táhnou třikrát větší silou, siloměr ukazuje 3 N. Pružina se natáhla třikrát víc.', { varianta: 'dolu' }),
			krok('Působiště', ['hacek', 'sipka'], [3], 'Sílu kreslíme jako šipku. Začíná v působišti, tedy v místě, kde závaží táhne za háček.', { varianta: 'dolu', pusobiste: true }),
			krok('Velikost', ['sipka'], [5], 'Délka šipky ukazuje velikost síly. Teď je síla 5 N a šipka je pětkrát delší než pro 1 N.', { varianta: 'dolu' }),
			krok('Směr', ['provazek', 'sipka'], [5], 'Teď táhne provázek vodorovně vpravo, tam míří i šipka. Velikost síly je stejná, 5 N, a pružina je natažená stejně.', { varianta: 'stranou' }),
		]),
		pohled: { slozeny: [-14, 7], rozlozeny: [-8, 5] }, zaberRozlozeny: { hlavni: [[-5.75, -4.5, -0.4], [4.85, 1.25, 0.4]], stranou: [[-5, -3.05, -0.4], [5.1, 2.7, 0.4]] },
	},
	deformace: {
		nadpis: 'Pružina siloměru: pružná a trvalá deformace',
		uvod: 'Zatěžuj pružinu závažím a zase ho sundávej. Siloměr má rozsah 5 N. Zkus, co se stane, když ho překročíš.',
		zjednoduseni: 'Model je zjednodušený. Siloměr je bez krytu, aby byla vidět pružina. Jedno závaží o hmotnosti 100 g přitahuje Země silou přibližně 1 N, model počítá přesně s 1 N. Lehký nosič nepočítáme. O kolik zůstane pružina protažená, záleží na skutečné pružině. V rozloženém siloměru jsou díly jen odsunuté od sebe, síla i natažení pružiny zůstávají stejné.',
		popisObrazu: 'Trojrozměrný model siloměru bez krytu. Před stupnicí do 5 newtonů visí pružina s ukazatelem a nosičem na závaží.',
		vyzva: ['Vyzkoušej to', 'Přidej závaží a zase je sundej. Vrátí se ukazatel na nulu? Zkus to i s osmi závažími.'],
		textChodu: ['▶ Přidat a sundat', '■ Zastavit'],
		proud: 'Šipka síly',
		bez: ['rez'],
		panel: panel('deformace', 'Závaží', '<button type="button" data-si="nova">Nová pružina</button>'),
		dily: rozloz([
			dil('pruzina', 'Pružina', 'natahuje se', '#868e96', 'Malou silou se natáhne a po puštění se vrátí. Příliš velkou silou se natáhne natrvalo a zůstane protažená.'),
			dil('ukazatel', 'Ukazatel', 'jede s pružinou', '#1971c2', 'Je na konci pružiny. Když se pružina vrátí do původní délky, ukáže nulu.'),
			dil('stupnice', 'Stupnice', 'stojí', '#f1f3f5', 'Je v newtonech (N) a končí na 5 N. To je rozsah siloměru.'),
			dil('hacek', 'Háček', 'jede s pružinou', '#495057', 'Visí na něm nosič se závažím. Tady je působiště síly.'),
			dil('zavazi', 'Závaží', 'táhne dolů', '#c9a227', 'Každé má hmotnost 100 g. Země ho přitahuje silou přibližně 1 N, a tak táhne za háček dolů.'),
			dil('sipka', 'Šipka síly', 'znázorňuje sílu', '#e03131', 'Ukazuje sílu, kterou závaží táhne za háček. Čím větší síla, tím delší šipka.'),
			ZAVES,
		], BEZ_KRYTU),
		kroky: kroky([
			krok('Bez síly', ['pruzina', 'ukazatel'], [0], 'Pružina je nová a nic ji nenatahuje. Ukazatel je na nule.', { nova: true }),
			krok('Deformace', ['pruzina'], [4], 'Závaží táhne silou přibližně 4 N. Pružina se natáhla, síla změnila její tvar. Tomu říkáme deformace.', { nova: true }),
			krok('Pružná deformace', ['pruzina', 'ukazatel'], [4, 0], 'Závaží jsme sundali a síla přestala působit. Pružina se sama vrátila do původního tvaru. Deformace byla pružná.', { nova: true, popisek: 'vrátila se na nulu' }),
			krok('Příliš velká síla', ['zavazi', 'pruzina'], [8], 'Osm závaží táhne silou přibližně 8 N. To je víc než rozsah siloměru, ukazatel vyjel mimo stupnici.', { nova: true }),
			krok('Trvalá deformace', ['pruzina', 'ukazatel'], [8, 0], 'Závaží jsou pryč, ale pružina zůstala protažená. Deformace je trvalá. Ukazatel není na nule a tímhle siloměrem už měřit nejde.'),
		]),
		pohled: { slozeny: [-14, 7], rozlozeny: [-8, 5] }, zaberRozlozeny: { hlavni: [[-4.25, -4.4, -0.4], [4.75, 1.25, 0.4]] },
	},
	vzajemne: {
		nadpis: 'Dva siloměry zaháknuté do sebe',
		uvod: 'Zatáhni za siloměry a porovnej, co ukazuje levý a co pravý.',
		zjednoduseni: 'Model je zjednodušený. Siloměry leží na stole, díváme se na ně shora. Šipky mají stejné měřítko, delší šipka znamená větší sílu. Po rozložení jsou díly jen odsunuté od sebe, síla i natažení pružiny zůstávají stejné.',
		popisObrazu: 'Trojrozměrný model dvou siloměrů v řezu, které jsou háčky zaháknuté do sebe. Od háčků vedou dvě stejně dlouhé šipky opačným směrem.',
		vyzva: ['Vyzkoušej to', 'Posuvníkem měň tah a porovnávej oba siloměry. Klepnutím do modelu zjistíš, co v něm je.'],
		nazevVariant: 'Táhneme',
		varianty: [{ id: 'oba', nazev: 'Oběma siloměry' }, { id: 'jeden', nazev: 'Jen levým', dily: { pravy: { veta: 'Je připevněný ke sloupku. Levý siloměr táhne za něj a on táhne za levý.' }, provazky: { nazev: 'Provázek', veta: 'Táhneme za něj levý siloměr doleva.' } } }],
		vychoziVarianta: 'oba',
		textChodu: ['▶ Měnit tah', '■ Zastavit'],
		proud: 'Šipky sil',
		rezNaZacatku: true,
		panel: panel('vzajemne', 'Tah'),
		dily: rozloz([
			dil('levy', 'Levý siloměr', 'táhne pravý', '#4c86c6', 'Táhne za pravý siloměr. Tuto sílu ukazuje modrá šipka.'),
			dil('pravy', 'Pravý siloměr', 'táhne levý', '#4f9f63', 'Táhne za levý siloměr. Tuto sílu ukazuje zelená šipka.'),
			dil('pruziny', 'Pružiny', 'natahují se', '#868e96', 'Protažení pružiny je přímo úměrné síle. Obě jsou natažené stejně.'),
			dil('ukazatele', 'Ukazatele', 'jedou s pružinou', '#e03131', 'Na obou stupnicích ukazují stejnou sílu.'),
			dil('hacky', 'Háčky', 'drží se navzájem', '#495057', 'Jsou zaháknuté do sebe. Tady na sebe siloměry působí dotykem.'),
			dil('provazky', 'Provázky', 'táhneme za ně', '#a0673a', 'Za levý táhneme doleva, za pravý doprava.'),
			dil('sloupek', 'Sloupek', 'stojí', '#8a6238', 'Drží pravý siloměr, za ten teď nikdo netáhne.', ['jeden']),
			dil('sipky', 'Šipky sil', 'znázorňují síly', '#1864ab', 'Modrá ukazuje, jak levý siloměr táhne pravý. Zelená ukazuje, jak pravý táhne levý.'),
		], DVOJICE),
		kroky: kroky([
			krok('Zatím netáhneme', ['hacky', 'ukazatele'], [0], 'Dva siloměry jsou zaháknuté do sebe. Zatím netáhneme a oba ukazují 0 N.', { varianta: 'oba' }),
			krok('Zatáhneme', ['ukazatele'], [2], 'Levý siloměr táhne pravý a pravý zároveň táhne levý. Oba ukazují stejně, 2 N.', { varianta: 'oba' }),
			krok('Větší tah', ['pruziny', 'ukazatele'], [4], 'Tah je dvakrát větší. Obě pružiny se natáhly dvakrát víc a oba siloměry ukazují 4 N.', { varianta: 'oba' }),
			krok('Dvě šipky', ['sipky', 'hacky'], [4], 'Modrá šipka ukazuje, jak levý siloměr táhne pravý. Zelená ukazuje, jak pravý táhne levý. Míří opačným směrem a jsou stejně dlouhé.', { varianta: 'oba' }),
			krok('Táhneme jen levým', ['sloupek', 'ukazatele'], [4], 'Pravý siloměr je připevněný ke sloupku a táhneme jen levým. Oba i teď ukazují stejně, 4 N. Působení je vždy vzájemné.', { varianta: 'jeden', od: 0 }),
		]),
		pohled: { slozeny: [-4, 8], rozlozeny: [-4, 8] }, zaberRozlozeny: { hlavni: [[-6.45, -2.9, -0.4], [6.45, 3.7, 0.4]] }, paroveDily: ['pruziny', 'ukazatele', 'provazky'],
	},
};

export function popisPro(co = 'sila') {
	return { id: co === 'sila' ? 'silomer' : 'silomer--' + co, ...POPISY[co], chodRusiKrok: true, lupaDole: true, nahrada: () => nahrada(co) };
}
export const popis = popisPro('sila');
