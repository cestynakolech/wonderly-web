// Bedna na rampě: všechny výpočty bez three.js. Metr v modelu = 1 dílek scény, síly v newtonech.
// Rampa: F = G · h : l bez tření. Práce: W = F · s. Lana: výslednice dvou sil ze společného působiště.

export const TIHA = 600, VYSKA = 1, DELKY = [2, 3, 4, 6];
/** Bedna na kolečkách: délka, výška, šířka, poloměr kolečka, vzdálenost náprav. */
export const BEDNA = { a: 0.7, b: 0.55, c: 0.6, r: 0.09, naprav: 0.44 };
export const silaRampy = (l) => (TIHA * VYSKA) / l;

const RYCHLOST = 1.1, KRAJ = 0.45; // m/s; kolik bedna popojede po rovině pod rampou a nahoře
/** Dráha náprav: rovina, rampa, plošina. s = 0 je pata rampy, y náprav už počítá s poloměrem kolečka. */
function naprava(l, s) {
	const w = Math.sqrt(l * l - VYSKA * VYSKA), d = (BEDNA.r * (1 - l / w)) * w / VYSKA, x0 = -w + d;
	if (s <= 0) return [x0 + s, BEDNA.r];
	if (s >= l) return [x0 + w + (s - l), BEDNA.r + VYSKA];
	return [x0 + (w * s) / l, BEDNA.r + (VYSKA * s) / l];
}
/** Bedna ve vzdálenosti s: střed mezi nápravami, sklon a síla. Síla je na rovině 0, na rampě G · h : l, mezi tím podle toho, kolik kol už stoupá. */
export function naRampe(l, s) {
	const p = BEDNA.naprav / 2, [x1, y1] = naprava(l, s - p), [x2, y2] = naprava(l, s + p), cela = s - p > -1e-9 && s + p < l + 1e-9;
	return { x: (x1 + x2) / 2, y: (y1 + y2) / 2, sklon: Math.atan2(y2 - y1, x2 - x1), F: cela ? silaRampy(l) : (TIHA * (y2 - y1)) / BEDNA.naprav, cela };
}
const tam = (f) => (f < 0.5 ? 2 * f : 2 - 2 * f); // cyklus = stejnou rychlostí nahoru a hned zase zpátky
export const cyklusRampy = (l) => (2 * (l + 2 * KRAJ)) / RYCHLOST;
export const rampaVeFazi = (l, f) => { const s = -KRAJ + tam(f) * (l + 2 * KRAJ); return { ...naRampe(l, s), s }; };
export const fazeRampy = (l, s) => (s + KRAJ) / (2 * (l + 2 * KRAJ));
export const CYKLUS_SVISLE = 4;
export const svisleVeFazi = (f) => ({ x: -0.62, y: BEDNA.r + VYSKA * tam(f), sklon: 0, F: TIHA, cela: true, s: 0 });

