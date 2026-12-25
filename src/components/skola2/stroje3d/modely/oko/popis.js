// Oko: texty a kroky dvou nastavení. Bez three.js, aby šly použít i při sestavení stránky.
// Texty vycházejí jen z výkladu a kvízů stránek Oko a vady oka (oko) a Vnímání barev (sitnice), 7. ročník.
import { nahrada } from './nahrada.js';
import { ROZLOZENI } from './tvar.js';

const dil = (id, nazev, pohyb, barva, veta, varianty) => ({ id, nazev, pohyb, barva, veta, rozlozeni: ROZLOZENI[id]?.posun ?? [0, 0, 0], stitek: ROZLOZENI[id]?.stitek ?? 'nahore', ...(varianty && { varianty }) });
const krok = (varianta, nazev, dily, stav, veta) => ({ varianta, nazev, dily, stav, veta });
const bunky = (nazev, dily, svetla, veta) => ({ nazev, dily, stav: { svetla }, veta });

const STYL = `.m3 .ok-panel{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:.4rem}
.m3 .ok-panel button{line-height:1.1;padding:.2rem .4rem}
.m3 .ok-panel button i{display:inline-block;width:.75em;height:.75em;margin-right:.35em;border:2px solid #2b2a26;border-radius:50%;vertical-align:-.05em}
.m3-scena .ok-okno{position:absolute;left:8px;bottom:8px;box-sizing:border-box;border:2px solid #2b2a26;border-radius:10px;background:#fff;color:#2b2a26;pointer-events:none;font-weight:700;font-size:.82rem;line-height:1.15;text-align:center}
.m3-scena .ok-sitnice{display:grid;grid-template-columns:auto auto;column-gap:7px;padding:3px 8px 3px 3px;text-align:left}.m3-scena .ok-sitnice canvas{grid-row:1/3;display:block;width:clamp(76px,12vh,130px);height:auto;aspect-ratio:1;cursor:default}.m3-scena .ok-sitnice b{align-self:end}
.m3-scena .ok-barva{display:flex;align-items:center;gap:.5rem;padding:.25rem .6rem .25rem .3rem;font-size:1rem;text-align:left}.m3-scena .ok-barva i{flex:none;width:2.3rem;height:2.3rem;border:2px solid #2b2a26;border-radius:8px}
.m3-scena.ok-tma{background:linear-gradient(#2c3440,#4a5460)}
@media(min-width:1000px){.m3 .ok-panel{grid-column:1/3}}
@media(max-width:999px){.m3[data-m3^=oko] .m3-ovladani{display:contents}.m3[data-m3^=oko] .m3-lupa{top:auto;bottom:8px}.m3[data-m3$=sitnice] .m3-lupa{top:8px;bottom:auto}.m3[data-m3^=oko] .m3-posuv{order:0}.m3[data-m3^=oko] .ok-panel{order:1}.m3[data-m3^=oko] .m3-karta{order:2}.m3[data-m3^=oko] .m3-postup{order:3}.m3[data-m3^=oko] .m3-dily{order:5}.m3[data-m3^=oko] [data-akce=chod],.m3[data-m3^=oko] [data-akce=rez]{order:4;justify-self:start}.m3[data-m3^=oko] [data-akce=rez]{justify-self:end;align-self:end;height:44px;margin-top:calc(-44px - .6rem)}}
@media(min-width:641px) and (max-width:999px){.m3[data-m3^=oko] .m3-postup button{font-size:.92rem;padding:.3rem .5rem}}
@media(max-width:640px){.m3 .ok-panel{gap:.25rem}.m3 .ok-panel button{font-size:.88rem;padding:.1rem 0}.m3 .ok-panel button i{width:.6em;height:.6em;margin-right:.2em}.m3-scena .ok-barva{font-size:.92rem;gap:.35rem}}
@media(max-width:999px) and (max-height:500px),(min-width:641px) and (max-height:790px),(min-width:1000px) and (max-width:1160px){.m3 .m3-jmeno i{display:none}.m3 .m3-popisky .m3-jmeno{padding:0;border-radius:50%}}
@media(max-width:360px){.m3-scena .ok-sitnice{padding:2px 4px 2px 2px;column-gap:4px;font-size:.75rem}.m3-scena .ok-sitnice canvas{width:46px}}`;
const panel = (nazev, tlacitka) => `<div class="ok-panel" style="--n:${tlacitka.length}" role="group" aria-label="${nazev}"><style>${STYL}</style>${tlacitka.map(([id, t, barva]) => `<button type="button" data-ok="${id}" aria-pressed="false">${barva ? `<i style="background:${barva}"></i>` : ''}${t}</button>`).join('')}</div>`;

