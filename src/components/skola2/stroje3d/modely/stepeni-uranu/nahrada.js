// Náhradní obrázek bez WebGL: štěpení, řetězová reakce a slučování. Kuličky jsou nakreslené jen u slučování, proto jsou u velkých jader čísla.
import { URAN, BARYUM, KRYPTON, NEUTRON, NOVYCH, KOLA } from './vypocet.js';
const INK = '#2b2a26', kruh = (x, y, r, b) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${b}" stroke="${INK}" stroke-width="2"/>`;
const text = (x, y, s, v = 22, kde = 'middle') => `<text x="${x}" y="${y}" text-anchor="${kde}" font-size="${v}" font-weight="bold" fill="${INK}">${s}</text>`;
const n = (x, y, r = 9) => kruh(x, y, r, '#adb5bd'), p = (x, y, r = 9) => kruh(x, y, r, '#c92a2a') + `<path d="M${x - r * 0.55},${y}h${r * 1.1}M${x},${y - r * 0.55}v${r * 1.1}" stroke="#fff" stroke-width="3"/>`;
const sipka = (x1, y1, x2, y2) => { const l = Math.hypot(x2 - x1, y2 - y1), a = (x2 - x1) / l, b = (y2 - y1) / l, z = (q, w) => `${(x2 - a * q - b * w).toFixed(1)},${(y2 - b * q + a * w).toFixed(1)}`; return `<path d="M${x1},${y1}L${z(10, 0)}" stroke="#e8590c" stroke-width="4"/><path d="M${x2},${y2}L${z(14, 7)}L${z(14, -7)}z" fill="#e8590c"/>`; };
const uran = (x, y, r) => kruh(x, y, r, '#37b24d');
const nadpis = (y, s) => text(20, y, s, 24, 'start');

export function nahrada() {
	const stepeni = nadpis(34, 'Štěpení') + n(60, 130) + text(60, 110, 'neutron', 20) + sipka(76, 130, 118, 130) + uran(190, 130, 60) + text(190, 126, 'uran', 22) + text(190, 152, URAN.A) + sipka(266, 130, 316, 130)
		+ kruh(392, 146, 47, '#ff8787') + text(392, 142, 'baryum', 20) + text(392, 166, BARYUM.A) + kruh(516, 116, 40, '#ffa94d') + text(516, 112, 'krypton', 19) + text(516, 136, KRYPTON.A)
		+ [[452, 66, 470, 30], [592, 130, 634, 142], [462, 186, 480, 214]].map(([a, b, c, d]) => n(a, b) + sipka(a + (c - a) * 0.4, b + (d - b) * 0.4, c, d)).join('') + text(668, 100, `a ${NOVYCH} neutrony`, 20);
	const kola = [[70, [345]], [300, [285, 345, 405]], [560, [265, 285, 305, 325, 345, 365, 385, 405, 425]]]; let retez = nadpis(246, 'Řetězová reakce');
	kola.forEach(([x, ys], k) => { const r = [20, 17, 8][k]; if (k < 2) ys.forEach((y, i) => { for (let j = 0; j < NOVYCH; j++) retez += sipka(x + r + 6, y, kola[k + 1][0] - 24, kola[k + 1][1][i * NOVYCH + j]); }); ys.forEach((y) => { retez += uran(x, y, r); }); retez += text(x, 462, `${KOLA[k]} ${['jádro', 'jádra', 'jader'][k]}`); });
	const fuze = nadpis(500, 'Slučování') + p(84, 548, 17) + n(84, 582, 17) + text(84, 626, 'vodík') + sipka(116, 565, 160, 565) + sipka(262, 565, 218, 565) + n(294, 548, 17) + p(294, 582, 17) + n(324, 565, 17) + text(304, 626, 'vodík')
		+ text(388, 574, '→', 34) + p(462, 548, 17) + n(496, 548, 17) + n(462, 582, 17) + p(496, 582, 17) + text(479, 626, 'helium') + n(556, 565, 17) + sipka(580, 565, 618, 565) + text(576, 626, 'a neutron') + p(645, 552, 11) + text(663, 559, 'proton', 20, 'start') + n(645, 584, 11) + text(663, 591, 'neutron', 20, 'start');
	return `<svg viewBox="0 0 750 640" role="img" aria-label="Nahoře: neutron zasáhne jádro uranu ${URAN.A}, vznikne baryum ${BARYUM.A}, krypton ${KRYPTON.A} a ${NOVYCH} neutrony. Uprostřed: řetězová reakce, postupně se rozdělí ${KOLA.join(', ')} jader. Dole: dvě jádra vodíku se spojí v jádro helia a 1 neutron odletí.">${stepeni}${retez}${fuze}</svg>`;
}
