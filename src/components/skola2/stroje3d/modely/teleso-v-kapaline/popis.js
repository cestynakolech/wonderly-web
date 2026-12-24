// Těleso v kapalině: texty a nastavení pro stránky Archimédův zákon (7. r.), Objem a Hustota (6. r.). Bez three.js.
// Texty a čísla vycházejí jen z výkladu a ze simulací těch stránek.
import { nahrada } from './nahrada.js';
import { T_KROKY as K } from './fyzika.js';

const dil = (id, nazev, pohyb, barva, veta) => ({ id, nazev, pohyb, barva, veta, rozlozeni: [0, 0, 0], stitek: 'nahore' });
const krok = (nazev, dily, od, stoj, trvani, veta, varianta) => ({ nazev, dily, faze: [od, stoj], stoj, trvani, rez: false, veta, ...(varianta && { varianta }) });
const VODY = [{ id: 'voda', nazev: 'Voda' }, { id: 'slana', nazev: 'Slaná voda' }];
const HUSTSI = 'Slaná voda má větší hustotu než sladká.';

const KVADRY = (drevo, stejny, hlinik) => [
	dil('drevo', 'Dřevo', 'stoupá', '#d9a066', drevo), dil('stejny', 'Kvádr hustý jako voda', 'vznáší se', '#51b36b', stejny), dil('hlinik', 'Hliník', 'klesá', '#adb5bd', hlinik),
];
const NADRZ = [dil('nadoba', 'Nádoba', 'stojí', '#868e96', 'Průhledná nádoba s kapalinou.'), dil('drzaky', 'Držáky', 'pustí kvádry', '#e8590c', 'Tyčky s přísavkami drží kvádry pod hladinou a pak je pustí.')];
const PLAVOU = 'Model je zjednodušený: když hliník leží na dně, podpírá ho ještě dno nádoby. Kvádry jsou ploché, aby na hladině ležely rovně.';

