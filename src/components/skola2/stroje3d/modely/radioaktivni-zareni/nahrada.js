// Náhradní obrázek bez WebGL: tři druhy záření a tři desky při pohledu ze strany. Co kterou deskou projde, říká zareni.js.
import { projde } from './zareni.js';

const INK = '#2b2a26', B = { alfa: '#c92a2a', beta: '#1864ab', gama: '#5f3dc4' };
const text = (x, y, t, b = INK, v = 22, kde = 'middle') => `<text x="${x}" y="${y}" text-anchor="${kde}" font-size="${v}" font-weight="bold" fill="${b}">${t}</text>`;
const DESKY = [['papir', 300, 6, '#ffffff', 'papír'], ['hlinik', 430, 16, '#ced4da', 'hliník'], ['olovo', 570, 54, '#748094', 'silné olovo']];
const kulicka = (x, y, r, b, z = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${b}" stroke="${INK}" stroke-width="1.5"/>${z && text(x, y + 5, z, '#fff', 15)}`;
const ZNACKA = {
	alfa: (x, y) => kulicka(x - 7, y - 7, 9, B.alfa, '+') + kulicka(x + 7, y + 7, 9, B.alfa, '+') + kulicka(x + 7, y - 7, 9, '#adb5bd') + kulicka(x - 7, y + 7, 9, '#adb5bd'),
	beta: (x, y) => kulicka(x, y, 8, B.beta, '−'),
	gama: (x, y) => `<path d="M${x - 30},${y}${'q5,-14 10,0t10,0'.repeat(3)}" fill="none" stroke="${B.gama}" stroke-width="4"/>`,
};
const sipka = (x0, x1, y, b, w) => `<path d="M${x0},${y}H${x1}" stroke="${b}" stroke-width="${w}"/><path d="M${x1 + 12},${y}l-14,-8v16z" fill="${b}"/>`;

function rada(druh, y, nazev) {
	let x = 130, out = ''; const b = B[druh];
	let sila = 7;
	for (const [id, dx, sirka] of DESKY) {
		const p = projde(druh, id);
		if (p === 0) return out + `<path d="M${x},${y}H${dx - 2}" stroke="${b}" stroke-width="${sila}"/>` + celo(druh, y, nazev);
		out += `<path d="M${x},${y}H${dx}" stroke="${b}" stroke-width="${sila}"/>`; if (p < 1) sila = 2.5; else out += `<path d="M${dx},${y}h${sirka}" stroke="${b}" stroke-width="${sila}" stroke-dasharray="5 4"/>`; x = dx + sirka;
	}
	return out + sipka(x, 740, y, b, sila) + celo(druh, y, nazev);
}
const celo = (druh, y, nazev) => `<circle cx="105" cy="${y}" r="24" fill="#ffd43b" stroke="${INK}" stroke-width="2.5"/>${text(105, y + 9, { alfa: 'α', beta: 'β⁻', gama: 'γ' }[druh], INK, 26)}${text(105, y + 50, nazev, B[druh], 21)}${ZNACKA[druh](215, y - 32)}`;
export const nahrada = () => `<svg viewBox="0 0 800 440" role="img" aria-label="Záření alfa zastaví papír. Záření beta projde papírem a zastaví ho hliník. Záření gama projde papírem i hliníkem a silné olovo ho výrazně zeslabí, část projde.">${DESKY.map(([, x, w, b, t]) => `<rect x="${x}" y="48" width="${w}" height="350" fill="${b}" stroke="${INK}" stroke-width="2"/>${text(x + w / 2, 36, t)}`).join('')}${rada('alfa', 110, 'alfa')}${rada('beta', 225, 'beta minus')}${rada('gama', 340, 'gama')}${text(750, 312, 'část', B.gama, 20)}${text(750, 376, 'projde', B.gama, 20)}</svg>`;
