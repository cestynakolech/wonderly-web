// Hydraulický zvedák: texty, rozložení dílů a kroky. Bez three.js.
import { nahrada } from './nahrada.js';

export const popis = {
	id: 'hydraulicky-zvedak',
	nadpis: 'Hydraulický zvedák ve 3D',
	uvod: 'Stiskni Spustit: malý píst klesne a auto na velkém pístu se zvedne. Pak přepni obsah velkého pístu a porovnej sílu i dráhu.',
	zjednoduseni: 'Auto je pořád stejně těžké, proto u většího pístu stačí menší síla F₁. Model je zjednodušený: ukazuje jen jedno zatlačení. Když tlak ruky trochu povolíme, auto svou tíhou pomalu vytlačí kapalinu zpátky. Zubařské křeslo z příkladu nahoře má velký píst s obsahem dokonce 80krát větším než malý. Pod auto na zvedáku se nikdy neleze.',
	popisObrazu: 'Trojrozměrný model hydraulického zvedáku v řezu. Vlevo je malý píst s držadlem, vpravo velký píst s autem na plošině, dole je spojuje kapalina.',
	nazevVariant: 'Obsah velkého pístu',
	varianty: [
		{ id: 'dva', nazev: '2krát větší obsah',
			kroky: [, , { veta: 'Velký píst má 2krát větší obsah než malý. Působí na něj proto 2krát větší síla F₂ a ta zvedá auto.' }, , { veta: 'Malý píst klesl o 8 dílků, velký stoupl o 4 dílky. Co se získá na síle, ztratí se na dráze.' }] },
		{ id: 'ctyri', nazev: '4krát větší obsah' },
	],
	vychoziVarianta: 'ctyri',
	rezNaZacatku: true,
	dily: [
		{ id: 'maly', nazev: 'Malý píst', pohyb: 'jede dolů', barva: '#51b36b', rozlozeni: [0, 0.95, 0], stitek: 'nahore', odkryj: ['nadoby'],
			veta: 'Tlačíme na něj malou silou F₁. V kapalině pod ním tím vzniká tlak.' },
		{ id: 'kapalina', nazev: 'Kapalina', pohyb: 'přetéká', barva: '#f0a830', rozlozeni: [-7.3, 0, 0], stitek: 'dole', odkryj: ['nadoby'],
			veta: 'Obvykle je to olej. Skoro nejde stlačit, a proto přenáší tlak na všechny strany stejně.' },
		{ id: 'nadoby', nazev: 'Propojené nádoby', pohyb: 'stojí', barva: '#aab4bd', rozlozeni: [0, 0, 0], stitek: 'dole',
			veta: 'Dvě nádoby spojené dole trubkou. Kapalina je v nich uzavřená mezi oběma písty.' },
		{ id: 'velky', nazev: 'Velký píst', pohyb: 'zvedá se', barva: '#9a86d8', rozlozeni: [0, 1.95, 0], stitek: 'nahore', stitekPosun: [-2.2, -0.45, 0], odkryj: ['nadoby'],
			veta: 'Kolikrát má větší obsah než malý píst, tolikrát větší síla na něj působí.' },
		{ id: 'auto', nazev: 'Auto', pohyb: 'zvedá se', barva: '#3f86c9', rozlozeni: [0, 2.9, 0], stitek: 'nahore', stitekPosun: [0, -0.5, 0],
			veta: 'Těžký náklad na plošině velkého pístu. Nahoru ho zvedá síla F₂.' },
	],
	kroky: [
		{ nazev: 'Malá síla', dily: ['maly'], faze: [0, 0.2], stoj: 0.2, veta: 'Na malý píst zatlačíme malou silou F₁. V kapalině pod ním vznikne tlak.' },
		{ nazev: 'Stejný tlak', dily: ['kapalina'], faze: [0.2, 0.27], stoj: 0.27, veta: 'Tlak se přenese do všech míst kapaliny stejně. Proto jsou všechny modré šipky stejně dlouhé.' },
		{ nazev: 'Velká síla', dily: ['velky', 'auto'], faze: [0.27, 0.35], stoj: 0.35, veta: 'Velký píst má 4krát větší obsah než malý. Působí na něj proto 4krát větší síla F₂ a ta zvedá auto.' },
		{ nazev: 'Stejný objem', dily: ['kapalina', 'maly', 'velky'], faze: [0.35, 0.5], stoj: 0.5, veta: 'Kolik kapaliny odteče z malé nádoby, tolik jí přiteče pod velký píst. Kapalina se totiž skoro nedá stlačit.' },
		{ nazev: 'Menší dráha', dily: ['maly', 'velky'], faze: [0.5, 0.6], stoj: 0.6, trvani: 0.8, veta: 'Malý píst klesl o 8 dílků, velký stoupl jen o 2 dílky. Co se získá na síle, ztratí se na dráze.' },
	],
	pohled: { slozeny: [-16, 13], rez: [-10, 9], rozlozeny: [-10, 9] },
	nahrada,
};
