// Jaderná elektrárna: texty, kroky a panel. Bez three.js, aby šly použít i při sestavení stránky.
// Učivo je z výkladu podtématu Jaderný reaktor, jaderná elektrárna (9. ročník).
import { ZACATEK, vykon, poloha, novyStav, veta } from './vypocet.js';
import { nahrada } from './nahrada.js';

export const BARVY = { tepla: '#f03e3e', chladna: '#339af0', para: '#eef1f4', energie: '#d9480f', palivo: '#ffd43b' };
const ID = 'jaderna-elektrarna', M = `[data-m3=${ID}]`;
// Jmenovky v rozloženém pohledu ustoupí do stran, aby se nekryly.
const POSUN = { reaktor: -0.6, kondenzator: 1, vez: 0.6, okruh1: -1.5, okruh2: 0.6, okruh3: 2.6 };
const dil = (id, nazev, pohyb, barva, rozlozeni, stitek, veta, odkryj) => ({ stitekPosun: [POSUN[id] ?? 0, 0, 0], id, nazev, pohyb, barva, rozlozeni, stitek, veta, ...(odkryj && { odkryj }) });
const krok = (nazev, dily, veta) => ({ nazev, dily, veta, odkryj: [] });

const NALEZATO = '@media(min-width:560px) and (max-width:999px) and (max-height:500px) and (orientation:landscape)';
const STYL = `${M} .je-panel{border:2px solid #2b2a26;border-radius:10px;background:#fff;color:#2b2a26;padding:.35rem .7rem;display:grid;gap:.25rem .9rem;grid-template-columns:minmax(0,1fr);line-height:1.2}
${M} .je-panel p{margin:0}
${M} .je-tyce{display:block;font-weight:700}${M} .je-tyce input{display:block;width:100%;height:44px;margin:0;accent-color:#e8590c;cursor:pointer;touch-action:pan-y}
${M} [data-akce=chod]{min-width:8.5em}
${M} .je-konce{display:flex;justify-content:space-between;font-weight:400;font-size:.85em;margin-top:-.5rem}
${M} .je-cislo{display:inline-block;min-width:2.6em}${M} .je-poloha{display:block}
${M} .je-retez{display:grid;grid-template-columns:auto minmax(0,1fr);gap:.15rem .5rem;align-items:center}
${M} .je-retez i{display:block;height:.8em;border:2px solid #2b2a26;border-radius:6px;background:#fff;overflow:hidden}${M} .je-retez i>b{display:block;height:100%;width:50%}
${M} .je-stav{font-weight:700;min-height:2.4em}
${M} .je-klic{display:flex;flex-wrap:wrap;gap:.1rem .8rem;font-size:.92em}${M} .je-klic span{display:inline-flex;align-items:center;gap:.3rem;white-space:nowrap}
${M} .je-klic svg{flex:none;display:block;width:26px;height:18px;max-width:none;border:0;background:none}
@media(min-width:641px){${M} .je-panel{font-size:.85rem;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr)}${M} .je-vykon{grid-area:1/2/3/3}${M} .je-klic{grid-column:1/3}}
@media(min-width:1000px){${M} .m3-lupa{top:auto;bottom:8px}${M} .m3-hlavni{grid-template-rows:auto auto auto}${M} .m3-dily{grid-row:2/4}${M} .je-panel{grid-column:1;grid-row:3}${M} .je-stav{min-height:3.7em}${M} .m3-karta{min-height:11rem}}
@media(max-width:999px){${M} .m3-jmeno i{display:none}${M} .m3-popisky .m3-jmeno{padding:0;border-radius:50%}}
@media(min-width:641px) and (max-width:999px){${M} .m3-karta .m3-veta{font-size:.88rem;line-height:1.25}${M} .m3-karta{min-height:11rem;box-sizing:border-box}}
@media(max-width:999px){${M} .m3-hlavni{display:flex;flex-wrap:wrap;column-gap:.5rem}${M} .m3-hlavni>*{flex:0 0 100%;min-width:0;box-sizing:border-box}${M} .m3-scena{order:-3;flex-basis:calc(100% - 6px);box-sizing:content-box}${M} .m3-ovladani{display:contents}${M} .m3-posuv{flex:0 0 100%;order:-2}${M} .je-panel{order:-1}}
@media(max-width:640px){${M} .m3-scena{flex-basis:calc(100vw - 16px);box-sizing:border-box}${M} .m3-ovladani>*{order:3}${M} .m3-posuv{order:-2}${M} .m3-karta{min-height:10rem}${M} .m3-popisky .m3-sila{font-size:.76rem;line-height:1.1;padding:0 .25rem}}
${NALEZATO}{${M} .m3-scena{flex:0 0 calc(62% - .5rem - 6px);width:auto;margin-left:0;box-sizing:content-box;order:-4}${M} .je-panel{order:-3;flex:0 0 38%;grid-template-columns:minmax(0,1fr);align-content:space-evenly;padding:.15rem .5rem;gap:.1rem;font-size:.76rem;line-height:1.1}${M} .je-vykon,${M} .je-klic{grid-area:auto}${M} .je-konce{margin-top:-.4rem}${M} .je-tyce input{height:36px}${M} .je-stav{min-height:3.3em}${M} .m3-popisky .m3-sila{font-size:.74rem;line-height:1.1;padding:0 .2rem}}`;

