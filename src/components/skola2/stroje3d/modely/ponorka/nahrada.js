// Náhradní obrázek bez WebGL: ponorka v řezu na hladině, při klesání a při vznášení. Tvary i hladiny jsou z fyzika.js.
import * as F from './fyzika.js';

const INK = '#2b2a26', m = 74;
const cislo = (n, x, y) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="15" fill="#fff" stroke="${INK}" stroke-width="2.5"/><text x="${x.toFixed(1)}" y="${(y + 7).toFixed(1)}" text-anchor="middle" font-size="20" font-weight="bold" fill="${INK}">${n}</text>`;
function ponorka(cx, cy, f, cisla) {
	const X = (x) => cx + x * m, Y = (y) => cy - y * m, b = (p) => p.map(([x, y]) => `${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join(' ');
	const kolem = (o, x0, x1) => { const p = F.obrys(o, x0, x1, 24); return b([...p, ...[...p].reverse().map(([x, y]) => [x, -y])]); };
	const h = F.hladinaVNadrzi(f), K = F.KORMIDLO, V = F.VEZ;
	const nadrz = (s) => { const p = F.obrys(F.VLOZKA, F.STENA, F.A - F.VLOZKA, 24).map(([x, y]) => [s * x, y]), cele = b([...p, ...[...p].reverse().map(([x, y]) => [x, -y])]), id = `pn${cx}${cy}${s < 0 ? 'l' : 'p'}`;
		return `<clipPath id="${id}"><polygon points="${cele}"/></clipPath><polygon points="${cele}" fill="#fff"/><rect clip-path="url(#${id})" x="${X(s < 0 ? -F.A : F.STENA)}" y="${Y(h)}" width="${(F.A - F.STENA) * m}" height="${Y(-1) - Y(h)}" fill="#1c7ed6"/><polygon points="${cele}" fill="none" stroke="#6b7785" stroke-width="5"/>`; };
	return `<rect x="${X(K.x0)}" y="${Y(K.vyska)}" width="${(K.x1 - K.x0) * m}" height="${2 * K.vyska * m}" fill="#c98a0c" stroke="${INK}" stroke-width="2"/><rect x="${X(-V.r)}" y="${Y(V.vrch)}" width="${2 * V.r * m}" height="${(V.vrch - 0.7) * m}" rx="6" fill="#f2b01e" stroke="${INK}" stroke-width="2"/>`
		+ `<polygon points="${kolem(0, -F.A, F.A)}" fill="#f2b01e" stroke="${INK}" stroke-width="2"/><polygon points="${kolem(F.VLOZKA, -F.A, F.A)}" fill="#fbf3dc"/>${nadrz(-1)}${nadrz(1)}`
		+ (cisla ? cislo(1, X(0), Y(0.8)) + cislo(2, X(F.STENA), Y(0)) + cislo(3, X(1.45), Y(-0.45)) + cislo(4, X(1.45), Y(0.4)) : '');
}
const text = (x, y, t) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="25" font-weight="bold" fill="${INK}">${t}</text>`;
export function nahrada() {
	const y0 = 150, osa = y0 - F.KLID * m;
	return `<svg viewBox="0 0 860 660" role="img" aria-label="Ponorka v řezu třikrát: na hladině má v nádržích vzduch, při klesání vodu a při vznášení vodu i vzduch. Díly jsou očíslované.">
<rect x="0" y="${y0}" width="860" height="${660 - y0}" fill="#a5d8ff"/><path d="M0,${y0} H860" stroke="#0b4a86" stroke-width="4"/>
${ponorka(430, osa, 0, false)}${ponorka(215, 420, 1, false)}${ponorka(645, 420, 0.5, true)}${cislo(5, 60, 210)}
${text(430, 36, 'V nádržích je vzduch: ponorka plove')}${text(215, 535, 'V nádržích je voda:')}${text(215, 566, 'ponorka klesá')}${text(645, 535, 'V nádržích je voda i vzduch:')}${text(645, 566, 'ponorka se vznáší')}</svg>`;
}
