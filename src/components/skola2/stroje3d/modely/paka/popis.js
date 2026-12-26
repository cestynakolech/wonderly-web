// Páky v nástrojích: texty a kroky. Bez three.js, aby šly použít i při sestavení stránky.
// Texty vycházejí jen z výkladu: Jednoduché stroje a páky (7. r.) a Hmotnost (6. r.).
import { nahrada } from './nahrada.js';
import { NASTROJE as N, silaRuky } from './mechanika.js';

const RUKA = '#1864ab', BREMENO = '#c92a2a', OSA = '#9c36b5';
const dil = (id, nazev, pohyb, barva, rozlozeni, veta, navic) => ({ id, nazev, pohyb, barva, rozlozeni: [...rozlozeni, 0], veta, ...navic });
const jen = (...varianty) => ({ varianty });
/** Kroky přehrává model sám (pole hraj), jádro jen ví, že patří za konec děje. */
export const KONEC_DEJE = 0.9;
const kroky = (k) => k.map((x, i) => { const od = KONEC_DEJE + 0.01 * (i + 1); return { ...x, trvani: 0.2, faze: [od, od + 0.004], stoj: od + 0.004 }; });
const krok = (nazev, varianta, dily, hraj, veta) => ({ nazev, ...(varianta && { varianta }), dily, hraj, veta });

const M = '.m3[data-m3^=paka]';
const STYL = `.m3 .pk-panel{border:2px solid #2b2a26;border-radius:10px;background:#fff;color:#2b2a26;padding:.2rem .7rem .35rem;min-width:0}
.m3 .pk-panel label{display:flex;align-items:center;gap:.6rem;font-weight:700;white-space:nowrap}
.m3 .pk-panel input{flex:1;min-width:60px;width:100%;height:44px;margin:0;accent-color:#1864ab;cursor:pointer;touch-action:pan-y}
.m3 .pk-panel output{min-width:3.6rem;text-align:right;font-weight:700}
.m3 .pk-panel p{margin:0;text-align:center;font-weight:700}
.m3 .pk-sada{display:flex;flex-wrap:wrap;align-items:center;gap:.4rem .5rem;padding:.35rem 0}
.m3 .pk-sada button{min-width:3.5rem;min-height:44px}
${M} .m3-lupa{top:auto;bottom:8px}
@media(max-width:999px) and (max-height:500px){${M} .m3-lupa{flex-direction:column;top:8px;bottom:auto}}
@media(min-width:1000px){.m3 .pk-panel{grid-column:1/3}}
@media(max-width:999px){${M} .m3-hlavni{grid-template-columns:auto auto minmax(0,1fr)}${M} .m3-hlavni>*{grid-column:1/-1}${M} .m3-varianta{order:-3}${M} .m3-scena{order:-2}${M} .m3-ovladani{display:contents}${M} .m3-posuv{grid-column:1/-1;order:-1}${M} .m3-karta{order:1}${M} .m3-postup{order:2}${M} .m3-ovladani>button{order:3;justify-self:start}${M} .m3-dily{order:4}}
@media(max-width:999px) and (max-height:500px){${M} .m3-jmeno i{display:none}${M} .m3-popisky .m3-jmeno{padding:0;border-radius:50%}}
@media(max-width:640px){.m3 .pk-panel{padding:.1rem .5rem .3rem}.m3 .pk-panel label{gap:.4rem}}`;

const n = (co, i) => { const a = N[co].ruce[i]; return { a, F: silaRuky(co, a) }; };
const [K6, , , K12] = [0, 1, 2, 3].map((i) => n('kleste', i)), [V90, , V120] = [0, 1, 2].map((i) => n('kolecko', i));

