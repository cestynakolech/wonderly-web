// Stavebnice obvodu: texty a kroky. Bez three.js.
// Texty vycházejí jen z výkladu stránek Elektrické obvody, Zapojení za sebou a vedle sebe, Měření proudu a napětí (8. r.) a Jednoduché elektrické obvody (6. r.).
import { nahrada } from './nahrada.js';
import { KONEC } from './rozlozeni.js';

const POSUN = { vodice: [-1, -0.75, 2.2], pojistka: [-0.6, 0, 0], zarovka2: [-1.35, 0, 0], zkrat: [0, 0.15, 0], voltmetr: [0.3, 0, 0] }; // jmenovky v rozloženém pohledu
const dil = (id, nazev, pohyb, barva, veta, varianty) => ({ id, nazev, pohyb, barva, veta, ...(varianty && { varianty }), rozlozeni: KONEC[id], stitek: id === 'zarovka' ? 'dole' : 'nahore', ...(POSUN[id] && { stitekPosun: POSUN[id] }) });
const krok = (varianta, nazev, dily, nastav, veta, rez = false) => ({ varianta, nazev, dily, nastav, veta, rez });
const DVE = ['zasebou', 'vedle'], leva = (veta) => ({ zarovka: { nazev: 'Levá žárovka', veta } });

const STYL = `.m3 .so-panel{display:grid;gap:.4rem}.m3 .so-radek{display:flex;flex-wrap:wrap;gap:.4rem}
.m3 .so-pozor{margin:0;border:3px solid #c92a2a;border-radius:10px;background:#fff5f5;padding:.35rem .7rem;line-height:1.25}
@media(min-width:1000px){.m3 .so-panel{grid-column:1/3}}
/* pod obrazem je hned posuvník rozložení (u zkratu nejdřív varování), aby byl při tažení vidět obraz; karta je až pod ovládáním */
@media(max-width:999px){.m3 .so-panel{display:contents}[data-m3=stavebnice-obvodu] .m3-ovladani{order:0}[data-m3=stavebnice-obvodu] .m3-posuv{order:-1}[data-m3=stavebnice-obvodu] .m3-karta,.m3 .so-radek,[data-m3=stavebnice-obvodu] .m3-dily,[data-m3=stavebnice-obvodu] .m3-postup{order:1}}
@media(max-width:999px) and (max-height:500px){.m3 .so-pozor{font-size:.8rem;padding:.15rem .5rem}} /* telefon na šířku: varování i posuvník se vejdou pod obraz */
@media(max-width:640px){.m3 .so-radek,[data-m3=stavebnice-obvodu] .m3-postup{order:3}[data-m3=stavebnice-obvodu] .m3-dily{order:4}}`;

