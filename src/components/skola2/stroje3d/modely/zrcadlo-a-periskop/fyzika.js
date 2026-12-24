// Zrcadlo a periskop: rozměry a chod paprsků ze zákona odrazu. Jen výpočty, bez three.js.
// Osa y míří nahoru, osa z k divákovi.

// ── rovinné zrcadlo: odrazná plocha je rovina x = 0, předmět je vlevo (x < 0) ──
export const DILEK = 0.8;                       // jeden dílek na podlaze
export const VZDALENOST = { od: 1, do: 4, start: 3 };
export const ZRCADLO = { z: 1.35, vyska: 2.75, ram: 0.09, tl: 0.07 }; // polovina šířky, výška skla i s rámem
export const MICEK = [0.06, 2.04, 0.6], BOTA = [0.2, 0.07, 0.17]; // body postavy, od kterých kreslíme paprsky (vůči jejím nohám)
export const OKO = { od: 1, do: 5, start: 2 };
/** Místo zornice pro polohu posuvníku k = 1 až 5: výš než postava, od místa daleko od zrcadla po místo blízko u něj. */
export const mistoOka = (k) => { const t = (k - 1) / 4; return [-2 + 1.1 * t, 2.4 + 0.2 * t, -1.7 + 1.3 * t]; };
export const bodPredmetu = (d, [x, y, z]) => [-d * DILEK + x, y, z];
/** Osová souměrnost podle roviny zrcadla. */
export const zrcadlove = ([x, y, z]) => [-x, y, z];
/** Kde se paprsek z bodu P odrazí do oka E: spojnice obrazu P' s okem protne zrcadlo. */
export function odrazDoOka(P, E) { const O = zrcadlove(P), t = O[0] / (O[0] - E[0]); return [0, O[1] + (E[1] - O[1]) * t, O[2] + (E[2] - O[2]) * t]; }

// ── zákon odrazu ──
export const odraz = (s, n) => { const k = 2 * s.reduce((a, x, i) => a + x * n[i], 0); return s.map((x, i) => x - k * n[i]); };

// ── periskop: vše v rovině z = 0 ──
export const HORNI = [0, 2.3], DOLNI = [0, -1.6];
export const TRUBICE = { w: 0.55, hrdlo: 0.95, tl: 0.07, z: 0.5 }; // vnitřní polovina šířky, konec vodorovného hrdla
export const PUL = 0.6;                          // polovina délky zrcadla
export const SKLON = { od: 35, do: 55, krok: 5, start: 45 };
export const HLADINA = 0.75;
export const ZORNICE = [1.5, -1.6], OKO_R = 0.27;
export const STROM = { x: -4.1, pata: 1.8, vrch: 2.8 };
const RAD = Math.PI / 180;
/** Zrcadlo se sklonem a (stupně od vodorovné roviny): směr plochy a kolmice na odraznou stranu. strana −1 = horní, 1 = dolní. */
export const plocha = (a, strana) => ({ smer: [Math.cos(a * RAD), -Math.sin(a * RAD)], n: [strana * Math.sin(a * RAD), strana * Math.cos(a * RAD)] });
export const usekZrcadla = ([x, y], a) => { const [c, s] = plocha(a, 1).smer; return [[x - c * PUL, y - s * PUL], [x + c * PUL, y + s * PUL]]; };

const { w, hrdlo: h } = TRUBICE, [, yh] = HORNI, [, yd] = DOLNI;
/** Vnitřní stěny trubice: světlo na nich skončí. */
export const STENY = [
	[[-h, yh + w], [w, yh + w]], [[w, yh + w], [w, yd + w]], [[w, yd + w], [h, yd + w]],
	[[-h, yh - w], [-w, yh - w]], [[-w, yh - w], [-w, yd - w]], [[-w, yd - w], [h, yd - w]],
];
/** Vzdálenost od P ve směru s k úsečce ab; Infinity = mine. */
function zasah(P, s, [a, b]) {
	const u = [b[0] - a[0], b[1] - a[1]], D = s[0] * u[1] - s[1] * u[0]; if (Math.abs(D) < 1e-12) return Infinity;
	const q = [a[0] - P[0], a[1] - P[1]], t = (q[0] * u[1] - q[1] * u[0]) / D, k = (q[0] * s[1] - q[1] * s[0]) / D;
	return t > 1e-6 && k >= 0 && k <= 1 ? t : Infinity;
}
/** Paprsek z bodu P: na zrcadlech se odráží podle zákona odrazu, na stěně nebo v oku končí. */
export function paprsek(P, smer, sklon) {
	const body = [P], odrazy = []; let s = smer, kde = P, konec = 'ven';
	for (let i = 0; i < 6; i++) {
		const cile = [['horni', usekZrcadla(HORNI, sklon), plocha(sklon, -1).n], ['dolni', usekZrcadla(DOLNI, 45), plocha(45, 1).n], ...STENY.map((u) => ['stena', u]),
			['oko', [[ZORNICE[0], ZORNICE[1] - 0.1], [ZORNICE[0], ZORNICE[1] + 0.1]]]].map(([co, u, n]) => ({ co, n, t: zasah(kde, s, u) })).sort((a, b) => a.t - b.t);
		const c = cile[0], mine = !Number.isFinite(c.t), t = mine ? 1.5 : c.t; kde = [kde[0] + s[0] * t, kde[1] + s[1] * t]; body.push(kde);
		if (mine) break;
		if (!c.n || s[0] * c.n[0] + s[1] * c.n[1] >= 0) { konec = c.n ? 'stena' : c.co; break; }
		odrazy.push({ co: c.co, bod: kde, dopad: s, n: c.n, odraz: odraz(s, c.n) }); s = odraz(s, c.n);
	}
	return { body, odrazy, konec };
}
/** Zornice souměrně podle dolního a potom podle horního zrcadla (45°): tam paprsky od stromu míří. */
const pres = (B, Z, n) => { const k = 2 * ((B[0] - Z[0]) * n[0] + (B[1] - Z[1]) * n[1]); return [B[0] - k * n[0], B[1] - k * n[1]]; };
export const CIL = pres(pres(ZORNICE, DOLNI, plocha(45, 1).n), HORNI, plocha(45, -1).n);
/** Tři paprsky od stromu: z vrcholu, ze středu (vodorovný) a od paty. */
export const paprskyStromu = (sklon) => [STROM.vrch, HORNI[1], STROM.pata].map((y) => { const P = [STROM.x, y], v = [CIL[0] - P[0], CIL[1] - P[1]], l = Math.hypot(...v); return paprsek(P, v.map((q) => q / l), sklon); });
export const uhel = (sklon) => 90 - sklon;       // úhel dopadu vodorovného paprsku na horní zrcadlo
