// Nastavení „izotopy“: texty, kroky, panel a náhradní obrázek. Bez three.js.
// Texty vycházejí z výkladu stránky Jádro atomu, 9. ročník (stavba atomu, modely atomu, protonové a nukleonové číslo, izotopy, jaderné síly).
import { PROTONU, ELEKTRONU, NEJMENE, NEJVICE } from './izotopy.js';

export const HORNI = { 12: '¹²', 13: '¹³', 14: '¹⁴' };
const dil = (id, nazev, pohyb, barva, varianty, veta) => ({ id, nazev, pohyb, barva, veta, varianty, rozlozeni: [0, 0, 0], stitek: 'nahore' });
const krok = (nazev, varianta, dily, veta, neutronu) => ({ nazev, varianta, dily, veta, neutronu, rez: false });
const DNES = 'dnes';

// Místo pro nejdelší větu je vyhrazené, aby se tlačítka pod ní nehýbala.
const M = '[data-m3="atom--izotopy"]';
const STYL = `${M} .m3-scena::after{content:'není v měřítku';position:absolute;left:8px;bottom:8px;font-size:.82rem;line-height:1.2;font-weight:700;background:rgba(255,255,255,.92);border-radius:8px;padding:.1rem .4rem;pointer-events:none}
${M} .m3-dily{min-height:calc(88px + .4rem)}
.a9-panel{border:2px solid #2b2a26;border-radius:10px;background:#fff;padding:.45rem .7rem;display:grid;gap:.4rem 1.4rem;font-size:1.15rem;line-height:1.25;align-content:start}
.a9-panel p{margin:0}.a9-tl{display:flex;gap:.5rem}.a9-tl button{flex:1 1 0;min-width:0}
.a9-vrstvy{display:grid}.a9-vrstvy>*{grid-area:1/1}.a9-vrstvy>.a9-skryte{visibility:hidden}
.a9-radek{display:grid;grid-template-columns:7rem auto;justify-content:start;align-items:center;gap:.5rem;font-weight:700;white-space:nowrap;min-height:28px}
.a9-znaky{display:flex;gap:3px}.a9-znaky i{flex:none;width:21px;height:21px;box-sizing:border-box;border-radius:50%;border:2px solid #212529;display:grid;place-items:center;color:#fff;font:700 17px/1 system-ui,sans-serif}
.a9-znaky .p{background:#c92a2a}.a9-znaky .e{background:#1864ab}.a9-znaky .n{background:#adb5bd}.a9-znaky .navic{outline:3px solid #ff922b;outline-offset:1px}
.a9-cisla{border-top:2px solid #2b2a26;padding-top:.3rem}.a9-cisla b{font-size:1.1em}
.a9-historie b{display:block}
@media(min-width:641px) and (max-width:999px){${M} .m3-karta{min-height:11.8rem;box-sizing:border-box}${M} .m3-dily{min-height:5.4rem}}@media(min-width:641px) and (max-width:767px){${M} .m3-karta{min-height:13.8rem}}
@media(min-width:1000px){.a9-znaky{min-width:189px}.a9-panel{grid-column:1/3;grid-template-columns:auto minmax(0,1fr);padding:.6rem .9rem}.a9-tl{flex-direction:column;align-self:center}.a9-dnes{display:grid;grid-template-columns:auto minmax(0,1fr);gap:0 1.6rem;align-items:center}.a9-cisla{border-top:0;border-left:2px solid #2b2a26;padding:0 0 0 1rem}${M} .m3-karta{min-height:12.6rem}}
@media(max-width:640px){.a9-panel{order:3;padding:.4rem .5rem;font-size:1rem}.a9-radek{grid-template-columns:5.4rem auto;gap:.3rem;min-height:24px}.a9-znaky{gap:2px}.a9-znaky i{width:17px;height:17px;font-size:14px}.a9-znaky .navic{outline-width:2px}${M} .m3-karta{min-height:10.2rem}${M} .m3-varianta{gap:.25rem;flex-wrap:nowrap}${M} .m3-varianta button{flex:1 1 auto;padding:.3rem .15rem;font-size:.9rem}}`;
const znaky = (druh, pocet, navicOd = 99) => Array.from({ length: pocet }, (_, i) => `<i class="${druh}${i >= navicOd ? ' navic' : ''}">${{ p: '+', e: '−', n: '' }[druh]}</i>`).join('');
export const cisla = (n) => `Protonové číslo: <b>${PROTONU}</b>, je to uhlík.<br>Nukleonové číslo: ${PROTONU} + ${n} = <b>${PROTONU + n}</b>, je to <b>uhlík ${PROTONU + n}</b>, značka ${HORNI[PROTONU + n]}C.`;
const HISTORIE = {
	thomson: ['J. J. Thomson, 1897', 'Objevil elektron. O tom, že má atom jádro, se ještě nevědělo.'],
	rutherford: ['Ernest Rutherford, 1911', 'Na tenkou zlatou fólii posílal částice alfa. Skoro všechny proletěly, jen málokterá se odrazila zpět.'],
	bohr: ['Niels Bohr, 1913', 'Dnes víme, že elektron přesnou dráhu nemá. Známe jen oblasti, kde se nejpravděpodobněji nachází.'],
};
function panel(n = NEJMENE) {
	return `<style>${STYL}</style><div class="a9-panel" data-neutronu="${n}">
	<div class="a9-tl"><button type="button" data-neutron="-1" disabled>Ubrat neutron</button><button type="button" data-neutron="1">Přidat neutron</button></div>
	<div class="a9-vrstvy">
		<div class="a9-dnes" data-vrstva="dnes">
			<div>
				<div class="a9-radek"><span>Protony: ${PROTONU}</span><span class="a9-znaky" aria-hidden="true">${znaky('p', PROTONU)}</span></div>
				<div class="a9-radek"><span data-pocet>Neutrony: ${n}</span><span class="a9-znaky" data-radek="n" aria-hidden="true">${znaky('n', n)}</span></div>
				<div class="a9-radek"><span>Elektrony: ${ELEKTRONU}</span><span class="a9-znaky" aria-hidden="true">${znaky('e', ELEKTRONU)}</span></div>
			</div>
			<p class="a9-cisla" aria-live="polite">${cisla(n)}</p>
		</div>
		${Object.entries(HISTORIE).map(([id, [kdo, co]]) => `<p class="a9-historie a9-skryte" data-vrstva="${id}"><b>${kdo}</b>${co}</p>`).join('')}
	</div>
</div>`;
}