const cara = (b) => `<svg width="26" height="18" viewBox="0 0 26 18" aria-hidden="true"><rect x="1" y="4" width="24" height="10" rx="3" fill="${b}" stroke="#2b2a26" stroke-width="1.5"/></svg>`;
const sipka = `<svg width="26" height="18" viewBox="0 0 26 18" aria-hidden="true"><path d="M1,9h13" stroke="${BARVY.energie}" stroke-width="4"/><path d="M13,2l12,7l-12,7z" fill="${BARVY.energie}"/></svg>`;
const pruh = (co, nazev, b) => `<span>${nazev}</span><i><b data-je="${co}" style="background:${b}"></b></i>`;
const PANEL = `<div class="je-panel"><style>${STYL}</style>
<label class="je-tyce">Regulační tyče: <span class="je-poloha" data-je="zasunuti">${poloha(ZACATEK)}</span><input type="range" min="0" max="100" step="5" value="${ZACATEK}" aria-valuetext="${poloha(ZACATEK)}" data-je="posuvnik"><span class="je-konce" aria-hidden="true"><span>vysunout</span><span>zasunout</span></span></label>
<div class="je-vykon"><p><strong>Výkon reaktoru: <span class="je-cislo" data-je="vykon">${vykon(ZACATEK)} %</span></strong></p><div class="je-retez" aria-hidden="true">${pruh('teplo', 'teplo', '#ff922b')}${pruh('para', 'pára', '#adb5bd')}${pruh('elektrina', 'elektřina', BARVY.energie)}</div></div>
<p class="je-stav" data-je="stav">${veta(novyStav(), false)}</p>
<p class="je-klic"><span>${cara(BARVY.tepla)}teplejší voda</span><span>${cara(BARVY.chladna)}chladnější voda</span><span>${cara(BARVY.para)}pára</span><span>${sipka}elektřina</span></p></div>`;

