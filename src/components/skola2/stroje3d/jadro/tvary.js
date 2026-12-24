// Společné nástroje pro tvary – jen výpočty, bez knihovny three.js.
// Osa rotačních těles je x, r = vzdálenost od osy.
// Úhel 0 = nahoru (+y), PI/2 = k divákovi (+z). Kladné otáčení = y → z.

export const TAU = Math.PI * 2;

// ── rotační těleso ────────────────────────────────────────────────────────
function plocha(p) {
	let s = 0;
	for (let i = 0; i < p.length; i++) {
		const a = p[i], b = p[(i + 1) % p.length];
		s += a[0] * b[1] - b[0] * a[1];
	}
	return s / 2;
}

/** Otočí uzavřený profil kolem osy x od uhlu a0 do a1. Hrany ostřejší než 35° zůstanou ostré. */
export function rotacni(profil, a0 = 0, a1 = TAU, dilku = 72) {
	const p = plocha(profil) > 0 ? profil : [...profil].reverse();
	const n = p.length, usek = [];
	for (let i = 0; i < n; i++) {
		const a = p[i], b = p[(i + 1) % n], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
		usek.push([(b[1] - a[1]) / d, -(b[0] - a[0]) / d]); // normála ven
	}
	const hladka = (i, j) => {
		const a = usek[i], b = usek[j];
		if (a[0] * b[0] + a[1] * b[1] < 0.82) return a;
		const x = a[0] + b[0], y = a[1] + b[1], d = Math.hypot(x, y);
		return [x / d, y / d];
	};
	const kroku = Math.max(2, Math.round((dilku * (a1 - a0)) / TAU));
	const pos = [], nor = [], idx = [];
	for (let i = 0; i < n; i++) {
		const j = (i + 1) % n;
		if (p[i][1] < 1e-6 && p[j][1] < 1e-6) continue; // úsek na ose
		const n0 = hladka(i, (i + n - 1) % n), n1 = hladka(i, j), z = pos.length / 3;
		for (let k = 0; k <= kroku; k++) {
			const u = a0 + ((a1 - a0) * k) / kroku, c = Math.cos(u), s = Math.sin(u);
			for (const [b, m] of [[p[i], n0], [p[j], n1]]) {
				pos.push(b[0], b[1] * c, b[1] * s);
				nor.push(m[0], m[1] * c, m[1] * s);
			}
			if (k < kroku) { const q = z + 2 * k; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
		}
	}
	return srovnej({ pos, nor, idx });
}

/** Otočí trojúhelníky tak, aby jejich líc souhlasil s normálami. */
function srovnej(g) {
	const { pos, nor, idx } = g;
	for (let i = 0; i < idx.length; i += 3) {
		const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3];
		const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
		const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
		const s = (uy * vz - uz * vy) * (nor[a] + nor[b] + nor[c]) + (uz * vx - ux * vz) * (nor[a + 1] + nor[b + 1] + nor[c + 1]) + (ux * vy - uy * vx) * (nor[a + 2] + nor[b + 2] + nor[c + 2]);
		if (s < 0) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
	}
	return g;
}

// ── lopatky ───────────────────────────────────────────────────────────────
/**
 * Věnec tvarovaných lopatek. Průřez je prohnutý profil s tloušťkou, směrem ke špičce se zkrucuje.
 * uhel0/uhel1 = sklon u paty a u špičky (stupně od osy), prohnuti < 0 = kompresor, > 0 = turbína.
 * Smysl sklonu odpovídá kladnému otáčení: kompresor žene vzduch dozadu, turbínu plyny roztáčejí stejným směrem.
 */
export function venec({ x, r0, r1, tetiva0, tetiva1, uhel0, uhel1, prohnuti, tloustka, pocet, vysky = 4, obrys = 6, posun = 0 }) {
	const pos = [], idx = [], m = obrys * 2;
	for (let l = 0; l < pocet; l++) {
		const zac = pos.length / 3, u0 = (TAU * (l + posun)) / pocet;
		for (let v = 0; v <= vysky; v++) {
			const k = v / vysky, r = r0 + (r1 - r0) * k, c = tetiva0 + (tetiva1 - tetiva0) * k;
			const g = ((uhel0 + (uhel1 - uhel0) * k) * Math.PI) / 180, tl = tloustka * c * (1.15 - 0.5 * k);
			for (let i = 0; i < m; i++) {
				const t = i / obrys, w = t <= 1 ? t : 2 - t, u = w * w * (3 - 2 * w), str = t <= 1 ? 1 : -1;
				const a = (u - 0.5) * c;
				const b = prohnuti * c * 4 * u * (1 - u) + str * tl * (1.7 * Math.sqrt(u) * (1 - u) + 0.05);
				const s = -a * Math.sin(g) + b * Math.cos(g), uh = u0 + s / r;
				pos.push(x + a * Math.cos(g) + b * Math.sin(g), r * Math.cos(uh), r * Math.sin(uh));
			}
		}
		for (let v = 0; v < vysky; v++) for (let i = 0; i < m; i++) {
			const a = zac + v * m + i, b = zac + v * m + ((i + 1) % m);
			idx.push(a, a + m, b, b, a + m, b + m);
		}
		const h = zac + vysky * m; // vršek lopatky
		for (let i = 1; i < m - 1; i++) idx.push(h, h + i + 1, h + i);
	}
	// orientace ven podle objemu
	let o = 0;
	for (let i = 0; i < idx.length; i += 3) {
		const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3];
		o += pos[a] * (pos[b + 1] * pos[c + 2] - pos[b + 2] * pos[c + 1]) - pos[a + 1] * (pos[b] * pos[c + 2] - pos[b + 2] * pos[c]) + pos[a + 2] * (pos[b] * pos[c + 1] - pos[b + 1] * pos[c]);
	}
	if (o < 0) for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
	return { pos, nor: null, idx };
}

/** Lineární čtení z tabulky [x, hodnota1, hodnota2…]; s = číslo sloupce. */
export function mezi(tab, x, s) {
	if (x <= tab[0][0]) return tab[0][s];
	for (let i = 1; i < tab.length; i++) if (x <= tab[i][0]) {
		const a = tab[i - 1], b = tab[i], k = (x - a[0]) / (b[0] - a[0]);
		return a[s] + (b[s] - a[s]) * k;
	}
	return tab[tab.length - 1][s];
}