/** Oživí panel. zmena(o kolik) po stisknutí tlačítka; vrací ukaz(neutronů v jádře, kolik jich má být, varianta) a uklid(). */
export function oziv(koren, zmena) {
	const $ = (v) => koren.querySelector(v), p = $('.a9-panel'), stop = new AbortController(), [ubrat, pridat] = ['-1', '1'].map((v) => $(`[data-neutron="${v}"]`));
	for (const b of [ubrat, pridat]) b.addEventListener('click', () => zmena(Number(b.dataset.neutron)), { signal: stop.signal });
	let minule = '';
	return {
		ukaz(n, cil, varianta) {
			const klic = [n, cil, varianta].join(); if (klic === minule) return; minule = klic;
			ubrat.disabled = cil <= NEJMENE; pridat.disabled = cil >= NEJVICE; p.dataset.neutronu = String(n);
			$('[data-radek=n]').innerHTML = znaky('n', n, NEJMENE); $('[data-pocet]').textContent = `Neutrony: ${n}`;
			const c = $('.a9-cisla'), t = cisla(n); if (c.dataset.n !== String(n)) { c.dataset.n = String(n); c.innerHTML = t; }
			for (const v of koren.querySelectorAll('[data-vrstva]')) v.classList.toggle('a9-skryte', v.dataset.vrstva !== varianta);
		},
		uklid() { stop.abort(); },
	};
}