export const popis = {
	id: ID,
	nadpis: 'Jaderná elektrárna ve 3D',
	uvod: 'Projdi cestu od tepla v reaktoru až k elektřině. Pak posuň regulační tyče a sleduj, co se změní v celé elektrárně.',
	zjednoduseni: 'Model je zjednodušený a není v měřítku. Skutečná chladicí věž je mnohem větší než reaktor. Elektrárna má víc parogenerátorů, čerpadel i věží. Barvy trubek jsou jen pomůcka. Výkon se tu mění během chvilky, ve skutečnosti pomaleji. Turbína se točí stejně rychle při malém i velkém výkonu, jen ji pohání méně nebo více páry. Jak v reaktoru přibývá a ubývá štěpení, zkoušíš v simulaci Řídicí pult reaktoru.',
	popisObrazu: 'Trojrozměrný model jaderné elektrárny v řezu. Vlevo je v kontejnmentu reaktor a parogenerátor, uprostřed turbína s generátorem a pod ní kondenzátor, vpravo chladicí věž.',
	rezNaZacatku: true,
	vyzva: ['Vyzkoušej to', 'Spusť model, projdi kroky nebo klepni na některou část elektrárny.'],
	panel: PANEL,
	nazevDilu: 'Části elektrárny',
	dily: [
		dil('reaktor', 'Reaktor', 'zdroj tepla', '#ffd43b', [0, 0, 0], 'dole', 'V ocelové tlakové nádobě jsou palivové tyče s obohaceným uranem 235. Kolem nich proudí voda. Odvádí teplo a zpomaluje neutrony.', ['kontejnment']),
		dil('tyce', 'Regulační tyče', 'zasouvají se', '#a5adb5', [0, 3.1, 0], 'nahore', 'Jsou z bórové oceli a pohlcují neutrony. Fialové havarijní tyče z kadmia čekají nahoře. V nebezpečí by reakci rychle zastavily.', ['kontejnment', 'reaktor']),
		dil('kontejnment', 'Kontejnment', 'ochranná obálka', '#c4c0b4', [-5.2, 0, 0], 'nahore', 'Obálka z oceli a betonu. Chrání okolí před únikem radioaktivních látek.'),
		dil('parogenerator', 'Parogenerátor', 'vzniká v něm pára', '#9aa7b4', [0, 0, 0], 'nahore', 'Trubkami uvnitř teče horká voda 1. okruhu. Ohřívá vodu 2. okruhu kolem nich a ta se mění na páru.', ['kontejnment']),
		dil('turbina', 'Turbína', 'točí se', '#9fb0c0', [0, 1, 0], 'nahore', 'Má na hřídeli mnoho lopatek. Když se do nich opře pára, turbína se roztočí.'),
		dil('generator', 'Generátor', 'točí se s turbínou', '#ffd43b', [1.6, 1, 0], 'nahore', 'Turbína v něm otáčí rotorem s magnetem. V cívkách kolem něj vzniká střídavé napětí.'),
		dil('kondenzator', 'Kondenzátor', 'mění páru na vodu', '#8fa3b5', [0, -0.5, 0], 'dole', 'Pára z turbíny se v něm ochladí o trubky se studenou vodou a změní se zpět na vodu.'),
		dil('vez', 'Chladicí věž', 'ochlazuje vodu', '#b8bec5', [3.2, 0, 0], 'nahore', 'Voda 3. okruhu v ní padá po kapkách do bazénu a ochlazuje ji vzduch. Z věže stoupá vodní pára a drobné kapičky vody, ne kouř.'),
		dil('okruh1', '1. okruh', 'primární', '#ff8787', [0, -5.5, 0], 'dole', 'Voda z reaktoru předá v parogenerátoru teplo a čerpadlo ji žene zpět. Je radioaktivní, proto nikdy neopouští kontejnment.', ['kontejnment']),
		dil('okruh2', '2. okruh', 'sekundární', '#ffffff', [0, -5.5, 0], 'dole', 'Vede páru z parogenerátoru do turbíny. Z kondenzátoru se vrací voda. S vodou 1. okruhu se nikdy nemísí.', ['kontejnment']),
		dil('okruh3', '3. okruh', 'chladicí', '#74c0fc', [0, -5.5, 0], 'nahore', 'Studená voda ochladí páru v kondenzátoru, sama se ohřeje a teče do chladicí věže. Vodu, která se odpaří, doplňuje řeka.'),
	],
	kroky: [
		krok('Reaktor', ['reaktor'], 'Při štěpení jader uranu se palivo silně zahřívá. Voda kolem něj má asi 300 °C. Je pod velkým tlakem, a proto zůstává kapalná.'),
		krok('1. okruh', ['okruh1'], 'Horká voda teče z reaktoru do parogenerátoru. Tam se ochladí a čerpadlo ji žene zpět. Tahle voda je radioaktivní.'),
		krok('Parogenerátor', ['parogenerator', 'okruh1'], 'Horká voda 1. okruhu teče trubkami dolů a ohřívá vodu 2. okruhu kolem nich. Z té vzniká pára. Vody se nemísí, předá se jen teplo.'),
		krok('Turbína', ['turbina', 'okruh2'], 'Pára proudí potrubím do turbíny, opírá se do lopatek a roztáčí je.'),
		krok('Generátor', ['generator'], 'Turbína otáčí společnou hřídelí i rotorem generátoru. V generátoru vzniká střídavé napětí a elektřina odchází po vedení.'),
		krok('Kondenzátor', ['kondenzator', 'okruh3'], 'Pára z turbíny se ochladí o trubky se studenou vodou 3. okruhu a změní se na vodu. Čerpadlo ji vrací do parogenerátoru.'),
		krok('Chladicí věž', ['vez', 'okruh3'], 'Voda ohřátá v kondenzátoru se ve věži rozstříkne. Kapky padají do bazénu a vzduch je ochladí. Část vody se odpaří. Nad věží je oblak vodních kapiček, ne kouř.'),
		krok('Změna výkonu', [], 'Zasuň regulační tyče posuvníkem hlouběji. Pohltí víc neutronů, a tak ubude tepla, páry i elektřiny. Když je vysuneš, výkon vzroste.'),
	],
	pohled: { slozeny: [-7, 13], rozlozeny: [-7, 10] },
	nahrada,
};
