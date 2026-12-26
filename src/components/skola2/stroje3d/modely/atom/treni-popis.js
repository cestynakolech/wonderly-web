// Nastavení „tření“: texty, kroky, panel a náhradní obrázek. Bez three.js.
// Texty vycházejí z výkladu stránky Elektrické vlastnosti látek, 6. ročník (stavba atomu, neutrální a nabité těleso, kladný a záporný iont, elektrování těles třením).
import { PROTONU, NEUTRAL } from './treni.js';

const dil = (id, nazev, pohyb, barva, veta) => ({ id, nazev, pohyb, barva, veta, rozlozeni: [0, 0, 0], stitek: 'nahore' });
const krok = (nazev, dily, dej, veta) => ({ nazev, dily, dej, veta, rez: false });

// Místo pro nejdelší větu je vyhrazené, aby se tlačítka pod ní nehýbala.
const M = '[data-m3="atom--treni"]';
const STYL = `${M} .m3-scena::after{content:'není v měřítku';position:absolute;left:8px;bottom:8px;font-size:.82rem;line-height:1.2;font-weight:700;background:rgba(255,255,255,.92);border-radius:8px;padding:.1rem .4rem;pointer-events:none}
.a6-panel{border:2px solid #2b2a26;border-radius:10px;background:#fff;padding:.45rem .7rem;display:grid;gap:.4rem 1.4rem;font-size:1.15rem;line-height:1.25;align-content:start}
.a6-panel p{margin:0}.a6-tl{display:flex;gap:.5rem}.a6-tl button{flex:1 1 0;min-width:0}
.a6-tab{border-collapse:collapse;width:100%;table-layout:fixed}.a6-tab th,.a6-tab td{border:1px solid #868e96;padding:.15rem .4rem;text-align:left;font-weight:700;vertical-align:middle}.a6-tab thead th{background:#fff3bf}.a6-tab tr>:first-child{width:24%}
.a6-tab td>b{display:inline-block;min-width:.9em}.a6-tab td[data-elektronu]{white-space:nowrap}
.a6-znaky{display:inline-flex;gap:3px;vertical-align:middle}.a6-znaky i{flex:none;width:20px;height:20px;box-sizing:border-box;border-radius:50%;border:2px solid #212529;display:grid;place-items:center;color:#fff;font:700 16px/1 system-ui,sans-serif}
.a6-znaky .p{background:#c92a2a}.a6-znaky .e{background:#1864ab}.a6-znaky .navic{outline:3px solid #ff922b;outline-offset:1px}.a6-znaky .chybi{background:#fff;border-style:dashed}
.a6-celkem{font-weight:700;min-height:2.5em}
@media(min-width:641px){${M} .m3-scena::after{top:8px;bottom:auto}}
@media(min-width:641px) and (max-width:999px){.a6-znaky{gap:2px}.a6-znaky i{width:18px;height:18px;font-size:14px}${M} .m3-karta{min-height:11.8rem;box-sizing:border-box}}@media(min-width:641px) and (max-width:767px){${M} .m3-karta{min-height:13.8rem}.a6-tab td[data-stav-atomu]{height:2.9em}.a6-tab td>b{display:block}.a6-znaky{display:flex;gap:1px}.a6-znaky i{width:17px;height:17px}.a6-znaky .navic{outline-width:2px;outline-offset:0}}
@media(min-width:1000px){.a6-panel{grid-column:1/3;grid-template-columns:13rem minmax(0,1fr);grid-template-rows:auto 1fr;padding:.6rem .9rem}.a6-tl{flex-direction:column}.a6-tab{grid-column:2;grid-row:1/3}.a6-celkem{font-size:1.05rem}${M} .m3-karta{min-height:11.4rem}}
@media(max-width:640px){.a6-panel{order:3;padding:.4rem .5rem;font-size:1rem}.a6-tab th,.a6-tab td{padding:.12rem .25rem;font-size:.95rem}.a6-znaky{gap:1px;display:flex}.a6-znaky i{width:12px;height:12px;font-size:10px;border-width:1px}.a6-znaky .navic{outline-width:1.5px;outline-offset:0}.a6-tab tr>:first-child{width:23%}.a6-tab td[data-stav-atomu]{height:2.7em}.a6-tab td>b{display:block}${M} .m3-karta{min-height:8.8rem}}
@media(min-width:641px) and (max-height:500px){${M} .m3-sila{font-size:.6rem;padding:0 .2rem;line-height:1.15}${M} .m3-lupa{flex-direction:column}}`;
const znaky = (druh, pocet, navicOd = 99, chybi = 0) => Array.from({ length: pocet + chybi }, (_, i) => `<i class="${i >= pocet ? 'chybi' : druh}${i >= navicOd && i < pocet ? ' navic' : ''}">${i >= pocet ? '' : { p: '+', e: '−' }[druh]}</i>`).join('');
export const STAVY = { 6: 'neutrální atom', 5: 'kladný iont', 7: 'záporný iont' };
const elektrony = (n) => `<b>${n}</b> <span class="a6-znaky" aria-hidden="true">${znaky('e', n, NEUTRAL, Math.max(0, NEUTRAL - n))}</span>`;
export const celkem = ([a, b]) => (a === b ? 'Vlasy i hřeben jsou elektricky neutrální.' : b === NEUTRAL ? 'Elektron přechází z vlasů na hřeben.' : 'Vlasy mají kladný náboj, hřeben záporný.');
function panel() {
	const p = `<td><b>${PROTONU}</b> <span class="a6-znaky" aria-hidden="true">${znaky('p', PROTONU)}</span></td>`, e = (k) => `<td data-elektronu="${k}">${elektrony(NEUTRAL)}</td>`, s = (k) => `<td data-stav-atomu="${k}">${STAVY[NEUTRAL]}</td>`;
	return `<style>${STYL}</style><div class="a6-panel" data-pocty="6,6">
	<div class="a6-tl"><button type="button" data-treni="cesej">Učesat vlasy</button><button type="button" data-treni="znovu">Začít znovu</button></div>
	<table class="a6-tab"><thead><tr><th scope="col">Atom</th><th scope="col">z vlasů</th><th scope="col">z hřebene</th></tr></thead>
	<tbody><tr><th scope="row">Protony</th>${p}${p}</tr><tr><th scope="row">Elektrony</th>${e(0)}${e(1)}</tr><tr><th scope="row">Je to</th>${s(0)}${s(1)}</tr></tbody></table>
	<p class="a6-celkem" aria-live="polite">${celkem([6, 6])}</p>
</div>`;
}

