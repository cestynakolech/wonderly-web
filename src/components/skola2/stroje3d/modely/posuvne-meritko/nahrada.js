// Náhradní obrázek bez WebGL: posuvné měřítko svírá měděnou trubku. 1 cm = 74 px.
import { DELKA, STUPNICE, TRUBKA, posun, xDilku } from './vypocet.js';
const INK = '#2b2a26', Q = 74, R = TRUBKA.prumer, r = posun(R), X = (x) => +(78 + x * Q).toFixed(1), Y = (y) => +(285 - y * Q).toFixed(1);
const text = (x, y, s, v = 25, kde = 'middle', b = INK) => `<text x="${x}" y="${y}" text-anchor="${kde}" font-size="${v}" font-weight="bold" fill="${b}">${s}</text>`;
const kus = (body, b, w = 3) => `<path d="M${body.map(([x, y]) => `${X(x)},${Y(y)}`).join('L')}z" fill="${b}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"/>`;
const obdelnik = (x0, x1, y0, y1, b, w) => kus([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], b, w);
const cara = (x0, y0, x1, y1, w = 2, b = INK) => `<path d="M${x0},${y0}L${x1},${y1}" stroke="${b}" stroke-width="${w}"/>`;

export function nahrada() {
	const modra = '#a5d8ff', ocel = '#aab7c4', mala = '#63d2c4';
	let s = obdelnik(r + 2.65, DELKA + r, 0.16, 0.34, '#f2c230', 2) + kus([[-0.9, 1.6], [-0.9, 1.95], [0, 1.95], [0, 3.1], [0.12, 3.1], [0.4, 2.3], [0.4, 1.6]], mala) + kus([[-0.9, 0], [-0.9, -1.5], [-0.25, -2.4], [0, -2.4], [0, 0]], ocel);
	s += obdelnik(-0.9, DELKA, 0, 1.6, '#fdfcf7');
	for (let t = STUPNICE.od; t <= STUPNICE.do; t++) { const x = X(xDilku(t)); s += cara(x, Y(0.35), x, Y(t % 10 ? (t % 5 ? 0.6 : 0.7) : 0.82), t % 10 ? 1.5 : 3); if (t % 10 === 0) s += text(x, Y(0.98), t, 26); }
	const p = (b) => b.map(([x, y]) => [x + r, y]);
	s += kus(p([[0, 1.62], [-0.4, 1.62], [-0.4, 2.3], [-0.12, 3.1], [0, 3.1], [0, 1.95], [0.9, 1.95], [0.9, 1.62]]), mala) + kus(p([[0, 0], [0, -2.4], [0.25, -2.4], [0.9, -1.5], [0.9, 0]]), ocel);
	s += obdelnik(r, r + 2.65, -0.45, 0.35, modra) + obdelnik(r + 2.35, r + 2.65, 0.35, 1.6, modra) + obdelnik(r + 0.5, r + 2.65, 1.6, 1.85, modra);
	const x = X(xDilku(R)); s += cara(x, Y(-0.05), x, Y(0.35), 5, '#c92a2a');
	const S = [X(r / 2), Y(-1.3)], o = (q, b) => `<circle cx="${S[0]}" cy="${S[1]}" r="${q * Q}" fill="${b}" stroke="${INK}" stroke-width="2"/>`;
	s += o(r / 2, '#d9773b') + o(r / 2 - posun(TRUBKA.stena), '#eef6fc');
	s += text(X(2.45), Y(2.75), 'malé čelisti', 25, 'start') + text(X(3.35), Y(-1.35), 'velké čelisti', 25, 'start') + text(S[0], S[1] + 8, 'trubka', 25) + text(672, Y(0.62), 'hloubkoměr', 24) + text(X(3.35), Y(-0.85), 'ryska', 25, 'start', '#a61e1e') + cara(X(3.3), Y(-0.75), x, Y(-0.08), 2, '#a61e1e') + text(X(0.45), Y(0.98), 'mm', 24);
	return `<svg viewBox="0 0 750 490" role="img" aria-label="Posuvné měřítko svírá velkými čelistmi měděnou trubku. Ryska ukazuje na stupnici 22 mm.">${s}${text(375, 38, `Průměr trubky je ${R} mm.`, 27)}</svg>`;
}
