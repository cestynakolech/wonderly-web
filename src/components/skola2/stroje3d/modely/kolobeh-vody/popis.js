// Koloběh vody: všechny texty, díly a kroky. Bez three.js, aby šly použít i při sestavení stránky.
import { nahrada } from './nahrada.js';

export const popis = {
	id: 'kolobeh-vody',
	nadpis: 'Koloběh vody ve 3D',
	uvod: 'Spusť koloběh a sleduj, kudy voda putuje. Přepni počasí na mráz a najdi, kde se z vody stává led a sníh.',
	zjednoduseni: 'Vodní pára je neviditelná, oranžové kuličky ji jen znázorňují. Voda je v modelu rozdělená na 200 stejných dílů a je jí pořád stejně. Model je zmenšený a zrychlený: ve skutečnosti je kapiček nesmírně mnoho a jsou drobné, cesta vody trvá mnohem déle a oblaka bývají výš.',
	popisObrazu: 'Trojrozměrná krajina. Vlevo je moře, vpravo zasněžená hora, mezi nimi louka s jezerem a řekou, nad krajinou oblak a Slunce.',
	bez: ['rez', 'rozlozeni'],
	textChodu: ['▶ Spustit koloběh', '■ Zastavit'],
	vyzva: ['Klepni do krajiny', 'Nebo spusť koloběh a projdi si kroky pod modelem.'],
	nazevDilu: 'Místa v krajině',
	nazevVariant: 'Počasí', vychoziVarianta: 'teplo',
	varianty: [
		{ id: 'teplo', nazev: 'Teplo' },
		{ id: 'mraz', nazev: 'Mráz', dily: {
			oblak: { veta: 'V silném mrazu se pára může měnit přímo v ledové krystalky. Rostou z nich sněhové vločky.' },
			hora: { veta: 'Sníh v mrazu netaje a drží se i níž na svazích.' },
			jezero: { pohyb: 'kapalina a led', veta: 'Voda na hladině tuhne. Led přibývá od břehu.' },
			louka: { veta: 'Na studené trávě se pára mění přímo v ledové krystalky. Na zemi leží sníh.' },
		} },
	],
	dily: [
		{ id: 'slunce', nazev: 'Slunce', pohyb: 'zdroj energie', barva: '#ffd43b', rozlozeni: [0, 0, 0],
			veta: 'Dodává energii pro koloběh. Díky ní se voda vypařuje.' },
		{ id: 'more', nazev: 'Moře', pohyb: 'kapalina', barva: '#4dabf7', rozlozeni: [0, 0, 0],
			veta: 'Z hladiny se voda neustále vypařuje. Vrací se sem řekou i srážkami.' },
		{ id: 'oblak', nazev: 'Oblak', pohyb: 'kapičky a krystalky', barva: '#f1f3f5', rozlozeni: [0, 0, 0],
			veta: 'Tvoří ho drobné kapičky vody, ve velkém chladu ledové krystalky. Samotnou páru vidět není.' },
		{ id: 'hora', nazev: 'Hora se sněhem', pohyb: 'sníh je pevný', barva: '#a69b8d', rozlozeni: [0, 0, 0],
			veta: 'Nahoře je chladněji, proto tam sníh vydrží déle. Když taje, voda stéká do řeky.' },
		{ id: 'reka', nazev: 'Řeka', pohyb: 'kapalina', barva: '#339af0', rozlozeni: [0, 0, 0],
			veta: 'Teče z kopce do moře. Samotným tečením voda skupenství nemění. I z řeky se ale trochu vypařuje.' },
		{ id: 'jezero', nazev: 'Jezero', pohyb: 'kapalina', barva: '#74c0fc', rozlozeni: [0, 0, 0],
			veta: 'I z jezera se voda vypařuje. V mrazu se na něm tvoří led.' },
		{ id: 'louka', nazev: 'Louka', pohyb: 'půda a rostliny', barva: '#8ac46b', rozlozeni: [0, 0, 0],
			veta: 'Voda ze srážek se vsakuje do půdy. Část se zase vypaří, část doteče do řeky.' },
	],
	kroky: [
		{ nazev: 'Vypařování', varianta: 'teplo', dily: ['more'], veta: 'Kapalina se mění v plyn. Voda z moře, jezera i vlhké půdy přechází do vzduchu jako neviditelná pára.' },
		{ nazev: 'Kondenzace v oblaku', varianta: 'teplo', dily: ['oblak'], veta: 'Plyn se mění v kapalinu. Pára se ve výšce ochladí a vzniknou kapičky. Spojí se ve větší kapky a prší.' },
		{ nazev: 'Kondenzace na trávě', varianta: 'teplo', dily: ['louka'], veta: 'Plyn se mění v kapalinu. Když se vzduch ochladí, tvoří se z páry na chladné trávě kapičky rosy.' },
		{ nazev: 'Desublimace', varianta: 'mraz', dily: ['oblak', 'louka'], veta: 'Plyn se mění přímo v pevnou látku. V oblaku rostou krystalky a padá sníh, na trávě vzniká jinovatka.' },
		{ nazev: 'Tuhnutí', varianta: 'mraz', dily: ['jezero'], veta: 'Kapalina se mění v pevnou látku. Voda na hladině jezera mrzne v led.' },
		{ nazev: 'Tání', varianta: 'teplo', dily: ['hora', 'jezero', 'reka'], veta: 'Pevná látka se mění v kapalinu. Sníh a led tají, voda stéká do řeky a teče zpět do moře.' },
	],
	pohled: { slozeny: [-14, 21], rozlozeny: [-14, 21] },
	panel: `<div class="m3-voda" style="grid-column:1/-1;display:flex;flex-wrap:wrap;gap:.15rem .7rem;align-items:center;font-size:1rem;font-weight:700;line-height:1.3" role="group" aria-label="Kolik dílů vody je v jakém skupenství">
		<span style="white-space:nowrap"><i style="display:inline-block;width:.8em;height:.8em;border:2px solid #2b2a26;border-radius:50%;background:#1c7ed6"></i> kapalina <b data-voda="kapalina">200</b></span>
		<span style="white-space:nowrap"><i style="display:inline-block;width:.8em;height:.8em;border:2px solid #2b2a26;border-radius:50%;background:#ff922b"></i> pára <b data-voda="plyn">0</b></span>
		<span style="white-space:nowrap"><i style="display:inline-block;width:.8em;height:.8em;border:2px solid #2b2a26;background:#22b8cf"></i> led a sníh <b data-voda="pevná látka">0</b></span>
		<span style="white-space:nowrap;flex:1 0 9rem">dohromady <b data-voda="celkem">200</b> dílů</span></div>`,
	nahrada,
};
