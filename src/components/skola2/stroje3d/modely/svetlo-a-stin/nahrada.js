// Náhradní obrázek bez WebGL: pohled shora na zdroj, předmět a stínítko, vedle něj stínítko zepředu. Všechny hranice jsou ze svetlo.js.
import * as S from './svetlo.js';

const INK = '#2b2a26', M = 62, X0 = 70, D = S.poloha(0), f = (x) => x.toFixed(1);
const text = (x, y, t, b = INK, v = 22, kde = 'middle') => `<text x="${f(x)}" y="${f(y)}" text-anchor="${kde}" font-size="${v}" font-weight="bold" fill="${b}">${t}</text>`;
const seda = (o) => { const c = [[59, 66, 82], [255, 253, 240]]; return `rgb(${c[0].map((x, i) => Math.round(x + (c[1][i] - x) * o)).join()})`; };

function scena(co, stred, nadpis) {
	const a = S.ZDROJ[co], X = (x) => X0 + x * M, Y = (v) => stred - v * M, U = S.plnyStin(D, a), P = S.polostin(D, a), zx = X(S.STINITKO) + 148;
	const klin = (r, barva, sila) => `<polygon points="${[[D, S.KOTOUC], [S.STINITKO, r], [S.STINITKO, -r], [D, -S.KOTOUC]].map(([x, v]) => `${f(X(x))},${f(Y(v))}`).join(' ')}" fill="${barva}" opacity="${sila}"/>`;
	const paprsky = S.PAPRSKY[co].map((p) => { const [[x0, v0], [x1, v1]] = S.paprsek(p, D), b = p.a < 0 ? '#1864ab' : '#d9480f', u = (Math.atan2(Y(v1) - Y(v0), X(x1) - X(x0)) * 180) / Math.PI;
		return `<path d="M${f(X(x0))},${f(Y(v0))}L${f(X(x1))},${f(Y(v1))}" stroke="${b}" stroke-width="2.5"/><path d="M0,0L-14,-6V6Z" fill="${b}" transform="translate(${f(X(x1))} ${f(Y(v1))}) rotate(${f(u)})"/>`; }).join('');
	const pruh = (od, ke, o) => `<rect x="${f(X(S.STINITKO))}" y="${f(Y(ke))}" width="14" height="${f((ke - od) * M)}" fill="${seda(o)}"/>`;
	const stop = Array.from({ length: 13 }, (_, i) => { const r = U + ((P - U) * i) / 12; return `<stop offset="${(r / P).toFixed(3)}" stop-color="${seda(S.osvit([S.STINITKO, r, 0], D, a))}"/>`; }).join('');
	return text(X(3.6), stred - 138, nadpis, INK, 25) + klin(P, '#495057', a ? 0.16 : 0.32) + (a ? klin(U, '#212529', 0.3) : '') + paprsky
		+ `<rect x="${f(X(S.STINITKO))}" y="${f(stred - 134)}" width="14" height="268" fill="${seda(1)}" stroke="${INK}" stroke-width="2"/>${a ? pruh(-P, P, 0.5) : ''}${pruh(-U, U, 0)}`
		+ `<ellipse cx="${X(0)}" cy="${stred}" rx="${f(a ? a * S.PLOCHOST * M : 7)}" ry="${f(a ? a * M : 7)}" fill="#ffd43b" stroke="${INK}" stroke-width="2.5"/><rect x="${f(X(D))}" y="${f(Y(S.KOTOUC))}" width="7" height="${f(2 * S.KOTOUC * M)}" fill="#1c7ed6" stroke="${INK}" stroke-width="1.5"/>`
		+ (a ? `<radialGradient id="ss-prechod">${stop}</radialGradient>` : '')
		+ `<rect x="${f(zx - 122)}" y="${f(stred - 122)}" width="244" height="244" fill="${seda(1)}" stroke="${INK}" stroke-width="2"/><circle cx="${f(zx)}" cy="${stred}" r="${f(P * M)}" fill="${a ? 'url(#ss-prechod)' : seda(0)}"/>`
		+ text(zx, stred + 7, a ? 'plný stín' : 'stín', '#fff') + (a ? `<g stroke="#fffdf0" stroke-width="5" paint-order="stroke" stroke-linejoin="round">${text(zx, stred - 1.36 * M + 2, 'polostín', INK, 20)}</g>` : '')
		+ text(X(0), stred + (a ? 62 : 38), a ? 'lampa' : 'žárovka', INK, 20) + text(X(D), stred + 104, 'předmět', INK, 20);
}
export const nahrada = () => `<svg viewBox="0 0 860 600" role="img" aria-label="Pohled shora a stínítko zepředu. Nahoře bodový zdroj: za předmětem je stín s ostrou hranicí. Dole plošný zdroj: kolem plného stínu je polostín.">${scena('bodovy', 160, 'Bodový zdroj: ostrý stín')}${scena('plosny', 455, 'Plošný zdroj: plný stín a polostín')}${text(714, 24, 'stínítko zepředu', INK, 20)}</svg>`;
