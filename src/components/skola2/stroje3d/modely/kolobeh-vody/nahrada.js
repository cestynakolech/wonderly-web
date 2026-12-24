// Náhradní obrázek bez WebGL: krajina zboku s čísly míst a názvy přeměn.
export function nahrada() {
	const kruh = (n, x, y) => `<circle cx="${x}" cy="${y}" r="16" fill="#fff" stroke="#2b2a26" stroke-width="2.5"/><text x="${x}" y="${y + 7}" text-anchor="middle" font-size="20" font-weight="bold" fill="#2b2a26">${n}</text>`;
	const sipka = (x0, y0, x1, y1, b) => { const u = Math.atan2(y1 - y0, x1 - x0), c = Math.cos(u), s = Math.sin(u), p = (d, k) => `${(x1 + c * d - s * k).toFixed(1)},${(y1 + s * d + c * k).toFixed(1)}`; return `<path d="M${x0},${y0} L${(x1 - c * 14).toFixed(1)},${(y1 - s * 14).toFixed(1)}" stroke="${b}" stroke-width="6"/><polygon points="${p(4, 0)} ${p(-16, 11)} ${p(-16, -11)}" fill="${b}"/>`; };
	const text = (t, x, y, b = '#2b2a26') => `<text x="${x}" y="${y}" text-anchor="middle" font-size="19" font-weight="bold" fill="${b}">${t}</text>`;
	return `<svg viewBox="0 0 810 480" role="img" aria-label="Koloběh vody: krajina s očíslovanými místy a šipkami">
<path d="M0,350 H260 L240,450 H0 Z" fill="#4dabf7"/><path d="M250,350 C300,318 360,318 430,312 L560,290 L670,130 L810,290 V450 H236 Z" fill="#8ac46b"/><path d="M560,290 L670,130 L810,290 L810,330 L520,330 Z" fill="#a69b8d"/><path d="M670,130 L632,186 L655,178 L672,194 L692,178 L716,184 Z" fill="#fff" stroke="#2b2a26" stroke-width="2"/>
<path d="M604,226 C570,290 520,300 470,318 M370,326 C320,330 290,340 252,352" fill="none" stroke="#1c7ed6" stroke-width="10"/><ellipse cx="420" cy="322" rx="62" ry="14" fill="#74c0fc" stroke="#2b2a26" stroke-width="2"/>
<g fill="#f1f3f5" stroke="#2b2a26" stroke-width="2.5"><ellipse cx="450" cy="82" rx="150" ry="36"/></g><circle cx="80" cy="66" r="36" fill="#ffd43b" stroke="#2b2a26" stroke-width="2.5"/>
${sipka(130, 335, 262, 128, '#e8590c')}${sipka(460, 128, 440, 296, '#1971c2')}${sipka(592, 112, 632, 160, '#1098ad')}${sipka(350, 352, 276, 368, '#1971c2')}
${text('vypařování', 118, 238, '#c2410c')}${text('kondenzace', 430, 72)}${text('déšť', 412, 220, '#1864ab')}${text('sníh', 640, 118, '#0b7285')}${text('tání', 560, 262, '#1864ab')}${text('odtok do moře', 400, 384, '#1b3a10')}
${kruh(1, 80, 66)}${kruh(2, 60, 396)}${kruh(3, 530, 82)}${kruh(4, 700, 240)}${kruh(5, 300, 336)}${kruh(6, 452, 322)}${kruh(7, 520, 400)}</svg>`;
}