const PAKY = {
	nadpis: 'Páka v kleštích, kolečku a vahách',
	uvod: 'Vyber nástroj a najdi na něm osu a ramena. Posuvníkem posouvej ruce a sleduj, jak se mění potřebná síla.',
	zjednoduseni: 'Model je zjednodušený. Šipky ukazují síly, které působí na páku. V jednom nástroji mají všechny stejné měřítko. Hmotnost kleští, kolečka a misek zanedbáváme. Síla 300 N na drát je zvolená, skutečná závisí na drátu. U kolečka je síla rukou součet obou rukou a počítáme jen zvedání, ne tlačení dopředu. Ruce jsou jen naznačené a působí v jednom místě. Závaží 100 g má tíhu 1 N.',
	popisObrazu: 'Trojrozměrný model kleští, stavebního kolečka a rovnoramenných vah. Barevně je vyznačená osa otáčení, obě ramena a obě síly.',
	vyzva: ['Vyzkoušej to', 'Posouvej ruce k ose a od osy, nebo pusť kroky. Klepnutím do modelu zjistíš, co v něm je.'],
	nazevVariant: 'Nástroj',
	varianty: [
		{ id: 'kleste', nazev: 'Kleště' },
		{ id: 'kolecko', nazev: 'Kolečko', dily: {
			osa: { rozlozeni: [-0.7, 2, 0], pohyb: 'stojí', veta: 'Prochází středem kola. Je na kraji páky a celé kolečko se kolem ní při zvedání otáčí.' },
			ruce: { veta: 'Zvedají držadla nahoru. Čím jsou dál od osy, tím menší síla stačí.' },
			rameno1: { veta: 'Vzdálenost od osy k rukám.' },
			rameno2: { nazev: 'Rameno nákladu', veta: 'Vzdálenost od osy k nákladu je 40 cm. Je kratší než rameno rukou.' },
			sila1: { nazev: 'Síla rukou', veta: 'Zvedá držadla nahoru. Je to síla obou rukou dohromady.' },
			sila2: { nazev: 'Síla nákladu', veta: 'Náklad tlačí na páku dolů silou 450 N.' },
		} },
		{ id: 'vahy', nazev: 'Váhy', dily: {
			osa: { rozlozeni: [0, 0.75, 0], stitek: 'dole', pohyb: 'stojí', veta: 'Je přesně uprostřed vahadla. Vahadlo se kolem ní naklání.' },
			rameno1: { nazev: 'Rameno pro těleso', veta: 'Od osy k závěsu levé misky je 20 cm.' },
			rameno2: { nazev: 'Rameno pro závaží', veta: 'Od osy k závěsu pravé misky je 20 cm. Je stejně dlouhé jako rameno pro těleso.' },
			sila1: { nazev: 'Síla tělesa', veta: 'Těleso má hmotnost 300 g a táhne levý konec vahadla dolů silou 3 N.' },
			sila2: { nazev: 'Síla závaží', veta: 'Každé závaží o hmotnosti 100 g táhne pravý konec vahadla dolů silou 1 N.' },
		} },
	],
	vychoziVarianta: 'kleste',
	proud: 'Síly a ramena',
	bez: ['rez'],
	panel: `<div class="pk-panel"><style>${STYL}</style><label><span data-pk="nazev">Ruka od osy</span><input type="range" min="0" max="3" step="1" value="${N.kleste.zacatek}" data-pk="posuv" /><output data-pk="udaj"></output></label><p data-pk="rovnice"></p></div>`,
	dily: [
		dil('osa', 'Osa otáčení', 'stojí', OSA, [0, 0], 'Spojuje obě páky kleští. Obě se kolem ní otáčejí.'),
		dil('paka1', 'První páka', 'otáčí se', '#e0a100', [0, 1.5], 'Žlutá rukojeť nahoře a čelist dole. Je to jeden kus, osa leží mezi nimi.', jen('kleste')),
		dil('paka2', 'Druhá páka', 'otáčí se', '#2f9e44', [0, -1.5], 'Zelená rukojeť dole a čelist nahoře. Otáčí se opačně než první páka.', { ...jen('kleste'), stitek: 'dole' }),
		dil('drat', 'Drát', 'svírají ho čelisti', '#c46a2b', [-2.2, 0], 'Je blízko osy, proto na něj čelisti tlačí velkou silou.', jen('kleste')),
		dil('kolo', 'Kolo', 'otáčí se při jízdě', '#495057', [-1.9, 0], 'Nese přední konec kolečka. Jeho středem prochází osa.', { ...jen('kolecko'), stitek: 'dole' }),
		dil('ram', 'Rám s držadly', 'zvedá se', '#a0673a', [0.6, 0], 'Tohle je páka. Jeden konec má na ose, za druhý ji zvedáme.', jen('kolecko')),
		dil('korba', 'Korba', 'zvedá se s rámem', '#4f7f5b', [0.2, -1.6], 'Leží v ní náklad. Je mezi osou a rukama.', { ...jen('kolecko'), stitek: 'dole' }),
		dil('naklad', 'Náklad', 'zvedá se s rámem', '#b5533c', [0.2, 2.1], 'Cihly mají dohromady hmotnost 45 kg. Tlačí dolů silou 450 N.', jen('kolecko')),
		dil('vahadlo', 'Vahadlo', 'naklání se', '#c9a227', [0, 1.5], 'Je to páka s osou uprostřed, obě ramena má stejně dlouhá.', jen('vahy')),
		dil('misky', 'Misky', 'klesají a stoupají', '#adb5bd', [0, 0], 'Visí na koncích vahadla. Těžší miska klesne.', { ...jen('vahy'), stitek: 'dole' }),
		dil('teleso', 'Těleso', 'leží na levé misce', '#3b7f8c', [-2, 0], 'Má hmotnost 300 g a tíhu 3 N.', jen('vahy')),
		dil('zavazi', 'Závaží', 'přidáváme je', '#d0a72c', [2, 0], 'Každé má hmotnost 100 g a tíhu 1 N.', jen('vahy')),
		dil('stojan', 'Stojan', 'stojí', '#868e96', [0, -0.9], 'Drží osu vah.', { ...jen('vahy'), stitek: 'dole' }),
		dil('ruce', 'Ruce', 'tlačí na páku', '#e0a983', [0, 0], 'Tisknou rukojeti k sobě. Čím jsou dál od osy, tím menší síla stačí.', jen('kleste', 'kolecko')),
		dil('sila1', 'Síla ruky', 'šipka F₁', RUKA, [0, 0], 'Tlačí na rukojeť. Na druhou rukojeť tlačí ruka stejně velkou silou z opačné strany.'),
		dil('rameno1', 'Rameno síly ruky', 'vzdálenost a₁', RUKA, [0, 0], 'Vzdálenost od osy k místu, kde ruka tlačí na rukojeť.'),
		dil('sila2', 'Síla drátu', 'šipka F₂', BREMENO, [0, 0], 'Drát se brání a tlačí na čelist silou 300 N. Stejně velkou silou tlačí čelist na drát.'),
		dil('rameno2', 'Rameno síly drátu', 'vzdálenost a₂', BREMENO, [0, 0], 'Od osy k drátu jsou jen 2 cm. Je to krátké rameno.'),
	],
	kroky: kroky([
		krok('Dvě páky', 'kleste', ['paka1', 'paka2', 'osa'], { ruce: 2, od: 0, kam: 1 }, 'Kleště jsou dvě páky se společnou osou. Když stiskneme rukojeti, čelisti se sevřou a dotknou se drátu.'),
		krok('Velká síla na drát', 'kleste', ['sila1', 'sila2'], { ruce: 3, od: 0.5, kam: 2.5 }, `Ruka je ${K12.a} cm od osy, drát jen 2 cm. Ruka je šestkrát dál, proto stačí šestkrát menší síla: ${K12.F} N místo 300 N.`),
		krok('Ruka blíž k ose', 'kleste', ['rameno1', 'sila1'], { ruce: 0, odRuky: 3, od: 2.5, kam: 2.5 }, `Ruka je teď jen ${K6.a} cm od osy. Rameno je poloviční, proto musí být síla dvakrát větší, ${K6.F} N.`),
		krok('Osa na kraji', 'kolecko', ['osa', 'naklad', 'ruce'], { ruce: 2, od: 0.3, kam: 2 }, 'Kolečko má osu na kraji, uprostřed kola. Náklad je mezi osou a rukama. Náklad tlačí dolů, ruce zvedají nahoru.'),
		krok('Zvedáme náklad', 'kolecko', ['sila1', 'sila2'], { ruce: 2, od: 0, kam: 2 }, `Náklad tlačí silou 450 N ve vzdálenosti 40 cm od osy. Ruce jsou třikrát dál, ${V120.a} cm, proto stačí síla ${V120.F} N.`),
		krok('Ruce blíž k ose', 'kolecko', ['rameno1', 'sila1'], { ruce: 0, odRuky: 2, od: 2, kam: 2 }, `Ruce jsou teď ${V90.a} cm od osy. Rameno je kratší, proto musí být síla větší, ${V90.F} N.`),
		krok('Stejná ramena', 'vahy', ['rameno1', 'rameno2', 'osa'], { zavazi: 1, odZavazi: 0 }, 'Váhy mají osu uprostřed a obě ramena stejně dlouhá, 20 cm. Těleso táhne silou 3 N, závaží jen 1 N, proto je dole miska s tělesem.'),
		krok('Rovnováha', 'vahy', ['sila1', 'sila2'], { zavazi: 3, odZavazi: 2 }, 'Vpravo jsou tři závaží. Těleso i závaží táhnou stejnou silou 3 N a ramena jsou stejná. Váhy jsou v rovnováze.'),
	]),
	pohled: { slozeny: [-12, 16], rozlozeny: [-14, 14] },
};
/** Na váhy se díváme přesně zepředu, jinak by i vodorovné vahadlo vypadalo šikmo. */
export const ZEPREDU = { slozeny: [0, 12], rozlozeny: [0, 12] };

