// Záření a stínění: texty a kroky. Bez three.js, aby šly použít i při sestavení stránky.
// Texty vycházejí jen z výkladu 9. ročníku Radioaktivita, ochrana před zářením (Alfa, beta, gama a neutrony; Jak se chráníme).
import { nahrada } from './nahrada.js';
import { DOZIMETR } from './zareni.js';

const dil = (id, nazev, pohyb, barva, veta) => ({ id, nazev, pohyb, barva, veta, rozlozeni: [0, 0, 0], stitek: 'nahore' });
/** deska a vzdalenost nastaví model sám, jakmile krok začne. */
const krok = (varianta, nazev, dily, deska, vzdalenost, veta) => ({ varianta, nazev, dily, deska, vzdalenost: DOZIMETR[vzdalenost], veta });
const STYL = `.m3 .rz-panel{display:grid;gap:.4rem .9rem;border:2px solid #2b2a26;border-radius:10px;background:#fff;color:#2b2a26;padding:.4rem .7rem}
.m3 .rz-desky{display:flex;flex-wrap:wrap;align-items:center;gap:.3rem .4rem}
.m3 .rz-panel span{font-size:1rem;line-height:1.1;font-weight:700}
.m3 .rz-panel label{display:flex;align-items:center;gap:.6rem;min-width:0}
.m3 .rz-panel input{flex:1;min-width:60px;width:100%;height:44px;margin:0;accent-color:#e8590c;cursor:pointer;touch-action:pan-y}
@media(min-width:1000px){.m3 .rz-panel{grid-column:1/3;grid-template-columns:auto 1fr;align-items:center}}
@media(max-width:640px){.m3 .rz-panel{order:0;padding:.2rem .4rem;gap:0}.m3 .rz-desky{flex-wrap:nowrap;gap:.2rem;justify-content:space-between}.m3 .rz-desky>span{display:none}.m3 .rz-desky button{padding:.2rem .35rem;flex:1 1 auto}.m3 .rz-panel span{font-size:.95rem}.m3 .rz-panel label{gap:.4rem}}
@media(max-width:399px){.m3 .rz-desky{flex-wrap:wrap}}
@media(min-width:641px) and (max-width:999px){.m3[data-m3^=radioaktivni-zareni] .m3-varianta{order:-3}.m3[data-m3^=radioaktivni-zareni] .m3-scena{order:-2}.m3 .rz-panel{order:-1}}`;
const tlacitko = (id, t) => `<button type="button" data-rz-deska="${id}" aria-pressed="${!id}">${t}</button>`;

