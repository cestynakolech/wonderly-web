// Teploměry a termostat: texty, kroky a panely dvou nastavení. Bez three.js, aby šly použít i při sestavení stránky.
// Učivo je z výkladu podtémat Teplota a její měření a Teplotní roztažnost (6. ročník).
import { ROZSAH, TERMOSTAT, stupne, naPruhu } from './vypocet.js';
import { nahrada } from './nahrada.js';

export const BARVY = { lih: '#e03131', vic: '#f08c00', mene: '#868e96', cidlo: '#40c057', proud: '#ffe066' };
const M = '.m3[data-m3^=teplomery]', NALEZATO = '@media(min-width:560px) and (max-width:999px) and (max-height:500px) and (orientation:landscape)';
const STYL = `${M} .te-panel{border:2px solid #2b2a26;border-radius:10px;background:#fff;color:#2b2a26;padding:.35rem .7rem;display:grid;gap:.2rem .9rem;grid-template-columns:minmax(0,1fr);line-height:1.2;align-content:start}
${M} .te-panel p{margin:0}
${M} .te-panel label{display:block;font-weight:700}${M} .te-panel input{display:block;width:100%;height:44px;margin:0;accent-color:#e8590c;cursor:pointer;touch-action:pan-y}
${M} [data-akce=chod]{min-width:8.5em}${M} .m3-lupa{top:auto;bottom:8px}
${M} .te-konce{display:flex;justify-content:space-between;font-size:.85em;margin-top:-.5rem;font-weight:400}
${M} .te-stav{font-weight:700;min-height:2.4em}
${M} .te-pasek{display:grid;gap:.1rem;align-content:start}
${M} .te-pruh{position:relative;height:1.1em;margin-bottom:.45em;border:2px solid #2b2a26;border-radius:6px;background:#fff}${M} .te-pruh>b{display:block;height:100%;border-radius:3px;background:repeating-linear-gradient(90deg,#ff922b 0 8px,#ffc078 8px 12px)}
${M} .te-pruh>i{position:absolute;top:-4px;bottom:-6px;width:4px;margin-left:-2px;background:#1864ab}${M} .te-znacka{text-align:right;white-space:nowrap;color:#1864ab;font-weight:700;font-size:.9em;line-height:1.1}
@media(max-width:640px){${M} .m3-karta{min-height:7rem}}@media(max-width:520px){${M} .m3-karta{min-height:9rem}}@media(max-width:400px){${M} .m3-karta{min-height:10.2rem}}@media(max-width:350px){${M} .m3-karta{min-height:11.6rem}${M} .te-stav{min-height:3.6em}}
@media(min-width:641px){${M}[data-m3=teplomery--termostat] .te-panel{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}${M} .te-stav{grid-column:1/-1}}
@media(min-width:1000px){${M} .m3-hlavni{grid-template-rows:auto auto auto}${M} .m3-dily{grid-row:2/4}${M} .te-panel{grid-column:1;grid-row:3}${M} .m3-karta{min-height:11rem}}
@media(max-width:999px){${M} .m3-jmeno i{display:none}${M} .m3-popisky .m3-jmeno{padding:0;border-radius:50%}}
@media(min-width:641px) and (max-width:999px){${M} .m3-karta{min-height:14.2rem;box-sizing:border-box}}@media(min-width:700px) and (max-width:999px){${M} .m3-karta{min-height:11.8rem}}@media(min-width:820px) and (max-width:999px){${M} .m3-karta{min-height:9.7rem}}
@media(max-width:999px){${M} .m3-hlavni{display:flex;flex-wrap:wrap;column-gap:.5rem}${M} .m3-hlavni>*{flex:0 0 100%;min-width:0;box-sizing:border-box}${M} .m3-scena{order:-3;flex-basis:calc(100% - 6px);box-sizing:content-box}${M} .m3-ovladani{display:contents}${M} .m3-posuv{flex:0 0 100%;order:-2}${M} .te-panel{order:-1}}
@media(max-width:640px){${M} .m3-scena{flex-basis:calc(100vw - 16px);box-sizing:border-box}${M} .m3-ovladani>*{order:3}${M} .m3-posuv{order:-2}${M} .m3-popisky .m3-sila{font-size:.76rem;line-height:1.1;padding:0 .25rem}}
${NALEZATO}{${M} .m3-scena{flex:0 0 calc(62% - .5rem - 6px);width:auto;margin-left:0;box-sizing:content-box;order:-4}${M} .te-panel{order:-3;flex:0 0 38%;grid-template-columns:minmax(0,1fr);align-content:space-evenly;padding:.2rem .6rem;font-size:.9rem}${M}[data-m3=teplomery--termostat] .te-panel{grid-template-columns:minmax(0,1fr)}${M} .te-stav{min-height:3.65em}${M} .m3-popisky .m3-sila{font-size:12.5px;line-height:1.1;padding:0 .2rem}${M} .m3-popisky .m3-jmeno{font-size:13px}${M} .m3-lupa button{width:44px;height:44px;min-height:44px}${M} .m3-lupa{bottom:4px;right:4px}}`;

