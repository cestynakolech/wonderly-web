// Náhradní obrázek bez WebGL: řez suchým článkem v obvodu a plochá baterie. Rozměry jsou z rozmery.js.
import * as Z from './rozmery.js';

const INK = '#2b2a26', text = (x, y, t, b = INK, v = 24) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" font-size="${v}" font-weight="bold" fill="${b}">${t}</text>`;
const cislo = (n, x, y) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="15" fill="#fff" stroke="${INK}" stroke-width="2.5"/><text x="${x.toFixed(1)}" y="${(y + 7).toFixed(1)}" text-anchor="middle" font-size="19" font-weight="bold" fill="${INK}">${n}</text>`;
const BARVY = { zinek: '#9fabb7', pasta: '#f3e7bd', oxid: '#80604e', izolace: '#5fa9dd', tycinka: '#33363b', cepicka: '#d8b24a' };

/** Řez článkem: body profilu převede funkce p na místo v obrázku. */
const rez = (p) => Object.entries(Z.CLANEK).map(([co, b]) => [1, -1].map((s) => `<polygon points="${b.map(([x, r]) => p(x, s * r)).join(' ')}" fill="${BARVY[co]}" stroke="${INK}" stroke-width="1.2"/>`).join('')).join('');
function obvod(o, X, Y) {
	const b = (a) => a.map(([x, y]) => `${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join(' '), [s0, s1] = o.spinac, c = Z.cesta(o.cesta);
	const kulicky = Array.from({ length: 11 }, (_, i) => c.misto(((i + 0.5) * c.delka) / 11).bod).map(([x, y]) => `<circle cx="${X(x).toFixed(1)}" cy="${Y(y).toFixed(1)}" r="7" fill="#1c6fe0"/>`).join('');
	const sipka = ([x, y, sx, sy]) => `<path d="M-24,0H8M4,-9L22,0L4,9Z" fill="#e8590c" stroke="#e8590c" stroke-width="5" transform="translate(${X(x).toFixed(1)} ${Y(y).toFixed(1)}) rotate(${(Math.atan2(-sy, sx) * 180) / Math.PI})"/>`;
	return `<polyline points="${b(o.cesta)}" fill="none" stroke="#d9773a" stroke-width="7" stroke-linejoin="round"/>${kulicky}`
		+ `<rect x="${X(s0 - 0.1).toFixed(1)}" y="${Y(o.y + 0.08).toFixed(1)}" width="${(X(s1 + 0.1) - X(s0 - 0.1)).toFixed(1)}" height="12" fill="#2f6fbd" stroke="${INK}" stroke-width="2"/>`
		+ `<circle cx="${X(o.zarovka).toFixed(1)}" cy="${Y(o.y + 0.5).toFixed(1)}" r="26" fill="#ffd43b" stroke="${INK}" stroke-width="3"/><rect x="${(X(o.zarovka) - 16).toFixed(1)}" y="${Y(o.y + 0.12).toFixed(1)}" width="32" height="16" fill="#4a5260"/>` + o.sipky.map(sipka).join('');
}
function clanek() {
	const m = 72, X = (x) => 430 + x * m, Y = (y) => 325 - y * m, p = (x, r) => `${X(x).toFixed(1)},${Y(r).toFixed(1)}`;
	return text(430, 34, 'Suchý článek v řezu: 1,5 V') + rez(p) + obvod(Z.OBVOD.clanek, X, Y) + text(430, 232, 'dohodnutý směr proudu', '#b93c08', 21)
		+ text(X(-1.95), Y(-0.45), '−', '#1558b0', 40) + text(X(2.05), Y(-0.45), '+', '#c92a2a', 40)
		+ cislo(1, X(-1.0), Y(0.95)) + cislo(2, X(0.1), Y(0.75)) + cislo(3, X(-0.4), Y(0.4)) + cislo(4, X(0.4), Y(0)) + cislo(5, X(1.08), Y(-0.55)) + cislo(6, X(1.75), Y(2.1));
}
function baterie() {
	const m = 66, X = (x) => 430 + x * m, Y = (y) => 760 - y * m, r = (x0, x1, y0, y1, b) => `<rect x="${X(x0).toFixed(1)}" y="${Y(y1).toFixed(1)}" width="${((x1 - x0) * m).toFixed(1)}" height="${((y1 - y0) * m).toFixed(1)}" fill="${b}" stroke="${INK}" stroke-width="1.5"/>`;
	const { x, dole, nahore, tl } = Z.OBAL, { minus, plus } = Z.VYVOD, V = Z.VRCH;
	return text(430, 462, 'Plochá baterie: 1,5 V + 1,5 V + 1,5 V = 4,5 V') + r(-x, x, dole, nahore, '#dbe7f6') + r(-x, x, dole, dole + tl, '#5b86c4') + r(-x, -x + tl, dole, nahore, '#5b86c4') + r(x - tl, x, dole, nahore, '#5b86c4')
		+ Z.STREDY.map((s) => rez((a, q) => `${X(s - q * Z.MERITKO).toFixed(1)},${Y(a * Z.MERITKO).toFixed(1)}`)).join('')
		+ Z.STREDY.slice(0, 2).map((s) => r(s - 0.18, s + 1.65 - Z.R, V, V + 0.08, '#c9d0d6') + r(s + 1.65 - Z.R - 0.07, s + 1.65 - Z.R, 0.2, V, '#c9d0d6')).join('')
		+ r(minus.x - 0.04, minus.x + 0.04, 0.2, minus.nahore, '#d8b24a') + r(plus.x - 0.18, plus.x + 0.18, V, V + 0.08, '#d8b24a') + r(plus.x - 0.04, plus.x + 0.04, V, plus.nahore, '#d8b24a')
		+ obvod(Z.OBVOD.baterie, X, Y) + text(X(-2.75), Y(1.55), '−', '#1558b0', 40) + text(X(2.25), Y(1.8), '+', '#c92a2a', 40)
		+ cislo(7, X(0), Y(-0.6)) + cislo(8, X(-1.1), Y(1.3)) + cislo(9, X(minus.x), Y(1.55)) + cislo(10, X(2.55), Y(-0.6)) + cislo(11, X(2.0), Y(3.2));
}
export const nahrada = () => `<svg viewBox="0 0 860 850" role="img" aria-label="Nahoře suchý článek v řezu zapojený v obvodu se žárovkou, dole plochá baterie ze tří článků zapojených za sebou. Díly jsou očíslované.">${clanek()}${baterie()}</svg>`;
