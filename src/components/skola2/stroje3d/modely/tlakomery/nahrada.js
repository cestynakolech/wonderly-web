// Náhradní obrázek bez WebGL: řez aneroidem, nebo manometrem. Rozměry i poloha ručičky jsou z mechanika.js.
import * as T from './mechanika.js';

const INK = '#2b2a26', M = 100, X = (x) => (430 + x * M).toFixed(1), Y = (y) => (330 - y * M).toFixed(1);
const cara = (a, b, w, c) => `<line x1="${X(a[0])}" y1="${Y(a[1])}" x2="${X(b[0])}" y2="${Y(b[1])}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
const lom = (body, w, c, vypln = 'none') => `<polyline points="${body.map(([x, y]) => X(x) + ',' + Y(y)).join(' ')}" fill="${vypln}" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"/>`;
const text = (x, y, t, v = 26) => `<text x="${X(x)}" y="${Y(y)}" text-anchor="middle" dominant-baseline="middle" font-size="${v}" font-weight="bold" fill="${INK}">${t}</text>`;
const cislo = (n, x, y, odkaz) => (odkaz ? cara([x, y], odkaz, 2.5, INK) : '') + `<circle cx="${X(x)}" cy="${Y(y)}" r="19" fill="#fff" stroke="${INK}" stroke-width="3"/>${text(x, y - 0.01, n, 24)}`;
const smer = (u, r) => [-r * Math.sin(u), r * Math.cos(u)]; // u = otočení doleva od svislice

export function nahrada(nastaveni) {
	const P = T.PRISTROJE[nastaveni], A = nastaveni === 'aneroid', S = P.stupnice, m = P.stav(A ? 1013 : 1);
	let s = `<circle cx="${X(0)}" cy="${Y(0)}" r="280" fill="#fffdf6" stroke="#b08043" stroke-width="12"/>`;
	for (let p = S.od; p <= S.do; p += S.cisla) { const u = P.stav(p).rucicka; s += cara(smer(u, 1.98), smer(u, 2.2), 5, INK) + text(...smer(u, 2.46), T.cislo(p)); }
	s += text(...smer(A ? 1.38 : -1.05, 2.46), S.jednotka); if (S.znacka) s += cara(smer(m.rucicka, 1.98), smer(m.rucicka, 2.24), 8, '#e8590c');
	s += A ? aneroid(m) : manometr(m);
	const E = m.tyc[1]; s += cara(...m.tyc, 10, '#7048e8') + cara([0, 0], E, 10, '#343a40') + cara(smer(m.rucicka, -0.4), smer(m.rucicka, 1.9), 8, '#343a40') + `<circle cx="${X(0)}" cy="${Y(0)}" r="13" fill="#343a40"/>`;
	s += A ? cislo(1, 0.95, -2.25, [0.7, -1.95]) + cislo(2, 1.35, -1.45, [0.45, -1.42]) + cislo(3, -2.2, -0.35, [-1.45, -0.72]) + cislo(4, 1.2, -0.4, [0.46, -0.4]) + cislo(5, -0.75, 0.9, [-0.05, 0.9]) + cislo(6, 3, 1.75, [2.2, 1.35]) + cislo(7, 2.75, -1.9, [2.35, -1.62])
		: cislo(1, 1.3, -3.4, [0.5, -3.6]) + cislo(2, 0.75, 0.55, [1.25, 0.3]) + cislo(3, -2.15, -0.2, [-1.4, -0.05]) + cislo(4, -0.55, -0.85, [-0.5, -0.16]) + cislo(5, 0.1, 1.05, smer(m.rucicka, 1)) + cislo(6, 3, 1.75, [1.75, 1.75]) + cislo(7, 2.75, -1.9, [2.35, -1.62]);
	const popis = A ? 'Aneroid v řezu: krabička bez vzduchu s pružným víkem, páka, táhlo a ručička na stupnici v hektopascalech.' : 'Manometr v řezu: trubička ohnutá do oblouku je jedním koncem připojená k nádobě, uzavřený konec je táhlem spojený s ručičkou. Ručička ukazuje 1 bar.';
	return `<svg viewBox="0 0 860 ${A ? 660 : 800}" role="img" aria-label="${popis} Díly jsou očíslované.">${s}</svg>`;
}
function aneroid(m) {
	const K = T.KRABICKA, viko = []; for (let i = 0; i <= 60; i++) { const x = -K.r + (2 * K.r * i) / 60; viko.push([K.x + x, T.vikoY(Math.abs(x), m.p)]); }
	const [a, b] = [K.x - K.r, K.x + K.r], sip = [-0.8, 0.8].map((x) => { const y = T.vikoY(Math.abs(x), m.p) + 0.08; return cara([K.x + x, y + 0.42], [K.x + x, y + 0.15], 6, '#1864ab') + `<polygon points="-11,-16 11,-16 0,4" fill="#1864ab" transform="translate(${X(K.x + x)} ${Y(y)})"/>`; }).join('');
	return lom([[a, K.okraj], [a, K.dno], [b, K.dno], [b, K.okraj]], 9, '#8fa3b5', '#eef2f5') + lom(viko, 8, '#e8730c', '#fffdf6') + sip + cara([K.x, T.vikoY(0, m.p)], [K.x, m.vrch], 11, '#e8730c') + cara([T.PAKA.x, T.PAKA.y], m.tyc[0], 13, '#2f9e44') + `<circle cx="${X(T.PAKA.x)}" cy="${Y(T.PAKA.y)}" r="9" fill="#868e96"/>`;
}
function manometr(m) {
	const o = m.oblouk, N = T.NADOBA, osa = [], kap = []; for (let i = 0; i <= 80; i++) osa.push(T.bodTrubicky(o, (o.uhel * i) / 80));
	const h = o.uhel - T.TRUBICKA.kapalina / o.r; for (let i = 0; i <= 20; i++) kap.push(T.bodTrubicky(o, h + ((o.uhel - h) * i) / 20));
	const O = T.OHYB, x = T.ZACATEK[0] - O, pr = [[x, N.y + N.r]]; for (let i = 0; i <= 10; i++) { const u = (i * Math.PI) / 20; pr.push([x + O - O * Math.cos(u), T.ZACATEK[1] - O + O * Math.sin(u)]); }
	const trubka = (b, c) => lom(b, 32, c) + lom(b, 20, '#fff8e6');
	return `<rect x="${X(N.x - N.pul)}" y="${Y(N.y + N.r)}" width="${2 * N.pul * M}" height="${2 * N.r * M}" rx="16" fill="#eaf1f5" stroke="#a3a19c" stroke-width="9"/>` + trubka(pr, '#a3a19c') + trubka(osa, '#e8a33d') + lom(kap, 20, '#339af0') + `<circle cx="${X(m.tyc[0][0])}" cy="${Y(m.tyc[0][1])}" r="18" fill="#e8a33d" stroke="${INK}" stroke-width="2"/>`;
}
