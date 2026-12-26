// Družice kolem Země: texty a kroky. Bez three.js, aby šly použít i při sestavení stránky.
// Podtéma: `druzice` = 7. ročník Gravitační síla, `sestka` = 6. ročník Gravitační síla a gravitační pole, `kosmonautika` = 9. ročník Kosmonautika. Texty vycházejí jen z výkladu dané stránky.
import { nahrada } from './nahrada.js';
import * as V from './vypocet.js';

export const BARVY = { F: '#ff5a36', v: '#ffe066', povrch: '#ced4da' }, NAPISY = { F: '#b02a0c', v: '#6b5200', tma: '#2b2a26' };
export const DETI = { modre: ['Modré', '#4dabf7'], cervene: ['Červené', '#ff6b6b'], zelene: ['Zelené', '#69db7c'], zlute: ['Žluté', '#ffd43b'] };
/** Číslo a jednotka zůstanou na jednom řádku. */
export const spoj = (t) => t.replace(/(\d) (?=\d{3}(?!\d))/g, '$1\u00a0').replace(/(\d) (km|kg|N|minut|hodinu)(?![\p{L}])/gu, '$1\u00a0$2');
const dil = (id, nazev, pohyb, barva, veta, varianty, navic) => ({ id, nazev, pohyb, barva, veta: spoj(veta), rozlozeni: [0, 0, 0], ...(varianty && { varianty }), ...navic });
/** Krok: nastav = co se před ním nastaví; od a stoj = odkud a kam se děj přehraje. */
const krok = (varianta, nazev, dily, nastav, od, stoj, trvani, veta) => ({ varianta, nazev, dily, nastav, faze: [od, od], stoj, trvani, veta: spoj(veta) });
const uvnitr = (nazev, dily, od, veta) => krok('uvnitr', nazev, dily, {}, od, od + 0.12, 3.6, veta);

const M = '.m3[data-m3^=druzice]';
const STYL = `${M} [hidden]{display:none!important}
${M} .m3-scena{background:linear-gradient(#141b38,#33437a)}
${M} .dr-panel{box-sizing:border-box;border:2px solid #2b2a26;border-radius:10px;background:#fff;color:#2b2a26;padding:.3rem .7rem;text-align:center;line-height:1.25}
${M} .dr-panel p{margin:0}${M} .dr-panel .dr-hlavni{font-size:1.15em;font-weight:700}
${M} .dr-volby{display:flex;flex-wrap:wrap;gap:.4rem 1.2rem}
${M} .m3-lupa{top:auto;bottom:8px}${M}[data-dr-okno=ven] .m3-lupa{flex-direction:column}
@media(min-width:1000px){${M} .dr-panel,${M} .dr-volby{grid-column:1/3}}
@media(max-width:999px){${M} .m3-varianta{order:-5}${M} .m3-scena{order:-4}${M} .m3-ovladani{order:-3}${M} .dr-volby{order:-2}${M} .dr-panel{order:-1}}
@media(max-width:640px){${M} .m3-hlavni{gap:.35rem}${M} .m3-scena{height:clamp(240px,40vh,320px)}${M} .dr-panel{padding:.15rem .4rem;min-height:5.9rem}${M} .dr-volby .m3-volba{gap:.3rem}${M} .m3-sila{font-size:.78rem;line-height:1.1;padding:0 .25rem}${M} .m3-karta{min-height:8.1rem}}
@media(max-width:374px){${M} .m3-karta{min-height:9.8rem}}
@media(min-width:641px) and (max-width:999px){${M} .dr-panel{min-height:7.4rem}${M} .m3-karta{min-height:14.6rem}}
@media(min-width:821px) and (max-width:999px){${M} .m3-karta{min-height:11.6rem}}
@media(max-width:999px) and (max-height:500px){${M} .m3-sila{font-size:.75rem;line-height:1.05;padding:0 .25rem}}`;
const volba = (pole, nazev, moznosti) => `<div class="m3-volba" role="group" aria-label="${nazev}" data-dr-volba="${pole}"><span>${nazev}:</span>${moznosti.map(([h, t]) => `<button type="button" data-dr-${pole}="${h}" aria-pressed="false">${t}</button>`).join('')}</div>`;
const panel = (volby = '') => `<div class="dr-panel"><style>${STYL}</style><p class="dr-hlavni" data-dr="hlavni"></p><p data-dr="veta"></p></div>${volby ? `<div class="dr-volby">${volby}</div>` : ''}`;
const NENI = 'Velikosti, výšky ani rychlosti nejsou ve skutečném poměru.';
const SIPKY = 'Šipky síly u lodi a u kosmonauta jsou stejně dlouhé, protože ukazují sílu na každý 1 kg. Celou loď přitahuje Země větší silou než kosmonauta.';
const VEN = ['vrh'], POHLED = { slozeny: [16, 12], rozlozeny: [16, 12] };

