// Zrcadlo a periskop: texty, posuvníky a kroky. Bez three.js, aby šly použít i při sestavení stránky.
// Texty vycházejí jen z výkladu stránky Optika rovinného zrcadla, 7. ročník.
import { nahrada } from './nahrada.js';
import { VZDALENOST, OKO, SKLON } from './fyzika.js';

export const dilku = (n) => `${n} ${n === 1 ? 'dílek' : 'dílky'}`; // jen 1 až 4
const Z = ['zrcadlo'], P = ['periskop'];
// Rozložit jde periskop: trubice se vysune z ponorky do strany a zrcadla z jejích otvorů. Strom a ponorka zůstanou na místě.
const ROZLOZENI = { trubice: [4.75, 0, 0], horni: [2.8, 0, 0], dolni: [6.75, 0, 0], okoP: [6.1, 0, 0] };
const DOLE = ['horni', 'dolni', 'ponorka'], STITEK = { horni: [-0.85, -0.15, 0], dolni: [0.3, -0.1, 0], trubice: [-0.1, 0, 0] }; // jmenovka pod dílem; o kolik je posunutá, aby nic nezakryla
const dil = (id, nazev, pohyb, barva, varianty, veta, odkryj) => ({ id, nazev, pohyb, barva, varianty, veta, rozlozeni: ROZLOZENI[id] ?? [0, 0, 0], stitek: DOLE.includes(id) ? 'dole' : 'nahore', ...(STITEK[id] && { stitekPosun: STITEK[id] }), ...(odkryj && { odkryj, odkryjVRezu: [] }) });
/** od = odkud se věci v kroku pohnou, kam = kde skončí, zapnuto = svítí se */
const krok = (varianta, nazev, dily, zapnuto, kam, veta, dalsi = {}) => ({ varianta, nazev, dily, zapnuto, kam, veta, rez: varianta === 'periskop', ...dalsi });

const STYL = `.m3 .zp-panel{border:2px solid #2b2a26;border-radius:10px;background:#fff;color:#2b2a26;padding:.2rem .7rem .35rem}
.m3 .zp-radek{display:flex;flex-wrap:wrap;gap:0 1.4rem}.m3 .zp-radek label{flex:1 1 15rem;display:flex;align-items:center;gap:.6rem;font-weight:700;min-width:0;white-space:nowrap}
.m3 .zp-panel input{flex:1;min-width:60px;width:100%;height:44px;margin:0;accent-color:#e8590c;cursor:pointer;touch-action:pan-y}
.m3 .zp-panel output{min-width:2.6rem;text-align:right}.m3 .zp-stav{margin:0;line-height:1.25;font-weight:700;color:#1558b0}
@media(min-width:1000px){.m3 .zp-panel{grid-column:1/3}}
@media(max-width:999px){[data-m3=zrcadlo-a-periskop] .m3-varianta{order:-1}[data-m3=zrcadlo-a-periskop] .m3-scena,[data-m3=zrcadlo-a-periskop] .zp-panel{order:0}[data-m3=zrcadlo-a-periskop] .m3-karta{order:1}[data-m3=zrcadlo-a-periskop] .m3-postup{order:2}[data-m3=zrcadlo-a-periskop] .m3-ovladani{order:3}[data-m3=zrcadlo-a-periskop] .m3-dily{order:4}}
/* posuvník rozložení hned pod obrazem, aby byl při tažení vidět model; Spustit a Řez zůstanou pod kroky */
@media(max-width:999px){.m3[data-m3=zrcadlo-a-periskop] .m3-hlavni{grid-template-columns:auto minmax(0,1fr)}.m3[data-m3=zrcadlo-a-periskop] .m3-hlavni>*{grid-column:1/-1}.m3[data-m3=zrcadlo-a-periskop] .m3-ovladani{display:contents}.m3[data-m3=zrcadlo-a-periskop] .m3-posuv{grid-column:1/-1;order:0}.m3[data-m3=zrcadlo-a-periskop] [data-akce=chod],.m3[data-m3=zrcadlo-a-periskop] [data-akce=rez]{order:3;justify-self:start}}
@media(max-width:640px){.m3 .zp-panel{padding:.15rem .5rem .3rem}.m3 .zp-stav{min-height:2.5em}.m3 .zp-radek{flex-wrap:nowrap;gap:.8rem}.m3 .zp-radek label{flex:1 1 0}.m3 .zp-radek-dva label{flex-direction:column;align-items:stretch;gap:0;line-height:1.1}.m3 .zp-radek-dva input{flex:none;margin-top:-6px}
[data-m3=zrcadlo-a-periskop] .m3-postup{flex-wrap:nowrap}[data-m3=zrcadlo-a-periskop] .m3-postup ol{flex-basis:0}[data-m3=zrcadlo-a-periskop] .m3-postup>button{padding:.3rem .35rem;white-space:nowrap}}`;
const posuv = (nazev, co, m, krokPosuvu, udaj = '') => `<label>${nazev}<input type="range" min="${m.od}" max="${m.do}" step="${krokPosuvu}" value="${m.start}" data-zp="${co}" />${udaj}</label>`;