export const NASTAVENI = {
	oko: {
		nadpis: 'Oko zevnitř',
		uvod: 'Podívej se, kudy v oku prochází světlo a kde vznikne obraz. Pak zkus krátkozraké a dalekozraké oko a pomoz jim brýlemi.',
		lupaDole: true,
		zjednoduseni: 'Model je zjednodušený: předmět je ve skutečnosti mnohem dál a oko je proti němu menší. Kreslíme jen paprsky z nejvyššího a nejnižšího bodu předmětu. Žluté kuličky ukazují, kudy světlo postupuje. Změna tvaru čočky je zvětšená.',
		popisObrazu: 'Trojrozměrný model oka v řezu. Paprsky od předmětu procházejí čočkou a na sítnici vytvoří převrácený obraz.',
		nazevVariant: 'Oko',
		varianty: [{ id: 'zdrave', nazev: 'Zdravé' }, { id: 'kratko', nazev: 'Krátkozraké' }, { id: 'daleko', nazev: 'Dalekozraké' }],
		vychoziVarianta: 'zdrave',
		vyzva: ['Vyzkoušej to', 'Přepínej, na co se oko dívá, nebo pusť kroky. Klepnutím do modelu zjistíš, co v oku je.'],
		textChodu: ['▶ Pustit světlo', '■ Zastavit světlo'],
		panel: panel('Na co se oko dívá a brýle', [['strom', 'Vzdálený strom'], ['kvetina', 'Blízká květina'], ['bryle', 'Nasadit brýle']]),
		rezNaZacatku: true,
		dily: [
			dil('rohovka', 'Rohovka', 'průhledná', '#a5d8ff', 'Je to průhledný ochranný obal oka. Nasměruje paprsky k čočce.'),
			dil('komora', 'Komorová voda', 'průhledná', '#d0ebff', 'Je za rohovkou. Chrání oko před zvýšeným tlakem zvenčí.'),
			dil('duhovka', 'Duhovka se zornicí', 'jako clona', '#a9713f', 'Zornice je otvor v duhovce. Při silném světle se zužuje, při slabém rozšiřuje.'),
			dil('cocka', 'Čočka', 'mění zakřivení', '#4dabf7', 'Je to pružná spojka. Na blízko se zakulatí, na dálku je zploštělá.'),
			dil('sklivec', 'Sklivec', 'průhledný', '#e3f4ea', 'Je to průhledná výplň oka mezi čočkou a sítnicí.'),
			dil('sitnice', 'Sítnice', 'vzniká na ní obraz', '#b197fc', 'Je to vrstva citlivá na světlo. Jsou na ní tyčinky a čípky.'),
			dil('stena', 'Stěna oka', 'drží tvar', '#ced4da', 'Vzadu na její vnitřní straně je sítnice.'),
			dil('nerv', 'Zrakový nerv', 'vede do mozku', '#faa2c1', 'Přenáší podráždění ze sítnice do mozku. Mozek vjem zpracuje.'),
			dil('rozptylka', 'Brýle s rozptylkou', 'záporné dioptrie', '#ffd43b', 'Rozptylka je uprostřed tenčí než na okraji. Pomáhá krátkozrakému oku.', ['kratko']),
			dil('spojka', 'Brýle se spojkou', 'kladné dioptrie', '#ffd43b', 'Spojka je uprostřed tlustší než na okraji. Pomáhá dalekozrakému oku.', ['daleko']),
		],
		kroky: [
			krok('zdrave', 'Světlo vstupuje do oka', ['rohovka', 'duhovka'], { predmet: 'strom', jen: 'cocka' }, 'Paprsky od stromu projdou rohovkou, komorovou vodou a zornicí. Zornice je otvor v duhovce.'),
			krok('zdrave', 'Obraz na sítnici', ['cocka', 'sitnice'], { predmet: 'strom' }, 'Čočka paprsky spojí na sítnici. Vznikne tam skutečný, zmenšený a převrácený obraz.'),
			krok('zdrave', 'Mozek obraz otočí', ['nerv'], { predmet: 'strom', mozek: true }, 'Zrakový nerv přenese podráždění do mozku. Mozek vjem zpracuje a obraz otočí.'),
			krok('zdrave', 'Pohled zblízka', ['cocka'], { predmet: 'kvetina' }, 'Teď se oko dívá na blízkou květinu. Čočka se zakulatí a obraz je zase ostrý. Tomu se říká akomodace.'),
			krok('kratko', 'Krátkozrakost', ['sitnice'], { predmet: 'strom' }, 'Krátkozraké oko láme paprsky příliš. Obraz vzdáleného stromu vzniká před sítnicí, na sítnici je rozmazaný.'),
			krok('kratko', 'Pomůže rozptylka', ['rozptylka'], { predmet: 'strom', bryle: true }, 'Rozptylka paprsky nejdřív rozptýlí. Obraz se posune až na sítnici a je ostrý.'),
			krok('daleko', 'Dalekozrakost', ['sitnice'], { predmet: 'kvetina' }, 'Dalekozraké oko láme paprsky málo. Obraz blízké květiny by vznikl až za sítnicí, na sítnici je rozmazaný.'),
			krok('daleko', 'Pomůže spojka', ['spojka'], { predmet: 'kvetina', bryle: true }, 'Spojka paprsky sblíží už před okem. Obraz se posune na sítnici a je ostrý.'),
		],
		pohled: { slozeny: [-24, 12], rozlozeny: [-28, 10] },
	},
	sitnice: {
		nadpis: 'Sítnice zblízka: jak vidíme barvy',
		uvod: 'Tohle je malý kousek sítnice. Rozsviť červené, zelené nebo modré světlo a sleduj, které buňky ho zachytí.',
		lupaDole: true,
		zjednoduseni: 'Model je zjednodušený: skutečné buňky jsou nepatrné a na sítnici je jich mnohem víc. Barvami jsou čípky obarvené jen proto, abys je poznal. Kuličky ukazují, kudy světlo postupuje.',
		popisObrazu: 'Trojrozměrný model kousku sítnice s tyčinkami a třemi druhy čípků. Zleva na ně dopadá barevné světlo.',
		nazevDilu: 'Buňky sítnice',
		vyzva: ['Vyzkoušej to', 'Zapínej a vypínej světla. Můžeš jich rozsvítit i víc najednou.'],
		textChodu: ['▶ Pustit světlo', '■ Zastavit světlo'],
		panel: panel('Světlo, které dopadá na sítnici', [['c', 'Červené', '#e03131'], ['z', 'Zelené', '#2f9e44'], ['m', 'Modré', '#1c6fe0'], ['sero', 'Šero', '#868e96']]),
		bez: ['rez', 'rozlozeni'],
		dily: [
			dil('cipkyC', 'Čípky pro červenou', 'vnímají barvy', '#ff8787', 'Reagují na červené světlo.'),
			dil('cipkyZ', 'Čípky pro zelenou', 'vnímají barvy', '#69db7c', 'Reagují na zelené světlo.'),
			dil('cipkyM', 'Čípky pro modrou', 'vnímají barvy', '#74c0fc', 'Reagují na modré světlo.'),
			dil('tycinky', 'Tyčinky', 'vidění v šeru', '#ced4da', 'Fungují za slabého světla. Barvy nerozliší.'),
			dil('vrstva', 'Kousek sítnice', 'citlivá vrstva', '#b197fc', 'Sítnice je citlivá vrstva vzadu v oku. Buňky na ní zachytí světlo a podráždění jde do mozku.'),
		],
		kroky: [
			bunky('Červené světlo', ['cipkyC'], 'c', 'Světlo dopadá na všechny buňky. Reagují jen čípky citlivé na červenou.'),
			bunky('Zelené světlo', ['cipkyZ'], 'z', 'Teď reaguje jiný druh čípků, ten citlivý na zelenou.'),
			bunky('Modré světlo', ['cipkyM'], 'm', 'Třetí druh čípků je citlivý na modrou. Víc druhů čípků na sítnici není.'),
			bunky('Dvě světla najednou', ['cipkyC', 'cipkyZ'], 'cz', 'Červené a zelené světlo podráždí dva druhy čípků. Mozek z toho složí žlutou.'),
			bunky('Všechna tři světla', ['cipkyC', 'cipkyZ', 'cipkyM'], 'czm', 'Všechny tři druhy čípků reagují stejně silně. Mozek z toho složí bílou.'),
			bunky('Tma', [], '', 'Žádné světlo nedopadá a žádný čípek nereaguje. Vidíme černou. Černé světlo neexistuje.'),
			bunky('Šero', ['tycinky'], 'sero', 'Za slabého světla vidíme hlavně tyčinkami. Ty barvy nerozliší, proto je svět skoro černobílý.'),
		],
		pohled: { slozeny: [20, 13], rozlozeny: [20, 13] },
	},
};

export function popisPro(nastaveni = 'oko') {
	return { id: nastaveni === 'oko' ? 'oko' : 'oko--' + nastaveni, ...NASTAVENI[nastaveni], nahrada: () => nahrada(nastaveni) };
}
export const popis = popisPro('oko');
