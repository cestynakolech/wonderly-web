// Reostat a otočný potenciometr: texty a kroky. Bez three.js.
// Texty vycházejí jen ze stránky Rezistor s proměnným odporem, 8. ročník (výklad, zvídavé otázky, obrázky, simulace).
import { nahrada } from './nahrada.js';
import { JEN_CISLA, KONEC } from './rozlozeni.js';

const OTOCNE = ['otocny', 'delic'], ZAROVKA = ['reostat', 'otocny'];
const dil = (id, nazev, pohyb, barva, veta, varianty) => ({ id, nazev, pohyb, barva, veta, rozlozeni: KONEC[id], ...(varianty && { varianty }) });
// od, f = odkud a kam v kroku dojede jezdec; pouzdro = je v kroku nasazené
const krok = (varianta, nazev, dily, zapnuto, od, f, veta, pouzdro = false) => ({ varianta, nazev, dily, zapnuto, od, f, veta, pouzdro, rez: false });

const STYL = `.m3 .po-panel{border:2px solid #2b2a26;border-radius:10px;background:#fff;color:#2b2a26;color-scheme:light;padding:.2rem .7rem .4rem}
.m3 .po-panel label{display:flex;align-items:center;gap:.6rem;font-weight:700;white-space:nowrap}
.m3 .po-panel input{flex:1;min-width:60px;width:100%;height:44px;margin:0;accent-color:#e8590c;cursor:pointer;touch-action:pan-y}
.m3 .po-udaje{display:flex;flex-wrap:wrap;gap:.1rem 1.4rem;margin:0;line-height:1.3;font-weight:700}
.m3 .po-udaje span{white-space:nowrap}
@media(min-width:1000px){.m3 .po-panel{grid-column:1/3;order:1}[data-m3=potenciometr] .m3-postup{order:2}}
/* posuvník rozložení hned pod obrazem, aby byl při tažení vidět model */
@media(max-width:999px){[data-m3=potenciometr] .m3-hlavni{display:flex;flex-wrap:wrap;column-gap:.5rem}[data-m3=potenciometr] .m3-hlavni>*{flex:0 0 100%;min-width:0;box-sizing:border-box}[data-m3=potenciometr] .m3-varianta{order:-4}[data-m3=potenciometr] .m3-scena{order:-3;flex-basis:calc(100% - 6px);box-sizing:content-box}[data-m3=potenciometr] .m3-ovladani{display:contents}[data-m3=potenciometr] .m3-ovladani>*{order:3}[data-m3=potenciometr] .m3-ovladani>.m3-posuv{flex:0 0 100%;order:-2}[data-m3=potenciometr] .po-panel{order:-1}[data-m3=potenciometr] .m3-karta{order:1}[data-m3=potenciometr] .m3-postup{order:2}[data-m3=potenciometr] .m3-dily{order:4}}
/* v nízkém nebo úzkém okně jsou v rozloženém obraze jen čísla, názvy jsou v tlačítkách pod ním */
@media ${JEN_CISLA}{[data-m3=potenciometr] .m3-jmeno i{display:none}[data-m3=potenciometr] .m3-popisky .m3-jmeno{padding:0;border-radius:50%}}
@media(max-width:640px){[data-m3=potenciometr] .m3-scena{flex-basis:calc(100vw - 16px);box-sizing:border-box}.m3 .po-panel{padding:0 .5rem .25rem}.m3 .po-udaje{gap:0 .9rem;font-size:.95rem}}`;
const panel = `<div class="po-panel"><style>${STYL}</style><label><span data-po="nazev">Poloha jezdce</span><input type="range" min="0" max="100" step="25" value="50" data-po="poloha" /></label><p class="po-udaje"><span data-po="drat"></span><span data-po="mereni"></span><span data-po="jas"></span></p></div>`;