const VAZENI = {
	nadpis: 'Rovnoramenné váhy: zvaž mandarinku',
	uvod: 'Přidávej a ubírej závaží, dokud se vahadlo nesrovná. Pak zjistíš, jakou hmotnost má mandarinka.',
	zjednoduseni: 'Model je zjednodušený. Závaží jsou kreslená větší, než jsou ve skutečnosti, aby byla dobře vidět. Skutečné váhy se před ustálením chvíli kývají.',
	popisObrazu: 'Trojrozměrný model rovnoramenných vah. Na levé misce leží mandarinka, na pravou se dávají závaží.',
	vyzva: ['Vyzkoušej to', 'Klepni na závaží pod obrázkem. Přidáš ho na pravou misku, dalším klepnutím ho sundáš.'],
	textChodu: ['▶ Zvážit', '■ Zastavit'],
	bez: ['rez'],
	panel: `<div class="pk-panel"><style>${STYL}</style><div class="pk-sada" role="group" aria-label="Závaží na pravé misce"><span>Závaží:</span>${N.vazeni.sada.map((g) => `<button type="button" data-pk-zavazi="${g}" aria-pressed="false">${g} g</button>`).join('')}</div><p data-pk="rovnice"></p></div>`,
	dily: [
		dil('vahadlo', 'Vahadlo', 'naklání se', '#c9a227', [0, 1.5], 'Drží obě misky. Když je vodorovně, jsou váhy v rovnováze.'),
		dil('osa', 'Osa', 'stojí', OSA, [0, 0.75], 'Vahadlo se kolem ní naklání. Je přesně uprostřed, proto jsou obě ramena stejně dlouhá.', { stitek: 'dole' }),
		dil('misky', 'Misky', 'klesají a stoupají', '#adb5bd', [0, 0], 'Na jednu dáme těleso, na druhou závaží. Klesne ta, na které je větší hmotnost.', { stitek: 'dole' }),
		dil('teleso', 'Mandarinka', 'těleso, které vážíme', '#f08c00', [-2, 0], 'Dáme ji doprostřed misky a zjišťujeme její hmotnost.'),
		dil('zavazi', 'Závaží', 'přidáváme je', '#d0a72c', [2, 0], 'U každého závaží přesně známe jeho hmotnost.'),
		dil('stojan', 'Stojan', 'stojí', '#868e96', [0, -0.9], 'Drží vahadlo. Musí stát na vodorovném povrchu.', { stitek: 'dole' }),
	],
	kroky: kroky([
		krok('Prázdné váhy', null, ['vahadlo', 'misky'], { sada: [], odSady: [], teleso: false, odTelesa: true }, 'Na miskách nic není. Počkáme, až se váhy ustálí. Vahadlo je pak vodorovně.'),
		krok('Mandarinka', null, ['teleso'], { sada: [], odSady: [], teleso: true, odTelesa: false }, 'Mandarinku dáme doprostřed levé misky. Miska s mandarinkou klesne.'),
		krok('Závaží je málo', null, ['zavazi'], { sada: [50], odSady: [] }, 'Na pravou misku dáme závaží 50 g. Mandarinka zůstala dole, takže má větší hmotnost než 50 g.'),
		krok('Závaží je moc', null, ['zavazi'], { sada: [50, 20, 10], odSady: [50, 20] }, 'Závaží 50 g, 20 g a 10 g mají dohromady 80 g. Teď klesla pravá miska, mandarinka má tedy menší hmotnost než 80 g.'),
		krok('Rovnováha', null, ['teleso', 'zavazi', 'vahadlo'], { sada: [50, 20, 2], odSady: [50, 20] }, 'Vahadlo je vodorovně. Hmotnosti se rovnají: 50 g + 20 g + 2 g = 72 g. Mandarinka má hmotnost 72 g.'),
	]),
	pohled: ZEPREDU,
};

export function popisPro(co = 'paky') {
	return { id: co === 'paky' ? 'paka' : 'paka--' + co, ...(co === 'paky' ? PAKY : VAZENI), chodRusiKrok: true, lupaDole: true, nahrada: () => nahrada(co) };
}
export const popis = popisPro('paky');
