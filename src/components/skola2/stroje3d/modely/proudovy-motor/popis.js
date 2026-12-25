// Proudový motor: všechny texty, rozložení dílů a kroky. Bez three.js, aby šly použít i při sestavení stránky.
import { nahrada } from './nahrada.js';

export const popis = {
	id: 'proudovy-motor',
	nadpis: 'Proudový motor ve 3D',
	uvod: 'Otáčej motorem, rozlož ho a klepni na díl. Uvidíš, co se uvnitř točí a co stojí.',
	zjednoduseni: 'Model ukazuje dvouproudový motor, jaký má většina dopravních letadel: většina vzduchu v něm spalovací komoru jen obchází. Model je zjednodušený: skutečný motor má víc dílů a lopatek a točí se mnohem rychleji.',
	popisObrazu: 'Trojrozměrný model proudového motoru. Vzduch vstupuje vlevo, horké plyny vystupují vpravo.',
	proud: 'Proud vzduchu',
	proudJde: (s) => s.rozlozeni < 0.02 && (s.vykon > 0.02 || s.krok >= 0), // kdy je v modelu proud vidět
	// rozlozeni = posun [x, y, z] při úplném rozložení; odkryj = které díly zprůhlednit, aby byl vybraný díl vidět
	// do 999 px: posuvník rozložení hned pod obrazem, aby byl při tažení vidět model; pod ním karta a teprve potom ostatní tlačítka
	panel: '<style>@media(max-width:999px){[data-m3=proudovy-motor] .m3-hlavni{display:flex;flex-wrap:wrap;column-gap:.5rem}[data-m3=proudovy-motor] .m3-hlavni>*{flex:0 0 100%;min-width:0;box-sizing:border-box}[data-m3=proudovy-motor] .m3-varianta{order:-3}[data-m3=proudovy-motor] .m3-scena{order:-2;flex-basis:calc(100% - 6px);box-sizing:content-box}[data-m3=proudovy-motor] .m3-ovladani{display:contents}[data-m3=proudovy-motor] .m3-posuv{flex:0 0 100%;order:-1}}@media(max-width:640px){[data-m3=proudovy-motor] .m3-scena{flex-basis:calc(100vw - 16px);box-sizing:border-box}[data-m3=proudovy-motor] .m3-ovladani>*{order:3}[data-m3=proudovy-motor] .m3-posuv{order:-1}}@media(max-width:340px){[data-m3=proudovy-motor] .m3-posuv{gap:.3rem}[data-m3=proudovy-motor] .m3-posuv button{padding:.3rem .2rem}[data-m3=proudovy-motor] .m3-dily{grid-template-columns:1fr}}</style>',
	dily: [
		{ id: 'plast', nazev: 'Plášť', pohyb: 'stojí', barva: '#dfe5ea', rozlozeni: [-10.0, 0, 0], stitek: 'nahore',
			veta: 'Vnější obal vede vzduch do motoru a chrání díly uvnitř.' },
		{ id: 'dmychadlo', nazev: 'Dmychadlo', pohyb: 'točí se', barva: '#6f8296', rozlozeni: [-5.35, 0, 0], stitek: 'dole', odkryj: ['plast'],
			veta: 'Velké lopatky vpředu nasávají vzduch a ženou ho dozadu.' },
		{ id: 'kompresor', nazev: 'Kompresor', pohyb: 'točí se', barva: '#4c8fd0', rozlozeni: [-4.0, 0, 0], stitek: 'nahore', odkryj: ['plast', 'skrin'],
			veta: 'Řady otáčivých lopatek ženou vzduch dozadu a stlačují ho.' },
		{ id: 'komora', nazev: 'Spalovací komora', pohyb: 'stojí', barva: '#d9813f', rozlozeni: [2.75, 0, 0], stitek: 'dole', odkryj: ['plast', 'skrin'],
			veta: 'Stlačený vzduch se tu smísí s palivem a směs hoří.' },
		{ id: 'turbina', nazev: 'Turbína', pohyb: 'točí se', barva: '#9a7fe0', rozlozeni: [3.75, 0, 0], stitek: 'nahore', odkryj: ['plast', 'skrin'],
			veta: 'Roztočí ji horké plyny a ona přes hřídel pohání kompresor i dmychadlo.' },
		{ id: 'tryska', nazev: 'Tryska', pohyb: 'stojí', barva: '#8a7468', rozlozeni: [5.0, 0, 0], stitek: 'dole',
			veta: 'Horké plyny tudy vyletí vysokou rychlostí dozadu.' },
		{ id: 'hridel', nazev: 'Hřídel', pohyb: 'točí se', barva: '#a9b0b7', rozlozeni: [0, 0, 0], stitek: 'dole', stitekPosun: [-2.7, -0.75, 0],
			odkryj: ['plast', 'skrin', 'dmychadlo', 'kompresor', 'komora', 'turbina', 'tryska'], odkryjVRezu: ['dmychadlo', 'kompresor', 'komora', 'turbina', 'tryska'],
			veta: 'Spojuje turbínu s kompresorem a dmychadlem, proto se všechny tyto díly točí společně.' },
		{ id: 'skrin', nazev: 'Vnitřní skříň', pohyb: 'stojí', barva: '#b7c6bd', rozlozeni: [0, 0, 0], stitek: 'nahore', odkryj: ['plast'],
			veta: 'Obaluje střed motoru a odděluje ho od studeného proudu vzduchu.' },
	],
	kroky: [
		{ nazev: 'Nasaje', dily: ['dmychadlo'], veta: 'Dmychadlo nasaje vzduch. Většina obteče střed motoru jako studený proud, zbytek jde do kompresoru.' },
		{ nazev: 'Stlačí', dily: ['kompresor'], veta: 'Kompresor žene vzduch dál do motoru. Každá další řada lopatek ho stlačí o něco víc.' },
		{ nazev: 'Spálí', dily: ['komora'], veta: 'Ve spalovací komoře se vzduch smísí s palivem a směs hoří. Vzniknou horké plyny.' },
		{ nazev: 'Roztočí turbínu', dily: ['turbina', 'hridel'], odkryj: ['komora'], veta: 'Horké plyny roztočí turbínu. Ta přes hřídel pohání kompresor i dmychadlo.' },
		{ nazev: 'Vyfoukne', dily: ['tryska'], zaber: [[-4, -3.5, 0], [4.6, 2.45, 0]], veta: 'Horké plyny z trysky i studený proud vzduchu letí dozadu (akce). Stejně velká síla tlačí motor dopředu (reakce).' },
	],
	pohled: { slozeny: [-38, 16], rez: [-26, 13], rozlozeny: [-14, 8] }, // [natočení, výška] ve stupních
	nahrada,
};
