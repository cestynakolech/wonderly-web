// Parní stroj a parní turbína: všechny texty, díly a kroky. Bez three.js, aby šly použít i při sestavení stránky.
import { nahrada } from './nahrada.js';

const S = ['stroj'], T = ['turbina'];
// kam díl odjede při rozložení: na ose zůstane to, co na ní pracuje, ostatní se zvedne nad své místo
const POSUN = {
	valec: [0, 0, 0], privod: [0, 2.5, 0], soupatko: [3.1, 2, 0], pist: [3.6, 0, 0], klika: [6.4, 0, 0], setrvacnik: [6.2, 3.7, 0],
	lopatky: [-4.3, 0, 0], hridel: [0.6, 0, 0], generator: [1.5, 0, 0], trysky: [-3.9, 3.9, 0], plast: [0.5, 4.1, 0],
}, DOLE = ['valec', 'pist', 'klika', 'lopatky', 'hridel', 'generator'];
const dil = (id, nazev, pohyb, barva, varianty, veta, odkryj) => ({ id, nazev, pohyb, barva, varianty, veta, rozlozeni: POSUN[id], stitek: DOLE.includes(id) ? 'dole' : 'nahore', ...(id === 'setrvacnik' && { stitekPosun: [-2.4, -0.75, 0] }), odkryj }); // nad kolem jsou tlačítka lupy

