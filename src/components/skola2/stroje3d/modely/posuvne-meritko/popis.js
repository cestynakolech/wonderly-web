// Posuvné měřítko: texty, kroky a panel. Bez three.js, aby šly použít i při sestavení stránky.
// Učivo je z výkladu podtématu Délka (6. ročník): průměr kulatých těles, šířka a hloubka dutin.
import { MERENI, ROZSAH, mm, cteni } from './vypocet.js';
import { nahrada } from './nahrada.js';

export const BARVY = { stupnice: '#fdfcf7', posuvna: '#4dabf7', ryska: '#e03131', velke: '#7188a0', male: '#20a393', hloubkomer: '#f2c230' };
const M = '.m3[data-m3=posuvne-meritko]', NALEZATO = '@media(min-width:560px) and (max-width:999px) and (max-height:500px) and (orientation:landscape)';
const STYL = `${M} .pm-panel{border:2px solid #2b2a26;border-radius:10px;background:#fff;color:#2b2a26;padding:.35rem .7rem;display:grid;gap:.2rem .9rem;grid-template-columns:minmax(0,1fr);line-height:1.2;align-content:start}
${M} .pm-panel p{margin:0}${M} .pm-panel label{display:block;font-weight:700}${M} .pm-panel input{display:block;width:100%;height:44px;margin:0;accent-color:#e8590c;cursor:pointer;touch-action:pan-y}
${M} .pm-stav{font-weight:700;min-height:2.4em}
${M} [data-akce=chod]{min-width:8.5em}${M} .m3-lupa{top:auto;bottom:8px}
@media(max-width:640px){${M} .m3-karta{min-height:7rem}${M} .m3-varianta{display:grid;grid-template-columns:1fr 1fr}}@media(max-width:520px){${M} .m3-karta{min-height:7.6rem}}@media(max-width:411px){${M} .m3-karta{min-height:9rem}${M} .pm-stav{min-height:3.65em}}@media(max-width:350px){${M} .m3-karta{min-height:10.4rem}}
@media(min-width:1000px){${M} .m3-hlavni{grid-template-rows:auto auto auto auto}${M} .m3-dily{grid-row:3/5}${M} .pm-panel{grid-column:1;grid-row:4}${M} .m3-karta{min-height:11rem}}
@media(max-width:999px){${M} .m3-jmeno i{display:none}${M} .m3-popisky .m3-jmeno{padding:0;border-radius:50%}}
@media(min-width:641px) and (max-width:999px){${M} .m3-karta{min-height:8rem;box-sizing:border-box}}@media(min-width:641px) and (max-width:930px){${M} .m3-karta{min-height:9.8rem}}@media(min-width:641px) and (max-width:735px){${M} .m3-karta{min-height:11.8rem}${M} .pm-stav{min-height:3.65em}}@media(min-width:1000px) and (max-width:1099px){${M} .pm-stav{min-height:3.65em}}
@media(max-width:999px){${M} .m3-hlavni{display:flex;flex-wrap:wrap;column-gap:.5rem}${M} .m3-hlavni>*{flex:0 0 100%;min-width:0;box-sizing:border-box}${M} .m3-varianta{order:-5}${M} .m3-scena{order:-3;flex-basis:calc(100% - 6px);box-sizing:content-box}${M} .m3-ovladani{display:contents}${M} .m3-posuv{flex:0 0 100%;order:-2}${M} .pm-panel{order:-1}}
@media(max-width:640px){${M} .m3-scena{flex-basis:calc(100vw - 16px);box-sizing:border-box}${M} .m3-ovladani>*{order:3}${M} .m3-posuv{order:-2}}
${NALEZATO}{${M} .m3-varianta{display:flex}${M} .m3-varianta span{display:none}${M} .m3-scena{flex:0 0 calc(62% - .5rem - 6px);width:auto;margin-left:0;box-sizing:content-box;order:-4}${M} .pm-panel{order:-3;flex:0 0 38%;align-content:space-evenly;padding:.2rem .6rem;font-size:.95rem}${M} .pm-stav{min-height:4.8em}${M} .m3-popisky .m3-jmeno{font-size:13px}${M} .m3-lupa button{width:44px;height:44px;min-height:44px}${M} .m3-lupa{bottom:4px;right:4px}}`;

/** Věta pod posuvníkem. smer: 1 = vzdálenost roste, -1 = klesá, 0 = stojí; výsledek zazní až po dotyku. */
export function veta(co, r, smer = 0, cti = false) {
	if (smer) return co === 'hloubka' ? (smer > 0 ? 'Hloubkoměr se vysouvá.' : 'Hloubkoměr se zasouvá.') : smer > 0 ? 'Čelisti se od sebe vzdalují.' : 'Čelisti se k sobě přibližují.';
	const dotyk = r === MERENI[co].dotyk, c = cteni(r);
	if (co === 'nic') return dotyk ? 'Čelisti jsou zavřené. Ryska ukazuje na nulu.' : `Čelisti jsou od sebe ${mm(r)}.`;
	if (co === 'trubka') return !dotyk ? 'Pravá čelist se trubky nedotýká. Průměr zatím nečteme.' : cti ? `Před ryskou je číslo ${c.cislo} a za ním ještě ${c.dilku} dílky. Průměr trubky je ${mm(r)}.` : `Obě čelisti se trubky dotýkají. Její průměr je ${mm(r)}.`;
	if (co === 'sirka') return dotyk ? `Obě čelisti se dotýkají stěn. Šířka dutiny je ${mm(r)}.` : 'Pravá čelist se stěny nedotýká. Šířku zatím nečteme.';
	return dotyk ? `Hloubkoměr se dotýká dna. Hloubka dutiny je ${mm(r)}.` : 'Hloubkoměr se dna nedotýká. Hloubku zatím nečteme.';
}

