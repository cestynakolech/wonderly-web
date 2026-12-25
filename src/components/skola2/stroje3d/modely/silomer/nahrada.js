// Náhradní obrázky bez WebGL: siloměr zepředu v řezu. Natažení, šipky i protažení pružiny jsou ze sila.js.
import * as S from './sila.js';

const INK = '#2b2a26', M = 62, f = (x) => x.toFixed(1);
const text = (x, y, t, b = INK, v = 22, kde = 'middle') => `<text x="${f(x)}" y="${f(y)}" text-anchor="${kde}" font-size="${v}" font-weight="bold" fill="${b}">${t}</text>`;
const sipka = (x, y0, y1, b) => (Math.abs(y1 - y0) < 1 ? '' : `<path d="M${f(x)},${f(y0)}V${f(y1 - 10 * Math.sign(y1 - y0))}" stroke="${b}" stroke-width="6"/><path d="M${f(x - 9)},${f(y1 - 13 * Math.sign(y1 - y0))}h18L${f(x)},${f(y1)}z" fill="${b}"/>`);

/** Siloměr s osou dolů od bodu 0,0. smer = otočení ve stupních; číslice zůstanou vodorovně. */
function silomer(co, F, { nej = F, smer = 0, barva = '#7c93a8', zavazi = 0, sila = '#e03131', cara = false, ukazatel = '#1971c2' }) {
	const x = S.natazeni(co, F, nej), n = S.NASTAVENI[co], Y = (v) => -v * M, u = S.L0 + x, w = (S.SIRKA / 2) * M, K = Y(S.pusobiste(co, x)), dole = Y(S.spodek(co));
	const zavitu = 9, vlna = Array.from({ length: zavitu * 2 }, (_, i) => `L${i % 2 ? -15 : 15},${f(((i + 0.5) / (zavitu * 2)) * u * M)}`).join('');
	const znacky = [0, 1, 2, 3, 4, 5].map((N) => { const y = Y(S.znacka(co, N)); return `<path d="M${-w + 6},${f(y)}h18M${w - 24},${f(y)}h-10" stroke="${INK}" stroke-width="2.5"/><text transform="translate(${w - 12} ${f(y)}) rotate(${smer})" text-anchor="middle" dy="6" font-size="17" font-weight="bold" fill="${INK}">${N}</text>`; }).join('');
	const r = S.HACEK.r * M, oko = K - 2 * r;
	let z = '';
	if (zavazi != null && smer === 0) {
		const T = K + S.nosic(co) * M, R = S.KOTOUC.r * M;
		z = `<path d="M0,${f(K)}V${f(T)}M${-R},${f(T)}H${R}" stroke="#495057" stroke-width="4"/>` + Array.from({ length: zavazi }, (_, i) => `<rect x="${-R}" y="${f(T - 2 - (i + 1) * S.KOTOUC.krok * M)}" width="${2 * R}" height="${f(S.KOTOUC.vyska * M)}" rx="2" fill="#c9a227" stroke="${INK}" stroke-width="1.5"/>`).join('');
	}
	return `<g transform="rotate(${-smer})"><rect x="${-w}" y="${-0.2 * M}" width="${2 * w}" height="${f(dole + 0.2 * M)}" rx="6" fill="#fff" stroke="${barva}" stroke-width="6"/>${znacky}<path d="M0,0${vlna}L0,${f(u * M)}" fill="none" stroke="#6c757d" stroke-width="3"/>`
		+ `<path d="M${-w + 5},${f(u * M)}H${w - 28}" stroke="${ukazatel}" stroke-width="5"/><path d="M0,${f(u * M)}V${f(oko)}a${r},${r} 0 1 1 ${-r},${r}" fill="none" stroke="#343a40" stroke-width="5"/>${z}${sila ? sipka(0, K, K + F * n.sipka * M, sila) : ''}${cara ? `<path d="M${-w - 14},${f(Y(S.znacka(co, 0)))}h14" stroke="#c2410c" stroke-width="4"/>` : ''}</g>`;
}
const kus = (x, y, obsah) => `<g transform="translate(${f(x)} ${f(y)})">${obsah}</g>`;

function sila() {
	const F = 3, K = -S.pusobiste('sila', S.natazeni('sila', F)) * M;
	const sloupec = (x, N) => kus(x, 70, silomer('sila', N, { zavazi: N })) + text(x, 36, N ? `${N} N` : '0 N') + text(x, 445, N ? `${N * 100} g` : 'bez závaží', INK, 20);
	return `<svg viewBox="0 0 840 470" role="img" aria-label="Siloměr v řezu bez závaží, s jedním a se třemi závažími. Čím větší síla, tím víc je pružina natažená a tím delší je šipka. Vpravo siloměr tažený silou 3 newtony vodorovně.">${sloupec(75, 0)}${sloupec(225, 1)}${sloupec(375, 3)}${kus(500, 300, silomer('sila', F, { smer: 90 }))}${text(500 + K, 262, 'působiště', '#c92a2a', 20)}${text(640, 205, 'tah do strany: 3 N')}</svg>`;
}
function deformace() {
	const s = (x, F, nej, zav, a, b) => kus(x, 80, silomer('deformace', F, { nej, zavazi: zav, cara: true })) + text(x, 28, a, INK, 20) + text(x, 52, b, INK, 20);
	return `<svg viewBox="0 0 960 480" role="img" aria-label="Čtyřikrát tentýž siloměr. Se silou 4 newtony je pružina natažená a po sundání závaží se vrátí na nulu. Po síle 8 newtonů zůstane protažená.">${s(120, 4, 4, 4, 'síla 4 N', 'natáhla se')}${s(360, 0, 4, 0, 'závaží pryč', 'pružná: vrátila se')}${s(600, 8, 8, 8, 'síla 8 N', 'mimo rozsah')}${s(840, 0, 8, 0, 'závaží pryč', 'trvalá: zůstala')}</svg>`;
}
function vzajemne() {
	const F = 3, d = -S.pusobiste('vzajemne', S.natazeni('vzajemne', F)) * M, X = 380, a = F * S.NASTAVENI.vzajemne.sipka * M, v = (s, b, y) => `<g transform="translate(${X} 120) rotate(${s})">${sipka(0, 0, a, b)}</g>`;
	return `<svg viewBox="0 0 760 250" role="img" aria-label="Dva siloměry zaháknuté do sebe. Oba ukazují 3 newtony. Dvě stejně dlouhé šipky míří od háčků opačným směrem.">${kus(X - d, 120, silomer('vzajemne', F, { smer: 90, barva: '#4c86c6', ukazatel: '#e03131', sila: null }))}${kus(X + d, 120, silomer('vzajemne', F, { smer: -90, barva: '#4f9f63', ukazatel: '#e03131', sila: null }))}${v(90, '#1864ab')}${v(-90, '#2b8a3e')}${text(X - d + 90, 50, '3 N')}${text(X + d - 90, 50, '3 N')}${text(X - 20, 205, 'levý táhne pravý', '#1864ab', 20, 'end')}${text(X + 20, 205, 'pravý táhne levý', '#2b8a3e', 20, 'start')}</svg>`;
}
export const nahrada = (co = 'sila') => ({ sila, deformace, vzajemne })[co]();
