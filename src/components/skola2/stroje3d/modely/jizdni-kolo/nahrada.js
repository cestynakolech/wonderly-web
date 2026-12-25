// Náhradní obrázky bez WebGL. Rozměry a pohyb jsou z mechanika.js, stejné jako ve 3D modelu.
import * as F from './mechanika.js';
const { K, R, J } = F, OBR = '#2b2a26';

function papir(px, m, zem) {
	const X = (x) => +(px + x * m).toFixed(1), Y = (y) => +(zem - y * m).toFixed(1), b = (p) => `${X(p[0])},${Y(p[1])}`;
	const cara = (body, barva, w, navic = '') => `<polyline points="${body.map(b).join(' ')}" fill="none" stroke="${barva}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${navic}/>`;
	const kruh = (p, r, vypln, barva = OBR, w = 2) => `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="${(r * m).toFixed(1)}" fill="${vypln}" stroke="${barva}" stroke-width="${w}"/>`;
	const sipka = (a, c, barva, w = 5) => { const d = Math.hypot(c[0] - a[0], c[1] - a[1]), [u, v] = [(c[0] - a[0]) / d, (c[1] - a[1]) / d], h = (w * 2.6) / m, q = [c[0] - u * h, c[1] - v * h], s = (w * 1.6) / m; return cara([a, q], barva, w) + `<polygon points="${b(c)} ${b([q[0] - v * s, q[1] + u * s])} ${b([q[0] + v * s, q[1] - u * s])}" fill="${barva}"/>`; };
	const text = (p, t, barva = OBR, vel = 19) => `<text x="${X(p[0])}" y="${Y(p[1])}" text-anchor="middle" font-size="${vel}" font-weight="bold" fill="${barva}">${t}</text>`;
	const cislo = (n, p) => `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="13" fill="#fff" stroke="${OBR}" stroke-width="2"/><text x="${X(p[0])}" y="${Y(p[1]) + 6}" text-anchor="middle" font-size="17" font-weight="bold" fill="${OBR}">${n}</text>`;
	return { X, Y, cara, kruh, sipka, text, cislo };
}
/** Kolo (a jezdec) v poloze [x, y] po ujeté vzdálenosti d. */
function kresli(p, x, y, d, jezdec) {
	const po = (q) => [q[0] + x, q[1] + y], modra = '#1c7ed6', kov = '#868e96'; let s = '';
	for (const [i, o] of [K.zadni, K.predni].entries()) { s += p.kruh(po(o), R - K.pneu / 2, 'none', '#343a40', 7) + p.kruh(po(o), K.rafek - 0.01, 'none', kov, 2.5); for (let k = 0; k < 9; k++) { const u = (k * F.TAU) / 9 + (i && y ? 0 : F.otoceni(d).kolo); s += p.cara([po(o), po([o[0] + K.rafek * Math.cos(u), o[1] + K.rafek * Math.sin(u)])], '#adb5bd', 1.3); } }
	const noha = (st, b) => { const n = F.noha(d, st); return p.cara([n.kycel, n.koleno, n.kotnik].map(po), b, 13) + p.cara([n.kotnik, [n.pedal[0] + 0.1, n.pedal[1] + 0.03]].map(po), '#343a40', 9); };
	if (jezdec) s += noha(-1, '#5f7389');
	s += p.cara([F.STRED, K.zadni, K.sedlovka, F.STRED, K.hlavaDole, K.hlavaNahore, K.sedlovka].map(po), modra, 6) + p.cara([K.hlavaNahore, K.hlavaDole, K.predni].map(po), modra, 6) + p.cara([K.sedlovka, [-0.245, 0.82]].map(po), kov, 5) + p.cara([K.hlavaNahore, [0.33, 0.84], [J.ruka[0], J.ruka[1] - 0.01]].map(po), kov, 5) + p.cara([[-0.34, 0.835], [-0.13, 0.825]].map(po), OBR, 9);
	const retez = []; for (let k = 0; k <= K.clanku; k++) retez.push(po(F.bodRetezu(k * K.clanek)));
	s += p.kruh(po(F.STRED), F.r1, '#ced4da', OBR, 1.5) + p.kruh(po(K.zadni), F.r2, '#ced4da', OBR, 1.5) + p.cara(retez, OBR, 3, 'stroke-dasharray="4 2"') + p.cara([F.pedal(d, 1), F.STRED, F.pedal(d, -1)].map(po), '#495057', 5);
	if (jezdec) s += noha(1, '#34495e') + p.cara([[J.kycel[0], J.kycel[1]], [J.rameno[0], J.rameno[1]]].map(po), '#e03131', 24) + p.cara([J.rameno, F.kloub(J.rameno, J.ruka, J.paze, J.predlokti, [0, -1, 0]), J.ruka].map(po), '#e03131', 9) + p.kruh(po(J.hlava), 0.1, '#f1c9a5') + `<path d="M${p.X(J.hlava[0] + x - 0.12)},${p.Y(J.hlava[1] + y + 0.02)} a${(0.12 * p.m).toFixed(1)},${(0.12 * p.m).toFixed(1)} 0 0 1 ${(0.24 * p.m).toFixed(1)},0 z" fill="#fcc419" stroke="${OBR}" stroke-width="2"/>`;
	else for (const st of [1, -1]) { const q = F.pedal(d, st); s += p.cara([[q[0] - 0.045, q[1]], [q[0] + 0.045, q[1]]].map(po), '#f59f00', 8); }
	return s;
}
const list = (px, m, zem) => ({ ...papir(px, m, zem), m });
const svg = (v, popis, obsah) => `<svg viewBox="0 0 860 ${v}" role="img" aria-label="${popis} Díly jsou očíslované.">${obsah}</svg>`;
const krivka = (kam) => { const b = []; for (let i = 0; i <= 60; i++) b.push(kam(i / 60)); return b; };
const zem = (p, x0, x1) => p.cara([[x0, -0.012], [x1, -0.012]], '#868e96', 7);
const strom = (p, x) => p.cara([[x, 0], [x, 0.95]], '#8d6748', 11) + p.kruh([x, 1.25], 0.36, '#8ccf8e', '#4f8a52');
const ventil = (x, d) => { const b = F.bodKola(d, K.ventilek); return [x + K.zadni[0] + b[0], K.zadni[1] + b[1]]; };