export const NASTAVENI = {
	druzice: {
		nadpis: 'Gravitační síla ve výšce',
		uvod: spoj('Sleduj, jak se s výškou mění síla, kterou Země přitahuje sondu o hmotnosti 100 kg. Pak se podívej do kosmické lodi.'),
		zjednoduseni: spoj(`Model je zjednodušený. ${NENI} Šipka síly prosvítá Zemí, aby bylo vidět, že míří do jejího středu. Jak se sonda dostane nahoru a co ji tam drží, model neukazuje. Šipka u sondy a šipky u lodi mají každá svoje měřítko. ${SIPKY}`),
		popisObrazu: 'Trojrozměrný model: Země a sonda, která nad ní stoupá a klesá. Šipka síly míří do středu Země a s výškou se zkracuje.',
		vyzva: ['Vyzkoušej to', 'Klepni na Spustit a porovnej sílu dole a nahoře.'],
		nazevVariant: 'Co sledujeme',
		varianty: [{ id: 'vyska', nazev: 'Sonda ve výšce' }, { id: 'uvnitr', nazev: 'V kosmické lodi' }],
		vychoziVarianta: 'vyska', vychoziNastaveni: {},
		panel: panel(),
		dily: [
			dil('zeme', 'Země', 'přitahuje', '#ffffff', 'Přitahuje všechna tělesa ve svém okolí do svého středu.'),
			dil('sonda', 'Sonda', 'mění výšku', '#ffc078', 'Má hmotnost 100 kg. Hmotnost je všude stejná, na povrchu i ve výšce.', ['vyska']),
			dil('stanice', 'Kosmická loď', 'padá', '#dee2e6', 'Na oběžné dráze stále volně padá. Uvnitř je proto stav beztíže.', ['uvnitr']),
			dil('kosmonaut', 'Kosmonaut', 'vznáší se', '#4dabf7', 'Země ho přitahuje. Na nic ale netlačí. Hmotnost má stejnou jako na Zemi.', ['uvnitr']),
			dil('vaha', 'Váha', 'nic neměří', '#ffd43b', 'Kosmonaut na ni netlačí, proto nic nenaměří.', ['uvnitr']),
		],
		kroky: [
			krok('vyska', 'Na povrchu', ['sonda'], {}, V.fazeVysky(1.4, false), 1, 1.6, 'Na povrchu působí gravitační síla nejsilněji. Na sondu je to 100 · 10 = 1 000 N.'),
			krok('vyska', 'Výš', ['sonda'], {}, 0, V.fazeVysky(1.5), 2, 'Sonda je dál od středu Země. Gravitační síla je menší, ale pořád míří do středu Země.'),
			krok('vyska', 'Ještě výš', ['sonda'], {}, V.fazeVysky(1.5), 0.5, 2, 'S rostoucí výškou síla dál slábne. Hmotnost sondy se nezměnila, je to stále 100 kg.'),
			uvnitr('V kosmické lodi', ['stanice', 'kosmonaut'], 0, 'Země přitahuje loď i kosmonauta. Na oběžné dráze padají spolu, proto se kosmonaut v lodi vznáší.'),
			uvnitr('Beztíže', ['kosmonaut', 'vaha'], 0.12, 'Ve stavu beztíže kosmonaut na nic netlačí. Váha pod ním by nic nenaměřila.'),
		],
		pohled: POHLED,
	},
	sestka: {
		nadpis: 'Kam je na Zemi dolů?',
		uvod: 'Postav nahoru jiné dítě a sleduj, kam padá jeho míček. Pak se podívej na vesmírnou stanici.',
		zjednoduseni: spoj(`Model je zjednodušený. ${NENI} Děti jsou obrovské a míčky skáčou pořád stejně vysoko. Šipky síly prosvítají Zemí, aby bylo vidět, že míří do jejího středu. U stanice odpovídají skutečné výšce 400 km. ${SIPKY.replaceAll('lodi', 'stanice').replace('loď', 'stanici')}`),
		popisObrazu: 'Trojrozměrný model: Země a čtyři děti na jejích různých stranách. Každé pouští míček, šipky síly míří do středu Země.',
		vyzva: ['Vyzkoušej to', 'Vyber, které dítě má být nahoře. Pak pusť míčky.'],
		nazevVariant: 'Co sledujeme',
		varianty: [{ id: 'dolu', nazev: 'Kam je dolů' }, { id: 'obeh', nazev: 'Stanice zvenku' }, { id: 'uvnitr', nazev: 'Stanice uvnitř' }],
		vychoziVarianta: 'dolu', vychoziNastaveni: { strana: 'modre' },
		panel: panel(volba('strana', 'Nahoře je dítě', V.STRANY.map((s) => [s, DETI[s][0].toLowerCase()]))),
		dily: [
			dil('zeme', 'Země', 'přitahuje', '#ffffff', 'Přitahuje všechna tělesa kolem sebe do svého středu.'),
			dil('deti', 'Děti', 'stojí', '#74c0fc', 'Každé stojí nohama ke středu Země. Nikdo ze Země nespadne.', ['dolu']),
			dil('micky', 'Míčky', 'padají', '#ffffff', 'Na každé straně Země padají k jejímu středu.', ['dolu']),
			dil('stanice', 'Vesmírná stanice', 'padá', '#dee2e6', 'Létá ve výšce 400 km. Neustále volně padá po oběžné dráze kolem Země.', ['obeh', 'uvnitr']),
			dil('draha', 'Oběžná dráha', 'cesta stanice', '#a5d8ff', 'Po ní se stanice pohybuje kolem Země.', ['obeh']),
			dil('kosmonaut', 'Kosmonaut', 'vznáší se', '#4dabf7', 'Padá spolu se stanicí. Netlačí na podlahu, protože padá i s ní.', ['uvnitr']),
		],
		kroky: [
			krok('dolu', 'Míček padá', ['deti', 'micky'], { strana: 'modre' }, 0, 0.5, 1.5, 'Modré dítě pustilo míček. Spadl dolů, tedy ke středu Země.'),
			krok('dolu', 'Druhá strana', ['deti', 'micky'], { strana: 'zelene' }, 0, 0.5, 1.5, 'Nahoře je zelené dítě. Stojí na opačné straně Země než modré. I jeho míček spadl ke středu Země.'),
			krok('dolu', 'Ze strany', ['deti', 'micky'], { strana: 'cervene' }, 0.5, 1, 1.5, 'Červené dítě má dolů také ke středu Země. Tomuto směru říkáme svislý směr.'),
			krok('obeh', 'Stanice', ['stanice', 'draha'], {}, 0, 0.3, 4, 'Gravitační síla drží stanici na oběžné dráze. Stanice kolem Země neustále volně padá.'),
			uvnitr('Uvnitř', ['stanice', 'kosmonaut'], 0, 'Kosmonaut padá spolu se stanicí, proto se v ní vznáší. Říkáme tomu stav beztíže.'),
			uvnitr('Gravitace', ['kosmonaut'], 0.12, 'Gravitace tu nechybí. Ve výšce 400 km je stále téměř tak silná jako na povrchu.'),
		],
		pohled: POHLED,
	},
	kosmonautika: {
		nadpis: 'Proč družice nespadne',
		uvod: 'Vypusť těleso různou rychlostí a sleduj, jestli Zemi mine. Pak se podívej dovnitř stanice ISS.',
		zjednoduseni: spoj(`Model je zjednodušený. ${NENI} Odpor vzduchu nepočítáme a raketu, která těleso vynesla, neukazujeme. Šipka síly prosvítá Zemí, aby bylo vidět, že míří do jejího středu. Šipky venku a na ISS mají každé svoje měřítko. ${SIPKY.replaceAll('lodi', 'stanice').replace('loď', 'stanici')}`),
		popisObrazu: 'Trojrozměrný model: Země a těleso vypuštěné vodorovně z velké výšky. Pomalé dopadne, dost rychlé Zemi obíhá. Šipky ukazují gravitační sílu a směr letu.',
		vyzva: ['Vyzkoušej to', 'Vyber rychlost a sleduj let.'],
		nazevVariant: 'Co sledujeme',
		varianty: [{ id: 'vrh', nazev: 'Let kolem Země' }, { id: 'uvnitr', nazev: 'Uvnitř ISS' }],
		vychoziVarianta: 'vrh', vychoziNastaveni: { rychlost: 'pomalu' },
		panel: panel(volba('rychlost', 'Rychlost', [['pomalu', 'malá'], ['rychleji', 'větší'], ['druzice', 'jako družice']])),
		dily: [
			dil('zeme', 'Země', 'přitahuje', '#ffffff', 'Její povrch je kulatý. Pod dost rychlou družicí se zakřivuje stejně rychle, jako družice padá.'),
			dil('sonda', 'Těleso', 'padá', '#ffc078', 'Žádný motor mu neběží. Gravitační síla Země mu stále zatáčí dráhu.', VEN),
			dil('draha', 'Dráha', 'cesta tělesa', '#a5d8ff', 'Silná čára je kus, který už těleso uletělo. Tenké čáry jsou dráhy pro všechny tři rychlosti.', VEN),
			dil('stanice', 'Stanice ISS', 'padá', '#dee2e6', 'Létá asi 400 km nad Zemí. Jeden oblet trvá asi 90 minut.', ['uvnitr']),
			dil('kosmonaut', 'Kosmonaut', 'vznáší se', '#4dabf7', 'Padá kolem Země stejně rychle jako stanice. Jeho hmotnost se nemění.', ['uvnitr']),
			dil('vaha', 'Váha', 'ukazuje nulu', '#ffd43b', 'Kosmonaut netlačí na podlahu ani na váhu.', ['uvnitr']),
		],
		kroky: [
			krok('vrh', 'Malá rychlost', ['sonda', 'draha'], { rychlost: 'pomalu' }, 0, V.fazeDopadu('pomalu') + 0.08, 2.6, 'Pomalé těleso letí obloukem a dopadne na Zem.'),
			krok('vrh', 'Větší rychlost', ['sonda', 'draha'], { rychlost: 'rychleji' }, 0, V.fazeDopadu('rychleji') + 0.05, 4, 'Rychlejší těleso doletí dál. Pořád ale dopadne.'),
			krok('vrh', 'Družice', ['sonda', 'draha'], { rychlost: 'druzice' }, 0, 0.8, 9, 'Dost rychlá družice padá, ale Zemi míjí. Blízko Země letí asi 28 000 km za hodinu.'),
			uvnitr('Na ISS', ['stanice', 'kosmonaut'], 0, 'I stanice ISS je družice. Kosmonaut padá kolem Země spolu s ní, proto se v ní vznáší.'),
			uvnitr('Gravitace', ['kosmonaut'], 0.12, 'Gravitace na ISS nechybí. Má asi devět desetin síly jako na povrchu Země.'),
			uvnitr('Stav beztíže', ['kosmonaut', 'vaha'], 0.24, 'Kosmonaut netlačí na podlahu a váha pod ním by ukázala nulu. Hmotnost kosmonauta se nemění.'),
		],
		pohled: POHLED,
	},
};

