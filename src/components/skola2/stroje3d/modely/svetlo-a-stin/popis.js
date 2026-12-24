// Lampa, předmět a stín: texty a kroky. Bez three.js, aby šly použít i při sestavení stránky.
// Texty vycházejí jen z výkladu 7. ročníku: Světlo a jeho zdroje (bodový a plošný zdroj, přímočaré šíření, polostín) a Stín a fáze Měsíce (hranice stínu).
import { nahrada } from './nahrada.js';
import { MEZE, poloha } from './svetlo.js';

const dil = (id, nazev, pohyb, barva, veta, navic) => ({ id, nazev, pohyb, barva, veta, rozlozeni: [0, 0, 0], stitek: 'nahore', ...navic });
const krok = (varianta, nazev, dily, faze, trvani, veta) => ({ varianta, nazev, dily, faze, stoj: faze[1], trvani, veta });
const STYL = `.m3 .ss-panel{border:2px solid #2b2a26;border-radius:10px;background:#fff;color:#2b2a26;padding:.2rem .7rem}
.m3[data-m3=svetlo-a-stin] .m3-lupa{top:auto;bottom:8px}
.m3 .ss-panel label{display:flex;align-items:center;gap:.6rem;font-size:1rem;line-height:1.1;font-weight:700;min-width:0}
.m3 .ss-panel input{flex:1;min-width:60px;width:100%;height:44px;margin:0;accent-color:#e8590c;cursor:pointer;touch-action:pan-y}
@media(min-width:1000px){.m3 .ss-panel{grid-column:1/3}}
@media(max-width:640px){.m3 .ss-panel{order:0;padding:0 .5rem}.m3 .ss-panel label{gap:.4rem;font-size:.95rem}}`;

export const popis = {
	id: 'svetlo-a-stin',
	nadpis: 'Lampa, předmět a stín',
	uvod: 'Posouvej předmět mezi lampou a stínítkem a sleduj jeho stín. Pak přepni na plošný zdroj a uvidíš i polostín.',
	zjednoduseni: 'Model je zjednodušený. Žárovku bereme jako bod. Z plošného zdroje jde světlo z každého místa do všech stran, tady jsou nakreslené jen paprsky z jeho dvou okrajů. Proto nejsou rovnoběžné jako na zjednodušeném obrázku ve výkladu. Barvy paprsků jen rozlišují, odkud paprsek vyšel. Šedý prostor za předmětem ukazuje, kam jde stín.',
	popisObrazu: 'Trojrozměrný model: vlevo zdroj světla, uprostřed kulatý předmět na stojánku, vpravo stínítko se stínem.',
	vyzva: ['Vyzkoušej to', 'Posuvníkem posouvej předmět, nebo pusť kroky. Klepnutím do modelu zjistíš, co v něm je.'],
	nazevVariant: 'Zdroj světla',
	varianty: [
		{ id: 'bodovy', nazev: 'Bodový zdroj', dily: { zdroj: { nazev: 'Bodový zdroj', veta: 'Malá žárovka má zanedbatelné rozměry. Paprsky z ní jdou rozbíhavě.' }, stin: { veta: 'Sem nedopadá žádné světlo z žárovky. Stín má ostrou hranici, polostín u bodového zdroje nevzniká.' } } },
		{ id: 'plosny', nazev: 'Plošný zdroj', dily: { zdroj: { nazev: 'Plošný zdroj', veta: 'Lampa má velkou svítící plochu. Chová se jako mnoho bodových zdrojů vedle sebe.' }, stin: { nazev: 'Plný stín', veta: 'Sem nedopadá světlo z žádného místa lampy.' } } },
	],
	vychoziVarianta: 'bodovy',
	bez: ['rez', 'rozlozeni'],
	chodRusiKrok: true,
	lupaDole: true,
	textChodu: ['▶ Posouvat předmět', '■ Zastavit'],
	proud: 'Paprsky',
	panel: `<div class="ss-panel"><style>${STYL}</style><label><span>u lampy</span><input type="range" min="${MEZE.u}" max="${MEZE.od}" step="0.05" value="${poloha(0)}" data-ss="poloha" aria-label="Poloha předmětu: vlevo u lampy, vpravo u stínítka" /><span>u stínítka</span></label></div>`,
	dily: [
		dil('zdroj', 'Zdroj světla', 'svítí', '#ffd43b', 'Vysílá světlo. Malá žárovka je bodový zdroj, lampa s velkou svítící plochou je plošný zdroj.'),
		dil('predmet', 'Předmět', 'neprůhledný', '#b6c0ca', 'Je to kovový kotouč na stojánku. Kov je neprůhledný, světlo jím neprojde.'),
		dil('stinitko', 'Stínítko', 'zachytí stín', '#f1f3f5', 'Vidíme na něm, kam světlo dopadá a kam ne.'),
		dil('stin', 'Stín', 'bez světla', '#868e96', 'Sem nedopadá světlo z žádného místa zdroje.'),
		dil('polostin', 'Polostín', 'trochu světla', '#ced4da', 'Sem dopadá světlo jen z části lampy. Směrem ven je polostín světlejší.', { varianty: ['plosny'] }),
	],
	kroky: [
		krok('bodovy', 'Bodový zdroj', ['zdroj'], [0, 0.004], 0.3, 'Malá žárovka je bodový zdroj. Její paprsky se šíří rozbíhavě a po přímkách.'),
		krok('bodovy', 'Ostrý stín', ['stin'], [0.004, 0.012], 0.3, 'Předmět je neprůhledný, světlo jím neprojde. Hranici stínu určují paprsky, které jdou těsně kolem okraje předmětu. Je ostrá.'),
		krok('bodovy', 'Blíž k žárovce', ['predmet', 'stin'], [0.012, 0.25], 2.4, 'Paprsky se rozbíhají, proto se stín zvětší, když předmět posuneme blíž k žárovce.'),
		krok('plosny', 'Plošný zdroj', ['zdroj'], [0.25, 0.5], 2.4, 'Lampa má velkou svítící plochu. Chová se jako mnoho bodových zdrojů vedle sebe. Hranice stínu už není ostrá.'),
		krok('plosny', 'Plný stín', ['stin'], [0.5, 0.504], 0.3, 'Uprostřed je plný stín. Nedopadá tam světlo z žádného místa lampy.'),
		krok('plosny', 'Polostín', ['polostin'], [0.504, 0.508], 0.3, 'Kolem plného stínu je polostín. Dopadá tam světlo jen z části lampy, zbytek zakrývá předmět.'),
		krok('plosny', 'Blíž ke stínítku', ['predmet', 'polostin'], [0.508, 0.75], 2.4, 'Když předmět posuneme blíž ke stínítku, polostín se zúží.'),
	],
	pohled: { slozeny: [-38, 15], rozlozeny: [-38, 15] },
	nahrada,
};