export const vetaTeplomery = (t) => `Všechny tři teploměry ukazují ${stupne(t)}.`;
export const vetaTermostat = (sepnuto, jede) => (jede ? (sepnuto ? 'Obvod je sepnutý, topné těleso hřeje.' : 'Pásek se ohnul, obvod je rozpojený.') : `Děj stojí. Obvod je ${sepnuto ? 'sepnutý' : 'rozpojený'}.`);

const N = TERMOSTAT.nastaveni;
const PANELY = {
	teplomery: `<div class="te-panel"><style>${STYL}</style><label>Teplota vzduchu: <span data-te="udaj">${stupne(ROZSAH.zacatek)}</span><input type="range" min="${ROZSAH.od}" max="${ROZSAH.do}" step="1" value="${ROZSAH.zacatek}" aria-valuetext="${stupne(ROZSAH.zacatek)}" data-te="posuvnik"></label><p class="te-stav" data-te="stav">${vetaTeplomery(ROZSAH.zacatek)}</p></div>`,
	termostat: `<div class="te-panel"><style>${STYL}</style><label>Nastavená teplota<input type="range" min="${N.od}" max="${N.do}" step="5" value="${N.zacatek}" aria-valuetext="střední" data-te="posuvnik"><span class="te-konce" aria-hidden="true"><span>nižší</span><span>vyšší</span></span></label>
<div class="te-pasek" aria-hidden="true"><strong>Teplota pásku</strong><div class="te-pruh"><b data-te="teplota" style="width:3%"></b><i data-te="znacka" style="left:${naPruhu(N.zacatek)}%"></i></div><span class="te-znacka">nastavená teplota</span></div>
<p class="te-stav" data-te="stav">${vetaTermostat(true, false)}</p></div>`,
};

const dil = (id, nazev, pohyb, barva, rozlozeni, stitek, veta, stitekPosun) => ({ id, nazev, pohyb, barva, rozlozeni, stitek, veta, ...(stitekPosun && { stitekPosun }) });
const krok = (nazev, dily, veta, navic) => ({ nazev, dily, veta, odkryj: [], ...navic });

