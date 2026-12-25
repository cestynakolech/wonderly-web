// Hranol a kapka: dráhy paprsků podle zákona lomu. Jen čísla, bez three.js: používá je model, náhradní obrázek i zkoušky.
// Všechno leží ve svislé rovině x, y. Paprsek má bod p a jednotkový směr d, úhly se měří ve stupních.
export const RAD = Math.PI / 180;
// ── látky: index lomu podle vlnové délky (nm), Sellmeierovy rovnice ──
const SELL = {
	sklo: [[1.62153902, 0.0122241457], [0.256287842, 0.0595736775], [1.64447552, 147.468793]],       // těžké optické sklo SF10 (hranol)
	lehke: [[1.03961212, 0.00600069867], [0.231792344, 0.0200179144], [1.01046945, 103.560653]],      // lehké optické sklo BK7 (spojka)
	voda: [[0.5684027565, 0.005101829712], [0.1726177391, 0.01821153936], [0.02086189578, 0.02620722293], [0.1130748688, 10.69792721]], // voda 20 °C
};
const sell = (latka, nm) => { const q = (nm / 1000) ** 2; return Math.sqrt(1 + SELL[latka].reduce((s, [b, c]) => s + (b * q) / (q - c), 0)); };
export const ZVETSENI = 3; // v kapce je rozdíl mezi barvami zvětšený třikrát, jinak by barvy na obrazovce splynuly (řečeno pod modelem)
export const KRAJ = [690, 405]; // nejdelší (červená) a nejkratší (fialová) kreslená vlnová délka
export const index = (latka, nm) => (latka === 'kapka' ? sell('voda', KRAJ[0]) + ZVETSENI * (sell('voda', nm) - sell('voda', KRAJ[0])) : sell(latka, nm));

// ── barvy spektra v pořadí z výkladu ──
export const BARVY = [['červená', 675, '#ff2b2b'], ['oranžová', 610, '#ff7a14'], ['žlutá', 580, '#ffe02e'], ['zelená', 535, '#1fcf55'], ['modrá', 480, '#2a9dff'], ['indigová', 445, '#3f4dff'], ['fialová', 415, '#a33cff']].map(([nazev, nm, hex]) => ({ nazev, nm, hex }));
const lin = (hex) => [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const LIN = BARVY.map((b) => [b.nm, lin(b.hex)]);
function hruba(nm) { if (nm >= LIN[0][0]) return LIN[0][1]; for (let i = 1; i < LIN.length; i++) if (nm >= LIN[i][0]) { const [a, A] = LIN[i - 1], [b, B] = LIN[i], k = (a - nm) / (a - b); return A.map((x, j) => x + (B[j] - x) * k); } return LIN[LIN.length - 1][1]; }
export const VZORKU = 61;
export const VLNY = Array.from({ length: VZORKU }, (_, i) => KRAJ[0] + ((KRAJ[1] - KRAJ[0]) * i) / (VZORKU - 1));
const SOUCET = VLNY.map(hruba).reduce((s, c) => s.map((x, i) => x + c[i]), [0, 0, 0]);
const SPEKTRUM = VLNY.map((nm) => hruba(nm).map((x, i) => x / SOUCET[i])); // všechny barvy dohromady dají přesně bílou (1, 1, 1)
const jas = (c) => { const m = Math.max(...c); return m > 0 ? c.map((x) => x / m) : c; };
/** Barva jedné vlnové délky (lineární RGB, nejjasnější složka 1). */
export const barva = (nm) => { const c = hruba(nm).map((x, i) => x / SOUCET[i]); return jas(c); };
/** Barva místa, kam dopadají všechny vzorky, pro které platí `je(i)`. Null = sem nedopadá nic. */
export function smes(je) { const s = [0, 0, 0]; let n = 0; for (let i = 0; i < VZORKU; i++) if (je(i)) { n++; for (let j = 0; j < 3; j++) s[j] += SPEKTRUM[i][j]; } return n ? jas(s) : null; }

// ── geometrie ──
export const smer = (st) => [Math.cos(st * RAD), Math.sin(st * RAD)];
export const uhel = (d) => Math.atan2(d[1], d[0]) / RAD;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1], plus = (p, d, t) => [p[0] + d[0] * t, p[1] + d[1] * t], minus = (a, b) => [a[0] - b[0], a[1] - b[1]];
export const vzdal = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** Zákon lomu n1 · sin α = n2 · sin β. N = normála plochy. Null = úplný odraz. */
export function lom(d, N, n1, n2) { const M = dot(d, N) > 0 ? N.map((x) => -x) : N, c = -dot(d, M), k = n1 / n2, q = 1 - k * k * (1 - c * c); if (q < 0) return null; const z = k * c - Math.sqrt(q); return [k * d[0] + z * M[0], k * d[1] + z * M[1]]; }
/** Zákon odrazu. */
export const odraz = (d, N) => { const k = 2 * dot(d, N); return [d[0] - k * N[0], d[1] - k * N[1]]; };
/** Průsečík paprsku s přímkou danou bodem a normálou. */
const naPrimku = (p, d, A, N) => plus(p, d, dot(minus(A, p), N) / dot(d, N));
/** Průsečík s kružnicí; ktery = 0 první, 1 druhý. */
const naKruh = (p, d, S, R, ktery) => { const m = minus(p, S), b = dot(m, d), q = b * b - dot(m, m) + R * R; return q < 0 ? null : plus(p, d, -b + (ktery ? 1 : -1) * Math.sqrt(q)); };
const jedn = (v) => { const l = Math.hypot(...v); return [v[0] / l, v[1] / l]; };

