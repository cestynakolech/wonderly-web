// Náhradní obrázek, když prohlížeč neumí 3D. Čísla dílů jsou stejná jako v seznamu.
export function nahrada() {
	const c = 'stroke="#2b2a26" stroke-width="3"', t = (x, y, s, v = 22, k = 'middle', b = '#2b2a26') => `<text x="${x}" y="${y}" text-anchor="${k}" font-size="${v}" font-weight="bold" fill="${b}">${s}</text>`;
	const cislo = (n, x, y) => `<circle cx="${x}" cy="${y}" r="15" fill="#fff" stroke="#2b2a26" stroke-width="2.5"/>${t(x, y + 7, n, 19)}`;
	const iont = (x, y, z) => { const b = z > 0 ? '#e03131' : '#7048e8', d = -z; return `<path d="M${x + d * 25},${y - 9} L${x + d * 43},${y} L${x + d * 25},${y + 9} Z" fill="${b}"/><circle cx="${x}" cy="${y}" r="20" fill="${b}" stroke="#2b2a26" stroke-width="2"/>${t(x, y + 9, z > 0 ? '+' : '−', 28, 'middle', '#fff')}`; };
	const drat = (d) => `<path d="${d}" fill="none" stroke="#2b2a26" stroke-width="5" stroke-linejoin="round"/>`;
	return `<svg viewBox="0 0 640 560" role="img" aria-label="Nádoba s roztokem soli, vlevo katoda, vpravo anoda, nad nimi ampérmetr, baterie, vypínač a žárovka">`
		+ drat('M140,190 V80 H262') + drat('M318,80 H368') + drat('M432,80 H500 V190') + drat('M372,80 L428,80')
		+ `<circle cx="140" cy="100" r="36" fill="#fff" ${c}/><path d="M140,122 L158,78" stroke="#c92a2a" stroke-width="4"/>` + t(118, 108, 'A')
		+ `<rect x="250" y="52" width="80" height="58" rx="6" fill="#f59f00" ${c}/>` + t(268, 90, '−', 30) + t(312, 90, '+', 30)
		+ `<circle cx="368" cy="80" r="6" fill="#2b2a26"/><circle cx="432" cy="80" r="6" fill="#2b2a26"/><circle cx="500" cy="100" r="34" fill="#ffe066" ${c}/>`
		+ `<rect x="70" y="226" width="500" height="254" fill="#d0ebff"/><path d="M70,196 V480 H570 V196" fill="none" ${c}/>`
		+ `<rect x="128" y="180" width="24" height="260" fill="#495057" ${c}/><rect x="488" y="180" width="24" height="260" fill="#495057" ${c}/>`
		+ iont(270, 280, 1) + iont(400, 340, 1) + iont(250, 420, 1) + iont(380, 262, -1) + iont(230, 346, -1) + iont(390, 424, -1)
		+ cislo(1, 104, 300) + cislo(2, 536, 300) + cislo(3, 320, 300) + cislo(4, 320, 380) + cislo(5, 320, 458) + cislo(6, 290, 130) + cislo(7, 400, 54) + cislo(8, 552, 100) + cislo(9, 86, 100) + cislo(10, 200, 54)
		+ t(140, 514, 'katoda (−)', 24, 'middle', '#1864ab') + t(500, 514, 'anoda (+)', 24, 'middle', '#c92a2a') + t(320, 546, 'Kationty (+) jdou ke katodě, anionty (−) k anodě.', 21) + '</svg>';
}
