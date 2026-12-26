// Náhradní obrázek bez WebGL. Hloubky otisků, tlaky i rozměry jsou z vypocet.js.
import * as V from './vypocet.js';

const INK = '#2b2a26', F = '#1971c2', P = '#b03a00', CR = '#e03131', f = (x) => x.toFixed(1), N = 100;
const text = (x, y, t, b = INK, v = 22) => `<text x="${f(x)}" y="${f(y)}" text-anchor="middle" font-size="${v}" font-weight="bold" fill="${b}">${t}</text>`;
const snih = (x0, x1, y, M) => Array.from({ length: V.SNIH.vrstev }, (_, j) => `<rect x="${f(x0)}" y="${f(y + j * V.SNIH.vrstva * M)}" width="${f(x1 - x0)}" height="${f(V.SNIH.vrstva * M)}" fill="${j % 2 ? '#bcd9f2' : '#e4f1fc'}"/>`).join('') + `<path d="M${f(x0)},${f(y)}H${f(x1)}" stroke="${INK}" stroke-width="2"/>`;
const sipka = (x, y, l) => `<path d="M${f(x)},${f(y)}v${f(l - 12)}" stroke="${F}" stroke-width="7"/><path d="M${f(x)},${f(y + l)}l-10,-16h20z" fill="${F}"/>`;
function hrebik(co, x, y, M) {
	const d = V.hloubka(V.tlak(N, co)) * M, H = V.HREBIK, s = y + d, v = s - H.delka * M, r = H.r * M, k = H.kuzel * M, h = H.hlava * M;
	const telo = co === 'hrot' ? `<path d="M${f(x - 1)},${f(s)}L${f(x - r)},${f(s - k)}V${f(v)}H${f(x + r)}V${f(s - k)}L${f(x + 1)},${f(s)}Z" fill="#5c677d"/><rect x="${f(x - h)}" y="${f(v - 5)}" width="${f(2 * h)}" height="6" fill="#5c677d"/>` : `<path d="M${f(x - r)},${f(s)}V${f(v + k)}L${f(x)},${f(v)}L${f(x + r)},${f(v + k)}V${f(s)}Z" fill="#5c677d"/><rect x="${f(x - h)}" y="${f(s - 6)}" width="${f(2 * h)}" height="6" fill="${CR}"/>`;
	return telo + sipka(x, v - 62, 52);
}
export function nahrada() {
	const M = 9, y = 210, dole = y + 20 * M, ml = 3.6, yl = 560, dl = V.hloubka(V.tlak(N, 'lyze')) * ml * 2, xl = 225, w = V.LYZE.delka * ml, tl = (co) => `p = ${V.tlakText(V.tlak(N, co))}`;
	const blok = (co, x, nazev) => `${snih(x - 108, x + 108, y, M)}${hrebik(co, x, y, M)}${text(x, 28, nazev, INK, 25)}${text(x + 62, 92, `F = ${N} N`, F)}${text(x, dole + 32, `S = ${V.PLOCHY[co].text}`, '#c92a2a')}${text(x, dole + 62, tl(co), P, 25)}`;
	return `<svg style="max-width:480px" viewBox="0 0 480 765" role="img" aria-label="Stejná síla 100 N tlačí do sněhu hrot hřebíku, hlavičku hřebíku a lyži. Hrot s plochou 1 mm² vyvolá tlak 100 MPa a otisk je nejhlubší. Hlavička s plochou 1 cm² vyvolá tlak 1 MPa. Lyže s plochou 1 000 cm² vyvolá tlak 1 kPa a otisk je nejmělčí.">${blok('hrot', 120, 'Hrot hřebíku')}${blok('hlavicka', 360, 'Hlavička hřebíku')}${snih(25, 455, yl, ml * 2)}<path d="M${f(xl - w / 2)},${f(yl + dl - 10)}h${f(w)}q24,-4 34,-48" fill="none" stroke="#2f9e44" stroke-width="11" stroke-linecap="round"/><path d="M${f(xl - w / 2)},${f(yl + dl - 2.5)}h${f(w)}" stroke="${CR}" stroke-width="5"/>${sipka(xl, yl + dl - 69, 52)}${text(105, yl - 24, 'Lyže', INK, 25)}${text(xl + 64, yl - 26, `F = ${N} N`, F)}${text(130, yl + 182, `S = ${V.PLOCHY.lyze.text}`, '#c92a2a')}${text(350, yl + 182, tl('lyze'), P, 25)}</svg>`;
}
