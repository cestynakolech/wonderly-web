// Stejnosměrný elektromotor: všechny texty, rozložení dílů a kroky. Bez three.js, aby šly použít i při sestavení stránky.
import { nahrada } from './nahrada.js';

// poloha cívky podle fáze: −50° + 360° × fáze; mrtvé polohy 90° a 270° jsou ve fázích 7/18 a 8/9
export const MRTVA = 7 / 18;
const ZABER = [[-2.7, -2.5, -1.2], [2.7, 2.5, 1.3]]; // místo pro šipky sil nad cívkou
export const popis = {
	id: 'elektromotor',
	nadpis: 'Stejnosměrný elektromotor ve 3D',
	uvod: 'Roztoč motor a sleduj proud a síly. Pak obrať proud a podívej se, co se změní.',
	zjednoduseni: 'Model je zjednodušený: chybí skříň a ložiska, která drží hřídel. Skutečný motor má často víc cívek a točí se mnohem rychleji.',
	popisObrazu: 'Trojrozměrný model stejnosměrného elektromotoru. Cívka na hřídeli se otáčí mezi pólem N vlevo a pólem S vpravo. Vpředu je komutátor s kartáčky a zdroj.',
	proud: 'Šipky',
	// do 999 px: posuvník rozložení hned pod obrazem, aby byl při tažení vidět model; pod ním karta a teprve potom ostatní tlačítka
	panel: '<style>@media(max-width:999px){[data-m3=elektromotor] .m3-hlavni{display:flex;flex-wrap:wrap;column-gap:.5rem}[data-m3=elektromotor] .m3-hlavni>*{flex:0 0 100%;min-width:0;box-sizing:border-box}[data-m3=elektromotor] .m3-varianta{order:-3}[data-m3=elektromotor] .m3-scena{order:-2;flex-basis:calc(100% - 6px);box-sizing:content-box}[data-m3=elektromotor] .m3-ovladani{display:contents}[data-m3=elektromotor] .m3-posuv{flex:0 0 100%;order:-1}}@media(max-width:640px){[data-m3=elektromotor] .m3-hlavni{column-gap:.3rem}[data-m3=elektromotor] .m3-scena{flex-basis:calc(100vw - 16px);box-sizing:border-box}[data-m3=elektromotor] .m3-ovladani>*{order:3}[data-m3=elektromotor] .m3-posuv{order:-1}}@media(max-width:340px){[data-m3=elektromotor] .m3-posuv{gap:.3rem}[data-m3=elektromotor] .m3-posuv button{padding:.3rem .2rem}[data-m3=elektromotor] .m3-dily{grid-template-columns:1fr}}</style>',
	dily: [
		{ id: 'stator', nazev: 'Stator', pohyb: 'stojí', barva: '#e8a0a0', rozlozeni: [0, 0, -7.4], stitek: 'nahore',
			veta: 'Pevná část motoru s magnetem. Indukční čáry míří od severního pólu N k jižnímu pólu S.' },
		{ id: 'civka', nazev: 'Cívka rotoru', pohyb: 'točí se', barva: '#e8a25a', rozlozeni: [0, 0, -1.2], stitek: 'dole',
			veta: 'Vodič navinutý na jádře z magneticky měkké oceli. Když jím teče proud, působí na něj v magnetickém poli síla.' },
		{ id: 'hridel', nazev: 'Hřídel', pohyb: 'točí se', barva: '#c5cbd1', rozlozeni: [0, 0, 3.2], stitek: 'nahore', odkryj: ['civka', 'komutator'],
			veta: 'Nese cívku i komutátor, proto se otáčejí společně.' },
		{ id: 'komutator', nazev: 'Komutátor', pohyb: 'točí se', barva: '#ffd43b', rozlozeni: [0, 0, 4.9], stitek: 'dole', odkryj: ['kartacky'],
			veta: 'Kovový prstenec rozdělený na dvě části. Po každé půlotáčce obrátí směr proudu v cívce.' },
		{ id: 'kartacky', nazev: 'Kartáčky', pohyb: 'stojí', barva: '#868e96', rozlozeni: [0, 0, 6.7], stitek: 'nahore', stitekPosun: [0, 0.55, 0],
			veta: 'Přiléhají ke komutátoru a přivádějí do něj proud. Každý je spojený s jinou svorkou zdroje.' },
		{ id: 'zdroj', nazev: 'Zdroj', pohyb: 'stojí', barva: '#8ce99a', rozlozeni: [0, -1.9, 5.4], stitek: 'dole',
			veta: 'Tužková baterie dává stejnosměrné napětí. Když ji otočíš, obrátí se směr proudu.' },
	],
	kroky: [
		{ nazev: 'Síly otáčejí', dily: ['civka'], odkryj: [], rez: false, zaber: ZABER, faze: [0, 0.2], trvani: 3,
			veta: 'V protilehlých stranách cívky teče proud opačně. Síly na ně proto míří opačně a cívka se otáčí.' },
		{ nazev: 'Mezera', dily: ['komutator', 'kartacky'], odkryj: [], rez: false, zaber: ZABER, faze: [0.2, MRTVA], stoj: MRTVA, trvani: 3.4,
			veta: 'Poloviny komutátoru se na chvíli odpojí od kartáčků. Proud neteče a rotor se točí dál setrvačností.' },
		{ nazev: 'Proud se obrátí', dily: ['komutator', 'kartacky'], odkryj: [], rez: false, zaber: ZABER, faze: [MRTVA, 0.7], trvani: 4,
			veta: 'Poloviny komutátoru si vyměnily kartáčky. Proud teče cívkou opačně, a proto ji síly otáčejí stále stejným směrem.' },
		{ nazev: 'A znovu', dily: ['civka', 'komutator', 'kartacky'], odkryj: [], rez: false, zaber: ZABER, faze: [0.7, 1], stoj: 1, trvani: 3.6,
			veta: 'Po další půlotáčce se proud v cívce znovu obrátí. Proto se motor točí pořád dál.' },
		{ nazev: 'Obrácený zdroj', dily: ['zdroj'], odkryj: [], rez: false, zaber: ZABER,
			veta: 'Baterie se otočila a proud teče opačně. Obrátily se i síly a motor se točí na druhou stranu.' },
	],
	pohled: { slozeny: [-13, 22], rez: [-22, 24], rozlozeny: [-66, 14] }, // [natočení, výška] ve stupních
	nahrada,
};