export const popis = {
	id: 'potenciometr',
	nadpis: 'Reostat a otočný potenciometr',
	uvod: 'Zapni obvod a posouvej jezdcem. Sleduj, jak dlouhá část drátu je zapojená a co to udělá se žárovkou.',
	zjednoduseni: 'Model je zjednodušený: drát má jen 40 závitů a každý má odpor 1 Ω. Odpor žárovky počítáme stále 10 Ω, ve skutečnosti se s teplotou vlákna mění. Odpor vodičů a proud voltmetrem zanedbáváme. Žluté šipky ukazují dohodnutý směr proudu ve vodičích. Proud prochází i zapojenou částí odporového drátu, tam šipky nekreslíme. Rozložený model ukazuje součástky odpojené a oddálené, obvodem proto neteče proud. Ve skutečnosti by se drát musel z nosiče odvinout.',
	popisObrazu: 'Trojrozměrný model posuvného reostatu v obvodu s baterií, spínačem a žárovkou. Dá se přepnout na otočné provedení a na potenciometr s voltmetrem.',
	nazevVariant: 'Součástka',
	varianty: [
		{ id: 'reostat', nazev: 'Posuvný reostat' },
		{ id: 'otocny', nazev: 'Otočný reostat', dily: {
			nosic: { nazev: 'Izolační nosič', veta: 'Drát je na něm navinutý do oblouku. Nosič nevede proud.' },
			jezdec: { pohyb: 'otáčí se', veta: 'Otáčí se s hřídelkou a jeho konec klouže po drátu.' },
			svorky: { veta: 'Krajní svorky jsou na koncích drátu, prostřední patří jezdci. Zapojená je levá a prostřední.' } } },
		{ id: 'delic', nazev: 'Otočný potenciometr', dily: {
			drat: { pohyb: 'dvě části', veta: 'Oba konce drátu jsou připojené ke zdroji. Jezdec ho rozdělí na dvě části. Voltmetr měří napětí na modrozelené části.' },
			nosic: { nazev: 'Izolační nosič', veta: 'Drát je na něm navinutý do oblouku. Nosič nevede proud.' },
			jezdec: { pohyb: 'otáčí se', veta: 'Otáčí se s hřídelkou. Rozděluje drát na dvě části.' },
			svorky: { veta: 'Zapojené jsou všechny tři: obě krajní ke zdroji, prostřední vede od jezdce k voltmetru.' } } },
	],
	vychoziVarianta: 'reostat',
	bez: ['rez'],
	textChodu: ['▶ Zapnout', '■ Vypnout'],
	proud: 'Směr proudu', proudJde: (s) => !!s.bezi,
	vyzva: ['Vyzkoušej to', 'Zapni obvod a posouvej jezdcem. Klepnutím do modelu zjistíš, co v něm je.'],
	panel,
	dily: [
		dil('drat', 'Odporový drát', 'zahřívá se', '#ff8a2b', 'Oranžová část drátu je zapojená. Čím je delší, tím má větší odpor. Průchodem proudu se drát zahřívá.'),
		dil('nosic', 'Izolační válec', 'nevede proud', '#e9e2d3', 'Je na něm navinutý odporový drát.'),
		dil('jezdec', 'Jezdec', 'posouvá se', '#74b9e8', 'Dotýká se drátu a klouže po něm. Kovová tyč ho vodivě spojuje s jeho svorkou.'),
		dil('svorky', 'Svorky', 'připojení vodičů', '#d8b24a', 'Dvě jsou na koncích drátu, třetí patří jezdci. Zapojená je levá krajní svorka a svorka jezdce.'),
		dil('zarovka', 'Žárovka', '10 Ω', '#ffd43b', 'Je zapojená za sebou s reostatem. Při větším proudu svítí jasněji.', ZAROVKA),
		dil('voltmetr', 'Voltmetr', 'měří napětí', '#8ec7f0', 'Měří napětí mezi jezdcem a levým koncem drátu.', ['delic']),
		dil('zdroj', 'Baterie', '12 V', '#7c8aa0', 'Její napětí se při posunu jezdce nemění.'),
		dil('spinac', 'Spínač', 'uzavírá obvod', '#63b3f0', 'Proud prochází, jen když je spínač zapnutý.'),
		dil('vodice', 'Vodiče', 'vedou proud', '#e98a5b', 'Spojují součástky do obvodu.'),
		dil('hridelka', 'Hřídelka s knoflíkem', 'otáčí se', '#c3a1ff', 'Otáčením knoflíku měníme polohu jezdce.', OTOCNE),
		dil('pouzdro', 'Pouzdro', 'kryje vnitřek', '#d9a441', 'Zakrývá drát a jezdec. Tlačítkem ho sundáš.', OTOCNE),
	],
	kroky: [
		krok('reostat', 'Drát a jezdec', ['drat', 'jezdec'], false, 0.25, 0.75, 'Na izolačním válci je navinutý dlouhý odporový drát. Jezdec se drátu dotýká a posouvá se po něm.'),
		krok('reostat', 'Krátká část', ['drat', 'zarovka'], true, 1, 0.25, 'Jezdec zkrátil zapojenou část drátu na 10 Ω. Odpor je menší, proud vzrostl na 600 mA a žárovka svítí jasněji.'),
		krok('reostat', 'Dlouhá část', ['drat', 'zarovka'], true, 0.25, 1, 'Teď je zapojený celý drát, 40 Ω. Odpor je větší, proud klesl na 240 mA a žárovka svítí slaběji.'),
		krok('otocny', 'Knoflík', ['hridelka', 'pouzdro'], false, 0.25, 0.75, 'Stejný úkol zvládne i otočné provedení. Jezdec je schovaný v pouzdře a otáčí se s hřídelkou.', true),
		krok('otocny', 'Uvnitř', ['drat', 'jezdec'], true, 1, 0.25, 'Bez pouzdra je vidět drát stočený do oblouku. Jezdec zkrátil zapojenou část a proud vzrostl na 600 mA.'),
		krok('delic', 'Dělení napětí', ['drat', 'voltmetr'], true, 0.25, 0.75, 'U potenciometru jsou zapojené oba konce drátu i jezdec. Otočením doprava napětí na voltmetru vzrostlo ze 3 V na 9 V.'),
	],
	pohled: { slozeny: [-10, 30], rozlozeny: [0, 20] },
	nahrada,
};
