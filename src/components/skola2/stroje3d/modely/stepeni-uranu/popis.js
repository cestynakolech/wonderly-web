// Štěpení uranu, řetězová reakce a slučování: texty, kroky a panel. Bez three.js, aby šly použít i při sestavení stránky.
// Učivo je z výkladu podtématu Jaderná energie, jaderná reakce (9. ročník). Čísla v textech se skládají z počtů ve vypocet.js.
import { URAN, NEUTRON, BARYUM, KRYPTON, VODIK, VODIK_2, HELIUM, NOVYCH, PRED, KOLA } from './vypocet.js';
import { nahrada } from './nahrada.js';

const STEPENI = 'stepeni', RETEZ = 'retez', FUZE = 'slucovani';
export const BARVY = { proton: '#c92a2a', neutron: '#adb5bd', uran: '#37b24d', baryum: '#ff8787', krypton: '#ffa94d', sipka: '#e8590c', vodik: '#4dabf7', helium: '#b197fc' };
const dil = (id, nazev, pohyb, barva, varianty, veta) => ({ id, nazev, pohyb, barva, veta, ...(varianty && { varianty }), rozlozeni: [0, 0, 0], stitek: 'nahore' });
/** Krok přehraje kus děje a zastaví se (prázdná fáze, aby se tlačítko nerozsvěcelo samo). */
const krok = (nazev, varianta, dily, od, stoj, trvani, veta) => ({ nazev, varianta, dily, faze: [od, od], stoj, trvani, veta, rez: false });

const M = '.m3[data-m3=stepeni-uranu]';
const STYL = `${M} .m3-scena::after{content:'není v měřítku';position:absolute;left:8px;bottom:8px;font-size:.82rem;line-height:1.2;font-weight:700;background:rgba(255,255,255,.92);border-radius:8px;padding:.1rem .4rem;pointer-events:none}
${M} .m3-dily{min-height:calc(88px + .4rem)}${M} .m3-karta{min-height:11.8rem}
${M} .su-panel{border:2px solid #2b2a26;border-radius:10px;background:#fff;color:#2b2a26;padding:.4rem .7rem;line-height:1.25}
${M} .su-panel p{margin:0}${M} .su-stav{font-size:1.1em;font-weight:700;text-align:center}
${M} .su-vrstvy{display:grid}${M} .su-vrstvy>div{grid-area:1/1;display:grid;gap:.2rem;align-content:start}${M} .su-vrstvy>.su-skryte{visibility:hidden}
${M} .su-klic{display:flex;flex-wrap:wrap;gap:.1rem .9rem;align-items:center;font-size:.95em;min-height:26px}${M} .su-klic span{display:inline-flex;align-items:center;gap:.3rem}
${M} .su-klic svg{flex:none;display:block;width:22px;height:22px}${M} .su-klic svg[width="26"]{width:26px}
${M} .su-r{border:2px solid transparent;border-radius:8px;padding:.1rem .45rem}${M} .su-r.su-ted{border-color:#2b2a26;background:#fff3bf}
${M} .su-r i{font-style:normal;white-space:nowrap;margin-right:.8rem}
@media(min-width:1000px){${M} .su-panel{grid-column:1/3}${M} .m3-karta{min-height:12.6rem}}
@media(max-width:999px){${M} .su-panel{order:0}}
@media(min-width:641px) and (max-width:999px){${M} .su-stav{min-height:2.5em}}
@media(max-width:640px){${M} .su-panel{order:3;padding:.3rem .45rem;font-size:.98rem}${M} .m3-varianta{gap:.25rem;flex-wrap:nowrap}${M} .m3-varianta button{flex:1 1 auto;padding:.3rem .2rem;font-size:.9rem}${M} .m3-popisky .m3-sila{font-size:.78rem;line-height:1.1;padding:0 .25rem}}
@media(max-height:480px){${M} .m3-popisky .m3-sila{font-size:.75rem;line-height:1.1;padding:0 .2rem}}`;

