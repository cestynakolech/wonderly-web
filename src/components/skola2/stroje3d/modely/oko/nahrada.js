// Náhradní obrázek bez WebGL: řez okem a obě vady s brýlemi, nebo kousek sítnice. Paprsky jsou z optika.js, rozměry z tvar.js.
import * as O from './optika.js';
import * as T from './tvar.js';
import { svgPredmet } from './predmet.js';

const INK = '#2b2a26', f = (x) => x.toFixed(1);
const text = (x, y, t, v = 24, b = INK) => `<text x="${f(x)}" y="${f(y)}" text-anchor="middle" font-size="${v}" font-weight="bold" fill="${b}">${t}</text>`;
const cislo = (n, x, y, na) => (na ? `<line x1="${f(x)}" y1="${f(y)}" x2="${f(na[0])}" y2="${f(na[1])}" stroke="${INK}" stroke-width="2"/>` : '') + `<circle cx="${f(x)}" cy="${f(y)}" r="16" fill="#fff" stroke="${INK}" stroke-width="2.5"/>${text(x, y + 7, n, 20)}`;

/** Řez okem s paprsky. px, py = kde leží střed oka, m = měřítko. */
function oko(px, py, m, vada, predmet, maBryle) {
	const X = (x) => px + x * m, Y = (y) => py - y * m, b = (a) => a.map(([x, y]) => `${f(X(x))},${f(Y(y))}`).join(' '), zrc = (a) => [...a, ...a.map(([x, r]) => [x, -r]).reverse()];
	const cast = (id, barva, kryti = 1) => { const [v, u] = T.PROFIL[id]; return [1, -1].map((s) => `<polygon points="${b([...v, ...[...u].reverse()].map(([x, r]) => [x, s * r]))}" fill="${barva}" fill-opacity="${kryti}"/>`).join(''); };
	const c = O.chod(predmet, O.cocka(vada, predmet), maBryle ? O.BRYLE[vada] : 0), t = O.tloustka(O.cocka(vada, predmet)), v = T.vyskaCocky(t), [nx, ny] = T.NERV.smer, { od, ke, r } = T.NERV;
	let s = `<polygon points="${b([[nx * od - ny * r, ny * od + nx * r], [nx * ke - ny * r, ny * ke + nx * r], [nx * ke + ny * r, ny * ke - nx * r], [nx * od + ny * r, ny * od - nx * r]])}" fill="#f48fb1"/>`
		+ `<circle cx="${f(X(0))}" cy="${f(Y(0))}" r="${f(O.R.sitniceIn * m)}" fill="#eefaf4"/>` + cast('stena', '#cfd4d9') + cast('sitnice', '#a78bda') + cast('rohovka', '#74c0fc') + cast('komora', '#d0ebff') + cast('duhovka', '#a9713f')
		+ `<ellipse cx="${f(X(O.X.cocka))}" cy="${f(Y(0))}" rx="${f(t * m)}" ry="${f(v * m)}" fill="#74c0fc" stroke="#1864ab" stroke-width="2"/>`;
	for (const p of c.paprsky) {
		const barva = p.s > 0 ? '#e8590c' : '#1971c2', [xs, ys] = p.body[4];
		s += `<polyline points="${b(p.body)}" fill="none" stroke="${barva}" stroke-width="2.5"/>`;
		if (c.ohnisko > O.X.sitnice + 0.05) s += `<line x1="${f(X(xs))}" y1="${f(Y(ys))}" x2="${f(X(c.ohnisko))}" y2="${f(Y(ys + p.u * (c.ohnisko - xs)))}" stroke="${barva}" stroke-width="2" stroke-dasharray="6 5"/>`;
	}
	if (maBryle) { const V = T.BRYLE_VYSKA, [k, o] = vada === 'daleko' ? [0.2, 0.05] : [0.04, 0.19], B = O.X.bryle; s += `<path d="M${f(X(B - o))},${f(Y(V))}Q${f(X(B - 2 * k + o))},${f(Y(0))} ${f(X(B - o))},${f(Y(-V))}H${f(X(B + o))}Q${f(X(B + 2 * k - o))},${f(Y(0))} ${f(X(B + o))},${f(Y(V))}Z" fill="#a5d8ff" fill-opacity="0.8" stroke="${INK}" stroke-width="2.5"/>`; }
	const { x, h } = O.PREDMET[predmet];
	return s + svgPredmet(predmet, X(x), Y(0), m) + svgPredmet(predmet, X(c.ohnisko), Y(0), (m * Math.abs(c.vyskaObrazu)) / h, Math.sign(c.vyskaObrazu));
}
function obrazOka() {
	const m = 74, px = 640, py = 215, X = (x) => px + x * m, Y = (y) => py - y * m, bod = (x, y) => [X(x), Y(y)];
	return text(430, 32, 'Zdravé oko: obraz je na sítnici, zmenšený a převrácený') + oko(px, py, m, 'zdrave', 'strom', false)
		+ cislo(1, ...bod(-2.9, 1.25), bod(-2.1, 0.45)) + cislo(2, ...bod(-2.3, 1.75), bod(-1.75, 0.45)) + cislo(3, ...bod(-1.55, 2.1), bod(-1.5, 0.7)) + cislo(4, ...bod(-1.9, -1.7), bod(-1.05, -0.5)) + cislo(5, ...bod(0.1, 1.05)) + cislo(6, ...bod(0.4, -1.25), bod(0.75, -1.5)) + cislo(7, ...bod(1.9, 1.55), bod(1.35, 1.25)) + cislo(8, ...bod(2.6, -0.85), bod(2, -1.3))
		+ [['Krátkozraké oko: obraz je před sítnicí', 'S rozptylkou je na sítnici', 'kratko', 'strom', 540, 9], ['Dalekozraké oko: obraz by byl až za sítnicí', 'Se spojkou je na sítnici', 'daleko', 'kvetina', 790, 10]].map(([a, b, vada, predmet, y, n]) => text(215, y - 100, a, 21) + text(660, y - 100, b, 21) + oko(330, y, 39, vada, predmet, false) + oko(745, y, 39, vada, predmet, true) + cislo(n, 745 + O.X.bryle * 39, y + 62)).join('');
}
function obrazSitnice() {
	const m = 88, X = (x) => 430 + x * m, Y = (y) => 225 - y * m, b = (a, y) => [...a, ...a.map(([x, r]) => [x, -r]).reverse()].map(([x, r]) => `${f(X(x))},${f(Y(y + r))}`).join(' ');
	const BARVA = { cipkyC: '#e03131', cipkyZ: '#2f9e44', cipkyM: '#1c6fe0', tycinky: '#aab2ba' };
	let s = text(430, 34, 'Kousek sítnice: na buňky dopadá zleva světlo') + `<rect x="${f(X(T.VRSTVA.x0))}" y="${f(Y(1.95))}" width="${f(0.22 * m)}" height="${f(3.9 * m)}" fill="#a78bda"/>`;
	for (const q of T.BUNKY.slice(0, 5)) s += `<polygon points="${b(q.druh === 'tycinky' ? T.BUNKA.tycinka : T.BUNKA.cipek, q.y)}" fill="${BARVA[q.druh]}" stroke="${INK}" stroke-width="1.5"/>`;
	for (const r of T.RADY) for (const [k, barva] of [['c', '#e03131'], ['z', '#2f9e44'], ['m', '#1c6fe0']]) { const y = f(Y(r + T.PAPRSKY[k])); s += `<path d="M${f(X(-4.2))},${y}H${f(X(-0.5))}" stroke="${barva}" stroke-width="4"/><path d="M${f(X(-0.55))},${y}m0,-7l16,7l-16,7Z" fill="${barva}"/>`; }
	return s + cislo(1, X(2.7), Y(1.5), [X(2.0), Y(1.5)]) + cislo(2, X(2.7), Y(0), [X(2.0), Y(0)]) + cislo(3, X(2.7), Y(-1.5), [X(2.0), Y(-1.5)]) + cislo(4, X(2.8), Y(0.75), [X(2.3), Y(0.75)]) + cislo(5, X(-0.11), Y(-2.2), [X(-0.11), Y(-1.9)]);
}
export const nahrada = (nastaveni) => (nastaveni === 'sitnice'
	? `<svg viewBox="0 0 860 440" role="img" aria-label="Kousek sítnice se třemi druhy čípků a tyčinkami. Zleva dopadá červené, zelené a modré světlo. Díly jsou očíslované.">${obrazSitnice()}</svg>`
	: `<svg viewBox="0 0 860 880" role="img" aria-label="Nahoře zdravé oko v řezu, obraz stromu je na sítnici převrácený. Uprostřed krátkozraké oko bez brýlí a s rozptylkou, dole dalekozraké oko bez brýlí a se spojkou. Díly jsou očíslované.">${obrazOka()}</svg>`);
