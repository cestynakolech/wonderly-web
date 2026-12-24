// Panel pod obrazem: posuvník úhlu dopadu nebo ohybu vlákna a co při něm vyjde. HTML vzniká i na serveru.
import * as F from './fyzika.js';

export const VYCHOZI = { alfa: 50, ohyb: 90 };
const STYL = `.ov-panel{border:2px solid #2b2a26;border-radius:10px;background:#fff;color:#2b2a26;padding:.4rem .8rem;font-size:1.15rem;line-height:1.25}
.ov-panel p{margin:0}.ov-panel label{display:flex;align-items:center;gap:.3rem 1rem;font-weight:700}.ov-panel label span{flex:none;min-width:11.5rem}.ov-panel input{flex:1 1 0;min-width:0;height:44px;margin:0;accent-color:#e8590c;cursor:pointer;touch-action:pan-y}
.ov-a{color:#5f3dc4}.ov-b{color:#a84300}.ov-vysledek{min-height:2.5em}
[data-m3=opticke-vlakno] .m3-posuv[hidden],[data-m3=opticke-vlakno] .m3-jmeno:nth-child(n+10){display:none}
@media(min-width:1000px){.ov-panel{grid-column:1/3}.ov-vysledek{min-height:1.25em}}
@media(max-width:640px){.ov-panel{order:0;font-size:1rem;padding:.2rem .6rem .3rem}.ov-panel label{gap:.5rem}.ov-panel label span{min-width:8.4rem}[data-m3=opticke-vlakno] .m3-varianta{flex-wrap:nowrap}[data-m3=opticke-vlakno] .m3-varianta button{flex:1 1 auto;padding:.2rem .3rem;font-size:.92rem}}`;
const asi = (x) => (Math.abs(x - Math.round(x)) < 1e-9 ? '' : 'asi ') + Math.round(x) + '°';
const VETY = {
	kolmo: 'Paprsek dopadá kolmo, a proto se neláme.',
	ke: 'Lom ke kolmici, β je menší než α.',
	od: 'Lom od kolmice, β je větší než α.',
	mezni: 'Mezní úhel dopadu: paprsek běží podél rozhraní.',
	odraz: 'Úplný odraz: paprsek se vrací do skla.',
};
const odrazu = (n) => `${n} ${n === 1 ? 'úplný odraz' : n < 5 ? 'úplné odrazy' : 'úplných odrazů'}`;

/** Texty panelu pro danou variantu a nastavení. */
export function texty(varianta, P) {
	if (varianta === 'vlakno') {
		const v = F.vlakno(P.ohyb);
		return { hodnota: `${P.ohyb}°`, vysledek: `<b>${odrazu(v.odrazy.length)}</b>. Nejmenší úhel dopadu na stěnu: <b class="ov-a">${asi(F.nejmensi(v).uhel)}</b>, mezní úhel: ${asi(F.MEZNI)}.` };
	}
	const r = F.rozhrani(P.alfa, varianta === 'ven');
	return { hodnota: r.stav === 'mezni' ? `skoro ${Math.ceil(F.MEZNI)}°` : asi(r.alfa), vysledek: `Úhel lomu <b class="ov-b">β: ${r.beta === null ? 'žádný' : asi(r.beta)}</b>. ${VETY[r.stav]}` };
}
export function panel() {
	const u = texty('dovnitr', VYCHOZI), o = texty('vlakno', VYCHOZI);
	return `<style>${STYL}</style><div class="ov-panel">
	<label data-ov="uhel"><span>Úhel dopadu <b class="ov-a">α: <output>${u.hodnota}</output></b></span><input type="range" min="0" max="${F.ALFA_MAX}" step="2" value="${VYCHOZI.alfa}" aria-label="Úhel dopadu α ve stupních" /></label>
	<label data-ov="ohyb" hidden><span>Ohyb vlákna: <output>${o.hodnota}</output></span><input type="range" min="0" max="${F.OHYB_MAX}" step="10" value="${VYCHOZI.ohyb}" aria-label="Ohyb vlákna ve stupních" /></label>
	<p class="ov-vysledek" aria-live="polite">${u.vysledek}</p>
</div>`;
}
/** Vrací ukaz(varianta, P, slozeno): přepíše panel, jen když se něco změnilo. */
export function oziv(koren, zmena) {
	const $ = (v) => koren.querySelector(v), radky = { alfa: $('[data-ov=uhel]'), ohyb: $('[data-ov=ohyb]') };
	for (const [co, r] of Object.entries(radky)) r.querySelector('input').addEventListener('input', (e) => zmena(co, Number(e.target.value)));
	let minule = '';
	return function ukaz(varianta, P, slozeno) {
		const co = varianta === 'vlakno' ? 'ohyb' : 'alfa', klic = `${varianta} ${P[co]} ${slozeno}`;
		if (klic === minule) return; minule = klic;
		for (const [k, r] of Object.entries(radky)) r.hidden = k !== co;
		const t = texty(varianta, P), i = radky[co].querySelector('input');
		radky[co].querySelector('output').textContent = t.hodnota; if (Number(i.value) !== P[co]) i.value = P[co];
		$('.ov-vysledek').innerHTML = t.vysledek; $('.ov-vysledek').style.visibility = slozeno ? '' : 'hidden'; // rozloženým vláknem nic neletí
		$('.m3-posuv').hidden = varianta !== 'vlakno';
	};
}
