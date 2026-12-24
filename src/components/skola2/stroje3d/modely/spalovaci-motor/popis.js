// Čtyřtaktní spalovací motor: všechny texty, rozložení dílů a kroky. Bez three.js.
import { nahrada } from './nahrada.js';

const ZABER = [[-3.1, -1.6, 0], [3.1, 7.3, 0]];

export const popis = {
	id: 'spalovaci-motor',
	nadpis: 'Čtyřtaktní motor ve 3D',
	uvod: 'Projdi čtyři doby motoru, rozlož ho a klepni na díl. Uvidíš, co dělá píst a kdy se otevírají ventily.',
	zjednoduseni: 'Modré kuličky jsou vzduch, zelené palivo, oranžové horké plyny, šedé spaliny. Model je zjednodušený: má jeden válec, chybí díly, které otevírají ventily, i skříň kolem klikového hřídele. Skutečný motor se točí mnohem rychleji.',
	popisObrazu: 'Trojrozměrný model jednoho válce čtyřtaktního motoru v řezu. Nahoře jsou ventily, dole klikový hřídel.',
	proud: 'Plyny ve válci',
	rezNaZacatku: true,
	chodRusiKrok: true, // kroky jsou doby jednoho cyklu
	lupaDole: true, // na telefonu by nahoře kryla popisky ventilů
	nazevVariant: 'Motor',
	varianty: [
		{ id: 'zazehovy', nazev: 'Zážehový (benzín)' },
		{
			id: 'vznetovy', nazev: 'Vznětový (nafta)',
			dily: {
				zapaleni: { nazev: 'Vstřikovací tryska', veta: 'Vstříkne naftu do horkého stlačeného vzduchu. Nafta se sama vznítí, svíčka není potřeba.' },
				saci: { veta: 'Řídí přísun vzduchu sacím otvorem. Otevřený je jen při sání.' },
			},
			kroky: [
				{ veta: 'Sací ventil je otevřený, výfukový zavřený. Píst jde dolů a nasává čistý vzduch.' },
				{ dily: ['pist'], veta: 'Oba ventily jsou zavřené. Píst jde díky setrvačnosti nahoru a vzduch silně stlačí. Ten se tím prudce zahřeje.' },
				{ dily: ['zapaleni', 'pist'], veta: 'Do horkého vzduchu se vstříkne nafta a sama se vznítí. Horké plyny tlačí píst dolů. Jen v této době konají práci.' },
			],
		},
	],
	rychlosti: [{ nazev: 'Pomalu', nasobek: 0.4 }, { nazev: 'Středně', nasobek: 1, vychozi: true }, { nazev: 'Rychle', nasobek: 2.5 }],
	dily: [
		{ id: 'valec', nazev: 'Pracovní válec', pohyb: 'stojí', barva: '#c3ccd3', rozlozeni: [0, 0, 0], stitek: 'nahore', stitekPosun: [5.3, 0, 0],
			veta: 'Prostor, kde se palivo spaluje. Nahoře má sací a výfukový otvor.' },
		{ id: 'pist', nazev: 'Píst', pohyb: 'jezdí nahoru a dolů', barva: '#e0b354', rozlozeni: [0, 0.35, 0], stitek: 'dole', stitekPosun: [2.45, 1.6, 0], odkryj: ['valec'],
			veta: 'Pohyblivá část ve válci. Při výbuchu ho tlačí horké plyny.' },
		{ id: 'ojnice', nazev: 'Ojnice', pohyb: 'kývá se', barva: '#7d93a8', rozlozeni: [-3.1, 0.4, 0], stitek: 'dole', odkryj: ['valec', 'pist'],
			veta: 'Spojuje píst s klikovým hřídelem.' },
		{ id: 'hridel', nazev: 'Klikový hřídel', pohyb: 'točí se', barva: '#9a7fe0', rozlozeni: [0, 0, 0], stitek: 'dole',
			veta: 'Přenáší pohyb pístu na otáčivý pohyb kol. Za čtyři doby se otočí dvakrát.' },
		{ id: 'saci', nazev: 'Sací ventil', pohyb: 'otevírá se a zavírá', barva: '#4c8fd0', rozlozeni: [-0.55, 0.95, 0], stitek: 'nahore', stitekPosun: [-2.2, 0, 0], odkryj: ['valec'],
			veta: 'Řídí přísun palivové směsi sacím otvorem. Otevřený je jen při sání.' },
		{ id: 'vyfukovy', nazev: 'Výfukový ventil', pohyb: 'otevírá se a zavírá', barva: '#d9643f', rozlozeni: [0.55, 0.95, 0], stitek: 'nahore', stitekPosun: [2.2, 0, 0], odkryj: ['valec'],
			veta: 'Řídí odvod spalin výfukovým otvorem. Otevřený je jen při výfuku.' },
		{ id: 'zapaleni', nazev: 'Zapalovací svíčka', pohyb: 'stojí', barva: '#ffffff', rozlozeni: [0, 1.15, 0], stitek: 'nahore', odkryj: ['valec'],
			veta: 'Její elektrická jiskra zapálí stlačenou směs.' },
	],
	// stoj = kde se krok zastaví, aby byly na obrázku vidět správně otevřené ventily, jiskra a hoření
	kroky: [
		{ nazev: 'Sání', dily: ['saci', 'pist'], faze: [0, 0.25], stoj: 125 / 720, trvani: 2.6, zaber: ZABER,
			veta: 'Sací ventil je otevřený, výfukový zavřený. Píst jde dolů a nasává směs vzduchu a benzínu.' },
		{ nazev: 'Stlačení', dily: ['pist', 'zapaleni'], faze: [0.25, 0.5], stoj: 353 / 720, trvani: 2.8, zaber: ZABER,
			veta: 'Oba ventily jsou zavřené. Píst jde díky setrvačnosti nahoru, směs stlačí a tím ji zahřeje. Těsně před horní polohou ji zapálí jiskra.' },
		{ nazev: 'Výbuch a rozpínání', dily: ['pist'], faze: [0.5, 0.75], stoj: 470 / 720, trvani: 3, zaber: ZABER,
			veta: 'Oba ventily jsou zavřené. Směs prudce shoří a horké plyny tlačí píst dolů. Jen v této době konají práci.' },
		{ nazev: 'Výfuk', dily: ['vyfukovy', 'pist'], faze: [0.75, 1], stoj: 640 / 720, trvani: 2.6, zaber: ZABER,
			veta: 'Sací ventil je zavřený, výfukový otevřený. Píst jde nahoru a vytlačí spálené plyny ven.' },
	],
	pohled: { slozeny: [-24, 12], rez: [-14, 7], rozlozeny: [-9, 6] },
	nahrada,
};