export const popis = {
	id: 'radioaktivni-zareni',
	nadpis: 'Záření a stínění',
	uvod: 'Vyber druh záření, vkládej před dozimetr desky a měň vzdálenost. Sleduj, kolik záření na dozimetr dopadne.',
	zjednoduseni: 'Model není v měřítku: částice jsou obrovsky zvětšené, vzdálenosti a tloušťky desek neodpovídají skutečnosti a pohyb je zpomalený. Záření očima nevidíme. Vlnka je jen značka pro záření gama. Dozimetr tu reaguje na všechny tři druhy a ukazuje jen víc, nebo méně. Kolik gama záření deskou projde, záleží i na její tloušťce. Pod stolem a daleko od zářiče záření nekreslíme.',
	popisObrazu: 'Trojrozměrný model: vlevo zářič, ze kterého letí záření do všech stran, uprostřed místo pro desku, vpravo dozimetr se světly.',
	vyzva: ['Vyzkoušej to', 'Vyber druh záření a desku. Posuvníkem měň vzdálenost dozimetru, nebo pusť kroky.'],
	nazevVariant: 'Záření',
	varianty: [
		{ id: 'alfa', nazev: 'Alfa α', dily: {
			zaric: { nazev: 'Zářič alfa α', veta: 'Vyletují z něj jádra helia: 2 protony a 2 neutrony. Ve vzduchu doletí jen asi 5 cm. Uvnitř těla je však záření alfa nebezpečné.' },
			papir: { veta: 'Papír záření alfa zastaví. Stejně tak oděv.' },
			hlinik: { veta: 'Záření alfa zastaví už papír, hliníkový plech tedy také.' },
			olovo: { veta: 'Záření alfa zastaví už papír, silné olovo tedy také.' },
			beton: { veta: 'Záření alfa zastaví už papír, silný beton tedy také.' },
		} },
		{ id: 'beta', nazev: 'Beta β⁻', dily: {
			zaric: { nazev: 'Zářič beta β⁻', veta: 'Vyletují z něj rychlé elektrony. Ve vzduchu doletí až několik metrů.' },
			papir: { veta: 'Záření beta papírem projde.' },
			hlinik: { veta: 'Hliníkový plech tlustý asi 5 mm záření beta zastaví.' },
			olovo: { veta: 'Záření beta zastaví už hliníkový plech, silné olovo tedy také.' },
			beton: { veta: 'Záření beta zastaví už hliníkový plech, silný beton tedy také.' },
		} },
		{ id: 'gama', nazev: 'Gama γ', dily: {
			zaric: { nazev: 'Zářič gama γ', veta: 'Vysílá elektromagnetické záření s velmi vysokou energií. Z těchto tří druhů je nejpronikavější.' },
			papir: { veta: 'Záření gama papírem projde.' },
			hlinik: { veta: 'Záření gama tenkým hliníkovým plechem projde.' },
			olovo: { veta: 'Silné olovo záření gama výrazně zeslabí, ale část projde.' },
			beton: { veta: 'Silný beton záření gama výrazně zeslabí, ale část projde.' },
		} },
	],
	vychoziVarianta: 'alfa',
	bez: ['rez', 'rozlozeni'],
	samoSpustit: true,
	textChodu: ['▶ Pustit obraz', '■ Zastavit obraz'],
	panel: `<div class="rz-panel"><style>${STYL}</style><div class="rz-desky" role="group" aria-label="Deska před dozimetrem"><span>Deska:</span>${tlacitko('', 'žádná')}${tlacitko('papir', 'papír')}${tlacitko('hlinik', 'hliník')}${tlacitko('olovo', 'olovo')}${tlacitko('beton', 'beton')}</div>
<label><span>blízko</span><input type="range" min="${DOZIMETR.blizko}" max="${DOZIMETR.daleko}" step="0.05" value="${DOZIMETR.blizko}" data-rz="vzdalenost" aria-label="Vzdálenost dozimetru od zářiče" /><span>daleko</span></label></div>`,
	dily: [
		dil('zaric', 'Zářič', 'vysílá záření', '#ffd43b', 'Radioaktivní látka. Záření z ní letí do všech stran.'),
		dil('dozimetr', 'Dozimetr', 'měří záření', '#51cf66', 'Čím víc světel svítí, tím víc záření na něj dopadá. Pracovníci dozimetrem sledují ozáření.'),
		dil('papir', 'Papír', 'deska', '#ffffff', 'Papír zastaví záření alfa.'),
		dil('hlinik', 'Hliník', 'deska', '#ced4da', 'Hliníkový plech tlustý asi 5 mm zastaví záření beta.'),
		dil('olovo', 'Olovo', 'deska', '#748094', 'Silné olovo záření gama výrazně zeslabí.'),
		dil('beton', 'Beton', 'deska', '#c2b8a3', 'Silný beton záření gama výrazně zeslabí.'),
	],
	kroky: [
		krok('alfa', 'Záření alfa', ['zaric'], null, 'blizko', 'Ze zářiče vyletují do všech stran jádra helia: 2 protony a 2 neutrony. Ve vzduchu doletí jen asi 5 cm.'),
		krok('alfa', 'Alfa a papír', ['papir'], 'papir', 'blizko', 'Záření alfa papírem neprojde, zastaví ho i oděv. Uvnitř těla je však nebezpečné.'),
		krok('beta', 'Beta a papír', ['zaric'], 'papir', 'blizko', 'Záření beta minus jsou rychlé elektrony. Papírem projdou a ve vzduchu doletí až několik metrů.'),
		krok('beta', 'Beta a hliník', ['hlinik'], 'hlinik', 'blizko', 'Záření beta zastaví hliníkový plech tlustý asi 5 mm.'),
		krok('gama', 'Gama a hliník', ['zaric'], 'hlinik', 'blizko', 'Gama je elektromagnetické záření. Z těchto tří druhů je nejpronikavější, tenkým hliníkovým plechem projde.'),
		krok('gama', 'Gama a olovo', ['olovo'], 'olovo', 'blizko', 'Silné olovo nebo beton záření gama výrazně zeslabí. Část ho ale projde až na dozimetr.'),
		krok('gama', 'Větší vzdálenost', ['dozimetr'], null, 'daleko', 'Záření letí do všech stran. Na vzdálenější dozimetr ho dopadne méně. Chrání nás i kratší čas.'),
	],
	pohled: { slozeny: [-32, 17], rozlozeny: [-32, 17] },
	nahrada,
};
