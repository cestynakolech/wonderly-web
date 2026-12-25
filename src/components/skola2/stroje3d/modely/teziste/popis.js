// Těžiště a stabilita: texty a kroky. Bez three.js, aby šly použít i při sestavení stránky.
// Texty vycházejí jen z výkladu 7. ročníku, podtéma Těžiště (těžnice, těžiště mimo těleso, stabilita, rovnovážné polohy).
import { nahrada } from './nahrada.js';
import { NEJVIC, mez } from './fyzika.js';

const STOJI = Math.floor(mez(0)), PADA = STOJI + 1; // celé stupně kolem mezního náklonu, počítá fyzika.js
const dil = (id, nazev, pohyb, barva, varianty, veta, navic) => ({ id, nazev, pohyb, barva, varianty, veta, rozlozeni: [0, 0, 0], stitek: 'nahore', ...navic });
const krok = (i, varianta, nazev, dily, veta) => ({ varianta, nazev, dily, faze: [i / 8, i / 8 + 0.004], stoj: i / 8 + 0.004, trvani: 0.1, veta });
const STYL = `.m3 .tz-panel{border:2px solid #2b2a26;border-radius:10px;background:#fff;color:#2b2a26;padding:.3rem .7rem}
.m3[data-m3=teziste] .m3-lupa{top:auto;bottom:8px}
.m3 .tz-rada{display:flex;flex-wrap:wrap;align-items:center;gap:.3rem .6rem;font-size:1rem;line-height:1.1;font-weight:700}
.m3 .tz-rada label{display:flex;align-items:center;gap:.5rem;flex:1 1 15rem;min-width:0}
.m3 .tz-rada output{min-width:2.4em;text-align:right}
.m3 .tz-rada input{flex:1;min-width:60px;width:100%;height:44px;margin:0;accent-color:#e8590c;cursor:pointer;touch-action:pan-y}
@media(min-width:1000px){.m3 .tz-panel{grid-column:1/3}}
@media(min-width:641px) and (max-width:999px){.m3[data-m3^=teziste] .m3-varianta{order:-3}.m3[data-m3^=teziste] .m3-scena{order:-2}.m3[data-m3^=teziste] .tz-panel{order:-1}}
@media(max-width:640px){.m3 .tz-panel{order:0;padding:.2rem .5rem}.m3 .tz-nazev{display:none}.m3 .tz-rada{gap:.2rem .4rem;font-size:.95rem}.m3 [data-tz=naklon]{display:grid;grid-template-columns:minmax(0,1fr) auto}.m3 [data-tz=naklon] button{grid-column:2;grid-row:1/3}.m3 .tz-rada output{min-width:2.2em}}
@media(max-width:360px){.m3 [data-tz=naklon]{grid-template-columns:minmax(0,1fr)}.m3 [data-tz=naklon] button{grid-column:1;grid-row:auto}}`;

