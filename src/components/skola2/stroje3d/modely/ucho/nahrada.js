// Náhradní obrázek bez WebGL: řez uchem se stejnými rozměry jako model (tvar.js).
import * as Z from './tvar.js';

const INK = '#2b2a26', m = 62, X = (x) => (400 + x * m).toFixed(1), Y = (y) => (225 - y * m).toFixed(1), b = (p) => p.map(([x, y]) => `${X(x)},${Y(y)}`).join(' ');
const cislo = (n, x, y) => `<circle cx="${X(x)}" cy="${Y(y)}" r="14" fill="#fff" stroke="${INK}" stroke-width="2.5"/><text x="${X(x)}" y="${(+Y(y) + 6.5).toFixed(1)}" text-anchor="middle" font-size="18" font-weight="bold" fill="${INK}">${n}</text>`;
const roura = (r, barva) => { const k = Z.krivka(r, 5), o = k.map((p, i) => { const a = k[Math.max(0, i - 1)], c = k[Math.min(k.length - 1, i + 1)], d = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; return [-(c[1] - a[1]) / d, (c[0] - a[0]) / d]; }); const konce = [k[0], k[k.length - 1]].map((q) => `<circle cx="${X(q[0])}" cy="${Y(q[1])}" r="${(q[3] * m).toFixed(1)}" fill="${barva}" stroke="${INK}" stroke-width="1.5"/>`).join(''); return `${konce}<polygon points="${b([...k.map((p, i) => [p[0] + o[i][0] * p[3], p[1] + o[i][1] * p[3]]), ...k.map((p, i) => [p[0] - o[i][0] * p[3], p[1] - o[i][1] * p[3]]).reverse()])}" fill="${barva}" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>`; };
const elipsa = ({ stred: [x, y], polomery: [a, c] }, barva) => `<ellipse cx="${X(x)}" cy="${Y(y)}" rx="${a * m}" ry="${c * m}" fill="${barva}" stroke="${INK}" stroke-width="1.5"/>`;
const pas = (od, a0, a1, barva, cara = '') => { const s = Array.from({ length: 161 }, (_, i) => od + ((Z.DELKA - od) * i) / 160); return `<polygon points="${b([...s.map((x) => Z.vTrubici(x, a1, 0)), ...s.map((x) => Z.vTrubici(x, a0, 0)).reverse()])}" fill="${barva}" ${cara}/>`; };

export function nahrada() {
	const okraj = (f, zn) => Array.from({ length: 41 }, (_, i) => Z.boltec(i / 40, f, zn));
	const boltec = [Z.TAU / 4, (3 * Z.TAU) / 4].map((f) => `<polygon points="${b([...okraj(f, false), ...okraj(f, true).reverse()])}" fill="#eeb79b" stroke="${INK}" stroke-width="2"/>`).join('');
	const stena = [1, -1].map((s) => `<polygon points="${b(Z.ZVUKOVOD.map(([x, r]) => [x, s * r]))}" fill="#e3a283" stroke="${INK}" stroke-width="2"/>`).join('');
	const blana = Array.from({ length: 21 }, (_, i) => -1 + i / 10).map((k) => [Z.bubinekX(Math.abs(k) * Z.BUBINEK.r), k * Z.BUBINEK.r]);
	const vlasy = Z.BUNKY.map((s) => { const a = Z.vTrubici(s, -0.4, 0), c = Z.vTrubici(s, 0.35, 0), r = 0.3 * Z.misto(s).r * m; return `<line x1="${X(a[0])}" y1="${Y(a[1])}" x2="${X(c[0])}" y2="${Y(c[1])}" stroke="#a61e4d" stroke-width="2"/><circle cx="${X(a[0])}" cy="${Y(a[1])}" r="${r.toFixed(1)}" fill="#f0719a"/>`; }).join('');
	const vzduch = [-5.6, -5.0, -4.4, -2.7, -2.1, -1.5].map((x) => { const h = x < -4 ? 1.1 : 0.6; return `<path d="M${X(x)} ${Y(h)} Q${X(x + 0.25)} ${Y(0)} ${X(x)} ${Y(-h)}" fill="none" stroke="#2f7fc1" stroke-width="4"/>`; }).join('');
	return `<svg viewBox="0 0 860 430" role="img" aria-label="Řez uchem: ušní boltec, zvukovod, bubínek, kladívko, kovadlinka, třmínek, pružné okénko, hlemýžď s kapalinou a vláskovými buňkami, sluchový nerv. Díly jsou očíslované.">`
		+ roura(Z.NERV.kmen, '#f5c542') + vzduch + boltec + stena + `<polyline points="${b(blana)}" fill="none" stroke="#7f90a3" stroke-width="6"/>`
		+ roura(Z.KLADIVKO.rukojet, '#f5e6bd') + elipsa(Z.KLADIVKO.hlava, '#f5e6bd') + roura(Z.KOVADLINKA.kratky, '#e3bf7c') + roura(Z.KOVADLINKA.dlouhy, '#e3bf7c') + elipsa(Z.KOVADLINKA.telo, '#e3bf7c')
		+ Z.TRMINEK.ramena.map((r) => roura(r, '#c98f4a')).join('') + roura(Z.TRMINEK.hlavicka, '#c98f4a')
		+ pas(0, -1.15, 1.15, '#9a8ad6', `stroke="${INK}" stroke-width="1.5"`) + pas(0, -1, 1, '#6cc0f2') + vlasy
		+ `<line x1="${X(2)}" y1="${Y(0.82)}" x2="${X(2)}" y2="${Y(0.08)}" stroke="#7d4fc4" stroke-width="8"/>`
		+ cislo(1, -4.1, 2.6) + cislo(2, -1.9, 1.0) + cislo(3, -0.35, -0.65) + cislo(4, 0.1, 2.15) + cislo(5, 1.15, 2.1) + cislo(6, 1.5, -0.1) + cislo(7, 2.05, 1.15) + cislo(8, 5.75, -1.6) + cislo(9, 3.35, -1.15) + cislo(10, 4.35, 0.95) + cislo(11, 6.65, 1.0)
		+ `<text x="${X(6.4)}" y="${Y(1.75)}" text-anchor="middle" font-size="22" font-weight="bold" fill="#b93c08">do mozku</text><text x="${X(-5.6)}" y="${Y(1.4)}" text-anchor="middle" font-size="22" font-weight="bold" fill="#1558b0">zvuk</text></svg>`;
}
