// Přečerpávací elektrárna: texty, kroky a panel. Bez three.js, aby šly použít i při sestavení stránky.
// Učivo je z výkladu podtématu Obnovitelné a neobnovitelné zdroje (9. ročník).
import { ZACATEK, PREMENY, novyStav, veta } from './vypocet.js';
import { nahrada } from './nahrada.js';

export const BARVY = { voda: '#339af0', sipka: '#1864ab', energie: '#d9480f' };
const ID = 'precerpavaci-elektrarna', M = `[data-m3=${ID}]`;
const POSUN = { potrubi: [-6, 4.5, 0], dolni: [1.7, 0, 0], turbina: [-1.2, 0, 0], generator: [-1.6, 0, 0], vedeni: [1.2, 0, 0], hora: [4.2, 0, 0] };
const dil = (id, nazev, pohyb, barva, rozlozeni, stitek, veta, odkryj) => ({ stitekPosun: POSUN[id] ?? [0, 0, 0], id, nazev, pohyb, barva, rozlozeni, stitek, veta, ...(odkryj && { odkryj }) });
const krok = (nazev, varianta, dily, veta) => ({ nazev, ...(varianta && { varianta }), dily, veta, odkryj: [] });

const NALEZATO = '@media(min-width:560px) and (max-width:999px) and (max-height:500px) and (orientation:landscape)';
const STYL = `${M} .pe-panel{border:2px solid #2b2a26;border-radius:10px;background:#fff;color:#2b2a26;padding:.35rem .7rem;display:grid;gap:.3rem .9rem;grid-template-columns:minmax(0,1fr);line-height:1.2}
${M} .pe-panel p{margin:0}
${M}[data-rezim=noc] .m3-scena{background:linear-gradient(#66759c,#d5d9e6 78%)}
${M} [data-akce=chod]{min-width:8.5em}
${M} .pe-hladiny{display:grid;grid-template-columns:auto minmax(0,1fr) 2.8em;gap:.2rem .5rem;align-items:center;font-weight:700}
${M} .pe-hladiny i{display:block;height:.85em;border:2px solid #2b2a26;border-radius:6px;background:#fff;overflow:hidden}${M} .pe-hladiny i>b{display:block;height:100%;background:${BARVY.voda}}
${M} .pe-premeny strong{display:block}${M} .pe-retez{display:flex;gap:.2rem;align-items:center;text-align:center}
${M} .pe-retez b{border:2px solid #2b2a26;border-radius:8px;padding:.1rem 0;font-size:.82em;line-height:1.3;flex:1 1 auto;background:#e7f5ff}${M} .pe-retez b[data-druh=elektrická]{background:#ffe8cc}${M} .pe-retez b[data-druh=pohybová]{background:#fff}
${M} .pe-stav{font-weight:700;min-height:3.6em}
@media(min-width:1200px){${M} .pe-stav{min-height:2.4em}}
${M} .pe-klic{display:flex;flex-wrap:wrap;gap:.1rem .8rem;font-size:.92em}${M} .pe-klic span{display:inline-flex;align-items:center;gap:.3rem;white-space:nowrap}
${M} .pe-klic svg{flex:none;display:block;width:26px;height:18px;max-width:none;border:0;background:none}
@media(min-width:641px){${M} .pe-panel{font-size:.9rem;grid-template-columns:minmax(0,1fr) minmax(0,1fr)}}
@media(min-width:641px) and (max-width:767px),(min-width:1000px) and (max-width:1199px){${M} .pe-panel{padding-left:.3rem;padding-right:.3rem}${M} .pe-retez{gap:0}${M} .pe-retez b{font-size:.7em;border-width:1px}}
${M} .m3-lupa{top:auto;bottom:8px;right:auto;left:8px}
@media(min-width:1000px){${M} .m3-hlavni{grid-template-rows:auto auto auto auto}${M} .m3-dily{grid-row:3/5}${M} .m3-scena{grid-row:2/4}${M} .pe-panel{grid-column:1;grid-row:4}${M} .m3-karta{min-height:11rem}}
@media(max-width:999px){${M} .m3-jmeno i{display:none}${M} .m3-popisky .m3-jmeno{padding:0;border-radius:50%}}
@media(min-width:641px) and (max-width:999px){${M} .m3-karta .m3-veta{font-size:.88rem;line-height:1.25}${M} .m3-karta{min-height:7rem;box-sizing:border-box}}
@media(min-width:641px) and (max-width:700px) and (min-height:501px){${M} .m3-karta{min-height:8.1rem}}
@media(max-width:999px){${M} .m3-hlavni{display:flex;flex-wrap:wrap;column-gap:.5rem}${M} .m3-hlavni>*{flex:0 0 100%;min-width:0;box-sizing:border-box}${M} .m3-varianta{order:-5}${M} .m3-scena{order:-3;flex-basis:calc(100% - 6px);box-sizing:content-box}${M} .m3-ovladani{display:contents}${M} .m3-posuv{flex:0 0 100%;order:-2}${M} .pe-panel{order:-1}}
@media(max-width:640px){${M} .m3-scena{flex-basis:calc(100vw - 16px);box-sizing:border-box}${M} .m3-ovladani>*{order:3}${M} .m3-posuv{order:-2}${M} .m3-karta{min-height:11.5rem}${M} .m3-popisky .m3-sila{font-size:.76rem;line-height:1.1;padding:0 .25rem}}
${NALEZATO}{${M} .m3-scena{flex:0 0 calc(62% - .5rem - 6px);width:auto;margin-left:0;box-sizing:content-box;order:-4}${M} .pe-panel{order:-3;flex:0 0 38%;grid-template-columns:minmax(0,1fr);align-content:space-evenly;padding:.15rem .3rem;gap:.1rem;font-size:.8rem;line-height:1.1}${M} .pe-retez{gap:0}${M} .pe-retez b{font-size:.7em;border-width:1px;letter-spacing:-.02em}${M} .pe-stav{min-height:4.4em}${M} .m3-popisky .m3-sila{font-size:.58rem;line-height:1.1;padding:0 .12rem}}`;

