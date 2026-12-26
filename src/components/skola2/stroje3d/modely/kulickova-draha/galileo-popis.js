// Galileův pokus: texty, kroky a panel. Bez three.js. Učivo je z výkladu podtématu Úvod do fyziky (pozorování, domněnka, pokus, měření, závěr).
import { konec, CASY } from './galileo-vypocet.js';
import { nahrada } from './galileo-nahrada.js';

const M = '.m3[data-m3=kulickova-draha--galileo]', NALEZATO = '@media(min-width:560px) and (max-width:999px) and (max-height:500px) and (orientation:landscape)';
const STYL = `${M} .kg-panel{border:2px solid #2b2a26;border-radius:10px;background:#fff;color:#2b2a26;padding:.35rem .7rem .45rem;display:grid;gap:.35rem .9rem;grid-template-columns:minmax(0,1fr);line-height:1.2;align-content:start}
${M} .kg-panel p{margin:0}${M} [data-akce=chod]{min-width:9.6em}
${M} .kg-cisla{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));text-align:center;font-size:.95rem}${M} .kg-cisla b{display:block;font-size:1.3em;white-space:nowrap}
${M} .kg-stav{font-weight:700;min-height:2.4em}
${M} .kg-panel table{border-collapse:collapse;width:100%;font-size:.95rem;table-layout:fixed;margin:0}${M} .kg-panel caption{text-align:left;font-weight:700;padding:0}${M} .kg-panel td,${M} .kg-panel th{border:1px solid #868e96;padding:.05rem .2rem;text-align:center;line-height:1.25;background:#fff;color:#2b2a26}
${M} .kg-panel button{justify-self:start}
@media(max-width:640px){${M} .m3-karta{min-height:7rem}}@media(max-width:520px){${M} .m3-karta{min-height:8.7rem}}@media(max-width:350px){${M} .m3-karta{min-height:10rem}}@media(max-width:363px){${M} .kg-stav{min-height:3.6em}}
@media(min-width:641px){${M} .kg-panel{grid-template-columns:minmax(0,1fr) minmax(0,1fr);font-size:1.05rem}${M} .kg-panel table{grid-column:2;grid-row:1/4;align-self:center}${M} .kg-panel td,${M} .kg-panel th{padding:.3rem .2rem}}@media(min-width:641px) and (max-width:820px){${M} .kg-stav{min-height:3.6em}}@media(min-width:641px) and (max-width:820px),(min-width:1000px) and (max-width:1180px){${M} .kg-cisla{font-size:16px}${M} .kg-cisla b{font-size:20px}${M} .kg-panel table{font-size:16px}${M} .kg-panel td,${M} .kg-panel th{padding:.3rem 0}}
@media(min-width:1000px){${M} .m3-hlavni{grid-template-rows:auto auto auto auto}${M} .m3-dily{grid-row:3/5}${M} .m3-scena{grid-row:2/4}${M} .kg-panel{grid-column:1;grid-row:4}${M} .m3-karta{min-height:10.4rem}}@media(min-width:1000px) and (max-width:1163px){${M} .kg-stav{min-height:4.8em}}
@media(max-width:999px){${M} .m3-jmeno i{display:none}${M} .m3-popisky .m3-jmeno{padding:0;border-radius:50%}}
@media(min-width:641px) and (max-width:999px){${M} .m3-karta{min-height:148px;box-sizing:border-box}${M} .m3-karta p{font-size:1.05rem;line-height:1.35}${M} .m3-karta .m3-nazev{font-size:1.3rem}}@media(min-width:641px) and (max-width:739px){${M} .m3-karta{min-height:182px}${M} .kg-stav{min-height:4.8em}}
@media(max-width:999px){${M} .m3-hlavni{display:flex;flex-wrap:wrap;column-gap:.5rem}${M} .m3-hlavni>*{flex:0 0 100%;min-width:0;box-sizing:border-box}${M} .m3-varianta{order:-5}${M} .m3-scena{order:-4;flex-basis:calc(100% - 6px);box-sizing:content-box}${M} .m3-ovladani{display:contents}${M} .m3-posuv{flex:0 0 100%;order:-3}${M} .m3-ovladani>button{order:-2}${M} .kg-panel{order:-1}}
@media(max-width:640px){${M} .m3-scena{flex-basis:calc(100vw - 16px);box-sizing:border-box}${M} .m3-popisky .m3-sila{font-size:.78rem;line-height:1.1;padding:0 .2rem}}
${NALEZATO}{${M} .m3-scena{flex:0 0 calc(60% - .5rem - 6px);width:auto;margin-left:0;box-sizing:content-box}${M} .kg-panel{order:-4;flex:0 0 40%;grid-template-columns:minmax(0,1fr);align-content:space-evenly;padding:.2rem .5rem;font-size:.9rem;gap:.15rem}${M} .kg-panel table{grid-column:auto;grid-row:auto;font-size:13px}${M} .kg-panel td,${M} .kg-panel th{padding:0}${M} .kg-cisla{font-size:13px}${M} .kg-cisla b{font-size:16px}${M} .kg-stav{min-height:3.6em;font-size:15px}${M} .kg-panel button{font-size:.9rem;padding:.1rem .5rem}${M} .m3-popisky .m3-sila{font-size:12.5px;line-height:1.1;padding:0 .2rem}${M} .m3-popisky .m3-jmeno{font-size:13px}${M} .m3-lupa{top:4px;right:4px}}`;

