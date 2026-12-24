// Náhradní obrázek bez WebGL: pohled na čelo obou uložení, rozměry jsou stejné jako ve 3D modelu.
import { HRIDEL, KULICKA, ROZTEC, POCET, VNITRNI, VNEJSI, OBVOD, KLEC } from './fyzika.js';

export function nahrada() {
	const m = 82, o = (x, r, b) => `<circle cx="${x}" cy="265" r="${(r * m).toFixed(1)}" fill="${b}" stroke="#2b2a26" stroke-width="2"/>`;
	const bod = (x, r, u) => [(x + r * m * Math.sin(u)).toFixed(1), (265 - r * m * Math.cos(u)).toFixed(1)];
	const cislo = (n, x, r, u) => { const [a, b] = bod(x, r, u); return `<circle cx="${a}" cy="${b}" r="15" fill="#fff" stroke="#2b2a26" stroke-width="2.5"/><text x="${a}" y="${+b + 7}" text-anchor="middle" font-size="19" font-weight="bold" fill="#2b2a26">${n}</text>`; };
	// oblouková šipka od úhlu a do b (kladně po směru hodin)
	const sipka = (x, r, a, b, barva) => { const s = Math.sign(b - a), [x0, y0] = bod(x, r, a), [x1, y1] = bod(x, r, b), h = [bod(x, r - 0.13, b), bod(x, r + 0.13, b), bod(x, r, b + (s * 0.24) / r)].join(' ');
		return `<path d="M${x0},${y0} A${r * m},${r * m} 0 ${Math.abs(b - a) > Math.PI ? 1 : 0} ${s > 0 ? 1 : 0} ${x1},${y1}" fill="none" stroke="${barva}" stroke-width="8"/><polygon points="${h}" fill="${barva}"/>`; };
	const nadpis = (x, t, y = 45, b = '#2b2a26') => `<text x="${x}" y="${y}" text-anchor="middle" font-size="25" font-weight="bold" fill="${b}">${t}</text>`;
	const A = 215, B = 645;
	const kulicky = Array.from({ length: POCET }, (_, k) => { const u = (k * 2 * Math.PI) / POCET, [x, y] = bod(B, ROZTEC, u), [x1, y1] = [+x + KULICKA * m * Math.sin(u), +y - KULICKA * m * Math.cos(u)];
		return `<circle cx="${x}" cy="${y}" r="${KULICKA * m}" fill="#e9edf1" stroke="#2b2a26" stroke-width="2"/><path d="M${x},${y} L${x1.toFixed(1)},${y1.toFixed(1)}" stroke="${k ? '#f08c3a' : '#1c7ed6'}" stroke-width="7"/>`; }).join('');
	const mustky = Array.from({ length: POCET }, (_, k) => { const u = ((k + 0.5) * 2 * Math.PI) / POCET, r = [[KLEC.r0, -1], [KLEC.r1, -1], [KLEC.r1, 1], [KLEC.r0, 1]].map(([q, s]) => bod(B, q, u + s * KLEC.prst)); return `<polygon points="${r.join(' ')}" fill="#5fae7b" stroke="#2b2a26" stroke-width="2"/>`; }).join('');
	const znacka = (x, a, b, barva) => { const [x0, y0] = bod(x, a, Math.PI), [x1, y1] = bod(x, b, Math.PI); return `<path d="M${x0},${y0} L${x1},${y1}" stroke="${barva}" stroke-width="14"/>`; }; // stejné značky jako ve 3D modelu
	const hridel = (x) => o(x, HRIDEL, '#c5cbd1') + znacka(x, 0.15, 0.8, '#f76707') + sipka(x, 0.35, -2, 2, '#1971c2');
	return `<svg viewBox="0 0 860 520" role="img" aria-label="Vlevo hřídel v pouzdře, vpravo hřídel v kuličkovém ložisku, díly jsou očíslované">`
		+ nadpis(A, 'Kluzné uložení') + o(A, OBVOD, '#c98f5a') + znacka(A, 0.9, 1.35, '#2b2a26') + hridel(A) + sipka(A, 0.68, 1.7, -1.7, '#c92a2a') + nadpis(A, 'smykové tření: větší', 500, '#c92a2a')
		+ nadpis(B, 'Kuličkové ložisko') + o(B, OBVOD, '#8d7fc7') + o(B, VNEJSI, '#f8f9fa') + o(B, VNITRNI, '#4c8fd0') + hridel(B) + sipka(B, 0.68, 0.3, -0.3, '#c92a2a') + mustky + kulicky + nadpis(B, 'valivé tření: menší', 500, '#c92a2a')
		+ cislo(1, A, 0, 0) + cislo(6, A, 1.6, 0.8) + cislo(1, B, 0, 0) + cislo(2, B, 1.02, 2.4) + cislo(3, B, ROZTEC, Math.PI / 2) + cislo(4, B, ROZTEC, (2.5 * Math.PI) / 4) + cislo(5, B, 2.17, 0.8) + '</svg>';
}
