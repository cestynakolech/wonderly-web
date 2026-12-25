// Tvary oka a buněk sítnice. Jen čísla, bez three.js.
import { R, X, ZORNICE, OTVOR, ROHOVKA } from './optika.js';

const TAU = Math.PI * 2;
/** Řez: z oka zmizí část blíž k divákovi než z = rezV(x). Vpředu jde řez středem, aby byla vidět čočka, vzadu mělčeji, aby obraz na sítnici zůstal celý. */
export const REZ = 0.62;
export const rezV = (x) => Math.max(-0.03, REZ * Math.min(1, (x + 0.75) / 1.3));
const BEZ_REZU = () => 99;

/**
 * Těleso otočené kolem osy x mezi dvěma stejně dlouhými profily [x, r], oříznuté plochou z = rez(x).
 * cast 'zadni' = co po řezu zůstane (i s plochou řezu), 'predni' = odříznutý kus.
 */
export function obal(a, b, { rez = rezV, cast = 'zadni', dilku = 72 } = {}) {
	const pos = [], idx = [], N = a.length;
	const oblouk = (x, r) => { const q = rez(x), k = r > q ? Math.acos(Math.max(-1, q / Math.max(r, 1e-9))) : 0; return cast === 'zadni' ? [TAU / 4 + k, (5 * TAU) / 4 - k] : [TAU / 4 - k, TAU / 4 + k]; };
	const bod = ([x, r], t) => { const [od, ke] = oblouk(x, r), u = od + (ke - od) * t; return [x, r * Math.cos(u), r * Math.sin(u)]; };
	const sit = (m, k, f) => { const z = pos.length / 3; for (let i = 0; i <= m; i++) for (let j = 0; j <= k; j++) pos.push(...f(i, j / k)); for (let i = 0; i < m; i++) for (let j = 0; j < k; j++) { const p = z + i * (k + 1) + j, q = p + k + 1; idx.push(p, q, p + 1, q, q + 1, p + 1); } };
	const mezi = (p, q, s) => p.map((v, i) => v + (q[i] - v) * s);
	sit(N - 1, dilku, (i, t) => bod(a[i], t)); // vnější plocha
	sit(N - 1, dilku, (i, t) => bod(b[i], t)); // vnitřní plocha
	for (const i of [0, N - 1]) sit(1, dilku, (s, t) => mezi(bod(a[i], t), bod(b[i], t), s)); // kraje
	if (cast === 'zadni') for (const t of [0, 1]) sit(N - 1, 4, (i, s) => mezi(bod(a[i], t), bod(b[i], t), s)); // plocha řezu
	return { pos, idx, nor: null };
}

const rada = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
/** Oblouk kružnice se středem [s, 0]; úhel 0 = vlevo na ose, PI = vpravo na ose. */
const kruh = (s, r, od, ke, n = 40) => rada(n, (t) => { const u = od + (ke - od) * t; return [s - r * Math.cos(u), r * Math.sin(u)]; });

const u0 = Math.asin(OTVOR / R.stena);
const RHO = ROHOVKA.r, stredR = ROHOVKA.x, uR = Math.asin(OTVOR / RHO);
/** Profily dílů oka: [vnější, vnitřní]. */
export const PROFIL = {
	stena: [kruh(0, R.stena, u0, Math.PI, 60), kruh(0, R.stenaIn, u0, Math.PI, 60)],
	sitnice: [kruh(0, R.sitnice - 0.002, 1.75, Math.PI), kruh(0, R.sitniceIn, 1.75, Math.PI)],
	rohovka: [kruh(stredR, RHO, 0, uR, 24), kruh(stredR, RHO - 0.12, 0, uR, 24)],
	komora: [kruh(stredR, RHO - 0.13, 0, uR, 24), kruh(stredR, RHO - 0.13, 0, uR, 24).map(([, r]) => [X.duhovka - 0.08, r])],
	duhovka: [rada(12, (t) => [X.duhovka - 0.07, ZORNICE + (0.9 - ZORNICE) * t]), rada(12, (t) => [X.duhovka + 0.07, ZORNICE + (0.9 - ZORNICE) * t])],
	zaves: [[[X.cocka - 0.06, 0.74], [X.cocka - 0.14, 1.41]], [[X.cocka + 0.06, 0.74], [X.cocka + 0.16, 1.4]]], // drží čočku, patří ke stěně
	sklivec: [rada(40, (t) => { const r = R.sklivec * Math.sin((t * TAU) / 4); return [Math.sqrt(Math.max(0, R.sklivec ** 2 - r * r)), r]; }), rada(40, (t) => { const r = R.sklivec * Math.sin((t * TAU) / 4); return [Math.max(-0.62, -Math.sqrt(Math.max(0, R.sklivec ** 2 - r * r))), r]; })],
};
export const OKOLI_ROHOVKY = PROFIL.rohovka[0].map(([x, r]) => [x - 0.22, r]); // neviditelné místo pro prst před rohovkou
/** Oční čočka: t = poloviční tloušťka na ose. Objem se nemění, proto je kulatější čočka i nižší. */
export function cockaTvar(t, vyska = vyskaCocky(t)) {
	const p = (s) => rada(20, (k) => { const r = vyska * Math.sin((k * TAU) / 4); return [X.cocka + s * t * Math.sqrt(Math.max(0, 1 - (r / vyska) ** 2)), r]; });
	return obal(p(-1), p(1), { rez: BEZ_REZU, dilku: 48 });
}
export const vyskaCocky = (t) => 0.62 * Math.sqrt(Math.sqrt(0.37 / t)); // mírně nižší, když je silnější
/** Čočka v brýlích, střed v počátku: rozptylka je na okraji tlustší, spojka uprostřed. */
export function bryleTvar(druh) {
	const V = 0.72, tl = (r) => (druh === 'spojka' ? 0.05 + 0.15 * (1 - (r / V) ** 2) : 0.04 + 0.15 * (r / V) ** 2), p = (s) => rada(16, (k) => [s * tl(k * V), k * V]);
	return obal(p(-1), p(1), { rez: BEZ_REZU, dilku: 56 });
}
export const BRYLE_VYSKA = 0.72, ODLOZENE = 1.72; // o kolik jsou odložené brýle výš, mimo paprsky
export const NERV = { smer: [Math.cos(0.6), -Math.sin(0.6)], od: 1.72, ke: 2.75, r: 0.27 };

