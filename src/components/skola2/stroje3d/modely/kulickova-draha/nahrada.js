// Náhradní obrázek bez WebGL. Tvar dráhy i polohy kuličky jsou z draha.js.
import { DRAHY, povrch, misto, R } from './draha.js';

const INK = '#2b2a26', EP = '#1971c2', EK = '#c2410c', Q = '#c92a2a', f = (x) => x.toFixed(1);
const text = (x, y, t, b = INK, v = 21, kde = 'middle') => `<text x="${f(x)}" y="${f(y)}" text-anchor="${kde}" font-size="${v}" font-weight="bold" fill="${b}">${t}</text>`;
const kresba = (d, X, Y, M) => {
	const vrch = Array.from({ length: 121 }, (_, i) => povrch(d, d.od + ((d.do - d.od) * i) / 120)), dole = Y(-R - 0.3);
	return { draha: `<path d="M${vrch.map(([x, y]) => `${f(X(x))},${f(Y(y))}`).join('L')}L${f(X(vrch[120][0]))},${f(dole)}L${f(X(vrch[0][0]))},${f(dole)}Z" fill="#d9a066" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`, koule: (x, b = '#5f3dc4') => `<circle cx="${f(X(x))}" cy="${f(Y(d.y(x)))}" r="${f(R * M)}" fill="${b}" stroke="${INK}" stroke-width="3"/>` };
};
function energie() {
	const d = DRAHY.kopec, M = 72, X = (x) => 400 + x * M, Y = (y) => 330 - y * M, { draha, koule } = kresba(d, X, Y, M);
	const cary = [1, 2, 3, 4].map((h) => `<path d="M${f(X(misto(d, 1, 10 * h, -1)))},${f(Y(h))}H${X(4.3)}" stroke="#868e96" stroke-width="2" stroke-dasharray="7 6"/>${text(X(4.4), Y(h) + 7, h + ' m', INK, 21, 'start')}`).join('');
	const z = Array.from({ length: 13 }, (_, i) => `${f(X(1.95 + i * 0.18))},${f(Y(i % 2 ? 0.26 : -0.26))}`).join('L');
	const napis = (h, t) => text(X(misto(d, 1, 10 * h, -1)) + 34, Y(h) - 12, t, EP, 21, 'start');
	return `<svg viewBox="0 0 800 400" role="img" aria-label="Kopec a pružina. Kulička o hmotnosti 1 kg má ve výšce 4 m polohovou energii 40 J, ve výšce 2 m 20 J. Dole má jen pohybovou energii.">${cary}${draha}<path d="M${z}" fill="none" stroke="#2b8a3e" stroke-width="6" stroke-linejoin="round"/><rect x="${X(1.8)}" y="${Y(0.33)}" width="9" height="${0.66 * M}" fill="#2b8a3e"/><rect x="${X(4.11)}" y="${Y(0.5)}" width="14" height="${1.1 * M}" fill="${INK}"/>${koule(misto(d, 1, 40, -1))}${koule(misto(d, 1, 20, -1))}${koule(0.2)}${napis(4, 'polohová energie 40 J')}${napis(2, 'polohová energie 20 J')}${text(X(0.3), Y(0.62), 'pohybová energie', EK)}${text(X(2.95), Y(0.62), 'pružina', '#2b8a3e')}</svg>`;
}
function zachovani() {
	const d = DRAHY.kopce, M = 62, X = (x) => 400 + x * M;
	const cast = (Y, nadpis, mista) => { const { draha, koule } = kresba(d, X, Y, M); return `${text(400, Y(3.35), nadpis, INK, 25)}<path d="M${X(-5.6)},${f(Y(2.6))}H${X(5.75)}" stroke="#868e96" stroke-width="2" stroke-dasharray="7 6"/>${draha}${mista.map(([x, ep, ek, q, kam]) => koule(x) + `<g>${text(X(x) + kam, Y(d.y(x)) - 48, 'polohová ' + ep + ' J', EP, 19)}${text(X(x) + kam, Y(d.y(x)) - 27, q ? `vnitřní +${q} J` : 'pohybová ' + ek + ' J', q ? Q : EK, 19)}</g>`).join('')}`; };
	const vlevo = [misto(d, 1, 10, -1), 10, 0, 0, 80];
	return `<svg viewBox="0 0 800 640" role="img" aria-label="Dráha s kopcem uprostřed. Nahoře bez tření: kulička má na startu polohovou energii 10 J, na kopci 5 J polohovou a 5 J pohybovou, na druhé straně zase 10 J ve stejné výšce. Dole s třením: na druhé straně má jen 8 J, je níž a 2 J přešly na vnitřní energii.">${cast((y) => 260 - y * M, 'Bez tření: stejná výška', [vlevo, [0, 5, 5, 0, 0], [misto(d, 1, 10, 1), 10, 0, 0, -80]])}${cast((y) => 585 - y * M, 'S třením: níž', [vlevo, [misto(d, 1, 8, 1), 8, 0, 2, -80]])}</svg>`;
}
export const nahrada = (nastaveni) => (nastaveni === 'zachovani' ? zachovani() : energie());