export const SKLONY = [['mirny', 'mírný'], ['stredni', 'střední'], ['strmy', 'strmý']];
/** Věta pod čísly: vždy jen to, co se právě děje nebo už stalo. */
export const veta = (cast, v, hybeSe) => (cast === 'start' ? 'Závora drží obě kuličky na startu.' : cast === 'jede' ? (hybeSe ? 'Závora je nahoře, kuličky se valí dolů.' : 'Pokus jsme zastavili, kuličky stojí.') : `Obě kuličky dorazily k zarážce zároveň, za ${CASY[v]}\u00a0s.`);
export const ROZLOZENY = 'Model je rozložený. Pokus spustíš tlačítkem Pustit kuličky.';
const radek = (id, nazev) => `<tr><th scope="row">${nazev}</th>${SKLONY.map(([v]) => `<td data-kg-cas="${v}">?</td>`).join('')}</tr>`;
const PANEL = `<div class="kg-panel"><style>${STYL}</style><div class="kg-cisla"><span>stopky<b data-kg="stopky">0\u00a0s</b></span><span>těžká ujela<b data-kg="tezka">0\u00a0cm</b></span><span>lehká ujela<b data-kg="lehka">0\u00a0cm</b></span></div>
<p class="kg-stav" data-kg="stav">${veta('start')}</p><table><caption>Naměřený čas</caption><tr><th scope="col">sklon</th>${SKLONY.map(([, t]) => `<th scope="col">${t}</th>`).join('')}</tr>${radek('tezka', 'těžká')}${radek('lehka', 'lehká')}</table><button type="button" data-kg-vymena aria-pressed="false">Vyměnit dráhy</button></div>`;

const dil = (id, nazev, pohyb, barva, rozlozeni, stitek, v) => ({ id, nazev, pohyb, barva, rozlozeni, stitek, veta: v });
const krok = (varianta, nazev, dily, vymena, od, stoj, v) => ({ varianta, nazev, dily, vymena, faze: [od, Math.max(stoj, od + 0.002)], stoj, trvani: Math.max(0.3, (stoj - od) * (CASY[varianta] + 0.05) / konec(varianta)), veta: v });

