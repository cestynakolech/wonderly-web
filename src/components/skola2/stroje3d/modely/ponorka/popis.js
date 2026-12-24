// Ponorka s vyrovnávacími nádržemi: texty a kroky. Bez three.js.
// Texty vycházejí jen z výkladu stránky Tělesa stejnorodá a nestejnorodá, 7. ročník (oddíl Proč se ponorka potápí, vynořuje a vznáší; čísla z oddílu Pro zvídavé).
import { nahrada } from './nahrada.js';
import { DOBA, ROZLOZENI, ponorka } from './fyzika.js';

// jádro měří díly za plavby, v rozloženém stavu ale ponorka stojí na místě: jmenovky se o ten rozdíl posunou
const plavba = Array.from({ length: 8 }, (_, i) => ponorka(i / 8).y), NAD = -Math.max(...plavba), POD = -Math.min(...plavba), N = ROZLOZENI.nadrze;
const MISTA = { // [posun dílu, kde je jmenovka, její posun]
	trup: [ROZLOZENI.trup, 'nahore', [0, NAD, 0]], nadrze: [[0, N[1], 0], 'dole', [0, POD + 1.1, 0]],
	voda: [[0, N[1], 0], 'nahore', [-1.55 - N[0], NAD, 0]], vzduch: [[0, N[1], 0], 'nahore', [1.55 + N[0], NAD, 0]], more: [[0, 0, 0], 'nahore', [0, 0, 0]],
};
const dil = (id, nazev, pohyb, barva, veta, odkryj) => ({ id, nazev, pohyb, barva, veta, odkryj, rozlozeni: MISTA[id][0], stitek: MISTA[id][1], stitekPosun: MISTA[id][2] });
/** od, stoj, konec = sekundy děje; krok se přehrává stejně rychle jako celý děj. */
const krok = (nazev, dily, od, stoj, konec, veta) => ({ nazev, dily, faze: [od / DOBA, konec / DOBA], stoj: stoj / DOBA, trvani: stoj - od, veta });

