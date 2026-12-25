// Náhradní obrázek bez WebGL: tři pokusy vedle sebe. Polohy těžiště, těžnice i náklony jsou z fyzika.js.
import * as F from './fyzika.js';

const INK = '#2b2a26', f = (x) => x.toFixed(1);
const text = (x, y, t, v = 20, b = INK) => `<text x="${f(x)}" y="${f(y)}" text-anchor="middle" font-size="${v}" font-weight="bold" fill="${b}">${t}</text>`;
const cara = (a, b, c, w, navic = '') => `<path d="M${a.map(f)}L${b.map(f)}" stroke="${c}" stroke-width="${w}" fill="none" ${navic}/>`;
const T = (x, y, dx = 20, dy = 7) => `<circle cx="${f(x)}" cy="${f(y)}" r="6" fill="${INK}" stroke="#fff" stroke-width="2"/>${text(x + dx, y + dy, 'T', 24)}`;

/** Hrneček zboku (řez rovinou ucha) stojící rovně, s těžnicemi ze tří bodů promítnutými do obrázku. */
function hrnecek(x0, y0, M) {
	const X = (x) => x0 + x * M, Y = (y) => y0 - y * M, { R, r, H, dno, ucho: u } = F.HRN, q = (Math.sqrt(R * R)), s = [];
	s.push(`<path d="M${f(X(u.x))},${f(Y(u.y + u.rho))}A${f(u.rho * M)},${f(u.rho * M)} 0 0 1 ${f(X(u.x))},${f(Y(u.y - u.rho))}" fill="none" stroke="#4dabf7" stroke-width="${f(2 * u.t * M)}"/>`);
	s.push(`<path d="M${f(X(-q))},${f(Y(H))}V${f(Y(0))}H${f(X(R))}V${f(Y(H))}H${f(X(r))}V${f(Y(dno))}H${f(X(-r))}V${f(Y(H))}Z" fill="#74c0fc" stroke="${INK}" stroke-width="2"/>`);
	for (const b of F.BODY) { const k = F.plus(b.p, F.plus(F.T_HRN, b.p, -1), 1.5); s.push(cara([X(b.p[0]), Y(b.p[1])], [X(k[0]), Y(k[1])], '#e03131', 3, 'stroke-dasharray="8 5"'), `<circle cx="${f(X(b.p[0]))}" cy="${f(Y(b.p[1]))}" r="6" fill="#fff" stroke="${INK}" stroke-width="2.5"/>`); }
	return s.join('') + T(X(F.T_HRN[0]), Y(F.T_HRN[1]), 24, 12);
}
/** Kvádr na podložce nakloněné o u stupňů doprava. */
function kvadr(x0, y0, M, u) {
	const c = Math.cos(u * F.RAD), s = Math.sin(u * F.RAD), B = (x, y) => [x0 + (x * c + y * s) * M, y0 - (y * c - x * s) * M], h = F.KV.a / 2, t = [0, F.KV.h / 2, 0], p = F.pata(t, u, 0), dr = Math.abs(p[0]) <= h;
	const rohy = [[-h, 0], [h, 0], [h, F.KV.h], [-h, F.KV.h]].map((q) => B(...q).map(f).join()).join(' ');
	return cara(B(-1.15, -0.04), B(1.15, -0.04), '#868e96', 7) + `<polygon points="${rohy}" fill="#ffc078" stroke="${INK}" stroke-width="2.5"/>` + cara(B(-h, 0), B(h, 0), '#2f9e44', 6) + cara(B(t[0], t[1]), B(p[0], 0), dr ? '#1971c2' : '#e03131', 3.5, 'stroke-dasharray="7 5"') + T(...B(t[0], t[1])) + text(x0, y0 + 66, `${u}°: ${dr ? 'stojí' : 'padá'}`);
}
const stoji = Math.floor(F.mez(0));
function rovnovaha(x0, y0, M) {
	const s = [], r = F.KULICKA * M, m = F.MISKA, pul = (1.0 * M), S = [x0, y0 - 14 - m.R * M];
	const uh = m.okraj * F.RAD, R = m.R * M; s.push(`<path d="M${f(S[0] - R * Math.sin(uh))},${f(S[1] + R * Math.cos(uh))}A${f(R)},${f(R)} 0 0 0 ${f(S[0] + R * Math.sin(uh))},${f(S[1] + R * Math.cos(uh))}" fill="none" stroke="#1c7ed6" stroke-width="6"/>`);
	const kul = (x, y, b, sila = 1) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${b}" stroke="${INK}" stroke-width="2.5" opacity="${sila}"/>`, ro = R - r;
	s.push(kul(S[0] + ro * Math.sin(F.VYCHYLKA), S[1] + ro * Math.cos(F.VYCHYLKA) - 3, '#ff922b', 0.4), kul(S[0], S[1] + ro - 3, '#ff922b'), text(x0, y0 + 30, 'stálá'));
	const x1 = x0 + 170; s.push(kul(x1 + 45, y0 - r, '#82c91e', 0.4), kul(x1 - 10, y0 - r, '#82c91e'), text(x1, y0 + 30, 'volná'));
	const x2 = x0 + 300, tu = (b, sila) => { const g = -90 + b, t = F.TUZKA; return `<g transform="translate(${x2} ${f(y0)}) rotate(${g})" opacity="${sila}"><path d="M0,0L${f(t.hrot * M)},${f(-t.r * M)}H${f(t.L * M)}V${f(t.r * M)}H${f(t.hrot * M)}Z" fill="#fcc419" stroke="${INK}" stroke-width="2.5"/></g>`; };
	s.push(tu(40, 0.4), tu(0, 1), text(x2, y0 + 30, 'vratká'), cara([x0 - pul, y0], [x0 + 390, y0], INK, 3));
	return s.join('');
}
export const nahrada = () => `<svg viewBox="0 0 860 620" role="img" aria-label="Nahoře vlevo hrneček s uchem, tři těžnice se protínají v těžišti T uvnitř dutiny. Nahoře vpravo kvádr na nakloněné podložce: při ${stoji}° svislice z těžiště prochází podstavou a kvádr stojí, při ${stoji + 1}° vychází vedle a kvádr padá. Dole stálá, volná a vratká poloha.">${text(180, 34, 'Těžnice se protínají v těžišti', 22)}${hrnecek(165, 300, 105)}${text(603, 34, 'Kvádr na nakloněné podložce', 22)}${kvadr(485, 265, 88, stoji)}${kvadr(722, 265, 88, stoji + 1)}${text(430, 395, 'Rovnovážné polohy', 22)}${rovnovaha(290, 570, 75)}</svg>`;