export const popis = {
	id: 'teziste',
	nadpis: 'Těžiště v prostoru',
	uvod: 'Najdi těžiště hrnečku, nakláněj kvádr do všech stran a vychyl tělesa ze tří rovnovážných poloh.',
	zjednoduseni: 'Model je zjednodušený. Hrneček i kvádr jsou průhledné, aby bylo vidět těžiště uvnitř. Každé těleso je celé z jedné látky. Těžnice a svislice jsou jen myšlené čáry. Kvádr po podložce neklouže. Kývání se ve skutečnosti utiší pomaleji.',
	popisObrazu: 'Trojrozměrný model ve třech částech: hrneček zavěšený na háčku, kvádr na naklápěcí podložce a tři tělesa v rovnovážných polohách.',
	vyzva: ['Vyzkoušej to', 'Pusť kroky, nebo si pokus nastav sám pod obrázkem. Klepnutím do modelu zjistíš, co v něm je.'],
	nazevVariant: 'Pokus',
	varianty: [
		{ id: 'zaves', nazev: 'Zavěšení', dily: { teziste: { veta: 'Leží v průsečíku těžnic. U hrnečku je v dutině, tedy mimo sklo.' } } },
		{ id: 'naklon', nazev: 'Naklápění', dily: { teziste: { veta: 'Kvádr je pravidelné těleso, proto má těžiště ve svém geometrickém středu.' } } },
		{ id: 'rovnovaha', nazev: 'Rovnováha', dily: { teziste: { veta: 'Kroužek ukazuje, kde těžiště bylo před vychýlením. Sleduj, jestli se zvedne, klesne, nebo zůstane stejně vysoko.' } } },
	],
	vychoziVarianta: 'zaves',
	bez: ['rez', 'rozlozeni'],
	chodRusiKrok: true,
	lupaDole: true,
	panel: `<div class="tz-panel"><style>${STYL}</style>
<div class="tz-rada" data-tz="zaves" role="group" aria-label="Bod závěsu"><span class="tz-nazev">Zavěs hrneček:</span><button type="button" data-tz-bod="0">za ucho</button><button type="button" data-tz-bod="1">za okraj</button><button type="button" data-tz-bod="2">za dno</button><button type="button" data-tz-akce="smaz" aria-label="Smazat těžnice">Smazat</button></div>
<div class="tz-rada" data-tz="naklon" hidden><label><span>Náklon</span><input type="range" min="0" max="${NEJVIC}" step="1" value="0" data-tz-posuv="u" aria-label="Náklon podložky ve stupních" /><output data-tz-cislo="u">0°</output></label><label><span>Směr</span><input type="range" min="0" max="360" step="15" value="0" data-tz-posuv="f" aria-label="Směr náklonu ve stupních" /><output data-tz-cislo="f">0°</output></label><button type="button" data-tz-akce="postav">Postavit</button></div>
<div class="tz-rada" data-tz="rovnovaha" hidden><button type="button" data-tz-akce="vychyl">Vychýlit všechna tělesa</button></div></div>`,
	dily: [
		dil('hrnecek', 'Skleněný hrneček', 'visí', '#74c0fc', ['zaves'], 'Je to duté těleso s uchem. Visí tak, že má těžiště přímo pod bodem závěsu.'),
		dil('bod', 'Bod závěsu', 'drží', '#adb5bd', ['zaves'], 'Za tento bod hrneček visí. Kroužky ukazují všechna místa, za která ho můžeš zavěsit.'),
		dil('teznice', 'Těžnice', 'svislá', '#e03131', ['zaves'], 'Přímka, která prochází bodem závěsu a má svislý směr. Těžiště leží na ní, pod bodem závěsu.'),
		dil('kvadr', 'Kvádr', 'stojí, nebo padá', '#ffc078', ['naklon'], 'Stojí, dokud svislice z těžiště prochází podstavou. Jinak se převrátí.'),
		dil('podlozka', 'Podložka', 'naklání se', '#ced4da', ['naklon'], 'Můžeš ji naklonit do všech stran, nejen doprava a doleva.'),
		dil('podstava', 'Podstava', 'plocha pod kvádrem', '#2f9e44', ['naklon'], 'Plocha, na které kvádr stojí. Čím je větší, tím je těleso stabilnější.'),
		dil('svislice', 'Svislice z těžiště', 'míří dolů', '#1971c2', ['naklon'], 'Ukazuje směr tíhové síly. Rozhoduje, jestli projde podstavou, nebo vedle ní.'),
		dil('miska', 'Kulička v misce', 'stálá poloha', '#ff922b', ['rovnovaha'], 'Po vychýlení se těžiště zvedne a tíhová síla kuličku vrátí zpět.'),
		dil('koule', 'Koule na podlaze', 'volná poloha', '#82c91e', ['rovnovaha'], 'Po vychýlení je těžiště stejně vysoko. Koule zůstane v nové poloze.'),
		dil('tuzka', 'Tužka na špičce', 'vratká poloha', '#fcc419', ['rovnovaha'], 'Těžiště je nad podepřeným bodem. Po vychýlení klesá a tužka spadne.'),
		dil('teziste', 'Těžiště T', 'působiště tíhové síly', '#dee2e6', undefined, 'Působiště tíhové síly. Každé těleso má jedno těžiště.'),
	],
	kroky: [
		krok(0, 'zaves', 'První těžnice', ['teznice'], 'Hrneček zavěsíme za ucho a počkáme, až se ustálí. Pod bodem závěsu vede svislá těžnice. Těžiště leží někde na ní.'),
		krok(1, 'zaves', 'Druhá těžnice', ['teznice', 'teziste'], 'Zavěsíme ho za okraj. První těžnice se natočila s hrnečkem. Kde se obě těžnice protnou, tam je těžiště T.'),
		krok(2, 'zaves', 'Těžiště mimo těleso', ['teziste'], 'I třetí těžnice prochází stejným bodem. Těžiště hrnečku leží v dutině, mimo sklo. Otoč si model a prohlédni si to.'),
		krok(3, 'naklon', 'Kvádr stojí', ['svislice', 'podstava'], 'Podložku nakloníme o 20°. Svislice z těžiště prochází podstavou, proto kvádr stojí.'),
		krok(4, 'naklon', 'Kvádr padá', ['svislice', 'kvadr'], `Náklon ${STOJI}° kvádr ještě vydrží. Při ${PADA}° vyjde svislice z podstavy a kvádr se převrátí. Naležato má těžiště níž a větší podstavu, je stabilnější.`),
		krok(5, 'rovnovaha', 'Stálá poloha', ['miska'], 'Kuličku na dně misky vychýlíme. Těžiště se zvedne a tíhová síla ji vrátí zpět.'),
		krok(6, 'rovnovaha', 'Volná poloha', ['koule'], 'Kouli na podlaze postrčíme. Těžiště zůstane stejně vysoko a koule zůstane v nové poloze.'),
		krok(7, 'rovnovaha', 'Vratká poloha', ['tuzka'], 'Tužku na špičce vychýlíme. Těžiště klesá a tužka se převrátí.'),
	],
	pohled: { slozeny: [25, 16], rozlozeny: [25, 16] },
	nahrada,
};