const Z = MERENI.trubka.start;
const PANEL = `<div class="pm-panel"><style>${STYL}</style><label>Ryska ukazuje <span data-pm="udaj">${mm(Z)}</span><input type="range" min="${ROZSAH.od}" max="${ROZSAH.do}" step="1" value="${Z}" aria-valuetext="${mm(Z)}" data-pm="posuvnik"></label><p class="pm-stav" data-pm="stav">${veta('trubka', Z)}</p></div>`;

const dil = (id, nazev, pohyb, rozlozeni, stitek, v, stitekPosun) => ({ id, nazev, pohyb, barva: BARVY[id], rozlozeni, stitek, veta: v, ...(stitekPosun && { stitekPosun }) });
const krok = (nazev, varianta, dily, od, v, navic) => ({ nazev, varianta, dily, veta: v, odkryj: [], od, do: MERENI[varianta].dotyk, ...navic });

export const popis = {
	id: 'posuvne-meritko',
	nadpis: 'Posuvné měřítko',
	uvod: 'Posuvnému měřítku se lidově říká šuplera. Posouvej čelist a změř průměr trubky, šířku dutiny i její hloubku.',
	zjednoduseni: 'Model je zjednodušený a čte celé milimetry. Skutečné posuvné měřítko měří i na desetiny milimetru, bývá delší a čelisti má s ostatními částmi z jednoho kusu. Dřevěný hranol je rozříznutý, aby bylo vidět do dutiny. Oranžové tečky ukazují místa dotyku.',
	popisObrazu: 'Trojrozměrný model posuvného měřítka. Dole má velké čelisti, nahoře malé čelisti a vpravo se vysouvá tyčka hloubkoměru.',
	vyzva: ['Vyzkoušej to', 'Vyber, co budeme měřit, a posouvej čelist, dokud to jde. Klepnutím do modelu zjistíš, co je která část.'],
	nazevDilu: 'Části měřítka',
	nazevVariant: 'Co měříme', vychoziVarianta: 'trubka',
	varianty: [{ id: 'nic', nazev: 'bez tělesa' }, { id: 'trubka', nazev: 'průměr trubky' }, { id: 'sirka', nazev: 'šířka dutiny' }, { id: 'hloubka', nazev: 'hloubka dutiny' }],
	dily: [
		dil('stupnice', 'Stupnice', 'stojí', [0, 0, 0], 'nahore', 'Je na pevné části měřítka. Jeden dílek je 1\u00a0mm, deset dílků je 1\u00a0cm.', [-1.6, 0, 0]),
		dil('posuvna', 'Posuvná část', 'posouvá se', [0, -2.1, 0], 'dole', 'Posouvá se po pevné části. Pohybuje pravou velkou čelistí, jednou malou čelistí i hloubkoměrem.', [2, 0, 0]),
		dil('ryska', 'Ryska', 'posouvá se', [3.9, -2, 0], 'nahore', 'Ukazuje na stupnici, kolik milimetrů jsme naměřili. Při zavřených čelistech ukazuje na nulu.'),
		dil('velke', 'Velké čelisti', 'svírají těleso', [0, -3.4, 0], 'dole', 'Měří zvenku. Levá stojí a pravá se posouvá. Sevřou třeba trubku a změříme její průměr.'),
		dil('male', 'Malé čelisti', 'rozevírají se', [0, 1.8, 0], 'nahore', 'Měří zevnitř. Zasuneme je do dutiny a rozevřeme až ke stěnám. Tak změříme šířku dutiny.'),
		dil('hloubkomer', 'Hloubkoměr', 'vysouvá se', [0, 3, 0], 'nahore', 'Je to tyčka, která se vysouvá z konce měřítka. Změříme s ní hloubku dutiny.'),
	],
	kroky: [
		krok('Ryska na nule', 'nic', ['velke', 'ryska'], 20, 'Než začneme měřit, čelisti zavřeme. Když se dotýkají, ryska má ukazovat na nulu stupnice.'),
		krok('Průměr trubky', 'trubka', ['velke'], 30, 'Trubku měříme zvenku velkými čelistmi. Pravou čelist přisouváme, dokud se trubky nedotkne.'),
		krok('Čteme stupnici', 'trubka', ['stupnice', 'ryska'], 22, 'Díváme se kolmo. Najdeme číslo před ryskou a přičteme dílky, které jsou mezi ním a ryskou. Jeden dílek je 1\u00a0mm.', { blizko: true }),
		krok('Šířka dutiny', 'sirka', ['male'], 5, 'Dutinu měříme zevnitř malými čelistmi. Rozevíráme je, dokud se nedotknou obou stěn.'),
		krok('Hloubka dutiny', 'hloubka', ['hloubkomer'], 0, 'Konec měřítka opřeme o okraj dutiny. Hloubkoměr vysouváme, dokud nenarazí na dno.'),
	],
	pohled: { slozeny: [-6, 4], rozlozeny: [-6, 4] },
	panel: PANEL, bez: ['rez'], nahrada,
};
