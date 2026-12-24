// Elektrolýza: rozměry vany a pohyb iontů, čistý výpočet bez three.js (zkouší ho testy/fyzika.mjs).
// Osa x: katoda vlevo, anoda vpravo. Elektrody jsou svislé, pole se počítá v půdorysu xz jako pole dvou opačně nabitých tyčí.
export const VANA = { x: 2.75, z: 1.35, vyska: 2.85, hladina: 2.5, dno: 0.05 };
export const KATODA = -1.85, ANODA = 1.85, DOLE = 0.45, NAHORE = 3.4;
export const IONT = 0.22, UHLIK = 0.16, MED0 = 0.27; // poloměry: iont, uhlíková tyčinka, měděná anoda na začátku
// ionty s dvojnásobným nábojem (poměďování) jdou o něco rychleji
export const DRIFT = 0.6, NEKLID = 0.36, UTLUM = 1.7; // rychlost usměrněného pohybu, velikost neuspořádaného pohybu
export const BARVA = 0.01, IONTU = 36; // od této tloušťky je vrstva plně měděná; nejmenší počet usazených iontů
const MEZ = { x: VANA.x - IONT - 0.03, z: VANA.z - IONT - 0.03, y0: VANA.dno + IONT, y1: VANA.hladina - IONT - 0.02 };
const POCET = { voda: 2, sul: 9, med: 9 };

// Sklo proud nevede, pole proto u stěn vede podél nich. Počítá se zrcadlovými obrazy obou tyčí za stěnami.
const ZDROJE = [[ANODA, 1], [KATODA, -1]].flatMap(([x, q]) => [-1, 0, 1].flatMap((k) => [x + 4 * MEZ.x * k, 2 * MEZ.x - x + 4 * MEZ.x * k]).flatMap((sx) => [-3, -2, -1, 0, 1, 2, 3].map((j) => [sx, 2 * MEZ.z * j, q])));
/** Směr elektrického pole v půdorysu (od anody ke katodě), délka 1. */
export function pole(x, z) {
	let ex = 0, ez = 0; for (const [sx, sz, q] of ZDROJE) { const a = x - sx, b = z - sz, d = a * a + b * b || 1e-9; ex += (q * a) / d; ez += (q * b) / d; }
	const d = Math.hypot(ex, ez) || 1; return [ex / d, ez / d];
}
/** Potenciál téhož pole: nejvyšší u anody, nejnižší u katody. */
export const potencial = (x, z) => ZDROJE.reduce((u, [sx, sz, q]) => u - (q * Math.log((x - sx) ** 2 + (z - sz) ** 2 || 1e-9)) / 2, 0);

// ── lžička: uzavřená plocha z vodorovných prstenců, natočená miskou k anodě a k divákovi ──
const hladce = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const LZICKA = (() => {
	const PRSTENCU = 84, DILKU = 28, y0 = 0.35, FI = (50 * Math.PI) / 180, c = Math.cos(FI), s = Math.sin(FI);
	const pos = [], idx = [];
	for (let j = 0; j <= PRSTENCU; j++) {
		// body hustší u misky
		const t = j / PRSTENCU, y = y0 + (NAHORE - y0) * (0.55 * t + 0.45 * t * t), v = (y - y0) / 1.25; // miska je vysoká 1,25
		const miska = v < 1 ? Math.sqrt(Math.max(0, 1 - (2 * v - 1) ** 2)) : 0, drzadlo = 0.1 * hladce(0.72, 0.98, v);
		const sir = Math.max(0.42 * miska, drzadlo, 0.004), tl = Math.max(0.055 * Math.sqrt(miska), 0.055 * hladce(0.72, 0.98, v), 0.004), prohnuti = v < 1 ? 0.2 * miska ** 2 : 0;
		for (let i = 0; i < DILKU; i++) {
			const u = (2 * Math.PI * i) / DILKU, w = Math.sin(u), a = sir * w, n = tl * Math.cos(u) - prohnuti * (1 - w * w);
			pos.push([KATODA + n * c - a * s, y, n * s + a * c]);
		}
	}
	for (let j = 0; j < PRSTENCU; j++) for (let i = 0; i < DILKU; i++) { const a = j * DILKU + i, b = j * DILKU + ((i + 1) % DILKU); idx.push(a, a + DILKU, b, b, a + DILKU, b + DILKU); }
	const nor = pos.map(() => [0, 0, 0]), plocha = pos.map(() => 0);
	for (let i = 0; i < idx.length; i += 3) {
		const [A, B, C] = [pos[idx[i]], pos[idx[i + 1]], pos[idx[i + 2]]], p = B.map((q, k) => q - A[k]), q = C.map((x, k) => x - A[k]);
		const n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], S = Math.hypot(...n) / 2;
		for (let k = 0; k < 3; k++) { plocha[idx[i + k]] += S / 3; n.forEach((x, m) => { nor[idx[i + k]][m] += x; }); }
	}
	nor.forEach((n) => { const d = Math.hypot(...n) || 1; n.forEach((x, m) => { n[m] = x / d; }); });
	return { pos, idx, nor, plocha, ponorene: pos.map((p) => p[1] < VANA.hladina) };
})();

