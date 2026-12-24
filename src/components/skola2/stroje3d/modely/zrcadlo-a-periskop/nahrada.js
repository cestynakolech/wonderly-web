// Náhradní obrázek bez WebGL: předmět a jeho obraz v rovinném zrcadle, pod tím periskop v řezu. Čáry počítá fyzika.js.
import * as F from './fyzika.js';

const INK = '#2b2a26', f = (x) => x.toFixed(1), text = (x, y, t, b = INK, v = 24) => `<text x="${f(x)}" y="${f(y)}" text-anchor="middle" font-size="${v}" font-weight="bold" fill="${b}">${t}</text>`;
const cislo = (n, x, y) => `<circle cx="${f(x)}" cy="${f(y)}" r="15" fill="#fff" stroke="${INK}" stroke-width="2.5"/><text x="${f(x)}" y="${f(y + 7)}" text-anchor="middle" font-size="19" font-weight="bold" fill="${INK}">${n}</text>`;
const cara = (body, barva, s = 4, navic = '') => `<polyline points="${body.map((b) => b.map(f).join(',')).join(' ')}" fill="none" stroke="${barva}" stroke-width="${s}" stroke-linejoin="round" stroke-linecap="round" ${navic}/>`;
const hrot = ([x0, y0], [x1, y1], b) => `<path d="M-9,-8L9,0L-9,8Z" fill="${b}" transform="translate(${f((x0 + x1) / 2)} ${f((y0 + y1) / 2)}) rotate(${f((Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI)})"/>`;
const oko = (x, y, smer) => `<circle cx="${f(x)}" cy="${f(y)}" r="19" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="${f(x + smer * 11)}" cy="${f(y)}" r="7" fill="#1971c2" stroke="${INK}" stroke-width="2"/>`;