const kolo = (barva, co = '') => `<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11" r="9" fill="${barva}" stroke="#2b2a26" stroke-width="1.5"/>${co}</svg>`;
const ZNAK = {
	proton: kolo(BARVY.proton, '<path d="M6,11h10M11,6v10" stroke="#fff" stroke-width="2.6"/>'), neutron: kolo(BARVY.neutron), uran: kolo(BARVY.uran),
	baryum: kolo(BARVY.baryum, '<path d="M2,11h18" stroke="#2b2a26" stroke-width="2.4"/>'), krypton: kolo(BARVY.krypton, '<path d="M3.2,8h15.6M3.2,14h15.6" stroke="#2b2a26" stroke-width="2.4"/>'),
	sipka: `<svg width="26" height="22" viewBox="0 0 26 22" aria-hidden="true"><path d="M1,11h14" stroke="${BARVY.sipka}" stroke-width="4"/><path d="M14,4l11,7l-11,7z" fill="${BARVY.sipka}"/></svg>`,
};
const klic = (...co) => `<p class="su-klic">${co.map(([z, t]) => `<span>${ZNAK[z]}${t}</span>`).join('')}</p>`;
const radek = (id, hlava, ...udaje) => `<p class="su-r" data-r="${id}"><b>${hlava}</b><br>${udaje.map((u) => `<i>${u}</i>`).join(' ')}</p>`;
/** Součet nukleonů (A) nebo protonů (Z) napsaný dítěti: „1 + 235 = 236“. */
export const soucet = (co, ...jadra) => `${jadra.map((j) => j[co]).join(' + ')} = <b>${jadra.reduce((a, j) => a + j[co], 0)}</b>`;
const NOVE = { A: NOVYCH * NEUTRON.A, Z: NOVYCH * NEUTRON.Z };
const bilance = (id, hlava, ...j) => radek(id, hlava, `Nukleony: ${soucet('A', ...j)}`, `Protony: ${soucet('Z', ...j)}`);
const PANEL = `<div class="su-panel"><style>${STYL}</style><p class="su-stav" data-su="stav">Neutron letí k jádru uranu.</p><div class="su-vrstvy">
<div data-vrstva="${STEPENI}">${klic(['proton', 'proton'], ['neutron', 'neutron'], ['sipka', 'směr letu'])}${bilance('pred', 'Před: neutron a uran', NEUTRON, URAN)}${bilance('po', `Po: baryum, krypton a ${NOVYCH} neutrony`, BARYUM, KRYPTON, NOVE)}</div>
<div data-vrstva="${RETEZ}" class="su-skryte">${klic(['uran', 'uran'], ['baryum', 'baryum'], ['krypton', 'krypton'], ['neutron', 'neutron'])}${radek('kolo1', '1. kolo', `rozdělí se ${KOLA[0]} jádro`, `vyletí ${3 * KOLA[0]} neutrony`)}${radek('kolo2', '2. kolo', `rozdělí se ${KOLA[1]} jádra`, `vyletí ${3 * KOLA[1]} neutronů`)}${radek('kolo3', '3. kolo', `rozdělí se ${KOLA[2]} jader`, `vyletí ${3 * KOLA[2]} neutronů`)}</div>
<div data-vrstva="${FUZE}" class="su-skryte">${klic(['proton', 'proton'], ['neutron', 'neutron'], ['sipka', 'směr letu'])}${bilance('pred', 'Před: dvě jádra vodíku', VODIK, VODIK_2)}${bilance('po', 'Po: helium a 1 neutron', HELIUM, NEUTRON)}</div>
</div></div>`;