function vztah() {
	const a = list(215, 104, 262), b = list(645, 104, 262), modra = '#1864ab', oranz = '#d9480f', zel = '#2b8a3e';
	const leva = zem(a, -1.9, 1.9) + strom(a, F.STROM - 1) + a.cara([[-1 + J.bod[0], J.bod[1]], [1 + J.bod[0], J.bod[1]]], modra, 4) + kresli(a, 1, 0, 2, true) + a.cara(krivka((t) => ventil(-1 + 2 * t, 2 * t)), oranz, 4) + a.text([0, 1.85], 'Vůči silnici: jezdec v pohybu', OBR, 21) + a.text([0.42, 1.52], 's = 2 m', modra);
	const prava = zem(b, -1.9, 1.9) + strom(b, F.STROM - 2 + 0.2) + b.sipka([F.STROM - 1.8 - 0.42, 1.25], [F.STROM - 1.8 - 0.8, 1.25], zel) + kresli(b, 0, 0, 2, true) + b.cara(krivka((t) => ventil(0, 2 * t)), oranz, 4) + b.text([0, 1.85], 'Vůči kolu: jezdec v klidu', OBR, 21) + b.cislo(1, [-0.1, 1.08]) + b.cislo(2, [0.13, 0.56]) + b.cislo(3, [F.STROM - 1.8, 1.32]) + b.cislo(4, [1.2, 0.02]);
	return svg(300, 'Stejná jízda ve dvou pohledech. Vůči silnici je jezdec v pohybu, trajektorie jeho hlavy je úsečka a trajektorie ventilku křivka. Vůči kolu je jezdec v klidu, pohybuje se strom. Vůči rámu kola ventilek opisuje kružnici.', leva + prava);
}
function pohyby() {
	const a = list(215, 104, 240), b = list(660, 150, 262), oranz = '#d9480f', zel = '#2b8a3e', zl = '#e6a700';
	const leva = zem(a, -1.9, 1.9) + kresli(a, 1, 0, 2, true) + a.cara(krivka((t) => ventil(-1 + 2 * t, 2 * t)), oranz, 4) + [K.sedlovka, K.hlavaNahore].map((q) => a.sipka([q[0] + 1, q[1]], [q[0] + 1.42, q[1]], zel)).join('') + a.text([0, 1.75], 'Jede: rám se posouvá, kolo se valí', OBR, 20) + a.cislo(5, [-1.2, 0.02]);
	const kr = (r, c) => b.kruh([K.zadni[0], K.zadni[1] + K.zdvih], r, 'none', c, 4), po = (q) => [q[0], q[1] + K.zdvih];
	const stoj = b.cara([[-0.75, 0], [0.75, 0]], '#868e96', 9) + [K.zadni, K.predni].map((o) => b.cara([[o[0], 0], po(o)], '#868e96', 7)).join('');
	const prava = kresli(b, 0, K.zdvih, 2, false) + stoj + kr(K.ventilek, oranz) + kr(K.odrazka, zl) + b.text([0, 1.6], 'Na stojanu: zadní kolo se otáčí', OBR, 20) + b.cislo(1, po([0.13, 0.47])) + b.cislo(2, po([0.5, 0.56])) + b.cislo(3, po([-0.081, 0.275])) + a.cislo(4, [0.89, 1.08]) + b.cislo(6, [0.15, 0.0]);
	return svg(290, 'Kolo jede po silnici: body rámu se posouvají stejně, ventilek opisuje křivku. Kolo na stojanu: body zadního kola opisují kružnice, bod dál od osy větší.', leva + prava);
}
function latky() {
	const p = list(430, 290, 330), po = (q) => [q[0], q[1]], v = K.rafek + 0.03;
	return svg(360, 'Jízdní kolo z oceli, gumy, plastu a vzduchu.', kresli(p, 0, 0, 0.35, false) + [K.zadni, K.predni].map((o) => p.kruh(o, v, 'none', '#4dabf7', 2.5)).join('')
		+ p.cislo(1, [0.14, 0.47]) + p.cislo(2, [0.5, 0.45]) + p.cislo(3, po(F.STRED)) + p.cislo(4, [K.predni[0] + R - 0.01, R]) + p.cislo(5, [K.zadni[0] - v, R]) + p.cislo(6, [-0.24, 0.9])
		+ p.text([0.12, 0.78], 'ocel', '#1864ab', 21) + p.text([1.02, 0.4], 'guma', OBR, 21) + p.text([-1.06, 0.4], 'vzduch', '#1864ab', 21) + p.text([-0.42, 0.95], 'plast', '#a85d00', 21));
}
export const nahrada = (n) => ({ vztah, pohyby, latky })[n]();
