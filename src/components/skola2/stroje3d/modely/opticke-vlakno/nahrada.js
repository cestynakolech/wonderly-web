// Náhradní obrázek bez WebGL: čtyři případy na rozhraní a ohnuté vlákno. Úhly a cesty počítá fyzika.js.
import * as F from './fyzika.js';

const INK = '#2b2a26', f = (x) => x.toFixed(1);
const text = (x, y, t, b = INK, v = 24, a = 'middle') => `<text x="${f(x)}" y="${f(y)}" text-anchor="${a}" font-size="${v}" font-weight="bold" fill="${b}">${t}</text>`;
const cara = (body, b = '#e8590c', w = 5) => `<polyline points="${body.map((p) => p.map(f).join(',')).join(' ')}" fill="none" stroke="${b}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const sipka = ([x0, y0], [x1, y1], t = 0.6) => `<path d="M-11,-9L11,0L-11,9Z" fill="#e8590c" transform="translate(${f(x0 + (x1 - x0) * t)} ${f(y0 + (y1 - y0) * t)}) rotate(${f((Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI)})"/>`;
function pripad(x, y, dilky, ven, nadpis) {
	const m = 42, r = F.rozhrani(dilky, ven), p = ([a, b]) => [x + a * m, y - b * m], R = F.SKLO_R * m, s = ven ? -1 : 1;
	const vysec = (u, sx, sy, b, r0 = 34) => { const w = u * F.RAD; return u > 0 ? `<path d="M${f(x)},${f(y)}V${f(y - sy * r0)}A${r0},${r0} 0 0,${sx * sy > 0 ? 1 : 0} ${f(x + sx * r0 * Math.sin(w))},${f(y - sy * r0 * Math.cos(w))}Z" fill="${b}"/>` : ''; };
	const pismeno = (z, u, sx, sy, b) => { if (!u) return ''; const w = (u > 80 ? 45 : u + 15) * F.RAD, d = u > 80 ? 60 : 72; return text(x + sx * d * Math.sin(w), y - sy * d * Math.cos(w) + 9, z, b, 26); };
	return text(x, y - 142, nadpis, INK, 25) + `<path d="M${f(x - R)},${f(y)}A${f(R)},${f(R)} 0 0,0 ${f(x + R)},${f(y)}Z" fill="#c5f6fa" stroke="#0c8599" stroke-width="3"/>`
		+ vysec(r.alfa, -1, s, '#b197fc') + (r.beta ? vysec(r.beta, 1, -s, '#ffc078') : '')
		+ `<line x1="${x}" y1="${y - 112}" x2="${x}" y2="${y + 112}" stroke="${INK}" stroke-width="2.5" stroke-dasharray="9 7"/>`
		+ cara([...r.dopad.map((u) => p(u[0])), [x, y]]) + cara([[x, y], ...r.odchod.map((u) => p(u[1]))]) + sipka(p(r.dopad.at(-1)[0]), [x, y], 0.45) + sipka([x, y], p(r.odchod[0][1]))
		+ pismeno('α', r.alfa, -1, s, '#5f3dc4') + pismeno('β', r.beta, 1, -s, '#a84300')
		+ text(x + (ven ? -64 : 72), y - 76, 'vzduch', INK, 21) + text(x + (ven ? 28 : -34), y + 66, 'sklo', '#0b5c6b', 21);
}
function vlakno(x, y, m) {
	const o = 120, v = F.vlakno(o), p = ([a, b]) => [x + a * m, y - b * m], osa = Array.from({ length: 61 }, (_, i) => p(F.osa((i / 60) * F.DELKA, o).bod));
	const b = [v.zacatek, ...v.body, v.vystup.konec].map(p);
	const cela = [0, F.DELKA].map((s) => F.osa(s, o)).map((q) => cara([-1, 1].map((z) => p([q.bod[0] + z * q.ven[0] * F.A, q.bod[1] + z * q.ven[1] * F.A])), '#0c8599', 3)).join('');
	return cara(osa, '#0c8599', 2 * F.A * m + 5).replaceAll('round', 'butt').replace('stroke-linejoin="butt"', 'stroke-linejoin="round"') + cara(osa, '#c5f6fa', 2 * F.A * m).replaceAll('round', 'butt').replace('stroke-linejoin="butt"', 'stroke-linejoin="round"') + cela + cara(b, '#e8590c', 4) + sipka(b[0], b[1]) + sipka(b.at(-2), b.at(-1))
		+ v.odrazy.map((q) => `<circle cx="${f(p(q.bod)[0])}" cy="${f(p(q.bod)[1])}" r="7" fill="#7048e8"/>`).join('');
}
export const nahrada = () => `<svg viewBox="0 0 860 940" role="img" aria-label="Lom ke kolmici ze vzduchu do skla, lom od kolmice ze skla do vzduchu, mezní úhel, kdy paprsek běží podél rozhraní, a úplný odraz. Dole paprsek prochází ohnutým optickým vláknem a na stěnách se úplně odráží.">`
	+ pripad(220, 170, 50, false, 'Lom ke kolmici') + pripad(640, 170, 30, true, 'Lom od kolmice') + pripad(220, 470, 42, true, 'Mezní úhel: β = 90°') + pripad(640, 470, 56, true, 'Úplný odraz')
	+ text(430, 640, 'Optické vlákno: úplný odraz se opakuje', INK, 25) + vlakno(430, 690, 78) + '</svg>';
