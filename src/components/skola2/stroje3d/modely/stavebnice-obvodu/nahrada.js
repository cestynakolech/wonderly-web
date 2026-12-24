// Náhradní obrázek bez WebGL: čtyři zapojení se zavřeným spínačem, u zkratu už s přepálenou pojistkou a bez proudu. Čísla jsou čísla dílů v seznamu.
const INK = '#2b2a26', DRAT = '#c2410c';
const text = (x, y, t, v = 21, b = INK) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${v}" font-weight="bold" fill="${b}">${t}</text>`;
const cislo = (n, x, y) => `<circle cx="${x}" cy="${y}" r="14" fill="#fff" stroke="${INK}" stroke-width="2.5"/>${text(x, y + 7, n, 18)}`;
const cara = (d, b = DRAT, w = 5) => `<path d="${d}" fill="none" stroke="${b}" stroke-width="${w}" stroke-linejoin="round"/>`;
const sip = (x, y, u, b = '#e8590c') => `<polygon points="-9,-9 11,0 -9,9" fill="${b}" stroke="${INK}" stroke-width="1.5" transform="translate(${x} ${y}) rotate(${u})"/>`;
const zar = (x, y, n, sviti = true, [cx, cy] = [0, -40]) => `<circle cx="${x}" cy="${y}" r="22" fill="${sviti ? '#ffe066' : '#f1f3f5'}" stroke="${INK}" stroke-width="3"/><path d="M${x - 15},${y - 15} L${x + 15},${y + 15} M${x - 15},${y + 15} L${x + 15},${y - 15}" stroke="${INK}" stroke-width="3"/>${cislo(n, x + cx, y + cy)}`;
const baterie = (y) => [0, 1, 2, 3].map((i) => `<rect x="${95 + i * 32}" y="${y - 13}" width="24" height="26" fill="#e0a63a" stroke="${INK}" stroke-width="2"/><rect x="${119 + i * 32}" y="${y - 5}" width="8" height="10" fill="${INK}"/>`).join('') + text(80, y - 12, '−', 24) + text(236, y - 12, '+', 24) + cislo(1, 159, y + 32);
const spinac = (y) => `<path d="M280,${y} H325" stroke="#1864ab" stroke-width="8"/><circle cx="280" cy="${y}" r="6" fill="${INK}"/><circle cx="325" cy="${y}" r="6" fill="${INK}"/>${cislo(3, 302, y + 32)}`;
const pojistka = (y, cela = true) => `<rect x="70" y="${y - 11}" width="60" height="22" rx="5" fill="#fff" stroke="${INK}" stroke-width="3"/>${cela ? cara(`M70,${y} H130`, INK, 2) : cara(`M70,${y} H90 M110,${y} H130`, INK, 2)}${cislo(4, 100, y + 32)}`;
/** Smyčka: nahoře součástky, dole baterie a spínač. Proud jde zprava nahoře doleva. */
const smycka = (dx, dy, nadpis, uvnitr, tece = true) => `<g transform="translate(${dx} ${dy})">${text(200, 26, nadpis)}${cara('M127,250 H360 V110 H40 V250 H95')}${tece ? sip(360, 180, -90) + sip(40, 180, 90) : ''}${baterie(250)}${spinac(250)}${uvnitr}</g>`;
export function nahrada() {
	return `<svg viewBox="0 0 820 640" role="img" aria-label="Čtyři zapojení obvodu s očíslovanými součástkami: jedna žárovka, dvě žárovky vedle sebe, zkrat a měřidla.">`
		+ smycka(0, 0, 'Jedna žárovka: 6 V, 200 mA', pojistka(110) + zar(240, 110, 5) + sip(178, 110, 180) + cislo(2, 360, 134))
		+ smycka(415, 0, 'Vedle sebe: 200 + 200 = 400 mA', `<rect x="180" y="104" width="140" height="12" fill="#eef6fc"/>` + cara('M180,110 V80 H320 V110 M180,110 V165 H320 V110') + pojistka(110) + zar(250, 80, 5, true, [-42, -18]) + zar(250, 165, 6) + `<circle cx="180" cy="110" r="7" fill="${INK}"/><circle cx="320" cy="110" r="7" fill="${INK}"/>` + cislo(7, 338, 88))
		+ smycka(0, 320, 'Zkrat: pojistka přerušila obvod', pojistka(110, false) + zar(240, 110, 5, false) + cara('M175,110 V165 H305 V110', '#e03131', 7) + cislo(8, 240, 165), false)
		+ smycka(415, 320, 'Měřidla: 200 mA a 6 V', cara('M260,110 V170 H330 V110', '#1864ab', 3) + pojistka(110) + zar(295, 110, 5) + `<circle cx="190" cy="110" r="22" fill="#fff" stroke="${INK}" stroke-width="3"/>${text(190, 118, 'A', 24)}${cislo(9, 190, 70)}<circle cx="295" cy="170" r="20" fill="#fff" stroke="${INK}" stroke-width="3"/>${text(295, 178, 'V', 24)}${cislo(10, 258, 190)}`)
		+ '</svg>';
}
