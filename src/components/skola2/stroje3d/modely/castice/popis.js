// Krychle částic: všechny texty a nastavení pro jednotlivé stránky. Bez three.js, aby šly použít i při sestavení stránky.
// Texty každého nastavení vycházejí jen z výkladu dané stránky (temata.ts).
import { nahrada } from './nahrada.js';

const MODRA = '#4c9be8', ORANZ = '#f76707';
const zaklad = 'Model je zjednodušený: skutečných částic je nesmírně mnoho a rozdíly v rychlosti jsou tu zvětšené.';
const D = {
	castice: { id: 'castice', nazev: 'Částice', pohyb: 'stále se pohybují', barva: MODRA },
	sledovana: { id: 'sledovana', nazev: 'Obarvená částice', pohyb: 'pohybuje se jako ostatní', barva: ORANZ },
	vazby: { id: 'vazby', nazev: 'Vazby', pohyb: 'jen v pevné látce', barva: '#adb5bd' },
	nadoba: { id: 'nadoba', nazev: 'Nádoba', pohyb: 'stojí', barva: '#868e96' },
};
const dil = (id, veta, navic = {}) => ({ ...D[id], rozlozeni: [0, 0, 0], stitek: 'nahore', veta, ...navic });
const obarvena = dil('sledovana', 'Je stejná jako ostatní. Obarvená je proto, aby byla vidět její cesta.');
const krok = (nazev, veta, stav) => ({ nazev, veta, dily: [], rez: false, stav });