function zrcadlo() {
	const m = 92, d = 3, X = (x) => 430 + x * m, Y = (y) => 330 - y * m, xo = d * F.DILEK, E = [-1.2, 1.3, 0];
	// postava ze strany: v zrcadle stejná, jen otočená podle roviny zrcadla
	const postava = `<g stroke="${INK}" stroke-width="2.5"><path d="M-9,0V-68M9,0V-68" stroke="#364fc7" stroke-width="15" stroke-linecap="round"/><path d="M8,-112L24,-150L6,-184" fill="none" stroke="#1098ad" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/><rect x="-21" y="-134" width="42" height="72" rx="17" fill="#1098ad"/><circle cx="0" cy="-156" r="21" fill="#f0bd95"/><circle cx="13" cy="-159" r="3" fill="${INK}"/><circle cx="${f(F.MICEK[0] * m)}" cy="${f(-F.MICEK[1] * m)}" r="10" fill="#f76707"/></g><text x="0" y="-86" text-anchor="middle" font-size="30" font-weight="bold" fill="#fff">K</text>`;
	const paprsky = [[F.MICEK, '#d9480f'], [F.BOTA, '#2b8a3e']].map(([b, c]) => { const P = F.bodPredmetu(d, b), M = F.odrazDoOka(P, E), O = F.zrcadlove(P), q = ([x, y]) => [X(x), Y(y)]; return cara([q(P), q(M), q(E)], c) + hrot(q(P), q(M), c) + hrot(q(M), q(E), c) + cara([q(M), q(O)], c, 3, 'stroke-dasharray="10 8"'); }).join('');
	const dilky = [-1, 1].map((s) => cara([[X(0), 352], [X(s * xo), 352]], '#7048e8', 3) + Array.from({ length: d + 1 }, (_, i) => cara([[X(s * i * F.DILEK), 345], [X(s * i * F.DILEK), 359]], '#7048e8', 3)).join('') + text(X((s * xo) / 2), 384, '3 dílky', '#5f3dc4', 22)).join('');
	return text(430, 34, 'Obraz je stejně daleko za zrcadlem jako předmět před ním') + `<rect x="60" y="330" width="740" height="9" fill="#d8c597"/><rect x="430" y="${f(Y(2.55))}" width="12" height="${f(2.55 * m)}" fill="#a9c4d6" stroke="${INK}" stroke-width="2.5"/>`
		+ `<g transform="translate(${f(X(-xo))} 330)">${postava}</g><g transform="translate(${f(X(xo))} 330) scale(-1 1)" opacity="0.5">${postava}</g>` + paprsky + oko(X(E[0]) - 18, Y(E[1]), 1) + dilky
		+ text(X(-xo) - 60, 118, 'předmět') + text(X(xo) + 50, 104, 'zdánlivý obraz', '#1558b0') + cislo(1, X(-xo) - 48, 210) + cislo(2, X(xo) + 48, 210) + cislo(3, 466, 78) + cislo(4, X(E[0]) - 18, Y(E[1]) + 42);
}
function periskop() {
	const m = 66, X = (x) => 470 + x * m, Y = (y) => 672 - y * m, { w, hrdlo: h } = F.TRUBICE, [, yh] = F.HORNI, [, yd] = F.DOLNI, S = F.STROM;
	const zrc = (Z, s) => { const [a, b] = F.usekZrcadla(Z, 45), n = 0.06 * s; return cara([[X(a[0] + n), Y(a[1] + n)], [X(b[0] + n), Y(b[1] + n)]], '#6741d9', 8); };
	const svetlo = F.paprskyStromu(45).map((p, i) => { const b = p.body.map(([x, y]) => [X(x), Y(y)]), c = i === 2 ? '#2b8a3e' : '#d9480f'; return cara(b, c, i === 1 ? 4 : 2.5) + (i === 1 ? b.slice(1).map((q, k) => hrot(b[k], q, c)).join('') : ''); }).join('');
	return text(430, 432, 'Periskop v řezu: světlo se odrazí na dvou zrcadlech') + `<rect x="30" y="${f(Y(F.HLADINA))}" width="800" height="${f(850 - Y(F.HLADINA))}" fill="#a5d8ff"/><path d="M${f(X(S.x) - 95)},850V${f(Y(1.35))}Q${f(X(S.x))},${f(Y(2.25))} ${f(X(S.x) + 85)},${f(Y(1.35))}V850Z" fill="#8ccf7e" stroke="#2b8a3e" stroke-width="2.5"/>`
		+ `<rect x="${f(X(S.x) - 6)}" y="${f(Y(S.pata + 0.5))}" width="12" height="${f(0.5 * m)}" fill="#7b5236"/><ellipse cx="${f(X(S.x))}" cy="${f(Y(S.vrch - 0.43))}" rx="27" ry="${f(0.43 * m)}" fill="#2f9e44"/>`
		+ `<rect x="${f(X(-0.8))}" y="${f(Y(0.1))}" width="${f(1.6 * m)}" height="70" rx="10" fill="#8e9baa"/><rect x="${f(X(-2.3))}" y="${f(Y(yd + 0.97))}" width="${f(5.15 * m)}" height="${f(2.04 * m)}" rx="66" fill="#8e9baa" stroke="${INK}" stroke-width="2.5"/>`
		+ `<path d="M${[[-h, yh + w], [w, yh + w], [w, yd + w], [h, yd + w], [h, yd - w], [-w, yd - w], [-w, yh - w], [-h, yh - w]].map(([x, y]) => `${f(X(x))},${f(Y(y))}`).join('L')}Z" fill="#f8f9fa"/>` + [F.STENY.slice(0, 3), F.STENY.slice(3)].map((q) => cara([q[0][0], ...q.map((u) => u[1])].map(([x, y]) => [X(x), Y(y)]), INK, 4)).join('')
		+ svetlo + zrc(F.HORNI, 1) + zrc(F.DOLNI, -1) + oko(X(F.ZORNICE[0]) + 18, Y(yd), -1) + text(770, Y(F.HLADINA) - 8, 'hladina', '#1558b0', 21)
		+ cislo(5, X(S.x) - 50, Y(S.vrch - 0.4)) + cislo(6, X(0.95), Y(yh + 0.3)) + cislo(7, X(-0.85), Y(yd - 0.3)) + cislo(8, X(0.95), Y(1.3)) + cislo(9, X(-1.6), Y(yd)) + cislo(10, X(F.ZORNICE[0]) + 18, Y(yd) - 40);
}
export const nahrada = () => `<svg viewBox="0 0 860 850" role="img" aria-label="Nahoře postava před rovinným zrcadlem a její zdánlivý obraz stejně daleko za ním, paprsky se odrážejí do oka. Dole periskop ponorky v řezu, světlo od stromu se odrazí na horním a na dolním zrcadle do oka. Díly jsou očíslované.">${zrcadlo()}${periskop()}</svg>`;
