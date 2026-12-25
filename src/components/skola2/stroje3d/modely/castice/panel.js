// Panel pod modelem: graf teploty nad posuvníkem tepla, sloupce energie, přepínače. Patří jen částicím.
const STYL = `.cas-panel{border:2px solid #2b2a26;border-radius:10px;background:#fff;padding:.35rem .7rem}
.cas-panel svg{display:block;overflow:visible;width:100%;height:118px}.cas-panel text{font-weight:700;font-size:17px;fill:#2b2a26}
.cas-panel p{margin:0;line-height:1.25}.cas-panel .cas-pozn{font-size:.85em}.cas-texty{display:flex;flex-wrap:wrap;gap:0 1.5rem;align-items:baseline}.cas-stav{font-weight:700}.cas-radek{display:flex;align-items:center;gap:.6rem}.cas-radek label{flex:none;font-weight:700}
.cas-panel input{flex:1;min-width:0;width:100%;height:44px;margin:0;accent-color:#e8590c;cursor:pointer;touch-action:pan-y;box-sizing:border-box}
.cas-sloupec{display:grid;grid-template-columns:9.5rem 1fr;align-items:center;gap:.6rem;font-weight:700}.cas-sloupec i{display:block;height:20px;border:2px solid #2b2a26;border-radius:6px;background:#f1f3f5;overflow:hidden}.cas-sloupec b{display:block;height:100%;width:0}
@media(min-width:1000px){.cas-panel{grid-column:1/3}}
@media(max-width:640px){.cas-panel{order:0;padding:.25rem .5rem}.cas-panel svg{height:84px}.cas-panel text{font-size:13px}.cas-panel .cas-pozn{display:none}.cas-sloupec{grid-template-columns:7.4rem 1fr}.cas-sloupec i{height:14px}}`;

