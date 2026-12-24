// Náhradní obrázek (řez) bez WebGL; kreslí se ze stejných profilů jako 3D model.
import { PROFILY as P, STUPNE } from './profily.js';

export function nahrada() {
	const m = 90, X = (x) => Math.round((x + 4.2) * m), Y = (r) => Math.round(260 - r * m);
	const tvar = (p, barva) => [1, -1].map((s) => `<polygon points="${p.map(([x, r]) => X(x) + ',' + Y(s * r)).join(' ')}" fill="${barva}" stroke="#2b2a26" stroke-width="2" stroke-linejoin="round"/>`).join('');
	const list = (x, r0, r1, w, barva) => tvar([[x - w, r0], [x + w * 0.7, r1], [x + w, r1], [x + w * 0.6, r0]], barva);
	const cislo = (n, x, r) => `<circle cx="${X(x)}" cy="${Y(r)}" r="17" fill="#fff" stroke="#2b2a26" stroke-width="2.5"/><text x="${X(x)}" y="${Y(r) + 7}" text-anchor="middle" font-size="21" font-weight="bold" fill="#2b2a26">${n}</text>`;
	const sipka = (x, r, d, b) => `<path d="M${X(x)},${Y(r)} h${d - 12}" stroke="${b}" stroke-width="7"/><polygon points="${X(x) + d + 6},${Y(r)} ${X(x) + d - 14},${Y(r) - 11} ${X(x) + d - 14},${Y(r) + 11}" fill="${b}"/>`;
	return `<svg viewBox="0 0 810 520" role="img" aria-label="Řez proudovým motorem s očíslovanými díly">`
		+ tvar(P.hridel, '#a9b0b7') + tvar(P.bubenKompresoru, '#a5c8ea') + STUPNE.map((s) => list(s.x, s.r0, s.r1, s.tetiva / 2, '#4c8fd0')).join('')
		+ tvar(P.kuzelVpredu, '#6f8296') + tvar(P.nabojDmychadla, '#6f8296') + list(-1.68, 0.55, 2.02, 0.24, '#6f8296')
		+ tvar([[1.0, 0.6], [1.0, 0.97], [1.86, 0.95], [1.86, 0.6]], '#ffd8a8') + tvar(P.vlozkaVnejsi, '#d9813f') + tvar(P.vlozkaVnitrni, '#d9813f')
		+ tvar(P.diskTurbiny1, '#c9bbf2') + tvar(P.diskTurbiny2, '#c9bbf2') + list(2.12, 0.6, 1.1, 0.1, '#9a7fe0') + list(2.44, 0.6, 1.12, 0.1, '#9a7fe0')
		+ tvar(P.kuzelVzadu, '#8a7468') + tvar(P.tryska, '#8a7468') + tvar(P.skrin, '#b7c6bd') + tvar(P.plast, '#dfe5ea') + tvar(P.nabeh, '#a9b0b7')
		+ [1.6, 0.8, -0.8, -1.6].map((r) => sipka(-4.1, r, 80, '#1971c2')).join('') + [1.5, -1.5].map((r) => sipka(4.05, r, 58, '#1971c2')).join('') + [0.42, -0.42].map((r) => sipka(4.05, r, 58, '#d9480f')).join('')
		+ cislo(1, -0.1, 2.15) + cislo(2, -1.68, 1.4) + cislo(3, -0.2, 0.85) + cislo(4, 1.43, 0.78) + cislo(5, 2.28, 0.85) + cislo(6, 3.35, 1.0) + cislo(7, 1.4, 0) + cislo(8, 0.45, -1.25)
		+ '</svg>';
}