// ── kopec: přímá cesta a serpentiny se stálým sklonem ─────────────────────
export const KRAT = 4; // kolikrát jsou serpentiny delší než přímá cesta
export const KOPEC = { R0: 3.4, R1: 0.9, H: 1.5, prima: 0.5, okolo: -0.45, pul: 0.27 };
const P = KOPEC.H / (KOPEC.R0 - KOPEC.R1), SIN = P / Math.hypot(1, P);
// stálý sklon na kuželu = logaritmická spirála; c vyjde z podmínky, že je délka KRAT-násobek přímé cesty
const C = Math.sqrt((KRAT * KRAT * (P * P)) / (SIN * SIN) - 1 - P * P), UHEL = C * Math.log(KOPEC.R0 / KOPEC.R1), TAU = Math.PI * 2;
const spiralaR = (t) => KOPEC.R0 * Math.exp(-t / C);
const kuzel = (r) => Math.min(KOPEC.H, Math.max(0, P * (KOPEC.R0 - r)));
/** Výška terénu: kužel s rovným vrškem, podél serpentin zaříznutý do roviny. */
export function teren(x, z) {
	const r = Math.hypot(x, z), h = kuzel(r), fi = Math.atan2(x, z);
	const bokem = Math.cos(fi - KOPEC.prima) > 0 ? Math.abs(r * Math.sin(fi - KOPEC.prima)) : 9;
	let nej = null;
	for (let t = (((fi - KOPEC.okolo) % TAU) + TAU) % TAU; t <= UHEL + 0.35; t += TAU) { const d = Math.abs(r - spiralaR(t)); if (!nej || d < nej.d) nej = { d, y: kuzel(spiralaR(t)) }; }
	if (!nej || nej.d > 0.55) return h;
	const zarez = nej.d < 0.33 ? 1 : (0.55 - nej.d) / 0.22, u = Math.min(1, Math.max(0, (bokem - 0.3) / 0.2));
	return h + (nej.y - h) * zarez * u;
}
/** Kreslí cestu po kouscích: [délka, zatočení v radiánech na dílek]. */
const zelva = (x, z, h, kusy) => { const b = [], k = 0.03; for (const [l, t] of kusy) { const n = Math.ceil(l / k), q = l / n; for (let i = 0; i < n; i++) { h += (t * q) / 2; x += Math.sin(h) * q; z += Math.cos(h) * q; h += (t * q) / 2; b.push([x, z]); } } return { b, x, z, h }; };
const OBRAT = 0.2, kapka = (st) => [[(OBRAT * Math.PI) / 3, st / OBRAT], [(OBRAT * 5 * Math.PI) / 3, -st / OBRAT], [(OBRAT * Math.PI) / 3, st / OBRAT]]; // otočka zpátky na stejnou cestu
function trasa(nahoru, hNahore, hDole, st) {
	const k = nahoru[nahoru.length - 1], z = nahoru[0], horni = zelva(...k, hNahore, kapka(st)).b, dolni = zelva(...z, hDole, kapka(st)).b;
	const vse = [...nahoru, ...horni, ...[...nahoru].reverse(), ...dolni], body = [], delky = [0];
	for (const [x, zz] of vse) { const y = kuzel(Math.hypot(x, zz)), q = body[body.length - 1]; if (q) { const d = Math.hypot(x - q[0], y - q[1], zz - q[2]); if (d < 1e-6) continue; delky.push(delky[delky.length - 1] + d); } body.push([x, y, zz]); }
	const r = (b) => Math.hypot(b[0], b[2]), od = body.findIndex((b) => r(b) <= KOPEC.R0 + 1e-6), doo = body.findIndex((b) => r(b) <= KOPEC.R1 + 1e-6);
	return { nahoru, horni, dolni, body, delky, delka: delky[delky.length - 1], svah: [delky[od], delky[doo]] };
}
function primaCesta() {
	const s = Math.sin(KOPEC.prima), c = Math.cos(KOPEC.prima), b = [], n = 160, a = KOPEC.R0 + 0.4;
	for (const r of [...Array.from({ length: n + 1 }, (_, i) => a + ((0.6 - a) * i) / n), KOPEC.R0, KOPEC.R1].sort((x, y) => y - x)) b.push([r * s, r * c]);
	return trasa(b, KOPEC.prima + Math.PI, KOPEC.prima, 1);
}
function serpentiny() {
	const smer = (t) => { const f = KOPEC.okolo + t; return Math.atan2(Math.cos(f) - Math.sin(f) / C, -Math.sin(f) - Math.cos(f) / C); }, misto = (t) => { const r = spiralaR(t), f = KOPEC.okolo + t; return [r * Math.sin(f), r * Math.cos(f)]; };
	const [x, z] = misto(0), h = smer(0), n = 700, dole = Array.from({ length: 16 }, (_, i) => [x - Math.sin(h) * 0.5 * (1 - i / 16), z - Math.cos(h) * 0.5 * (1 - i / 16)]);
	const spirala = Array.from({ length: n + 1 }, (_, i) => misto((UHEL * i) / n)), konec = zelva(...misto(UHEL), smer(UHEL), [[0.5, 1 / 0.45]]);
	return trasa([...dole, ...spirala, ...konec.b], konec.h, h + Math.PI, -1);
}
export const CESTY = { prima: primaCesta(), okolo: serpentiny() };
const RYCHLOST_AUTA = 1.7, AUTO = 0.4; // vzdálenost náprav auta
export const cyklusCesty = (id) => CESTY[id].delka / RYCHLOST_AUTA;
function naTrase(t, s) {
	s = ((s % t.delka) + t.delka) % t.delka; let a = 0, b = t.delky.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (t.delky[m] <= s) a = m; else b = m; }
	const u = (s - t.delky[a]) / (t.delky[b] - t.delky[a]); return t.body[a].map((v, i) => v + (t.body[b][i] - v) * u);
}
/** Auto na cestě: nápravy, jestli jede nahoru, a síla v násobku té, která je potřeba na přímé cestě. Síla vždy míří do kopce. */
export function autoVeFazi(id, f) {
	const t = CESTY[id], s = f * t.delka, zad = naTrase(t, s - AUTO / 2), pred = naTrase(t, s + AUTO / 2), dy = pred[1] - zad[1], l = Math.hypot(...pred.map((v, i) => v - zad[i]));
	const p = AUTO / 2, [a, b] = t.svah, kon = t.delky.findIndex((_, i) => i > t.nahoru.length + t.horni.length && Math.hypot(t.body[i][0], t.body[i][2]) >= KOPEC.R1 - 1e-6), c = t.delky[kon] ?? 1e9, cela = (s - p >= a - 0.01 && s + p <= b + 0.01) || (s - p >= c - 0.01 && s + p <= c + (b - a) + 0.01);
	return { zad, pred, nahoru: dy >= 0, sila: cela ? 1 / (id === 'prima' ? 1 : KRAT) : Math.abs(dy) / l / SIN, cela };
}
/** Fáze, ve které auto ujelo danou část stoupání. */
export const fazeCesty = (id, cast) => { const t = CESTY[id], [a, b] = t.svah; return (a + AUTO / 2 + 0.02 + (b - a - AUTO - 0.04) * cast) / t.delka; };