export function vytvorPohyb(semeno = 7) {
	let r = semeno; // vlastní generátor: každé spuštění stránky je stejné a zkouška se dá opakovat
	const nah = () => { r = (r + 0x6d2b79f5) | 0; let t = Math.imul(r ^ (r >>> 15), 1 | r); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
	const gauss = () => Math.sqrt(-2 * Math.log(1 - nah())) * Math.cos(2 * Math.PI * nah());
	const P = { ionty: [], bubliny: [], varianta: null, cas: 0, elektrony: 0, usazeno: 0, kryto: 0, tloustka: new Float64Array(LZICKA.pos.length), anoda: MED0, zmena: 0, kKatode: 0, kAnode: 0 };
	Object.defineProperties(P, { hotovo: { get: () => P.usazeno >= IONTU && P.kryto > 0.985 }, vazanych: { get: () => P.ionty.filter((i) => i.vazba != null).length } });
	const iont = (druh, p) => ({ druh, p, v: [0, 1, 2].map(() => gauss() * NEKLID), m: 1, mizi: false, vazba: null });
	const volno = (p) => P.ionty.every((i) => Math.hypot(...i.p.map((q, k) => q - p[k])) > 2.3 * IONT) && Math.hypot(p[0] - KATODA, p[2]) > 0.75 && Math.hypot(p[0] - ANODA, p[2]) > 0.6;
	const nahodne = (x0 = -MEZ.x, x1 = MEZ.x) => { let p; for (let i = 0; i < 60; i++) { p = [x0 + (x1 - x0) * nah(), MEZ.y0 + (MEZ.y1 - MEZ.y0) * nah(), (2 * nah() - 1) * MEZ.z]; if (volno(p)) break; } return p; };

	P.nova = (v) => {
		Object.assign(P, { varianta: v, ionty: [], bubliny: [], usazeno: 0, kryto: 0, anoda: MED0, kKatode: 0, kAnode: 0 }); P.tloustka.fill(0); P.zmena++;
		for (let i = 0; i < POCET[v]; i++) for (const d of [1, -1]) P.ionty.push(iont(d, nahodne()));
	};
	/** Sůl jako krystal na dně: 18 iontů se střídá v mřížce, pak se jeden po druhém uvolňují, krajní dřív. */
	P.krystal = () => {
		P.nova('sul'); P.cas = 0;
		const a = 2 * IONT, m = []; for (let y = 0; y < 2; y++) for (let x = -1; x < 2; x++) for (let z = -1; z < 2; z++) m.push([x, y, z]);
		const druhy = { 1: P.ionty.filter((i) => i.druh > 0), '-1': P.ionty.filter((i) => i.druh < 0) };
		const poradi = m.map((q) => [q, Math.abs(q[0]) + Math.abs(q[2]) + 1.5 * q[1] + 0.8 * nah()]).sort((p, q) => q[1] - p[1]);
		poradi.forEach(([[x, y, z]], k) => { const i = druhy[(x + y + z) % 2 === 0 ? 1 : -1].pop(); i.p = [x * a, MEZ.y0 + y * a, z * a]; i.vazba = 1.2 + k * 0.28; i.ven = [x || nah() - 0.5, 0.5 + y, z || nah() - 0.5]; });
	};
	function usad(kde) { // iont mědi se usadí tam, kam doletěl; vrstva je v okolí toho místa
		const p0 = LZICKA.pos[kde], n0 = LZICKA.nor[kde]; let objem = 0, kryto = 0, vse = 0;
		for (let i = 0; i < P.tloustka.length; i++) if (LZICKA.ponorene[i]) {
			const p = LZICKA.pos[i], n = LZICKA.nor[i], d2 = (p[0] - p0[0]) ** 2 + (p[1] - p0[1]) ** 2 + (p[2] - p0[2]) ** 2, sm = n[0] * n0[0] + n[1] * n0[1] + n[2] * n0[2];
			P.tloustka[i] += 0.013 * Math.exp(-d2 / 0.25) * Math.max(0, (sm + 0.8) / 1.8); objem += P.tloustka[i] * LZICKA.plocha[i]; vse += LZICKA.plocha[i]; if (P.tloustka[i] > BARVA * 0.8) kryto += LZICKA.plocha[i];
		}
		// co přibylo na lžičce, ubylo z ponořené části anody
		P.anoda = Math.sqrt(MED0 ** 2 - objem / (Math.PI * (VANA.hladina - DOLE))); P.objem = objem; P.kryto = kryto / vse; P.usazeno++; P.zmena++;
	}
	const nejbliz = (p) => { let k = 0, m = 1e9; for (let i = 0; i < LZICKA.pos.length; i++) { const q = LZICKA.pos[i], d = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 + (q[2] - p[2]) ** 2; if (d < m) { m = d; k = i; } } return [k, Math.sqrt(m)]; };
	function znovu(i) {
		i.mizi = false; i.m = 0; i.v = [0, 0, 0];
		if (P.varianta === 'med' && i.druh > 0) { const u = 2 * Math.PI * nah(), d = P.anoda + 0.06; i.p = [ANODA + d * Math.cos(u), DOLE + 0.1 + (MEZ.y1 - DOLE - 0.1) * nah(), d * Math.sin(u)]; i.zAnody = true; return; } // uvolnil se z anody
		i.p = i.druh > 0 ? nahodne(0.1, 1.2) : nahodne(-1.1, -0.1); // jinde: nakreslí se znovu na druhé straně
	}
	function krok(dt, zap, neklid) {
		P.cas += dt;
		const a = Math.exp(-UTLUM * dt), b = NEKLID * Math.sqrt(1 - a * a), med = P.varianta === 'med';
		for (const i of P.ionty) {
			if (i.vazba != null) { if (P.cas < i.vazba) continue; i.vazba = null; const d = Math.hypot(...i.ven); i.v = i.ven.map((q) => (q / d) * 0.9); }
			if (i.mizi) { i.m -= dt / 0.3; if (i.m <= 0) znovu(i); continue; }
			i.m = Math.min(1, i.m + dt / 0.7);
			const [ex, ez] = pole(i.p[0], i.p[2]), u = zap ? i.druh * DRIFT * (med ? 1.25 : 1) : 0;
			for (let k = 0; k < 3; k++) { i.v[k] = i.v[k] * a + b * gauss(); i.p[k] += (i.v[k] * neklid + (k === 0 ? u * ex : k === 2 ? u * ez : 0)) * dt; }
			for (const [k, lo, hi] of [[0, -MEZ.x, MEZ.x], [1, MEZ.y0, MEZ.y1], [2, -MEZ.z, MEZ.z]]) { if (i.p[k] < lo) { i.p[k] = lo; i.v[k] = Math.abs(i.v[k]); } else if (i.p[k] > hi) { i.p[k] = hi; i.v[k] = -Math.abs(i.v[k]); } }
			// elektrody: iont opačného znaménka tam při zapnutém proudu dojde, jinak se jich ionty jen dotknou
			for (const [x, znak] of [[KATODA, 1], [ANODA, -1]]) {
				const dx = i.p[0] - x, dz = i.p[2], d = Math.hypot(dx, dz) || 1e-6;
				if (med && x === KATODA) {
					if (d > 0.9) continue; const [kde, od] = nejbliz(i.p); if (od > IONT) continue;
					if (zap && i.druh === znak) { i.mizi = true; P.kKatode++; usad(kde); break; }
					LZICKA.nor[kde].forEach((q, k) => { i.p[k] += q * (IONT - od); }); continue;
				}
				const mez = (med ? P.anoda : UHLIK) + IONT; if (d >= mez || (i.zAnody && i.m < 1)) continue;
				if (zap && i.druh === znak) { i.mizi = true; if (znak > 0) P.kKatode++; else { P.kAnode++; if (P.varianta === 'sul' && P.kAnode % 2 === 0) for (const k of [0, 1, 2]) P.bubliny.push({ p: [ANODA + (dx / d) * (UHLIK + 0.07), Math.min(2.2, i.p[1] + 0.14 * k), (dz / d) * (UHLIK + 0.07)], r: 0.06 + 0.012 * k }); } break; }
				i.p[0] += (dx / d) * (mez - d); i.p[2] += (dz / d) * (mez - d);
			}
			if (i.m >= 1) i.zAnody = false;
		}
		// ionty se neprolínají
		for (let i = 0; i < P.ionty.length; i++) for (let j = i + 1; j < P.ionty.length; j++) {
			const A = P.ionty[i], B = P.ionty[j]; if (A.mizi || B.mizi || (A.vazba != null && B.vazba != null)) continue;
			const d = A.p.map((q, k) => q - B.p[k]), l = Math.hypot(...d) || 1e-6, chybi = IONT * (A.m + B.m) - l; if (chybi <= 0) continue;
			const wa = A.vazba != null ? 0 : B.vazba != null ? 1 : 0.5; d.forEach((q, k) => { A.p[k] += (q / l) * chybi * wa; B.p[k] -= (q / l) * chybi * (1 - wa); });
		}
		for (const q of P.bubliny) q.p[1] += 1.3 * dt;
		P.bubliny = P.bubliny.filter((q) => q.p[1] < VANA.hladina);
		if (zap) P.elektrony += (P.varianta === 'voda' ? 0.14 : 0.9) * dt; // v čisté vodě jen velmi malý proud
	}
	let zbyva = 0;
	/** Posune děj o dt (sekundy) po stejných malých dílcích. zap = uzavřený obvod, neklid 0 až 1 = neuspořádaný pohyb. */
	P.krok = (dt, zap, neklid = 1) => { zbyva += Math.min(dt, 0.1); while (zbyva >= 1 / 60) { zbyva -= 1 / 60; if (!(zap && P.varianta === 'med' && P.hotovo)) krok(1 / 60, zap, neklid); } };
	P.dopredu = (cas, zap) => { for (let t = 0; t < cas; t += 0.1) P.krok(0.1, zap, 1); };
	return P;
}
