// Pohyb částic: jen výpočty, bez three.js. Délky v průměrech částice, čas v jednotkách modelu.
// Částice se přitahují a zblízka odpuzují (Lennard-Jonesův zákon), pohybují se podle Newtonova zákona.
// Pevnou látku drží pružiny ke stálým polohám. Kolik částic je pevných a kolik volných, určuje dodané teplo (krivka).

export const A = 1.113; // rozteč mřížky
export const POLOMER = 0.42; // kreslený poloměr částice
export const STENA = 0.5; // nejmenší vzdálenost středu částice od stěny
export const KROK = 0.006;
export const VYSKA = 9;
const DOSAH2 = 2.2 * 2.2, WCA2 = Math.cbrt(2), PRUZINA = 60, DOSAH_STENY = 1.2;
export const L = { tiha: 1, pritaz: 1.2, prumer: 0.97 }; // doladěno měřením: kapalina drží pohromadě a má o 9 % menší objem než led

export function nahoda(seed) { // stejná posloupnost při každém spuštění
	let a = seed >>> 0;
	return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Úseky křivky: { typ, delka, t: [od, do] °C, kT: [od, do] }. typ: pevna | tani | mekne | kapalina | var | plyn */
export function naKrivce(krivka, q) {
	const vse = krivka.reduce((a, u) => a + u.delka, 0);
	let z = Math.min(1, Math.max(0, q)) * vse, i = 0;
	while (i < krivka.length - 1 && z > krivka[i].delka) z -= krivka[i++].delka;
	const u = krivka[i], p = Math.min(1, z / u.delka), lin = ([a, b]) => a + (b - a) * p;
	const pred = { pevna: [1, 0], tani: [1 - p, 0], mekne: [1 - p, 0], kapalina: [0, 0], var: [0, p], plyn: [0, 1] }[u.typ];
	return { usek: i, typ: u.typ, p, teplota: lin(u.t), kT: lin(u.kT), pevne: pred[0], plyn: pred[1] };
}

/**
 * n: { rezim: 'latka' | 'plyn' | 'smes', pocet, max, latka: 'krystal' | 'amorf', krivka, q, rozmer: [šířka, výška, hloubka], sirkaPlynu, kT, zrnko, prepazka }
 */
export function vytvorPohyb(n) {
	const T = { ...L, stena: 0, podil: 0.917, smrsteni: 0.045, ...n.hladina }; // Tuhnutí: smáčené stěny a větší tíha srovnají hladinu kapaliny
	const r = nahoda(n.seed ?? 7), amorf = n.latka === 'amorf', latka = n.rezim === 'latka';
	const gauss = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.283185307 * r());
	const max = n.max ?? n.pocet, X = new Float64Array(max * 3), V = new Float64Array(max * 3), F = new Float64Array(max * 3);
	const druh = new Uint8Array(max); // 0 pevná, 1 kapalná, 2 plynná
	const sig = new Float64Array(max).fill(1); // průměr částice
	const kotva = new Float64Array(max * 3), misto = new Int16Array(max).fill(-1);
	const P = {
		n, X, V, druh, sig, misto, pocet: n.pocet, cas: 0, q: n.q ?? 0, qCil: n.q ?? 0, rychlostQ: 0.05,
		sirka: n.rozmer[0], sirkaCil: n.rozmer[0], vyska: n.rozmer[1], hloubka: n.rozmer[2], zdvih: 0, zdvihCil: 0,
		kT: n.kT ?? 0.6, kTCil: n.kT ?? 0.6, prepazka: !!n.prepazka, pocetCil: n.pocet, narazu: 0, zrnko: n.zrnko ? 0 : -1, stav: null,
	};
	P.polomer = (i) => (sig[i] > 1.5 ? sig[i] / 2 : sig[i] * POLOMER); // zrnko se kreslí celé
	const hm = new Float64Array(max).fill(1);
	if (n.zrnko) { sig[0] = 2 * n.zrnko; hm[0] = 8; }
	if (amorf) for (let i = 0; i < max; i++) sig[i] = 0.93 + 0.14 * r(); // různě velké částice se neseřadí do mřížky

	// ── krystal: 5 × 5 × 5 míst, pořadí růstu od jádra ven ───────────────────
	const S = 5, mista = [];
	if (latka) {
		for (let y = 0; y < S; y++) for (let z = 0; z < S; z++) for (let x = 0; x < S; x++) mista.push({ x: (x + 0.5) * A, y: (y + 0.5) * A, z: (z + 0.5) * A, vrstva: y, rad: (n.jadro ? Math.hypot(x - 2, y - 3, z - 4) : Math.hypot(x - 2, y - 2, z - 2)) + 0.01 * r(), kdo: -1, i: [x, y, z] });
		mista.sort((a, b) => a.rad - b.rad);
	}
	P.mista = mista;
	const HLADINA = T.podil * S * A; // výška, kterou má stejně částic v kapalině
	P.hladina = HLADINA;

	/** Archimédův zákon: jak vysoko plave zbytek ledu ve vlastní vodě. */
	function srovnejZdvih(pevnych) {
		if (amorf || !pevnych) return;
		const v = new Array(S).fill(0);
		for (let k = 0; k < pevnych; k++) v[mista[k].vrstva]++;
		let zbyva = T.podil * pevnych, y = 0;
		for (let j = 0; j < S; j++) { if (v[j] === 0) { if (zbyva === T.podil * pevnych) y = (j + 1) * A; continue; } if (v[j] >= zbyva) { y = j * A + (zbyva / v[j]) * A; break; } zbyva -= v[j]; y = (j + 1) * A; }
		P.zdvihCil = P.sirka > S * A + 0.2 ? 0 : HLADINA - y;
	}

	let tik = 0, pevnych = 0, plynnych = 0, uvolnene = 0; // uvolnene: 0 = tuhá amorfní látka, 1 = kapalina
	function rozdel() { // skupenství jednotlivých částic podle dodaného tepla
		const s = P.stav = naKrivce(n.krivka, P.q);
		P.kT = s.kT;
		const N = P.pocet, chciP = amorf ? 0 : Math.round(N * s.pevne), chciG = Math.round(N * s.plyn);
		uvolnene = amorf ? 1 - s.pevne : 1;
		while (pevnych > chciP) { const m = mista[--pevnych]; druh[m.kdo] = 1; misto[m.kdo] = -1; m.kdo = -1; }
		while (pevnych < chciP) { // místo dostane nejbližší volná částice
			const m = mista[pevnych]; let kdo = -1, d = 1e9;
			for (let i = 0; i < N; i++) if (druh[i] === 1) { const e = (X[3 * i] - m.x) ** 2 + (X[3 * i + 1] - m.y - P.zdvih) ** 2 + (X[3 * i + 2] - m.z) ** 2 - (n.jadro && !pevnych && i === 0 ? 1e6 : 0); if (e < d) { d = e; kdo = i; } }
			if (kdo < 0) break;
			if (!pevnych) { srovnejZdvih(1); P.zdvih = P.zdvihCil; }
			druh[kdo] = 0; misto[kdo] = pevnych; m.kdo = kdo; pevnych++;
		}
		srovnejZdvih(pevnych);
		while (plynnych < chciG) { let kdo = -1, y = -1; for (let i = 0; i < N; i++) if (druh[i] === 1 && X[3 * i + 1] > y) { y = X[3 * i + 1]; kdo = i; } if (kdo < 0) break; druh[kdo] = 2; V[3 * kdo + 1] = Math.abs(V[3 * kdo + 1]) + Math.sqrt(P.kT); plynnych++; }
		while (plynnych > chciG) { let kdo = -1, y = 1e9; for (let i = 0; i < N; i++) if (druh[i] === 2 && X[3 * i + 1] < y) { y = X[3 * i + 1]; kdo = i; } druh[kdo] = 1; plynnych--; }
		if (n.sirkaPlynu) P.sirkaCil = n.rozmer[0] + (n.sirkaPlynu - n.rozmer[0]) * Math.min(1, s.plyn * 1.25);
	}

	/** Zaklíněné částice si při tuhnutí vymění místa, když to mají oba dohromady blíž. */
	const dal2 = (i, m) => (X[3 * i] - m.x) ** 2 + (X[3 * i + 1] - m.y - P.zdvih) ** 2 + (X[3 * i + 2] - m.z) ** 2;
	function prerovnej() {
		for (let k = 0; k < pevnych; k++) {
			const i = mista[k].kdo; if (dal2(i, mista[k]) < 0.3) continue;
			let nej = -0.05, kam = -1;
			for (let l = 0; l < pevnych; l++) if (l !== k) { const j = mista[l].kdo, z = dal2(i, mista[l]) + dal2(j, mista[k]) - dal2(i, mista[k]) - dal2(j, mista[l]); if (z < nej) { nej = z; kam = l; } }
			if (kam >= 0 && !(n.jadro && pevnych < 30 && (k === 0 || kam === 0))) { const j = mista[kam].kdo; mista[k].kdo = j; mista[kam].kdo = i; misto[i] = kam; misto[j] = k; }
			else if (kam < 0) for (let j = 0; j < P.pocet; j++) if (druh[j] === 1 && dal2(j, mista[k]) < dal2(i, mista[k]) - 0.2 && !(n.jadro && !k)) { druh[i] = 1; misto[i] = -1; druh[j] = 0; misto[j] = k; mista[k].kdo = j; break; }
		}
	}

	/** Přilnavost: částice kapaliny se přitahuje ke dvěma protějším stěnám, u stěny a dál než DOSAH_STENY je síla nulová. */
	const prilnuti = (x, sirka) => { const u = (x - STENA) / DOSAH_STENY, w = (sirka - STENA - x) / DOSAH_STENY; return (T.stena * 4 / DOSAH_STENY) * ((w > 0 && w < 1 ? w * (1 - w * w) : 0) - (u > 0 && u < 1 ? u * (1 - u * u) : 0)); };

	function sily() {
		F.fill(0, 0, P.pocet * 3);
		const N = P.pocet;
		for (let i = 0; i < N; i++) {
			const a = 3 * i, xi = X[a], yi = X[a + 1], zi = X[a + 2], di = druh[i], si = sig[i];
			let fx = 0, fy = 0, fz = 0;
			for (let j = i + 1; j < N; j++) {
				const b = 3 * j, dx = xi - X[b], dy = yi - X[b + 1], dz = zi - X[b + 2];
				let r2 = dx * dx + dy * dy + dz * dz;
				const dj = druh[j], velke = si > 1.5 || sig[j] > 1.5;
				if (velke) { // zrnko: odpuzuje svým povrchem
					const d = Math.sqrt(r2), posun = (si + sig[j]) / 2 - 1, h = d - posun;
					if (h * h > WCA2) continue;
					const i2 = 1 / Math.max(0.6, h * h), i6 = i2 * i2 * i2, f = (24 * i6 * (2 * i6 - 1)) / (Math.max(0.77, h) * d);
					fx += f * dx; fy += f * dy; fz += f * dz; F[b] -= f * dx; F[b + 1] -= f * dy; F[b + 2] -= f * dz;
					continue;
				}
				if (r2 > DOSAH2) continue;
				const sm = ((si + sig[j]) / 2) * (latka && di === 1 && dj === 1 ? (amorf ? T.prumer - T.smrsteni * (1 - uvolnene) : T.prumer) : 1), s2 = sm * sm; r2 /= s2;
				let sila = 1;
				if (r2 > WCA2) { if (!latka || di === 2 || dj === 2 || (di === 0 && dj === 0)) continue; sila = di === dj ? T.pritaz : 0.6; }
				const i2 = 1 / Math.max(0.6, r2), i6 = i2 * i2 * i2, f = (sila * 24 * i6 * (2 * i6 - 1) * i2) / s2;
				fx += f * dx; fy += f * dy; fz += f * dz;
				F[b] -= f * dx; F[b + 1] -= f * dy; F[b + 2] -= f * dz;
			}
			F[a] += fx; F[a + 1] += fy; F[a + 2] += fz;
			if (latka && di !== 2) F[a + 1] -= T.tiha;
			if (T.stena && di === 1) { F[a] += prilnuti(xi, P.sirka); F[a + 2] += prilnuti(zi, P.hloubka); }
			let cx, cy, cz, k = 0;
			if (di === 0 && misto[i] >= 0) { const m = mista[misto[i]]; cx = m.x; cy = m.y + P.zdvih; cz = m.z; k = PRUZINA; F[a + 1] += T.tiha; }
			else if (amorf && uvolnene < 1 && di === 1) { cx = kotva[a]; cy = kotva[a + 1]; cz = kotva[a + 2]; k = PRUZINA * (1 - uvolnene); }
			if (k) { const ex = cx - xi, ey = cy - yi, ez = cz - zi, d = Math.hypot(ex, ey, ez), f = Math.min(k, 14 / (d + 1e-9)); F[a] += f * ex; F[a + 1] += f * ey; F[a + 2] += f * ez; }
		}
	}

	const zed = (i, o, od, do_) => { const a = 3 * i + o; if (X[a] < od) { X[a] = od; if (V[a] < 0) { V[a] = -V[a]; P.narazu++; } } else if (X[a] > do_) { X[a] = do_; if (V[a] > 0) { V[a] = -V[a]; P.narazu++; } } };
	function steny() {
		for (let i = 0; i < P.pocet; i++) {
			const o = STENA + (sig[i] - 1) / 2;
			zed(i, 0, o, P.sirka - o); zed(i, 1, o, P.vyska - o); zed(i, 2, o, P.hloubka - o);
			if (P.prepazka) { const s = P.sirka / 2; if (n.barva(i)) zed(i, 0, s + o + 0.05, P.sirka - o); else zed(i, 0, o, s - o - 0.05); }
		}
	}

	/** Pojistka: kreslené kuličky se nikdy neprotnou. Zasahuje jen při nejprudších srážkách. */
	P.oprav = 0;
	function neprolinat() {
		for (let kolo = 0; kolo < 12; kolo++) {
			let bylo = false;
			for (let i = 0; i < P.pocet; i++) for (let j = i + 1; j < P.pocet; j++) {
				const a = 3 * i, b = 3 * j, dx = X[a] - X[b], dy = X[a + 1] - X[b + 1], dz = X[a + 2] - X[b + 2], m = P.polomer(i) + P.polomer(j) + 0.002, r2 = dx * dx + dy * dy + dz * dz;
				if (r2 >= m * m) continue;
				const d = Math.sqrt(r2) || 1e-6, c = ((m - d) / d) * 1.02, mi = hm[j] / (hm[i] + hm[j]), mj = 1 - mi;
				X[a] += c * mi * dx; X[a + 1] += c * mi * dy; X[a + 2] += c * mi * dz; X[b] -= c * mj * dx; X[b + 1] -= c * mj * dy; X[b + 2] -= c * mj * dz;
				bylo = true; P.oprav++;
			}
			steny();
			if (!bylo) return;
		}
	}

	function krok() {
		const h = KROK, N = P.pocet;
		if (latka) {
			if (P.q !== P.qCil) { const d = P.qCil - P.q, m = P.rychlostQ * h; P.q = Math.abs(d) <= m ? P.qCil : P.q + Math.sign(d) * m; rozdel(); }
			P.zdvih += (P.zdvihCil - P.zdvih) * h * 1.5;
		} else P.kT += (P.kTCil - P.kT) * h * 1.2;
		if (P.sirka !== P.sirkaCil) { const d = P.sirkaCil - P.sirka, m = (d > 0 ? 1.6 : 0.8) * h; P.sirka = Math.abs(d) <= m ? P.sirkaCil : P.sirka + Math.sign(d) * m; }
		const c = Math.exp(-0.8 * h), sum = Math.sqrt(P.kT * (1 - c * c));
		let e = 0, m = 0;
		for (let i = 0; i < N; i++) if (!latka || druh[i] === 2) { const a = 3 * i; e += hm[i] * (V[a] ** 2 + V[a + 1] ** 2 + V[a + 2] ** 2); m += 3; }
		let e1 = 0, m1 = 0;
		if (latka) for (let i = 0; i < N; i++) if (druh[i] !== 2) { const a = 3 * i; e1 += V[a] ** 2 + V[a + 1] ** 2 + V[a + 2] ** 2; m1 += 3; }
		const uprav1 = m1 ? 1 + 0.5 * h * 24 * (Math.sqrt((P.kT * m1) / (e1 + 1e-9)) - 1) : 1;
		// volné částice: mezi srážkami letí rovně, teplotu řídí jen společné zrychlení nebo zpomalení
		const uprav = m ? 1 + 0.5 * h * 2 * (Math.sqrt((P.kT * m) / (e + 1e-9)) - 1) : 1;
		for (let i = 0; i < N; i++) {
			const volna = !latka || druh[i] === 2, hi = (h / 2) / hm[i];
			for (let a = 3 * i; a < 3 * i + 3; a++) {
				V[a] = volna ? V[a] * uprav : V[a] * c * uprav1 + sum * gauss();
				V[a] += hi * F[a];
				if (V[a] > 7) V[a] = 7; else if (V[a] < -7) V[a] = -7;
				X[a] += h * V[a];
			}
		}
		if (amorf && uvolnene > 0) { const k = Math.min(1, 6 * uvolnene * uvolnene * h); for (let a = 0; a < N * 3; a++) kotva[a] += (X[a] - kotva[a]) * (uvolnene === 1 ? 1 : k); }
		steny(); sily();
		for (let i = 0; i < N; i++) { const hi = (h / 2) / hm[i]; for (let a = 3 * i; a < 3 * i + 3; a++) V[a] += hi * F[a]; }
		P.cas += h;
		if (latka && !amorf && pevnych && ++tik % 20 === 0) prerovnej();
		if (!latka && P.pocet < P.pocetCil && ++tik % 5 === 0) pridejCastici();
	}

	function pridejCastici() { // nová částice vletí levou stěnou, jen když je tam místo
		const i = P.pocet, x = STENA + 0.02, y = 1 + (P.vyska - 2) * r(), z = 1 + (P.hloubka - 2) * r();
		for (let j = 0; j < i; j++) if ((X[3 * j] - x) ** 2 + (X[3 * j + 1] - y) ** 2 + (X[3 * j + 2] - z) ** 2 < 1.4) return;
		X.set([x, y, z], 3 * i);
		const v = Math.sqrt(3 * P.kT); V.set([v * 0.9, v * 0.4 * (r() - 0.5), v * 0.4 * (r() - 0.5)], 3 * i);
		druh[i] = 2; P.pocet++;
	}

	const rychlosti = () => { for (let i = 0; i < max; i++) for (let k = 0; k < 3; k++) V[3 * i + k] = Math.sqrt(P.kT / hm[i]) * gauss(); };
	function rozhazej(od, sirka) { // náhodná místa bez dotyku
		for (let i = od; i < P.pocet; i++) for (let pokus = 0; ; pokus++) {
			const m = STENA + 0.1, p = [m + r() * (sirka - 2 * m), m + r() * (P.vyska - 2 * m), m + r() * (P.hloubka - 2 * m)];
			let ok = true; const mez = pokus > 3000 ? 1 : 1.35;
			for (let j = 0; j < i && ok; j++) ok = (X[3 * j] - p[0]) ** 2 + (X[3 * j + 1] - p[1]) ** 2 + (X[3 * j + 2] - p[2]) ** 2 > mez;
			if (ok) { X.set(p, 3 * i); break; }
		}
	}
	P.steny = steny;
	P.jed = (kroku) => { for (let k = 0; k < kroku; k++) krok(); neprolinat(); };
	/** Rychle, bez kreslení, dojede na zadané teplo. */
	P.dojed = (q) => { const v = P.rychlostQ; P.qCil = q; P.rychlostQ = 0.08; for (let i = 0; i < 4000 && P.q !== q; i++) krok(); P.rychlostQ = v; P.jed(300); };

	// ── počáteční stav ───────────────────────────────────────────────────────
	if (latka) {
		const s = P.stav = naKrivce(n.krivka, P.q); P.kT = s.kT;
		if (s.plyn === 1) { P.sirka = P.sirkaCil = n.sirkaPlynu ?? P.sirka; druh.fill(2); plynnych = P.pocet; rozhazej(0, P.sirka); rychlosti(); sily(); P.jed(200); }
		else {
			mista.forEach((m, i) => { X.set([m.x, m.y, m.z], 3 * i); });
			druh.fill(1); rychlosti();
			if (amorf) { // ztuhne z kapaliny stejnou cestou jako před očima žáka
				const cil = P.q, vse = n.krivka.reduce((x, u) => x + u.delka, 0); let z = 0; for (const u of n.krivka) { if (u.typ === 'kapalina') break; z += u.delka; }
				P.q = Math.max(cil, (z + 0.02) / vse); rozdel(); sily(); for (let k = 0; k < 1200; k++) krok(); P.dojed(cil);
			}
			else if (s.pevne > 0) { P.pocet = mista.length; mista.forEach((m, i) => { if (i < Math.round(P.pocet * s.pevne)) { druh[i] = 0; misto[i] = i; m.kdo = i; pevnych++; } }); srovnejZdvih(pevnych); P.zdvih = P.zdvihCil; sily(); P.jed(s.pevne < 1 ? 1500 : 150); }
			else { sily(); P.jed(2500); }
			rozdel();
		}
	} else if (n.rezim === 'plyn') { druh.fill(2); rozhazej(0, P.sirka); rychlosti(); sily(); P.jed(200); }
	else { // směs: plná nádoba kapaliny
		druh.fill(1);
		const od = n.zrnko ? 1 : 0; if (n.zrnko) X.set([P.sirka / 2, P.vyska / 2, P.hloubka / 2], 0);
		const [nx, ny, nz] = n.deleni; const body = [];
		for (let x = 0; x < nx; x++) for (let y = 0; y < ny; y++) for (let z = 0; z < nz; z++) body.push([0.55 + ((P.sirka - 1.1) * x) / (nx - 1), 0.55 + ((P.vyska - 1.1) * y) / (ny - 1), 0.55 + ((P.hloubka - 1.1) * z) / (nz - 1)]);
		const volne = n.zrnko ? body.filter((b) => Math.hypot(b[0] - X[0], b[1] - X[1], b[2] - X[2]) > n.zrnko + 0.55) : body;
		P.pocet = P.pocetCil = Math.min(max, volne.length + od);
		for (let i = od; i < P.pocet; i++) X.set(volne[i - od], 3 * i);
		rychlosti(); sily(); P.jed(600);
	}

	// ── měření pro panel a zkoušky ───────────────────────────────────────────
	P.pevnych = () => (amorf ? Math.round(P.pocet * (1 - uvolnene)) : pevnych);
	P.plynnych = () => plynnych;
	P.tuhost = () => 1 - uvolnene;
	P.energie = () => { let e = 0; for (let a = 0; a < P.pocet * 3; a++) e += V[a] * V[a]; return e / 2; };
	P.cilMista = (i) => { const m = mista[misto[i]]; return m && [m.x, m.y + P.zdvih, m.z]; };
	P.nejblizsi = () => { let d = 9; for (let i = 0; i < P.pocet; i++) for (let j = i + 1; j < P.pocet; j++) { const q = Math.hypot(X[3 * i] - X[3 * j], X[3 * i + 1] - X[3 * j + 1], X[3 * i + 2] - X[3 * j + 2]) - P.polomer(i) - P.polomer(j); if (q < d) d = q; } return d; };
	return P;
}
