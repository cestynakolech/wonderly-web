// Náhradní obrázek bez WebGL: pokoj zepředu s čísly míst a třemi způsoby šíření tepla.
export function nahrada() {
	const kruh = (n, x, y) => `<circle cx="${x}" cy="${y}" r="19" fill="#fff" stroke="#2b2a26" stroke-width="2.5"/><text x="${x}" y="${y + 9}" text-anchor="middle" font-size="26" font-weight="bold" fill="#2b2a26">${n}</text>`;
	const sipka = (x0, y0, x1, y1, b, dal = '') => { const u = Math.atan2(y1 - y0, x1 - x0), c = Math.cos(u), s = Math.sin(u), p = (d, k) => `${(x1 + c * d - s * k).toFixed(1)},${(y1 + s * d + c * k).toFixed(1)}`; return `<path d="M${x0},${y0} L${(x1 - c * 14).toFixed(1)},${(y1 - s * 14).toFixed(1)}" stroke="${b}" stroke-width="6"${dal}/><polygon points="${p(4, 0)} ${p(-16, 11)} ${p(-16, -11)}" fill="${b}"/>`; };
	const text = (t, x, y, b = '#2b2a26') => `<text x="${x}" y="${y}" text-anchor="middle" font-size="29" font-weight="bold" fill="${b}">${t}</text>`;
	const carky = ' stroke-dasharray="16 9"';
	return `<svg viewBox="0 0 810 490" role="img" aria-label="Pokoj s topením: vzduch proudí dokola, lžička v čaji vede teplo, Slunce září oknem">
<rect x="210" y="20" width="580" height="420" fill="#fff8ec" stroke="#2b2a26" stroke-width="4"/><rect x="203" y="120" width="14" height="130" fill="#d0ebff" stroke="#2b2a26" stroke-width="2.5"/>
<rect x="222" y="296" width="30" height="124" rx="5" fill="#ff8787" stroke="#2b2a26" stroke-width="2.5"/><rect x="330" y="428" width="190" height="10" fill="#5c4632"/>
<circle cx="82" cy="70" r="46" fill="#ffd43b" stroke="#2b2a26" stroke-width="2.5"/>${sipka(130, 98, 452, 420, '#e67700', carky)}${sipka(108, 118, 410, 420, '#e67700', carky)}
${sipka(284, 390, 284, 90, '#e03131')}${sipka(310, 72, 690, 72, '#e03131')}${sipka(758, 100, 758, 380, '#1971c2')}${sipka(740, 408, 480, 408, '#1971c2')}
<path d="M560,318 H710 M574,318 V432 M696,318 V432" fill="none" stroke="#8a6239" stroke-width="10"/><path d="M590,232 V312 H660 V232" fill="#e8a05c" fill-opacity=".75" stroke="#2b2a26" stroke-width="2.5"/>
<path d="M612,298 L640,246" stroke="#e03131" stroke-width="13" stroke-linecap="round"/><path d="M640,246 L664,202" stroke="#b08fc7" stroke-width="13"/><path d="M664,202 L686,162" stroke="#1971c2" stroke-width="13" stroke-linecap="round"/>
${text('teplejší vzduch', 500, 56, '#c92a2a')}${text('proudění', 490, 112, '#c92a2a')}${text('vedení', 594, 180)}${text('záření', 88, 210, '#a04d00')}${text('chladnější vzduch', 640, 474, '#1864ab')}
${kruh(1, 237, 350)}${kruh(2, 394, 116)}${kruh(3, 625, 288)}${kruh(4, 722, 180)}${kruh(5, 82, 70)}${kruh(6, 180, 236)}${kruh(7, 350, 462)}</svg>`;
}