// ── náhradní obrázek bez WebGL: tři izotopy uhlíku ──
const INK = '#2b2a26', text = (x, y, s, v) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${v}" font-weight="bold" fill="${INK}">${s}</text>`;
const cislo = (n, x, y) => `<circle cx="${x}" cy="${y}" r="15" fill="#fff" stroke="${INK}" stroke-width="2.5"/><text x="${x}" y="${y + 7}" text-anchor="middle" font-size="19" font-weight="bold" fill="${INK}">${n}</text>`;
const kulicka = (x, y, r, b, znak) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${b}" stroke="${INK}" stroke-width="1.5"/>${znak ? `<path d="M${(x - r * 0.55).toFixed(1)},${y.toFixed(1)}h${(r * 1.1).toFixed(1)}${znak === '+' ? `M${x.toFixed(1)},${(y - r * 0.55).toFixed(1)}v${(r * 1.1).toFixed(1)}` : ''}" stroke="#fff" stroke-width="2.6"/>` : ''}`;
function atom(cx, neutronu) {
	const cy = 190, r = 12, A = PROTONU + neutronu; let s = `<circle cx="${cx}" cy="${cy}" r="120" fill="#dfeaf3" stroke="#8fa3b3" stroke-width="2" stroke-dasharray="3 6"/>`, i = 0;
	const rady = { 12: [3, 3, 3, 3], 13: [3, 4, 3, 3], 14: [3, 4, 4, 3] }[A]; // proton, neutron, proton… a přebývající neutrony na konci
	const poradi = Array.from({ length: A }, (_, k) => k < 2 * PROTONU && k % 2 === 0);
	rady.forEach((k, rada) => { for (let j = 0; j < k; j++) { const p = poradi[i++]; s += kulicka(cx + (j - (k - 1) / 2) * 2 * r, cy + (rada - 1.5) * r * 1.8, r, p ? '#c92a2a' : '#adb5bd', p && '+'); } });
	for (let j = 0; j < ELEKTRONU; j++) { const u = (2 * Math.PI * j) / ELEKTRONU + 0.52; s += kulicka(cx + 95 * Math.cos(u), cy + 95 * Math.sin(u), 11, '#1864ab', '-'); }
	return s + text(cx, 46, `Uhlík ${A}`, 26) + text(cx, 342, `${PROTONU} protonů, ${neutronu} neutronů`, 21) + text(cx, 370, `nukleonové číslo ${A}`, 21);
}
const nahrada = () => `<svg viewBox="0 0 860 400" role="img" aria-label="Tři izotopy uhlíku. Všechny mají 6 protonů a 6 elektronů. Uhlík 12 má 6 neutronů, uhlík 13 má 7 neutronů a uhlík 14 má 8 neutronů. Na prvním jsou očíslované díly.">${atom(145, 6)}<path d="M40,84L122,162M40,296L118,212M262,296L236,248M262,84L226,108" stroke="${INK}" stroke-width="2"/>${cislo(3, 32, 76)}${cislo(4, 32, 304)}${cislo(1, 268, 306)}${cislo(2, 268, 76)}${atom(430, 7)}${atom(715, 8)}</svg>`;

