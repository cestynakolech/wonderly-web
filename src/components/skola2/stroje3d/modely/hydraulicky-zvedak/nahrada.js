// Náhradní obrázek bez WebGL: řez zvedákem po zatlačení, oba poměry pístů. Rozměry jsou stejné jako ve 3D modelu.
import * as F from './fyzika.js';

export function nahrada() {
	const m = 47, zem = 452, obr = '#2b2a26';
	const jeden = (v, posun) => {
		const X = (x) => +(posun + x * m).toFixed(1), Y = (y) => +(zem - y * m).toFixed(1), k = F.POMERY[v], r = F.r2(v), d1 = F.ZDVIH, d2 = F.s2(v, d1), h1 = F.H1 - d1, h2 = F.H2 + d2, K = F.KANAL, t = F.STENA;
		const o = (x0, x1, y0, y1, b, navic = '') => `<rect x="${X(x0)}" y="${Y(y1)}" width="${((x1 - x0) * m).toFixed(1)}" height="${((y1 - y0) * m).toFixed(1)}" fill="${b}" ${navic}/>`, c = `stroke="${obr}" stroke-width="2"`;
		const sipka = (x, a, b, barva, w) => { const s = Math.sign(b - a), h = w * 2.2; return `<path d="M${X(x)},${Y(a)} V${Y(b) + s * h}" stroke="${barva}" stroke-width="${w}"/><polygon points="${X(x) - w * 1.6},${Y(b) + s * h} ${X(x) + w * 1.6},${Y(b) + s * h} ${X(x)},${Y(b)}" fill="${barva}"/>`; };
		const cislo = (n, x, y) => `<circle cx="${X(x)}" cy="${Y(y)}" r="13" fill="#fff" ${c}/><text x="${X(x)}" y="${Y(y) + 6}" text-anchor="middle" font-size="17" font-weight="bold" fill="${obr}">${n}</text>`;
		const text = (x, y, s, b = obr, kotva = 'middle', vel = 19) => `<text x="${X(x)}" y="${Y(y)}" text-anchor="${kotva}" font-size="${vel}" font-weight="bold" fill="${b}">${s}</text>`;
		const nadoba = (x, q, vrch) => o(x - q - t, x + q + t, -F.DNO, vrch, '#aab4bd', c) + o(x - q, x + q, 0, vrch, '#f8f9fa');
		const L = F.KOLA + d2, a = F.X2;
		const auto = `<path d="M${X(a - 2.25)},${Y(L + 0.3)} V${Y(L + 0.9)} H${X(a - 1.75)} L${X(a - 1.25)},${Y(L + 1.42)} H${X(a + 0.42)} L${X(a + 1.15)},${Y(L + 0.9)} L${X(a + 2.1)},${Y(L + 0.78)} L${X(a + 2.25)},${Y(L + 0.3)} Z" fill="#3f86c9" ${c}/>` + [-1.35, 1.35].map((x) => `<circle cx="${X(a + x)}" cy="${Y(L + 0.36)}" r="${0.36 * m}" fill="#2b2d30" stroke="#d8dde2" stroke-width="3"/>`).join('');
		const D = F.DRZADLO - d1, l = F.F1(v), q = l * 0.62; // q = šipka tlaku
		return nadoba(F.X1, F.R1, F.VRCH1) + nadoba(a, r, F.VRCH2) + o(F.X1 + F.R1, a - r, K.y0 - K.stena, K.y1 + K.stena, '#aab4bd', c)
			+ o(F.X1 - F.R1, F.X1 + F.R1, 0, h1, '#f0a830') + o(a - r, a + r, 0, h2, '#f0a830') + o(F.X1 + F.R1 - 0.02, a - r + 0.02, K.y0, K.y1, '#f0a830')
			+ o(F.X1 - 0.17, F.X1 + 0.17, h1 + F.PIST, D, '#51b36b', c) + o(F.X1 - F.R1, F.X1 + F.R1, h1, h1 + F.PIST, '#51b36b', c) + o(F.X1 - 0.6, F.X1 + 0.6, D, D + 0.16, '#51b36b', c)
			+ o(a - 0.4, a + 0.4, h2 + F.PIST, L - F.PLOSINA, '#9a86d8', c) + o(a - r, a + r, h2, h2 + F.PIST, '#9a86d8', c) + o(a - 2.6, a + 2.6, L - F.PLOSINA, L, '#9a86d8', c) + auto
			+ sipka(F.X1, D + 0.16 + l, D + 0.16, '#d6263c', 8) + sipka(a + 0.2, L, L + F.TIHA, '#d6263c', 8)
			+ sipka(F.X1 + 0.38, h1 - q, h1, '#173a8a', 4) + Array.from({ length: k }, (_, i) => { const x = a + (((i + 0.5) / k) * 2 - 1) * r; return sipka(x, h2 - q, h2, '#173a8a', 4); }).join('')
			+ text(F.X1 + 0.35, D + 0.45, 'F₁', '#d6263c', 'start', 22) + text(a + 0.2, L + F.TIHA + 0.15, `F₂ = ${k} · F₁`, '#d6263c', 'middle', 22)
			+ text(0.5, 6.35, `${k}krát větší obsah`, obr, 'middle', 25)
			+ text(0.5, -0.75, `malý píst o ${F.DILKU} dílků dolů, velký o ${F.DILKU / k} dílky nahoru`, '#a84300')
			+ cislo(1, F.X1, h1 + 0.17) + cislo(2, F.X1, 0.35) + cislo(3, -0.9, 0.3) + cislo(4, a, h2 + 0.17) + cislo(5, a - 0.9, L + 0.6);
	};
	return `<svg viewBox="0 110 860 400" role="img" aria-label="Dva zvedáky v řezu po zatlačení malého pístu. S 2krát větším obsahem velkého pístu auto vystoupá výš, se 4krát větším stačí menší síla. Díly jsou očíslované.">${jeden('dva', 193)}${jeden('ctyri', 623)}</svg>`;
}