export const popis = {
	id: 'parni-stroj',
	nadpis: 'Parní stroj a parní turbína ve 3D',
	uvod: 'Sleduj, kudy jde pára a co roztáčí. Nejdřív v parním stroji s pístem, potom v parní turbíně.',
	zjednoduseni: 'Oranžové kuličky jsou horká pára, šedomodré použitá pára. Velká oranžová šipka ukazuje, kam pára tlačí píst. Model je zjednodušený: kotel v něm chybí a stroj s turbínou nejsou ve stejném měřítku. Trysky tu tvoří řady lopatek, které stojí. Skutečná turbína má mnohem víc lopatek a točí se mnohem rychleji.',
	popisObrazu: 'Trojrozměrný model parního stroje v řezu: válec s pístem, nad ním šoupátko, vpravo klika a setrvačník. Dá se přepnout na parní turbínu s generátorem.',
	proud: 'Pára', proudJde: (s) => s.rozlozeni < 0.02, // v rozloženém stroji pára neproudí
	rezNaZacatku: true,
	chodRusiKrok: true,
	// do 999 px: posuvník rozložení hned pod obrazem, aby byl při tažení vidět model; Spustit, Řez, Pára a rychlost zůstanou za ním
	panel: `<style>@media(max-width:999px){[data-m3=parni-stroj] .m3-hlavni{grid-template-columns:auto auto auto minmax(0,1fr)}[data-m3=parni-stroj] .m3-hlavni>*{grid-column:1/-1}[data-m3=parni-stroj] .m3-varianta{order:-3}[data-m3=parni-stroj] .m3-scena{order:-2}[data-m3=parni-stroj] .m3-ovladani{display:contents}[data-m3=parni-stroj] .m3-posuv{grid-column:1/-1;order:-1}[data-m3=parni-stroj] .m3-rychlost{grid-column:1/-1}[data-m3=parni-stroj] .m3-ovladani>button{justify-self:start}}
@media(max-width:640px){[data-m3=parni-stroj] .m3-ovladani>button,[data-m3=parni-stroj] .m3-rychlost{order:3}}</style>`,
	nazevVariant: 'Co chceš vidět',
	varianty: [{ id: 'stroj', nazev: 'Parní stroj' }, { id: 'turbina', nazev: 'Parní turbína' }],
	vychoziVarianta: 'stroj',
	rychlosti: [{ nazev: 'Pomalu', nasobek: 0.4 }, { nazev: 'Středně', nasobek: 1, vychozi: true }, { nazev: 'Rychle', nasobek: 2.5 }],
	dily: [
		dil('privod', 'Přívod páry', 'stojí', '#d98c5f', S, 'Trubkou sem přichází horká pára z kotle.'),
		dil('soupatko', 'Šoupátko', 'jezdí tam a zpět', '#4c8fd0', S, 'Střídavě pouští páru před píst a za píst. Druhou stranu zároveň spojí s výfukem. Pohání ho sám stroj.', ['privod', 'valec']),
		dil('valec', 'Válec', 'stojí', '#c3ccd3', S, 'Uvnitř jezdí píst. Na obou koncích má otvor, kterým pára přichází i odchází.'),
		dil('pist', 'Píst', 'jezdí tam a zpět', '#e0b354', S, 'Pára ho tlačí střídavě z obou stran. Tyč vede jeho pohyb ven z válce.', ['valec']),
		dil('klika', 'Klika a ojnice', 'ojnice se kývá, klika se točí', '#9a7fe0', S, 'Mění přímočarý pohyb pístu na kruhový pohyb kola.'),
		dil('setrvacnik', 'Setrvačník', 'točí se', '#5f9e6e', S, 'Těžké kolo, které se točí setrvačností dál. Díky němu má stroj plynulý chod.'),
		dil('plast', 'Plášť', 'stojí', '#c3ccd3', T, 'Uzavírá páru, takže musí projít mezi lopatkami.'),
		dil('trysky', 'Trysky', 'stojí', '#4c8fd0', T, 'Namíří páru šikmo na lopatky.', ['plast']),
		dil('lopatky', 'Lopatky', 'točí se', '#e0b354', T, 'Pára se o ně opírá a roztáčí je.', ['plast']),
		dil('hridel', 'Hřídel', 'točí se', '#9a7fe0', T, 'Nese lopatky a otáčí generátorem.', ['plast']),
		dil('generator', 'Generátor', 'uvnitř se točí', '#5f9e6e', T, 'Turbína ho pohání v tepelné elektrárně. Je to zdroj elektrického napětí.'),
	],
	// stoj = kde se krok zastaví; krok bez fáze nechá stroj běžet
	kroky: [
		{ varianta: 'stroj', nazev: 'Pára tlačí zleva', dily: ['soupatko', 'pist'], faze: [0, 0.44], stoj: 0.24, trvani: 3,
			veta: 'Šoupátko pustí horkou páru vlevo od pístu a pára tlačí píst doprava. Použitá pára z druhé strany odchází ven.' },
		{ varianta: 'stroj', nazev: 'Píst na kraji', dily: ['setrvacnik', 'soupatko'], faze: [0.44, 0.56], stoj: 0.5, trvani: 1.8,
			veta: 'Píst je úplně vpravo a šoupátko přepíná páru na druhou stranu. Setrvačník se točí dál, a tak se stroj nezastaví.' },
		{ varianta: 'stroj', nazev: 'Pára tlačí zprava', dily: ['soupatko', 'pist'], faze: [0.56, 1], stoj: 0.74, trvani: 3,
			veta: 'Teď jde horká pára vpravo od pístu a tlačí ho zpátky doleva. Pára tak pracuje při pohybu tam i zpět.' },
		{ varianta: 'stroj', nazev: 'Klika a ojnice', dily: ['klika', 'pist'],
			veta: 'Píst jezdí jen tam a zpět. Ojnice a klika jeho pohyb změní na otáčení kola.' },
		{ varianta: 'turbina', nazev: 'Pára a lopatky', dily: ['trysky', 'lopatky'],
			veta: 'Trysky namíří páru šikmo na lopatky a pára je roztáčí. Turbína se točí rovnou, píst ani kliku nepotřebuje.' },
		{ varianta: 'turbina', nazev: 'Pohon generátoru', dily: ['hridel', 'generator'],
			veta: 'Hřídel s lopatkami pohání generátor. Na pohyb se změní jen část energie páry, zbytek odejde jako teplo.' },
	],
	pohled: { slozeny: [-20, 14], rez: [-10, 9], rozlozeny: [-12, 9] },
	nahrada,
};