/** Oživí panel. udelej('cesej' nebo 'znovu') po stisknutí tlačítka; vrací ukaz([elektronů, elektronů]) a uklid(). */
export function oziv(koren, udelej) {
	const $ = (v) => koren.querySelector(v), stop = new AbortController(); let minule = '';
	for (const b of koren.querySelectorAll('[data-treni]')) b.addEventListener('click', () => udelej(b.dataset.treni), { signal: stop.signal });
	return {
		ukaz(pocty) {
			const klic = pocty.join(); if (klic === minule) return; minule = klic; $('.a6-panel').dataset.pocty = klic;
			pocty.forEach((n, k) => { $(`[data-elektronu="${k}"]`).innerHTML = elektrony(n); $(`[data-stav-atomu="${k}"]`).textContent = STAVY[n]; });
			$('.a6-celkem').textContent = celkem(pocty);
		},
		uklid() { stop.abort(); },
	};
}

// ── náhradní obrázek bez WebGL: před česáním a po něm ──
const INK = '#2b2a26', text = (x, y, s, v = 20) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${v}" font-weight="bold" fill="${INK}">${s}</text>`;
const cislo = (n, x, y) => `<circle cx="${x}" cy="${y}" r="15" fill="#fff" stroke="${INK}" stroke-width="2.5"/><text x="${x}" y="${y + 7}" text-anchor="middle" font-size="19" font-weight="bold" fill="${INK}">${n}</text>`;
const kulicka = (x, y, r, b, znak) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${b}" stroke="${INK}" stroke-width="1.5"/>${znak ? `<path d="M${(x - r * 0.55).toFixed(1)},${y.toFixed(1)}h${(r * 1.1).toFixed(1)}${znak === '+' ? `M${x.toFixed(1)},${(y - r * 0.55).toFixed(1)}v${(r * 1.1).toFixed(1)}` : ''}" stroke="#fff" stroke-width="2.4"/>` : ''}`;
function atom(cx, cy, elektronu, jmeno) {
	let s = `<circle cx="${cx}" cy="${cy}" r="88" fill="#dfeaf3" stroke="#8fa3b3" stroke-width="2" stroke-dasharray="3 6"/>`, i = 0;
	[3, 3, 3, 3].forEach((k, rada) => { for (let j = 0; j < k; j++) { const p = (i++ + rada) % 2 === 0; s += kulicka(cx + (j - 1) * 18, cy + (rada - 1.5) * 17, 9.5, p ? '#c92a2a' : '#adb5bd', p && '+'); } });
	for (let j = 0; j < elektronu; j++) { const u = (2 * Math.PI * (j + 0.5)) / elektronu; s += kulicka(cx + 70 * Math.cos(u), cy + 70 * Math.sin(u), 10, '#1864ab', '-'); }
	return s + text(cx, cy - 102, jmeno) + text(cx, cy + 116, STAVY[elektronu]) + text(cx, cy + 142, `${PROTONU} protonů, ${elektronu} elektronů`, 18);
}
const nahrada = () => `<svg viewBox="0 0 860 400" role="img" aria-label="Před česáním má atom z vlasů i atom z hřebene 6 protonů a 6 elektronů. Po učesání má atom z vlasů 5 elektronů a je z něj kladný iont, atom z hřebene má 7 elektronů a je z něj záporný iont. Na prvním atomu jsou očíslované díly.">${text(212, 34, 'Před česáním', 24)}${text(648, 34, 'Po učesání', 24)}<path d="M430,20V385" stroke="${INK}" stroke-width="2" stroke-dasharray="8 8"/>${atom(108, 190, 6, 'atom z vlasů')}${atom(316, 190, 6, 'atom z hřebene')}${atom(544, 190, 5, 'atom z vlasů')}${atom(752, 190, 7, 'atom z hřebene')}<path d="M26,106L86,162M26,274L82,205M204,274L176,237M200,106L174,136" stroke="${INK}" stroke-width="2"/>${cislo(1, 20, 98)}${cislo(2, 20, 282)}${cislo(3, 210, 282)}${cislo(4, 206, 98)}</svg>`;

