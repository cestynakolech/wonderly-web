// Náhradní obrázky bez WebGL. Rozměry a síly jsou z fyzika.js, stejné jako ve 3D modelu.
import * as F from './fyzika.js';

const OBR = '#2b2a26', C = `stroke="${OBR}" stroke-width="2"`;
/** Kreslení v souřadnicích modelu: posun, měřítko, zem. */
const papir = (px, m, zem) => {
	const X = (x) => +(px + x * m).toFixed(1), Y = (y) => +(zem - y * m).toFixed(1);
	const o = (x0, x1, y0, y1, b, navic = C) => `<rect x="${X(x0)}" y="${Y(y1)}" width="${((x1 - x0) * m).toFixed(1)}" height="${((y1 - y0) * m).toFixed(1)}" fill="${b}" ${navic}/>`;
	const sipka = (x0, y0, x1, y1, b, w) => { const d = Math.hypot(x1 - x0, y1 - y0), [u, v] = [(x1 - x0) / d, (y1 - y0) / d], h = Math.min(w * 2.4 / m, d * 0.6), [a, c] = [x1 - u * h, y1 - v * h], s = (w * 1.6) / m; return `<path d="M${X(x0)},${Y(y0)} L${X(a)},${Y(c)}" stroke="${b}" stroke-width="${w}"/><polygon points="${X(x1)},${Y(y1)} ${X(a - v * s)},${Y(c + u * s)} ${X(a + v * s)},${Y(c - u * s)}" fill="${b}"/>`; };
	const text = (x, y, t, b = OBR, vel = 19, kotva = 'middle') => `<text x="${X(x)}" y="${Y(y)}" text-anchor="${kotva}" font-size="${vel}" font-weight="bold" fill="${b}">${t}</text>`;
	const cislo = (n, x, y) => `<circle cx="${X(x)}" cy="${Y(y)}" r="13" fill="#fff" ${C}/><text x="${X(x)}" y="${Y(y) + 6}" text-anchor="middle" font-size="17" font-weight="bold" fill="${OBR}">${n}</text>`;
	const nadoba = (nx, H, okraj) => o(-nx, nx, 0, H, '#a5d8ff', '') + `<path d="M${X(-nx)},${Y(okraj)} V${Y(0)} H${X(nx)} V${Y(okraj)}" fill="none" stroke="${OBR}" stroke-width="4"/>`;
	return { X, Y, o, sipka, text, cislo, nadoba };
};
const svg = (popis, v, obsah) => `<svg viewBox="0 0 860 ${v}" role="img" aria-label="${popis} Díly jsou očíslované.">${obsah}</svg>`;
const G = '#d6263c', VZ = '#1864ab', TL = '#7048e8', index = (z) => `F<tspan font-size="14" dy="5">${z}</tspan>`;