export const NASTAVENI = {
	// 8. ročník, Teplo a přeměny skupenství látek (hlavní stránka)
	prehled: {
		nadpis: 'Krychle částic ve 3D',
		uvod: 'Posuvníkem dodávej látce teplo a sleduj částice.',
		zjednoduseni: zaklad + ' V plynu jsou částice ve skutečnosti ještě mnohem dál od sebe.',
		popisObrazu: 'Trojrozměrný model částic látky v nádobě: v pevné látce, v kapalině a v plynu.',
		rezim: 'teplo', posuvnik: 'Dodané teplo', krivky: { krystal: 'prehledKrystal', amorf: 'prehledAmorf' }, vyska: 9,
		prepinace: [{ latka: 'krystal', text: 'Krystalická látka' }, { latka: 'amorf', text: 'Amorfní látka' }],
		poznamky: { krystal: 'Pevná krystalická látka má částice uspořádané pravidelně.', amorf: 'Pevná amorfní látka má částice uspořádané nepravidelně. Při zahřátí postupně měkne.' },
		dily: [
			dil('castice', 'Ve všech třech skupenstvích jsou stejné a je jich stále stejně. Mění se jen to, jak se pohybují.'),
			obarvena,
			dil('vazby', 'Tyčky ukazují, které částice drží velké síly na stálých místech. Ve skutečnosti tam žádné tyčky nejsou.', { nazev: 'Spojnice částic' }),
			dil('nadoba', 'Plyn se rozpíná, a proto tu nádobu zvětší. Vyplní ji vždy celou.', { pohyb: 'plyn ji zvětší' }),
		],
		kroky: [
			krok('Pevná látka', 'Částice jsou blízko sebe a působí na sebe velkými silami. Kmitají kolem svých stálých poloh, proto má těleso stálý tvar.', { latka: 'krystal', od: 0, do: 0.16, trvani: 6 }),
			krok('Tání', 'Částice jsou rychlejší a postupně se uvolňují ze svých míst. Pevná látka se mění na kapalnou.', { latka: 'krystal', od: 0.16, do: 0.4, trvani: 9 }),
			krok('Kapalina', 'Částice jsou pořád blízko sebe, ale mění své polohy a kloužou po sobě. Kapalina proto teče a nemá stálý tvar.', { latka: 'krystal', od: 0.4, do: 0.56, trvani: 6 }),
			krok('Var', 'Velmi rychlé částice mají dost energie, aby se uvolnily z přitažlivých sil. Kapalina se mění na plyn.', { latka: 'krystal', od: 0.56, do: 0.86, trvani: 10 }),
			krok('Plyn', 'Částice jsou velmi daleko od sebe a pohybují se zcela volně. Plyn se rozpíná a vyplní celou nádobu.', { latka: 'krystal', od: 0.86, do: 1, trvani: 6 }),
		],
	},
	// 8. ročník, Tání
	tani: {
		nadpis: 'Tání očima částic',
		uvod: 'Posuvníkem dodávej teplo a sleduj částice i teplotu.',
		zjednoduseni: zaklad + ' Skutečný led má částice uspořádané do šestiúhelníků, tady je mřížka jednodušší.',
		popisObrazu: 'Trojrozměrný model částic ledu, který taje na vodu. Pod ním je graf teploty.',
		rezim: 'teplo', posuvnik: 'Dodané teplo', cisla: true, krivky: { krystal: 'voda', amorf: 'parafin' }, vyska: 7.2,
		prepinace: [{ latka: 'krystal', text: 'Led' }, { latka: 'amorf', text: 'Parafín' }],
		poznamky: { krystal: 'Led je krystalická látka: taje při jedné teplotě.', amorf: 'Parafín je amorfní látka: taje v rozmezí teplot.' },
		dily: [
			dil('castice', 'V ledu i ve vodě jsou to stejné částice a je jich stále stejně. Při tání se uvolňují z vazeb.'),
			obarvena,
			dil('vazby', 'Drží částice na jejich místech. Teplo dodané při tání se spotřebuje na uvolnění z vazeb. Tyčky jsou jen pomůcka.'),
			dil('nadoba', 'Během tání je v ní směs vody a zmenšujícího se ledu.'),
		],
		kroky: [
			krok('Led se ohřívá', 'Teplota ledu stoupá z −20 °C na 0 °C. Částice kmitají rychleji, ale zůstávají na svých místech.', { latka: 'krystal', od: 0, do: 0.2, trvani: 7 }),
			krok('Led taje', 'Částice se uvolňují z vazeb. Teplo se spotřebuje na to, a proto teplota stojí na 0 °C, dokud neroztaje všechen led.', { latka: 'krystal', od: 0.2, do: 0.7, trvani: 14 }),
			krok('Voda se ohřívá', 'Všechen led roztál, a tak teplota vody znovu stoupá. Částice vody se pohybují stále rychleji.', { latka: 'krystal', od: 0.7, do: 1, trvani: 8 }),
			krok('Parafín taje', 'Parafín je amorfní. Postupně měkne od 34 °C do 56 °C a teplota přitom stále roste.', { latka: 'amorf', od: 0.12, do: 0.85, trvani: 14 }),
		],
	},
	// 8. ročník, Tuhnutí
	tuhnuti: {
		nadpis: 'Tuhnutí očima částic',
		uvod: 'Posuvníkem odebírej teplo a sleduj částice, teplotu i výšku hladiny.',
		zjednoduseni: zaklad + ' Skutečný led má částice uspořádané do šestiúhelníků, tady je mřížka jednodušší. Rozdíl objemů ledu a vody je zvětšený, aby byl vidět. Smítko prachu je ve skutečnosti mnohem větší než částice.',
		popisObrazu: 'Trojrozměrný model částic vody, která mrzne na led. Pod ním je graf teploty.',
		rezim: 'teplo', posuvnik: 'Odebrané teplo', obracene: true, cisla: true, krivky: { krystal: 'voda', amorf: 'parafin' }, vyska: 7.2, cara: { krystal: 4.9, amorf: 5.1 }, jadro: true, hladina: { stena: 2, tiha: 3.5, prumer: 0.97, podil: 0.77, pritaz: 0.9, smrsteni: 0.06 }, // čára = změřená výška kapaliny před tuhnutím (testy/hladina.mjs)
		prepinace: [{ latka: 'krystal', text: 'Voda' }, { latka: 'amorf', text: 'Parafín' }],
		poznamky: { krystal: 'Voda je výjimka: při zmrznutí svůj objem zvětšuje.', amorf: 'Parafín při tuhnutí svůj objem zmenšuje, tak jako většina látek.' },
		dily: [
			dil('castice', 'Ve vodě i v ledu jsou to stejné částice a je jich stále stejně. Při tuhnutí se uspořádají pravidelně.'),
			dil('sledovana', 'Tuhnutí začíná vždy od pevného jádra. Tady je jím smítko prachu, led roste kolem něj.', { nazev: 'Pevné jádro', pohyb: 'smítko prachu', barva: '#7a4a21' }),
			dil('vazby', 'Částice zpomalují a díky přitažlivým silám vytvářejí pevné vazby. Tyčky jsou jen pomůcka, ve skutečnosti tam nejsou.'),
			dil('cara', 'Ukazuje, kam sahala kapalina před tuhnutím. Led vyroste nad čáru, pevný parafín klesne pod ni.', { id: 'cara', nazev: 'Čára hladiny', pohyb: 'stojí', barva: '#e03131' }),
			dil('nadoba', 'Teplo přes ni odchází do okolí.'),
		],
		kroky: [
			krok('Voda se ochlazuje', 'Teplota vody klesá z 20 °C na 0 °C. Částice zpomalují, ale pořád po sobě kloužou.', { latka: 'krystal', od: 1, do: 0.7, trvani: 7 }),
			krok('Voda mrzne', 'Od pevného jádra roste led a částice se řadí pravidelně. Teplo odchází do okolí a teplota stojí na 0 °C.', { latka: 'krystal', od: 0.7, do: 0.2, trvani: 15 }),
			krok('Led se ochlazuje', 'Všechna voda zmrzla, a tak teplota ledu klesá pod nulu. Led sahá nad čáru, protože má větší objem než voda.', { latka: 'krystal', od: 0.2, do: 0, trvani: 7 }),
			krok('Parafín tuhne', 'Parafín tuhne postupně od 56 °C do 34 °C a teplota stále klesá. Jeho objem se zmenší, proto klesne pod čáru.', { latka: 'amorf', od: 0.85, do: 0, trvani: 15 }),
		],
	},
	// 8. ročník, Vnitřní energie tělesa
	'vnitrni-energie': {
		nadpis: 'Vnitřní energie očima částic',
		uvod: 'Těleso je tu krabice s plynem. Zahřej ji, přidej částice, nebo ji rozjeď.',
		zjednoduseni: zaklad + ' Energie je tu jen v dílcích.',
		popisObrazu: 'Trojrozměrný model krabice s částicemi plynu. Pod ním jsou sloupce teploty a vnitřní energie.',
		rezim: 'energie', posuvnik: 'Nastav teplotu', vyzva: ['Vyzkoušej to', 'Změň teplotu, přidej částice, nebo těleso rozjeď. Sleduj sloupec vnitřní energie.'],
		prepinace: [{ vic: true, text: 'Víc částic' }, { jede: true, text: 'Těleso jede' }],
		dily: [
			dil('castice', 'Každá částice se neustále pohybuje, a proto má pohybovou energii.'),
			obarvena,
			dil('nadoba', 'Vnitřní energie je součet energií všech částic uvnitř. Jízda ani poloha tělesa ji nemění.', { nazev: 'Těleso', pohyb: 'stojí, nebo jede' }),
		],
		kroky: [
			krok('Těleso v klidu', 'Částice se neustále a neuspořádaně pohybují. Součet energií všech částic je vnitřní energie tělesa.', { kT: 0.6 }),
			krok('Zahřátí', 'Teplota je vyšší, částice se pohybují rychleji a vnitřní energie se zvětší.', { kT: 1.4 }),
			krok('Přidání částic', 'Částic je víc, třeba jako po dofouknutí pneumatiky. Teplota je stejná jako na začátku, ale vnitřní energie se zvětší.', { kT: 0.6, vic: true }),
			krok('Těleso jede', 'Celé těleso jede, ale částice uvnitř se pohybují pořád stejně rychle. Vnitřní energie se jízdou nemění.', { kT: 0.6, jede: true }),
		],
	},
	// 6. ročník, Částicové složení látek, Brownův pohyb, difuze
	difuze: {
		nadpis: 'Difuze a Brownův pohyb ve 3D',
		uvod: 'Vytáhni přepážku a sleduj, jak se částice samy promíchají.',
		zjednoduseni: zaklad + ' Pylové zrnko je ve skutečnosti proti částicím vody mnohem větší.',
		popisObrazu: 'Trojrozměrný model nádoby s částicemi vody a inkoustu, které se samy promíchávají.',
		rezim: 'smes', posuvnik: 'Teplota', vyzva: ['Vyzkoušej to', 'Vytáhni přepážku, změň teplotu, nebo přidej do vody pylové zrnko.'],
		prepinace: [{ prepazka: true, text: 'Přepážka' }, { zrnko: true, text: 'Pylové zrnko' }],
		dily: [
			dil('castice', 'Neustále se neuspořádaně pohybují. Čím je voda teplejší, tím jsou rychlejší.', { nazev: 'Částice vody' }),
			dil('druhe', 'Samy pronikají mezi částice vody, až se s nimi rovnoměrně promíchají.', { id: 'druhe', nazev: 'Částice inkoustu', pohyb: 'stále se pohybují', barva: '#9c4fd6' }),
			dil('sledovana', 'Samo by se nehýbalo. Strkají do něj částice vody ze všech stran, a proto se pohybuje chaoticky.', { nazev: 'Pylové zrnko', pohyb: 'strkají do něj částice', barva: '#f2c230' }),
			dil('prepazka', 'Odděluje vodu a inkoust. Když ji vytáhneš, začne difuze.', { id: 'prepazka', nazev: 'Přepážka', pohyb: 'jde vytáhnout', barva: '#868e96' }),
			dil('nadoba', 'Je plná částic. Nikdo v ní nemíchá.'),
		],
		kroky: [
			krok('Dvě látky', 'Vlevo jsou částice vody, vpravo částice inkoustu. Neustále se pohybují, ale přepážka je odděluje.', { kT: 0.7, prepazka: true }),
			krok('Difuze', 'Přepážka je pryč. Nikdo nemíchá, a přesto se částice samy promíchají.', { kT: 0.7 }),
			krok('Teplejší voda', 'Při vyšší teplotě jsou částice rychlejší, a proto se promíchají dřív.', { kT: 2, znovu: true }),
			krok('Brownův pohyb', 'Částice vody vrážejí do pylového zrnka ze všech stran. Zrnko se proto pohybuje chaoticky, červená čára ukazuje jeho cestu.', { kT: 1.2, zrnko: true }),
		],
	},
	// 6. ročník, Skupenství látek a jejich vlastnosti
	'skupenstvi-6': {
		nadpis: 'Tři skupenství ve 3D',
		uvod: 'Vyber skupenství a zvětši nádobu. Sleduj, co se stane s tvarem.',
		zjednoduseni: zaklad + ' V plynu jsou částice ve skutečnosti ještě mnohem dál od sebe.',
		popisObrazu: 'Trojrozměrný model částic látky v nádobě: pevná látka, kapalina, nebo plyn.',
		rezim: 'skupenstvi', krivky: { krystal: 'prehledKrystal' }, vyska: 9, vyzva: ['Vyzkoušej to', 'Vyber skupenství dole v krocích a potom zvětši nádobu.'],
		prepinace: [{ vetsi: true, text: 'Větší nádoba' }],
		dily: [
			dil('castice', 'Látka je pořád stejná. V každém skupenství se liší jen uspořádání a pohyb částic.'),
			obarvena,
			dil('vazby', 'Tyčky ukazují, které částice zůstávají na svých místech. Ve skutečnosti tam žádné tyčky nejsou.', { nazev: 'Spojnice částic' }),
			dil('nadoba', 'Kapalina se přizpůsobí jejímu tvaru a plyn ji celou vyplní. Pevná látka si nechá svůj tvar.', { pohyb: 'jde zvětšit' }),
		],
		kroky: [
			krok('Pevná látka', 'Částice jsou blízko u sebe a jen kmitají kolem pevných poloh. Ve větší nádobě si těleso nechá tvar i objem.', { latka: 'krystal', stala: 0.05, sirky: [5.565, 11] }),
			krok('Kapalina', 'Částice jsou blízko u sebe, ale kloužou po sobě. Ve větší nádobě se kapalina rozlije, objem má pořád stejný.', { latka: 'krystal', stala: 0.48, sirky: [5.565, 11] }),
			krok('Plyn', 'Částice jsou daleko od sebe a pohybují se volně. Plyn vyplní i větší nádobu.', { latka: 'krystal', stala: 1, sirky: [14, 21] }),
		],
	},
};

export function popisPro(nastaveni = 'prehled') {
	const p = NASTAVENI[nastaveni]; if (!p) throw new Error('Neznámé nastavení částic: ' + nastaveni);
	return { id: 'castice' + (nastaveni === 'prehled' ? '' : '--' + nastaveni), nastaveni, bez: ['rez', 'rozlozeni'], samoSpustit: true, // částice se nikdy nezastaví
		 nazevDilu: 'Co v modelu vidíš', vyzva: ['Vyzkoušej to', 'Posouvej posuvníkem, nebo pusť kroky. Klepnutím do modelu zjistíš, co v něm je.'], pohled: { slozeny: [-27, 15], rozlozeny: [-27, 15] }, ...p, nahrada: () => nahrada(nastaveni) };
}
export const popis = popisPro('prehled');
