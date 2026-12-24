// Náhradní obrázek bez WebGL: totéž nakreslené v rovině.
const M = '#4c9be8', O = '#f76707', F = '#845ef7';
const k = (x, y, b = M) => `<circle cx="${x}" cy="${y}" r="10" fill="${b}" stroke="#2b2a26" stroke-width="2"/>`;
const voda = (x, y, sl, rad, rychle = []) => Array.from({ length: sl * rad }, (_, i) => { const r = Math.floor(i / sl); return k(x + (i % sl) * 23 + (r % 2) * 8, y - r * 21, rychle.includes(i) ? O : M); }).join('');
const sipka = (x, y, dx, dy, b = '#2b2a26') => { const d = Math.hypot(dx, dy), u = dx / d, v = dy / d, X = x + dx, Y = y + dy; return `<path d="M${x},${y} L${X},${Y} M${(X - 9 * u + 6 * v).toFixed(1)},${(Y - 9 * v - 6 * u).toFixed(1)} L${X},${Y} L${(X - 9 * u - 6 * v).toFixed(1)},${(Y - 9 * v + 6 * u).toFixed(1)}" fill="none" stroke="${b}" stroke-width="3" stroke-linecap="round"/>`; };
const hrnek = (x) => `<path d="M${x},130 V300 H${x + 132} V130" fill="none" stroke="#2b2a26" stroke-width="4"/>`;
const nazev = (x, t) => `<text x="${x}" y="335" text-anchor="middle" font-size="21" font-weight="bold" fill="#2b2a26">${t}</text>`;
const pary = (body) => body.map(([x, y]) => k(x, y, F) + sipka(x, y - 14, 5, -22)).join('');
export function nahrada(nast) {
	if (nast === 'kondenzace') {
		const st = (x, b) => `<rect x="${x}" y="50" width="16" height="250" fill="${b}" stroke="#2b2a26" stroke-width="3"/>`, let_ = (x, body) => body.map(([a, b]) => k(x + a, b, F)).join('');
		return `<svg viewBox="0 0 780 360" role="img" aria-label="Pára ve vzduchu, shluky u chladné stěny a kapičky na stěně">${st(20, '#e8a57c')}${let_(20, [[60, 90], [130, 70], [190, 130], [80, 180], [150, 210], [60, 265], [200, 260]])}${st(290, '#74a9cf')}${let_(290, [[150, 80], [190, 160], [120, 240], [200, 270]])}${k(318, 120) + k(340, 128) + k(320, 142) + k(318, 230) + k(339, 238)}${st(560, '#74a9cf')}${let_(560, [[170, 90], [190, 230]])}${voda(588, 140, 2, 3) + voda(588, 270, 3, 3)}${nazev(130, 'teplá stěna')}${nazev(400, 'shluky u chladné stěny')}${nazev(665, 'kapičky')}</svg>`;
	}
	return `<svg viewBox="0 0 860 360" role="img" aria-label="Částice vody v hrnečku a v louži, nejrychlejší odlétají z povrchu do vzduchu">${hrnek(30)}${voda(44, 286, 5, 5, [21])}${pary([[90, 110]])}${nazev(96, 'studená voda')}${hrnek(230)}${voda(244, 286, 5, 5, [7, 13, 21, 24])}${pary([[262, 115], [300, 80], [336, 118]])}${nazev(296, 'teplejší voda')}<path d="M420,300 H840" stroke="#2b2a26" stroke-width="4"/>${voda(500, 286, 11, 2, [4, 13, 18])}${pary([[520, 215], [590, 185], [660, 215], [725, 180]])}${sipka(440, 110, 90, 0, '#1971c2') + sipka(600, 110, 90, 0, '#1971c2')}${nazev(630, 'louže a vítr')}</svg>`;
}
