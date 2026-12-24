// Náhradní obrázek bez WebGL: čtyři pole v rovině. Siločáry i síly počítá pole.js.
import * as F from './pole.js';

const INK = '#2b2a26', PLUS = '#c92a2a', MINUS = '#1864ab', f = (x) => x.toFixed(1);
const cislo = (n, x, y) => `<circle cx="${f(x)}" cy="${f(y)}" r="16" fill="#fff" stroke="${INK}" stroke-width="2.5"/><text x="${f(x)}" y="${f(y + 8)}" text-anchor="middle" font-size="23" font-weight="bold" fill="${INK}">${n}</text>`;
function pole(id, nadpis, sx, sy, m, z, cisla) {
	const X = (x) => sx + x * m, Y = (y) => sy - y * m;
	const sipka = (p, v, b, k) => `<polygon points="${-k},${-k * 0.7} ${k},0 ${-k},${k * 0.7}" fill="${b}" transform="translate(${f(X(p[0]))} ${f(Y(p[1]))}) rotate(${f((-Math.atan2(v[1], v[0]) * 180) / Math.PI)})"/>`;
	let s = `<text x="${sx}" y="${sy - 142}" text-anchor="middle" font-size="27" font-weight="bold" fill="${INK}">${nadpis}</text>`;
	for (const { body, vRovine } of F.silocary(id)) {
		if (!vRovine || body.some((p) => Math.abs(p[2]) > 1e-9)) continue;
		s += `<polyline points="${body.filter((_, i) => i % 4 === 0 || i === body.length - 1).map((p) => f(X(p[0])) + ',' + f(Y(p[1]))).join(' ')}" fill="none" stroke="#495057" stroke-width="2.5"/>`;
		const p = F.naDraze(body, 0.55); s += sipka(p, F.smer(id, p), '#495057', 8);
	}
	const kul = (x, q) => `<circle cx="${f(X(x))}" cy="${sy}" r="${f(F.R * m)}" fill="${q > 0 ? PLUS : MINUS}"/><text x="${f(X(x))}" y="${sy + 10}" text-anchor="middle" font-size="32" font-weight="bold" fill="#fff">${q > 0 ? '+' : '−'}</text>`;
	const P = F.POLE[id];
	if (P.deska) for (const q of [1, -1]) s += `<rect x="${f(X(q > 0 ? -F.DESKA.x - 0.3 : F.DESKA.x))}" y="${f(Y(1.75))}" width="${f(0.3 * m)}" height="${f(3.5 * m)}" fill="${q > 0 ? PLUS : MINUS}"/><text x="${f(X(-q * (F.DESKA.x + 0.62)))}" y="${sy + 10}" text-anchor="middle" font-size="32" font-weight="bold" fill="${q > 0 ? PLUS : MINUS}">${q > 0 ? '+' : '−'}</text>`;
	else for (const [x, , , q] of P.naboje) s += kul(x, q);
	const v = F.sila(id, z, 1), d = Math.hypot(...v), L = d * P.meritko * 1.3, h = z.map((c, i) => c + (v[i] / d) * (0.2 + L));
	s += `<line x1="${f(X(z[0]))}" y1="${f(Y(z[1]))}" x2="${f(X(h[0]))}" y2="${f(Y(h[1]))}" stroke="#d9480f" stroke-width="7"/>` + sipka(h, v, '#d9480f', 13) + `<circle cx="${f(X(z[0]))}" cy="${f(Y(z[1]))}" r="12" fill="#ffd43b" stroke="${INK}" stroke-width="2.5"/><text x="${f(X(z[0]))}" y="${f(Y(z[1]) + 8)}" text-anchor="middle" font-size="24" font-weight="bold" fill="${INK}">+</text>`;
	return s + cisla.map(([n, x, y]) => cislo(n, X(x), Y(y))).join('');
}
export function nahrada() {
	const u = Math.PI / 8, na = (r) => [Math.cos(u) * r, Math.sin(u) * r, 0];
	return `<svg viewBox="0 0 680 640" role="img" aria-label="Čtyři obrázky elektrického pole. Od kladné kuličky míří siločáry ven, k záporné dovnitř. U dvojice se zakřivují a vedou od kladné k záporné. Mezi deskami jsou rovné a rovnoběžné. Malý kladný náboj má šipku síly ve směru siločar. Díly jsou očíslované.">`
		+ pole('kladna', 'Kladná kulička', 170, 175, 42, na(1.25), [[1, -0.75, 0.62]]) + pole('zaporna', 'Záporná kulička', 510, 175, 42, na(1.9), [[2, -0.75, 0.62]])
		+ pole('dve', 'Dvě kuličky', 170, 490, 42, [0, 0.94, 0], []) + pole('desky', 'Dvě desky', 510, 490, 56, [-1, 0.3, 0], [[3, -1.65, 1.35], [4, 1.65, 1.35], [5, 0.7, -0.9], [6, -1, 0.9], [7, 0, -0.3]]) + '</svg>';
}
