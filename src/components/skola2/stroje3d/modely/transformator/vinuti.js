// Tvar drátu: cívka navinutá kolem sloupku jádra i s přívody. Jen výpočty, bez three.js.
import { TAU } from '../../jadro/tvary.js';
export const X0 = 1.55, SL = 0.45, OKNO = 1.4, DRAT = 0.085, STOUPANI = 0.24; // střed sloupku, půlka jeho šířky, půlka výšky okna
export const PUL = SL + 0.04 + DRAT; // půlka závitu
const R = 0.15;

/** Zaoblí rohy lomené čáry. */
function zaobli(b, r) {
	const d = (p, q) => Math.hypot(...p.map((x, i) => x - q[i])), k = (p, q, t) => p.map((x, i) => x + (q[i] - x) * t);
	b = b.filter((p, i) => !i || d(p, b[i - 1]) > 1e-6);
	const ven = [b[0]];
	for (let i = 1; i < b.length - 1; i++) {
		const m = Math.min(r, d(b[i], b[i - 1]) / 2.01, d(b[i], b[i + 1]) / 2.01), p = k(b[i], b[i - 1], m / d(b[i], b[i - 1])), q = k(b[i], b[i + 1], m / d(b[i], b[i + 1]));
		for (let j = 0; j <= 6; j++) { const t = j / 6; ven.push(k(k(p, b[i], t), k(b[i], q, t), t)); }
	}
	ven.push(b[b.length - 1]);
	return ven;
}

/** Jedna otočka od vnější strany přes přední (z > 0) dozadu a zpět: [x, z, díl otočky 0 až 1]. */
const otocka = (() => {
	const q = PUL - R, b = [[PUL, 0]], roh = (cx, cz, u0) => { for (let i = 0; i <= 6; i++) { const u = u0 + ((TAU / 4) * i) / 6; b.push([cx + R * Math.cos(u), cz + R * Math.sin(u)]); } };
	roh(q, q, 0); roh(-q, q, TAU / 4); b.push([-PUL, 0]); roh(-q, -q, TAU / 2); roh(q, -q, 0.75 * TAU); b.push([PUL, 0]);
	const s = [0]; for (let i = 1; i < b.length; i++) s.push(s[i - 1] + Math.hypot(b[i][0] - b[i - 1][0], b[i][1] - b[i - 1][1]));
	return b.map(([x, z], i) => [x, z, s[i] / s[s.length - 1]]);
})();
const PULKA = otocka.findIndex(([x, z]) => x === -PUL && z === 0);

/**
 * strana −1 = primární cívka vlevo, +1 = sekundární vpravo. svorky = [výška začátku, výška konce].
 * Vrátí kusy drátu v pořadí od začátku do konce; predni = přední půlky závitů, které řez odkryje.
 */
export function civka(strana, zavitu, svorky) {
	const y0 = (zavitu * STOUPANI) / 2, zrc = (p) => [strana * p[0], p[1], p[2]], kraj = X0 + PUL, kusy = [];
	kusy.push({ body: zaobli([[2.98, svorky[0], -0.2], [2.6, svorky[0], -0.2], [2.6, y0, -0.2], [kraj, y0, -0.2], [kraj, y0, 0]], 0.18) });
	for (let k = 0; k < zavitu; k++) {
		const bod = ([x, z, t]) => [X0 + x, y0 - (k + t) * STOUPANI, z];
		kusy.push({ body: otocka.slice(0, PULKA + 1).map(bod), predni: true }, { body: otocka.slice(PULKA).map(bod), zadni: true });
	}
	kusy.push({ body: zaobli([[kraj, -y0, 0], [kraj, -y0, 0.2], [2.6, -y0, 0.2], [2.6, svorky[1], 0.2], [2.98, svorky[1], 0.2]], 0.18) });
	for (const q of kusy) q.body = q.body.map(zrc);
	return kusy;
}

/** Trubka podél bodů; na koncích rovné víčko (víčka v rovině z = 0 jsou plochy řezu). */
export function trubka(body, r = DRAT, m = 12) {
	const pos = [], nor = [], idx = [], n = body.length;
	const mn = (a, b) => a.map((x, i) => x - b[i]), jed = (a) => { const d = Math.hypot(...a); return a.map((x) => x / d); }, kr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sk = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
	let u = null;
	for (let i = 0; i < n; i++) {
		const t = jed(mn(body[Math.min(n - 1, i + 1)], body[Math.max(0, i - 1)]));
		u ??= Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
		u = jed(u.map((x, j) => x - t[j] * sk(u, t)));
		const v = kr(t, u);
		for (let j = 0; j < m; j++) { const c = Math.cos((j / m) * TAU), s = Math.sin((j / m) * TAU), q = u.map((x, l) => x * c + v[l] * s); nor.push(...q); pos.push(...body[i].map((x, l) => x + q[l] * r)); }
		if (i) for (let j = 0; j < m; j++) { const a = (i - 1) * m + j, b = (i - 1) * m + ((j + 1) % m); idx.push(a, b, a + m, b, b + m, a + m); }
	}
	return { pos, nor, idx };
}
export function slouc(g) {
	const pos = [], nor = [], idx = [];
	for (const x of g) { const z = pos.length / 3; for (const p of x.pos) pos.push(p); for (const p of x.nor) nor.push(p); for (const i of x.idx) idx.push(i + z); }
	return { pos, nor, idx };
}

/** Cesta s měřením délky: místo a směr ve vzdálenosti s. */
export function cesta(body) {
	const d = [0]; for (let i = 1; i < body.length; i++) d.push(d[i - 1] + Math.hypot(...body[i].map((x, j) => x - body[i - 1][j])));
	const delka = d[d.length - 1];
	return { delka, naMiste(s) {
		let a = 0, b = d.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (d[m] <= s) a = m; else b = m; }
		const p = body[a], q = body[b], l = d[b] - d[a] || 1, t = (s - d[a]) / l;
		return { misto: p.map((x, i) => x + (q[i] - x) * t), smer: p.map((x, i) => (q[i] - x) / l) };
	} };
}
