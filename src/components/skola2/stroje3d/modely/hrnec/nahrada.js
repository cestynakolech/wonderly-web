// Náhradní obrázek bez WebGL: řez hrncem s poklicí a Papinovým hrncem. Profily jsou stejné jako v modelu.
import { P, HLADINA, ZDVIH, bublina } from './fyzika.js';

const M = 68, Y = 400;
export function nahrada() {
	const bod = (sx, [h, r], s) => `${(sx + s * r * M).toFixed(1)},${(Y - h * M).toFixed(1)}`;
	const tvar = (sx, p, barva, posun = 0) => [1, -1].map((s) => `<polygon points="${p.map(([h, r]) => bod(sx, [h + posun, r], s)).join(' ')}" fill="${barva}" stroke="#2b2a26" stroke-width="1.5"/>`).join('');
	const plny = (sx, p, barva, posun = 0) => `<polygon points="${[...p.map(([h, r]) => bod(sx, [h + posun, r], 1)), ...[...p].reverse().map(([h, r]) => bod(sx, [h + posun, r], -1))].join(' ')}" fill="${barva}" stroke="#2b2a26" stroke-width="1.5"/>`;
	const cislo = (n, x, y) => `<circle cx="${x}" cy="${y}" r="15" fill="#fff" stroke="#2b2a26" stroke-width="2.5"/><text x="${x}" y="${y + 6}" text-anchor="middle" font-size="18" font-weight="700">${n}</text>`;
	const text = (x, y, t, b = '#2b2a26', v = 22) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${v}" font-weight="700" fill="${b}">${t}</text>`;
	const bubliny = (sx) => Array.from({ length: 34 }, (_, k) => { const b = bublina(k, 3, 1); return b.r > 0.02 ? `<circle cx="${(sx + b.x * M).toFixed(1)}" cy="${(Y - b.y * M).toFixed(1)}" r="${(b.r * M).toFixed(1)}" fill="#fff" stroke="#1971c2" stroke-width="1.5"/>` : ''; }).join('');
	const para = (x, y, d) => `<path d="M${x},${y} v${-d}" stroke="#1971c2" stroke-width="4" stroke-dasharray="3 6"/><path d="M${x - 7},${y - d} h14 l-7,-12 z" fill="#1971c2"/>`;
	const spolecne = (sx) => plny(sx, P.deska, '#495057') + plny(sx, P.plotna, '#e8590c') + plny(sx, P.voda, '#a5d8ff') + bubliny(sx) + plny(sx, [[P.hrnec[0][0], 0], ...P.hrnec.slice(1)], '#ced4da');
	const A = 215, B = 645;
	return `<svg viewBox="0 0 860 520" role="img" aria-label="Řez hrncem s poklicí a Papinovým hrncem, díly jsou očíslované">`
		+ text(A, 34, 'Hrnec s poklicí') + spolecne(A) + tvar(A, P.lem, '#ced4da') + P.poklice.map((p) => tvar(A, p, '#63a088')).join('') + plny(A, P.knoflik, '#343a40')
		+ `<rect x="${A + 0.95 * M}" y="${Y - 2.88 * M}" width="${0.22 * M}" height="${0.14 * M}" fill="#eef6fc"/>` + para(A + 1.06 * M, Y - 2.75 * M, 48) + text(A, 470, 'běžný tlak: var přibližně při 100 °C', '#c92a2a', 20)
		+ text(B, 34, 'Papinův hrnec') + spolecne(B) + tvar(B, P.limec, '#ced4da') + tvar(B, P.vystupek, '#ced4da') + tvar(B, P.tesneni, '#e64980') + tvar(B, P.viko, '#b3a8dd') + tvar(B, P.zub, '#b3a8dd') + plny(B, P.ventil, '#f2b705', ZDVIH)
		+ para(B - 0.62 * M, Y - 3.05 * M, 48) + para(B + 0.62 * M, Y - 3.05 * M, 48) + text(B, 470, '300 kPa: var při teplotě přes 130 °C', '#c92a2a', 20)
		+ cislo(1, A - 2.3 * M, Y + 14) + cislo(2, A - 2.06 * M, Y - 1.2 * M) + cislo(3, A, Y - 0.8 * M) + cislo(4, A - 1.2 * M, Y - 2.8 * M)
		+ cislo(1, B - 2.3 * M, Y + 14) + cislo(2, B - 2.06 * M, Y - 1.2 * M) + cislo(3, B, Y - 0.8 * M) + cislo(5, B - 1.2 * M, Y - 2.76 * M) + cislo(6, B + 2.1 * M, Y - 2.66 * M) + cislo(7, B, Y - 3.6 * M)
		+ text(430, 503, 'Dokud je v Papinově hrnci tlak, víko se nesmí otevírat.', '#2b2a26', 20) + '</svg>';
}