// ── hranol, spojka a stínítko ──
export const HRANOL = { strana: 7.5, delka: 6 };                    // rovnostranný trojúhelník, těžiště v počátku
export const NATOCENI = { od: -6, do: 10, krok: 2 };                 // o kolik stupňů je hranol natočený po směru hodinových ručiček
export const SVAZEK = { sirka: 0.4, pulZ: 0.9, delka: 9 };           // šířka svazku, polovina jeho hloubky a délka před hranolem
const DOPAD = 30, STRED_SV = 30 - 64;                                // směr bílého světla; směr osy spojky
export const STENA = HRANOL.strana / (2 * Math.sqrt(3));             // vzdálenost stěny od těžiště
const VSTUP = plus([-STENA * Math.cos(30 * RAD), STENA * 0.5], smer(60), 0); // střed levé stěny nenatočeného hranolu
/** Vrcholy hranolu po natočení. */
export const vrcholy = (fi) => [90, 210, 330].map((u) => smer(u - fi).map((x) => (x * HRANOL.strana) / Math.sqrt(3)));
export const OSA = smer(STRED_SV), PRICNE = smer(STRED_SV + 90);     // osa spojky a směr napříč (kladný = nahoru, k červené)
const VYSTUP = [STENA * Math.cos(30 * RAD), STENA * 0.5];
export const SPOJKA = { u: 10, R: 6.2, otvor: 3 };                   // vzdálenost od hranolu, poloměr obou ploch, poloměr čočky
SPOJKA.stred = plus(VYSTUP, OSA, SPOJKA.u); SPOJKA.pul = SPOJKA.R - Math.sqrt(SPOJKA.R ** 2 - (SPOJKA.otvor + 0.15) ** 2) + 0.05; // polovina tloušťky uprostřed
/**
 * Dráha jednoho paprsku hranolem: body [začátek, vstup do hranolu, výstup, (dvě plochy spojky,) stínítko].
 * bok = o kolik je paprsek vedle středu svazku.
 */
