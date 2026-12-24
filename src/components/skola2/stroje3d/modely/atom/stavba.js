// Atom: rozmístění částic, pohyb elektronů a jejich odlet a přílet. Jen výpočty, bez three.js.
// Jednotka délky je volná: model není v měřítku (to říká i text pod modelem).
export const PROTONU = 7, NEUTRONU = 7, NEUTRAL = 7, NEJMENE = 6, NEJVICE = 8; // počty z výkladu a z obrázku na stránce Elektrický náboj
export const R_NUKLEON = 0.36, R_ELEKTRON = 0.26, R_DRAHA = 2.75, R_OBAL = 3.3, R_NAD = 3.4, R_PRYC = 5.3, DOBA_LETU = 2.4;

// 14 částic jádra na povrchu koule: každá je při otočení vidět, takže jdou spočítat. [1 = proton, 0 = neutron, směr]
const SMERY = [[1, 0.8529, -0.2158, -0.4753], [1, 0.8388, 0.5441, 0.0202], [1, 0.3876, -0.9217, -0.0141], [1, -0.6954, -0.0897, -0.713], [1, 0.0575, 0.9871, 0.1491], [1, -0.1705, -0.5405, 0.8239], [1, -0.5309, 0.4673, 0.7069],
	[0, 0.363, 0.3945, 0.8442], [0, 0.1705, 0.5405, -0.8239], [0, 0.8223, -0.3, 0.4836], [0, -0.9656, -0.1544, 0.2092], [0, -0.7096, 0.6702, -0.2175], [0, -0.5064, -0.8489, -0.1514], [0, 0.0859, -0.5327, -0.8419]];
const R_JADRO = (2 * R_NUKLEON) / 0.9073; // 0,9073 = nejmenší vzdálenost sousedů na jednotkové kouli, částice se právě dotýkají
export const nukleony = SMERY.map(([p, ...v]) => ({ proton: !!p, misto: v.map((x) => x * R_JADRO) }));
export const VNEJSEK_JADRA = R_JADRO + R_NUKLEON;

// 8 míst v obalu: kružnice v různých rovinách, stejná rychlost. Hledáno výpočtem, elektrony se k sobě nepřiblíží na méně než 1,39.
const DRAHY = [[2.121, 5.739, 3.848], [0.83, 0.827, 5.19], [1.523, 0.986, 0.813], [-0.422, 6.399, 1.035], [2.811, 2.74, 4.337], [0.983, 4.9, 2.627], [1.736, 4.977, 2.555], [1.962, 0.32, 5.06]].map(([a, b, faze]) => {
	const c = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)], l = Math.hypot(c[0], c[1]), u = [c[1] / l, -c[0] / l, 0];
	return { u, v: [c[1] * u[2] - c[2] * u[1], c[2] * u[0] - c[0] * u[2], c[0] * u[1] - c[1] * u[0]], faze };
});
const smerNaDraze = (i, uhel) => { const d = DRAHY[i], c = Math.cos(uhel + d.faze), s = Math.sin(uhel + d.faze); return d.u.map((x, k) => c * x + s * d.v[k]); };

/** Kudy elektron odlétá a přilétá (jednotkový směr od jádra). */
export const VEN = [0.93, 0.27, 0.25].map((x) => x / Math.hypot(0.93, 0.27, 0.25));
const hladce = (t) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };
const skalar = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function mezi(a, b, t) { // otáčení směru a do směru b
	const c = Math.min(1, Math.max(-1, skalar(a, b))), u = Math.acos(c); if (u < 1e-4) return b;
	const s = Math.sin(u), p = Math.sin((1 - t) * u) / s, q = Math.sin(t * u) / s; return a.map((x, k) => p * x + q * b[k]);
}

/** Obal s elektrony. Každé místo má p: 0 = elektron je v obalu, 1 = je pryč, mezi tím letí. */
export function vytvorObal() {
	const mista = DRAHY.map((_, i) => ({ i, p: i < NEUTRAL ? 0 : 1, cil: i < NEUTRAL ? 0 : 1 }));
	let uhel = 0;
	const blizko = (m) => skalar(smerNaDraze(m.i, uhel), VEN);
	const vyber = (z) => z.sort((a, b) => (b.p > 0 && b.p < 1) - (a.p > 0 && a.p < 1) || blizko(b) - blizko(a))[0]; // nejdřív ten, který letí, pak nejbližší k cestě ven
	const O = {
		mista,
		/** Kolik elektronů má atom mít. */
		get cil() { return mista.filter((m) => !m.cil).length; },
		nastav(pocet, hned) {
			while (O.cil > pocet) vyber(mista.filter((m) => !m.cil)).cil = 1;
			while (O.cil < pocet) vyber(mista.filter((m) => m.cil)).cil = 0;
			if (hned) O.dokonci();
		},
		dokonci() { for (const m of mista) m.p = m.cil; },
		posun(dt, novyUhel) { uhel = novyUhel; for (const m of mista) { const d = dt / DOBA_LETU; m.p = m.p < m.cil ? Math.min(m.cil, m.p + d) : Math.max(m.cil, m.p - d); } },
		/** 1 = nějaký elektron odlétá, −1 = přilétá, 0 = nic neletí. */
		get let() { const m = mista.find((x) => x.p !== x.cil); return m ? (m.cil ? 1 : -1) : 0; },
		/** Poloha a velikost (0 až 1) elektronu. Letící vyletí ze svého místa těsně nad obal, tam se stočí ke směru ven a vzdálí se. Při příletu totéž pozpátku. Díky tomu se nesrazí s jiným. */
		misto(m) {
			const smer = m.p > 0.12 ? mezi(smerNaDraze(m.i, uhel), VEN, hladce((m.p - 0.12) / 0.43)) : smerNaDraze(m.i, uhel);
			const r = R_DRAHA + (R_NAD - R_DRAHA) * hladce(m.p / 0.18) + (R_PRYC - R_NAD) * hladce((m.p - 0.4) / 0.6);
			return { r, bod: smer.map((x) => x * r), velikost: m.p === 1 ? 0 : 1 - hladce((m.p - 0.86) / 0.14) };
		},
		/** Kolik elektronů je právě uvnitř obalu: tohle číslo ukazuje panel. */
		get uvnitr() { return mista.filter((m) => m.p < 1 && O.misto(m).r <= R_OBAL).length; },
	};
	return O;
}
/** Celkový náboj v násobcích e. */
export const naboj = (elektronu) => PROTONU - elektronu;