// ── práce: W = F · s jen při posunu ve směru síly ─────────────────────────
export const PRACE = { zvedani: { F: 50, kona: true }, neseni: { F: 50, kona: false }, posun: { F: 20, kona: true } };
export const DRAHY = [1, 2];
const ZPET = 1.1; // s: návrat na začátek, práce se při něm nepočítá
const cast = (doba) => doba / (doba + ZPET);
export const cyklusPrace = (s) => s / 0.6 + ZPET;
export const konecPrace = (s) => cast(s / 0.6);
const tamAZpet = (f, q) => (f <= q ? { u: f / q, zpet: false } : { u: 1 - (f - q) / (1 - q), zpet: true });
/** ujeto = 0 až s; hotovo = celá dráha je za námi (krok jádra končí 1e-4 cyklu před cílem). */
export function praceVeFazi(jak, s, f) { const { u, zpet } = tamAZpet(f, konecPrace(s)), hotovo = !zpet && u > 0.999, d = hotovo ? s : u * s; return { ujeto: d, zpet, hotovo, F: PRACE[jak].F, W: PRACE[jak].kona ? PRACE[jak].F * d : 0 }; }

// ── lana: F₁ = 40 N, F₂ = 30 N, mění se jen úhel mezi nimi ────────────────
export const SILY = [40, 30];
export const UHLY = { stejne: 0, maly: (44 * Math.PI) / 180, velky: Math.PI / 2, opacne: Math.PI };
/** Výslednice leží v kladném směru osy x; a1 a a2 jsou směry obou sil od ní. */
export function vyslednice(id) {
	const u = UHLY[id], [a, b] = SILY, x = a + b * Math.cos(u), y = b * Math.sin(u), F = Math.hypot(x, y), o = id === 'stejne' || id === 'opacne' ? 0 : Math.atan2(y, x);
	return { F, cele: Math.round(F), asi: Math.abs(F - Math.round(F)) > 1e-6, a1: o, a2: o - u };
}
export const CYKLUS_LAN = 4, KONEC_LAN = cast(CYKLUS_LAN - ZPET);
export const lanaVeFazi = (f) => { const q = tamAZpet(f, KONEC_LAN); return { ...q, x: -0.8 + 1.6 * q.u, hotovo: !q.zpet && q.u > 0.999 }; };