export function paprsekHranolem(nm, bok, fi, spojka, stin = STINITKO.u) {
	const d0 = smer(DOPAD), n = index('sklo', nm), N1 = smer(150 - fi), N2 = smer(30 - fi), z = plus(plus(VSTUP, d0, -SVAZEK.delka), smer(DOPAD + 90), bok);
	const a = naPrimku(z, d0, N1.map((x) => x * STENA), N1), d1 = lom(d0, N1, 1, n), b = naPrimku(a, d1, N2.map((x) => x * STENA), N2); let d = lom(d1, N2, n, 1); if (!d) return null;
	const body = [z, a, b], smery = [d0, d1, d]; let p = b;
	if (spojka) {
		const m = index('lehke', nm), { R, pul, stred } = SPOJKA, S1 = plus(stred, OSA, R - pul), S2 = plus(stred, OSA, pul - R);
		const q = naKruh(p, d, S1, R, 0), e = lom(d, jedn(minus(q, S1)), 1, m), w = naKruh(q, e, S2, R, 1); d = lom(e, jedn(minus(w, S2)), m, 1);
		body.push(q, w); smery.push(e, d); p = w;
	}
	body.push(naPrimku(p, d, plus(VYSTUP, OSA, stin), OSA)); return { body, smery };
}
export const STINITKO = { u: 0, pul: 5, pulZ: 3 };
// stínítko stojí tam, kde spojka svede k sobě krajní barvy: vzdálenost se najde výpočtem
{ const mezera = (u) => { const [c, f] = KRAJ.map((nm) => paprsekHranolem(nm, 0, 0, true, u).body.at(-1)); return dot(minus(c, f), PRICNE); }; let a = SPOJKA.u + 3, b = 60; for (let i = 0; i < 60; i++) { const s = (a + b) / 2; if (mezera(s) > 0) a = s; else b = s; } STINITKO.u = a; }
STINITKO.stred = plus(VYSTUP, OSA, STINITKO.u);
/** Kam na stínítko dopadne bod, měřeno od jeho středu; kladné = nahoru. */
export const naStinitku = (p) => dot(minus(p, STINITKO.stred), PRICNE);
/** Ohnisková vzdálenost spojky pro daný index (tenká čočka stačí na hloubku svazku). */
export const OHNISKO = SPOJKA.R / (2 * (index('lehke', 535) - 1));

// ── kapka ──
export const KAPKA = { R: 6, sirka: 0.5, pulZ: 0.3, pred: 7, za: 11 };
/** Paprsek, kterým kapka svítí na pozorovatele nejsilněji: poměr vzdálenosti od osy k poloměru a úhel mezi světlem ze Slunce a barvou. */
export function duhovy(nm) { const n = index('kapka', nm), i = Math.acos(Math.sqrt((n * n - 1) / 3)), r = Math.asin(Math.sin(i) / n); return { b: Math.sin(i), uhel: (4 * r - 2 * i) / RAD }; }
/** Lom, odraz, lom v kouli se středem S a poloměrem R. d0 = směr světla, b = vzdálenost od osy / R (vlevo od směru). */
export function kapkou(nm, b, S, R, d0) {
	const n = index('kapka', nm), bokem = [-d0[1], d0[0]], z = plus(plus(S, bokem, b * R), d0, -2 * R), nor = (p) => jedn(minus(p, S));
	const a = naKruh(z, d0, S, R, 0), d1 = lom(d0, nor(a), 1, n), c = naKruh(a, d1, S, R, 1), d2 = odraz(d1, nor(c)), e = naKruh(c, d2, S, R, 1), d3 = lom(d2, nor(e), n, 1);
	return { body: [a, c, e], smery: [d0, d1, d2, d3] };
}
/** Velká kapka: světlo přichází vodorovně zleva, od Slunce. */
export function paprsekKapkou(nm, bok) { const { R, pred, za } = KAPKA, b = duhovy(535).b + bok / R, { body, smery } = kapkou(nm, b, [0, 0], R, [1, 0]), e = kapkou(535, duhovy(535).b, [0, 0], R, [1, 0]), N = e.smery[3]; return { body: [[-R - pred, b * R], ...body, naPrimku(body[2], smery[3], plus(e.body[2], N, za), N)], smery }; }

// ── svazek ze všech barev: průřezy s barvou každého místa ──
/**
 * drahy(nm, bok) vrátí dráhu; díly = počet průřezů v každém úseku. Výsledek: průřezy { a, b (krajní body, b = strana červené), barvy[], usek, t }.
 * Kde se barvy překrývají, je svazek bílý, kde se rozešly, jsou vidět zvlášť. Počítá se to, nekreslí od oka.
 */
