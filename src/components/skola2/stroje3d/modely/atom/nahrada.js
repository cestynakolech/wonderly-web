// Náhradní obrázek bez WebGL: neutrální atom, kationt a aniont. Počty jsou ze stavba.js.
import { PROTONU, NEUTRONU, naboj } from './stavba.js';
const INK = '#2b2a26', t = (x, y, s, v = 22, k = 'middle') => `<text x="${x}" y="${y}" text-anchor="${k}" font-size="${v}" font-weight="bold" fill="${INK}">${s}</text>`;
const cislo = (n, x, y) => `<circle cx="${x}" cy="${y}" r="15" fill="#fff" stroke="${INK}" stroke-width="2.5"/><text x="${x}" y="${y + 7}" text-anchor="middle" font-size="19" font-weight="bold" fill="${INK}">${n}</text>`;
const castice = (x, y, r, b, znak) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${b}" stroke="${INK}" stroke-width="1.5"/>${znak ? `<path d="M${(x - r * 0.55).toFixed(1)},${y.toFixed(1)}h${(r * 1.1).toFixed(1)}${znak === '+' ? `M${x.toFixed(1)},${(y - r * 0.55).toFixed(1)}v${(r * 1.1).toFixed(1)}` : ''}" stroke="#fff" stroke-width="2.6"/>` : ''}`;
function atom(cx, cy, elektronu, nadpis, dole) {
	let s = `<circle cx="${cx}" cy="${cy}" r="120" fill="#dfeaf3" stroke="#8fa3b3" stroke-width="2" stroke-dasharray="3 6"/>`, i = 0;
	const r = 11; // jádro: řady 3, 4, 4, 3, protony a neutrony se střídají
	[3, 4, 4, 3].forEach((k, rada) => { for (let j = 0; j < k; j++) { const proton = i++ % 2 === 0; s += castice(cx + (j - (k - 1) / 2) * 2 * r, cy + (rada - 1.5) * r * 1.75, r, proton ? '#c92a2a' : '#adb5bd', proton && '+'); } });
	for (let j = 0; j < elektronu; j++) { const u = (2 * Math.PI * (j + 0.5)) / elektronu - Math.PI / 2; s += castice(cx + 92 * Math.cos(u), cy + 92 * Math.sin(u), 11, '#1864ab', '-'); }
	const n = naboj(elektronu);
	return s + t(cx, cy - 140, nadpis, 24) + t(cx, cy + 148, `${PROTONU} protonů, ${elektronu} elektronů`, 20) + t(cx, cy + 174, `celkový náboj ${n ? (n > 0 ? '+1 e' : '−1 e') : '0'}`, 20) + (dole ?? '');
}
export function nahrada() {
	return `<svg viewBox="0 0 860 400" role="img" aria-label="Tři atomy se 7 protony a ${NEUTRONU} neutrony v jádře. Neutrální atom má 7 elektronů, kationt 6 elektronů a aniont 8 elektronů. Na prvním jsou očíslované díly.">${
		atom(145, 190, 7, 'Neutrální atom', `<path d="M42,72L115,153M42,300L115,227M262,298L225,254M262,72L222,112" stroke="${INK}" stroke-width="2"/>` + cislo(1, 34, 64) + cislo(2, 34, 308) + cislo(3, 266, 306) + cislo(4, 268, 66))
	}${atom(430, 190, 6, 'Kladný iont (kationt)')}${atom(715, 190, 8, 'Záporný iont (aniont)')}</svg>`;
}
