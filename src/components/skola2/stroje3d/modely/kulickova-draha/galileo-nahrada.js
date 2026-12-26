// Galileův pokus: náhradní obrázek bez WebGL. Polohy kuliček po každé sekundě jsou z výpočtu.
import { ujeto, sinSklonu, DRAHA } from './galileo-vypocet.js';

const INK = '#2b2a26', f = (x) => x.toFixed(1), V = 'mirny', M = 150, KR = 21;
const text = (x, y, t, v = 26, kde = 'middle') => `<text x="${f(x)}" y="${f(y)}" text-anchor="${kde}" font-size="${v}" font-weight="bold" fill="${INK}">${t}</text>`;
export function nahrada() {
	const s0 = sinSklonu(V), c0 = Math.sqrt(1 - s0 * s0);
	// s = metry od startu, z = 0 vpředu až 1 vzadu, h = body kolmo nad prknem
	const b = (s, z, h = 0) => [125 + s * M * c0 + z * 40 + h * s0, 205 + s * M * s0 - z * 90 - h * c0];
	const mnoho = (...q) => q.map((p) => p.map(f).join(',')).join(' ');
	const plocha = (q, barva) => `<polygon points="${mnoho(...q)}" fill="${barva}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
	const A = -0.3, B = DRAHA + 0.32, dolu = ([x, y], o = 40) => [x, y + o], zem = 205 + B * M * s0 + 40;
	const kovova = (x, y) => `<circle cx="${f(x)}" cy="${f(y)}" r="${KR}" fill="#adb5bd" stroke="${INK}" stroke-width="3"/><path d="M${f(x - KR)} ${f(y)}H${f(x + KR)}M${f(x)} ${f(y - KR)}V${f(y + KR)}" stroke="${INK}" stroke-width="4"/>`;
	const drevena = (x, y) => `<circle cx="${f(x)}" cy="${f(y)}" r="${KR}" fill="#f0b429" stroke="${INK}" stroke-width="3"/><path d="M${f(x - KR)} ${f(y)}H${f(x + KR)}" stroke="#7a3e00" stroke-width="9"/>`;
	const casy = [0, 1, 2, 3, 4], koule = (z, kresli) => casy.map((t) => kresli(...b(ujeto(V, t), z, KR))).join('');
	const popisky = casy.map((t) => { const [x, y] = b(ujeto(V, t), 1); return text(x + ([-22, 14][t] ?? 0), y - 34, t ? `po ${t}\u00a0s` : 'start'); }).join('');
	const metry = [1, 2, 3, 4].map((m) => { const [x, y] = b(m, 0); return `<path d="M${f(x)} ${f(y)}v10" stroke="${INK}" stroke-width="3"/>` + text(x, y + 34, m + '\u00a0m', 26); }).join('');
	const noha = (z) => { const [x, y] = b(-0.1, z); return `<path d="M${f(x)} ${f(y + 30)}V${f(zem - z * 60)}" stroke="#8a5a2b" stroke-width="12"/>`; };
	return `<svg viewBox="0 0 860 330" role="img" aria-label="Nakloněné prkno se dvěma dráhami. Těžká kovová a lehká dřevěná kulička vyjely naráz a po každé sekundě jsou stejně daleko. K zarážce, 4\u00a0metry od startu, dorazí obě za 4\u00a0sekundy.">${noha(1)}${noha(0)}${plocha([b(A, 0), b(B, 0), b(B, 1), b(A, 1)], '#e8bd86')}${plocha([b(A, 0), b(B, 0), dolu(b(B, 0)), dolu(b(A, 0))], '#fdfcf7')}<path d="M${b(A, 0.5).map(f).join(' ')}L${b(B, 0.5).map(f).join(' ')}" stroke="#8a5a2b" stroke-width="4"/>${koule(0.75, kovova)}${koule(0.25, drevena)}${plocha([b(DRAHA + 0.15, 0), b(DRAHA + 0.15, 1), b(DRAHA + 0.15, 1, 26), b(DRAHA + 0.15, 0, 26)], '#c92a2a')}${metry}${popisky}${text(66, b(A, 0.75)[1] + 2, 'těžká', 25)}${text(48, b(A, 0.25)[1] + 6, 'lehká', 25)}</svg>`;
}