export function svazek(drahy, sirka, dilky, K = 28) {
	const kraje = VLNY.map((nm) => [drahy(nm, -sirka / 2), drahy(nm, sirka / 2)].map((x) => x.body)), g = drahy(535, 0), cer = drahy(KRAJ[0], 0).body, fia = drahy(KRAJ[1], 0).body, ven = [];
	const mezi = (B, s, t) => [B[s][0] + (B[s + 1][0] - B[s][0]) * t, B[s][1] + (B[s + 1][1] - B[s][1]) * t];
	dilky.forEach((D, s) => { for (let k = 0; k <= D; k++) {
		const t = k / D, d = g.smery[s], c = mezi(cer, s, t), f = mezi(fia, s, t); let u = [-d[1], d[0]]; if (dot(minus(c, f), u) < 0) u = u.map((x) => -x);
		let lo = 1e9, hi = -1e9, a, b; const R = kraje.map((q) => { let l = 1e9, h = -1e9; for (const B of q) { const p = mezi(B, s, t), v = dot(p, u); if (v < l) l = v; if (v > h) h = v; if (v < lo) { lo = v; a = p; } if (v > hi) { hi = v; b = p; } } return [l, h]; });
		const barvy = []; for (let j = 0; j <= K; j++) { const v = lo + ((hi - lo) * (j * 0.998 + K * 0.001)) / K; barvy.push(smes((i) => R[i][0] <= v && v <= R[i][1]) ?? barvy.at(-1) ?? [1, 1, 1]); }
		ven.push({ a, b, barvy, usek: s, t, konec: mezi(g.body, s, t) });
	} }); return ven;
}

// ── pohled na duhu: Slunce za zády, déšť vpředu ──
export const VYSKA_SLUNCE = 25, SVETLO = smer(-VYSKA_SLUNCE), RK = 0.36, OKO = 2.75, MISTA = [-4, 2, 8], DEST = { od: 11, do: 22, strop: 11.6 };
/** Vzdálenost oka od paprsku, který z kapky vychází v barvě nm (se znaménkem). */
const mimo = (nm, S, oko) => { const { body, smery } = kapkou(nm, duhovy(nm).b, S, RK, SVETLO), d = smery[3]; return (oko[0] - body[2][0]) * d[1] - (oko[1] - body[2][1]) * d[0]; };
/** Barva (vlnová délka), kterou kapka pošle přesně do oka, nebo null. */
export function doOka(S, oko) { let [a, b] = KRAJ, fa = mimo(a, S, oko); const fb = mimo(b, S, oko); if (fa * fb > 0) return null; for (let i = 0; i < 40; i++) { const m = (a + b) / 2, fm = mimo(m, S, oko); if (fa * fm <= 0) b = m; else { a = m; fa = fm; } } return (a + b) / 2; }
const nahoda = (() => { let s = 20261224; return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; })();
/** Kapky v rovině, kde stojí Slunce, pozorovatel i my: pro každé místo pozorovatele je v dešti aspoň jedna kapka od každé barvy. Žádná kapka nesvítí ze dvou míst. */
export const KAPKY = (() => {
	const K = [], volno = (p, m) => K.every((q) => vzdal(p, q) > m) && MISTA.filter((x) => doOka(p, [x, OKO])).length < 2;
	for (const x of MISTA) for (const { nm } of BARVY) for (let i = 0; i < 4000; i++) { // kapka se posadí na polopřímku, po které její barva přijde do oka
		const { body, smery } = kapkou(nm, duhovy(nm).b, [0, 0], RK, SVETLO), d = smery[3], cx = DEST.od + 0.5 + nahoda() * (DEST.do - DEST.od - 1), t = (x - cx) / d[0], S = [cx - body[2][0], OKO - d[1] * t - body[2][1]];
		if (S[1] < DEST.strop && volno(S, i < 3000 ? 1 : 0.8)) { K.push(S); break; }
	}
	for (let i = 0; i < 3000 && K.length < 95; i++) { const p = [DEST.od + nahoda() * (DEST.do - DEST.od), 0.8 + nahoda() * (DEST.strop - 0.8)]; if (volno(p, 1)) K.push(p); }
	return K;
})();
