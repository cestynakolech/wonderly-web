// Voltmetr a graf pod modelem. Patří jen alternátoru, jádro o nich neví.
import { OKNO, DILKU, RYCHLE, TAU, napeti, casVGrafu } from './fyzika.js';

const BARVY = ['#d9480f', '#7048e8', '#2b8a3e'], MAX = DILKU * RYCHLE, VYCHYLKA = 1.2; // největší výchylka ručičky v radiánech
const STYL = `.alt-panel{display:grid;grid-template-columns:150px minmax(0,1fr) auto;gap:.1rem .7rem;align-items:center;border:2px solid #2b2a26;border-radius:10px;background:#fff;padding:.35rem .7rem}
.alt-panel svg{display:block;width:100%;height:112px}.alt-panel text{font-weight:700;font-size:17px;fill:#2b2a26}.alt-stav{margin:0;line-height:1.25;grid-column:1/4}
@media(min-width:1000px){.alt-panel{grid-column:1/3}}
.alt-kratce{display:none}
/* tablet: karta kroku hned pod grafem, aby se s modelem vešla na obrazovku; za ní posuvník, aby byl při tažení vidět model */
@media(min-width:641px) and (max-width:999px){[data-m3=alternator] :is(.m3-dily,.m3-postup){order:1}[data-m3=alternator] .m3-posuv{order:-1}.alt-stav{font-size:1.15rem}[data-m3=alternator] .m3-karta p{font-size:1.2rem;line-height:1.25}}
/* telefon: model, graf, karta, kroky i posuvník se vejdou na jednu obrazovku */
@media(max-width:640px){.alt-panel{order:0;grid-template-columns:84px minmax(0,1fr) 44px;padding:.2rem .4rem;gap:0 .3rem}.alt-panel svg{height:76px}.alt-panel text{font-size:13px}.alt-volt text{font-size:20px}
.alt-stav{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.m3 .alt-panel button{padding:0;font-size:1.1rem}.alt-dlouze{display:none}.alt-kratce{display:inline}
[data-m3=alternator] .m3-hlavni{gap:.45rem}[data-m3=alternator] .m3-scena{height:clamp(230px,40vh,340px)}[data-m3=alternator] .m3-karta{min-height:6.6rem}
[data-m3=alternator] .m3-postup{flex-wrap:nowrap;gap:.3rem}[data-m3=alternator] .m3-postup ol{gap:0}[data-m3=alternator] .m3-postup li button{width:35px}[data-m3=alternator] .m3-ovladani{order:1}[data-m3=alternator] .m3-posuv{order:-1}[data-m3=alternator] .m3-postup>button{padding:.3rem;white-space:nowrap}}`;
const dilek = (d) => { const u = (d / MAX) * VYCHYLKA, s = Math.sin(u), c = Math.cos(u); return `<path d="M${66 + 47 * s},${84 - 47 * c} L${66 + 54 * s},${84 - 54 * c}" stroke="#2b2a26" stroke-width="3"/><text x="${66 + 68 * s}" y="${82 - 60 * c}" text-anchor="middle">${d < 0 ? '−' + -d : d}</text>`; };