export const popis = {
	id: 'ponorka',
	nadpis: 'Ponorka s vyrovnávacími nádržemi ve 3D',
	uvod: 'Sleduj, co udělá ponorka, když do nádrží napustí vodu a když ji zase nahradí vzduchem.',
	zjednoduseni: 'Model je zjednodušený: ponorka jen plove, klesá, vznáší se a stoupá, lodní šroub stojí a všechno běží rychleji než ve skutečnosti. V řezu chybí přední polovina ponorky i vody. Hmotnost a objem ponorky jsou zvolené tak, aby se dobře počítalo. Vzduch v nádržích je tak lehký, že jeho hmotnost nepočítáme. Čím delší šipka síly, tím větší síla.',
	popisObrazu: 'Trojrozměrný model ponorky v řezu. Uvnitř trupu jsou dvě vyrovnávací nádrže, ve kterých je voda, nebo vzduch.',
	rezNaZacatku: true, chodRusiKrok: true,
	panel: `<style>
[data-m3=ponorka] .m3-jmeno:nth-child(5),[data-m3=ponorka].bez-voda .m3-jmeno:nth-child(3),[data-m3=ponorka].bez-vzduch .m3-jmeno:nth-child(4){display:none}
[data-m3=ponorka] .m3-pocet{display:grid;grid-template-columns:repeat(3,auto) 1fr;gap:.1rem 1.4rem;align-items:center;border:2px solid #2b2a26;border-radius:10px;background:#fff;padding:.3rem .8rem}
[data-m3=ponorka] .m3-pocet p{margin:0;line-height:1.2;font-size:1rem}
[data-m3=ponorka] .m3-pocet b{display:block;font-size:1.25em;white-space:nowrap}
@media(min-width:1000px){[data-m3=ponorka] .m3-pocet{grid-column:1/3}}
/* do 999 px: posuvník rozložení hned pod obrazem, aby byl při tažení vidět model; panel, Spustit a Řez zůstanou za ním */
@media(max-width:999px){[data-m3=ponorka] .m3-hlavni{grid-template-columns:auto minmax(0,1fr)}[data-m3=ponorka] .m3-hlavni>*{grid-column:1/-1}[data-m3=ponorka] .m3-scena{order:-2}[data-m3=ponorka] .m3-ovladani{display:contents}[data-m3=ponorka] .m3-posuv{grid-column:1/-1;order:-1}[data-m3=ponorka] .m3-ovladani>button{justify-self:start}}
@media(max-width:640px){[data-m3=ponorka] .m3-ovladani>button{order:3}}
@media(max-width:640px){[data-m3=ponorka] .m3-pocet{grid-template-columns:repeat(3,auto);justify-content:space-between;gap:.1rem .5rem;padding:.25rem .6rem}[data-m3=ponorka] .m3-pocet p{font-size:.85rem}[data-m3=ponorka] .m3-pocet .m3-soud{grid-column:1/4}}
</style><div class="m3-pocet" role="group" aria-label="Hmotnost, objem a průměrná hustota ponorky"><p>hmotnost<b data-p="kg">4 000 kg</b></p><p>objem<b>5 m³</b></p><p>průměrná hustota<b data-p="hustota">800 kg/m³</b></p><p class="m3-soud">Je <strong data-p="soud">menší než</strong> hustota vody (1&nbsp;000&nbsp;kg/m³).</p></div>`,
	nazevDilu: 'Co v modelu vidíš',
	dily: [
		dil('trup', 'Trup', 'objem se nemění', '#f2b01e', 'Je dutý. Ať je v nádržích voda, nebo vzduch, objem ponorky zůstává stejný.'),
		dil('nadrze', 'Vyrovnávací nádrže', 'jsou v trupu', '#6b7785', 'Říká se jim také balastní nádrže. Ponorka do nich napouští vodu, nebo vzduch.', ['trup']),
		dil('voda', 'Voda v nádržích', 'přitéká a odtéká', '#1c7ed6', 'Když ji ponorka napustí, její hmotnost se zvětší. Když ji vypustí, hmotnost se zmenší.', ['trup', 'nadrze']),
		dil('vzduch', 'Vzduch v nádržích', 'střídá se s vodou', '#ffffff', 'Je mnohem lehčí než stejný objem vody. S nádržemi plnými vzduchu má ponorka nejmenší hmotnost.', ['trup', 'nadrze']),
		dil('more', 'Voda kolem ponorky', 'nadnáší ponorku', '#74c0fc', 'Působí na ponorku vztlakovou silou. Hustota vody je 1 000 kg/m³.'),
	],
	kroky: [
		krok('Plove na hladině', ['vzduch'], 0, 2, 3, 'V nádržích je vzduch. Průměrná hustota ponorky je menší než hustota vody, a proto ponorka plove.'),
		krok('Napouští vodu', ['voda'], 3, 9.1, 9.1, 'Do nádrží teče voda. Hmotnost ponorky se zvětšuje, ale její objem zůstává stejný. Průměrná hustota roste.'),
		krok('Klesá', ['voda'], 9.1, 11.4, 11.5, 'Nádrže jsou plné vody. Průměrná hustota ponorky je větší než hustota vody, a proto ponorka klesá.'),
		krok('Vznáší se', ['voda', 'vzduch'], 11.5, 21, 22, 'Ponorka vypustí část vody. Při správném poměru vody a vzduchu jsou vztlaková a tíhová síla stejně velké. Ponorka pak neklesá ani nestoupá.'),
		krok('Stoupá', ['vzduch'], 22, 28, 33, 'Ponorka vypustí zbytek vody a nahradí ji vzduchem. Průměrná hustota je zase menší než hustota vody, a proto ponorka stoupá.'),
	],
	pohled: { slozeny: [-16, 9], rozlozeny: [-20, 10] },
	nahrada,
};