export const popis = {
	id: 'atom--treni',
	nadpis: 'Co se děje s atomy při tření, ve 3D',
	uvod: 'Prohlédni si jeden atom z vlasů a jeden atom z hřebene. Pak vlasy učeš a sleduj, který z atomů elektron ztratí a který ho přijme.',
	zjednoduseni: 'Tohle je zjednodušený model a není v měřítku. Atomy jsou ve skutečnosti tak malé, že je nevidíme, a jádro je proti celému atomu ještě mnohem menší, než je tady. Velikost částic, jejich barvy a znaménka jsou jen pomůcka. Obal nemá žádnou stěnu ani ostrý okraj. Dráhy a rychlost elektronů jsou jen názorné. Ve vlasech i v hřebeni je obrovské množství atomů. Model z nich ukazuje jen jeden a jeden a při česání přejde elektronů mnohem víc.',
	popisObrazu: 'Trojrozměrný model. Vlevo je atom z vlasů, vpravo atom z hřebene, pod nimi pramen vlasů a hřeben. Při česání přejde jeden elektron z levého atomu do pravého.',
	bez: ['rez', 'rozlozeni'],
	lupaDole: true,
	vyzva: ['Vyzkoušej to', 'Klepni na díl, nebo stiskni Učesat vlasy.'],
	panel: panel(),
	nazevDilu: 'Co v modelu vidíš',
	dily: [
		dil('protony', 'Protony', 'kladný náboj', '#e03131', 'Jsou v jádře. Každý z obou atomů jich má 6. Při tření se jejich počet nemění.'),
		dil('neutrony', 'Neutrony', 'bez náboje', '#adb5bd', 'Jsou v jádře spolu s protony a náboj nemají. Jeden není vidět, je schovaný uprostřed jádra.'),
		dil('elektrony', 'Elektrony', 'záporný náboj', '#4c9be8', 'Jsou v obalu atomu. Při tření může elektron přejít do atomu jiného tělesa.'),
		dil('obal', 'Obal atomu', 'kolem jádra', '#cfe3f3', 'Je to prostor kolem jádra, ve kterém jsou elektrony.'),
		dil('vlasy', 'Vlasy', 'těleso', '#8d5a2b', 'Při česání o ně hřeben tře. Přijdou o elektrony, a proto pak mají kladný náboj.'),
		dil('hreben', 'Hřeben', 'těleso z plastu', '#2f9e44', 'Při česání přijme elektrony z vlasů, a proto pak má záporný náboj.'),
	],
	kroky: [
		krok('Jádro', ['protony', 'neutrony'], 'pred', 'Uprostřed každého atomu je jádro. Jsou v něm kladné protony a také neutrony, které náboj nemají.'),
		krok('Obal', ['elektrony', 'obal'], 'pred', 'Kolem jádra je obal a v něm jsou záporné elektrony. Náboj elektronu je stejně velký jako náboj protonu, ale opačný.'),
		krok('Neutrální tělesa', ['protony', 'elektrony'], 'pred', 'Atom z vlasů i atom z hřebene má 6 protonů a 6 elektronů. Náboje se vyrovnají, a proto jsou vlasy i hřeben elektricky neutrální.'),
		krok('Tření', ['elektrony', 'vlasy', 'hreben'], 'cesani', 'Hřeben se při česání tře o vlasy. Elektron přejde z atomu vlasů do atomu hřebene. Jádra obou atomů zůstanou stejná.'),
		krok('Nabitá tělesa', ['vlasy', 'hreben'], 'po', 'Vlasům elektron chybí, mají kladný náboj. Hřeben má elektron navíc, má záporný náboj. Opačně nabitá tělesa se přitahují.'),
	],
	pohled: { slozeny: [-6, 8], rozlozeny: [-6, 8] },
	nahrada,
};