const NASTAVENI = {
	teplomery: {
		id: 'teplomery',
		nadpis: 'Teploměry zevnitř',
		uvod: 'Tři různé teploměry měří stejný vzduch. Měň jeho teplotu a sleduj, co se v každém z nich děje.',
		zjednoduseni: 'Model je zjednodušený. Trubička a hrot s čidlem jsou rozříznuté, aby bylo vidět dovnitř. Skutečný pásek mívá víc závitů a skutečné teploměry se ustálí až za několik minut. Rtuťový teploměr funguje stejně jako lihový.',
		popisObrazu: 'Trojrozměrný model tří teploměrů vedle sebe. Vlevo kapalinový se sloupcem lihu, uprostřed bimetalový se stočeným páskem a ručičkou, vpravo digitální s čidlem a displejem.',
		vyzva: ['Vyzkoušej to', 'Posuvníkem měň teplotu vzduchu, nebo pusť kroky. Klepnutím do modelu zjistíš, co v něm je.'],
		nazevDilu: 'Části teploměrů',
		dily: [
			dil('sklo', 'Skleněná trubička', 'stojí', '#a5d8ff', [-0.3, 0, 0], 'nahore', 'Je tenká a dole má nádobku. Nádobka i část trubičky jsou naplněné lihem.'),
			dil('lih', 'Obarvený líh', 'stoupá a klesá', '#fa5252', [-0.3, 0, 0], 'dole', 'Zahřátím se roztahuje, a tak sloupec stoupá. Ochlazením se smršťuje a sloupec klesá.', [0, -0.25, 0]),
			dil('stupnice', 'Stupnice', 'stojí', '#fdfcf7', [-1.75, 0, 0], 'nahore', 'Teplotu čteme u konce sloupce. Měřicí rozsah tohoto teploměru je od \u221230\u00a0°C do 50\u00a0°C.'),
			dil('pasek', 'Bimetalový pásek', 'stáčí se a odmotává', BARVY.vic, [-1.05, -2.15, 0], 'dole', 'Dva pevně spojené pásy z různých kovů. Oranžový se teplem roztahuje víc, a proto se stočený pásek odmotává.'),
			dil('rucicka', 'Ručička', 'otáčí se', '#8d99a6', [1.95, -1.8, 0], 'dole', 'Je připevněná ke konci pásku. Když se pásek zahřeje, otočí se doprava, když se ochladí, doleva.', [-1.1, -0.45, 0]),
			dil('kruh', 'Kruhová stupnice', 'stojí', '#ced4da', [0, 1.0, 0], 'nahore', 'Teplotu ukazuje ručička. Měřicí rozsah tohoto teploměru je od \u221250\u00a0°C do 50\u00a0°C.'),
			dil('cidlo', 'Elektronické čidlo', 'měří teplotu', BARVY.cidlo, [1.7, 0.3, 0], 'dole', 'Je v hrotu teploměru. Měří teplotu toho, čeho se hrot dotýká, tady vzduchu.'),
			dil('displej', 'Displej', 'ukazuje číslo', '#dbe4c9', [0.75, 0.5, 0], 'nahore', 'Teplotu ukazuje rovnou číslem, nemusíme ji odečítat na stupnici.'),
		],
		kroky: [
			krok('Stejný vzduch', ['lih', 'rucicka', 'displej'], 'Všechny tři teploměry měří stejný vzduch. Ukazují proto stejnou teplotu, i když každý funguje jinak.', { od: 25, do: 20 }),
			krok('Kapalina se roztahuje', ['lih', 'stupnice'], 'Vzduch je teplejší a líh se od něj zahřívá. Zahřátý líh se roztahuje, a proto sloupec v trubičce stoupá.', { od: 20, do: 45 }),
			krok('Kapalina se smršťuje', ['lih', 'stupnice'], 'Vzduch je chladnější a líh se ochlazuje. Smršťuje se, a proto sloupec klesá.', { od: 45, do: 10 }),
			krok('Pásek se odmotává', ['pasek', 'rucicka'], 'Každý ze dvou kovů se teplem roztahuje jinak. Stočený pásek se proto odmotává a otáčí ručičkou doprava.', { od: 10, do: 40 }),
			krok('Čidlo a displej', ['cidlo', 'displej'], 'Vzduch se ochladil. Elektronické čidlo v hrotu měří teplotu a displej ji ukazuje číslem.', { od: 40, do: 0 }),
			krok('Pod nulou', ['lih', 'rucicka', 'displej'], 'Při 0\u00a0°C taje led. Teď je vzduch chladnější. Konec sloupce klesá pod nulu, ručička jde vlevo od nuly a displej ukazuje znaménko minus.', { od: 0, do: -15 }),
		],
		pohled: { slozeny: [-8, 3], rozlozeny: [-8, 3] },
	},
	termostat: {
		id: 'teplomery--termostat',
		nadpis: 'Termostat zevnitř',
		uvod: 'Termostat udržuje nastavenou teplotu, třeba v žehličce nebo troubě. Sleduj, jak pásek ze dvou kovů sám zapíná a vypíná topení.',
		zjednoduseni: 'Model je zjednodušený. Pásek se ve skutečnosti ohne jen málo a celý děj trvá déle. Žluté kuličky ukazují, že obvodem prochází proud.',
		popisObrazu: 'Trojrozměrný model termostatu. Pásek ze dvou kovů je vlevo upevněný, jeho volný konec se vpravo opírá o kontakt. Nad páskem je topné těleso.',
		vyzva: ['Vyzkoušej to', 'Spusť děj a sleduj volný konec pásku. Posuvníkem změníš nastavenou teplotu.'],
		nazevDilu: 'Části termostatu',
		dily: [
			dil('mene', 'Kov 1', 'roztahuje se méně', BARVY.mene, [0, -0.95, 0], 'dole', 'S kovem 2 je pevně spojený. Roztahuje se méně, a tak se zahřátý pásek ohýbá na jeho stranu.', [-1.7, 0, 0]),
			dil('vic', 'Kov 2', 'roztahuje se více', BARVY.vic, [0, 0, 0], 'nahore', 'Při zahřátí se roztahuje víc než kov 1. Je proto na vnější straně ohybu.', [-1.4, 0, 0]),
			dil('kontakty', 'Kontakty', 'dotýkají se, nebo ne', '#dee2e6', [1.0, 0.3, 0], 'dole', 'Když se dotýkají, je obvod sepnutý. Když je mezi nimi mezera, je rozpojený.', [1.0, 0, 0]),
			dil('kolecko', 'Nastavovací kolečko', 'otáčí se', '#4dabf7', [1.0, 1.1, 0], 'nahore', 'Šroubem posouvá horní kontakt. Pro vyšší teplotu je kontakt níž.'),
			dil('teleso', 'Topné těleso', 'hřeje', '#e8590c', [0, 0.5, 0], 'nahore', 'Hřeje, když jím prochází proud. Po rozpojení obvodu chladne.'),
			dil('vodice', 'Vodiče', 'vedou proud', '#fa5252', [0, 2.2, 0], 'nahore', 'Spojují přívod, pásek, kontakty a topné těleso do jednoho obvodu.'),
			dil('drzak', 'Držák', 'stojí', '#b08043', [-0.9, -0.2, 0], 'dole', 'Drží jeden konec pásku. Druhý konec je volný a může se ohýbat.'),
		],
		kroky: [
			krok('Obvod je sepnutý', ['kontakty', 'teleso'], 'Pásek je studený a opírá se o kontakt. Obvodem prochází proud a topné těleso začíná hřát.'),
			krok('Pásek se zahřívá', ['vic', 'mene', 'teleso'], 'Topné těleso zahřívá i pásek. Pásek se zatím opírá o kontakt, a tak je obvod pořád sepnutý.'),
			krok('Pásek se ohýbá', ['vic', 'mene'], 'Pásek dosáhl nastavené teploty. Oranžový kov se roztahuje víc než šedý, a proto se pásek ohýbá dolů a rozpojí obvod.'),
			krok('Obvod je rozpojený', ['kontakty', 'teleso'], 'Mezi kontakty je mezera a proud neprochází. Topné těleso chladne a po něm i pásek.'),
			krok('Obvod se zase sepne', ['kontakty', 'vic', 'mene'], 'Pásek chladne a narovnává se. Jakmile se znovu dotkne kontaktu, obvod se sepne a topné těleso zase hřeje.'),
			krok('Vyšší teplota', ['kolecko', 'kontakty'], 'Kolečko posunulo kontakt níž. Pásek se teď musí zahřát víc, než se od kontaktu oddálí.'),
		],
		pohled: { slozeny: [-10, 9], rozlozeny: [-10, 7] },
	},
};

export function popisPro(nastaveni = 'teplomery') {
	return { ...NASTAVENI[nastaveni], panel: PANELY[nastaveni], bez: ['rez'], nahrada: () => nahrada(nastaveni) };
}
export const popis = popisPro();
