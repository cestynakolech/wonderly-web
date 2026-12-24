// Lom ve skle a optické vlákno: zákon lomu, tvar vlákna a cesta paprsku. Jen výpočty, bez three.js.
// Vše se děje v rovině z = 0: osa vlákna v ní leží celá, proto z ní paprsek nikdy nevyjde.
export const N = 1.5;                        // index lomu skla (výklad: 1,5 až 1,9), vzduch 1
export const RAD = Math.PI / 180;
export const MEZNI = Math.asin(1 / N) / RAD; // 41,8°, dětem „asi 42°“
export const C_VZDUCH = 2.4, C_SKLO = C_VZDUCH / N; // rychlost značek v modelu, poměr jako 300 000 : 200 000

// ── jedno rozhraní ──
export const SKLO_R = 2, ZDROJ = 2.5, KONEC = 3; // poloměr půlválce, vzdálenost svítilny a konce paprsku od místa dopadu
export const ALFA_MAX = 80;
/** Posuvník má celé stupně. 42 u cesty ze skla ven znamená přesně mezní úhel (zaokrouhleně 42°). */
export const uhelDopadu = (dilky, ven) => (ven && Math.round(dilky) === 42 ? MEZNI : dilky);
/** Úhel lomu ve stupních podle zákona lomu; null = úplný odraz. */
export function lom(alfa, n1, n2) {
	const s = (n1 / n2) * Math.sin(alfa * RAD);
	return s > 1 + 1e-12 ? null : Math.asin(Math.min(1, s)) / RAD;
}
/** Paprsek na rovném rozhraní y = 0, dopadá zleva do bodu 0. ven = ze skla (dole) do vzduchu (nahoře). Úsek = [odkud, kam, ve skle]. */
export function rozhrani(dilky, ven) {
	const alfa = uhelDopadu(dilky, ven), beta = ven ? lom(alfa, N, 1) : lom(alfa, 1, N), s = ven ? -1 : 1; // s = odkud světlo jde (nahoře 1)
	const od = [-Math.sin(alfa * RAD), s * Math.cos(alfa * RAD)], u = (beta ?? alfa) * RAD, dal = [Math.sin(u), (beta === null ? s : -s) * Math.cos(u)];
	if (Math.abs(dal[1]) < 1e-9) dal[1] = 0; // mezní úhel: přesně podél rozhraní
	const krat = (d, r) => [d[0] * r, d[1] * r];
	// kulatou stěnou prochází paprsek po poloměru, tedy kolmo: směr se tam nemění
	const dopad = ven ? [[krat(od, ZDROJ), krat(od, SKLO_R), false], [krat(od, SKLO_R), [0, 0], true]] : [[krat(od, ZDROJ), [0, 0], false]];
	const odchod = dal[1] < 0 ? [[[0, 0], krat(dal, SKLO_R), true], [krat(dal, SKLO_R), krat(dal, KONEC), false]] : [[[0, 0], krat(dal, KONEC), false]];
	return { alfa, beta, od, dal, dopad, odchod, stav: alfa === 0 ? 'kolmo' : beta === null ? 'odraz' : ven && alfa === MEZNI ? 'mezni' : ven ? 'od' : 'ke' };
}

