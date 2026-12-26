// Nastavení „izotopy“ (9. ročník): atom uhlíku, přílet a odlet neutronu, tři starší modely atomu. Jen výpočty, bez three.js.
import { hladce, jednotkovy, mezi, shluk, smerElektronu, VOLNO } from './shluk.js';
export { VOLNO };
export const PROTONU = 6, ELEKTRONU = 6, NEJMENE = 6, NEJVICE = 8; // uhlík ¹²C, ¹³C a ¹⁴C z výkladu stránky Jádro atomu
export const R_NUKLEON = 0.42, R_ELEKTRON = 0.26, R_DRAHA = 2.75, R_OBAL = 3.3, R_PRYC = 5.3, DOBA_LETU = 2, DOBA_SKLADANI = 2.2;
const R_OBLET = 2.02, ROZTAZENI = 1.95; // kudy neutron obletí jádro; kolikrát dál jsou částice, než se jádro složí

const S = shluk(R_NUKLEON, VOLNO, 0.75);
/** Stálých 12 částic jádra: 6 protonů a 6 neutronů. Jeden neutron je uprostřed. */
export const nukleony = [[0, S.stred], [1, S.horni[0]], [0, S.horni[1]], [1, S.horni[2]], [0, S.horni[3]], [1, S.horni[4]], [0, S.dolni[0]], [1, S.dolni[1]], [0, S.dolni[2]], [1, S.dolni[3]], [0, S.dolni[4]], [1, S.dolni[5]]].map(([p, misto]) => ({ proton: !!p, misto }));
/** Místa 7. a 8. neutronu: první zaplní mezeru, druhý si sedne do důlku mezi tři kuličky. */
export const NAVIC = [S.volne, S.navrch];
export const VNEJSEK_JADRA = 3 * R_NUKLEON;

/** Poloha neutronu navíc: p = 0 na svém místě v jádře, 1 = pryč. */
export function mistoNavic(k, p) {
	const kde = NAVIC[k], r0 = Math.hypot(...kde), smer = mezi(jednotkovy(kde), VOLNO, hladce((p - 0.12) / 0.36));
	const r = r0 + (R_OBLET - r0) * hladce(p / 0.24) + (R_PRYC - R_OBLET) * hladce((p - 0.4) / 0.6);
	return { bod: smer.map((x) => x * r), velikost: p >= 1 ? 0 : 1 - hladce((p - 0.86) / 0.14) };
}

/** Jádro, kterému jdou přidávat a ubírat neutrony. Letí vždy jen jeden. */
export function vytvorJadro(pocet = NEJMENE) {
	const J = {
		cil: pocet, p: [1, 1], roztazeni: 0,
		nastav(n, hned) { J.cil = n; if (hned) J.dokonci(); },
		dokonci() { J.p = [J.cil > 6 ? 0 : 1, J.cil > 7 ? 0 : 1]; J.roztazeni = 0; },
		/** Který neutron je na řadě a kam letí: 1 = ven, −1 = do jádra. Přidává se odspodu, ubírá se odshora. */
		get let() {
			const [a, b] = J.p;
			if (J.cil < 8 && b < 1) return { k: 1, kam: 1 };
			if (J.cil < 7 && a < 1) return { k: 0, kam: 1 };
			if (J.cil > 6 && a > 0) return { k: 0, kam: -1 };
			return J.cil > 7 && b > 0 ? { k: 1, kam: -1 } : null;
		},
		posun(dt) {
			J.roztazeni = Math.max(0, J.roztazeni - dt / DOBA_SKLADANI);
			const l = J.let; if (l) J.p[l.k] = Math.min(1, Math.max(0, J.p[l.k] + (l.kam * dt) / DOBA_LETU));
		},
		/** Kolikrát dál od středu jsou částice, dokud se jádro skládá. */
		get mira() { return 1 + (ROZTAZENI - 1) * hladce(J.roztazeni); },
		/** Kolik neutronů je právě v jádře: tohle číslo ukazuje panel. */
		get uvnitr() { return NEJMENE + J.p.filter((p) => p < 0.1).length; },
		get klid() { return !J.let && !J.roztazeni; },
	};
	J.dokonci();
	return J;
}

// ── starší modely atomu ──
export const R_HMOTA = 2.9, R_MALE = 0.42, DRAHY_BOHR = [{ r: 1.5, elektronu: 2, otacek: 2 }, { r: 2.85, elektronu: 4, otacek: 1 }], NAKLON = (36 * Math.PI) / 180;
const ROZINKY = [[0.35, 0.1, 0.45], [1.9, 0.55, -0.6], [-1.7, 1, 0.6], [-0.8, -1.7, -0.7], [1.05, -1.5, 1.05], [0.15, 1.95, -0.75]];
const nejblizsi = (i) => { let z = i; for (const d of DRAHY_BOHR) { if (z < d.elektronu) return { d, z }; z -= d.elektronu; } };
/** Kde je elektron číslo i v daném modelu. */
export function elektron(model, i, uhel) {
	if (model === 'thomson') { const [x, y, z] = ROZINKY[i], c = Math.cos(uhel), s = Math.sin(uhel); return [c * x + s * z, y, c * z - s * x]; } // celá koule se otáčí
	if (model === 'bohr') { const { d, z } = nejblizsi(i), a = d.otacek * uhel + (z * 2 * Math.PI) / d.elektronu + 0.5; return [d.r * Math.cos(a), d.r * Math.sin(a) * Math.sin(NAKLON), d.r * Math.sin(a) * Math.cos(NAKLON)]; }
	return smerElektronu(i, uhel).map((x) => x * R_DRAHA);
}