const sipka = (b) => `<svg width="26" height="18" viewBox="0 0 26 18" aria-hidden="true"><path d="M1,9h13" stroke="${b}" stroke-width="4"/><path d="M13,2l12,7l-12,7z" fill="${b}"/></svg>`;
const hladina = (co, nazev) => `<span>${nazev}</span><i aria-hidden="true"><b data-pe="${co}-pruh" style="width:${ZACATEK}%"></b></i><span data-pe="${co}">${ZACATEK} %</span>`;
const PANEL = `<div class="pe-panel"><style>${STYL}</style>
<div class="pe-hladiny">${hladina('horni', 'Horní nádrž')}${hladina('dolni', 'Dolní nádrž')}</div>
<div class="pe-premeny"><strong>Přeměny energie</strong><div class="pe-retez">${PREMENY.den.map((x) => `<b data-pe="energie" data-druh="${x}">${x}</b>`).join('<span aria-hidden="true">→</span>')}</div></div>
<p class="pe-stav" data-pe="stav">${veta(novyStav(), 'den', false)}</p>
<p class="pe-klic"><span>${sipka(BARVY.sipka)}kam teče voda</span><span>${sipka(BARVY.energie)}kam jde elektřina</span></p></div>`;

export const popis = {
	id: ID,
	nadpis: 'Přečerpávací elektrárna ve 3D',
	uvod: 'Podívej se dovnitř hory. Přepínej noc a den a sleduj, jak se obrátí voda, otáčení i elektřina.',
	zjednoduseni: 'Model je zjednodušený a není v měřítku. Skutečné nádrže jsou mnohem větší a dál od sebe. Noc i den tu trvají jen chvilku. Stejné kolo tu slouží ve dne jako turbína a v noci jako čerpadlo.',
	popisObrazu: 'Trojrozměrný model přečerpávací elektrárny v řezu horou. Vlevo nahoře je horní nádrž, vpravo dole dolní nádrž. Spojuje je potrubí, které vede přes turbínu s generátorem.',
	rezNaZacatku: true,
	vyzva: ['Vyzkoušej to', 'Spusť model, přepni noc a den, projdi kroky nebo klepni na některou část elektrárny.'],
	panel: PANEL,
	nazevDilu: 'Části elektrárny',
	nazevVariant: 'Elektrárna má',
	vychoziVarianta: 'den',
	varianty: [
		{ id: 'den', nazev: '☀️ Vyrábět (den)' },
		{ id: 'noc', nazev: '🌙 Čerpat (noc)', dily: {
			horni: { pohyb: 'plní se', veta: 'V noci do ní čerpadlo tlačí vodu z dolní nádrže. Voda nahoře má větší polohovou energii, a tak je v ní energie uložená.' },
			dolni: { pohyb: 'ubývá v ní voda', veta: 'V noci z ní čerpadlo bere vodu. Kolik vody tady ubude, tolik jí v horní nádrži přibude.' },
			potrubi: { pohyb: 'voda teče nahoru', veta: 'Spojuje obě nádrže. V noci v něm voda teče nahoru. Třením vody v potrubí se část energie ztratí.' },
			turbina: { nazev: 'Čerpadlo', pohyb: 'tlačí vodu nahoru', veta: 'Stejné kolo jako ve dne, jen se točí opačně. Teď vodu nepouští dolů, ale tlačí ji nahoru.' },
			generator: { nazev: 'Motor', pohyb: 'točí čerpadlem', veta: 'Generátor teď pracuje obráceně, jako elektromotor. Spotřebuje elektřinu ze sítě a točí čerpadlem.' },
			vedeni: { pohyb: 'přivádí elektřinu', veta: 'V noci je v síti přebytek elektřiny. Vedení ji přivádí do elektrárny, aby poháněla čerpadlo.' },
		} },
	],
	dily: [
		dil('horni', 'Horní nádrž', 'vyprazdňuje se', '#74c0fc', [-1.2, 1, 0], 'nahore', 'Je na vrcholu hory. Voda v ní má polohovou energii. Ve dne se z ní pouští dolů na turbínu.'),
		dil('dolni', 'Dolní nádrž', 'přibývá v ní voda', '#4dabf7', [2, 0.6, 0], 'dole', 'Je v údolí. Ve dne do ní přitéká voda, která prošla turbínou. Kolik vody nahoře ubude, tolik jí tady přibude.'),
		dil('potrubi', 'Potrubí', 'voda teče dolů', '#8fa3b5', [-1.6, 0, 0], 'dole', 'Spojuje obě nádrže. Voda v něm ve dne teče dolů a polohová energie se mění na pohybovou. Třením se část energie ztratí.', ['hora']),
		dil('turbina', 'Turbína', 'točí se', '#9fb0c0', [0, 0, 0], 'dole', 'Tekoucí voda se opírá do lopatek a roztáčí je. Turbína je na společné hřídeli s generátorem.', ['hora']),
		dil('generator', 'Generátor', 'točí se s turbínou', '#ffd43b', [0, 1.1, 0], 'nahore', 'Turbína v něm otáčí rotorem s magnetem. V cívkách kolem něj vzniká střídavé napětí.', ['hora']),
		dil('vedeni', 'Vedení', 'odvádí elektřinu', '#ff922b', [0.8, 1, 0], 'nahore', 'Ve dne ve špičce odvádí elektřinu z generátoru do sítě.'),
		dil('hora', 'Hora', 'stojí', '#b08d62', [-1.5, -5.3, 0], 'dole', 'Díky ní je horní nádrž vysoko nad dolní. Uvnitř je potrubí a hala se strojem.'),
	],
	kroky: [
		krok('Přebytek elektřiny', 'noc', ['vedeni'], 'V noci bývá v síti elektřiny přebytek. Ve velkém se elektřina špatně skladuje. Elektrárna ji proto odebírá a uloží její energii pomocí vody.'),
		krok('Čerpání', 'noc', ['potrubi', 'turbina', 'generator'], 'Elektřina pohání motor a ten točí kolem. Kolo teď pracuje jako čerpadlo a tlačí vodu z dolní nádrže do horní.'),
		krok('Uložená energie', 'noc', ['horni', 'dolni'], 'Voda nahoře má větší polohovou energii. Voda se neztrácí. Kolik jí dole ubude, tolik jí nahoře přibude.'),
		krok('Voda teče dolů', 'den', ['potrubi'], 'Ve dne ve špičce je potřeba hodně elektřiny. Voda se pustí potrubím dolů. Polohová energie se mění na pohybovou.'),
		krok('Turbína', 'den', ['potrubi', 'turbina'], 'Tekoucí voda se opře do lopatek a roztočí turbínu. Točí se opačně než v noci při čerpání.'),
		krok('Generátor', 'den', ['generator', 'vedeni'], 'Turbína otáčí společnou hřídelí i rotorem generátoru. Pohybová energie se mění na elektrickou a elektřina odchází do sítě.'),
		krok('Kolik se vrátí', null, [], 'Čerpání spotřebuje třeba 4 000 MWh, zpátky se vrátí 3 000 MWh. Čtvrtina se ztratí třením vody v potrubí a teplem na ložiskách. Elektrárna energii ukládá, nevyrábí navíc.'),
	],
	pohled: { slozeny: [-8, 13], rozlozeny: [-8, 10] },
	nahrada,
};