export const NASTAVENI = {
	silomer: {
		nadpis: 'Těleso v kapalině ve 3D',
		uvod: 'Ponoř těleso a sleduj, jak na něj kapalina tlačí ze všech stran a co ukazuje siloměr. Pak přepni na slanou vodu.',
		zjednoduseni: 'Model je zjednodušený: šipky tlaku jsou nakreslené jen na několika místech, ale kapalina tlačí všude. Čísla patří k tělesu o hmotnosti 7\u00a0kg z výkladu.',
		popisObrazu: 'Trojrozměrný model tělesa zavěšeného na siloměru. Těleso se noří do nádoby s vodou, hladina stoupá a siloměr ukazuje méně.',
		nazevVariant: 'Kapalina',
		varianty: [VODY[0], { ...VODY[1],
			dily: { voda: { nazev: 'Slaná voda', veta: HUSTSI + ' Proto na těleso tlačí víc.' } },
			kroky: [, , , { veta: `${HUSTSI} Vztlaková síla je proto větší a siloměr ukazuje ještě méně než ve sladké vodě.` }, { veta: 'Hladina stoupla stejně jako ve sladké vodě. Vytlačená slaná voda má ale větší tíhu. Vztlaková síla je stejně velká jako tato tíha.' }] }],
		dily: [
			dil('teleso', 'Těleso', 'noří se', '#e6b566', 'Má hmotnost 7\u00a0kg. Ponořením se jeho hmotnost nemění.'),
			dil('voda', 'Voda', 'hladina stoupá', '#4dabf7', 'Tlačí na těleso ze všech stran. Čím hlouběji, tím je tlak větší.'),
			dil('silomer', 'Siloměr', 'měří sílu', '#e8590c', 'Pod vodou ukáže méně, protože část tíhové síly vyrovnává voda.'),
			dil('nadoba', 'Nádoba', 'stojí', '#868e96', 'Těleso se nesmí opírat o její dno, jinak by siloměr neměřil správně.'),
		],
		kroky: [
			krok('Na vzduchu', ['teleso', 'silomer'], 0, K.vzduch, 1, 'Těleso visí na siloměru. Na vzduchu naměříme 70\u00a0N. Tak velká je tíhová síla.'),
			krok('Těleso se noří', ['teleso', 'voda'], K.vzduch, K.zpola, 3, 'Čím větší část tělesa je pod hladinou, tím víc kapaliny vytlačuje a tím větší je vztlaková síla.'),
			krok('Tlak ze všech stran', ['teleso'], K.zpola, K.cele, 3, 'Boční síly se vyruší. Spodní stěna je hlouběji než horní, a proto kapalina tlačí zdola silněji než shora.'),
			krok('Vztlaková síla', ['silomer', 'teleso'], K.cele, K.vztlak, 0.8, 'Siloměr ukazuje jen 40\u00a0N. Vztlaková síla je 70 − 40 = 30\u00a0N a míří svisle vzhůru.'),
			krok('Vytlačená voda', ['voda'], K.vztlak, K.vytlacena, 0.8, 'Hladina stoupla. Těleso vytlačilo tolik vody, jaký má samo objem. Tíha té vody je také 30\u00a0N.'),
			krok('Ještě hlouběji', ['teleso', 'silomer'], K.vytlacena, K.hloub, 3, 'Tlak shora i zdola vzrostl stejně. Ponořený objem je pořád stejný, proto se vztlaková síla nezměnila.'),
		],
		pohled: { slozeny: [-17, 10], rozlozeny: [-17, 10] }, lupaDole: true,
	},
	plovani: {
		nadpis: 'Klesá, vznáší se, nebo plove?',
		uvod: 'Tři stejně velké kvádry pustíme pod hladinou. Porovnávej šipky tíhové a vztlakové síly.',
		zjednoduseni: PLAVOU,
		popisObrazu: 'Trojrozměrný model tří stejně velkých kvádrů pod hladinou se šipkami sil. Dřevo vyplave, druhý kvádr se vznáší, hliník klesne ke dnu.',
		nazevVariant: 'Kapalina',
		varianty: [VODY[0], { ...VODY[1],
			dily: { voda: { nazev: 'Slaná voda', veta: HUSTSI + ' Vztlaková síla na celý ponořený kvádr je proto větší.' }, stejny: { nazev: 'Kvádr hustý jako sladká voda', pohyb: 'stoupá', veta: 'Má menší hustotu než slaná voda, proto v ní stoupá a nakonec plove.' } },
			kroky: [, { veta: 'Vztlaková síla je na všechny kvádry stejně velká. Ve slané vodě je větší než ve sladké.' }, { veta: 'Hliník klesá. Dřevo i prostřední kvádr stoupají, protože je na ně vztlaková síla větší než tíhová.' }, { veta: 'Dřevo i prostřední kvádr se částečně vynořily. Vztlaková síla klesla a obě síly se vyrovnaly.' }] }],
		dily: [
			...KVADRY('Má menší hustotu než voda. Stoupá ke hladině a plove.', 'Má stejnou hustotu jako voda. Obě síly jsou stejné, proto se vznáší.', 'Má větší hustotu než voda. Tíhová síla je větší než vztlaková, proto klesá.'),
			dil('voda', 'Voda', 'nadlehčuje', '#4dabf7', 'Na každý kvádr působí vztlakovou silou svisle vzhůru.'), ...NADRZ,
		],
		kroky: [
			krok('Stejný objem', ['drevo', 'stejny', 'hlinik'], 0, 0.05, 0.8, 'Všechny tři kvádry mají stejný objem, ale každý má jinou hustotu. Držáky je drží pod hladinou.'),
			krok('Dvě síly', ['drevo', 'stejny', 'hlinik'], 0.05, 0.13, 1.2, 'Vztlaková síla je na všechny stejně velká, protože vytlačují stejně vody. Tíhová síla je různá.'),
			krok('Pustíme je', ['drevo', 'hlinik'], 0.13, 0.186, 1.6, 'Hliník klesá, tíhová síla je větší. Dřevo stoupá, větší je vztlaková síla. Prostřední kvádr se vznáší.'),
			krok('Dřevo plove', ['drevo'], 0.186, 0.62, 5, 'Dřevo se částečně vynořilo a vytlačuje méně vody. Vztlaková síla klesla a obě síly se vyrovnaly.'),
			krok('Slaná voda', ['voda', 'stejny'], 0.62, 0.66, 0.8, HUSTSI + ' Plove v ní i kvádr, který se ve sladké vodě vznášel, a dřevo vyčnívá víc.', 'slana'),
		],
		pohled: { slozeny: [-10, 9], rozlozeny: [-10, 9] },
	},
	objem: {
		nadpis: 'Kámen v odměrném válci ve 3D',
		uvod: 'Změř objem kamene pomocí vody. Pak přepni, odkud se oko dívá, a zjisti, kdy čteme správně.',
		zjednoduseni: 'Model je zjednodušený: hladina je nakreslená rovná. Ve skutečnosti je u stěn zaoblená vzhůru a čte se v nejnižším místě. Provázek je tenký, jeho objem nepočítáme.',
		popisObrazu: 'Trojrozměrný model odměrného válce se stupnicí. Kámen na provázku se ponoří do vody a hladina stoupne. Vedle válce je oko, které čte stupnici.',
		nazevVariant: 'Oko se dívá',
		varianty: [{ id: 'zprima', nazev: 'Kolmo' }, { id: 'shora', nazev: 'Shora' }, { id: 'zdola', nazev: 'Zdola' }],
		dily: [
			dil('kamen', 'Kámen', 'noří se', '#a1887f', 'Nemá pravidelný tvar, proto jeho objem měříme pomocí vody.'),
			dil('voda', 'Voda', 'hladina stoupá', '#4dabf7', 'Kámen ji vytlačí a hladina stoupne. Rozdíl hladin je objem kamene.'),
			dil('valec', 'Odměrný válec', 'stojí', '#868e96', 'Má rozsah 250\u00a0ml a nejmenší dílek 10\u00a0ml. Stojí na vodorovné podložce.'),
			dil('oko', 'Oko', 'čte stupnici', '#e8590c', 'Díváme se kolmo na stupnici, oči máme v úrovni hladiny.'),
		],
		kroky: [
			krok('Jen voda', ['voda', 'oko'], 0, 0.07, 1, 'Počkáme, až se hladina ustálí. Čteme V₁ = 120\u00a0ml.', 'zprima'),
			krok('Ponoříme kámen', ['kamen', 'voda'], 0.07, 0.42, 4, 'Kámen na provázku ponoříme celý. Vytlačí vodu a hladina stoupne.', 'zprima'),
			krok('Voda s kamenem', ['voda', 'oko'], 0.42, 0.5, 0.8, 'Zase čteme zpříma: V₂ = 160\u00a0ml.', 'zprima'),
			krok('Objem kamene', ['kamen'], 0.5, 0.58, 0.8, 'V = V₂ − V₁ = 160\u00a0ml − 120\u00a0ml = 40\u00a0ml. Kámen má objem 40\u00a0cm³.', 'zprima'),
			krok('Pohled shora', ['oko'], 0.58, 0.66, 0.8, 'Oko je nad hladinou a dívá se šikmo. Na stupnici přečte víc, než kolik tam opravdu je.', 'shora'),
			krok('Pohled zdola', ['oko'], 0.66, 0.74, 0.8, 'Oko je pod hladinou a na stupnici přečte méně. Správně čteme jen s okem v úrovni hladiny.', 'zdola'),
		],
		pohled: { slozeny: [-6, 7], rozlozeny: [-6, 7] }, lupaDole: true,
	},
	hustota: {
		nadpis: 'Stejně velké kvádry ve vodě',
		uvod: 'Tři stejně velké kvádry pustíme pod hladinou. Rozhodne hustota. Pak přepni na slanou vodu.',
		zjednoduseni: 'Model je zjednodušený: kvádry jsou ploché, aby na hladině ležely rovně.',
		popisObrazu: 'Trojrozměrný model tří stejně velkých kvádrů s různou hustotou. Dřevo vyplave, druhý kvádr se vznáší, hliník klesne ke dnu.',
		nazevVariant: 'Kapalina',
		varianty: [VODY[0], { ...VODY[1],
			dily: { voda: { nazev: 'Slaná voda', veta: HUSTSI }, stejny: { nazev: 'Kvádr hustý jako sladká voda', pohyb: 'stoupá', veta: 'Má menší hustotu než slaná voda, proto v ní plave.' } },
			kroky: [, { veta: 'Hliník klesá, má větší hustotu než slaná voda. Dřevo i prostřední kvádr mají menší hustotu, proto stoupají.' }, { veta: 'Hliník leží na dně. Dřevo i prostřední kvádr plavou na hladině, část každého je pod vodou.' }] }],
		dily: [
			...KVADRY('Dřevo má hustotu 700\u00a0kg/m³. To je méně než voda, proto plave.', 'Má hustotu 1\u00a0000\u00a0kg/m³, stejnou jako voda. Proto se vznáší.', 'Hliník má hustotu 2\u00a0700\u00a0kg/m³. To je víc než voda, proto klesá.'),
			dil('voda', 'Voda', 'hladina se mění', '#4dabf7', 'Voda má hustotu 1\u00a0000\u00a0kg/m³.'), ...NADRZ,
		],
		kroky: [
			krok('Stejná velikost', ['drevo', 'stejny', 'hlinik'], 0, 0.07, 0.8, 'Kvádry jsou stejně velké. Nejtěžší je hliník, protože má největší hustotu.'),
			krok('Pustíme je', ['drevo', 'hlinik'], 0.07, 0.186, 2.4, 'Hliník klesá, má větší hustotu než voda. Dřevo stoupá, má menší. Prostřední kvádr má stejnou, a tak se vznáší.'),
			krok('Kde zůstanou', ['drevo', 'stejny', 'hlinik'], 0.186, 0.62, 5, 'Hliník leží na dně. Prostřední kvádr se vznáší. Dřevo plave na hladině, ale část je pod vodou.'),
			krok('Slaná voda', ['voda', 'stejny'], 0.62, 0.66, 0.8, HUSTSI + ' Prostřední kvádr má teď menší hustotu než kapalina, a proto plave.', 'slana'),
		],
		pohled: { slozeny: [-10, 9], rozlozeny: [-10, 9] },
	},
};

export const VYCHOZI = 'silomer';
export function popisPro(nastaveni = VYCHOZI) {
	const p = NASTAVENI[nastaveni]; if (!p) throw new Error('Neznámé nastavení tělesa v kapalině: ' + nastaveni);
	const zive = {}; // sem model uloží živý stav jádra
	// jádro rozsvěcí krok podle fáze bez ohledu na variantu, proto krok s variantou hlásí fázi jen v ní
	const kroky = p.kroky.map((k) => { if (!k.varianta) return k; const { faze, ...zbytek } = k; return Object.defineProperty(zbytek, 'faze', { enumerable: true, get: () => ((zive.stav?.varianta ?? p.varianty[0].id) === k.varianta ? faze : undefined) }); });
	return { id: 'teleso-v-kapaline' + (nastaveni === VYCHOZI ? '' : '--' + nastaveni), nastaveni, zive, bez: ['rez', 'rozlozeni'], chodRusiKrok: true, nazevDilu: 'Co v modelu vidíš', ...p, kroky, nahrada: () => nahrada(nastaveni) };
}
export const popis = popisPro();
