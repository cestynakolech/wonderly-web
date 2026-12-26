// Pokoj s topením: všechny texty, díly a kroky. Bez three.js, aby šly použít i při sestavení stránky.
import { nahrada } from './nahrada.js';

export const popis = {
	id: 'sireni-tepla',
	nadpis: 'Pokoj s topením ve 3D',
	uvod: 'V jednom pokoji se teplo šíří vedením, prouděním i zářením. Spusť děj a najdi všechny tři způsoby.',
	zjednoduseni: 'Kuličky, barvy, šipky a čárky paprsků jsou jen znázornění. Kulička ve vzduchu znamená malý kousek vzduchu, kulička ve lžičce částici kovu. Ve skutečnosti je částic nesmírně mnoho a jsou nepatrné. Slunce je obrovské a velmi daleko, sklenice s čajem je proti pokoji zvětšená a ohřívání je zrychlené.',
	popisObrazu: 'Trojrozměrný pokoj bez přední stěny. Vlevo je okno a pod ním topení, na podlaze tmavý koberec, vpravo stůl se sklenicí čaje a lžičkou. Venku svítí Slunce.',
	bez: ['rez', 'rozlozeni'],
	textChodu: ['▶ Spustit děj', '■ Zastavit'],
	vyzva: ['Klepni do pokoje', 'Nebo spusť děj a projdi si kroky pod modelem.'],
	lupaDole: true,
	nazevDilu: 'Co je v pokoji',
	dily: [
		{ id: 'topeni', nazev: 'Topení', pohyb: 'ohřívá vzduch', barva: '#ff8787', rozlozeni: [0, 0, 0],
			veta: 'Je teplejší než vzduch v pokoji, proto vzduchu předává teplo.' },
		{ id: 'vzduch', nazev: 'Vzduch', pohyb: 'proudění', barva: '#a5d8ff', rozlozeni: [0, 0, 0],
			veta: 'Teplejší vzduch má menší hustotu a stoupá, chladnější klesá. Proudí vzduch, ne chlad.' },
		{ id: 'caj', nazev: 'Horký čaj', pohyb: 'ohřívá lžičku', barva: '#e8a05c', rozlozeni: [0, 0, 0],
			veta: 'Je teplejší než lžička. Předává teplo konci, který je v něm ponořený.' },
		{ id: 'lzicka', nazev: 'Kovová lžička', pohyb: 'vedení', barva: '#ced4da', rozlozeni: [0, 0, 0],
			veta: 'Kov vede teplo dobře. Horní konec se ohřeje až za chvíli.' },
		{ id: 'slunce', nazev: 'Slunce', pohyb: 'záření', barva: '#ffd43b', rozlozeni: [0, 0, 0],
			veta: 'Vysílá záření. Mezi Sluncem a Zemí není žádná látka, a záření k nám přesto dorazí.' },
		{ id: 'okno', nazev: 'Okno', pohyb: 'propouští záření', barva: '#d0ebff', rozlozeni: [0, 0, 0],
			veta: 'Sluneční záření prochází sklem do pokoje.' },
		{ id: 'koberec', nazev: 'Tmavý koberec', pohyb: 'pohlcuje záření', barva: '#b08968', rozlozeni: [0, 0, 0],
			veta: 'Záření, které na něj dopadne, pohltí a ohřeje se. Tmavý povrch pohlcuje víc záření než světlý.' },
	],
	kroky: [
		{ nazev: 'Vzduch stoupá', dily: ['topeni', 'vzduch'], veta: 'Proudění: vzduch se u topení ohřeje. Teplejší vzduch má menší hustotu, proto stoupá ke stropu.' },
		{ nazev: 'Vzduch se vrací', dily: ['vzduch'], veta: 'Proudění: u stropu se vzduch ochladí, klesne k podlaze a vrací se k topení. Tak se postupně prohřeje celý pokoj.' },
		{ nazev: 'Lžička vede teplo', dily: ['caj', 'lzicka'], veta: 'Vedení: rychlejší částice narážejí do sousedních pomalejších a předávají jim část energie. Částice kmitají na svých místech, nic neteče.' },
		{ nazev: 'Slunce září', dily: ['slunce', 'okno', 'koberec'], veta: 'Záření: ke svému šíření nepotřebuje vzduch ani jinou látku. Koberec záření pohltí a ohřeje se.' },
		{ nazev: 'Vše najednou', dily: ['vzduch', 'lzicka', 'slunce'], veta: 'Vzduch proudí, lžička vede teplo a Slunce září. Teplo přechází vždy z teplejšího místa na chladnější.' },
	],
	pohled: { slozeny: [16, 13], rozlozeny: [16, 13] },
	panel: `<div style="grid-column:1/-1;display:flex;flex-wrap:wrap;gap:.15rem 1rem;align-items:center;font-size:1rem;font-weight:700;line-height:1.3" role="group" aria-label="Co znamenají barvy">
		<span style="white-space:nowrap">chladnější <i style="display:inline-block;width:5.5em;height:.8em;border:2px solid #2b2a26;border-radius:.5em;vertical-align:-.05em;background:linear-gradient(90deg,#1971c2,#b08fc7,#e03131)"></i> teplejší</span>
		<span style="white-space:nowrap"><i style="display:inline-block;width:2.6em;height:.3em;vertical-align:.25em;background:repeating-linear-gradient(90deg,#e67700 0 .6em,transparent .6em 1em)"></i> záření</span></div>`,
	nahrada,
};
