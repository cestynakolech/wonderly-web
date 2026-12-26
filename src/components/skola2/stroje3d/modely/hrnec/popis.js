// Hrnec s poklicí a Papinův hrnec: texty, rozložení dílů a kroky. Bez three.js.
import { nahrada } from './nahrada.js';
import { ODSTUP } from './fyzika.js';
import { popis as hospodareni } from './hospodareni-popis.js';

const T = ['tlakovy'];
const ukazatel = (id, nazev, znacky) => `<div style="display:flex;align-items:center;gap:.5rem"><b style="flex:none;width:4.4rem">${nazev}</b><div style="flex:1;position:relative;height:2.35rem;min-width:0"><div style="position:absolute;left:0;right:0;top:0;height:.9rem;border:2px solid #2b2a26;border-radius:8px;background:#fff;overflow:hidden"><div data-hrnec="${id}" style="height:100%;width:0;background:${id === 'teplota' ? '#e8590c' : '#1971c2'}"></div></div>${znacky.map(([p, t, posun = 50]) => `<span style="position:absolute;left:${p}%;top:0;height:1.1rem;border-left:2px solid #2b2a26"></span><span style="position:absolute;left:${p}%;top:1.1rem;transform:translateX(-${posun}%);font-size:.85rem;line-height:1.2;white-space:nowrap">${t}</span>`).join('')}</div></div>`;
/** Měřítka ukazatelů: teplota 0 až 160 °C, tlak 0 až 400 kPa. */
export const naTeplote = (t) => t / 1.6, naTlaku = (p) => p / 4;

