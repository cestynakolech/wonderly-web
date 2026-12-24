// Náhradní obrázek bez WebGL: řez parním strojem a turbínou. Poloha dílů se počítá stejně jako ve 3D modelu.
import { KX, CX, PUL, PIST, SEDLO, KANAL, USTI, VYFUK, DUTINA, OKRAJ, TV, CEP_X, CEP_Y, KOLA, TRYSKY, NABOJ, PLAST, polomer, cepKliky, cepOjnice, pist, soupatko, stredVystredniku } from './mechanika.js';

export function nahrada() {
	const m = 72, a = 80, cara = 'stroke="#2b2a26" stroke-width="2" stroke-linejoin="round"', OR = '#ffc99c', SE = '#ccd8e2';
	let Y0 = 285;
	const X = (x) => Math.round(400 + x * m), Y = (y) => Math.round(Y0 - y * m);
	const tvar = (body, b) => `<polygon points="${body.map(([x, y]) => X(x) + ',' + Y(y)).join(' ')}" fill="${b}" ${cara}/>`;
	const obd = (x0, y0, x1, y1, b) => tvar([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], b);
	const kruh = (x, y, r, b) => `<circle cx="${X(x)}" cy="${Y(y)}" r="${Math.round(r * m)}" fill="${b}" ${cara}/>`;
	const usecka = (x0, y0, x1, y1, w, b) => { const d = Math.hypot(x1 - x0, y1 - y0), nx = (-(y1 - y0) / d) * w, ny = ((x1 - x0) / d) * w; return tvar([[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]], b); };
	const sipka = (x0, y0, x1, y1, b, w = 6) => { const d = Math.hypot(x1 - x0, y1 - y0), u = (x1 - x0) / d, v = (y1 - y0) / d, h = 0.24, k = [x1 - u * h, y1 - v * h]; return `<path d="M${X(x0)},${Y(y0)} L${X(k[0])},${Y(k[1])}" stroke="${b}" stroke-width="${w}"/><polygon points="${[[x1, y1], [k[0] - v * 0.16, k[1] + u * 0.16], [k[0] + v * 0.16, k[1] - u * 0.16]].map(([x, y]) => X(x) + ',' + Y(y)).join(' ')}" fill="${b}"/>`; };
	const odkaz = (n, x, y, cx, cy) => `<path d="M${X(x)},${Y(y)} L${X(cx)},${Y(cy)}" stroke="#2b2a26" stroke-width="2"/><circle cx="${X(x)}" cy="${Y(y)}" r="16" fill="#fff" stroke="#2b2a26" stroke-width="2.5"/><text x="${X(x)}" y="${Y(y) + 7}" text-anchor="middle" font-size="20" font-weight="bold" fill="#2b2a26">${n}</text>`;
	const text = (x, y, t) => `<text x="${X(x)}" y="${Y(y)}" text-anchor="middle" font-size="20" font-weight="bold" fill="#2b2a26">${t}</text>`;
	const [kx, ky] = cepKliky(a), ox = cepOjnice(a), px = pist(a), v = CX + soupatko(a), [ex, ey] = stredVystredniku(a);
	const kanal = (s, b) => tvar([[USTI[0], 0.98], [USTI[1], 0.98], [USTI[1], 1.42], [KANAL[1], 1.7], [KANAL[1], SEDLO], [KANAL[0], SEDLO], [KANAL[0], 1.52], [USTI[0], 1.27]].map(([x, y]) => [CX + s * x, y]), b);
	let o = obd(CX - PUL - 0.18, -1.18, CX + PUL + 0.18, 1.18, '#c3ccd3') + obd(CX - 1.5, 1.18, CX + 1.5, SEDLO, '#c3ccd3')
		+ obd(CX - PUL, -1, px, 1, OR) + obd(px, -1, CX + PUL, 1, SE) + kanal(-1, OR) + kanal(1, SE)
		+ obd(CX - 1.25, SEDLO, CX + 1.25, 2.87, '#d98c5f') + obd(CX - 1.13, SEDLO, CX + 1.13, 2.75, OR) + obd(CX - 1, 2.75, CX - 0.6, 3.6, OR) + obd(CX - VYFUK, 1.55, CX + VYFUK, SEDLO, SE)
		+ obd(v + 0.6, TV - 0.06, CEP_X + soupatko(a), TV + 0.06, '#4c8fd0') + obd(v - DUTINA, SEDLO, v + DUTINA, 2.05, SE) + tvar([[v - OKRAJ, SEDLO], [v - DUTINA, SEDLO], [v - DUTINA, 2.05], [v + DUTINA, 2.05], [v + DUTINA, SEDLO], [v + OKRAJ, SEDLO], [v + OKRAJ, 2.28], [v - OKRAJ, 2.28]], '#4c8fd0')
		+ kruh(KX, 0, 2, '#5f9e6e') + kruh(KX, 0, 1.65, '#fff') + usecka(KX - 1.7, 0, KX + 1.7, 0, 0.09, '#5f9e6e') + usecka(KX, -1.7, KX, 1.7, 0.09, '#5f9e6e')
		+ usecka(CEP_X + soupatko(a), CEP_Y, ex, ey, 0.05, '#4c8fd0') + usecka(KX, 0, kx, ky, 0.24, '#cbbcf3') + kruh(KX, 0, 0.3, '#9a7fe0')
		+ obd(px, -0.1, ox - 0.2, 0.1, '#e0b354') + obd(px - PIST, -0.98, px + PIST, 0.98, '#e0b354') + obd(ox - 0.28, -0.26, ox + 0.28, 0.26, '#e0b354') + usecka(ox, 0, kx, ky, 0.11, '#9a7fe0') + kruh(kx, ky, 0.2, '#fff')
		+ sipka(CX - 1.25, 0.4, px - PIST - 0.05, 0.4, '#e8590c', 9) + sipka(CX - 0.8, 3.95, CX - 0.8, 3.1, '#e8590c')
		+ odkaz(1, CX + 0.9, 3.4, CX + 0.6, 2.8) + odkaz(2, CX + 2.1, 2.75, v + 0.5, 2.15) + odkaz(3, CX - 2.1, 1.5, CX - 1.5, 1.05) + odkaz(4, CX - 2.1, -0.6, px, -0.6) + odkaz(5, 0.9, -1.3, ox + 1, ky * 0.4) + odkaz(6, 4.9, 1.9, KX + 1.55, 1);
	Y0 = 700;
	const obal = (s) => tvar([[-3.6, s * 1.05], ...PLAST.map(([x, r]) => [x, s * r]), [1.1, s * 1.9], [1.1, s * 2.08], [0.1, s * 2.08], [-2.8, s * 1.22], [-3.6, s * 1.22]], '#c3ccd3');
	o += tvar([[-3.6, 1.05], ...PLAST, [1.1, 1.9], [1.1, -1.9], ...[...PLAST].reverse().map(([x, r]) => [x, -r]), [-3.6, -1.05]], '#fbe3cf') + obal(1) + obal(-1)
		+ obd(-3.5, 1.05, -2.9, 1.9, OR) + obd(0.2, -2.7, 1, -1.9, SE) + obd(-4.1, -0.18, 2, 0.18, '#9a7fe0') + obd(-2.75, -NABOJ, 0.05, NABOJ, '#cbbcf3')
		+ TRYSKY.flatMap((x) => [1, -1].map((s) => obd(x - 0.13, s * 0.75, x + 0.13, s * polomer(x), '#4c8fd0'))).join('') + KOLA.flatMap((x) => [1, -1].map((s) => obd(x - 0.15, s * NABOJ, x + 0.15, s * (polomer(x) - 0.05), '#e0b354'))).join('')
		+ obd(1.9, -1.05, 4, 1.05, '#5f9e6e') + sipka(-3.2, 2.5, -3.2, 1.3, '#e8590c') + sipka(0.6, -1.7, 0.6, -2.6, '#5b7083')
		+ odkaz(7, -1.7, 2.1, -1.4, 1.5) + odkaz(8, -4, -1.6, TRYSKY[0], -0.95) + odkaz(9, -2.2, -2.2, KOLA[1], -1.1) + odkaz(10, 1.5, 1.1, 1.5, 0.15) + odkaz(11, 4.6, 1.4, 3.6, 0.8);
	return `<svg viewBox="0 0 810 910" role="img" aria-label="Nahoře řez parním strojem, dole řez parní turbínou, díly jsou očíslované">${o}</svg>`;
}
