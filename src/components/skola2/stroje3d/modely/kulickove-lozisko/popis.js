// Kuličkové ložisko: texty, rozložení dílů a kroky. Bez three.js.
import { nahrada } from './nahrada.js';

const L = ['lozisko'], K = ['kluzne'];
const zaber = [[-1.1, -2.75, -2.3], [2.4, 2.35, 2.3]];
export const popis = {
	id: 'kulickove-lozisko',
	nadpis: 'Kuličkové ložisko ve 3D',
	uvod: 'Přepínej mezi kluzným uložením a kuličkovým ložiskem. Podle barevných značek poznáš, co se smýká a co se valí.',
	zjednoduseni: 'Model je zjednodušený: točí se pomalu, jedna kulička má modrou značku jen proto, abys ji mohl sledovat, a klec může vypadat i jinak. Modrá šipka ukazuje otáčení hřídele, červená třecí sílu. Delší šipka znamená větší sílu, přesnou velikost ale neukazuje.',
	popisObrazu: 'Trojrozměrný model hřídele v kuličkovém ložisku. Dá se přepnout na hřídel, který se smýká přímo v pouzdře.',
	nazevVariant: 'Uložení hřídele',
	varianty: [{ id: 'kluzne', nazev: 'Kluzné uložení' }, { id: 'lozisko', nazev: 'Kuličkové ložisko' }],
	vychoziVarianta: 'lozisko',
	// do 999 px: posuvník rozložení hned pod obrazem, aby byl při tažení vidět model; pod ním karta a teprve potom ostatní tlačítka
	panel: '<style>@media(max-width:999px){[data-m3=kulickove-lozisko] .m3-hlavni{display:flex;flex-wrap:wrap;column-gap:.5rem}[data-m3=kulickove-lozisko] .m3-hlavni>*{flex:0 0 100%;min-width:0;box-sizing:border-box}[data-m3=kulickove-lozisko] .m3-varianta{order:-3}[data-m3=kulickove-lozisko] .m3-scena{order:-2;flex-basis:calc(100% - 6px);box-sizing:content-box}[data-m3=kulickove-lozisko] .m3-ovladani{display:contents}[data-m3=kulickove-lozisko] .m3-posuv{flex:0 0 100%;order:-1}}@media(max-width:640px){[data-m3=kulickove-lozisko] .m3-scena{flex-basis:calc(100vw - 16px);box-sizing:border-box}[data-m3=kulickove-lozisko] .m3-ovladani>*{order:3}[data-m3=kulickove-lozisko] .m3-posuv{order:-1}}@media(max-width:340px){[data-m3=kulickove-lozisko] .m3-posuv{gap:.3rem}[data-m3=kulickove-lozisko] .m3-posuv button{padding:.3rem .2rem}}</style>',
	dily: [
		{ id: 'hridel', nazev: 'Hřídel', pohyb: 'točí se', barva: '#a9b0b7', rozlozeni: [8.6, 0, 0], stitek: 'dole',
			veta: 'Otáčí se v pouzdře, nebo v kuličkovém ložisku.' },
		{ id: 'vnitrni', nazev: 'Vnitřní prstenec', pohyb: 'točí se', barva: '#4c8fd0', varianty: L, rozlozeni: [4.1, 0, 0], stitek: 'nahore',
			veta: 'Drží pevně na hřídeli, proto se točí stejně rychle jako hřídel.' },
		{ id: 'kulicky', nazev: 'Kuličky', pohyb: 'valí se', barva: '#f08c3a', varianty: L, rozlozeni: [-4.1, 0, 0], stitek: 'nahore', odkryj: ['klec', 'vnejsi'], odkryjVRezu: ['klec'],
			veta: 'Valí se mezi oběma prstenci a neklouzají po nich. Tím zmenšují tření.' },
		{ id: 'klec', nazev: 'Klec', pohyb: 'obíhá pomaleji', barva: '#5fae7b', varianty: L, rozlozeni: [0, 0, 0], stitek: 'dole', odkryj: ['kulicky', 'vnejsi'], odkryjVRezu: ['kulicky'],
			veta: 'Drží kuličky od sebe, aby se nedotýkaly. Obíhá i s kuličkami pomaleji, než se točí hřídel.' },
		{ id: 'vnejsi', nazev: 'Vnější prstenec', pohyb: 'stojí', barva: '#8d7fc7', varianty: L, rozlozeni: [-8.2, 0, 0], stitek: 'dole',
			veta: 'Je upevněný ve stroji a netočí se. Kuličky se valí po jeho vnitřní straně.' },
		{ id: 'pouzdro', nazev: 'Pouzdro', pohyb: 'stojí', barva: '#c98f5a', varianty: K, rozlozeni: [4.1, 0, 0], stitek: 'nahore',
			veta: 'Pevná část s otvorem. Hřídel se v něm otáčí a jejich plochy se po sobě smýkají.' },
	],
	kroky: [
		{ nazev: 'Hřídel v pouzdře', varianta: 'kluzne', dily: ['hridel', 'pouzdro'], zaber, veta: 'Hřídel se otáčí přímo v otvoru pouzdra. Značka na hřídeli se točí, značka na pouzdře stojí.' },
		{ nazev: 'Smykové tření', varianta: 'kluzne', dily: ['hridel', 'pouzdro'], zaber, rez: false, veta: 'Plochy se po sobě smýkají, a tak mezi nimi vzniká smykové tření. Brzdí hřídel a obě plochy zahřívá.' },
		{ nazev: 'Vložíme ložisko', varianta: 'lozisko', dily: ['vnitrni', 'vnejsi'], zaber, veta: 'Hřídel je teď uložený v ložisku. Ložisko má dva prstence: vnitřní se točí s hřídelem, vnější stojí.' },
		{ nazev: 'Kuličky se valí', varianta: 'lozisko', dily: ['kulicky'], zaber, veta: 'Kuličky se valí po obou prstencích. Jejich barevné značky ukazují, že se každá kulička otáčí.' },
		{ nazev: 'Valivé tření', varianta: 'lozisko', dily: ['kulicky', 'vnitrni', 'vnejsi'], zaber, veta: 'Místo smykového tření je tu valivé tření. To je nejmenší, a proto se hřídel otáčí snáz.' },
	],
	pohled: { slozeny: [-58, 16], rez: [-58, 16], rozlozeny: [-28, 12] },
	nahrada,
};