export const popis = {
	id: 'stavebnice-obvodu',
	nadpis: 'Stavebnice obvodu ve 3D',
	uvod: 'Zavři spínač a sleduj žluté šipky. Ukazují, kudy a kterým směrem jde proud. Tlačítko Řez odkryje vnitřek patice a objímky.',
	zjednoduseni: 'Model je zjednodušený. Každá žárovka má stále stejný odpor 30 Ω a odpor drátů nepočítáme. Rychlejší šipky znamenají větší proud, ve skutečnosti proud vidět není. Pojistka se tady taví pomalu, aby to bylo vidět. Při opravdovém pokusu nejdřív odpoj zdroj a teprve potom vyměňuj součástky. Zkrat nikdy nezkoušej, vodiče se zahřívají a hrozí požár. Zásuvku k pokusům nikdy nepoužívej.',
	popisObrazu: 'Trojrozměrný model elektrického obvodu s baterií, spínačem, pojistkou a žárovkou. Zapojení se dá přepínat.',
	nazevVariant: 'Zapojení',
	varianty: [
		{ id: 'jedna', nazev: 'Jedna žárovka' },
		{ id: 'zasebou', nazev: 'Za sebou', dily: { ...leva('Je ve stejné cestě jako pravá žárovka. Když svítí, prochází oběma stejný proud 100 mA a na každé je napětí 3 V.'), zarovka2: { veta: 'Je ve stejné cestě jako levá žárovka. Když svítí, prochází oběma stejný proud 100 mA a na každé je napětí 3 V.' } } },
		{ id: 'vedle', nazev: 'Vedle sebe', dily: { ...leva('Má vlastní větev. Když svítí, je na ní stejné napětí jako na zdroji, 6 V, a prochází jí proud 200 mA.'), zarovka2: { veta: 'Má vlastní větev. Když levou žárovku vyšroubuješ, pravá může svítit dál.' } } },
		{ id: 'zkrat', nazev: 'Zkrat', dily: { zarovka: { veta: 'Nerozsvítí se. Zkratový drát ji přemostil a proud jde po zavření spínače mimo ni.' } } },
		{ id: 'meridla', nazev: 'Měřidla' },
	],
	vychoziVarianta: 'jedna',
	lupaDole: true,
	textChodu: ['▶ Zavřít spínač', '■ Otevřít spínač'],
	panel: `<div class="so-panel"><style>${STYL}</style><p class="so-pozor" hidden><strong>Pozor, nebezpečný stav!</strong> Při zkratu se vodiče zahřívají a hrozí požár. Zkrat nikdy nezkoušej.</p><div class="so-radek"><button type="button" data-so="0">Vyšroubovat žárovku</button><button type="button" data-so="1" hidden>Vyšroubovat pravou</button><button type="button" data-so="pojistka" hidden>Vyměnit pojistku</button></div></div>`,
	nazevDilu: 'Součástky',
	dily: [
		dil('baterie', 'Baterie', 'zdroj napětí', '#e0a63a', 'Čtyři tužkové články za sebou. Každý má 1,5 V, dohromady dávají 6 V. Výčnělek článku je kladná svorka (+), rovná plocha je záporná svorka (−).'),
		dil('vodice', 'Vodiče', 'vedou proud', '#f08c4a', 'Spojují součástky. Proud jde od kladné svorky baterie k záporné.'),
		dil('spinac', 'Spínač', 'otevírá cestu', '#4dabf7', 'Zavřený spínač cestu uzavře, otevřený ji přeruší.'),
		dil('pojistka', 'Tavná pojistka', 'chrání obvod', '#c5cbd1', 'Má uvnitř tenký drátek. Při příliš velkém proudu se roztaví a přeruší obvod.'),
		dil('zarovka', 'Žárovka v objímce', 'spotřebič', '#ffe08a', 'V baňce je tenké wolframové vlákno. Jeden konec je připojen k závitu patice, druhý ke kontaktu na spodku.'),
		dil('zarovka2', 'Pravá žárovka', 'spotřebič', '#ffc078', 'Druhý spotřebič v obvodu. S levou žárovkou může být zapojená za sebou, nebo vedle sebe.', DVE),
		dil('uzly', 'Uzly', 'spojují větve', '#b197fc', 'Místa, kde se vodiče větví a zase spojují. V jednom se proud rozdělí, ve druhém se spojí.', ['vedle']),
		dil('zkrat', 'Zkratový drát', 'přemostil žárovku', '#ff6b6b', 'Po zavření spínače vede proud mimo žárovku. Proud je pak velmi velký.', ['zkrat']),
		dil('ampermetr', 'Ampérmetr', 'měří proud', '#8ce99a', 'Zapojuje se do cesty proudu, za sebou se žárovkou. Prochází jím stejný proud jako žárovkou.', ['meridla']),
		dil('voltmetr', 'Voltmetr', 'měří napětí', '#74c0fc', 'Připojuje se vedle žárovky, k oběma jejím vývodům. Prochází jím jen nepatrný proud.', ['meridla']),
	],
	kroky: [
		krok('jedna', 'Otevřený spínač', ['spinac'], { zapnuto: false }, 'Spínač je otevřený a cesta je přerušená. Proud neteče nikde v obvodu a žárovka nesvítí.'),
		krok('jedna', 'Zavřený spínač', ['spinac', 'zarovka'], { zapnuto: true }, 'Spínač cestu uzavřel. Proud 200 mA teče celým obvodem naráz, od kladné svorky k záporné, a žárovka svítí.'),
		krok('jedna', 'Uvnitř žárovky', ['zarovka'], { zapnuto: true }, 'Proud projde závitem patice, tenkým vláknem a kontaktem na spodku. Vlákno se rozžhaví a svítí.', true),
		krok('zasebou', 'Za sebou', ['zarovka', 'zarovka2'], { zapnuto: true, potom: 3.6 }, 'Obě žárovky jsou v jedné cestě. Když jednu vyšroubuješ, cesta se přeruší a zhasnou obě.'),
		krok('vedle', 'Vedle sebe', ['zarovka', 'zarovka2', 'uzly'], { zapnuto: true, potom: 3.6 }, 'Každá žárovka má svou větev. Když jednu vyšroubuješ, druhá svítí dál.'),
		krok('zkrat', 'Zkrat a pojistka', ['pojistka', 'zkrat'], { zapnuto: true }, 'Nebezpečný stav! Drát přemostil žárovku a proud je velmi velký. Tenký drátek v pojistce se roztaví a přeruší obvod.'),
		krok('meridla', 'Měřidla', ['ampermetr', 'voltmetr'], { zapnuto: true }, 'Ampérmetr je v cestě proudu a ukazuje 200 mA. Voltmetr je připojený vedle žárovky a ukazuje 6 V.'),
	],
	pohled: { slozeny: [-7, 40], rozlozeny: [0, 16] },
	nahrada,
};
