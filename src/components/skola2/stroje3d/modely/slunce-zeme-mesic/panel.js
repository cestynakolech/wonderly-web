// Okénko „Pohled ze Země“ v obraze, přepínač pohledu a posuvník polohy Měsíce. HTML vzniká i na serveru, oživí ho oziv().
import { obloha } from './obloha.js';
import { popisStavu } from './fyzika.js';

const K = '[data-m3=slunce-zeme-mesic]';
const STYL = `${K} .m3-scena{background:linear-gradient(#25325c,#3d4d80)}
${K} .m3-hlavni:not(.szm-velky) .m3-scena::after{content:'není v měřítku';position:absolute;left:8px;bottom:8px;font-size:.82rem;line-height:1.2;font-weight:700;background:rgba(255,255,255,.92);border-radius:8px;padding:.1rem .4rem;pointer-events:none;z-index:3}
.szm-nebe{position:absolute;left:8px;top:8px;width:7.4rem;border:3px solid #fff;border-radius:10px;overflow:hidden;background:#121a36;color:#fff;text-align:center;font-weight:700;line-height:1.15;z-index:2;pointer-events:none}
.szm-nebe p{position:relative;z-index:1;margin:0;padding:.2rem .3rem;font-size:.8rem}.szm-nebe .szm-stav{color:#ffe066;min-height:2.3em;display:grid;place-items:center;font-size:.86rem}.szm-nebe canvas{display:block;width:80%;margin:-.3rem auto!important;aspect-ratio:1;margin:0 auto}
.szm-velky .szm-nebe{inset:0;width:auto;border:0;border-radius:0;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:auto;touch-action:pan-y}
.szm-velky .szm-nebe canvas{width:auto;height:min(72%,calc(100% - 4.8rem));margin:0!important}.szm-velky .szm-nebe p{font-size:1.25rem}.szm-velky .szm-nebe .szm-stav{min-height:1.3em;font-size:1.5rem}
.szm-panel{border:2px solid #2b2a26;border-radius:10px;background:#fff;padding:.45rem .7rem;display:grid;gap:.4rem 1.4rem}
.szm-panel p{margin:0;font-size:.95rem;line-height:1.25}.szm-posuv label{font-weight:700;font-size:1rem;line-height:1.1;display:block}.szm-posuv input{width:100%;height:44px;margin:0;accent-color:#e8590c;cursor:pointer;touch-action:pan-y}
.szm-popis{display:flex;justify-content:space-between;font-size:.88rem;font-weight:700;line-height:1.1}.szm-popis span{flex:2 1 0;text-align:center}.szm-popis span:first-child,.szm-popis span:last-child{flex:1 1 0}.szm-popis span:first-child{text-align:left}.szm-popis span:last-child{text-align:right}
@media(min-width:1000px){.szm-panel{grid-column:1/3;grid-template-columns:auto minmax(0,1fr);align-items:center}.szm-panel p{grid-column:1/3}}
@media(max-width:640px),(max-height:480px){.szm-nebe{width:5.9rem;left:5px;top:5px}.szm-nebe p{font-size:.72rem;padding:.1rem .2rem}.szm-nebe .szm-stav{font-size:.76rem}}
/* do 999 px je posuvník hned pod obrazem, aby byl při tažení vidět celý model, a pod ním karta s textem kroku */
@media(max-width:999px){${K} .szm-panel{display:contents}${K} .szm-posuv{border:2px solid #2b2a26;border-radius:10px;background:#fff;padding:.3rem .6rem}
${K} .m3-varianta{order:-3}${K} .m3-scena{order:-2}${K} .szm-posuv{order:-1}${K} .m3-karta{order:0}${K} .m3-ovladani{order:1}${K} .szm-panel .m3-volba{order:2}${K} .szm-panel>p{order:3}${K} .m3-dily{order:4}${K} .m3-postup{order:5}}
@media(max-width:640px){${K} .m3-postup{order:1}${K} .m3-ovladani{order:2}}`;

export function panel() {
	return `<style>${STYL}</style><div class="szm-panel">
	<div class="m3-volba" role="group" aria-label="Odkud se díváš"><span>Díváš se:</span><button type="button" data-pohled="vesmir" aria-pressed="true">Z vesmíru</button><button type="button" data-pohled="zeme" aria-pressed="false">Ze Země</button></div>
	<div class="szm-posuv"><label for="szm-poloha">Poloha Měsíce</label><input id="szm-poloha" type="range" min="0" max="100" step="1" value="0" />
		<div class="szm-popis" aria-hidden="true"><span>nov</span><span>první čtvrť</span><span>úplněk</span><span>poslední čtvrť</span><span>nov</span></div></div>
	<p>Bílá čárkovaná čára v modelu ukazuje, kudy se ze Země na Měsíc díváme.</p>
	<div class="szm-nebe" hidden><p>Pohled ze Země</p><canvas width="220" height="220" aria-hidden="true"></canvas><p class="szm-stav"></p></div>
</div>`;
}
/** co: { poloha(0 až 1), pohled() }. Vrací ukaz(část oběhu, varianta), prepni(pohled), uklid(). */
export function oziv(koren, co) {
	const $ = (v) => koren.querySelector(v), stop = new AbortController(), sig = { signal: stop.signal }, hlavni = $('.m3-hlavni'), scena = $('.m3-scena'), nebe = $('.szm-nebe'), platno = nebe.querySelector('canvas'), stav = $('.szm-stav'), posuv = $('#szm-poloha');
	if (nebe.parentElement !== scena) scena.append(nebe); // okénko patří do obrazu, aby byly oba pohledy vidět naráz
	nebe.hidden = false;
	const g = platno.getContext('2d', { willReadFrequently: true }); let data = null, minule = '';
	const prepni = (kam) => { hlavni.classList.toggle('szm-velky', kam === 'zeme'); for (const b of koren.querySelectorAll('[data-pohled]')) b.setAttribute('aria-pressed', String(b.dataset.pohled === kam)); };
	for (const b of koren.querySelectorAll('[data-pohled]')) b.addEventListener('click', () => prepni(b.dataset.pohled), sig);
	posuv.addEventListener('input', () => co.poloha(Math.min(0.9999, posuv.value / 100)), sig);
	// díl a vysvětlení sklonu dráhy jsou vidět jen z vesmíru
	koren.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b?.dataset.dil || b?.dataset.varianta === 'mine' || (b && co.jenVesmir())) if (!b.dataset.pohled) prepni('vesmir'); }, sig);
	return {
		prepni,
		ukaz(f, varianta) {
			const klic = f.toFixed(4) + varianta; if (klic === minule) return; minule = klic;
			data ??= g.createImageData(platno.width, platno.height); obloha(f, varianta, platno.width, data.data); g.putImageData(data, 0, 0);
			const t = popisStavu(f, varianta); if (stav.textContent !== t) stav.textContent = t;
			if (document.activeElement !== posuv || Math.abs(posuv.value / 100 - f) > 0.011) posuv.value = Math.round(f * 100);
			posuv.setAttribute('aria-valuetext', t);
		},
		uklid() { stop.abort(); },
	};
}
