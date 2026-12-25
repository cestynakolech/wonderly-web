// Obrázek pro prohlížeč bez 3D: nahoře pořadí planet na drahách, dole skutečné poměry velikostí.
import { PLANETY } from './data.js';

const N = { merkur: ['Merkur', '#a9a59e'], venuse: ['Venuše', '#e6c36a'], zeme: ['Země', '#3f8fd8'], mars: ['Mars', '#d2643a'], jupiter: ['Jupiter', '#d9a679'], saturn: ['Saturn', '#e3c272'], uran: ['Uran', '#7fd3d6'], neptun: ['Neptun', '#5474e0'] };
const text = (x, y, s, kotva = 'middle', v = 17, b = '#ffffff') => `<text x="${x}" y="${y}" text-anchor="${kotva}" font-size="${v}" font-weight="700" fill="${b}">${s}</text>`;

export function nahrada() {
	const x = [128, 188, 248, 308, 416, 512, 608, 700], r = [6, 9, 9, 7, 24, 19, 15, 15], Y = 118;
	const drahy = x.map((q) => `<path d="M${q + 5} 84 Q${q + 21} ${Y} ${q + 5} 152" fill="none" stroke="#5f6fa8" stroke-width="2"/>`).join('');
	// prstenec: zadní polovina za planetou, přední před ní
	const pul = (cx, cy, q, predni) => { const a = (q * 2.1).toFixed(1), b = (q * 0.6).toFixed(1); return `<path d="M${(cx - a).toFixed(1)} ${cy} A${a} ${b} 0 0 ${predni ? 0 : 1} ${(+cx + +a).toFixed(1)} ${cy}" fill="none" stroke="#f3e2b0" stroke-width="${Math.max(2, q * 0.22).toFixed(1)}" transform="rotate(-14 ${cx} ${cy})"/>`; };
	const koule = (p, cx, cy, q) => (p.id === 'saturn' ? pul(cx, cy, q, false) : '') + `<circle cx="${cx}" cy="${cy}" r="${(+q).toFixed(1)}" fill="${N[p.id][1]}"/>` + (p.id === 'saturn' ? pul(cx, cy, q, true) : '');
	const rada = PLANETY.map((p, i) => `${koule(p, x[i] + 13, Y, r[i])}${text(x[i] + 13, i % 2 ? 180 : 74, `${i + 1} ${N[p.id][0]}`, 'middle', 16)}`).join('');
	const k = 58 / 139.8; let kx = 70; // Jupiter má poloměr 58
	const velke = PLANETY.map((p) => {
		const q = p.D * k, mez = p.id === 'saturn' ? q * 1.2 : 0, cx = kx + q + mez; kx = cx + q + mez + 24;
		return { ...p, q, cx };
	});
	const dole = velke.map((p, i) => `${koule(p, p.cx.toFixed(1), 330, p.q)}${text(p.cx.toFixed(1), i < 4 ? 368 : 412, i + 1, 'middle', 16)}`).join('');
	return `<svg viewBox="0 0 780 430" role="img" aria-label="Nahoře Slunce a osm planet v pořadí od Slunce, dole planety ve správném poměru velikostí"><rect width="780" height="430" fill="#0d1226"/>
<circle cx="10" cy="${Y}" r="72" fill="#ffc93c"/>${text(40, Y + 6, 'Slunce', 'middle', 17, '#2b2a26')}${drahy}${rada}
<line x1="20" y1="222" x2="760" y2="222" stroke="#5f6fa8" stroke-width="2"/>${text(20, 250, 'Velikosti planet ve správném poměru:', 'start')}${dole}${text(20, 24, 'Pořadí od Slunce, vzdálenosti a velikosti nejsou v měřítku:', 'start')}</svg>`;
}