export const popis = {
	id: 'stepeni-uranu',
	nadpis: 'Štěpení a slučování jader ve 3D',
	uvod: 'Pošli neutron na jádro uranu a sleduj, co z něj vyletí. Otáčej modelem: nové neutrony letí do všech stran.',
	zjednoduseni: `Tohle je zjednodušený model a není v měřítku. Skutečná jádra jsou nepatrná, nejsou vidět ani školním mikroskopem, a celý děj proběhne mnohem rychleji, než mrkneš. Kuličky, jejich barvy, proužky a průsvitné obaly kolem jader jsou jen pomůcka. Žlutý záblesk znázorňuje uvolněnou energii. V řetězové reakci je každé jádro nakreslené jako jedna koule a vzdálenosti mezi jádry jsou mnohokrát zmenšené. Uran se nedělí vždycky na baryum a krypton, je to jen příklad. Vodík se na helium může slučovat i jinak, tady je jeden příklad.`,
	popisObrazu: 'Trojrozměrný model. Neutron zasáhne jádro uranu, to se rozdělí na dvě menší jádra a do různých stran vyletí tři neutrony. Přepínač ukáže řetězovou reakci a slučování dvou jader vodíku: vznikne jádro helia a jeden neutron odletí.',
	bez: ['rez', 'rozlozeni'], lupaDole: true, chodRusiKrok: true,
	vyzva: ['Vyzkoušej to', 'Spusť model nebo klepni na krok. Pak si model otoč a prohlédni si ho z druhé strany.'],
	panel: PANEL,
	nazevDilu: 'Co v modelu vidíš',
	nazevVariant: 'Děj',
	vychoziVarianta: STEPENI,
	varianty: [
		{ id: STEPENI, nazev: 'Štěpení' },
		{ id: RETEZ, nazev: 'Řetězová reakce', dily: { neutrony: { veta: `Z každého rozděleného jádra vyletí ${NOVYCH}. Letí do všech stran a mohou zasáhnout další jádra uranu.` }, uran: { nazev: 'Jádra uranu', veta: 'Každé je tu nakreslené jako jedna koule. Kuličky uvnitř nakreslené nejsou.' }, ulomky: { veta: 'Baryum má jeden proužek, krypton dva a je menší. Úlomky vzniknou, až neutron jádro uranu rozdělí.' } } },
		{ id: FUZE, nazev: 'Slučování', dily: { neutrony: { veta: `Jedno jádro vodíku tu má ${VODIK.A - VODIK.Z} neutron, druhé ${VODIK_2.A - VODIK_2.Z}. V jádře helia zůstanou ${HELIUM.A - HELIUM.Z} a jeden odletí.` }, protony: { veta: `Každé jádro vodíku má 1 proton. V jádře helia jsou pak ${HELIUM.Z}. Proton poznáš podle znaménka plus.` } } },
	],
	dily: [
		dil('neutrony', 'Neutrony', 'bez náboje', BARVY.neutron, undefined, `Jeden neutron jádro zasáhne a ${NOVYCH} z něj nakonec vyletí. Neutron je hladká kulička bez znaménka.`),
		dil('protony', 'Protony', 'kladný náboj', BARVY.proton, [STEPENI, FUZE], `Jádro uranu jich má ${URAN.Z}. Po rozdělení jich je dohromady pořád ${URAN.Z}. Poznáš je podle znaménka plus.`),
		dil('uran', 'Jádro uranu', 'před rozdělením', BARVY.uran, [STEPENI, RETEZ], `Uran ${URAN.A} má ${URAN.A} nukleonů: ${URAN.Z} protonů a ${URAN.A - URAN.Z} neutronů. Všechny jsou tu nakreslené.`),
		dil('ulomky', 'Úlomky', 'dvě lehčí jádra', BARVY.krypton, [STEPENI, RETEZ], `Vzniknou, až se uran rozdělí. Větší je tu baryum se ${BARYUM.A} nukleony, menší krypton s ${KRYPTON.A} nukleony.`),
		dil('vodik', 'Jádra vodíku', 'před spojením', BARVY.vodik, [FUZE], `Dvě lehká jádra, každé má 1 proton. Jedno tu má ${VODIK.A - VODIK.Z} neutron, druhé ${VODIK_2.A - VODIK_2.Z} neutrony.`),
		dil('helium', 'Jádro helia', 'po spojení', BARVY.helium, [FUZE], `Vznikne, až se jádra vodíku spojí. Má ${HELIUM.Z} protony a ${HELIUM.A - HELIUM.Z} neutrony.`),
	],
	kroky: [
		krok('Neutron zasáhne jádro', STEPENI, ['neutrony'], 0, 0.3, 4.2, `Neutron zasáhne jádro uranu ${URAN.A} a zůstane v něm. Nukleonů je teď ${NEUTRON.A} + ${URAN.A} = ${PRED.A} a jádro se chvěje.`),
		krok('Jádro se rozdělí', STEPENI, ['ulomky'], 0.3, 0.46, 3, 'Jádro se rozdělí na dvě lehčí jádra, tady na baryum a krypton. Uvolní se obrovská energie, která se projeví hlavně jako teplo.'),
		krok('Nové neutrony', STEPENI, ['neutrony'], 0.44, 0.88, 5, `Vyletěly i ${NOVYCH} neutrony, každý jinam. Spočítej nukleony: ${BARYUM.A} + ${KRYPTON.A} + ${NOVYCH} = ${PRED.A}. Je jich stejně jako před štěpením.`),
		krok('Další jádra', RETEZ, ['neutrony', 'ulomky'], 0, 0.48, 6, `Nové neutrony mohou zasáhnout další jádra uranu. Tady ${KOLA[1]} neutrony rozdělily ${KOLA[1]} jádra a letí z nich ${KOLA[2]} neutronů.`),
		krok('Reakce roste', RETEZ, ['neutrony', 'ulomky'], 0.48, 0.85, 5, `Těch ${KOLA[2]} neutronů rozdělilo ${KOLA[2]} jader. Počet štěpení roste: ${KOLA.join(', ')} a dál. V reaktoru se proto část neutronů pohltí, tady ne.`),
		krok('Vodík proti vodíku', FUZE, ['vodik', 'protony', 'neutrony'], 0, 0.28, 3.4, 'Slučování je opak štěpení. Dvě lehká jádra letí proti sobě. Aby se spojila, je potřeba teplota miliony stupňů Celsia.'),
		krok('Vznikne helium', FUZE, ['helium', 'protony', 'neutrony'], 0.28, 0.52, 3.4, 'Vzniklo těžší jádro helia a jeden neutron letí pryč. Uvolnilo se velké množství energie. Slučováním svítí Slunce a hvězdy.'),
	],
	pohled: { slozeny: [-14, 13], rozlozeny: [-14, 13] },
	nahrada,
};

/** Věta nad tabulkou a řádek tabulky, který právě platí. */
export const VETY = {
	[STEPENI]: { leti: ['Neutron letí k jádru uranu.', 'pred'], kmita: ['Neutron je uvnitř a jádro se chvěje.', 'pred'], trha: ['Jádro se rozděluje.', 'pred'], hotovo: [`Vznikla 2 lehčí jádra a ${NOVYCH} neutrony.`, 'po'], mizi: ['Děj začne znovu.', ''], znovu: ['Děj začne znovu.', ''] },
	[RETEZ]: [['Letí první neutron.', ''], ['Letí 3 neutrony.', 'kolo1'], ['Letí 9 neutronů.', 'kolo2'], ['Letí 27 neutronů.', 'kolo3'], ['Děj začne znovu.', '']],
	[FUZE]: { leti: ['Jádra vodíku letí proti sobě.', 'pred'], spojuje: ['Jádra se spojují.', 'pred'], hotovo: ['Vzniklo jádro helia a 1 neutron.', 'po'], mizi: ['Děj začne znovu.', ''], znovu: ['Děj začne znovu.', ''] },
};
