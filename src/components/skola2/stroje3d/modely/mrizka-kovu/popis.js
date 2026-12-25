// Drát zblízka: texty a nastavení pro tři stránky 8. ročníku. Bez three.js, aby šly použít i při sestavení stránky.
// Texty vycházejí jen z výkladu stránek Vznik elektrického proudu ve vodiči, Elektrický proud v kovech, odpor vodiče
// a Závislost odporu na vlastnostech vodiče.
import { nahrada } from './nahrada.js';

const MODRA = '#74a9f0', MED = '#e08a4a', DRAT = '#f0cfae', ZELENA = '#69c779', ZLUTA = '#ffd43b', SEDA = '#adb5bd';
const dil = (id, nazev, pohyb, barva, veta) => ({ id, nazev, pohyb, barva, veta, rozlozeni: [0, 0, 0], stitek: 'nahore' });
const krok = (nazev, dily, veta, stav) => ({ nazev, dily, veta, rez: true, stav });

const STYL = `.m3[data-m3^=mrizka-kovu] .m3-lupa{top:auto;bottom:8px}
.m3 .mk-panel{border:2px solid #2b2a26;border-radius:10px;background:#fff;padding:.4rem .7rem;display:flex;flex-wrap:wrap;gap:.4rem .9rem;align-items:center}
.m3 .mk-volba{display:flex;flex-wrap:wrap;align-items:center;gap:.3rem;font-weight:700}.m3 .mk-volba>span{min-width:4.2rem}
.m3 .mk-panel label{flex:1 1 15rem;display:flex;align-items:center;gap:.6rem;font-weight:700;min-width:0;white-space:nowrap}
.m3 .mk-panel input{flex:1;min-width:60px;width:100%;height:44px;margin:0;accent-color:#e8590c;cursor:pointer;touch-action:pan-y;box-sizing:border-box}
.m3 .mk-sloupec{display:flex;align-items:center;gap:.5rem;flex:1 1 8rem;font-weight:700;white-space:nowrap}.m3 .mk-sloupec i{flex:1;display:block;height:18px;border:2px solid #2b2a26;border-radius:6px;background:#f1f3f5;overflow:hidden}.m3 .mk-sloupec b{display:block;height:100%;width:0}
.m3 .mk-tri{display:flex;flex:2 1 24rem;gap:.9rem}.m3 .mk-vzorec{margin:0;font-weight:700;font-size:1.1em;white-space:nowrap}
@media(min-width:1000px){.m3 .mk-panel{grid-column:1/3}}
@media(min-width:641px) and (max-width:999px){.m3[data-m3^=mrizka-kovu] .m3-varianta{order:-3}.m3[data-m3^=mrizka-kovu] .m3-scena{order:-2}.m3[data-m3^=mrizka-kovu] .mk-panel{order:-1}}
@media(max-width:640px){.m3 .mk-panel{padding:.2rem .5rem;gap:.15rem .5rem}.m3 .mk-panel label{flex:1 1 100%;gap:.4rem}.m3 .mk-volba>span{min-width:3.6rem}.m3 .mk-sloupec{flex:1 1 5rem;font-size:.9em}.m3 .mk-panel .mk-tri{display:flex;flex:1 1 100%;gap:.5rem}.m3 .mk-tri .mk-sloupec{flex:1 1 0;flex-direction:column;align-items:stretch;gap:0;line-height:1.15}.m3 .mk-tri .mk-sloupec i{flex:none;height:14px}.m3 .mk-vzorec{font-size:1em}}
@media(max-width:340px){.m3[data-m3^=mrizka-kovu] .m3-dily{grid-template-columns:1fr}}`;
const spinac = '<button type="button" data-mk="spinac" aria-pressed="false">Zapnout spínač</button>';
const sloupec = (co, nazev, barva) => `<div class="mk-sloupec"><span>${nazev}</span><i><b data-mk="${co}" style="background:${barva}"></b></i></div>`;
const volba = (co, nazev, pole, jednotka) => `<div class="mk-volba" role="group" aria-label="${nazev}"><span>${nazev}:</span>${pole.map((x) => `<button type="button" data-mk="${co}" data-hodnota="${x}" aria-pressed="false">${x}\u00a0${jednotka}</button>`).join('')}</div>`;