export const popisGalileo = () => ({
	id: 'kulickova-draha--galileo',
	nastaveni: 'galileo',
	nadpis: 'Galileův pokus v prostoru',
	uvod: 'Galileo pouštěl kuličky po nakloněné rovině a měřil. Zkus to s těžkou a lehkou kuličkou.',
	zjednoduseni: 'Model je zjednodušený: odpor vzduchu nepočítá a kuličky se jen valí, nekloužou. Nakreslené jsou větší, než by u takového prkna byly. Pokus běží ve skutečném čase, stopky ukazují celé sekundy.',
	popisObrazu: 'Trojrozměrný model: nakloněné prkno se dvěma dráhami. Nahoře drží závora těžkou kovovou a lehkou dřevěnou kuličku, dole je zarážka. Na boku prkna je metr.',
	vyzva: ['Vyzkoušej to', 'Tipni si, která kulička bude dole první. Potom je pusť a sleduj stopky.'],
	nazevVariant: 'Sklon prkna',
	varianty: SKLONY.map(([id, nazev]) => ({ id, nazev: nazev[0].toUpperCase() + nazev.slice(1) })),
	vychoziVarianta: 'mirny',
	nazevDilu: 'Části pokusu',
	panel: PANEL,
	dily: [
		dil('tezka', 'Těžká kulička', 'valí se', '#adb5bd', [-0.6, 1.2, 0], 'nahore', 'Je z kovu. Je stejně velká jako dřevěná kulička, ale má větší hmotnost.'),
		dil('lehka', 'Lehká kulička', 'valí se', '#f0b429', [0.6, 1.2, 0], 'nahore', 'Je ze dřeva. Je stejně velká jako kovová kulička, ale má menší hmotnost.'),
		dil('zavora', 'Závora', 'zvedá se', '#ffd43b', [1.6, 0.95, 0], 'nahore', 'Drží obě kuličky na startu. Když se zvedne, vyjedou naráz.'),
		dil('prkno', 'Nakloněná rovina', 'stojí', '#e8bd86', [0, 0.55, 0], 'nahore', 'Rovné prkno, které má jeden konec výš. Jsou na něm dvě stejné dráhy, pro každou kuličku jedna.'),
		dil('metr', 'Metr', 'stojí', '#fdfcf7', [0.8, -0.1, 0.9], 'dole', 'Měří dráhu od startu. K zarážce jsou to 4\u00a0metry, tedy 400\u00a0centimetrů.'),
		dil('zarazka', 'Zarážka', 'stojí', '#fa5252', [0.6, 1.05, 0], 'nahore', 'Zastaví kuličky na konci dráhy. Tady porovnáme, která dorazila dřív.'),
		dil('stojan', 'Stojan', 'mění výšku', '#c08a57', [-0.9, 0, 0], 'dole', 'Drží horní konec prkna. Čím je vyšší, tím je prkno strmější.'),
	],
	kroky: [
		krok('mirny', 'Domněnka', ['tezka', 'lehka'], false, 0, 0, 'Dlouho se učilo, že těžší tělesa padají rychleji. Vyslovíme domněnku (hypotézu): těžká kulička bude dole první.'),
		krok('mirny', 'Pokus', ['zavora', 'tezka', 'lehka'], false, 0, konec('mirny'), 'Závora pustila obě kuličky naráz. Sleduj, která dorazí k zarážce dřív.'),
		krok('strmy', 'Strmější prkno', ['stojan', 'prkno'], false, 0, konec('strmy'), 'Pokus zopakujeme a změníme podmínky: prkno je strmější. Změní se tím výsledek?'),
		krok('stredni', 'Vyměněné dráhy', ['tezka', 'lehka'], true, 0, konec('stredni'), 'Kuličky si vyměnily dráhy a prkno má střední sklon. Zjistíme, jestli na tom záleží.'),
		krok('stredni', 'Závěr', ['tezka', 'lehka', 'zarazka'], true, konec('stredni'), konec('stredni'), 'Těžká i lehká kulička byly dole pokaždé zároveň. Měření nesouhlasí s domněnkou, a tak se mění domněnka.'),
	],
	pohled: { slozeny: [9, 32], rozlozeny: [22, 26] },
	bez: ['rez'], chodRusiKrok: true, textChodu: ['▶ Pustit kuličky', '■ Zastavit'],
	nahrada,
});
