// Kudy odchází teplo z hrnce: texty, rozložení dílů a kroky. Bez three.js.
import { nahrada } from './hospodareni-nahrada.js';
import { ODSTUP } from './fyzika.js';
import { naTeplote, naEnergii, vypnuto } from './hospodareni-vypocet.js';

const K = '[data-m3="hrnec--hospodareni"]';
const pruh = (id, nazev, barva, znacky) => `<div class="ht-pruh"><b>${nazev}</b><div class="ht-draha"><i data-ht="${id}" style="background:${barva}"></i></div><div class="ht-znacky">${znacky.map(([p, t, posun]) => `<u style="left:${p}%"></u><span style="left:${p}%;transform:translateX(${posun}%)">${t}</span>`).join('')}</div></div>`;
const znak = (d, barva) => `<svg viewBox="0 0 26 16" aria-hidden="true"><path d="${d}" fill="none" stroke="${barva}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const SIPKA = 'M2 8h20M15 3l7 5-7 5', VLNKA = 'M1 8q3-7 6 0t6 0t6 0M17 3l7 5-7 5';
const styl = `
${K} .ht-panel{grid-column:1/-1;min-width:0;border:2px solid #2b2a26;border-radius:10px;background:#fff;padding:.35rem .7rem}
${K} .ht-pruhy{display:grid;gap:.1rem 1.5rem}
${K} .ht-pruh b{display:block;line-height:1.2;font-size:.95rem}
${K} .ht-draha{height:.95rem;border:2px solid #2b2a26;border-radius:8px;overflow:hidden;background:#fff;box-sizing:border-box}
${K} .ht-draha i{display:block;height:100%;width:0}
${K} .ht-znacky{position:relative;height:1.2rem;font-size:.85rem;line-height:1.2rem}
${K} .ht-znacky span{position:absolute;top:0;white-space:nowrap}
${K} .ht-znacky u{position:absolute;top:-.95rem;height:1.1rem;border-left:2px solid #2b2a26}
${K} .ht-stav{margin:.1rem 0 .2rem;line-height:1.25;min-height:1.25em;font-weight:700;font-size:1.05rem}
${K} .ht-legenda{display:flex;flex-wrap:wrap;gap:0 1rem;margin:0;padding:0;list-style:none;font-size:.88rem;line-height:1.35}
${K} .ht-legenda li{display:flex;align-items:center;gap:.35rem;margin:0}
${K} .ht-legenda svg{flex:none;width:26px;height:16px;max-width:none;margin:0;border:0;background:none}
${K} [data-akce=chod]{min-width:5.9rem}
@media(min-width:641px){${K} .ht-pruhy{grid-template-columns:1fr 1fr}}
@media(max-width:640px){${K} .m3-karta{min-height:8.5rem}${K} .ht-panel{order:4}${K} .ht-stav{min-height:2.5em}}
@media(min-width:641px) and (max-width:999px){${K} .ht-panel{order:1}${K} .m3-postup,${K} .m3-dily{order:2}${K} .m3-karta{min-height:7.4rem;box-sizing:border-box}${K} .m3-karta .m3-veta{font-size:.92rem;line-height:1.25}${K} .m3-lupa{top:auto;bottom:8px}${K} .m3-popisky .m3-sila{font-size:.85rem}}
@media(max-width:999px){${K} .m3-hlavni{display:flex;flex-wrap:wrap;column-gap:.5rem}${K} .m3-hlavni>*{flex:0 0 100%;min-width:0;box-sizing:border-box}${K} .m3-varianta{order:-3}${K} .m3-scena{order:-2;flex-basis:calc(100% - 6px);box-sizing:content-box}${K} .m3-ovladani{display:contents}${K} .m3-posuv{flex:0 0 100%;order:-1}}
@media(max-width:640px){${K} .m3-scena{flex-basis:calc(100vw - 16px);box-sizing:border-box}${K} .m3-ovladani>*{order:3}${K} .m3-posuv{order:-1}}
@media(min-width:641px) and (max-height:500px){${K} .m3-popisky .m3-jmeno i{display:none}${K} .m3-popisky .m3-jmeno{padding:0;border-radius:50%}}
@media(max-width:340px){${K} .m3-karta{min-height:10rem}${K} .ht-stav{min-height:3.75em}${K} .m3-posuv{gap:.3rem}${K} .m3-posuv button{padding:.3rem .2rem}}`;

export const popis = {
	id: 'hrnec--hospodareni',
	nadpis: 'Kudy odchází teplo z hrnce ve 3D',
	uvod: 'Podívej se do rozříznutého hrnce. Sleduj, jak se teplo dostane z plotýnky do vody a kudy odchází do kuchyně.',
	zjednoduseni: 'Model je zjednodušený: ohřev je zrychlený, dno je silnější než ve skutečnosti a úbytek vody není vidět. Příkon plotýnky je v obou případech stejný. Každý krok ukazuje jen to, o čem mluví. Vodní pára ve skutečnosti není vidět, proto ji znázorňují tečky. Bílý obláček nad skutečným hrncem je mlha z drobných kapiček a model ho nekreslí.',
	popisObrazu: 'Trojrozměrný model rozříznutého hrnce s vodou na plotýnce. Šipky ukazují vedení tepla dnem, proudění vody, únik tepla nad hladinou a záření vedle plotýnky. Dá se přepnout na hrnec bez poklice a s poklicí.',
	nazevVariant: 'Hrnec',
	varianty: [{ id: 'bez', nazev: 'Bez poklice' }, { id: 'poklice', nazev: 'S poklicí' }],
	vychoziVarianta: 'bez',
	rezNaZacatku: true,
	lupaDole: true,
	vyzva: ['Spusť ohřev', 'Porovnej hrnec bez poklice a s poklicí. Klepni na díl nebo na krok a přečti si, co se děje.'],
	panel: `<style>${styl}</style><div class="ht-panel" role="group" aria-label="Teplota vody a energie ze zásuvky"><div class="ht-pruhy">${pruh('teplota', 'Teplota vody', '#e8590c', [[naTeplote(20), '20\u00a0°C', -50], [naTeplote(100), '100\u00a0°C', -50]])}${pruh('energie', 'Energie odebraná ze zásuvky do vypnutí', '#1971c2', [[naEnergii(vypnuto('poklice')), 's\u00a0poklicí', -100], [naEnergii(vypnuto('bez')), 'bez\u00a0poklice', 0]])}</div><p data-ht="stav" class="ht-stav">Plotýnka je vypnutá, voda je studená.</p><ul class="ht-legenda"><li>${znak(SIPKA, '#e8590c')}teplo, teplejší voda a vzduch</li><li>${znak(SIPKA, '#1864ab')}chladnější voda</li><li>${znak('M4 11h.01M12 5h.01M20 11h.01', '#1864ab')}pára</li><li>${znak(VLNKA, '#c2255c')}záření</li></ul></div>`,
	dily: [
		{ id: 'plotynka', nazev: 'Plotýnka', pohyb: 'hřeje', barva: '#e8590c', rozlozeni: [0, -1.5, 0], stitek: 'dole', stitekPosun: [-2.4, -0.85, 0],
			veta: 'Ohřívá dno hrnce. Část tepla ale vyzařuje vedle hrnce do kuchyně.' },
		{ id: 'hrnec', nazev: 'Hrnec', pohyb: 'stojí', barva: '#adb5bd', rozlozeni: [0, 0, 0], stitek: 'dole', stitekPosun: [-4.5, 0.9, 0],
			veta: 'Jeho dnem prochází teplo z plotýnky do vody. Říkáme tomu vedení tepla.' },
		{ id: 'voda', nazev: 'Voda', pohyb: 'proudí', barva: '#74c0fc', rozlozeni: [0, 3.35, 0], stitek: 'nahore',
			veta: 'Prohřívá se prouděním. Bubliny páry v celém objemu vznikají až při varu.' },
		{ id: 'poklice', nazev: 'Poklice', pohyb: 'leží na hrnci', barva: '#63a088', varianty: ['poklice'], rozlozeni: [ODSTUP, -1.4, 0], stitek: 'nahore',
			veta: 'Zastoupí cestu ohřátému vzduchu a páře. Do kuchyně odejde méně tepla.' },
	],
	kroky: [
		{ nazev: 'Vedení dnem', varianta: 'bez', dily: ['plotynka', 'hrnec'], veta: 'Plotýnka je teplejší než hrnec. Teplo z ní prochází dnem hrnce do vody. To je vedení tepla.' },
		{ nazev: 'Proudění', varianta: 'bez', dily: ['voda'], veta: 'Voda ohřátá u dna stoupá. Chladnější voda klesá ke dnu a ohřeje se také. Voda se prohřívá prouděním.' },
		{ nazev: 'Bez poklice', varianta: 'bez', dily: ['voda'], veta: 'Ohřátý vzduch a pára nad hladinou stoupají vzhůru. Odnášejí teplo pryč do kuchyně.' },
		{ nazev: 'S poklicí', varianta: 'poklice', dily: ['poklice'], veta: 'Poklice zastoupí vzduchu a páře cestu. Do kuchyně odejde méně tepla.' },
		{ nazev: 'Uvaří se dřív', varianta: 'poklice', dily: ['voda', 'poklice'], veta: 'Méně tepla uteče, a voda se proto ohřívá rychleji. Vře dřív a plotýnku můžeš dřív vypnout. Ze zásuvky se vezme méně energie.' },
		{ nazev: 'Záření', varianta: 'poklice', dily: ['plotynka'], veta: 'Část tepla jde z plotýnky zářením rovnou do kuchyně. Hrnec ho nedostane, ani když má poklici.' },
	],
	pohled: { slozeny: [-24, 15], rez: [-14, 11], rozlozeny: [0, 10] },
	nahrada,
};