function silomer() {
	const T = F.T, jeden = (f, px, cisla) => {
		const q = F.silomer(f, 'voda'), p = papir(px, 62, 425), t = q.y + T.h, sil = t + 0.55, natah = q.F * 0.006;
		let s = p.nadoba(T.nx, q.H, T.okraj) + `<path d="M${p.X(0)},${p.Y(t)} V${p.Y(sil + 0.9)}" stroke="${OBR}" stroke-width="3"/>` + p.o(-0.24, 0.24, sil, sil + 1, '#fff') + p.o(-0.16, 0.16, sil + 0.78 - natah, sil + 0.86 - natah, '#e8590c', '') + p.o(-T.x, T.x, q.y, t, '#f2a531');
		if (q.d) {
			s += `<path d="M${p.X(-T.nx)},${p.Y(T.H0)} H${p.X(T.nx)}" stroke="#e8590c" stroke-width="2.5" stroke-dasharray="7 5"/>`;
			for (const x of [-0.5, 0.5]) { const a = (q.H - t) * T.tlak + 0.12, b = (q.H - q.y) * T.tlak + 0.12; s += p.sipka(x, t + a, x, t, TL, 4) + p.sipka(x, q.y - b, x, q.y, TL, 4); }
			for (const h of [0.25, 0.75]) { const a = (q.H - q.y - h) * T.tlak + 0.12; s += p.sipka(-T.x - a, q.y + h, -T.x, q.y + h, TL, 4) + p.sipka(T.x + a, q.y + h, T.x, q.y + h, TL, 4); }
			s += p.sipka(0, q.tezisteVody, 0, q.tezisteVody + q.Fvz * T.sila, VZ, 8) + p.text(0.62, q.tezisteVody + 0.12, `${index('vz')}`, VZ, 21);
		}
		s += p.sipka(0, q.teziste, 0, q.teziste - T.Fg * T.sila, G, 7) + p.text(0.3, q.y - 0.95, index('g'), G, 21, 'start') + p.text(0.45, sil + 0.4, `${Math.round(q.F)} N`, OBR, 23, 'start');
		return s + (cisla ? p.cislo(1, -0.55, q.y + 0.5) + p.cislo(2, -1.35, 0.45) + p.cislo(3, -0.55, sil + 0.5) + p.cislo(4, T.nx + 0.35, 1.5) : '');
	};
	return svg('Těleso na siloměru na vzduchu a ponořené ve vodě. Na vzduchu siloměr ukazuje 70 N, ve vodě 40 N. Šipky ukazují, že voda tlačí zdola silněji než shora.', 460, jeden(0, 215) + jeden(F.T_KROKY.vztlak, 620, true));
}
function kvadry(sily) {
	const P = F.P, jeden = (v, px) => {
		const q = F.plovani(0.62, v), p = papir(px, 58, 270), b = { drevo: '#e08a3c', stejny: '#51b36b', hlinik: '#adb5bd' };
		return p.nadoba(P.nx, q.H, P.okraj) + q.kvadry.map((k, i) => { const x = P.x[k.id]; return p.o(x - 0.05, x + 0.05, P.drzak.nahore, P.okraj + 0.75, '#5c6670', '') + p.o(x - P.drzak.rd, x + P.drzak.rd, P.drzak.nahore, P.drzak.nahore + 0.1, '#e8590c') + p.o(x - P.a, x + P.a, k.y, k.y + P.h, b[k.id])
			+ (sily ? p.sipka(x, k.tezisteVody, x, k.tezisteVody + k.Fvz * P.sila, VZ, 7) + p.sipka(x, k.teziste, x, k.teziste - k.Fg * P.sila, G, 6) : '') + (v === 'voda' ? p.cislo(i + 1, x - 0.42, k.y + 0.45) : ''); }).join('')
			+ (v === 'voda' ? p.cislo(4, -1, 0.4) + p.cislo(5, P.nx, 3.75) + p.cislo(6, 0.4, 4) : '') + p.text(0, -0.6 - (sily ? 0.6 : 0), v === 'voda' ? 'voda' : 'slaná voda', OBR, 23);
	};
	return svg(`Tři stejně velké kvádry ve vodě a ve slané vodě. Dřevo plove, hliník leží na dně. Prostřední kvádr se ve vodě vznáší, ve slané vodě plove.${sily ? ' Červené šipky jsou tíhové síly, modré vztlakové.' : ''}`, sily ? 370 : 330, jeden('voda', 215) + jeden('slana', 645));
}
function objem() {
	const O = F.O, jeden = (f, px, v, cisla) => {
		const q = F.valec(f, v), p = papir(px, 62, 385), k = F.KAMEN.b, vyska = [];
		for (let i = 0; i < 28; i++) { const u = (i * 2 * Math.PI) / 28, r = k.reduce((m, b) => Math.max(m, b[0] * Math.cos(u) + b[1] * Math.sin(u)), 0); vyska.push([r * Math.cos(u), r * Math.sin(u)]); }
		let s = p.o(-O.R, O.R, 0, q.H, '#a5d8ff', '') + `<path d="M${p.X(0)},${p.Y(q.y + 0.9)} V${p.Y(O.okraj)}" stroke="${OBR}" stroke-width="2"/><polygon points="${vyska.map(([x, y]) => `${p.X(x)},${p.Y(q.y + y)}`).join(' ')}" fill="#a1887f" ${C}/>`;
		for (let ml = 0; ml <= O.rozsah; ml += O.dilek) { const y = ml * O.ml, velky = ml % 50 === 0; s += `<path d="M${p.X(-O.R)},${p.Y(y)} h${velky ? 24 : 13}" stroke="${OBR}" stroke-width="${velky ? 3 : 1.5}"/>` + (velky && ml ? p.text(-O.R - 0.12, y - 0.08, ml, OBR, 15, 'end') : ''); }
		s += `<path d="M${p.X(-O.R)},${p.Y(O.okraj)} V${p.Y(0)} H${p.X(O.R)} V${p.Y(O.okraj)}" fill="none" stroke="${OBR}" stroke-width="4"/>` + p.o(-1.5, 1.5, -0.18, 0, '#868e96');
		const [ex, ey] = q.oko; s += `<path d="M${p.X(ex)},${p.Y(ey)} L${p.X(0)},${p.Y(q.H)}" stroke="#e8590c" stroke-width="3"/><ellipse cx="${p.X(ex)}" cy="${p.Y(ey)}" rx="24" ry="15" fill="#fff" ${C}/><circle cx="${p.X(ex) + 9}" cy="${p.Y(ey)}" r="8" fill="#4263eb" ${C}/>`;
		return s + (cisla ? p.cislo(1, 0, q.y) + p.cislo(2, 0.6, 0.35) + p.cislo(3, 1.35, 4.6) + p.cislo(4, ex, ey + 0.55) : '');
	};
	const popisek = (x, y, t, b = OBR) => `<text x="${x}" y="${y}" font-size="22" font-weight="bold" fill="${b}" text-anchor="middle">${t}</text>`;
	return svg('Odměrný válec před ponořením kamene a po něm. Hladina stoupla ze 120 ml na 160 ml. Oko je v úrovni hladiny.', 420, jeden(0, 265, 'zprima') + jeden(0.5, 690, 'zprima', true) + popisek(110, 190, 'V₁ = 120 ml') + popisek(530, 260, 'V₂ = 160 ml'));
}
export const nahrada = (n) => ({ silomer, plovani: () => kvadry(true), hustota: () => kvadry(false), objem })[n]();