/** co: { popis, naPosuv(0–1), naPrepinac(i) } */
export function vytvorPanel(platno, { popis, naPosuv, naPrepinac }) {
	const koren = platno.closest('[data-m3]'), karta = koren?.querySelector('.m3-karta'), rada = koren?.querySelector('.m3-ovladani');
	if (!karta) return { ukaz() {}, krivka() {}, posuv() {} };
	koren.querySelectorAll('.cas-panel,[data-cas]').forEach((e) => e.remove());
	const teplo = popis.rezim === 'teplo', p = document.createElement('div');
	p.className = 'cas-panel';
	p.innerHTML = `<style>${STYL}</style>`
		+ (teplo ? `<svg role="img" aria-label="Graf: jak se mění teplota podle tepla"><g class="cas-osy"></g><path class="cas-cara" fill="none" stroke="#d9480f" stroke-width="4" stroke-linejoin="round"/><circle class="cas-bod" r="8" fill="#ffd43b" stroke="#2b2a26" stroke-width="3"/></svg>` : '')
		+ (popis.rezim === 'energie' ? `<div class="cas-sloupec">Teplota<i><b class="cas-t" style="background:#e8590c"></b></i></div><div class="cas-sloupec">Vnitřní energie<i><b class="cas-e" style="background:#7048e8"></b></i></div>` : '')
		+ (popis.posuvnik ? (teplo ? `<input type="range" min="0" max="1000" value="0" step="1" aria-label="${popis.posuvnik}" />` : `<div class="cas-radek"><label for="cas-posuv">${popis.posuvnik}</label><input id="cas-posuv" type="range" min="0" max="1000" value="0" step="1" /></div>`) : '')
		+ (popis.rezim === 'teplo' ? `<div class="cas-texty"><p class="cas-stav" aria-live="polite"></p><p class="cas-pozn"></p></div>` : '');
	if (popis.rezim !== 'skupenstvi') karta.before(p); else { const s = document.createElement('div'); s.dataset.cas = ''; s.hidden = true; s.innerHTML = `<style>${STYL}</style>`; karta.before(s); }
	const $ = (v) => p.querySelector(v), vstup = $('input'), svg = $('svg');
	vstup?.addEventListener('input', () => naPosuv(vstup.value / 1000));
	const tlac = popis.prepinace.map((q, i) => {
		const b = document.createElement('button'); b.type = 'button'; b.dataset.cas = String(i); b.textContent = q.text; b.setAttribute('aria-pressed', 'false');
		b.addEventListener('click', () => naPrepinac(i, b.getAttribute('aria-pressed') !== 'true')); rada.append(b); return b;
	});

	let W = 0, H = 0, body = [], X = () => 0, Y = () => 0, useky = [], posledni = null, texty = '';
	const pevneCislo = (x) => (x < 0 ? '−' : '') + Math.abs(Math.round(x));
	function kresli() {
		if (!svg || !useky.length) return;
		const r = svg.getBoundingClientRect(); if (!r.width) return;
		W = r.width; H = r.height; svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
		// vodorovně stejné měřítko jako posuvník pod grafem (palec má půlku šířky 8 px)
		const kT = useky.flatMap((u) => u.kT), a = Math.min(...kT), b = Math.max(...kT), vse = useky.reduce((s, u) => s + u.delka, 0);
		X = (q) => 8 + (W - 16) * (popis.obracene ? 1 - q : q); Y = (k) => H - 24 - ((Math.sqrt(k) - Math.sqrt(a)) / (Math.sqrt(b) - Math.sqrt(a))) * (H - 50);
		body = []; let z = 0; for (const u of useky) { body.push([z / vse, u.kT[0], u.t[0], u.typ]); z += u.delka; } body.push([1, useky.at(-1).kT[1], useky.at(-1).t[1]]);
		svg.querySelector('.cas-cara').setAttribute('d', 'M' + body.map(([q, k]) => `${X(q).toFixed(1)},${Y(k).toFixed(1)}`).join('L'));
		const zlom = popis.cisla ? body.slice(1, -1).filter((q, i, v) => !i || v[i - 1][2] !== q[2]) : [];
		svg.querySelector('.cas-osy').innerHTML = `<path d="M2,${H - 4} H${W - 4} l-8,-5 m8,5 l-8,5" fill="none" stroke="#2b2a26" stroke-width="2.5"/><text x="${popis.obracene ? W - 6 : 8}" y="16" text-anchor="${popis.obracene ? 'end' : 'start'}">teplota</text><text x="${W - 16}" y="${H - 10}" text-anchor="end">${popis.posuvnik.toLowerCase()}</text>`
			+ zlom.map(([, k, t], i) => `<path d="M4,${Y(k)} H${W - 4}" stroke="#adb5bd" stroke-width="1.5" stroke-dasharray="5 5"/><text x="${zlom.length > 1 && t === Math.max(...zlom.map((z) => z[2])) ? (popis.obracene ? W * 0.62 : W * 0.24) : popis.obracene ? 8 : W * 0.5}" y="${Y(k) + (zlom.length > 1 && t === Math.max(...zlom.map((z) => z[2])) ? -5 : W > 500 ? 18 : 14)}">${pevneCislo(t)} °C</text>`).join('');
		if (posledni) bod(posledni);
	}
	const bod = (d) => { const c = svg.querySelector('.cas-bod'); c.setAttribute('cx', X(d.q).toFixed(1)); c.setAttribute('cy', Y(d.stav.kT).toFixed(1)); };
	if (svg) new ResizeObserver(kresli).observe(svg);
	const SLOVA = { pevna: ['pevná látka', 'pevná látka', 'pevná látka'], tani: ['taje, teplota stojí', 'tuhne, teplota stojí', 'zčásti pevná, zčásti kapalná'], mekne: ['postupně měkne, teplota roste', 'postupně tuhne, teplota klesá', 'měkká, zčásti roztátá'], kapalina: ['kapalina', 'kapalina', 'kapalina'], var: ['mění se na plyn, teplota stojí', 'mění se na kapalinu, teplota stojí', 'zčásti kapalina, zčásti plyn'], plyn: ['plyn', 'plyn', 'plyn'] };

	return {
		krivka(k, pozn) { useky = k; const e = $('.cas-pozn'); if (e) e.textContent = pozn ?? ''; kresli(); },
		posuv(v) { if (vstup && document.activeElement !== vstup) vstup.value = Math.round(v * 1000); },
		posuvHned(v) { if (vstup) vstup.value = Math.round(v * 1000); },
		stiskni(i, b) { if (tlac[i] && tlac[i].getAttribute('aria-pressed') !== String(b)) tlac[i].setAttribute('aria-pressed', String(b)); },
		ukaz(d) {
			posledni = d;
			if (svg) {
				if (W) bod(d);
				const st = d.stav, hotovo = st.typ === 'tani' ? (st.p > 0.997 ? 'kapalina' : st.p < 0.003 ? 'pevna' : 'tani') : st.typ === 'var' ? (st.p > 0.997 ? 'plyn' : st.p < 0.003 ? 'kapalina' : 'var') : st.typ;
				const t = (popis.cisla ? pevneCislo(d.stav.teplota) + '\u00a0°C: ' : '') + SLOVA[hotovo][d.smer > 0 ? 0 : d.smer < 0 ? 1 : 2];
				if (t !== texty) { texty = t; $('.cas-stav').textContent = t; }
			}
			if (popis.rezim === 'energie') { $('.cas-t').style.width = (d.teplota * 100).toFixed(1) + '%'; $('.cas-e').style.width = (d.energie * 100).toFixed(1) + '%'; }
		},
	};
}
