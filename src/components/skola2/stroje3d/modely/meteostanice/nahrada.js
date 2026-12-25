// Náhradní obrázek bez WebGL: přístroje meteorologické stanice zepředu. Rozměry jsou z fyzika.js, čísla souhlasí se seznamem dílů.
import * as F from './fyzika.js';

const { BUDKA: B, STOZAR: T, KRIZ: K, KOROUHEV: V, SRAZKOMER: N, KOULE: O } = F, INK = '#2b2a26', M = 142;
const X = (x) => (450 + x * M).toFixed(1), Y = (y) => (610 - y * M).toFixed(1), d = (v) => (v * M).toFixed(1);
const r = (x0, x1, y0, y1, b, c = 2) => `<rect x="${X(x0)}" y="${Y(y1)}" width="${d(x1 - x0)}" height="${d(y1 - y0)}" fill="${b}" stroke="${INK}" stroke-width="${c}"/>`;
const k = (x, y, q, b, c = 2) => `<circle cx="${X(x)}" cy="${Y(y)}" r="${d(q)}" fill="${b}" stroke="${INK}" stroke-width="${c}"/>`;
const c = (body, b, w, navic = '') => `<polyline points="${body.map(([x, y]) => `${X(x)},${Y(y)}`).join(' ')}" fill="none" stroke="${b}" stroke-width="${w}" ${navic}/>`;
const p = (body, b) => `<polygon points="${body.map(([x, y]) => `${X(x)},${Y(y)}`).join(' ')}" fill="${b}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`;
const t = (x, y, text, v = 24) => `<text x="${X(x)}" y="${Y(y)}" text-anchor="middle" font-size="${v}" font-weight="bold" fill="${INK}">${text}</text>`;
const cislo = (n, x, y) => `<circle cx="${X(x)}" cy="${Y(y)}" r="15" fill="#fff" stroke="${INK}" stroke-width="2.5"/><text x="${X(x)}" y="${(Number(Y(y)) + 7).toFixed(1)}" text-anchor="middle" font-size="19" font-weight="bold" fill="${INK}">${n}</text>`;

