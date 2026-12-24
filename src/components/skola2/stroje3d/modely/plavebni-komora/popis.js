// Plavební komora a spojené nádoby: texty a kroky. Bez three.js.
// Texty vycházejí jen z výkladu stránky Hydrostatický tlak, 7. ročník (oddíly Spojené nádoby a Využití v praxi).
import { nahrada } from './nahrada.js';

const K = ['komora'], N = ['nadoby'];
const dil = (id, nazev, pohyb, barva, varianty, veta) => ({ id, nazev, pohyb, barva, varianty, veta, rozlozeni: [0, 0, 0], stitek: 'nahore' });
const krok = (varianta, nazev, dily, faze, stoj, trvani, veta) => ({ varianta, nazev, dily, faze, stoj, trvani, rez: false, veta });

export const popis = {
	id: 'plavebni-komora',
	nadpis: 'Plavební komora a spojené nádoby ve 3D',
	uvod: 'Sleduj, jak loď překoná výškový rozdíl hladin. Pak přepni na spojené nádoby a uvidíš, proč to funguje.',
	zjednoduseni: 'Model je zjednodušený: přední stěna komory chybí, aby bylo vidět dovnitř, a voda přitéká rychleji než ve skutečnosti. Šipky ukazují, kudy a kterým směrem voda teče. Když loď odpluje, voda z komory odteče do nižší části řeky a komora je připravená pro další loď, která jede nahoru. U spojených nádob je jedna nádoba na hadici, aby se dala zvednout.',
	popisObrazu: 'Trojrozměrný model plavební komory s lodí. Dá se přepnout na spojené nádoby různých tvarů.',
	nazevVariant: 'Co chceš vidět',
	varianty: [{ id: 'komora', nazev: 'Plavební komora' }, { id: 'nadoby', nazev: 'Spojené nádoby' }],
	vychoziVarianta: 'komora',
	bez: ['rez', 'rozlozeni'],
	chodRusiKrok: true, lupaDole: true,
	// telefon: sedm kroků a „Další“ se vejdou do jednoho řádku
	panel: '<style>@media(max-width:640px){[data-m3=plavebni-komora] .m3-postup ol{flex-basis:236px}}</style>',
	nazevDilu: 'Co v modelu vidíš',
	dily: [
		dil('lod', 'Loď', 'pluje', '#f03e3e', K, 'Plave na hladině. Když hladina v komoře stoupá, loď stoupá s ní.'),
		dil('dolni', 'Dolní vrata', 'otevírají se', '#5c940d', K, 'Oddělují komoru od nižší části řeky. Když loď vpluje, zavřou se za ní.'),
		dil('horni', 'Horní vrata', 'otevírají se', '#7950a8', K, 'Oddělují komoru od vyšší části řeky. Otevřou se, až když je na obou stranách hladina stejně vysoko.'),
		dil('komora', 'Komora', 'stojí', '#b8b4a8', K, 'Prostor pro loď mezi dvojími vraty. Hladina se v něm může měnit.'),
		dil('voda', 'Voda v komoře', 'stoupá a klesá', '#4dabf7', K, 'Přitéká samospádem z vyšší části řeky, podle zákona spojených nádob.'),
		dil('nizsi', 'Nižší část řeky', 'hladina stojí', '#5fb0ea', K, 'Odtud loď připlouvá. Hladina je tu níž.'),
		dil('vyssi', 'Vyšší část řeky', 'hladina stojí', '#3b7dc4', K, 'Sem loď vypluje. Hladina je tu výš.'),
		dil('propojeni', 'Propojení u dna', 'teče jím voda', '#1864ab', K, 'Když se otevře, voda může přetékat a z komory a řeky jsou spojené nádoby.'),
		dil('zvedana', 'Zvedaná nádoba', 'zvedá se', '#e8590c', N, 'Je připojená hadicí. Když ji zvedneme, zvedne se v ní i hladina.'),
		dil('nadoby', 'Nádoby různých tvarů', 'stojí', '#868e96', N, 'Jedna je úzká, druhá se nahoru rozšiřuje, třetí je šikmá a čtvrtá baňatá.'),
		dil('trubice', 'Trubice u dna', 'teče jí voda', '#74c0fc', N, 'Spojuje nádoby u dna, takže se voda může mezi nimi přelévat.'),
		dil('hladina', 'Voda v nádobách', 'přelévá se', '#339af0', N, 'Její hladina je vodorovná a po ustálení je ve všech nádobách ve stejné výšce.'),
	],
	kroky: [
		krok('komora', 'Loď vpluje', ['lod'], [0, 0.15], 0.14, 5, 'Loď jede po řece nahoru. Dolní vrata jsou otevřená, horní jsou zavřená. Loď vpluje do komory.'),
		krok('komora', 'Vrata se zavřou', ['dolni'], [0.15, 0.22], 0.21, 3, 'Dolní vrata se za lodí zavřou. V komoře je hladina zatím níž než za horními vraty.'),
		krok('komora', 'Voda přitéká', ['voda', 'propojeni'], [0.22, 0.43], 0.42, 8, 'Do komory teče voda z vyšší části řeky. Teče sama, bez čerpadla. Hladina stoupá a zvedá loď.'),
		krok('komora', 'Stejné hladiny', ['horni'], [0.43, 0.5], 0.495, 3.5, 'Hladina v komoře se vyrovnala s vyšší částí řeky. Teprve teď se otevřou horní vrata.'),
		krok('komora', 'Loď vypluje', ['lod'], [0.5, 0.65], 0.63, 5, 'Loď vypluje do vyšší části řeky. Výškový rozdíl hladin překonala.'),
		krok('nadoby', 'Různé tvary', ['hladina'], [0, 0.05], 0.045, 1, 'Nádoby jsou propojené u dna. Mají různé tvary, a přesto je hladina ve všech stejně vysoko.'),
		krok('nadoby', 'Zvedneme nádobu', ['zvedana', 'trubice'], [0.05, 0.54], 0.49, 9, 'Ve zvednuté nádobě je hladina výš, a tak z ní voda teče do ostatních. Přestane, až jsou hladiny zase stejně vysoko.'),
	],
	pohled: { slozeny: [-17, 24], rozlozeny: [-17, 24] },
	nahrada,
};
export const POHLED_NADOB = { slozeny: [-12, 11], rozlozeny: [-12, 11] };