export const popis = {
	id: 'hrnec',
	nadpis: 'Hrnec s poklicí a Papinův hrnec ve 3D',
	uvod: 'Podívej se dovnitř hrnce, když se v něm vaří voda. Přepínej mezi hrncem bez poklice, s poklicí a Papinovým hrncem.',
	zjednoduseni: 'Model je zjednodušený: vaření je zrychlené a úbytek vody neukazuje. Modré tečky znázorňují páru, která ve skutečnosti není vidět. Čím víc teček, tím víc páry. Skutečný Papinův hrnec může mít jiné víko i ventil. Dokud je v něm tlak, nesmí se otevírat.',
	popisObrazu: 'Trojrozměrný model hrnce s vodou na plotýnce. Dá se přepnout na hrnec bez poklice, s poklicí a na Papinův hrnec s těsněním a pojistným ventilem.',
	nazevVariant: 'Hrnec',
	varianty: [{ id: 'bez', nazev: 'Bez poklice' }, { id: 'poklice', nazev: 'S poklicí' }, { id: 'tlakovy', nazev: 'Papinův hrnec' }],
	vychoziVarianta: 'poklice',
	rezNaZacatku: true,
	lupaDole: true,
	// styl jen pro tento model: ukazatele vedle sebe, na tabletu a telefonu až pod posuvníkem, aby byl při rozkládání vidět model
	panel: `<style>.hrnec-panel{grid-column:1/-1;min-width:0;border:2px solid #2b2a26;border-radius:10px;background:#fff;padding:.35rem .7rem .3rem}.hrnec-pruhy{display:grid;gap:0 1.5rem}@media(min-width:641px){.hrnec-pruhy{grid-template-columns:1fr 1fr}}@media(max-width:640px){[data-m3=hrnec] .hrnec-panel{order:4}}@media(min-width:641px) and (max-width:999px){[data-m3=hrnec] .hrnec-panel{order:1}[data-m3=hrnec] .m3-postup,[data-m3=hrnec] .m3-dily{order:2}}@media(max-width:999px){[data-m3=hrnec] .m3-hlavni{display:flex;flex-wrap:wrap;column-gap:.5rem}[data-m3=hrnec] .m3-hlavni>*{flex:0 0 100%;min-width:0;box-sizing:border-box}[data-m3=hrnec] .m3-varianta{order:-3}[data-m3=hrnec] .m3-scena{order:-2;flex-basis:calc(100% - 6px);box-sizing:content-box}[data-m3=hrnec] .m3-ovladani{display:contents}[data-m3=hrnec] .m3-posuv{flex:0 0 100%;order:-1}}@media(max-width:640px){[data-m3=hrnec] .m3-scena{flex-basis:calc(100vw - 16px);box-sizing:border-box}[data-m3=hrnec] .m3-ovladani>*{order:3}[data-m3=hrnec] .m3-posuv{order:-1}}@media(max-width:340px){[data-m3=hrnec] .m3-posuv{gap:.3rem}[data-m3=hrnec] .m3-posuv button{padding:.3rem .2rem}}</style><div class="hrnec-panel" role="group" aria-label="Teplota a tlak v hrnci"><div class="hrnec-pruhy">${ukazatel('teplota', 'Teplota', [[naTeplote(20), '20 °C'], [naTeplote(100), '100 °C', 75], [naTeplote(130), '130 °C', 20]])}${ukazatel('tlak', 'Tlak', [[naTlaku(101.3), 'běžný'], [naTlaku(300), '300 kPa']])}</div><p data-hrnec="stav" style="margin:.1rem 0 0;line-height:1.2;min-height:1.2em;font-weight:700"></p></div>`,
	dily: [
		{ id: 'plotynka', nazev: 'Plotýnka', pohyb: 'hřeje', barva: '#e8590c', rozlozeni: [0, -1.5, 0], stitek: 'dole', stitekPosun: [2.2, -0.45, 0], // vpravo: vlevo dole je na telefonu varování „studený hrnec bez tlaku“
			veta: 'Ohřívá dno hrnce. Hřeje pořád stejně.' },
		{ id: 'hrnec', nazev: 'Hrnec', pohyb: 'stojí', barva: '#adb5bd', rozlozeni: [0, 0, 0], stitek: 'dole', stitekPosun: [-3.1, 0.9, 0],
			veta: 'Teplo prochází dnem hrnce do vody.' },
		{ id: 'voda', nazev: 'Voda', pohyb: 'ohřívá se a vře', barva: '#74c0fc', rozlozeni: [0, 3.35, 0], stitek: 'nahore',
			veta: 'Při varu v ní vznikají bubliny páry v celém objemu a stoupají k hladině. Teplota se při varu nemění.' },
		{ id: 'poklice', nazev: 'Poklice', pohyb: 'leží na hrnci', barva: '#63a088', varianty: ['poklice'], rozlozeni: [ODSTUP, -1.4, 0], stitek: 'nahore',
			veta: 'Brání úniku tepla, a voda se proto uvaří dřív. Pára ale může unikat ven, takže tlak neroste.' },
		{ id: 'viko', nazev: 'Víko', pohyb: 'je zajištěné', barva: '#8d7fc7', varianty: T, rozlozeni: [ODSTUP, -1.05, 0], stitek: 'dole', stitekPosun: [3.1, 0.9, 0],
			veta: 'Jeho zuby drží pod okrajem hrnce, proto ho pára nezvedne. Pod tlakem se nesmí otevírat.' },
		{ id: 'tesneni', nazev: 'Těsnění', pohyb: 'stojí', barva: '#e64980', varianty: T, rozlozeni: [ODSTUP, -2.75, 0], stitek: 'dole', stitekPosun: [0, -0.45, 0],
			veta: 'Pružný kroužek mezi hrncem a víkem. Nepustí páru kolem víka ven.' },
		{ id: 'ventil', nazev: 'Pojistný ventil', pohyb: 'nadzvedává se', barva: '#f2b705', varianty: T, rozlozeni: [ODSTUP, 0.5, 0], stitek: 'nahore',
			veta: 'Když tlak dosáhne 300 kPa, nadzvedne se a pustí páru ven. Tlak pak dál neroste.' },
	],
	kroky: [
		{ nazev: 'Ohřev', varianta: 'bez', dily: ['plotynka', 'voda'], veta: 'Plotýnka ohřívá dno hrnce a hrnec ohřívá vodu. Teplota vody roste, ale voda ještě nevře.' },
		{ nazev: 'Var', varianta: 'bez', dily: ['voda'], veta: 'V celém objemu vody vznikají bubliny páry a stoupají k hladině. Teplota už neroste, zůstává přibližně na 100 °C.' },
		{ nazev: 'S poklicí', varianta: 'poklice', dily: ['poklice'], veta: 'Poklice brání úniku tepla z hrnce. Méně tepla odejde do kuchyně, a proto se voda uvaří dřív.' },
		{ nazev: 'Tlak roste', varianta: 'tlakovy', dily: ['viko', 'tesneni'], veta: 'Víko s těsněním nepustí páru ven. Páry v hrnci přibývá a tlak roste. Voda má víc než 100 °C, a přesto ještě nevře.' },
		{ nazev: 'Var pod tlakem', varianta: 'tlakovy', dily: ['voda'], veta: 'Při tlaku 300 kPa vře voda až při teplotě přes 130 °C. Jídlo se v ní připraví rychleji.' },
		{ nazev: 'Ventil', varianta: 'tlakovy', dily: ['ventil'], veta: 'Pojistný ventil se nadzvedl a pouští páru ven, takže tlak dál neroste. Dokud je v hrnci tlak, víko se nesmí otevírat.' },
	],
	pohled: { slozeny: [-24, 15], rez: [-18, 13], rozlozeny: [0, 10] },
	nahrada,
};

/** Jiné použití hrnce: kudy odchází teplo (podtéma Hospodaření s teplem). */
export const popisPro = (nastaveni) => ({ hospodareni })[nastaveni];
