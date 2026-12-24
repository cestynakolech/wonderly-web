// Pohyb částic u hladiny a u chladné stěny. Jen výpočty, bez three.js.
// Jednotky: průměr částice 1, hmotnost 1, hloubka přitažlivé jámy 1 (Lennard-Jones, dosah 2,5).
// Vypařování ani kapalnění nikdo neřídí: částice odletí, když překoná přitahování ostatních, a vrátí se, když ji ostatní zachytí.
// Vzduch se nekreslí. Na páru působí jako náhodné nárazy (Langevin); vítr = vzduch, který se pohybuje.
export const KROK = 0.008, POLOMER = 0.44, DOSAH = 2.5;
const D2 = DOSAH * DOSAH, SLUPKA = 0.35, S2 = (DOSAH + SLUPKA) ** 2, U0 = 4 * (DOSAH ** -12 - DOSAH ** -6), SOUSED2 = 1.5 * 1.5;

export function nahoda(semeno) { // opakovatelná náhodná čísla
	let a = semeno >>> 0, zbyl = null;
	const r = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
	r.g = () => { if (zbyl !== null) { const z = zbyl; zbyl = null; return z; } const u = Math.sqrt(-2 * Math.log(1 - r())), f = 2 * Math.PI * r(); zbyl = u * Math.sin(f); return u * Math.cos(f); };
	return r;
}
const DNO = 0.4 ** (1 / 6), PRUZNOST = 200, TVRDOST = 2000, TESNE = 0.96; // tvrdší jádro: částice se nemohou protnout
/** Síla stěny ve vzdálenosti d (kladná = od stěny). e = jak stěna částice přitahuje; e = 0 jen odráží. */
const stena = (d, e) => { if (d < DNO) return PRUZNOST * (DNO - d); if (e === 0 || d > 3) return 0; const i = 1 / d, i3 = i * i * i; return e * (1.2 * i3 * i3 * i3 - 3 * i3) * i; };
/** Energie přitahování ke stěně (0 daleko od ní). */
const jama = (d, e) => { d = Math.max(d, DNO); if (d > 3) return 0; const i3 = 1 / (d * d * d); return e * ((2 / 15) * i3 * i3 * i3 - i3); };
/** Plynulý přechod 1 → 0 mezi a a b a jeho sklon; bez něj by okraj hrnečku a louže dodával částicím energii. */
const prechod = (x, a, b) => { const q = Math.min(1, Math.max(0, (x - a) / (b - a))); return [1 - q * q * (3 - 2 * q), (-6 * q * (1 - q)) / (b - a)]; };

/**
 * svet: { typ: 'hladina', nadoba: { r, vyska } | louze: { r }, meze: [x, y, z] } nebo { typ: 'stena', rozmer: [x, y, z] }
 * Vrací běh s polohami X, rychlostmi V a s tím, která částice je v kapalině (vKap).
 */