// ── rozložený pohled: dvě řady, nahoře čím světlo prochází, dole zbytek ──
export const ROZLOZENI = {
	rohovka: { posun: [-2.35, 2, 0] }, komora: { posun: [-0.85, 2, 0], stitek: 'dole' }, duhovka: { posun: [0.15, 2, 0] }, cocka: { posun: [1, 2, 0] }, sklivec: { posun: [2.1, 2, 0] },
	stena: { posun: [-2.5, -2.05, 0], stitek: 'dole' }, sitnice: { posun: [0.75, -2.05, 0], stitek: 'dole' }, nerv: { posun: [2.9, -1.1, 0], stitek: 'dole' },
	rozptylka: { posun: [-3.1, 2 - ODLOZENE, 0], stitek: 'dole' }, spojka: { posun: [-3.1, 2 - ODLOZENE, 0], stitek: 'dole' },
};
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
/** Záběr kamery. uzky = telefon: model je výš, dole je místo na okénko s obrazem a na tlačítka přiblížení. nizky = telefon na šířku: rozložené díly vyplní výšku, čísla se pak nevytlačí ven. tesne = úzké plátno od 1000 px (tablet): tlačítka jsou nahoře, rozložené díly proto nejdou výš. */
export function zaber(nastaveni, varianta, t, uzky, nizky, tesne) {
	if (nastaveni === 'sitnice') return [[-4.3, -2.75, -1], [2.75, 3, 1]];
	const vpravo = [[-8.1, uzky ? -4.4 : -3.1, -1.2], [2.75, 2.45, 1.2]], ven = [[varianta === 'zdrave' ? -4.9 : -6.4, nizky ? -4.1 : tesne ? -4 : uzky ? -5.4 : -4, -1.2], [5.2, nizky ? 3.9 : tesne ? 6.4 : uzky ? 4.4 : 5.6, 0.9]];
	return [mix(vpravo[0], ven[0], t), mix(vpravo[1], ven[1], t)];
}

// ── sítnice zblízka: buňky leží podél osy x, světlo jde zleva ──
export const RADY = [1.5, 0.75, 0, -0.75, -1.5], HLOUBKY = [0.8, 0, -0.8];
const ROZMISTENI = [['cipkyC', 'tycinky', 'cipkyZ', 'tycinky', 'cipkyM'], ['tycinky', 'cipkyM', 'cipkyC', 'cipkyZ', 'tycinky'], ['cipkyZ', 'tycinky', 'cipkyM', 'tycinky', 'cipkyC']]; // přední řada má od každého druhu aspoň jednu
export const BUNKY = ROZMISTENI.flatMap((r, i) => r.map((druh, j) => ({ druh, y: RADY[j], z: HLOUBKY[i] })));
const TELO = [[-0.04, 0], [-0.04, 0.08], [0.25, 0.08], [0.4, 0.23], [0.8, 0.23], [0.95, 0.12]];
export const BUNKA = {
	tycinka: [...TELO, [1.02, 0.17], [2.2, 0.17], [2.3, 0.13], [2.35, 0]],                 // stejně široká až do konce
	cipek: [...TELO, [1.02, 0.3], [1.15, 0.32], [1.3, 0.3], [2.05, 0.07], [2.12, 0]],        // do špičky
};
export const VRSTVA = { x0: -0.22, x1: 0, y: 1.95, z: 1.2 };
/** Paprsky světla: každá barva má vlastní místa, aby se nekryly. */
export const PAPRSKY = { c: 0.2, z: 0, m: -0.2 }; // posun ve výšce
export const PAPRSEK_OD = -4.2, PAPRSEK_DO = -0.32;

const BARVY = { c: ['vidíme červenou', '#ff0000'], z: ['vidíme zelenou', '#00ff00'], m: ['vidíme modrou', '#0000ff'], cz: ['mozek složí žlutou', '#ffff00'], zm: ['mozek složí azurovou', '#00ffff'], cm: ['mozek složí purpurovou', '#ff00ff'], czm: ['mozek složí bílou', '#ffffff'], '': ['tma: vidíme černou', '#000000'] };
/** Co z reakce čípků složí mozek. svetla = písmena c, z, m v tomto pořadí, nebo 'sero'. */
export function vjem(svetla) {
	if (svetla === 'sero') return { text: 'šero: bez barev', barva: '#6b7178', reaguje: ['tycinky'] };
	const [text, barva] = BARVY[svetla], reaguje = [...svetla].map((k) => ({ c: 'cipkyC', z: 'cipkyZ', m: 'cipkyM' })[k]);
	return { text, barva, reaguje };
}