export const popis = {
	id: 'atom--izotopy',
	nadpis: 'Jádro atomu a izotopy ve 3D',
	uvod: 'Prohlédni si jádro atomu uhlíku a přidej do něj neutrony. Pak porovnej, jak si atom představovali vědci dřív.',
	zjednoduseni: 'Tohle je zjednodušený model a není v měřítku. Skutečné jádro je asi stotisíckrát menší než atom, takže by tu nebylo vůbec vidět. Také velikost částic, jejich barvy a znaménka jsou jen pomůcka. Obal nemá žádnou stěnu ani ostrý okraj. Dráhy a rychlost elektronů jsou jen názorné, elektron ve skutečnosti přesnou dráhu nemá. Neutrony se do jádra nepřidávají takhle snadno, model jen porovnává tři izotopy uhlíku.',
	popisObrazu: 'Trojrozměrný model atomu uhlíku. Uprostřed je jádro ze 6 protonů a 6 až 8 neutronů, kolem něj se v obalu pohybuje 6 elektronů. Přepínač ukáže i starší modely atomu.',
	bez: ['rez', 'rozlozeni'],
	lupaDole: true,
	vyzva: ['Vyzkoušej to', 'Klepni na díl, přidej do jádra neutron nebo přepni na starší model atomu.'],
	panel: panel(),
	nazevDilu: 'Co v modelu vidíš',
	nazevVariant: 'Model atomu',
	varianty: [{ id: DNES, nazev: 'Jádro' }, { id: 'thomson', nazev: 'Thomson' }, { id: 'rutherford', nazev: 'Rutherford' }, { id: 'bohr', nazev: 'Bohr' }].map((v) => ({ ...v, dily: {
		dnes: {},
		thomson: { elektrony: { veta: 'Podle Thomsona jsou elektrony rozptýlené v kladné hmotě jako rozinky v pudinku.' } },
		rutherford: { elektrony: { veta: 'Podle Rutherforda obíhají elektrony kolem malého kladného jádra.' } },
		bohr: { elektrony: { veta: 'Podle Bohra smějí elektrony obíhat jen po určitých drahách. Říká se jim slupky.' } },
	}[v.id] })),
	dily: [
		// Elektrony jsou ve všech variantách, proto první: tlačítko při přepnutí modelu zůstane na svém místě.
		dil('elektrony', 'Elektrony', 'záporný náboj', '#4c9be8', undefined, 'Jsou v obalu. Atom uhlíku jich má 6, stejně jako protonů. Proto je elektricky neutrální.'),
		dil('obal', 'Obal atomu', 'kolem jádra', '#cfe3f3', [DNES], 'Je to prostor kolem jádra, ve kterém jsou elektrony.'),
		dil('protony', 'Protony', 'kladný náboj', '#e03131', [DNES], 'Jsou v jádře. Každý atom uhlíku jich má 6. Podle počtu protonů poznáš, o jaký prvek jde.'),
		dil('neutrony', 'Neutrony', 'bez náboje', '#adb5bd', [DNES], 'Jsou v jádře spolu s protony. Jeden není vidět, je schovaný uprostřed. Izotopy uhlíku se liší počtem neutronů.'),
		dil('hmota', 'Kladná hmota', 'Thomsonův model', '#f3a6a6', ['thomson'], 'Thomson si atom představoval jako kladnou hmotu, ve které jsou rozptýlené elektrony.'),
		dil('jadro', 'Malé jádro', 'kladný náboj', '#c92a2a', ['rutherford', 'bohr'], 'Má skoro celou hmotnost atomu. Protony a neutrony tu nejsou nakreslené zvlášť.'),
		dil('drahy', 'Dráhy', 'slupky', '#ffd8a8', ['bohr'], 'Bohrův model povoluje jen určité dráhy. Říká se jim slupky.'),
	].map(({ varianty, ...d }) => (varianty ? { ...d, varianty } : d)),
	kroky: [
		krok('Jádro', DNES, ['protony', 'neutrony'], 'Jádro tohoto atomu uhlíku tvoří 6 protonů a 6 neutronů. Jeden neutron je schovaný uprostřed. Pohromadě je drží jaderné síly.', 6),
		krok('Obal', DNES, ['elektrony', 'obal'], 'Kolem jádra je obal se 6 elektrony. Elektronů je stejně jako protonů, a tak je atom elektricky neutrální. Skoro celou hmotnost atomu má jádro.', 6),
		krok('Uhlík 13', DNES, ['neutrony'], 'Když má jádro uhlíku o jeden neutron víc, je to uhlík 13. Protonů je pořád 6, a proto je to pořád uhlík. Nukleonové číslo je 6 + 7 = 13.', 7),
		krok('Uhlík 14', DNES, ['neutrony'], 'Uhlík 14 má 6 protonů a 8 neutronů. Uhlík 12, 13 a 14 jsou izotopy uhlíku: mají stejně protonů, ale různě neutronů.', 8),
		krok('Thomson', 'thomson', ['hmota', 'elektrony'], 'Thomsonův model z roku 1897: atom je kladná hmota a elektrony jsou v ní rozptýlené jako rozinky v pudinku. Koule se otáčí jen proto, aby byly vidět všechny.'),
		krok('Rutherford', 'rutherford', ['jadro', 'elektrony'], 'Rutherfordův model z roku 1911: malé kladné jádro má skoro celou hmotnost atomu. Elektrony obíhají kolem něj.'),
		krok('Bohr', 'bohr', ['drahy', 'elektrony'], 'Bohrův model z roku 1913: elektrony obíhají jen po určitých drahách, slupkách, podobně jako planety kolem Slunce.'),
	],
	pohled: { slozeny: [-14, 13], rozlozeny: [-14, 13] },
	nahrada,
};