/** Výzva v kartě, když není nic vybrané; mluví jen o tom, co je v daném pohledu k ovládání. */
export const VYZVY = { dolu: 'Vyber, které dítě má být nahoře. Pak pusť míčky.', obeh: 'Klepni na Spustit a sleduj šipku síly.', vyska: 'Klepni na Spustit a porovnej sílu dole a nahoře.', vrh: 'Vyber rychlost a sleduj let.', uvnitr: 'Klepni na Spustit a sleduj kosmonauta.' };
/** Věty pod obrazem. jede = obraz se právě hýbe; o pohybu se mluví jen tehdy. */
export const VETY = {
	dolu: (q, jede) => (jede ? ['Míčky padají ke středu Země', 'Od povrchu se odrazí a padají znovu.'] : ['Dolů je ke středu Země', 'Platí to pro děti na všech stranách.']),
	obeh: (q, jede) => (jede ? ['Stanice padá a obíhá Zemi', 'Síla ji drží na oběžné dráze.'] : ['Síla míří do středu Země', 'Spusť pohyb a sleduj její let.']),
	vyska: (q, jede) => (q.dole && !jede ? ['Fg = 100 · 10 = 1 000 N', 'Na povrchu je síla největší.'] : jede ? (q.nahoru ? ['Sonda stoupá, síla slábne', 'Hmotnost je pořád 100 kg.'] : ['Sonda klesá, síla roste', 'Hmotnost je pořád 100 kg.']) : ['Síla je menší než 1 000 N', 'Hmotnost je pořád 100 kg.']),
	vrh: (q, jede) => (q.dopadlo ? ['Těleso dopadlo', q.id === 'pomalu' ? 'Zkus větší rychlost.' : 'Doletělo dál, ale Zemi neminulo.'] : q.id === 'druzice' ? (jede ? ['Družice padá, ale Zemi míjí', 'Povrch Země se pod ní zakřivuje.'] : ['Síla míří do středu Země', 'Spusť pohyb. Mine družice Zemi?']) : jede ? ['Těleso letí a padá k Zemi', 'Gravitační síla mu zatáčí dráhu.'] : ['Síla míří do středu Země', 'Spusť pohyb. Kam těleso doletí?']),
	uvnitr: (q, jede, co) => (jede ? [`${co} i kosmonaut padají`, 'Letíme s nimi, proto se Země hýbe.'] : ['Síla míří do středu Země', `Působí na ${co === 'Loď' ? 'loď' : 'stanici'} i na kosmonauta.`]),
};

export function popisPro(nastaveni = 'druzice') {
	return { id: nastaveni === 'druzice' ? 'druzice' : 'druzice--' + nastaveni, nastaveni, ...NASTAVENI[nastaveni], bez: ['rez', 'rozlozeni'], chodRusiKrok: true, lupaDole: true, proud: 'Šipky', nahrada: () => nahrada(nastaveni) };
}
export const popis = popisPro();
