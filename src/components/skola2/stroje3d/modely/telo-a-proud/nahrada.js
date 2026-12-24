// Náhradní obrázek, když prohlížeč neumí 3D. Čísla dílů jsou stejná jako v seznamu.
export function nahrada() {
	const c = 'stroke="#2b2a26" stroke-width="3"', t = (x, y, s, v = 22, b = '#2b2a26') => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${v}" font-weight="bold" fill="${b}">${s}</text>`;
	const cislo = (n, x, y) => `<circle cx="${x}" cy="${y}" r="15" fill="#fff" stroke="#2b2a26" stroke-width="2.5"/>${t(x, y + 7, n, 19)}`;
	const cara = (d, b, w) => `<path d="${d}" fill="none" stroke="${b}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
	const postava = (x, cesta) => { const T = `M${x},150 V260 M${x},168 L${x + 70},190 L${x + 125},150 M${x},168 L${x - 55},215 L${x - 60},285 M${x},260 L${x - 28},350 L${x - 30},440 M${x},260 L${x + 28},350 L${x + 30},440`;
		return cara(T, '#2b2a26', 46) + cara(`M${x},165 V260`, '#2b2a26', 86) + `<circle cx="${x}" cy="92" r="42" fill="#dcebf3" ${c}/>` + cara(T, '#dcebf3', 40) + cara(`M${x},165 V260`, '#dcebf3', 80)
			+ `<ellipse cx="${x}" cy="80" rx="27" ry="20" fill="#f29cb7" ${c}/><path d="M${x + 14},224 C${x - 24},200 ${x - 4},172 ${x + 14},190 C${x + 32},172 ${x + 52},200 ${x + 14},224 Z" fill="#e03131" ${c}/>`
			+ cara(cesta, '#845ef7', 7) + `<path d="M${x - 38},428 h16 l-8,16 Z M${x + 22},428 h16 l-8,16 Z" fill="#5f3dc4"/>`; };
	const nohy = (x) => `L${x},260 L${x - 28},350 L${x - 30},430 M${x},260 L${x + 28},350 L${x + 30},430`;
	return `<svg viewBox="0 0 640 520" role="img" aria-label="Dvě průhledné postavy. U první jde proud levou rukou přes srdce do nohou, u druhé hlavou přes mozek do nohou.">`
		+ postava(170, `M295,150 L240,190 L184,200 ${nohy(170)}`) + postava(450, `M450,56 V260 ${nohy(450)}`)
		+ cislo(1, 262, 212) + cislo(2, 122, 200) + cislo(3, 108, 66) + cislo(6, 92, 330) + cislo(1, 505, 236) + cislo(2, 400, 212) + cislo(3, 512, 66)
		+ t(170, 494, 'přes levou ruku a srdce', 23, '#5f3dc4') + t(450, 494, 'přes hlavu a mozek', 23, '#5f3dc4') + t(300, 122, 'levá ruka', 20) + '</svg>';
}
