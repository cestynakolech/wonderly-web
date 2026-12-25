// Pozorované předměty zepředu, pro obraz na sítnici. Souměrné vlevo a vpravo, stejné barvy i míry jako 3D předměty v model.js.
export const BARVY = { kmen: '#8a5a2b', listi: '#37a34a', trava: '#a6c936', stonek: '#2f8f3f', kvet: '#e8395b', kvet2: '#ff6b81' };

/** Tvary předmětu v jeho vlastních jednotkách, y nahoru: ['elipsa', barva, x, y, rx, ry, natočení] nebo ['pruh', barva, x0, y0, x1, y1]. */
export const TVARY = {
	strom: [['elipsa', BARVY.trava, 0, -0.99, 0.46, 0.06, 0], ['pruh', BARVY.kmen, -0.12, -1, 0.12, -0.1], ['elipsa', BARVY.listi, 0, 0.62, 0.43, 0.43, 0], ['elipsa', BARVY.listi, 0, 0.22, 0.52, 0.52, 0]],
	kvetina: [['pruh', BARVY.stonek, -0.04, -0.62, 0.04, 0.2], ['elipsa', BARVY.stonek, 0.17, -0.3, 0.2, 0.06, 0.6], ['elipsa', BARVY.stonek, -0.17, -0.3, 0.2, 0.06, -0.6],
		['elipsa', BARVY.kvet, 0.14, 0.39, 0.13, 0.24, -0.22], ['elipsa', BARVY.kvet, -0.14, 0.39, 0.13, 0.24, 0.22], ['elipsa', BARVY.kvet2, 0, 0.36, 0.12, 0.25, 0]],
};
export function kresliPredmet(g, druh) {
	for (const [tvar, barva, a, b, c, d, u] of TVARY[druh]) { g.fillStyle = barva; if (tvar === 'pruh') g.fillRect(a, b, c - a, d - b); else { g.beginPath(); g.ellipse(a, b, c, d, u, 0, 2 * Math.PI); g.fill(); } }
}
/** Totéž jako SVG: střed [x, y], měřítko m, vrchol nahoře (+1) nebo dole (−1). */
export const svgPredmet = (druh, x, y, m, smer = 1) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${m.toFixed(2)} ${(-m * smer).toFixed(2)})">${TVARY[druh].map(([tvar, barva, a, b, c, d, u]) => (tvar === 'pruh' ? `<rect x="${a}" y="${b}" width="${(c - a).toFixed(2)}" height="${(d - b).toFixed(2)}" fill="${barva}"/>` : `<ellipse cx="${a}" cy="${b}" rx="${c}" ry="${d}" fill="${barva}" transform="rotate(${((u * 180) / Math.PI).toFixed(1)} ${a} ${b})"/>`)).join('')}</g>`;
