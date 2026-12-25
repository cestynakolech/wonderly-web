// Náhradní obrázek bez WebGL: kout, rovné zrcadlo a celá odrazka. Dráhy paprsků počítá fyzika.js.
import * as F from './fyzika.js';

const INK = '#2b2a26', BARVY = ['#c3fae8', '#d0ebff', '#e5dbff'];
const text = (x, y, t, v = 24) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${v}" font-weight="bold" fill="${INK}">${t}</text>`;

function obraz(varianta, nat, X, Y, m, [az, el]) {
	const [A, E] = [az, el].map((x) => (x * Math.PI) / 180), vpravo = [Math.cos(A), 0, -Math.sin(A)], nahoru = [-Math.sin(A) * Math.sin(E), Math.cos(E), -Math.cos(A) * Math.sin(E)], k = [Math.sin(A) * Math.cos(E), Math.sin(E), Math.cos(A) * Math.cos(E)];
	const p = (b) => [X + F.skal(b, vpravo) * m, Y - F.skal(b, nahoru) * m], s = (b) => p(b).map((x) => x.toFixed(1)).join(',');
	const mnoho = (body, barva, sirka = 1.5) => `<polygon points="${body.map(s).join(' ')}" fill="${barva}" stroke="${INK}" stroke-width="${sirka}" stroke-linejoin="round"/>`;
	const kruh = (x, r) => Array.from({ length: 40 }, (_, i) => [x, r * Math.cos((i * Math.PI) / 20), r * Math.sin((i * Math.PI) / 20)]);
	const zada = varianta === 'odrazka' ? mnoho(kruh(0.1, 2.5).map((b) => F.otoc(b, nat)), '#b86a6a') : '';
	const plochy = F.PLOCHY[varianta].map((q) => { const [a, u, v] = [q.roh, q.u, q.v].map((x) => F.otoc(x, nat)), b = [a, F.plus(a, F.krat(u, q.a)), F.plus(a, F.plus(F.krat(u, q.a), F.krat(v, q.a))), F.plus(a, F.krat(v, q.a))]; return { h: b.reduce((z, x) => z + F.skal(x, k), 0), t: mnoho(b, varianta === 'zrcadlo' ? BARVY[1] : BARVY[q.id]) }; }).sort((a, b) => a.h - b.h).map((x) => x.t).join('');
	const paprsky = F.STARTY[varianta].map((z) => {
		const { body } = F.draha(varianta, nat, z), sipky = body.slice(1).map((b, i) => { const a = body[i], [x0, y0] = p(a), [x1, y1] = p(b); return Math.hypot(x1 - x0, y1 - y0) < 40 ? '' : `<path d="M-8,-9L12,0L-8,9Z" fill="#d9480f" transform="translate(${((x0 + x1) / 2).toFixed(1)} ${((y0 + y1) / 2).toFixed(1)}) rotate(${((Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI).toFixed(1)})"/>`; }).join('');
		return `<polyline points="${body.map(s).join(' ')}" fill="none" stroke="#d9480f" stroke-width="4" stroke-linejoin="round"/>${sipky}`;
	}).join('');
	return zada + plochy + paprsky + mnoho(kruh(F.SKLO, F.SVETLOMET_R), '#ffe066', 2) + mnoho(kruh(F.SKLO - 0.5, F.SVETLOMET_R * 0.8), '#66707c', 2);
}
export const nahrada = () => `<svg viewBox="0 0 860 1080" role="img" aria-label="Tři obrázky pod sebou. Do natočeného koutu dopadne paprsek, třikrát se odrazí a vrátí se ke světlometu. Od natočeného rovného zrcadla se odrazí jinam. Celá odrazka z drobných koutů vrátí tři paprsky zpátky.">${text(430, 36, 'Natočený kout: paprsek se vrací ke světlometu')}${obraz('kout', 15, 610, 180, 68, [-56, 12])}${text(430, 366, 'Natočené zrcadlo: paprsek letí jinam')}${obraz('zrcadlo', 15, 640, 498, 68, [-28, 40])}${text(430, 752, 'Celá odrazka: každý kout vrací svůj paprsek')}${obraz('odrazka', 15, 590, 916, 58, [-56, 12])}</svg>`;
