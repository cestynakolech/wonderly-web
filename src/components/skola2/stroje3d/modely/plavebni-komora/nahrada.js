// Náhradní obrázek bez WebGL: řez komorou při napouštění a spojené nádoby. Rozměry i hladiny jsou z fyzika.js.
import * as F from './fyzika.js';

export function nahrada() {
	const s = komoraObr() + nadobyObr();
	return `<svg viewBox="0 0 860 800" role="img" aria-label="Nahoře plavební komora, do které přitéká voda z vyšší části řeky, dole spojené nádoby různých tvarů se stejně vysokou hladinou. Díly jsou očíslované.">${s}</svg>`;
}
const INK = '#2b2a26', text = (x, y, t, b = INK) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="24" font-weight="bold" fill="${b}">${t}</text>`;
const cislo = (n, x, y) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="15" fill="#fff" stroke="${INK}" stroke-width="2.5"/><text x="${x.toFixed(1)}" y="${(y + 7).toFixed(1)}" text-anchor="middle" font-size="19" font-weight="bold" fill="${INK}">${n}</text>`;
function komoraObr() {
	const m = 66, X = (x) => 393 + x * m, Y = (y) => 325 - y * m, k = F.komora(0.29);
	const box = (x0, x1, y0, y1, b, o = '') => `<rect x="${X(x0).toFixed(1)}" y="${Y(y1).toFixed(1)}" width="${((x1 - x0) * m).toFixed(1)}" height="${((y1 - y0) * m).toFixed(1)}" fill="${b}" ${o}/>`;
	const cesta = (c, b, w) => `<polyline points="${c.map(([x, y]) => X(x).toFixed(1) + ',' + Y(y).toFixed(1)).join(' ')}" fill="none" stroke="${b}" stroke-width="${w}"/>`;
	const [a, b] = F.KRAJ, L = F.LOD, y0 = k.naHladine - L.ponor, tr = 'stroke="' + INK + '" stroke-width="2"';
	const sip = (x, y, u) => `<polygon points="-9,-9 11,0 -9,9" fill="#fff" transform="translate(${X(x).toFixed(1)} ${Y(y).toFixed(1)}) rotate(${u})"/>`;
	return text(430, 34, 'Plavební komora: voda přitéká z vyšší části řeky')
		+ box(a, F.DOLNI, 0, F.NIZKA, '#5fb0ea') + box(F.DOLNI, F.HORNI, 0, k.hladina, '#74c0fc') + box(F.HORNI, b, F.PRAH, F.VYSOKA, '#3b7dc4')
		+ box(a, F.HORNI, F.SPODEK, 0, '#b8b4a8') + box(F.HORNI, b, F.SPODEK, F.PRAH, '#b8b4a8')
		+ cesta(F.KANAL.horni, '#1864ab', F.KANAL.sirka * m) + sip(4.4, 1.1, 90) + sip(3.7, 0.4, 180) + sip(2.75, 0.4, 180)
		+ `<path d="M${X(k.x - L.pul)},${Y(y0 + L.bok)} H${X(k.x + L.pul)} L${X(k.x + L.pul * 0.8)},${Y(y0)} H${X(k.x - L.pul * 0.95)} Z" fill="#f03e3e" ${tr}/>` + box(k.x - 1, k.x + 0.1, y0 + L.bok, y0 + L.bok + 0.42, '#ffd43b', tr)
		+ box(F.DOLNI - 0.07, F.DOLNI + 0.07, 0, F.VRATA.vrch, '#5c940d', tr) + box(F.HORNI - 0.07, F.HORNI + 0.07, F.PRAH, F.VRATA.vrch, '#7950a8', tr)
		+ cislo(1, X(k.x + 0.6), Y(y0 + 0.62)) + cislo(2, X(F.DOLNI), Y(2.6)) + cislo(3, X(F.HORNI), Y(2.6)) + cislo(4, X(-0.9), Y(-0.45)) + cislo(5, X(-1.6), Y(0.6)) + cislo(6, X(-4.4), Y(0.6)) + cislo(7, X(5.9), Y(2.4)) + cislo(8, X(4.4), Y(0.4));
}
function nadobyObr() {
	const m = 88, X = (x) => 485 + x * m, Y = (y) => 770 - y * m, n = F.nadoby(0), T = F.TRUBICE;
	const obrys = (k, h) => { const N = F.NADOBY[k], b = []; for (let i = 0; i <= 24; i++) b.push([-1, (h * i) / 24]); for (let i = 24; i >= 0; i--) b.push([1, (h * i) / 24]);
		return b.map(([s, y]) => X(N.x + N.posun(y) + s * N.r(y)).toFixed(1) + ',' + Y(F.PATA + y).toFixed(1)).join(' '); };
	const x0 = X(F.NADOBY[0].x), h = Y(F.POCATEK);
	return text(430, 425, 'Spojené nádoby: hladina je všude stejně vysoko')
		+ `<path d="M${x0},${Y(F.PATA)} V${Y(T.y)} H${X(F.NADOBY[4].x) + 13.5}" fill="none" stroke="${INK}" stroke-width="27"/><path d="M${x0},${Y(F.PATA)} V${Y(T.y)} H${X(F.NADOBY[4].x) + 11}" fill="none" stroke="#74c0fc" stroke-width="22"/>`
		+ F.NADOBY.map((N, k) => `<rect x="${X(N.x) - 11}" y="${Y(F.PATA)}" width="22" height="${(F.PATA - T.y) * m}" fill="#74c0fc"/><polygon points="${obrys(k, n.vody[k])}" fill="#339af0"/><polygon points="${obrys(k, F.VYSKA)}" fill="none" stroke="${k ? INK : '#e8590c'}" stroke-width="4"/>`).join('')
		+ `<path d="M${X(-5)},${h} H${X(3.8)}" stroke="#e8590c" stroke-width="4" stroke-dasharray="12 8"/>`
		+ cislo(9, x0, Y(2.6)) + cislo(10, X(F.NADOBY[2].x), Y(2.6)) + cislo(11, X(-3.2), Y(T.y)) + cislo(12, X(F.NADOBY[4].x), Y(1.2));
}
