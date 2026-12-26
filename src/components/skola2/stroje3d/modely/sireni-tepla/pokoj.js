// Pokoj s topením: rozměry a výpočet děje (vzduch, lžička, koberec, paprsky). Bez three.js.
// Osy: x zleva doprava, y nahoru, z k divákovi. Teplota je v celém souboru od 0 (chladnější) do 1 (teplejší).
export const POKOJ = { x0: -3.4, x1: 3.4, y1: 4.2, z0: -1.6, z1: 1.6 };
export const OKNO = { y0: 2, y1: 3.3, z: 0.9 }; // v levé stěně
export const TOPENI = { x0: -3.36, x1: -3.1, y0: 0.25, y1: 1.5, z: 0.95 };
export const STUL = { x0: 1, x1: 2.6, y: 1.25, z0: 0.3, z1: 1.5 };
export const SKLENICE = { x: 1.65, z: 0.9, r: 0.42, y0: STUL.y, y1: 2.05, hladina: 1.9 };
export const KOBEREC = { x0: -1.8, x1: 0.5, z0: -1.2, z1: 1.2, y: 0.05 };
export const SLUNCE = { x: -5.6, y: 4.77, z: 0, r: 0.56 };

// ── vzduch: uzavřené smyčky u topení vzhůru, pod stropem doprava, dolů a po podlaze zpátky ──
export const SMYCKA = { x: 0.05, y: 2.1, a: 2.98, b: 1.88 };
const BODU = 240;
const mocni = (c) => Math.sign(c) * Math.sqrt(Math.abs(c)); // zaoblený obdélník |x|⁴ + |y|⁴ = 1
const BODY = Array.from({ length: BODU + 1 }, (_, i) => { const u = Math.PI - (i / BODU) * Math.PI * 2; return [mocni(Math.cos(u)) * SMYCKA.a, mocni(Math.sin(u)) * SMYCKA.b]; });
const DELKY = [0]; for (let i = 1; i <= BODU; i++) DELKY.push(DELKY[i - 1] + Math.hypot(BODY[i][0] - BODY[i - 1][0], BODY[i][1] - BODY[i - 1][1]));
export const OBVOD = DELKY[BODU];
/** Místo na smyčce velikosti r; draha 0 až 1 běží od topení nahoru a dokola. */
export function misto(r, draha) {
	const l = (((draha % 1) + 1) % 1) * OBVOD;
	let a = 0, b = BODU; while (b - a > 1) { const m = (a + b) >> 1; if (DELKY[m] <= l) a = m; else b = m; }
	const k = (l - DELKY[a]) / (DELKY[b] - DELKY[a] || 1);
	return [SMYCKA.x + r * (BODY[a][0] + (BODY[b][0] - BODY[a][0]) * k), SMYCKA.y + r * (BODY[a][1] + (BODY[b][1] - BODY[a][1]) * k)];
}
export const VZDUCHU = 130, RYCHLOST = 1.15, STENA = 0.12;

// ── lžička: vede teplo od konce v čaji k hornímu konci ──
export const LZICKA = { a: [SKLENICE.x - 0.14, 1.47], smer: [0.568, 0.823], delka: 1.55 };
export const UZLU = 32, VODIVOST = 0.09, ZTRATA = 0.07;
const DX = LZICKA.delka / (UZLU - 1), PONOR = (SKLENICE.hladina - LZICKA.a[1]) / LZICKA.smer[1];
export const vCaji = (i) => i * DX <= PONOR;
// částice kovu: tři sloupce, každá má své stálé místo a jen kolem něj kmitá
export const CASTICE = []; for (let j = 0; j < 19; j++) for (const q of [-1, 0, 1]) CASTICE.push({ l: 0.12 + j * 0.077, q: q * 0.06 });

