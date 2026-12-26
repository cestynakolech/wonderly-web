// Náhradní obrázek bez WebGL: řez hrncem bez poklice a s poklicí. Profily jsou stejné jako v modelu.
import { P } from './hospodareni-vypocet.js';

const M = 54, Y = 262;
export function nahrada() {
	const bod = (sx, [h, r], s) => `${(sx + s * r * M).toFixed(1)},${(Y - h * M).toFixed(1)}`;
	const tvar = (sx, p, barva) => [1, -1].map((s) => `<polygon points="${p.map((b) => bod(sx, b, s)).join(' ')}" fill="${barva}" stroke="#2b2a26" stroke-width="1.5"/>`).join('');
	const plny = (sx, p, barva) => `<polygon points="${[...p.map((b) => bod(sx, b, 1)), ...[...p].reverse().map((b) => bod(sx, b, -1))].join(' ')}" fill="${barva}" stroke="#2b2a26" stroke-width="1.5"/>`;
	const text = (x, y, t, b = '#2b2a26', v = 21) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${v}" font-weight="700" fill="${b}">${t}</text>`;
	const cara = (d, b, w = 4) => `<path d="${d}" fill="none" stroke="${b}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
	const nahoru = (x, y, d, w = 4) => cara(`M${x} ${y}v${-d}M${x - 1.7 * w} ${y - d + 2 * w}l${1.7 * w} ${-2 * w}l${1.7 * w} ${2 * w}`, '#e8590c', w);
	const cislo = (n, x, y) => `<circle cx="${x}" cy="${y}" r="15" fill="#fff" stroke="#2b2a26" stroke-width="2.5"/><text x="${x}" y="${y + 7}" text-anchor="middle" font-size="21" font-weight="700">${n}</text>`;
	const okruh = (sx, s) => { const x = (r) => sx + s * r * M, y = (h) => Y - h * M; return cara(`M${x(0.35)} ${y(0.6)}V${y(1.3)}M${x(0.35) - 6} ${y(1.3) + 8}l6 -8l6 8`, '#e8590c') + cara(`M${x(0.6)} ${y(1.38)}H${x(1.35)}`, '#e8590c') + cara(`M${x(1.6)} ${y(1.3)}V${y(0.6)}M${x(1.6) - 6} ${y(0.6) - 8}l6 8l6 -8`, '#1864ab') + cara(`M${x(1.35)} ${y(0.5)}H${x(0.6)}`, '#1864ab'); };
	const zareni = (sx, s) => { const x = sx + s * 2.45 * M, q = 6 * s; return cara(`M${x} ${Y - 14}q${q / 2} -9 ${q} 0t${q} 0t${q} 0M${x + 2.4 * q} ${Y - 21}l${1.3 * q} 7l${-1.3 * q} 7`, '#c2255c', 3); };
	const spolecne = (sx) => plny(sx, P.deska, '#495057') + plny(sx, P.plotna, '#e8590c') + plny(sx, P.voda, '#a5d8ff') + plny(sx, P.hrnec, '#ced4da') + tvar(sx, P.lem, '#ced4da')
		+ [-1.4, -0.7, 0, 0.7, 1.4].map((r) => nahoru(sx + r * M, Y + 1, 20, 3)).join('') + okruh(sx, 1) + okruh(sx, -1) + zareni(sx, 1) + zareni(sx, -1);
	const A = 170, B = 510;
	return `<svg viewBox="0 0 680 360" role="img" aria-label="Řez hrncem bez poklice a s poklicí. Bez poklice odchází nad hladinou do kuchyně více tepla. Díly jsou očíslované.">`
		+ text(A, 24, 'Bez poklice') + spolecne(A) + [-1.3, -0.45, 0.45, 1.3].map((r) => nahoru(A + r * M, Y - 1.8 * M, 100, 6)).join('') + text(A, 49, 'odchází hodně tepla', '#c2410c')
		+ text(B, 24, 'S poklicí') + spolecne(B) + P.poklice.map((p) => tvar(B, p, '#63a088')).join('') + plny(B, P.knoflik, '#343a40')
		+ `<rect x="${B + 0.95 * M}" y="${Y - 2.9 * M}" width="${0.22 * M}" height="${0.16 * M}" fill="#eef6fc"/>` + nahoru(B + 1.06 * M, Y - 2.65 * M, 44, 4) + text(B, 49, 'odchází méně tepla', '#c2410c')
		+ [[A, 0], [B, 1]].map(([x, s]) => cislo(1, x - 2.35 * M, Y + 14) + cislo(2, x - 2.06 * M, Y - 1.3 * M) + cislo(3, x, Y - 1.05 * M) + (s ? cislo(4, x - 1.2 * M, Y - 2.8 * M) : '')).join('')
		+ text(340, 312, 'Šipky ve dně: vedení. Šipky ve vodě: proudění.') + text(340, 342, 'Vlnky vedle plotýnky: záření do kuchyně.', '#a61e4d') + '</svg>';
}
