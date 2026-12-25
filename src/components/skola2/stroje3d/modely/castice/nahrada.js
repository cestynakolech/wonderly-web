// Náhradní obrázek bez WebGL: stejné uspořádání částic nakreslené v rovině.
const r = (() => { let a = 5; return () => (a = (a * 16807) % 2147483647) / 2147483647; })();
const kul = (x, y, b = '#4c9be8', p = 13) => `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${p}" fill="${b}" stroke="#2b2a26" stroke-width="2"/>`;
const mrizka = (x0, y0, s = 5, v = 5) => Array.from({ length: s * v }, (_, i) => kul(x0 + (i % s) * 32, y0 - Math.floor(i / s) * 32)).join('');
const volne = (x0, y0, w, h, n, mez, b, p) => { const m = []; for (let k = 0; k < 9000 && m.length < n; k++) { const q = [x0 + r() * w, y0 + r() * h]; if (m.every((c) => Math.hypot(c[0] - q[0], c[1] - q[1]) > mez)) m.push(q); } return m.map((q) => kul(...q, b, p)).join(''); };
const ram = (x, nazev, obsah) => `<rect x="${x}" y="60" width="230" height="240" fill="#fff" stroke="#2b2a26" stroke-width="3" rx="6"/>${obsah}<text x="${x + 115}" y="335" text-anchor="middle" font-size="22" font-weight="bold" fill="#2b2a26">${nazev}</text>`;
const pevna = (x) => mrizka(x + 51, 280), kapalna = (x) => volne(x + 20, 135, 190, 145, 27, 28), plynna = (x) => volne(x + 20, 80, 190, 200, 6, 60);
const amorfni = (x) => volne(x + 45, 145, 140, 135, 22, 27);
export function nahrada(nast) {
	const X = [20, 290, 560];
	const o = {
		tani: [['led', pevna], ['led taje', (x) => mrizka(x + 83, 280, 3, 3) + volne(x + 18, 190, 34, 90, 5, 28) + volne(x + 178, 190, 34, 90, 5, 28)], ['voda', kapalna]],
		tuhnuti: [['voda', kapalna], ['voda mrzne', (x) => mrizka(x + 83, 240, 3, 3) + volne(x + 18, 160, 34, 120, 6, 28) + volne(x + 178, 160, 34, 120, 6, 28)], ['led', pevna]],
		'vnitrni-energie': [['těleso', plynna], ['víc částic', (x) => volne(x + 20, 80, 190, 200, 12, 45)], ['zahřáté těleso', (x) => plynna(x) + `<path d="M${x + 60},50 q8,-12 0,-24 M${x + 115},50 q8,-12 0,-24 M${x + 170},50 q8,-12 0,-24" fill="none" stroke="#e8590c" stroke-width="5"/>`]],
		difuze: [['s přepážkou', (x) => volne(x + 20, 80, 75, 200, 16, 30) + volne(x + 135, 80, 75, 200, 16, 30, '#9c4fd6') + `<path d="M${x + 115},60 V300" stroke="#2b2a26" stroke-width="6"/>`], ['promíchané', (x) => volne(x + 20, 80, 190, 95, 14, 30) + volne(x + 20, 210, 190, 70, 11, 30, '#9c4fd6')], ['pylové zrnko', (x) => kul(x + 115, 180, '#f2c230', 34) + volne(x + 20, 80, 190, 40, 9, 29) + volne(x + 20, 242, 190, 38, 9, 29)]],
	}[nast] ?? (nast === 'prehled' ? [['pevná látka', pevna], ['kapalina', kapalna], ['plyn', plynna], ['amorfní látka', amorfni]] : [['pevná látka', pevna], ['kapalina', kapalna], ['plyn', plynna]]);
	return `<svg viewBox="0 0 ${o.length * 270} 360" role="img" aria-label="Uspořádání částic: ${o.map((q) => q[0]).join(', ')}">${o.map(([t, f], i) => ram(X[i] ?? 830, t, f(X[i] ?? 830))).join('')}</svg>`;
}