export function vytvorGraf(naRychlost) {
	const koren = document.querySelector('[data-m3="alternator"]'), pred = koren?.querySelector('.m3-karta');
	if (!pred) return { ukaz() {} };
	koren.querySelector('.alt-panel')?.remove();
	const p = document.createElement('div');
	p.className = 'alt-panel';
	p.innerHTML = `<style>${STYL}</style>
<svg class="alt-volt" viewBox="-12 0 156 106" role="img" aria-label="Ručička voltmetru"><path d="M12,84 A54,54 0 0 1 120,84 Z" fill="#f8f9fa" stroke="#2b2a26" stroke-width="3" stroke-linejoin="round"/>${[-4, -2, 0, 2, 4].map(dilek).join('')}<path class="alt-rucicka" d="M66,84 V40" stroke="#d9480f" stroke-width="4" stroke-linecap="round"/><circle cx="66" cy="84" r="6" fill="#2b2a26"/><text x="66" y="104" text-anchor="middle" class="alt-mereno">voltmetr</text></svg>
<svg class="alt-graf" role="img" aria-label="Graf střídavého napětí v čase"><g class="alt-osy"></g>${BARVY.map((b) => `<path class="alt-vlna" fill="none" stroke="${b}" stroke-width="4" stroke-linejoin="round"/>`).join('')}<path class="alt-nula" stroke="#d9480f" stroke-width="4"/>${BARVY.map((b) => `<circle class="alt-bod" r="7" fill="${b}" stroke="#2b2a26" stroke-width="2.5"/>`).join('')}</svg>
<button type="button" aria-pressed="false" aria-label="Rychleji: dvojnásobné otáčky"><span class="alt-dlouze">Rychleji</span><span class="alt-kratce">2×</span></button><p class="alt-stav"></p>`;
	pred.before(p);
	const $ = (v) => p.querySelector(v), $$ = (v) => [...p.querySelectorAll(v)];
	const graf = $('.alt-graf'), vlny = $$('.alt-vlna'), body = $$('.alt-bod'), nula = $('.alt-nula'), rucicka = $('.alt-rucicka'), text = $('.alt-stav'), mereno = $('.alt-mereno'), tl = $('button');
	tl.addEventListener('click', () => naRychlost(tl.getAttribute('aria-pressed') !== 'true'));
	let W = 0, H = 0, klic = '', veta = '', posledni = null;
	const X = (t) => 8 + ((W - 26) * t) / OKNO, Y = (u) => H / 2 - (u / MAX) * (H / 2 - 9);
	const zobraz = (el, ano) => { el.style.display = ano ? '' : 'none'; };
	new ResizeObserver(() => {
		const r = graf.getBoundingClientRect();
		if (!r.width || (r.width === W && r.height === H)) return;
		W = r.width; H = r.height; klic = '';
		graf.setAttribute('viewBox', `0 0 ${W} ${H}`);
		$('.alt-osy').innerHTML = `<path d="M8,2 V${H - 2} M8,${H / 2} H${W - 6} l-8,-5 m8,5 l-8,5" fill="none" stroke="#2b2a26" stroke-width="2.5"/>`
			+ [1, 2, 3].map((t) => `<path d="M${X(t)},4 V${H - 4}" stroke="#ced4da" stroke-width="1.5"/>${t === 1 && W < 260 ? '' : `<text x="${X(t) + 4}" y="${H - 6}">${t} s</text>`}`).join('')
			+ `<text x="14" y="${H - 6}">napětí</text><text x="${W - 4}" y="${H - 6}" text-anchor="end">čas</text>`;
		if (posledni) ukaz(posledni);
	}).observe(graf);

	/** rezim: 'stoji' | 'rozbeh' | 'chod' | 'ukazka' (zpomalený nebo zastavený okamžik chodu) */
	function ukaz(d) {
		posledni = d;
		const { uhel, cykly, otacky, vykon, rezim, civka, vsechny } = d, plny = rezim === 'chod' || rezim === 'ukazka';
		const u = rezim === 'stoji' ? 0 : napeti(uhel, otacky * (plny ? 1 : vykon), civka);
		rucicka.setAttribute('transform', `rotate(${((u / MAX) * VYCHYLKA * 360) / TAU} 66 84)`);
		tl.setAttribute('aria-pressed', String(otacky === RYCHLE));
		if (W) {
			const k = [W, H, otacky, civka, vsechny, rezim].join();
			if (k !== klic) {
				klic = k;
				rucicka.setAttribute('stroke', BARVY[civka]); nula.setAttribute('stroke', BARVY[civka]);
				nula.setAttribute('d', `M${X(0)},${Y(0)} H${X(OKNO)}`); zobraz(nula, rezim === 'stoji');
				mereno.textContent = vsechny ? 'voltmetr: cívka 1' : 'voltmetr'; // tři vlny, ale jen jedna ručička
				vlny.forEach((v, i) => {
					const je = plny && (vsechny || i === civka);
					zobraz(v, je); zobraz(body[i], je);
					if (je) v.setAttribute('d', 'M' + Array.from({ length: 193 }, (_, j) => { const t = (OKNO * j) / 192; return `${X(t).toFixed(1)},${Y(napeti(t * otacky * TAU, otacky, i)).toFixed(1)}`; }).join('L'));
				});
			}
			if (plny) { const x = X(casVGrafu(cykly, otacky)); body.forEach((b, i) => { b.setAttribute('cx', x); b.setAttribute('cy', Y(napeti(uhel, otacky, i))); }); }
		}
		const c = Math.round(u), klid = Math.abs(u) < 0.12 * DILKU * otacky;
		const nova = rezim === 'stoji' ? 'Rotor stojí, pole se v cívkách nemění. Napětí je nula.'
			: rezim === 'rozbeh' ? 'Otáčky se mění a s nimi i napětí.'
			: vsechny ? `Voltmetr měří cívku 1. Tři napětí dávají dohromady nulu. Jedna otáčka trvá ${1 / otacky} s.`
			: `Cívka ${civka + 1}: ${klid ? 'proud se právě obrací.' : `proud teče ${u > 0 ? 'jedním' : 'opačným'} směrem.`} ${rezim === 'ukazka' ? 'Zpomalený záběr.' : `Jedna otáčka trvá ${1 / otacky} s.`}`;
		if (nova !== veta) { veta = nova; text.textContent = nova; }
		p.dataset.napeti = u; p.dataset.rezim = rezim; p.dataset.dilky = c; // pro zkoušky
	}
	return { ukaz };
}