// ── vlákno: rovný kousek, oblouk, rovný kousek; délka osy se ohýbáním nemění ──
export const A = 0.3, OBLOUK = 7.6, NOHA = 0.8, DELKA = OBLOUK + 2 * NOHA, OHYB_MAX = 180;
export const VSTUP = -40; // úhel dopadu na čelo vlákna; záporný = svítilna je na vnější straně oblouku
export const VEN = 0.8;   // délka paprsku ve vzduchu před vláknem a za ním
/** Bod osy a směr v délce s (0 až DELKA); ohyb ve stupních, vrchol oblouku je v počátku. */
export function osa(s, ohyb) {
	const f = ohyb * RAD, t = s - DELKA / 2, k = f < 1e-3 ? 0 : f / OBLOUK, q = Math.max(-OBLOUK / 2, Math.min(OBLOUK / 2, t)), u = q * k, zb = t - q;
	const smer = [Math.cos(u), -Math.sin(u)], b = k ? [Math.sin(u) / k, (Math.cos(u) - 1) / k] : [q, 0];
	return { bod: [b[0] + smer[0] * zb, b[1] + smer[1] * zb], smer, ven: [-smer[1], smer[0]] }; // ven = vnější strana oblouku
}
const skal = (a, b) => a[0] * b[0] + a[1] * b[1], posun = (p, d, t) => [p[0] + d[0] * t, p[1] + d[1] * t], uhelZ = (c) => Math.acos(Math.min(1, c)) / RAD;
/** Směr po lomu: n = normála proti paprsku, e = n1 : n2; null = úplný odraz. */
function lomSmer(d, n, e) {
	const c = -skal(d, n), k = 1 - e * e * (1 - c * c);
	return k < 0 ? null : posun([d[0] * e, d[1] * e], n, e * c - Math.sqrt(k));
}
/** Celá cesta vláknem. body = lomená čára ve skle, odrazy = [{ bod, uhel, normala }], úhly ve stupních od kolmice. */
export function vlakno(ohyb, vstup = VSTUP) {
	const f = ohyb * RAD, zac = osa(0, ohyb), kon = osa(DELKA, ohyb), R = f < 1e-3 ? Infinity : OBLOUK / f, stred = [0, -R];
	const c = Math.cos(vstup * RAD), s = Math.sin(vstup * RAD), dVstup = [zac.smer[0] * c + zac.ven[0] * s, zac.smer[1] * c + zac.ven[1] * s];
	let d = lomSmer(dVstup, [-zac.smer[0], -zac.smer[1]], 1 / N), p = zac.bod, usek = 0;
	const body = [p], odrazy = [], hranice = [osa(NOHA, ohyb), osa(NOHA + OBLOUK, ohyb), kon];
	const cesta = { zacatek: posun(p, dVstup, -VEN), smerVstupu: dVstup, vstup, lomVstup: uhelZ(skal(d, zac.smer)), body, odrazy };
	for (let i = 0; i < 400; i++) {
		const h = hranice[usek], dn = skal(d, h.smer), tk = dn > 1e-12 ? skal([h.bod[0] - p[0], h.bod[1] - p[1]], h.smer) / dn : Infinity; // konec úseku je rovina kolmá k ose
		let t = Infinity, n = null;
		if (usek === 1 && R < Infinity) {
			const q = [p[0] - stred[0], p[1] - stred[1]], b = skal(q, d), qq = skal(q, q);
			for (const [r, z] of [[R + A, -1], [R - A, 1]]) { // vnější a vnitřní stěna; normála míří dovnitř skla
				const D = b * b - qq + r * r; if (D < 0) continue;
				const x = z < 0 ? -b + Math.sqrt(D) : -b - Math.sqrt(D);
				if (x > 1e-7 && x < t) { t = x; const m = posun(q, d, x); n = [(z * m[0]) / r, (z * m[1]) / r]; }
			}
		} else {
			const o = usek === 2 ? kon : zac, w = skal([p[0] - o.bod[0], p[1] - o.bod[1]], o.ven), dw = skal(d, o.ven);
			if (Math.abs(dw) > 1e-12) { const x = ((dw > 0 ? A : -A) - w) / dw; if (x > 1e-7) { t = x; n = dw > 0 ? [-o.ven[0], -o.ven[1]] : o.ven; } }
		}
		if (tk <= t) {
			p = posun(p, d, tk);
			if (usek < 2) { usek++; continue; }
			body.push(p);
			const ven = lomSmer(d, [-kon.smer[0], -kon.smer[1]], N);
			return { ...cesta, vystup: ven && { uvnitr: uhelZ(skal(d, kon.smer)), venku: uhelZ(skal(ven, kon.smer)), smer: ven, konec: posun(p, ven, VEN) } };
		}
		p = posun(p, d, t); body.push(p);
		const uhel = uhelZ(-skal(d, n));
		odrazy.push({ bod: p, uhel, normala: n });
		if (uhel <= MEZNI) return { ...cesta, vystup: null }; // světlo by uniklo; v modelu nenastane (testy/fyzika.mjs)
		d = posun(d, n, -2 * skal(d, n));
	}
	throw new Error('paprsek nedošel na konec');
}
export const nejmensi = (v) => v.odrazy.reduce((a, b) => (b.uhel < a.uhel ? b : a));
/** Místo pro popisek pod koncem vlákna: níž než čelo i vycházející paprsek. */
export const podKoncem = (v) => { const [x, y] = v.vystup.konec, c = v.body.at(-1); return [(x + c[0]) / 2 + 0.2, Math.min(y - 0.4, c[1] - A - 0.65)]; };
