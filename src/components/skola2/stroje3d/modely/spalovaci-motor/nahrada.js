// Náhradní obrázek (řez při sání) bez WebGL; poloha dílů se počítá stejně jako ve 3D modelu.
import { DNO, PLAST, HLAVA, HLAVA_V, VALEC_DOLE, VENTIL, cepKliky, cepPistu, saci } from './mechanika.js';

export function nahrada() {
	const m = 62, uhel = 110, X = (x) => Math.round(405 + x * m), Y = (y) => Math.round(465 - y * m);
	const [kx, ky] = cepKliky(uhel), py = cepPistu(uhel), cara = 'stroke="#2b2a26" stroke-width="2" stroke-linejoin="round"';
	const tvar = (body, b) => `<polygon points="${body.map(([x, y]) => X(x) + ',' + Y(y)).join(' ')}" fill="${b}" ${cara}/>`;
	const obd = (x0, y0, x1, y1, b) => tvar([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], b);
	const kruh = (x, y, r, b) => `<circle cx="${X(x)}" cy="${Y(y)}" r="${Math.round(r * m)}" fill="${b}" ${cara}/>`;
	const pas = (x0, y0, x1, y1, w0, w1, b) => { const d = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / d, ny = (x1 - x0) / d; return tvar([[x0 + nx * w0, y0 + ny * w0], [x1 + nx * w1, y1 + ny * w1], [x1 - nx * w1, y1 - ny * w1], [x0 - nx * w0, y0 - ny * w0]], b); };
	const ventil = (x, z, b) => obd(x - 0.05, HLAVA - z, x + 0.05, HLAVA + HLAVA_V + 0.35 - z, b) + tvar([[x - VENTIL.r, HLAVA - z], [x + VENTIL.r, HLAVA - z], [x + 0.2, HLAVA - z + 0.1], [x - 0.2, HLAVA - z + 0.1]], b);
	const kanal = (s, b) => `<path d="M${X(s * 0.55)},${Y(HLAVA - 0.02)} V${Y(HLAVA + 0.3)} Q${X(s * 0.55)},${Y(HLAVA + 0.66)} ${X(s * 0.95)},${Y(HLAVA + 0.66)} H${X(s * 1.37)}" fill="none" stroke="${b}" stroke-width="${Math.round(0.54 * m)}"/>`;
	const cislo = (n, x, y) => `<circle cx="${X(x)}" cy="${Y(y)}" r="16" fill="#fff" stroke="#2b2a26" stroke-width="2.5"/><text x="${X(x)}" y="${Y(y) + 7}" text-anchor="middle" font-size="20" font-weight="bold" fill="#2b2a26">${n}</text>`;
	const odkaz = (n, x, y, cx, cy) => `<path d="M${X(x)},${Y(y)} L${X(cx)},${Y(cy)}" stroke="#2b2a26" stroke-width="2"/>` + cislo(n, x, y);
	const dno = py + DNO, H = HLAVA + HLAVA_V;
	return `<svg viewBox="0 0 810 570" role="img" aria-label="Řez čtyřtaktním motorem při sání s očíslovanými díly">`
		+ obd(-1, dno, 1, HLAVA, '#d0ebff') + obd(-1.18, VALEC_DOLE, -1, HLAVA, '#c3ccd3') + obd(1, VALEC_DOLE, 1.18, HLAVA, '#c3ccd3') + obd(-1.35, HLAVA, 1.35, H, '#c3ccd3')
		+ kanal(-1, '#a5d8ff') + kanal(1, '#f1d3c4')
		+ tvar([[-0.5, 0.2], [0.5, 0.2], [1.2, -0.7], [0.7, -1.2], [-0.7, -1.2], [-1.2, -0.7]].map(([x, y]) => [x * ky + y * kx, y * ky - x * kx]), '#cbbcf3') + pas(0, 0, kx, ky, 0.42, 0.42, '#cbbcf3') + kruh(kx, ky, 0.42, '#cbbcf3') + kruh(0, 0, 0.3, '#9a7fe0')
		+ obd(-0.98, py - PLAST, 0.98, dno, '#e0b354') + pas(kx, ky, 0, py, 0.2, 0.14, '#9db0c2') + kruh(kx, ky, 0.36, '#9db0c2') + kruh(kx, ky, 0.22, '#fff') + kruh(0, py, 0.24, '#9db0c2') + kruh(0, py, 0.13, '#fff')
		+ ventil(-VENTIL.x, saci(uhel), '#4c8fd0') + ventil(VENTIL.x, 0, '#d9643f') + obd(-0.12, HLAVA - 0.04, 0.12, H + 0.2, '#a9b0b7') + obd(-0.1, H + 0.2, 0.1, H + 0.7, '#fff')
		+ `<path d="M${X(-2.9)},${Y(HLAVA + 0.66)} H${X(-1.75)}" stroke="#1971c2" stroke-width="7"/><polygon points="${X(-1.5)},${Y(HLAVA + 0.66)} ${X(-1.8)},${Y(HLAVA + 0.86)} ${X(-1.8)},${Y(HLAVA + 0.46)}" fill="#1971c2"/>`
		+ odkaz(1, 2.2, 3.9, 1.1, 3.9) + odkaz(2, 2.2, py + 0.2, 0.7, py + 0.2) + odkaz(3, -2.2, 1.0, (kx * 0.55), ky + (py - ky) * 0.45) + odkaz(4, -2.2, -0.6, 0, 0)
		+ odkaz(5, -1.7, 6.8, -0.55, 5.95) + odkaz(6, 1.7, 6.8, 0.55, 6.3) + cislo(7, 0, 7.1)
		+ '</svg><p>Vznětový motor má místo svíčky <strong>vstřikovací trysku</strong>. Nasaje čistý vzduch, silně ho stlačí a nafta se v něm sama vznítí.</p>';
}
