// Společné výpočty dalších nastavení modelu atomu (izotopy, tření): jádro jako plný shluk kuliček a dráhy elektronů. Bez three.js.
export const hladce = (t) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };
export const skalar = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const jednotkovy = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
const krizem = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Otáčení směru a do směru b, t = 0 až 1. */
export function mezi(a, b, t) {
	const u = Math.acos(Math.min(1, Math.max(-1, skalar(a, b)))), s = Math.sin(u); if (s < 1e-4) return t < 0.5 ? a : b;
	const p = Math.sin((1 - t) * u) / s, q = Math.sin(t * u) / s; return a.map((x, k) => p * x + q * b[k]);
}

/**
 * Plný shluk: jedna kulička uprostřed a kolem ní místa ve vrcholech dvacetistěnu (sousedé se skoro dotýkají, nikdo se nepřekrývá).
 * Osa míří tam, kde má zůstat volné místo pro 13. kuličku; `navrch` je místo 14. kuličky v důlku mezi třemi jinými.
 */
export function shluk(r, osa, natoceni = 0) {
	const o = jednotkovy(osa), u = jednotkovy(krizem([0, 1, 0], o)), v = krizem(o, u), S = Math.atan(2);
	const bod = (sirka, delka) => o.map((x, k) => Math.cos(sirka) * x + Math.sin(sirka) * (Math.cos(delka) * u[k] + Math.sin(delka) * v[k]));
	const horni = [0, 1, 2, 3, 4].map((i) => bod(S, natoceni + (i * 2 * Math.PI) / 5)), dolni = [0, 1, 2, 3, 4].map((i) => bod(Math.PI - S, natoceni + ((i + 0.5) * 2 * Math.PI) / 5));
	const dulek = jednotkovy([0, 1, 2].map((k) => o[k] + horni[0][k] + horni[1][k]));
	const krat = (d, k) => d.map((x) => x * k);
	return { stred: [0, 0, 0], horni: horni.map((d) => krat(d, 2 * r)), dolni: [...dolni, krat(o, -1)].map((d) => krat(d, 2 * r)), volne: krat(o, 2 * r), navrch: krat(dulek, 3.179 * r) };
}

// Kružnice v různých rovinách, stejná rychlost. Hledáno výpočtem: elektrony se k sobě nepřiblíží na méně než 1,06 poloměru dráhy
// a prvních šest se vyhýbá směru VOLNO, kudy přilétá neutron.
export const VOLNO = jednotkovy([0.78, 0.36, 0.51]);
const DRAHY = [[0.277, 2.042, 5.526], [1.54, 5.645, 1.925], [1.731, 4.945, 0.144], [1.243, 4.479, 1.704], [0.994, 3.526, 0.71], [0.36, 1.075, 4.473], [0.845, 0.552, 3.513]].map(([a, b, faze]) => {
	const c = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)], l = Math.hypot(c[0], c[1]), u = [c[1] / l, -c[0] / l, 0];
	return { u, v: krizem(c, u), faze };
});
/** Směr od jádra k elektronu číslo i (0 až 6). */
export const smerElektronu = (i, uhel) => { const d = DRAHY[i], c = Math.cos(uhel + d.faze), s = Math.sin(uhel + d.faze); return d.u.map((x, k) => c * x + s * d.v[k]); };
