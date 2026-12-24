// Náhradní obrázek bez WebGL: dvě konstrukce obrazu v řezu. Paprsky i obraz počítá fyzika.js.
import * as O from './fyzika.js';

const INK = '#2b2a26', c = (v) => v.toFixed(1), BARVA = { rovnobezny: '#e67700', stredovy: '#2b8a3e', ohniskovy: '#1864ab' };
const text = (x, y, t, b = INK, v = 23) => `<text x="${c(x)}" y="${c(y)}" text-anchor="middle" font-size="${v}" font-weight="bold" fill="${b}">${t}</text>`;

function kresba(prvek, a, Y0, nadpis, s) {
	const m = 10.4, X = (x) => 430 + (x - (O.PRVKY[prvek].zrcadlo ? -12 : 3)) * m, Y = (y) => Y0 - y * m, { f, zrcadlo } = O.PRVKY[prvek], o = O.obraz(f, a), xo = O.mistoObrazu(prvek, a);
	const cara = (b, barva, w = 4, navic = '') => `<polyline points="${b.map(([x, y]) => `${c(X(x))},${c(Y(y))}`).join(' ')}" fill="none" stroke="${barva}" stroke-width="${w}" stroke-linejoin="round" ${navic}/>`;
	const svicka = (x, k, pruhledna) => `<g transform="translate(${c(X(x))} ${c(Y(0))}) scale(${c(Math.abs(k) * 10) / 10} ${c(k * 10) / 10})" ${pruhledna ? 'opacity=".6"' : ''}><rect x="-13" y="-5" width="26" height="5" fill="#3b5bdb"/><rect x="-6" y="-29" width="12" height="24" fill="#fff3bf" stroke="${INK}"/><path d="M0 -46.8C9 -37 7 -29 0 -29S-9 -37 0 -46.8Z" fill="#ff922b" stroke="${INK}"/></g>`;
	const pap = O.vyznacne(prvek, a).map(({ druh, q }) => { const p = O.paprsek(prvek, a, [O.VYSKA, 0], q), k = O.konec(prvek, p, s); return cara([[-a, O.VYSKA], p.Q, k], BARVA[druh]) + (o.druh === 'zdanlivy' ? cara([p.Q, [xo, o.m * O.VYSKA]], BARVA[druh], 3, 'stroke-dasharray="4 8"') : ''); }).join('');
	const obrys = Array.from({ length: 21 }, (_, i) => { const y = -O.OTVOR.zrcadlo + i * O.OTVOR.zrcadlo / 10; return [O.plochaZrcadla(f, Math.abs(y)), y]; });
	const prv = zrcadlo ? cara(obrys, '#495057', 9) : `<path d="M${c(X(0))} ${c(Y(8.5))}Q${c(X(2.6))} ${c(Y(0))} ${c(X(0))} ${c(Y(-8.5))}Q${c(X(-2.6))} ${c(Y(0))} ${c(X(0))} ${c(Y(8.5))}Z" fill="#a5d8ff" fill-opacity=".7" stroke="#1864ab" stroke-width="3"/>`;
	const body = zrcadlo ? [[-O.F, 'F'], [-O.R, 'S'], [0, 'V']] : [[-O.F, 'F'], [O.F, 'F´'], [-2 * O.F, '2f'], [2 * O.F, '2f']];
	return text(430, Y0 - 138, nadpis) + cara([[zrcadlo ? -45 : -34, 0], [zrcadlo ? 16 : 40, 0]], '#868e96', 2, 'stroke-dasharray="12 7"') + prv + pap
		+ (s ? `<rect x="${c(X(s))}" y="${c(Y(9))}" width="8" height="${c(18 * m)}" fill="#495057"/>` : '') + svicka(-a, 1) + svicka(xo, o.m, true)
		+ body.map(([x, t]) => `<circle cx="${c(X(x))}" cy="${c(Y(0))}" r="5" fill="${INK}"/>` + text(X(x) + (t === 'V' ? 24 : 0), Y(0) + 27, t)).join('')
		+ text(X(xo), o.m > 0 ? Y(o.m * O.VYSKA) - 10 : Y(o.m * O.VYSKA) + 25, 'obraz', '#5f3dc4', 21);
}
const OBSAH = {
	zrcadlo: ['Nahoře duté zrcadlo a svíčka dál než poloměr: skutečný, převrácený a zmenšený obraz. Dole svíčka blíž než ohnisko: zdánlivý, vzpřímený a zvětšený obraz za zrcadlem.', () => kresba('dute', 30, 170, 'Svíčka dál než poloměr r: obraz je skutečný') + kresba('dute', 6, 460, 'Svíčka blíž než ohnisko: obraz je zdánlivý')],
	cocka: ['Nahoře spojka a svíčka dál než dvojnásobek ohniskové vzdálenosti: skutečný, převrácený a zmenšený obraz na stínítku. Dole svíčka blíž než ohnisko: zdánlivý, vzpřímený a zvětšený obraz.', () => kresba('spojka', 30, 170, 'Svíčka dál než 2f: ostrý obraz na stínítku', 20) + kresba('spojka', 6, 460, 'Svíčka blíž než f: lupa, obraz je zdánlivý')],
};
export const nahrada = (nastaveni) => `<svg viewBox="0 0 860 600" role="img" aria-label="${OBSAH[nastaveni][0]}">${OBSAH[nastaveni][1]()}</svg>`;
