// Náhradní obrázek bez WebGL: pohled na alternátor zepředu a graf napětí cívky 1.
import { CIVKY, TAU, napeti } from './fyzika.js';

/** graf = nastavení s jednou cívkou a vyznačenou periodou */
export function nahrada(graf = false) {
	const civky = graf ? CIVKY.slice(0, 1) : CIVKY;
	const X = 215, Y = 220, B = ['#f08c4a', '#b197fc', '#69b87a'], cary = 'stroke="#2b2a26" stroke-width="3" stroke-linejoin="round"';
	const cislo = (n, x, y) => `<circle cx="${x}" cy="${y}" r="16" fill="#fff" stroke="#2b2a26" stroke-width="2.5"/><text x="${x}" y="${y + 7}" text-anchor="middle" font-size="20" font-weight="bold" fill="#2b2a26">${n}</text>`;
	const civka = (u, i) => `<g transform="rotate(${Math.round((u / TAU) * 360)} ${X} ${Y})"><path d="M${X - 25},${Y - 152} V${Y - 98} L${X - 52},${Y - 82} Q${X},${Y - 106} ${X + 52},${Y - 82} L${X + 25},${Y - 98} V${Y - 152} Z" fill="#8d979f" ${cary}/>`
		+ [0, 1, 2, 3].map((k) => `<rect x="${X - 42}" y="${Y - 150 + k * 12}" width="84" height="11" rx="5" fill="${B[i]}" stroke="#2b2a26" stroke-width="2"/>`).join('') + '</g>';
	const misto = (u, r) => [Math.round(X + r * Math.sin(u)), Math.round(Y - r * Math.cos(u))];
	// rotor o čtvrt otáčky pootočený: pole se v cívce 1 mění nejrychleji, bod v grafu je na vrcholu
	const rotor = `<g transform="rotate(90 ${X} ${Y})" ${cary}><path d="M${X - 78},${Y} A78,78 0 0 1 ${X + 78},${Y} Z" fill="#ff8787"/><path d="M${X - 78},${Y} A78,78 0 0 0 ${X + 78},${Y} Z" fill="#74c0fc"/></g>`
		+ `<text x="${X + 48}" y="${Y + 11}" text-anchor="middle" font-size="32" font-weight="bold">N</text><text x="${X - 48}" y="${Y + 11}" text-anchor="middle" font-size="32" font-weight="bold">S</text><circle cx="${X}" cy="${Y}" r="13" fill="#c5cbd1" ${cary}/>`;
	const gx = 455, gw = 300, gy = 220, k = 45, body = Array.from({ length: 61 }, (_, i) => `${gx + (gw * i) / 60},${(gy - k * napeti((i / 60) * TAU, 0.5)).toFixed(1)}`).join(' ');
	return `<svg viewBox="0 0 810 440" role="img" aria-label="Alternátor zepředu s očíslovanými díly a graf střídavého napětí">`
		+ `<rect x="${X - 90}" y="${Y + 160}" width="180" height="40" fill="#66727d" ${cary}/><circle cx="${X}" cy="${Y}" r="166" fill="none" stroke="#2b2a26" stroke-width="34"/><circle cx="${X}" cy="${Y}" r="166" fill="none" stroke="#c3cad1" stroke-width="28"/>`
		+ civky.map(civka).join('') + rotor
		+ cislo(1, ...misto(TAU / 6, 166)) + civky.map((u, i) => cislo(i + 2, ...misto(u, 126))).join('') + cislo(graf ? 3 : 5, X, Y - 45)
		+ `<path d="M${gx},90 V350 M${gx},${gy} H${gx + gw + 20}" stroke="#2b2a26" stroke-width="3" fill="none"/><polyline points="${body}" fill="none" stroke="#d9480f" stroke-width="5"/>`
		+ `<circle cx="${gx + gw / 4}" cy="${gy - k * 2}" r="9" fill="#fff" stroke="#2b2a26" stroke-width="4"/>`
		+ `<text x="${gx + 10}" y="84" font-size="21" font-weight="bold">${graf ? 'napětí' : 'napětí cívky 1'}</text><text x="${gx + gw + 20}" y="${gy + 26}" text-anchor="end" font-size="21" font-weight="bold">čas</text><text x="${gx + gw / 2}" y="380" text-anchor="middle" font-size="21">${graf ? 'jedna otočka = jedna perioda T' : 'jedna otáčka = jedna vlna'}</text><text x="${gx + gw / 2}" y="415" text-anchor="middle" font-size="19">Klika (${graf ? 4 : 6}) je vzadu, není vidět.</text></svg>`;
}