export function vytvorPohyb(svet, X0, V0, kT, semeno = 7) {
	const N = X0.length / 3, X = Float64Array.from(X0), V = Float64Array.from(V0), F = new Float64Array(3 * N), Xs = new Float64Array(3 * N);
	const zije = new Uint8Array(N).fill(1), vKap = new Uint8Array(N).fill(1), sousedu = new Uint8Array(N), E = new Float32Array(N), venku = new Uint8Array(N);
	const r = nahoda(semeno), hl = svet.typ === 'hladina';
	let dvojic = 0, A = new Int32Array(N * 40), B = new Int32Array(N * 40), hlava = null, dalsi = new Int32Array(N);
	const p = {
		svet, N, X, V, F, zije, vKap, sousedu, E, cas: 0, kT, topi: true, vitr: 0, kTvzduch: hl ? 0.8 : 1.35, kTsteny: 1.35, odletelo: 0, vratilo: 0, pryc: 0, hladina: 0, udalosti: [], uzavreno: false,
	};
	const [mx, my, mz] = hl ? svet.meze : svet.rozmer;
	const x0 = hl ? -mx : 0, z0 = hl ? -mz : 0, C = DOSAH + SLUPKA;
	const nx = Math.max(1, Math.floor((hl ? 2 * mx : mx) / C)), ny = Math.max(1, Math.floor(my / C)), nz = Math.max(1, Math.floor((hl ? 2 * mz : mz) / C));
	hlava = new Int32Array(nx * ny * nz);
	const meze = (q, n) => (q < 0 ? 0 : q >= n ? n - 1 : q), bunka = (i) => meze(Math.floor((X[3 * i] - x0) / C), nx) + nx * (meze(Math.floor(X[3 * i + 1] / C), ny) + ny * meze(Math.floor((X[3 * i + 2] - z0) / C), nz));

	function seznam() {
		hlava.fill(-1); dvojic = 0;
		for (let i = 0; i < N; i++) if (zije[i]) { const b = bunka(i); dalsi[i] = hlava[b]; hlava[b] = i; }
		for (let i = 0; i < N; i++) if (zije[i]) {
			const b = bunka(i), bx = b % nx, by = Math.floor(b / nx) % ny, bz = Math.floor(b / nx / ny);
			for (let c = Math.max(0, bz - 1); c <= Math.min(nz - 1, bz + 1); c++) for (let d = Math.max(0, by - 1); d <= Math.min(ny - 1, by + 1); d++) for (let e = Math.max(0, bx - 1); e <= Math.min(nx - 1, bx + 1); e++)
				for (let j = hlava[e + nx * (d + ny * c)]; j >= 0; j = dalsi[j]) if (j > i) {
					const x = X[3 * i] - X[3 * j], y = X[3 * i + 1] - X[3 * j + 1], z = X[3 * i + 2] - X[3 * j + 2];
					if (x * x + y * y + z * z < S2) { if (dvojic === A.length) { const a = new Int32Array(2 * dvojic), q = new Int32Array(2 * dvojic); a.set(A); q.set(B); A = a; B = q; } A[dvojic] = i; B[dvojic++] = j; }
				}
		}
		Xs.set(X);
	}
	function sily() {
		F.fill(0); sousedu.fill(0); let U = 0;
		for (let k = 0; k < dvojic; k++) {
			const i = 3 * A[k], j = 3 * B[k], x = X[i] - X[j], y = X[i + 1] - X[j + 1], z = X[i + 2] - X[j + 2], q = x * x + y * y + z * z;
			if (q >= D2 || !zije[A[k]] || !zije[B[k]]) continue;
			if (q < SOUSED2) { sousedu[A[k]]++; sousedu[B[k]]++; }
			const a = 1 / q, a3 = a * a * a, f = Math.min(24 * a3 * (2 * a3 - 1) * a, 4000) + (q < TESNE * TESNE ? 2 * TVRDOST * (TESNE / Math.sqrt(q) - 1) : 0);
			U += 4 * a3 * (a3 - 1) - U0 + (q < TESNE * TESNE ? TVRDOST * (TESNE - Math.sqrt(q)) ** 2 : 0);
			F[i] += f * x; F[i + 1] += f * y; F[i + 2] += f * z; F[j] -= f * x; F[j + 1] -= f * y; F[j + 2] -= f * z;
		}
		p.potencial = U;
		for (let i = 0; i < N; i++) if (zije[i]) { const k = 3 * i, x = X[k], y = X[k + 1], z = X[k + 2];
			if (!hl) { F[k] += stena(x, svet.lepi) - stena(mx - x, 0); F[k + 1] += stena(y, 0) - stena(my - y, 0); F[k + 2] += stena(z, 0) - stena(mz - z, 0); continue; }
			const R = Math.hypot(x, z) || 1e-9, n = svet.nadoba;
			if (n) {
				const d = n.r - R; // vzdálenost od stěny hrnečku, uvnitř kladná
				if (!venku[i]) {
					F[k + 1] += stena(y, 1.5);
					if (y < n.vyska) { const [w, dw] = prechod(y, n.vyska - 1.5, n.vyska), f = (d < DNO ? stena(d, 0) : w * stena(d, svet.lepi)) / R; F[k] -= f * x; F[k + 2] -= f * z; F[k + 1] -= dw * jama(d, svet.lepi); }
				} else { F[k + 1] += stena(y, 0); if (y < n.vyska) { const f = stena(-d, 0) / R; F[k] += f * x; F[k + 2] += f * z; } }
				if (y >= n.vyska) { const h = y - n.vyska, q = Math.hypot(d, h); if (q < DNO && q > 0) { const f = stena(q, 0) / q; F[k + 1] += f * h; F[k] -= (f * d * x) / R; F[k + 2] -= (f * d * z) / R; } } // horní hrana hrnečku
			} else { const [w, dw] = prechod(R, svet.louze.r - 1, svet.louze.r + 1), f = -dw * jama(y, svet.louze.lepi) / R; F[k + 1] += y < DNO ? stena(y, 0) : w * stena(y, svet.louze.lepi); F[k] += f * x; F[k + 2] += f * z; }
		}
	}
	const PRAH = Math.exp(-KROK / 0.12);
	function krok() {
		let nej = 0, druhy = 0;
		for (let i = 0; i < N; i++) if (zije[i]) { const k = 3 * i; let q = 0; for (let c = k; c < k + 3; c++) { V[c] += 0.5 * KROK * F[c]; X[c] += KROK * V[c]; const d = X[c] - Xs[c]; q += d * d; } if (q > nej) { druhy = nej; nej = q; } else if (q > druhy) druhy = q; }
		if (Math.sqrt(nej) + Math.sqrt(druhy) > SLUPKA) seznam();
		sily();
		const gA = Math.exp(-p.treni * KROK), gB = Math.exp(-p.treniSteny * KROK);
		for (let i = 0; i < N; i++) if (zije[i]) {
			const k = 3 * i; for (let c = k; c < k + 3; c++) V[c] += 0.5 * KROK * F[c];
			let t = 0, u = 0, g1 = gA; // teplota okolí, které do částice naráží; 0 = nic do ní nenaráží
			if (hl) { if (vKap[i]) t = p.topiVse || (p.topi && X[k + 1] < p.hladina - 1.2) ? p.kT : 0; else { t = p.kTvzduch; u = p.vitr; } }
			else { const h = Math.min(1, Math.max(0, (X[k] - p.vrstva) / 4)); t = p.kTsteny + (p.kTvzduch - p.kTsteny) * h; if (h < 1) g1 = gB; } // vzduch u stěny je ochlazený
			if (t > 0) { const s = Math.sqrt(t * (1 - g1 * g1)); V[k] = u + (V[k] - u) * g1 + s * r.g(); V[k + 1] = V[k + 1] * g1 + s * r.g(); V[k + 2] = V[k + 2] * g1 + s * r.g(); }
			E[i] = E[i] * PRAH + (1 - PRAH) * 0.5 * (V[k] * V[k] + V[k + 1] * V[k + 1] + V[k + 2] * V[k + 2]);
		}
		p.cas += KROK;
	}
	/** Kdo je v kapalině a kdo odletěl. Volá se po několika krocích. */
	function roztrid() {
		if (!hl) { for (let i = 0; i < N; i++) if (vKap[i] ? sousedu[i] < 2 : sousedu[i] >= 4) vKap[i] ^= 1; return; }
		if (svet.nadoba) for (let i = 0; i < N; i++) if (X[3 * i + 1] > svet.nadoba.vyska) venku[i] = Math.hypot(X[3 * i], X[3 * i + 2]) > svet.nadoba.r ? 1 : 0;
		skupiny();
		for (let i = 0; i < N; i++) if (zije[i]) {
			const k = 3 * i;
			if (vKap[i] && !voda(i) && daleko(i)) { vKap[i] = 0; p.odletelo++; p.udalosti.push(p.cas); }
			else if (!vKap[i] && voda(i) && (sousedu[i] >= 3 || naZemi(i))) { vKap[i] = 1; p.vratilo++; p.udalosti.push(-p.cas); }
			if (Math.abs(X[k]) > mx - 0.5 || Math.abs(X[k + 2]) > mz - 0.5 || X[k + 1] > my - 0.5) {
				if (p.uzavreno) { for (const [c, m] of [[k, mx], [k + 2, mz]]) if (Math.abs(X[c]) > m - 0.5) V[c] = -Math.sign(X[c]) * Math.abs(V[c]); if (X[k + 1] > my - 0.5) V[k + 1] = -Math.abs(V[k + 1]); }
				else { zije[i] = 0; if (!vKap[i]) p.pryc++; else { vKap[i] = 0; p.odletelo++; p.pryc++; } }
			}
		}
		// výška hladiny: 90. percentil výšek kapalných částic
		const v = []; for (let i = 0; i < N; i++) if (zije[i] && vKap[i]) v.push(X[3 * i + 1]);
		v.sort((a, b) => a - b); p.hladina = v.length ? v[Math.floor(v.length * 0.95)] : 0; p.vKapaline = v.length;
	}
	// voda = skupina aspoň 8 částic, které se drží u sebe, nebo částice, která ještě smáčí podlahu; osamocená dvojice ve vzduchu už je pára
	const vuz = new Int32Array(N), velikost = new Int32Array(N), kor = (i) => { while (vuz[i] !== i) i = vuz[i] = vuz[vuz[i]]; return i; };
	function skupiny() {
		for (let i = 0; i < N; i++) { vuz[i] = i; velikost[i] = 0; }
		for (let k = 0; k < dvojic; k++) { const i = A[k], j = B[k]; if (!zije[i] || !zije[j]) continue; const x = X[3 * i] - X[3 * j], y = X[3 * i + 1] - X[3 * j + 1], z = X[3 * i + 2] - X[3 * j + 2]; if (x * x + y * y + z * z < SOUSED2) vuz[kor(i)] = kor(j); }
		for (let i = 0; i < N; i++) if (zije[i]) velikost[kor(i)]++;
	}
	const naZemi = (i) => !!svet.louze && X[3 * i + 1] < 1.4 && Math.hypot(X[3 * i], X[3 * i + 2]) < svet.louze.r;
	const voda = (i) => velikost[kor(i)] >= 8 || naZemi(i);
	const daleko = (i) => { // žádná částice vody v dosahu 1,9
		for (let j = 0; j < N; j++) if (j !== i && zije[j] && vKap[j] && voda(j)) { const a = X[3 * i] - X[3 * j], b = X[3 * i + 1] - X[3 * j + 1], c = X[3 * i + 2] - X[3 * j + 2]; if (a * a + b * b + c * c < 3.6) return false; }
		return true;
	};
	p.vrstva = 5; p.treniSteny = 1; p.treni = hl ? 3 : 0.4; // jak často do částice páry naráží vzduch
	p.jed = (n) => { for (let i = 0; i < n; i++) { krok(); if (++p.kroku % 5 === 0) roztrid(); } };
	p.kroku = 0; p.topiVse = false; p.krok = krok; p.sily = sily; p.seznam = seznam; p.roztrid = roztrid;
	/** Skutečná teplota kapaliny spočítaná z rychlosti jejích částic. */
	p.teplota = () => { let s = 0, n = 0; for (let i = 0; i < N; i++) if (zije[i] && vKap[i]) { const k = 3 * i; s += V[k] ** 2 + V[k + 1] ** 2 + V[k + 2] ** 2; n++; } return n ? s / 3 / n : 0; };
	p.nejblizsi = () => { let m = 9; for (let i = 0; i < N; i++) if (zije[i]) for (let j = i + 1; j < N; j++) if (zije[j]) { const d = Math.hypot(X[3 * i] - X[3 * j], X[3 * i + 1] - X[3 * j + 1], X[3 * i + 2] - X[3 * j + 2]); if (d < m) m = d; } return m; };
	/** Kapky: skupiny částic, ve kterých má aspoň jedna 5 sousedů. Náhodný chumáč v páře se nepočítá. Vrací velikosti od největší a kdo je v kapce. */
	p.kapky = (nejmene = 10) => {
		const kdo = new Uint8Array(N), hotovo = new Uint8Array(N), velke = [], sous = (i) => { const s = []; for (let j = 0; j < N; j++) if (j !== i && zije[j]) { const x = X[3 * i] - X[3 * j], y = X[3 * i + 1] - X[3 * j + 1], z = X[3 * i + 2] - X[3 * j + 2]; if (x * x + y * y + z * z < SOUSED2) s.push(j); } return s; };
		const S = Array.from({ length: N }, (_, i) => (zije[i] ? sous(i) : []));
		for (let s = 0; s < N; s++) if (!hotovo[s] && S[s].length >= 5) { // jádro kapky; šíří se jen přes částice se 4 a více sousedy
			const f = [s], cl = []; hotovo[s] = 1;
			while (f.length) { const i = f.pop(); cl.push(i); if (S[i].length >= 4) for (const j of S[i]) if (!hotovo[j]) { hotovo[j] = 1; f.push(j); } }
			if (cl.length >= nejmene) { velke.push(cl.length); for (const i of cl) kdo[i] = 1; }
		}
		return { kdo, velke: velke.sort((a, b) => b - a) };
	};
	seznam(); sily();
	return p;
}

