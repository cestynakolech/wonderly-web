// Lampa, předmět a stín: rozměry a výpočet stínu. Jen čísla, bez three.js: používá je model, náhradní obrázek i zkoušky.
// Osa x vede od středu zdroje (x = 0) středem předmětu ke stínítku, y je nahoru. Světlo jde po přímkách.
// Předmět je kulatý kotouč, zdroj má poloměr a (bodový zdroj a = 0). Obojí stojí kolmo k ose x.
export const STINITKO = 8, KOTOUC = 0.8, TYC = 0.035; // vzdálenost stínítka od zdroje, poloměr kotouče, půlka tloušťky stojánku
export const STUL = -2.75, STENA = { nahore: 2.85, bok: 2.7 }, DESKA = { od: -0.7, do: 8.4, bok: 1.5 }; // DESKA = deska stolu
export const ZDROJ = { bodovy: 0, plosny: 0.5 }, PLOCHOST = 0.32; // lampa je zploštělá podél osy, aby její obrys byl opravdu kruh v rovině x = 0
export const MEZE = { u: 3.4, od: 5.6 }; // nejblíž ke zdroji a nejdál od něj

// ── poloha předmětu během jednoho kola: střed → k lampě → střed → ke stínítku → střed ──
const STRED = (MEZE.u + MEZE.od) / 2, VYKYV = (MEZE.od - MEZE.u) / 2;
export const poloha = (faze) => STRED - VYKYV * Math.sin(2 * Math.PI * faze);
export const fazePro = (d) => (((Math.asin(Math.min(1, Math.max(-1, (STRED - d) / VYKYV))) / (2 * Math.PI)) % 1) + 1) % 1;

/** Kam na stínítku (nebo jinde, x) dopadne paprsek z výšky a u zdroje, který míjí předmět ve výšce r. */
export const dopad = (a, r, d, x = STINITKO) => a + ((r - a) * x) / d;
/** Poloměr plného stínu: hranici dělá paprsek z okraje zdroje kolem okraje předmětu na téže straně. */
export const plnyStin = (d, a) => dopad(a, KOTOUC, d);
/** Vnější poloměr polostínu: paprsek z opačného okraje zdroje. U bodového zdroje je to totéž. */
export const polostin = (d, a) => dopad(-a, KOTOUC, d);

const SLOUPCU = 32;
/**
 * Jak velkou část zdroje je vidět z místa [x, y, z]: 1 = plné světlo, 0 = plný stín.
 * Předmět se z toho místa promítne do roviny zdroje; zbytek kruhu, který nezakryje, svítí.
 * Stejný výpočet dělá grafická karta v SHADER.
 */
export function osvit([x, y, z], d, a) {
	if (x <= d + 1e-3) return 1;
	const k = x / (x - d), cy = -y * (k - 1), cz = -z * (k - 1), r = KOTOUC * k, w = TYC * k;
	if (a === 0) return Math.hypot(cy, cz) < r || (Math.abs(cz) < w && cy > 0) ? 0 : 1;
	const krok = (2 * a) / SLOUPCU; let svetlo = 0, cele = 0;
	for (let i = 0; i < SLOUPCU; i++) {
		const s = -a + (i + 0.5) * krok, h = Math.sqrt(a * a - s * s), t2 = r * r - (s - cz) ** 2, t = Math.sqrt(Math.max(0, t2));
		const kryje = (od, ke) => Math.max(0, Math.min(h, ke) - Math.max(-h, od));
		const kruh = t2 > 0 ? kryje(cy - t, cy + t) : 0, sTyci = kryje(-1e3, cy + t); // stojánek sahá od středu kotouče dolů na stůl
		const podil = Math.min(1, Math.max(0, (Math.min(s + krok / 2, cz + w) - Math.max(s - krok / 2, cz - w)) / krok));
		svetlo += 2 * h - (kruh + (sTyci - kruh) * podil); cele += 2 * h;
	}
	return svetlo / cele;
}

/** Totéž pro grafickou kartu; uSv = [vzdálenost předmětu, poloměr zdroje]. */
export const SHADER = `
uniform vec2 uSv; varying vec3 vSv;
float osvit(vec3 p) {
	float d = uSv.x, a = uSv.y, k = p.x / max(p.x - d, 1e-3), r = ${KOTOUC.toFixed(4)} * k, w = ${TYC.toFixed(4)} * k;
	vec2 c = -p.yz * (k - 1.0);
	// bodový zdroj: kde paprsek do tohoto místa protnul rovinu předmětu (hladké všude, proto z toho jde vzít šířka obrazového bodu)
	vec2 o = p.yz * d / max(p.x, 0.1); float okraj = min(length(o) - ${KOTOUC.toFixed(4)}, max(abs(o.y) - ${TYC.toFixed(4)}, o.x)), mez = max(fwidth(okraj), 1e-5);
	if (p.x <= d + 1e-3) return 1.0;
	if (a < 1e-4) return clamp(okraj / mez + 0.5, 0.0, 1.0);
	float krok = 2.0 * a / ${SLOUPCU}.0, svetlo = 0.0, cele = 0.0;
	for (int i = 0; i < ${SLOUPCU}; i++) {
		float s = -a + (float(i) + 0.5) * krok, h = sqrt(max(0.0, a * a - s * s)), q = s - c.y, t2 = r * r - q * q, t = sqrt(max(0.0, t2));
		float kruh = t2 > 0.0 ? max(0.0, min(h, c.x + t) - max(-h, c.x - t)) : 0.0, sTyci = max(0.0, min(h, c.x + t) + h);
		float podil = clamp((min(s + krok * 0.5, c.y + w) - max(s - krok * 0.5, c.y - w)) / krok, 0.0, 1.0);
		svetlo += 2.0 * h - mix(kruh, sTyci, podil); cele += 2.0 * h;
	}
	return svetlo / cele;
}`;

// ── paprsky: leží v rovině pootočené o NATOCENI od svislice, aby spodní paprsek nešel do stojánku ──
export const NATOCENI = (25 * Math.PI) / 180;
export const bod = (x, v) => [x, v * Math.cos(NATOCENI), -v * Math.sin(NATOCENI)];
/** Paprsky ze zdroje: a = místo na zdroji, r = kde protnou rovinu předmětu. Menší r než poloměr kotouče = předmět je zastaví. */
export const PAPRSKY = {
	bodovy: [-1.45, -1, -0.5, 0, 0.5, 1, 1.45].map((k) => ({ a: 0, r: k * KOTOUC })),
	plosny: [1, -1].flatMap((s) => [-1, 0, 1].map((k) => ({ a: s * ZDROJ.plosny, r: k * KOTOUC }))),
};
/** Začátek a konec paprsku v rovině [x, v]. */
export function paprsek({ a, r }, d) {
	return Math.abs(r) < KOTOUC - 1e-9 ? [[0, a], [d, r]] : [[0, a], [STINITKO, dopad(a, r, d)]];
}
