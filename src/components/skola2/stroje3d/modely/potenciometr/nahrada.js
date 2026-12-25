// Náhradní obrázek bez WebGL: nahoře posuvný reostat se žárovkou, dole otočný potenciometr s voltmetrem. Čísla jsou čísla dílů v seznamu.
import { obvod, uhel } from './rozmery.js';

const INK = '#2b2a26', DRAT = '#c2410c', c1 = (x) => x.toFixed(1);
const text = (x, y, t, v = 21, b = INK) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${v}" font-weight="bold" fill="${b}">${t}</text>`;
const cislo = (n, x, y) => `<circle cx="${x}" cy="${y}" r="14" fill="#fff" stroke="${INK}" stroke-width="2.5"/>${text(x, y + 7, n, 18)}`;
const cara = (d, b = DRAT, w = 5) => `<path d="${d}" fill="none" stroke="${b}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const sipka = (x, y, u) => `<polygon points="-9,-9 11,0 -9,9" fill="#e8590c" stroke="${INK}" stroke-width="1.5" transform="translate(${x} ${y}) rotate(${u})"/>`;
const svorka = (x, y) => `<circle cx="${x}" cy="${y}" r="8" fill="#d8b24a" stroke="${INK}" stroke-width="2.5"/>`;
const baterie = (x, y) => `<rect x="${x - 60}" y="${y - 20}" width="120" height="40" rx="5" fill="#4a5568" stroke="${INK}" stroke-width="3"/>${text(x - 42, y + 8, '−', 26, '#fff')}${text(x + 42, y + 8, '+', 26, '#fff')}${text(x, y + 7, '12 V', 19, '#fff')}`;
const spinac = (x, y) => `<path d="M${x - 35},${y} H${x + 35}" stroke="#1864ab" stroke-width="9"/><circle cx="${x - 35}" cy="${y}" r="7" fill="${INK}"/><circle cx="${x + 35}" cy="${y}" r="7" fill="${INK}"/>`;

function reostat() { // jezdec ve čtvrtině dráhy
	const x0 = 230, x1 = 630, f = 0.25, xj = x0 + (x1 - x0) * f, v = obvod('reostat', f);
	const zavity = Array.from({ length: 40 }, (_, i) => { const x = x0 + ((x1 - x0) * (i + 0.5)) / 40; return `<path d="M${x},104 V170" stroke="${x <= xj ? '#ff7a1a' : '#6b7280'}" stroke-width="5"/>`; }).join('');
	return text(430, 30, `Posuvný reostat: zapojeno ${v.zapojeno} Ω, proud ${v.proud} mA`)
		+ cara('M490,320 H555 M625,320 H760 V72 H690') + cara('M222,190 V215 H100 V320 H180 M240,320 H370')
		+ `<rect x="205" y="100" width="450" height="74" rx="10" fill="#f3eee2" stroke="${INK}" stroke-width="3"/>${zavity}<path d="M190,72 H690" stroke="#8a94a0" stroke-width="9"/>`
		+ `<path d="M${xj - 20},58 H${xj + 20} V86 H${xj + 6} L${xj},102 L${xj - 6},86 H${xj - 20} Z" fill="#74b9e8" stroke="${INK}" stroke-width="3"/>`
		+ svorka(222, 188) + svorka(638, 188) + svorka(690, 72)
		+ `<circle cx="210" cy="320" r="30" fill="#ffe066" stroke="${INK}" stroke-width="3"/><path d="M189,299 L231,341 M189,341 L231,299" stroke="${INK}" stroke-width="3"/>` + baterie(430, 320) + spinac(590, 320)
		+ sipka(760, 200, -90) + sipka(610, 72, 180) + sipka(100, 270, 90) + sipka(310, 320, 0)
		+ cislo(1, 280, 200) + cislo(2, 670, 137) + cislo(3, xj + 38, 48) + cislo(4, 690, 100) + cislo(5, 210, 370) + cislo(7, 430, 362) + cislo(8, 590, 352) + cislo(9, 735, 240);
}
function potenciometr() { // pohled shora, jezdec ve třech čtvrtinách
	const f = 0.75, X = 470, Y = 560, R = 92, v = obvod('delic', f), bod = (t, r = R) => { const u = uhel(t); return [X - r * Math.sin(u), Y + r * Math.cos(u)]; };
	const oblouk = (a, b, barva) => { const p = bod(a), q = bod(b); return `<path d="M${p.map(c1)} A${R},${R} 0 ${(b - a) * 270 > 180 ? 1 : 0} 1 ${q.map(c1)}" fill="none" stroke="${barva}" stroke-width="26" stroke-dasharray="5 2.2"/>`; };
	const j = bod(f), [l, p] = [bod(0), bod(1)];
	return text(430, 432, `Otočný potenciometr: voltmetr ukazuje ${v.vystup} V z 12 V`)
		+ cara('M530,760 H595 M665,760 H790 V690 H535 V672') + cara('M405,672 V690 H60 V760 H410')
		+ cara(`M470,672 V712 H262`, '#1971c2', 4) + cara('M150,690 V712', '#1971c2', 4)
		+ `<circle cx="${X}" cy="${Y}" r="118" fill="#f3eee2" stroke="#b7791f" stroke-width="4" stroke-dasharray="10 7"/>` + oblouk(0, f, '#1098ad') + oblouk(f, 1, '#ffb74d')
		+ cara(`M${l.map(c1)} L405,672 M${p.map(c1)} L535,672 M${X},${Y} V672`, '#b08d2e', 6) + cara(`M${X},${Y} L${j.map(c1)}`, '#3b8fd0', 12) + `<circle cx="${X}" cy="${Y}" r="28" fill="#c3a1ff" stroke="${INK}" stroke-width="3"/>`
		+ svorka(405, 672) + svorka(470, 672) + svorka(535, 672)
		+ `<rect x="140" y="708" width="132" height="42" rx="6" fill="#fff" stroke="#1971c2" stroke-width="4"/>${text(206, 737, `V: ${v.vystup} V`, 22)}` + baterie(470, 760) + spinac(630, 760)
		+ sipka(790, 725, -90) + sipka(680, 690, 180) + sipka(330, 760, 0) + sipka(60, 728, 90)
		+ cislo(1, 342, 512) + cislo(2, 470, 500) + cislo(3, 525, 540) + cislo(4, 566, 664) + cislo(6, 290, 735) + cislo(7, 470, 802) + cislo(8, 630, 792) + cislo(9, 760, 668) + cislo(10, 440, 585) + cislo(11, 604, 560);
}
export const nahrada = () => `<svg viewBox="0 0 860 830" role="img" aria-label="Nahoře posuvný reostat v obvodu s baterií, spínačem a žárovkou, zapojená je čtvrtina drátu. Dole otočný potenciometr při pohledu shora, voltmetr měří napětí mezi jezdcem a levým koncem drátu. Díly jsou očíslované.">${reostat()}${potenciometr()}</svg>`;
