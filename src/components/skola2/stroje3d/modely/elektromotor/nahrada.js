// Náhradní obrázek bez WebGL: motor zepředu v poloze, kdy proud teče. Směry šipek počítá fyzika.js.
import { stavMotoru, POLOMER, KOMUTATOR, MEZERA } from './fyzika.js';

export function nahrada() {
	const u = Math.PI / 6, st = stavMotoru(u, 1), m = 100, X = (x) => Math.round(400 + x * m), Y = (y) => Math.round(215 - y * m);
	const cary = 'stroke="#2b2a26" stroke-width="3" stroke-linejoin="round"';
	const cislo = (n, x, y) => `<circle cx="${X(x)}" cy="${Y(y)}" r="16" fill="#fff" stroke="#2b2a26" stroke-width="2.5"/><text x="${X(x)}" y="${Y(y) + 7}" text-anchor="middle" font-size="20" font-weight="bold" fill="#2b2a26">${n}</text>`;
	const pis = (t, x, y, b, v = 34) => `<text x="${X(x)}" y="${Y(y) + 12}" text-anchor="middle" font-size="${v}" font-weight="bold" fill="${b}">${t}</text>`;
	const sipka = (x, y, dx, dy, b, w) => { const d = Math.hypot(dx, dy), a = dx / d, c = dy / d, kx = x + dx - a * 0.2, ky = y + dy - c * 0.2; return `<path d="M${X(x)},${Y(y)} L${X(kx)},${Y(ky)}" stroke="${b}" stroke-width="${w}"/><polygon points="${X(x + dx)},${Y(y + dy)} ${X(kx - c * 0.13)},${Y(ky + a * 0.13)} ${X(kx + c * 0.13)},${Y(ky - a * 0.13)}" fill="${b}"/>`; };
	const oblouk = (stred, b) => { const r = KOMUTATOR, q = 0.24, a = stred - Math.PI / 2 + MEZERA, z = stred + Math.PI / 2 - MEZERA, P = (r1, w) => `${X(r1 * Math.cos(w))},${Y(r1 * Math.sin(w))}`; return `<path d="M${P(r, a)} A${r * m},${r * m} 0 0 0 ${P(r, z)} L${P(q, z)} A${q * m},${q * m} 0 0 1 ${P(q, a)} Z" fill="${b}" ${cary}/>`; };
	const strana = (s) => { const [x, y] = s.misto, k = s.proud[2] > 0; return `<circle cx="${X(x)}" cy="${Y(y)}" r="19" fill="#fff" stroke="#e8590c" stroke-width="5"/>` + (k ? `<circle cx="${X(x)}" cy="${Y(y)}" r="6" fill="#e8590c"/>` : `<path d="M${X(x) - 11},${Y(y) - 11} l22,22 m0,-22 l-22,22" stroke="#e8590c" stroke-width="4"/>`) + sipka(x, y + 0.24 * s.sila[1], 0, 0.75 * s.sila[1], '#2f9e44', 8) + pis('F', x + (x > 0 ? -0.25 : 0.25), y + 0.65 * s.sila[1], '#237a35', 28); };
	return `<svg viewBox="0 0 800 550" role="img" aria-label="Stejnosměrný elektromotor zepředu s očíslovanými díly">`
		+ `<path d="M${X(-2.7)},${Y(1.4)} H${X(-1.55)} V${Y(-1.5)} H${X(0)} V${Y(-2.1)} H${X(-2.7)} Z" fill="#e03131" ${cary}/><path d="M${X(2.7)},${Y(1.4)} H${X(1.55)} V${Y(-1.5)} H${X(0)} V${Y(-2.1)} H${X(2.7)} Z" fill="#1971c2" ${cary}/>`
		+ pis('N', -2.12, 0, '#fff', 48) + pis('S', 2.12, 0, '#fff', 48)
		+ [1.2, -1.2].map((y) => sipka(-1.5, y, 2.95, 0, '#868e96', 3)).join('')
		+ `<g transform="rotate(${(-u * 180) / Math.PI} ${X(0)} ${Y(0)})"><rect x="${X(-1.05)}" y="${Y(0.42)}" width="210" height="84" rx="6" fill="#ced4da" ${cary}/><path d="M${X(-POLOMER)},${Y(0)} H${X(POLOMER)}" stroke="#a85a12" stroke-width="9"/></g>`
		+ oblouk(u, '#ffd43b') + oblouk(u + Math.PI, '#f08c00') + `<circle cx="${X(0)}" cy="${Y(0)}" r="13" fill="#c5cbd1" ${cary}/>`
		+ strana(st.A) + strana(st.B)
		+ [-1, 1].map((s) => `<path d="M${X(s * 0.95)},${Y(0)} H${X(s * 1.3)} V${Y(-2.6)} H${X(s * 0.9)}" fill="none" stroke="#2b2a26" stroke-width="5"/><rect x="${X(s > 0 ? 0.56 : -0.96)}" y="${Y(0.1)}" width="40" height="20" fill="#343a40" ${cary}/>`).join('')
		+ `<rect x="${X(-0.9)}" y="${Y(-2.35)}" width="180" height="50" rx="6" fill="#69b87a" ${cary}/>` + pis('+', -0.65, -2.6, '#2b2a26') + pis('−', 0.65, -2.6, '#2b2a26')
		+ cislo(1, -2.12, 0.85) + cislo(2, 0.62, 0.72) + cislo(3, 0, 0) + cislo(4, 0, -0.4) + cislo(5, -0.76, 0.32) + cislo(6, 0, -2.6)
		+ `<text x="400" y="533" text-anchor="middle" font-size="19" fill="#2b2a26">Síly F otáčejí cívku proti směru hodin.</text></svg>`;
}