const VSE = ['drat', 'mrizka', 'elektrony'];
const ZMENSENO = 'Ve skutečnosti jsou atomy i elektrony nepatrné a je jich nesmírně mnoho.';
const SPINAC = dil('spinac', 'Spínač', 'uzavírá obvod', '#8fb3e8', 'Když je vypnutý, obvod je přerušený a proud neprochází.');

export const NASTAVENI = {
	vznik: {
		nadpis: 'Drát zblízka: atomy a volné elektrony',
		uvod: 'Podívej se dovnitř kovového drátu. Zapni spínač a sleduj, co se změní na pohybu elektronů. V posledním kroku drátem proletíš.',
		zjednoduseni: `Model je zjednodušený. ${ZMENSENO} Elektrony kreslíme jen ve zvětšeném kousku drátu, jsou ale ve všech drátech obvodu. Společný posun elektronů je ve skutečnosti mnohem pomalejší než jejich neuspořádaný pohyb, tady je zesílený, aby byl vidět. Modré stopy ukazují, odkud elektron přiletěl.`,
		popisObrazu: 'Trojrozměrný model zvětšeného kousku kovového drátu v obvodu s baterií, spínačem a žárovkou. Uvnitř drátu jsou atomy kovu a mezi nimi se pohybují volné elektrony.',
		vyzva: ['Vyzkoušej to', 'Zapínej a vypínej spínač, nebo pusť kroky. Klepnutím do modelu zjistíš, co v něm je.'],
		panel: `<div class="mk-panel"><style>${STYL}</style>${spinac}</div>`,
		dily: [
			dil('mrizka', 'Atomy kovu', 'zůstávají na místě', MED, 'Drát zůstává na místě. Elektrický proud není proud samotných atomů kovu.'),
			dil('elektrony', 'Volné elektrony', 'záporný náboj', MODRA, 'Jsou v kovu i bez baterie. Po zapojení obvodu přenášejí proud.'),
			dil('drat', 'Kovový drát', 'vodič', DRAT, 'Je to vodič: obsahuje částice, které mohou přenášet náboj.'),
			dil('baterie', 'Baterie', 'zdroj napětí', ZELENA, 'Na záporné svorce je přebytek elektronů, na kladné chybějí. Mezi svorkami je elektrické napětí.'),
			dil('zarovka', 'Žárovka', 'spotřebič', ZLUTA, 'Svítí, jen když je obvod uzavřený.'),
			SPINAC,
		],
		kroky: [
			krok('Atomy kovu', ['mrizka'], 'Uvnitř drátu jsou atomy kovu. Zůstávají na místě, i když drátem prochází proud.', { spinac: false }),
			krok('Volné elektrony', ['elektrony'], 'Mezi atomy jsou volné elektrony. Spínač je vypnutý, a tak se každý pohybuje jiným směrem.', { spinac: false }),
			krok('Zapnuto', ['elektrony', 'spinac'], 'Pohyb elektronů získá společný směr: od záporné svorky ke kladné. Tomu říkáme elektrický proud.', { spinac: true }),
			krok('Dva směry', ['baterie'], 'Pozor: dohodnutý směr proudu se označuje opačně, od + k −. Elektrony se přitom dál pohybují od − k +.', { spinac: true, dohodnuty: true }),
			krok('Průlet drátem', [], 'Letíš drátem od záporné svorky ke kladné, stejně jako elektrony. Atomy kovu zůstávají na místě.', { spinac: true, let: true }),
		],
	},
	odpor: {
		nadpis: 'Proč drát klade proudu odpor',
		uvod: 'Sleduj, jak elektrony narážejí do částic mřížky. Zahřej drát, nebo vyměň měď za konstantan a dívej se na žárovku.',
		zjednoduseni: `Model je zjednodušený. ${ZMENSENO} Společný posun elektronů je zesílený, aby byl vidět. Rozdíl mezi mědí a konstantanem je ve skutečnosti mnohem větší. Sloupce Teplota, Odpor a Proud slouží jen k porovnání. Fialová stopa ukazuje cestu jednoho elektronu. Žlutě se rozsvítí částice, do které elektron právě narazil.`,
		popisObrazu: 'Trojrozměrný model zvětšeného kousku drátu v obvodu s baterií, spínačem a žárovkou. Elektrony narážejí do částic krystalové mřížky a mění směr.',
		vyzva: ['Vyzkoušej to', 'Měň teplotu a materiál drátu. Sleduj sloupce Odpor a Proud a jas žárovky.'],
		nazevVariant: 'Materiál drátu',
		varianty: [
			{ id: 'med', nazev: 'Měď' },
			{ id: 'konstantan', nazev: 'Konstantan', dily: { mrizka: { veta: 'Konstantan je slitina mědi a niklu. Oranžové kuličky jsou měď, šedé nikl.' }, drat: { veta: 'Drát je z konstantanu. Má větší měrný odpor než měď, proto vede proud hůř.' } } },
		],
		vychoziVarianta: 'med',
		panel: `<div class="mk-panel"><style>${STYL}</style>${spinac}<label data-mk="ohrivani">Zahřát drát<input type="range" min="0" max="100" value="0" step="1" data-mk="teplota" /></label><div class="mk-tri">${sloupec('sl-teplota', 'Teplota', '#e03131')}${sloupec('sl-odpor', 'Odpor', '#7048e8')}${sloupec('sl-proud', 'Proud', '#1c6fe0')}</div></div>`,
		dily: [
			dil('mrizka', 'Částice mřížky', 'kmitají na místě', MED, 'Tvoří pravidelně uspořádanou krystalovou mřížku. Brání usměrněnému pohybu elektronů.'),
			dil('elektrony', 'Volné elektrony', 'záporný náboj', MODRA, 'Nejsou vázané k jedinému atomu. Při srážkách předávají energii mřížce.'),
			dil('drat', 'Drát', 'klade odpor', DRAT, 'Drát je z mědi. Měď vede proud dobře, proto se používá na vedení.'),
			dil('baterie', 'Baterie', 'zdroj napětí', ZELENA, 'Vlevo má záporný pól, vpravo kladný.'),
			dil('zarovka', 'Žárovka', 'ukazuje proud', ZLUTA, 'Čím větší proud obvodem prochází, tím jasněji svítí.'),
			SPINAC,
		],
		kroky: [
			krok('Krystalová mřížka', ['mrizka'], 'Kov má pravidelně uspořádanou krystalovou mřížku. Spínač je vypnutý, volné elektrony se pohybují neuspořádaně.', { varianta: 'med', spinac: false, t: 0 }),
			krok('Usměrněný pohyb', ['elektrony'], 'Po zapnutí přibude usměrněný pohyb od záporného pólu ke kladnému. Dohodnutý směr proudu je opačný.', { varianta: 'med', spinac: true, t: 0, dohodnuty: true }),
			krok('Srážky', ['elektrony', 'mrizka'], 'Elektrony se srážejí s částicemi mřížky a mění směr. Drát tak klade proudu odpor.', { varianta: 'med', spinac: true, t: 0, detail: true }),
			krok('Drát se zahřívá', ['mrizka', 'drat'], 'Při srážkách předávají elektrony energii mřížce. Její částice více kmitají a drát se zahřívá.', { varianta: 'med', spinac: true, t: 0, ohrev: 0.6 }),
			krok('Horký drát', ['mrizka', 'drat', 'zarovka'], 'Drát jsme zahřáli ještě víc. Jeho odpor vzrostl, proud se zmenšil a žárovka svítí méně.', { varianta: 'med', spinac: true, t: 1 }),
			krok('Jiný materiál', ['mrizka', 'drat', 'zarovka'], 'Stejně velký drát z konstantanu má větší měrný odpor. Proud je menší a žárovka svítí méně než s mědí.', { varianta: 'konstantan', spinac: true, t: 0 }),
		].map((k) => ({ ...k, varianta: k.stav.varianta })),
	},
	rozmery: {
		nadpis: 'Delší a tlustší drát: jak se změní odpor',
		uvod: 'Měň délku a průřez drátu z konstantanu. Pod modelem hned uvidíš výpočet odporu.',
		zjednoduseni: `Model je zjednodušený. ${ZMENSENO} Skutečný drát je proti své tloušťce mnohem delší. Kreslíme proto jen poměry: dvakrát delší drát má v modelu dvakrát víc atomů za sebou, třikrát větší průřez má třikrát víc řad atomů vedle sebe. Baterie dává stále stejné napětí a drát má stále stejnou teplotu.`,
		popisObrazu: 'Trojrozměrný model drátu z konstantanu připojeného k baterii. Dá se měnit jeho délka a průřez a v něm je vidět, kudy procházejí elektrony.',
		vyzva: ['Vyzkoušej to', 'Změň délku, nebo průřez. Vždy změň jen jednu věc a sleduj, co udělá odpor.'],
		panel: `<div class="mk-panel"><style>${STYL}</style>${volba('delka', 'Délka', [12, 24, 36], 'm')}${volba('prurez', 'Průřez', [1, 3, 6], 'mm²')}<p class="mk-vzorec" aria-live="polite"></p>${sloupec('sl-proud', 'Proud', '#1c6fe0')}</div>`,
		dily: [
			dil('mrizka', 'Atomy v mřížce', 'brzdí elektrony', MED, 'Konstantan je slitina mědi a niklu, proto mají atomy dvě barvy. Elektrony do nich cestou narážejí.'),
			dil('elektrony', 'Elektrony', 'procházejí drátem', MODRA, 'V tlustším drátu mají k pohybu víc místa.'),
			dil('drat', 'Drát z konstantanu', 'vodič', '#cfd6da', 'Jeho měrný odpor je ρ = 0,50 Ω·mm²/m.'),
			dil('baterie', 'Baterie', 'zdroj napětí', ZELENA, 'Vlevo má záporný pól, vpravo kladný. Dává pořád stejné napětí.'),
		],
		kroky: [
			krok('Krátký drát', VSE, 'Drát z konstantanu má délku 12 m a průřez 1 mm². Jeho odpor je 6 Ω.', { spinac: true, l: 12, S: 1 }),
			krok('Delší drát', VSE, 'Drát je dvakrát delší. Elektrony cestou narazí do víc atomů. Odpor je dvakrát větší: 12 Ω.', { spinac: true, l: 24, S: 1 }),
			krok('Co je průřez', [], 'Průřez S je plocha, kterou uvidíš, když drát rovně přestřihneš. Tady má 1 mm².', { spinac: true, l: 12, S: 1, prurez: true }),
			krok('Tlustší drát', VSE, 'Délka je zase 12 m, průřez třikrát větší. Elektrony mají víc místa. Odpor je třikrát menší: 2 Ω.', { spinac: true, l: 12, S: 3 }),
			krok('Dlouhý a tlustý', VSE, 'Drát má délku 36 m a průřez 6 mm². Spočítáme R = ρ · l : S = 0,50 · 36 : 6 = 3 Ω.', { spinac: true, l: 36, S: 6 }),
		],
	},
};

export function popisPro(nastaveni = 'vznik') {
	const p = NASTAVENI[nastaveni]; if (!p) throw new Error('Neznámé nastavení drátu: ' + nastaveni);
	return { id: 'mrizka-kovu' + (nastaveni === 'vznik' ? '' : '--' + nastaveni), nastaveni, bez: ['rozlozeni'], rezNaZacatku: true, samoSpustit: true, lupaDole: true, nazevDilu: 'Co v modelu vidíš', pohled: { slozeny: [-12, 12], rozlozeny: [-12, 12] }, ...p, nahrada: () => nahrada(nastaveni) };
}
export const popis = popisPro('vznik');
