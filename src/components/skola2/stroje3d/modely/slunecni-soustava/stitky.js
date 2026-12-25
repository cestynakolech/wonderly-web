// Štítky nad modelem: u pohybujících se planet drží číslo pořadí (a na širším obrazu i jméno). Nikdy se nepřekrývají.
// Každý štítek zkusí místo nad tělesem, pod ním, vpravo a vlevo; když není volné žádné, na chvíli zmizí.

/** Umístí obdélníky. vstup: [{ x, y, r, w, h, minule, jen? }] v pořadí důležitosti; překážky: [{ x0, y0, x1, y1 }]; tělesa [{ x, y, r }]. */
export function rozmisti(vstup, prekazky, telesa, sirka, vyska) {
	const obsazeno = [...prekazky];
	return vstup.map((q) => {
		const m = 4, d = q.r + m, kde = { nad: [q.x - q.w / 2, q.y - d - q.h], pod: [q.x - q.w / 2, q.y + d], vpravo: [q.x + d, q.y - q.h / 2], vlevo: [q.x - d - q.w, q.y - q.h / 2], stred: [q.x - q.w / 2, q.y - q.h / 2] };
		let nej = null;
		for (const k of q.jen ?? ['nad', 'pod', 'vpravo', 'vlevo']) {
			let [x, y] = kde[k];
			if (q.posun) { x = Math.min(sirka - q.w - 3, Math.max(3, x)); y = Math.min(vyska - q.h - 3, Math.max(3, y)); } // pevný štítek se dorovná do obrazu
			const b = { x0: x, y0: y, x1: x + q.w, y1: y + q.h };
			if (b.x0 < 2 || b.y0 < 2 || b.x1 > sirka - 2 || b.y1 > vyska - 2) continue;
			if (obsazeno.some((o) => b.x0 < o.x1 + 2 && o.x0 < b.x1 + 2 && b.y0 < o.y1 + 2 && o.y0 < b.y1 + 2)) continue;
			// zakrýt cizí planetu je horší než změnit stranu
			let cena = k === q.minule ? 0 : 1;
			for (const t of telesa) if (t.id !== q.id && t.x + t.r > b.x0 && t.x - t.r < b.x1 && t.y + t.r > b.y0 && t.y - t.r < b.y1) cena += 5;
			if (!nej || cena < nej.cena) nej = { cena, k, ...b };
		}
		if (nej) obsazeno.push(nej);
		return nej;
	});
}

export function vytvorStitky(scenaEl, planety) {
	const vrstva = document.createElement('div'); vrstva.className = 'm3-popisky ss-stitky'; vrstva.setAttribute('aria-hidden', 'true'); scenaEl.append(vrstva);
	const prvky = new Map();
	const novy = (id, html, trida) => { const el = document.createElement('span'); el.className = trida; el.innerHTML = html; el.hidden = true; vrstva.append(el); prvky.set(id, { el, minule: null, w: 0, h: 0 }); };
	planety.forEach((p, i) => novy(p.id, `<b style="background:${p.barva}">${i + 1}</b><i>${p.nazev}</i>`, 'm3-jmeno'));
	let mereno = '';
	return {
		text(id, slova) { novy(id, slova, 'ss-text'); },
		/** stitky: [{ id, x, y, r, jen?, posun?, vybrany? }] v pořadí důležitosti. */
		ukaz(stitky, prekazky, telesa, sirka, vyska, jenCisla) {
			vrstva.classList.toggle('ss-cisla', jenCisla);
			const klic = `${sirka}|${jenCisla}|${getComputedStyle(vrstva).fontSize}|${document.fonts?.status}`;
			if (klic !== mereno) { mereno = klic; for (const p of prvky.values()) { p.el.hidden = false; p.w = p.el.offsetWidth; p.h = p.el.offsetHeight; } }
			const mista = rozmisti(stitky.map((s) => ({ ...s, ...(({ w, h, minule }) => ({ w, h, minule }))(prvky.get(s.id)) })), prekazky, telesa, sirka, vyska);
			const videt = new Set();
			stitky.forEach((s, i) => {
				const p = prvky.get(s.id), m = mista[i]; p.minule = m?.k ?? null; if (!m) return;
				videt.add(s.id); p.el.style.transform = `translate(${m.x0.toFixed(1)}px, ${m.y0.toFixed(1)}px)`; p.el.classList.toggle('m3-vybrany', !!s.vybrany);
			});
			for (const [id, p] of prvky) p.el.hidden = !videt.has(id);
		},
		uklid() { vrstva.remove(); },
	};
}