export const popis = {
	id: 'zrcadlo-a-periskop',
	nadpis: 'Zrcadlo a periskop ve 3D',
	uvod: 'Posouvej postavu před zrcadlem a sleduj její obraz. Pusť světlo a uvidíš, proč ho oko vidí za zrcadlem. Pak přepni na periskop, ten můžeš i rozložit.',
	zjednoduseni: 'Model je zjednodušený. Předmět odráží světlo na všechny strany, kreslíme jen několik paprsků. Žluté kuličky ukazují, kudy světlo jde, ve skutečnosti je světlo mnohem rychlejší. Za zrcadlem doopravdy nic není: průhledná postava jen ukazuje, kde ji oko vidí. Strom by byl ve skutečnosti mnohem větší a dál od ponorky.',
	popisObrazu: 'Trojrozměrný model. Postava stojí před rovinným zrcadlem a za zrcadlem je naznačený její zdánlivý obraz. Dá se přepnout na periskop ponorky v řezu.',
	vyzva: ['Vyzkoušej to', 'Pohni posuvníkem pod obrazem, pusť světlo, nebo projdi kroky. Klepnutím do modelu zjistíš, co v něm je.'],
	nazevVariant: 'Co chceš vidět',
	varianty: [{ id: 'zrcadlo', nazev: 'Zrcadlo' }, { id: 'periskop', nazev: 'Periskop' }],
	vychoziVarianta: 'zrcadlo',
	lupaDole: true,
	textChodu: ['▶ Pustit světlo', '■ Vypnout světlo'],
	panel: `<div class="zp-panel"><style>${STYL}</style><div class="zp-radek zp-radek-dva" data-zp-varianta="zrcadlo">${posuv('Místo postavy', 'd', VZDALENOST, 1)}${posuv('Místo oka', 'oko', OKO, 1)}</div><div class="zp-radek" data-zp-varianta="periskop" hidden>${posuv('Sklon zrcadla', 'sklon', SKLON, SKLON.krok, '<output data-zp="udaj">45°</output>')}</div><p class="zp-stav">Předmět je 3 dílky před zrcadlem, obraz 3 dílky za zrcadlem.</p></div>`,
	dily: [
		dil('predmet', 'Předmět', 'před zrcadlem', '#3bc9db', Z, 'Postava je osvětlená a odráží světlo. Zvedá pravou ruku s míčkem a na triku má písmeno K.'),
		dil('obraz', 'Obraz v zrcadle', 'zdánlivý', '#a5d8ff', Z, 'Je stejně velký a stejně daleko od zrcadla jako předmět. Je vzpřímený, ale stranově převrácený.'),
		dil('zrcadlo', 'Rovinné zrcadlo', 'odráží světlo', '#d0a77e', Z, 'Platí na něm zákon odrazu: úhel odrazu se rovná úhlu dopadu.'),
		dil('oko', 'Oko', 'vidí obraz', '#ffffff', Z, 'Obraz vidí vždy ve směru paprsků, které do něj přicházejí.'),
		dil('strom', 'Strom', 'předmět na břehu', '#8ce99a', P, 'Je osvětlený a odráží světlo. Část světla vejde nahoře do periskopu.'),
		dil('horni', 'Horní zrcadlo', 'jde natočit', '#b197fc', P, 'Je rovinné. Když má správný sklon, odrazí světlo od stromu trubicí dolů.', ['trubice', 'ponorka']),
		dil('dolni', 'Dolní zrcadlo', 'stojí', '#b197fc', P, 'Je také rovinné. Světlo, které na něj přijde trubicí, odrazí k oku.', ['trubice', 'ponorka']),
		dil('trubice', 'Trubice', 'drží zrcadla', '#ced4da', P, 'Nahoře vyčnívá nad hladinu, dole končí v ponorce.'),
		dil('ponorka', 'Ponorka', 'pod hladinou', '#aebdca', P, 'Je celá pod hladinou. Periskop umožní vidět, co je nad vodou.'),
		dil('okoP', 'Oko', 'v ponorce', '#ffffff', P, 'Patří pozorovateli v ponorce. Strom uvidí, když světlo dojde až k němu.', ['trubice', 'ponorka']),
	],
	kroky: [
		krok('zrcadlo', 'Kde je obraz', ['obraz'], false, { d: 3, oko: 2 }, 'Postava stojí 3 dílky před zrcadlem. Její obraz vidíme 3 dílky za zrcadlem. Je stejně velký a vzpřímený.', { od: { d: 2 }, tau: 0.35 }),
		krok('zrcadlo', 'Postava jde blíž', ['predmet', 'obraz'], false, { d: 1, oko: 2 }, 'Postava přišla na 1 dílek k zrcadlu. Obraz se přiblížil také a zůstal stejně velký.', { od: { d: 3 }, tau: 0.4 }),
		krok('zrcadlo', 'Odraz do oka', ['zrcadlo', 'oko'], true, { d: 2, oko: 2 }, 'Paprsky od postavy se odrazí od zrcadla do oka. Oko vidí obraz v jejich směru, tedy za zrcadlem. Směr ukazují čárkované čáry.'),
		krok('zrcadlo', 'Oko jinde', ['oko'], true, { d: 2, oko: 5 }, 'Oko se posunulo a paprsky se odrážejí v jiném místě zrcadla. Obraz ale zůstal tam, kde byl.', { od: { d: 2, oko: 2 }, tau: 0.4 }),
		krok('zrcadlo', 'Pravá, nebo levá', ['predmet', 'obraz'], false, { d: 2, oko: 2 }, 'Postava mává pravou rukou, v zrcadle to vypadá jako levá. Obraz je stranově převrácený. Všimni si i písmene K.', { ruce: true }),
		krok('zrcadlo', 'Zdánlivý obraz', ['zrcadlo'], true, { d: 2, oko: 2 }, 'Za zrcadlo jsme dali stínítko a nic na něm není. Paprsky se od zrcadla odrazily, za něj nedošly. Obraz je zdánlivý, vytvoří ho jen náš zrak.', { stinitko: true }),
		krok('periskop', 'Dvě zrcadla', ['horni', 'dolni'], true, { sklon: 45 }, 'Světlo od stromu se na horním zrcadle odrazí dolů a na dolním do oka. Na každém zrcadle platí, že úhel odrazu se rovná úhlu dopadu.'),
		krok('periskop', 'Špatný sklon', ['horni'], true, { sklon: 40 }, 'Horní zrcadlo má jiný sklon. Úhel dopadu i úhel odrazu jsou teď 50°, a tak světlo skončí na stěně trubice. Oko strom nevidí.', { od: { sklon: 45 }, tau: 0.35 }),
	],
	pohled: { slozeny: [-31, 15], rez: [-13, 8], rozlozeny: [-13, 8] },
	nahrada,
};
