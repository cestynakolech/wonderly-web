// Alternátor: všechny texty, rozložení dílů a kroky. Bez three.js, aby šly použít i při sestavení stránky.
import { nahrada } from './nahrada.js';

const CIVKY = ['civka1', 'civka2', 'civka3'];
export const popis = {
	id: 'alternator',
	nadpis: 'Alternátor ve 3D',
	uvod: 'Roztoč rotor a sleduj graf napětí. Tmavá šipka ukazuje magnetické pole v cívce, žluté šipky proud.',
	zjednoduseni: 'Ve výkladu se nejdřív otáčí smyčka mezi magnety. Tady je to obráceně: otáčí se magnet a cívky stojí. Model je zjednodušený: skutečný alternátor má skříň, víc závitů a točí se mnohem rychleji. Napětí měříme jen v dílcích. Aby cívkami tekl proud, musí být k jejich vývodům připojený spotřebič. Spotřebiče ani dráty tu nekreslíme.',
	popisObrazu: 'Trojrozměrný model alternátoru. Uprostřed se otáčí magnet, kolem něj stojí tři cívky.',
	proud: 'Pole a proud',
	dily: [
		{ id: 'stator', nazev: 'Stator', pohyb: 'stojí', barva: '#aab4bd', rozlozeni: [0, 0, 0], stitek: 'nahore',
			veta: 'Pevná část alternátoru. Drží cívky, ve kterých se indukuje napětí.' },
		{ id: 'civka1', nazev: 'Cívka 1', pohyb: 'stojí', barva: '#f08c4a', rozlozeni: [-3.95, 0, 0], stitek: 'nahore', odkryj: ['stator'],
			veta: 'Magnetické pole se v ní mění, a proto se v ní indukuje střídavé napětí. Ukazuje ho graf.' },
		{ id: 'civka2', nazev: 'Cívka 2', pohyb: 'stojí', barva: '#b197fc', rozlozeni: [-3.95, 0, 0], stitek: 'dole', odkryj: ['stator'],
			veta: 'Stojí o třetinu otáčky dál než cívka 1. Její napětí se proto o třetinu otáčky zpozdí.' },
		{ id: 'civka3', nazev: 'Cívka 3', pohyb: 'stojí', barva: '#69b87a', rozlozeni: [-7.3, 0, 0], stitek: 'dole', odkryj: ['stator'],
			veta: 'Stojí o třetinu otáčky dál než cívka 2. Její napětí se zpozdí o další třetinu otáčky.' },
		{ id: 'rotor', nazev: 'Rotor', pohyb: 'točí se', barva: '#ee6b6b', rozlozeni: [-12, 0, 0], stitek: 'nahore', odkryj: ['stator', ...CIVKY],
			veta: 'Silný magnet se severním pólem N a jižním pólem S. S ním se otáčí i jeho magnetické pole.' },
		{ id: 'klika', nazev: 'Klika', pohyb: 'točí se', barva: '#e9c46a', rozlozeni: [1.2, 0, 0], stitek: 'dole', odkryj: ['stator', ...CIVKY],
			veta: 'Klikou roztáčíš rotor. Alternátor mění pohybovou energii na elektrickou.' },
	],
	kroky: [
		{ nazev: 'Roste', dily: ['civka1', 'rotor'], odkryj: [], rez: false, faze: [0, 0.25], trvani: 3,
			veta: 'Pól N se vzdaluje od cívky 1. Po čtvrt otáčce se pole v cívce mění nejrychleji, a proto je napětí největší.' },
		{ nazev: 'Klesá', dily: ['civka1', 'rotor'], odkryj: [], rez: false, faze: [0.25, 0.5], trvani: 3,
			veta: 'K cívce 1 dojde pól S. Pole v cívce je nejsilnější, ale právě se nemění. Napětí je nula.' },
		{ nazev: 'Obrátí se', dily: ['civka1', 'rotor'], odkryj: [], rez: false, faze: [0.5, 0.75], trvani: 3,
			veta: 'Po půl otáčce se pole mění opačně. Napětí i proud mají opačný směr, graf jde pod osu.' },
		{ nazev: 'Vrátí se', dily: ['civka1', 'rotor'], odkryj: [], rez: false, faze: [0.75, 1], trvani: 3,
			veta: 'K cívce 1 se vrátí pól N a napětí je zase nula. Jedna otáčka nakreslila jednu vlnu.' },
		{ nazev: 'Rychleji', dily: ['civka1', 'rotor'], odkryj: [], rez: false,
			veta: 'Otáčky jsou dvojnásobné. Pole se v cívce mění rychleji, proto je napětí větší. Za stejnou dobu je v grafu víc vln.' },
		{ nazev: 'Tři cívky', dily: CIVKY, odkryj: [], rez: false,
			veta: 'Tři cívky dávají třífázové napětí: tři vlny posunuté o třetinu otáčky. Dohromady dávají v každém okamžiku nulu.' },
	],
	pohled: { slozeny: [-61, 12], rez: [-38, 14], rozlozeny: [-14, 8] }, // [natočení, výška] ve stupních
	nahrada,
};
