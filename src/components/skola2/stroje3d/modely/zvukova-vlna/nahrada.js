// Náhradní obrázek bez WebGL. Polohy částic počítá stejná vlna jako v modelu.
import { Vlna, SVETY, TONY, casticePodelne, casticeVzduchu } from './vlna.js';

const INK = '#2b2a26', c = (x) => x.toFixed(1), text = (x, y, t, b = INK, v = 22, kde = 'middle') => `<text x="${c(x)}" y="${c(y)}" text-anchor="${kde}" font-size="${v}" font-weight="bold" fill="${b}">${t}</text>`;
const bod = (x, y, r, b, obrys = 0) => `<circle cx="${c(x)}" cy="${c(y)}" r="${r}" fill="${b}"${obrys ? ` stroke="${INK}" stroke-width="${obrys}"` : ''}/>`;
const cara = (x1, y1, x2, y2, b = INK, s = 3, navic = '') => `<line x1="${c(x1)}" y1="${c(y1)}" x2="${c(x2)}" y2="${c(y2)}" stroke="${b}" stroke-width="${s}" stroke-linecap="round"${navic}/>`;
const hrot = (x, y, dx, dy, b) => `<polygon points="${[[x, y], [x - 13 * dx + 8 * dy, y - 13 * dy - 8 * dx], [x - 13 * dx - 8 * dy, y - 13 * dy + 8 * dx]].map((p) => p.map(c).join()).join(' ')}" fill="${b}"/>`;
const odstin = (h) => { const k = Math.min(1, Math.max(0, (h - 0.7) / 0.9)); return `rgb(${Math.round(150 - 135 * k)},${Math.round(195 - 125 * k)},${Math.round(238 - 80 * k)})`; };

function zvuk() {
	const S = SVETY.vzduch, w = new Vlna(S), m = 42, Y = 185, ton = TONY[1]; w.ustal(ton.f, ton.A, 3.5);
	const kresli = (X, vzduch) => {
		const tecky = vzduch ? casticeVzduchu().filter(([, y, z]) => Math.abs(y) < 0.16 && z < 0.2).map(([x, , z]) => { const r = Math.hypot(x, z), d = r - S.r0, q = (r + w.vychylka(d)) / r; return bod(X + x * q * m, Y + z * q * m * 0.75, 3.4, odstin(w.hustota(d))); }).join('') : '';
		const ram = [-1, 1].map((s) => `<rect x="${X + s * 20 - 6}" y="${Y - 40}" width="12" height="140" rx="4" fill="#ced4da" stroke="${INK}" stroke-width="2"/>`).join('');
		return tecky + `<path d="M${X - 20},${Y + 98} Q${X},${Y + 126} ${X + 20},${Y + 98}" fill="none" stroke="#868e96" stroke-width="10"/><rect x="${X - 5}" y="${Y + 112}" width="10" height="40" fill="#868e96"/><rect x="${X - 45}" y="${Y + 150}" width="90" height="18" fill="#c79a63" stroke="${INK}" stroke-width="2"/>` + ram;
	};
	const r = (S.r0 + 1.5 * (S.v / ton.f)) * m; // zhuštění ve vzdálenosti jedné a půl vlnové délky
	return `<svg viewBox="0 0 780 400" role="img" aria-label="Vlevo ladička ve vzduchu: kolem ní se střídá zhuštění a zředění částic. Vpravo ladička ve vakuu, kolem ní žádné částice nejsou.">${kresli(235, true)}${cara(235 - r, Y + 42, 235 - r, Y + 12)}${hrot(235 - r, Y + 8, 0, -1, INK)}${text(235 - r + 10, Y + 66, 'zhuštění')}${cara(235 + (S.r0 + 2.4) * m, Y + 42, 235 + (S.r0 + 2.4) * m, Y + 12)}${hrot(235 + (S.r0 + 2.4) * m, Y + 8, 0, -1, INK)}${text(235 + (S.r0 + 2.4) * m, Y + 66, 'zředění')}${text(235, 388, 've vzduchu')}${kresli(640, false)}${text(640, 388, 've vakuu')}</svg>`;
}
function kmitani() {
	const X = 110, pruzina = Array.from({ length: 13 }, (_, i) => `${X + (i % 2 ? 16 : -16)},${66 + i * 9}`).join(' ');
	const zavazi = cara(40, 50, 180, 50, '#5c677d', 10) + `<polyline points="${X},50 ${pruzina} ${X},182" fill="none" stroke="#868e96" stroke-width="4"/><rect x="${X - 28}" y="182" width="56" height="46" rx="5" fill="#e8590c" stroke="${INK}" stroke-width="3"/>`
		+ [[150, 'krajní poloha'], [205, 'rovnovážná poloha'], [260, 'krajní poloha']].map(([y, t], i) => cara(56, y, 176, y, i === 1 ? INK : '#c92a2a', 2, ' stroke-dasharray="7 6"') + text(186, y + 6, t, i === 1 ? INK : '#c92a2a', 19, 'start')).join('');
	const S = SVETY.pricne, w = new Vlna(S), m = 33, X0 = 410, Y = 150; w.ustal(S.f, S.A, 2.75);
	let lano = ''; for (let d = 0; d <= S.delka; d += S.roztec) lano += bod(X0 + d * 29, Y - w.vychylka(d) * m, S.oznacene.includes(d) ? 9 : 6, S.oznacene.includes(d) ? '#e03131' : '#4c9be8', 1.5);
	const [a, b] = S.oznacene.map((d) => X0 + d * 29);
	lano += cara(a + 6, Y - 58, b - 6, Y - 58, '#c92a2a') + hrot(a, Y - 58, -1, 0, '#c92a2a') + hrot(b, Y - 58, 1, 0, '#c92a2a') + text((a + b) / 2, Y - 68, 'λ = 6 m', '#c92a2a') + text(X0 + 174, 232, 'Příčné vlnění: kolmo na směr šíření', INK, 19);
	const Q = SVETY.podelne, u = new Vlna(Q), Y2 = 340; u.ustal(Q.f, Q.A, 2.75);
	const rada = casticePodelne().filter((p) => Math.abs(p[2]) < 0.3).map(([d, y]) => bod(90 + (d + u.vychylka(d)) * 50, Y2 - y * 36, 3.6, odstin(u.hustota(d)))).join('');
	return `<svg viewBox="0 0 780 460" role="img" aria-label="Vlevo závaží na pružině s rovnovážnou a krajními polohami, vpravo příčná vlna na laně s vlnovou délkou, dole podélná vlna s nahuštěním a zředěním částic.">${zavazi}${lano}<rect x="${c(90 + u.vychylka(0) * 50 - 16)}" y="${Y2 - 44}" width="12" height="88" fill="#f08c00" stroke="${INK}" stroke-width="2"/>${rada}${text(390, 425, 'Podélné vlnění: ve směru šíření, nahuštění a zředění částic', INK, 19)}</svg>`;
}
export const nahrada = (nastaveni) => (nastaveni === 'kmitani' ? kmitani() : zvuk());
