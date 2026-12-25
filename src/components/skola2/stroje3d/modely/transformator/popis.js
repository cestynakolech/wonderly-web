// Transformátor: všechny texty, rozložení dílů a kroky. Bez three.js, aby šly použít i při sestavení stránky.
import { nahrada } from './nahrada.js';

const VSE = ['primarni', 'sekundarni', 'jadro', 'zdroj', 'zarovka'];
export const popis = {
	id: 'transformator',
	nadpis: 'Transformátor ve 3D',
	uvod: 'Zapni zdroj a sleduj obě cívky. Žluté šipky ukazují proud v drátu, modré šipky magnetické pole v jádře.',
	zjednoduseni: 'Model je zjednodušený. Jeden nakreslený závit je za 50 skutečných. Střídání i zapnutí a vypnutí baterky jsou hodně zpomalené, v síti proběhne střídání 50krát za sekundu. Při tak rychlém střídání žárovka svítí stále, proto svítí stále i tady. Pro každé napětí je v modelu jiná žárovka. Velikost šipek porovnávej jen v jedné cívce, ne mezi cívkami. Je to model na obrazovce: k zásuvce nikdy žádné cívky ani dráty nepřipojuj.',
	popisObrazu: 'Trojrozměrný model transformátoru. Na ocelovém jádře jsou dvě cívky, které se nedotýkají. Levá je připojená ke zdroji, pravá k žárovce.',
	proud: 'Pole a proud',
	textChodu: ['▶ Zapnout', '■ Vypnout'],
	// telefon: sedm kroků i „Další“ v jednom řádku, aby posuvník zůstal u modelu
	panel: '<style>@media (max-width:640px){[data-m3=transformator] .m3-postup{flex-wrap:nowrap}[data-m3=transformator] .m3-postup ol{flex-basis:0}[data-m3=transformator] .m3-postup>button{padding:.3rem .35rem;white-space:nowrap}}'
		// do 999 px: posuvník rozložení hned pod obrazem, aby byl při tažení vidět model; pod ním karta a teprve potom ostatní tlačítka
		+ '@media(max-width:999px){[data-m3=transformator] .m3-hlavni{display:flex;flex-wrap:wrap;column-gap:.5rem}[data-m3=transformator] .m3-hlavni>*{flex:0 0 100%;min-width:0;box-sizing:border-box}[data-m3=transformator] .m3-varianta{order:-3}[data-m3=transformator] .m3-scena{order:-2;flex-basis:calc(100% - 6px);box-sizing:content-box}[data-m3=transformator] .m3-ovladani{display:contents}[data-m3=transformator] .m3-posuv{flex:0 0 100%;order:-1}}@media(max-width:640px){[data-m3=transformator] .m3-scena{flex-basis:calc(100vw - 16px);box-sizing:border-box}[data-m3=transformator] .m3-ovladani>*{order:3}[data-m3=transformator] .m3-posuv{order:-1}}@media(max-width:340px){[data-m3=transformator] .m3-posuv{gap:.3rem}[data-m3=transformator] .m3-posuv button{padding:.3rem .2rem}[data-m3=transformator] .m3-dily{grid-template-columns:1fr}}</style>',
	chodRusiKrok: true,
	proudJde: (s) => s.rozlozeni < 0.02 && (s.vykon > 0 || s.bezi || s.krok >= 0),
	nazevVariant: 'Co připojíme',
	varianty: [
		{ id: 'dolu', nazev: 'Napětí dolů' },
		{ id: 'nahoru', nazev: 'Napětí nahoru', dily: {
			primarni: { veta: 'Vstupní cívka, je připojená ke zdroji. Má 100 závitů, v modelu jsou nakreslené 2.' },
			sekundarni: { veta: 'Výstupní cívka. Má 500 závitů, v modelu je jich 10. To je pětkrát víc než v primární cívce.' },
		} },
		{ id: 'baterka', nazev: 'Baterka', dily: {
			zdroj: { nazev: 'Baterka', pohyb: 'stejnosměrný proud', veta: 'Dává stejnosměrný proud. Ten je stálý, a proto transformátor s baterkou nefunguje.' },
			zarovka: { veta: 'Nesvítí. Jen při zapnutí a při vypnutí krátce blikne.' },
		} },
	],
	dily: [
		{ id: 'primarni', nazev: 'Primární cívka', pohyb: 'vstupní', barva: '#f08c4a', rozlozeni: [-0.15, 3.05, 0], stitek: 'nahore', stitekPosun: [-1.5, 0, 0],
			veta: 'Vstupní cívka, je připojená ke zdroji. Má 500 závitů, v modelu je jich 10.' },
		{ id: 'sekundarni', nazev: 'Sekundární cívka', pohyb: 'výstupní', barva: '#69b87a', rozlozeni: [0.15, 3.05, 0], stitek: 'nahore', stitekPosun: [1.5, 0, 0],
			veta: 'Výstupní cívka. Má 100 závitů, v modelu jsou 2. Primární cívky se nedotýká, spojuje je jen pole v jádře.' },
		{ id: 'jadro', nazev: 'Jádro', pohyb: 'přenáší pole', barva: '#aab4bd', rozlozeni: [0, 0, 0], stitek: 'nahore', stitekPosun: [-0.6, 0, 0], odkryj: ['primarni', 'sekundarni'],
			veta: 'Skládá se z tenkých ocelových plechů, které jsou navzájem izolované. Přenáší magnetické pole z jedné cívky do druhé.' },
		{ id: 'zdroj', nazev: 'Zdroj střídavého napětí', pohyb: 'střídavý proud', barva: '#9fb7e8', rozlozeni: [-0.9, 0, 0], stitek: 'dole',
			veta: 'Proud ze zdroje se pořád mění: teče chvíli jedním směrem a chvíli opačným.' },
		{ id: 'zarovka', nazev: 'Žárovka', pohyb: 'spotřebič', barva: '#ffe08a', rozlozeni: [0.9, 0, 0], stitek: 'dole',
			veta: 'Je připojená k sekundární cívce. Svítí, když se v sekundární cívce indukuje napětí.' },
	],
	kroky: [
		{ nazev: 'Proud budí pole', varianta: 'dolu', dily: ['primarni', 'jadro', 'zdroj'], rez: false, odkryj: [], faze: [0, 0.25], stoj: 0.2, trvani: 2.6,
			veta: 'Proud v primární cívce sílí. Cívka je elektromagnet a vytváří v jádře magnetické pole.' },
		{ nazev: 'Pole v jádře', varianta: 'dolu', dily: ['jadro', 'primarni', 'sekundarni'], rez: true, odkryj: [], faze: [0.2, 0.25], trvani: 1.2,
			veta: 'V řezu je vidět, že pole obíhá celým jádrem dokola. Prochází tak i sekundární cívkou.' },
		{ nazev: 'Změna dává napětí', varianta: 'dolu', dily: ['sekundarni', 'zarovka', 'jadro'], rez: false, odkryj: [], faze: [0.25, 0.5], stoj: 0.43, trvani: 2.6,
			veta: 'Pole slábne, tedy se mění. Proto se v sekundární cívce indukuje napětí a žárovkou teče proud.' },
		{ nazev: 'Pole se obrátí', varianta: 'dolu', dily: ['primarni', 'jadro', 'sekundarni'], rez: true, odkryj: [], faze: [0.5, 0.75], trvani: 2.6,
			veta: 'Proud ze zdroje teče opačně, a tak se obrátí i pole. Tohle se pořád opakuje.' },
		{ nazev: 'Napětí dolů', varianta: 'dolu', dily: VSE, rez: false, odkryj: [],
			veta: 'Sekundární cívka má pětkrát míň závitů: 100 místo 500. Napětí je také pětkrát menší: z 200 V je 40 V.' },
		{ nazev: 'Napětí nahoru', varianta: 'nahoru', dily: VSE, rez: false, odkryj: [],
			veta: 'Sekundární cívka má pětkrát víc závitů: 500 místo 100. Napětí je pětkrát větší: z 200 V je 1 000 V.' },
		{ nazev: 'Stálý proud nestačí', varianta: 'baterka', dily: VSE, rez: true, odkryj: [],
			veta: 'Proud z baterky je stálý. Pole v jádře zůstává, ale nemění se, a napětí je nula. Žárovka jen krátce blikla při zapnutí. Doma to nezkoušej, cívka by se mohla přehřát.' },
	],
	pohled: { slozeny: [-20, 14], rez: [-12, 12], rozlozeny: [-12, 8] }, // [natočení, výška] ve stupních
	nahrada,
};