// ── záření: rovnoběžné paprsky od Slunce oknem na koberec ──
const UHEL = Math.atan2(2.65, 2.75); // střed okna → střed světlé skvrny
export const SMER = [Math.cos(UHEL), -Math.sin(UHEL)];
export const PAPRSKY = [[0, 0], [0.27, 0.42], [0.27, -0.42], [-0.27, 0.42], [-0.27, -0.42]].map(([p, z]) => {
	const bod = [POKOJ.x0 - SMER[1] * p, 2.65 + SMER[0] * p], kSlunci = (bod[0] - SLUNCE.x) * SMER[0] + (bod[1] - SLUNCE.y) * SMER[1] - Math.sqrt(SLUNCE.r ** 2 - p * p - z * z), kZemi = (KOBEREC.y - bod[1]) / SMER[1];
	return { z, od: [bod[0] - SMER[0] * kSlunci, bod[1] - SMER[1] * kSlunci], delka: kSlunci + kZemi };
});
export const ROZTEC = 0.5, RYCHLOST_ZARENI = 1.7;
/** Kam na podlahu dopadne světlo okrajem okna ve výšce y. */
export const dopad = (y) => POKOJ.x0 + ((y - KOBEREC.y) * SMER[0]) / -SMER[1];

export function vytvorPokoj() {
	const p = { t: 0, vzduch: [], lzicka: new Float64Array(UZLU), koberec: 0, kmity: CASTICE.map((_, i) => i * 2.4), svetlo: 0, zbytek: 0 };
	const KROK = 0.01;
	function krok(dt) {
		p.t += dt; p.svetlo += dt * RYCHLOST_ZARENI;
		let prumer = 0; for (const v of p.vzduch) prumer += v.T; prumer /= p.vzduch.length;
		for (const v of p.vzduch) {
			v.draha = (v.draha + (dt * RYCHLOST * (0.35 + 0.65 * v.r)) / (v.r * OBVOD)) % 1;
			[v.x, v.y] = misto(v.r, v.draha);
			if (v.x < -2 && v.y < 2) v.T += (1 - v.T) * 1.1 * dt; // u topení se ohřívá
			else if (v.y > 3.3 || v.x > 2) v.T += (STENA - v.T) * 0.2 * dt; // o strop a stěnu se ochlazuje
			v.T += (prumer - v.T) * 0.05 * dt; // mísí se s okolním vzduchem
		}
		const u = p.lzicka, n = Float64Array.from(u);
		for (let i = 0; i < UZLU; i++) {
			if (vCaji(i)) { u[i] = 1; continue; }
			const vlevo = n[i - 1], vpravo = i < UZLU - 1 ? n[i + 1] : n[i];
			u[i] = n[i] + dt * ((VODIVOST * (vlevo - 2 * n[i] + vpravo)) / (DX * DX) - ZTRATA * n[i]);
		}
		CASTICE.forEach((c, i) => { p.kmity[i] += dt * (9 + 8 * p.teplotaLzicky(c.l)); });
		p.koberec += ((1 - p.koberec) / 9) * dt;
	}
	p.teplotaLzicky = (l) => { const i = Math.min(UZLU - 1, Math.max(0, l / DX)), a = Math.floor(i), b = Math.min(UZLU - 1, a + 1); return p.lzicka[a] + (p.lzicka[b] - p.lzicka[a]) * (i - a); };
	/** Posune děj o dt sekund. */
	p.jed = (dt) => { p.zbytek += dt; while (p.zbytek >= KROK) { krok(KROK); p.zbytek -= KROK; } };
	/** Začátek: studený pokoj, nebo pokoj, ve kterém už topení chvíli topí. */
	p.zacni = (predem = 0) => {
		p.vzduch = Array.from({ length: VZDUCHU }, (_, i) => {
			const a = (i * 0.61803) % 1, b = (i * 0.75488 + 0.3) % 1, r = Math.sqrt(0.03 + 0.97 * ((i + 0.5) / VZDUCHU));
			// před stolem a skrz něj vzduch neteče: vpředu jsou jen velké smyčky kolem celého pokoje
			const v = { r, draha: a, z: r > 0.9 ? -1.4 + 2.8 * b : -1.4 + 1.5 * b, T: 0.1 }; [v.x, v.y] = misto(v.r, v.draha); return v;
		});
		p.t = p.svetlo = p.zbytek = 0;
		for (let c = 0; c < predem; c += KROK) krok(KROK);
		p.lzicka.fill(0); p.lzicka.forEach((_, i) => { if (vCaji(i)) p.lzicka[i] = 1; });
		p.koberec = 0;
	};
	p.zacni();
	return p;
}
