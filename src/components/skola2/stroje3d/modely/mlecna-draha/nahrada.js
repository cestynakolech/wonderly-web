// Náhradní obrázek bez WebGL: galaxie shora, z boku a mléčný pás. Tvar ramen, příčky i místo Slunce jsou z galaxie.js.
import * as G from './galaxie.js';

const f = (x) => x.toFixed(1), T = '#f8f9fa';
const text = (x, y, t, b = T, v = 22) => `<text x="${f(x)}" y="${f(y)}" text-anchor="middle" font-size="${v}" font-weight="bold" fill="${b}">${t}</text>`;

export function nahrada() {
	const M = 42, cx = 235, cy = 300, X = (x) => cx + x * M, Y = (z) => cy + z * M;
	const ramena = G.RAMENA.map((a, k) => { let d = ''; for (let i = 0; i <= 40; i++) { const r = G.R0 * ((G.R * 0.95) / G.R0) ** (i / 40), [x, , z] = G.bod(r, G.uhelRamene(k, r)); d += `${i ? 'L' : 'M'}${f(X(x))},${f(Y(z))}`; } return `<path d="${d}" fill="none" stroke="#a9b9f0" stroke-width="${a.sila === 1 ? 20 : 15}" stroke-linecap="round" opacity="0.75"/>`; }).join('');
	const [sx, , sz] = G.SLUNCE, uhel = (-G.PRICKA_U * 180) / Math.PI;
	const slunce = (x, y) => `<circle cx="${f(x)}" cy="${f(y)}" r="8" fill="#ffd43b" stroke="#fff" stroke-width="2.5"/>`, dira = (x, y) => `<circle cx="${x}" cy="${y}" r="7" fill="#000" stroke="#ff922b" stroke-width="3"/>`;
	const bx = 690, by = 175, m = 29, sipka = (x) => `<path d="M${f(bx + sx * m)},${by}H${f(x)}" stroke="#ffd43b" stroke-width="3" stroke-dasharray="8 5"/><path d="M0,0L-13,-7V7Z" fill="#ffd43b" transform="translate(${f(x)} ${by})${x < bx ? ' rotate(180)' : ''}"/>`;
	let tecky = ''; for (let i = 0; i < 90; i++) { const h = (q) => { const v = Math.sin(i * 127.1 + q * 311.7) * 43758.5453; return v - Math.floor(v); }, pas = i < 74, y = pas ? 465 + (h(2) + h(3) + h(4) - 1.5) * 42 : 385 + h(2) * 165; tecky += `<circle cx="${f(500 + h(1) * 380)}" cy="${f(y)}" r="${f(1 + h(5) * 1.3)}"/>`; }
	return `<svg viewBox="0 0 900 600" role="img" aria-label="Mléčná dráha shora: spirální galaxie s příčkou, Slunce leží v jednom z ramen, uprostřed je černá díra. Z boku: tenký disk se Sluncem uvnitř. Od Slunce: světlý mléčný pás na obloze."><rect width="900" height="600" fill="#0b1230"/>`
		+ text(cx, 48, 'Shora', T, 26) + `<circle cx="${cx}" cy="${cy}" r="${G.R * M}" fill="#26356f"/>${ramena}<ellipse cx="${cx}" cy="${cy}" rx="${f(G.PRICKA.a * M)}" ry="${f(G.PRICKA.b * M)}" fill="#ffe8a8" transform="rotate(${f(uhel)} ${cx} ${cy})"/>${dira(cx, cy)}${slunce(X(sx), Y(sz))}<rect x="${f(X(sx) - 40)}" y="${f(Y(sz) + 14)}" width="80" height="27" rx="8" fill="#ffd43b"/>` + text(X(sx), Y(sz) + 34, 'Slunce', '#212529', 20) + text(cx, 560, 'průměr asi 100 000 světelných let', '#a5d8ff', 21)
		+ text(bx, 48, 'Z boku', T, 26) + `<rect x="${bx - G.R * m}" y="${f(by - G.TL * m)}" width="${2 * G.R * m}" height="${f(2 * G.TL * m)}" rx="4" fill="#7286d6"/><ellipse cx="${bx}" cy="${by}" rx="${f(G.PRICKA.a * 0.75 * m)}" ry="${f(G.PRICKA.v * m)}" fill="#ffe8a8"/>${sipka(bx - G.R * m - 8)}${sipka(bx + G.R * m + 8)}${dira(bx, by)}${slunce(bx + sx * m, by)}` + text(bx, by - 42, 'díváme se podél disku', '#ffd43b', 20) + text(bx + sx * m, by + 42, 'Slunce', '#ffd43b', 20) + text(bx, by + 78, 'tloušťka asi 3 000 světelných let', '#a5d8ff', 21)
		+ text(bx, 350, 'Od Slunce', T, 26) + `<linearGradient id="md-pas" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9b9f0" stop-opacity="0"/><stop offset="0.5" stop-color="#e6ebff" stop-opacity="0.85"/><stop offset="1" stop-color="#a9b9f0" stop-opacity="0"/></linearGradient><rect x="495" y="372" width="390" height="190" fill="#070b1f"/><rect x="495" y="415" width="390" height="100" fill="url(#md-pas)"/><g fill="#fff">${tecky}</g>` + text(bx, 548, 'mléčný pás', '#fff', 21) + '</svg>';
}