export const POCET = 300, PARY = 150;
export const SVETY = {
	hrnecek: { typ: 'hladina', nadoba: { r: 5.2, vyska: 10.6 }, lepi: 1, meze: [11, 17, 9] },
	louze: { typ: 'hladina', louze: { r: 8, lepi: 3 }, meze: [11, 17, 9] },
	stena: { typ: 'stena', rozmer: [17, 14, 11], lepi: 2 },
};
const rychlosti = (n, kT, r) => { const V = new Float64Array(3 * n), t = [0, 0, 0]; for (let i = 0; i < 3 * n; i++) { V[i] = Math.sqrt(kT) * r.g(); t[i % 3] += V[i] / n; } for (let i = 0; i < 3 * n; i++) V[i] -= t[i % 3]; return V; };

const zaklad = {};
/** Kapalina nalitá do hrnečku nebo do louže, uklidněná na zadanou teplotu. Nic zatím neodletělo. */
export function nalij(svet, kT, semeno = 7) {
	const s = SVETY[svet], r = nahoda(semeno), klic = svet + (semeno % 5);
	if (!zaklad[klic]) { // jednou: vrstvy částic se rozpustí v kapalinu
		const X = [], R = s.nadoba ? s.nadoba.r - 0.95 : s.louze.r - 0.8, a = 1.1;
		for (let v = 0; X.length < 3 * POCET && v < 20; v++) { const vrstva = []; for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) { const x = (i + (v % 2) / 2) * a, z = (j + (v % 2) / 2) * a; if (Math.hypot(x, z) < R) vrstva.push([x, 0.95 + v * a * 0.8, z]); } vrstva.sort((p, q) => Math.hypot(p[0], p[2]) - Math.hypot(q[0], q[2])); for (const q of vrstva) if (X.length < 3 * POCET) X.push(...q); }
		zaklad[klic] = uklidni(vytvorPohyb(s, X, rychlosti(POCET, 0.75, r), 0.75, semeno), 0.75, 1500);
	}
	const z = zaklad[klic], p = uklidni(vytvorPohyb(s, z.X, z.V, kT, semeno + 1), kT, 700);
	const novy = vytvorPohyb(s, p.X, p.V, kT, semeno + 2);
	novy.E.fill(1.5 * kT); novy.uzavreno = true; novy.roztrid(); for (let i = 0; i < novy.N; i++) if (!novy.vKap[i]) poloz(novy, i); novy.roztrid(); novy.uzavreno = false; // nikdo se neztratí a všichni začínají ve vodě
	 novy.odletelo = novy.vratilo = novy.pryc = 0; novy.udalosti.length = 0;
	return novy;
}
/** Nechá kapalinu ustálit na teplotě kT. Co mezitím odletí, položí zpátky na hladinu, takže se počet nemění. */
function uklidni(p, kT, kroku) {
	p.uzavreno = p.topiVse = true; p.kT = p.kTvzduch = kT;
	for (let kolo = 0; kolo < 12; kolo++) { p.jed(kolo < 8 ? Math.ceil(kroku / 8) : 60); let volnych = 0; for (let i = 0; i < p.N; i++) if (!p.vKap[i]) { volnych++; poloz(p, i); } if (kolo >= 8 && !volnych) break; }
	return p;
}
function poloz(p, i) {
	const X = p.X, R = p.svet.nadoba ? p.svet.nadoba.r - 1.3 : p.svet.louze.r - 1.5; let nej = null;
	for (let k = 0; k < 60; k++) { const a = k * 2.399, q = R * Math.sqrt((k + 0.5) / 60), x = q * Math.cos(a), z = q * Math.sin(a); let y = 1; for (let j = 0; j < p.N; j++) if (j !== i) { const d = (X[3 * j] - x) ** 2 + (X[3 * j + 2] - z) ** 2; if (d < 1.21) y = Math.max(y, X[3 * j + 1] + Math.sqrt(1.21 - d)); } if (!nej || y < nej[1]) nej = [x, y, z]; }
	X.set(nej, 3 * i); p.vKap[i] = 1; p.seznam(); p.sily();
}
/** Vzduch s vodní párou u stěny. Na začátku je stěna stejně teplá jako vzduch. */
export function vlhkyVzduch({ kT = 1.35, semeno = 11, kroku = 1200 } = {}) {
	const s = SVETY.stena, r = nahoda(semeno), X = [];
	for (let k = 0; X.length < 3 * PARY && k < 1e5; k++) { const q = s.rozmer.map((m) => 1.2 + r() * (m - 2.4)); let ok = true; for (let i = 0; i < X.length; i += 3) if (Math.hypot(X[i] - q[0], X[i + 1] - q[1], X[i + 2] - q[2]) < 1.3) { ok = false; break; } if (ok) X.push(...q); }
	const p = vytvorPohyb(s, X, rychlosti(PARY, kT, r), kT, semeno + 1); p.vKap.fill(0); p.kTvzduch = p.kTsteny = kT; p.jed(kroku); return p;
}
