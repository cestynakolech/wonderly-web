// Panel pod modelem: tlačítka na elektrony, počty částic a součet nábojů. HTML vzniká i na serveru, oživí ho oziv().
import { PROTONU, NEUTRONU, NEUTRAL, NEJMENE, NEJVICE, naboj } from './stavba.js';

const STYL = `[data-m3=atom] .m3-scena::after{content:'není v měřítku';position:absolute;left:8px;bottom:8px;font-size:.82rem;line-height:1.2;font-weight:700;background:rgba(255,255,255,.92);border-radius:8px;padding:.1rem .4rem;pointer-events:none}
.atom-panel{border:2px solid #2b2a26;border-radius:10px;background:#fff;padding:.45rem .7rem;display:grid;grid-template-columns:minmax(0,1fr);gap:.35rem 1.4rem;font-size:1.15rem;line-height:1.25}
.atom-panel p{margin:0}.atom-tl{display:flex;gap:.5rem}.atom-tl button{flex:1 1 0;min-width:0}
.atom-radek{display:grid;grid-template-columns:6.6rem auto 3.2rem;justify-content:start;align-items:center;gap:.5rem;font-weight:700;white-space:nowrap;min-height:28px}.atom-radek>b{text-align:right}
.atom-znaky{display:flex;gap:3px;width:189px}.atom-znaky i{flex:none;width:21px;height:21px;box-sizing:border-box;border-radius:50%;border:2px solid #212529;display:grid;place-items:center;color:#fff;font:700 17px/1 system-ui,sans-serif}
.atom-znaky .p{background:#c92a2a}.atom-znaky .e{background:#1864ab}.atom-znaky .n{background:#adb5bd}.atom-znaky .navic{outline:3px solid #ff922b;outline-offset:1px}
.atom-celkem{font-weight:700;border-top:2px solid #2b2a26;padding-top:.3rem;min-height:2.5em}.atom-celkem b{font-size:1.15em}.atom-pozn{font-size:.85em}
@media(min-width:1000px){.atom-panel{grid-column:1/3;grid-template-columns:auto minmax(0,1fr);grid-template-rows:auto auto 1fr;padding:.6rem .9rem}.atom-pocty{grid-column:1;grid-row:1/4}.atom-tl{grid-column:2}.atom-tl button{flex:0 1 11rem}.atom-celkem{grid-column:2;border-top:0;padding-top:0;min-height:2.5em}.atom-pozn{grid-column:2}}
@media(max-width:640px){.atom-panel{order:3;padding:.4rem .5rem;font-size:1rem}.atom-radek{grid-template-columns:4.6rem auto 2rem;gap:.15rem;justify-content:space-between}.atom-znaky{width:126px;gap:2px}.atom-znaky i{width:14px;height:14px;font-size:11px}}`;
const znaky = (druh, pocet, navicOd = 99) => Array.from({ length: pocet }, (_, i) => `<i class="${druh}${i >= navicOd ? ' navic' : ''}">${{ p: '+', e: '−', n: '' }[druh]}</i>`).join('');
/** Náboj v násobcích e: 1 → „+1 e“, 0 → „0“. */
export const zapis = (n) => (n ? `${n > 0 ? '+' : '−'}${Math.abs(n)} e` : '0');
export const STAVY = { 0: 'neutrální atom', 1: 'kladný iont (kationt)', '-1': 'záporný iont (aniont)' };
const PROC = { 0: 'Kladný a záporný náboj se vyrovnají.', 1: 'Jeden kladný náboj nemá do páru záporný.', '-1': 'Jeden záporný náboj nemá do páru kladný.' };
const celkem = (n) => `Celkový náboj: <b>${zapis(naboj(n))}</b>, ${STAVY[naboj(n)]}. ${PROC[naboj(n)]}`;

export function panel(n = NEUTRAL) {
	return `<style>${STYL}</style><div class="atom-panel">
	<div class="atom-tl"><button type="button" data-elektron="-1">Ubrat elektron</button><button type="button" data-elektron="1">Přidat elektron</button></div>
	<div class="atom-pocty">
		<div class="atom-radek"><span>Protony: ${PROTONU}</span><span class="atom-znaky" data-radek="p" aria-hidden="true">${znaky('p', PROTONU, n)}</span><b>${zapis(PROTONU)}</b></div>
		<div class="atom-radek"><span data-pocet>Elektrony: ${n}</span><span class="atom-znaky" data-radek="e" aria-hidden="true">${znaky('e', n, PROTONU)}</span><b data-zaporny>${zapis(-n)}</b></div>
		<div class="atom-radek"><span>Neutrony: ${NEUTRONU}</span><span class="atom-znaky" aria-hidden="true">${znaky('n', NEUTRONU)}</span><b>0</b></div>
	</div>
	<p class="atom-celkem" aria-live="polite">${celkem(n)}</p>
	<p class="atom-pozn">Písmeno e je velikost náboje protonu i elektronu. Proton má náboj +e, elektron −e.</p>
</div>`;
}

/** co: zmena(o kolik) po stisknutí tlačítka. Vrací ukaz(počet v obalu, kolik jich má být) a uklid(). */
export function oziv(koren, zmena) {
	const $ = (v) => koren.querySelector(v), p = $('.atom-panel'), stop = new AbortController();
	const [ubrat, pridat] = ['-1', '1'].map((v) => $(`[data-elektron="${v}"]`));
	for (const b of [ubrat, pridat]) b.addEventListener('click', () => zmena(Number(b.dataset.elektron)), { signal: stop.signal });
	let minule = '';
	return {
		ukaz(n, cil) {
			if (minule === `${n}/${cil}`) return; minule = `${n}/${cil}`;
			ubrat.disabled = cil <= NEJMENE; pridat.disabled = cil >= NEJVICE;
			p.dataset.elektronu = String(n);
			$('[data-radek=p]').innerHTML = znaky('p', PROTONU, n); $('[data-radek=e]').innerHTML = znaky('e', n, PROTONU);
			$('[data-pocet]').textContent = `Elektrony: ${n}`; $('[data-zaporny]').textContent = zapis(-n);
			const t = celkem(n), c = $('.atom-celkem'); if (c.innerHTML !== t) c.innerHTML = t;
		},
		uklid() { stop.abort(); },
	};
}