function budka() {
	const s = B.sirka / 2, x = B.x, lamely = Array.from({ length: 8 }, (_, i) => B.dole + 0.12 + i * 0.12);
	return [-1, 1].map((q) => r(x + q * s - 0.04, x + q * s + 0.04, 0, B.dole, '#fff')).join('') + r(x - s, x + s, B.dole, B.nahore, '#dfe6ec') + [-1, 1].map((q) => { const a = x + q * s, e = a + q * 0.3; return p([[a, B.dole], [e, B.dole - 0.1], [e, B.nahore - 0.1], [a, B.nahore]], '#fff') + lamely.map((y) => c([[a, y], [e, y - 0.1]], '#a9b4be', 2)).join(''); }).join('') + p([[x - s - 0.15, B.nahore], [x + s + 0.15, B.nahore], [x + s, B.nahore + 0.25], [x - s, B.nahore + 0.25]], '#fff')
		+ r(x - 0.35, x - 0.13, B.teplomer - 0.1, B.teplomer + 0.45, '#e6c48f') + c([[x - 0.24, B.teplomer], [x - 0.24, B.teplomer + 0.24]], '#d9252b', 5) + k(x - 0.24, B.teplomer, 0.04, '#d9252b', 0) + k(x + 0.24, B.teplomer + 0.14, 0.18, '#fff', 6) + c([[x + 0.24, B.teplomer + 0.14], [x + 0.18, B.teplomer + 0.27]], INK, 4);
}
function vitr() {
	return c([[T.x, 0], [T.x, T.vyska]], '#7d8792', 11) + c([[K.x, T.vyska], [V.x, T.vyska]], '#7d8792', 8) + c([[K.x, T.vyska], [K.x, K.y]], '#4a5260', 6) + c([[V.x, T.vyska], [V.x, V.y]], '#4a5260', 6)
		+ c([[K.x - K.r, K.y + 0.03], [K.x, K.y], [K.x + K.r, K.y + 0.03]], '#4a5260', 5) + c([[K.x, K.y], [K.x + 0.08, K.y - 0.06]], '#4a5260', 5) + k(K.x - K.r, K.y + 0.03, K.miska, '#ff7b1c') + k(K.x + K.r, K.y + 0.03, K.miska, '#4a5260') + k(K.x + 0.08, K.y - 0.06, K.miska, '#4a5260')
		+ c([[V.x - 0.25, V.y], [V.x + 0.3, V.y]], '#4a5260', 5) + p([[V.x - 0.4, V.y], [V.x - 0.24, V.y + 0.07], [V.x - 0.24, V.y - 0.07]], '#c92a2a') + r(V.x + 0.2, V.x + 0.44, V.y - 0.12, V.y + 0.12, '#c92a2a')
		+ [3.62, 3.75].map((y, i) => c([[-2.3 + i * 0.2, y], [-1.6 + i * 0.2, y]], '#4d8fc4', 4) + p([[-1.5 + i * 0.2, y], [-1.62 + i * 0.2, y + 0.05], [-1.62 + i * 0.2, y - 0.05]], '#4d8fc4')).join('');
}
function srazky() {
	const x = N.x, h = F.hladina(8);
	return r(x - N.plast, x + N.plast, 0, N.hrdlo, '#c5ced6', 3) + r(x - N.odmerka, x + N.odmerka, N.dno, N.strop, '#fff') + r(x - N.odmerka, x + N.odmerka, N.dno, h, '#1c8fdc', 0) + Array.from({ length: 5 }, (_, i) => c([[x + 0.02, F.hladina(i * 5)], [x + N.odmerka, F.hladina(i * 5)]], INK, 2)).join('')
		+ p([[x - N.nalevka, N.vrch], [x + N.nalevka, N.vrch], [x + 0.05, N.hrdlo], [x + 0.05, N.strop], [x - 0.05, N.strop], [x - 0.05, N.hrdlo]], '#a9b4be') + [[-0.3, 3.55, 0.27], [0.05, 3.65, 0.36], [0.4, 3.55, 0.27]].map(([a, y, q]) => k(x + a, y, q, '#8d99a5', 0)).join('')
		+ [[-0.3, 3], [0, 2.7], [0.28, 3.05], [-0.15, 2.2], [0.2, 2.3], [-0.02, 1.8]].map(([a, y]) => c([[x + a, y], [x + a, y - 0.14]], '#1f78c8', 4)).join('');
}
function svit() {
	const [sx, sy] = [O.x + 0.35, 3.95], q = 0.6, oblouk = Array.from({ length: 25 }, (_, i) => { const a = Math.PI * (0.06 + (0.88 * i) / 24); return [O.x + F.OHNISKO * Math.cos(a), O.y - F.OHNISKO * Math.sin(a)]; }), smer = Math.atan2(O.y - sy, O.x - sx), konec = [O.x + F.OHNISKO * Math.cos(smer), O.y + F.OHNISKO * Math.sin(smer)];
	return r(O.x - 0.2, O.x + 0.2, 0, 0.07, '#8a7440') + r(O.x - 0.05, O.x + 0.05, 0.07, O.y - F.OHNISKO, '#8a7440') + c(oblouk, INK, 19) + c(oblouk, '#fff6d6', 14) + c(oblouk.filter(([x]) => x > konec[0]).filter(([x]) => x < O.x + 0.36), '#4a2208', 5)
		+ p([[sx - 0.1, sy], [sx + 0.1, sy], [O.x + 0.17, O.y + 0.1], [O.x - 0.17, O.y + 0.02]], '#ffd84d').replace('stroke="' + INK + '"', `opacity="${q}"`) + k(O.x, O.y, O.r, '#cfe9fb') + p([[O.x - 0.12, O.y], [O.x + 0.14, O.y + 0.04], konec], '#ffd84d').replace('stroke="' + INK + '"', '') + k(sx, sy, 0.2, '#ffc21a');
}
export const nahrada = () => `<svg viewBox="0 0 860 680" role="img" aria-label="Meteorologická stanice: bílá budka s otevřenými dveřmi, teploměrem a vlhkoměrem, stožár s anemometrem a korouhví, heliograf se skleněnou koulí a srážkoměr s nálevkou a odměrnou nádobou. Části jsou očíslované."><rect x="0" y="610" width="860" height="70" fill="#b9dca9"/>${budka()}${vitr()}${srazky()}${svit()}`
	+ t(B.x, -0.3, 'budka') + t(O.x, -0.3, 'heliograf') + t(N.x, -0.3, 'srážkoměr') + t(K.x - 0.35, K.y + 0.62, 'vítr', 22)
	+ cislo(1, B.x, B.nahore + 0.13) + cislo(2, B.x - 0.24, B.dole + 0.2) + cislo(3, B.x + 0.24, B.dole + 0.2) + cislo(4, T.x, 1.4) + cislo(5, K.x, K.y + 0.26) + cislo(6, V.x + 0.05, V.y + 0.24) + cislo(7, N.x - N.nalevka - 0.02, N.hrdlo + 0.05) + cislo(8, N.x - 0.21, 0.6) + cislo(9, O.x + 0.02, O.y + 0.14) + cislo(10, O.x + F.OHNISKO + 0.13, O.y - 0.35) + '</svg>';
