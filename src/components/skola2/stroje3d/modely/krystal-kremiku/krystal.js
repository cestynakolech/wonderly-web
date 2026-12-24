// Krystal křemíku a dioda: skutečné uspořádání atomů, elektrony, díry a jejich děj. Jen výpočty, bez three.js:
// používá je model, náhradní obrázek i zkoušky. Osa x vede od levé elektrody k pravé.
export const VAZBA = 1.5, DX = VAZBA * Math.sqrt(2 / 3), DY = VAZBA / Math.sqrt(3);
export const NAKLON = 0.7;                 // krystal je natočený tak, aby bylo vidět volným kanálem mezi atomy
export const XK = 3.25;                    // vnitřní plocha elektrod
export const KE_SVEMU = 0.58;              // elektron vazby je blíž atomu, kterému patří
export const R = { atom: 0.34, vazebny: 0.13, volny: 0.2, dira: 0.22, vazba: 0.06 };
export const ROZTEC = 0.45;                // rozestup elektronů v drátu; posun o jednu rozteč = prošel jeden elektron
const { min, max, abs, floor, round, sin, cos, PI, hypot } = Math;
const mez = (x, a = 0, b = 1) => min(b, max(a, x)), hladce = (t) => { t = mez(t); return t * t * (3 - 2 * t); };
export const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
/** Z krystalu do scény: otočení kolem osy x. Souřadnice x se nemění, směr pohybu k elektrodám tedy také ne. */
export const doSceny = ([x, y, z]) => [x, y * cos(NAKLON) - z * sin(NAKLON), y * sin(NAKLON) + z * cos(NAKLON)];

// ── mřížka: čtyři klikaté řetězy kolem volného kanálu, stejné uspořádání jako u diamantu ──
const RETEZY = [{ z: DX, dole: 0, sude: true }, { z: 0, dole: 2 * DY, sude: false }, { z: -DX, dole: 0, sude: true }, { z: 0, dole: -2 * DY, sude: false }];
export const NA_RETEZ = 5;
export const ATOMY = RETEZY.flatMap((r, c) => Array.from({ length: NA_RETEZ }, (_, j) => {
	const nizko = (j % 2 === 0) === r.sude, s = nizko ? 1 : -1;
	return { retez: c, j, p: [(j - 2) * DX, r.dole - DY / 2 + (nizko ? 0 : DY), r.z], smery: [[-DX, s * DY, 0], [DX, s * DY, 0], [0, -s * DY, -DX], [0, -s * DY, DX]] };
}));
const blizko = (a, b) => hypot(...a.map((x, i) => x - b[i])) < 0.01;
/** Každý atom má čtyři valenční elektrony, v každé své vazbě jeden. `soused` = -1: vazba pokračuje ven z nakresleného kousku. */
export const ELEKTRONY = ATOMY.flatMap((a, i) => a.smery.map((smer) => ({ atom: i, smer, soused: ATOMY.findIndex((b) => blizko(b.p, a.p.map((x, k) => x + smer[k]))) })));
export const VAZBY = ELEKTRONY.filter((e) => e.soused < 0 || e.atom < e.soused).map(({ atom, smer, soused }) => ({ atom, smer, soused }));
/** Atom uvnitř kousku, který má všechny čtyři sousedy nakreslené. */
export const STRED = 8, SOUSEDE = ELEKTRONY.filter((e) => e.atom === STRED).map((e) => e.soused);
/** Atomy příměsi: přední řetěz a horní řetěz. */
export const PRIMES = [1, 8];

// ── místa, po kterých se posouvá díra: elektron i-té vazby řetězu (0 = vazba k levé elektrodě, 5 = k pravé) ──
const MIST = NA_RETEZ + 1;
const cisloElektronu = (c, i) => { const a = c * NA_RETEZ + max(0, i - 1); return a * 4 + (i === 0 ? 0 : 1); };

/** Kmitání atomu kolem rovnovážné polohy, rozkmit roste s teplotou. */
const kmit = (i, t, a) => [a * sin(9 * t + i * 2.4), a * sin(11 * t + i * 1.7 + 1), a * sin(10 * t + i * 3.1 + 2)];

/** Místo elektronu ve vazbě podle okamžité polohy atomů. */
function polohaElektronu(e, atomy) {
	const a = atomy[e.atom], b = e.soused < 0 ? a.map((x, k) => x + e.smer[k]) : atomy[e.soused];
	return mix(a, b, KE_SVEMU / VAZBA);
}

/** Díra v poloze q na řetězu c. Mezi místy i a i + 1 přeskakuje elektron opačným směrem, než se posouvá díra. */
function ukazDiru(v, c, q, sila = 1, kruh = false) {
	const cast = (i, f) => {
		const s = mez((f - 0.3) / 0.4), misto = (k) => (k < 0 || k >= MIST ? null : v.elektrony[cisloElektronu(c, k)].p);
		const A = misto(i), B = misto(i + 1), kontakt = (k, p) => [k < 0 ? -XK : XK, p[1], p[2]];
		const hop = s > 0 && s < 1;
		if (A && s < 1) { v.elektrony[cisloElektronu(c, i)].chybi = true; v.diry.push({ p: A, sila: sila * (1 - s) }); }
		if (B && s > 0) { v.elektrony[cisloElektronu(c, i + 1)].chybi = true; v.diry.push({ p: B, sila: sila * s }); }
		if (hop) { // elektron, který právě přeskakuje z místa i + 1 na místo i (nebo z elektrody či do ní)
			const od = B ?? kontakt(i + 1, A), kam = A ?? kontakt(i, B), p = mix(od, kam, hladce(s));
			if (A && B) { const a = ATOMY[c * NA_RETEZ + i]; p[1] += Math.sign(a.smery[0][1]) * 0.36 * sin(PI * s); } // obejde atom
			v.preskoky.push({ p, id: c * 10 + i });
		}
	};
	const i = floor(q); cast(i, q - i);
	if (kruh && i === MIST - 1) cast(-1, q - i); // zároveň vzniká nebo zaniká díra na druhém konci
}

function zaklad(cas, rozkmit) {
	const atomy = ATOMY.map((a, i) => a.p.map((x, k) => x + kmit(i, cas, rozkmit)[k]));
	return { atomy, elektrony: ELEKTRONY.map((e) => ({ p: polohaElektronu(e, atomy), chybi: false })), volne: [], diry: [], preskoky: [] };
}
/** Volný elektron je v kanálu mezi řetězy, daleko od atomů, na straně svého řetězu k. */
const vKanalu = (x, k, cas, ro = 0.33) => { const u = PI / 2 - k * (PI / 2); return [x, ro * cos(u) + 0.05 * sin(2.3 * cas + k), ro * sin(u) + 0.05 * cos(1.9 * cas + k)]; };
const kraj = (x) => mez((XK - abs(x)) / 0.25); // u elektrody elektron zmizí do kovu

// ════ 1. nastavení: vlastní vodivost ════
export const TEPLOTY = { studeny: { paru: 0, rozkmit: 0.012 }, zahraty: { paru: 2, rozkmit: 0.045 }, horky: { paru: 4, rozkmit: 0.08 } };
const ZACATKY = [3, 4, 2, 3], TOULKY = [[1, -1, -1, 1], [-1, 1, -1, 1], [1, 1, -1, -1], [-1, -1, 1, 1]];
export function dejVlastni() {
	const d = { teplota: 'studeny', zdroj: false, cas: 0, rozkmit: TEPLOTY.studeny.rozkmit, drat: 0, pary: [], poradi: 0 };
	const novy = (k, ceka) => ({ k, stav: 'ceka', ceka, u: 0, q: ZACATKY[(k + d.poradi) % 4], cil: 0, x: 0, xCil: 0, vek: 0, tah: 0, do: 0.9 });
	d.nastav = ({ teplota = d.teplota, zdroj = d.zdroj }) => {
		if (teplota !== d.teplota) { d.teplota = teplota; const n = TEPLOTY[teplota].paru; d.pary.length = min(d.pary.length, n); while (d.pary.length < n) d.pary.push(novy(d.pary.length, 0.12 + 0.45 * d.pary.length)); }
		d.zdroj = zdroj;
	};
	/** Začne od začátku: žádný volný elektron, první pár vznikne hned. */
	d.znovu = () => { d.pary = d.pary.map((p) => novy(p.k, 0.12 + 0.45 * p.k)); };
	d.krok = (dt) => {
		d.cas += dt;
		d.rozkmit += (TEPLOTY[d.teplota].rozkmit - d.rozkmit) * (1 - Math.exp(-dt * 5));
		for (const p of d.pary) {
			if (p.stav === 'ceka') { p.ceka -= dt; if (p.ceka <= 0) { p.stav = 'zrod'; p.u = 0; p.cil = p.q; p.x = p.xCil = xMista(p.k, p.q); } }
			else if (p.stav === 'zrod') { p.u += dt / 0.6; if (p.u >= 1) { p.stav = 'zije'; p.vek = 0; p.tah = 0; p.do = 0.35; } }
			else if (p.stav === 'zanik') { p.u += dt / 0.6; if (p.u >= 1) { d.poradi++; Object.assign(p, novy(p.k, 0.25)); } }
			else if (d.zdroj) { // elektron ke kladnému pólu (vpravo), díra k zápornému (vlevo); oba dojdou zároveň
				const T = max((p.q + 1) * 0.85, (XK - p.x) / 2.2), c = min(1, dt / T);
				p.drah ??= 0; d.drat += (1 - p.drah) * c * ROZTEC; p.drah += (1 - p.drah) * c;
				p.q -= (p.q + 1) * c; p.x += (XK - p.x) * c; p.cil = round(p.q); p.vek = 0;
				if (T <= dt * 1.01 || XK - p.x < 0.01) { d.poradi++; Object.assign(p, novy(p.k, 0.2), { drah: undefined }); }
			} else { // bez zdroje se elektron i díra jen toulají a pak se zase setkají
				p.drah = undefined; p.vek += dt; p.do -= dt; p.cil = mez(p.cil, 0, 5);
				if (p.do <= 0 && p.vek < 4.2) { p.cil = mez(p.cil + TOULKY[p.k][p.tah++ % 4], 1, 4); p.do = 1.1; }
				p.q += mez(p.cil - p.q, -1.6 * dt, 1.6 * dt);
				p.xCil = p.vek < 4.2 ? 1.7 * sin(p.vek * 1.3 + p.k * 1.9) : xMista(p.k, p.cil);
				p.x += mez(p.xCil - p.x, -1.6 * dt, 1.6 * dt);
				if (p.vek > 4.2 && abs(p.q - p.cil) < 1e-6 && abs(p.x - p.xCil) < 0.02) { p.stav = 'zanik'; p.u = 0; }
			}
		}
	};
	d.pocet = () => d.pary.filter((p) => p.stav !== 'ceka').length;
	d.snimek = () => {
		const v = zaklad(d.cas, d.rozkmit);
		for (const p of d.pary) {
			if (p.stav === 'ceka') continue;
			const misto = v.elektrony[cisloElektronu(p.k, max(0, min(5, round(p.q))))].p, s = hladce(p.u), kanal = vKanalu(p.x, p.k, d.cas);
			const e = p.stav === 'zrod' ? mix(misto, kanal, s) : p.stav === 'zanik' ? mix(kanal, misto, s) : kanal;
			ukazDiru(v, p.k, p.q, p.stav === 'zrod' ? mez(p.u * 2) : p.stav === 'zanik' ? 1 - mez(p.u * 2 - 1) : 1);
			v.volne.push({ p: e, sila: kraj(p.x) * (p.stav === 'zrod' ? 0.65 + 0.35 * s : p.stav === 'zanik' ? 1 - 0.35 * s : 1) });
		}
		return v;
	};
	return d;
}
const xMista = (c, i) => { const e = ELEKTRONY[cisloElektronu(c, i)]; return ATOMY[e.atom].p[0] + (e.smer[0] * KE_SVEMU) / VAZBA; };

// ════ 2. nastavení: typ N, typ P, přechod PN, LED ════
export const BLOK = { y: 1.05, z: 1.05 }; // poloviční výška a hloubka kousku diody
export const VRSTVA = { uzka: 0.16, siroka: 1.4, ledUzka: 0.05, ledSiroka: 0.3 }; // poloviční šířka hradlové vrstvy
export const CIP = { x: 1.1, y: 0.8, z: 0.6 };
const DRAHY = Array.from({ length: 12 }, (_, i) => { const r = floor(i / 3), s = i % 3; return { elektron: (r + s) % 2 === 0, y: -0.72 + r * 0.48, z: -0.62 + s * 0.62 }; });
const POCET = 6, posun = (k) => ((k * 0.382) % 1 + (k % 2 ? 0.05 : 0)) % 1;
export function dejPrimesi() {
	const d = { varianta: 'n', otoceno: false, zapojeno: true, cas: 0, w: 1, b: 0, faze: 0, drat: 0, u: [], q: [], doma: 0 };
	const domaX = PRIMES.map((i) => ATOMY[i].p[0]);
	/** Nositelé náboje začnou tam, kde vznikli: u atomů příměsi. */
	d.znovu = () => { d.u = domaX.map((x) => (x + XK) / (2 * XK)); d.q = PRIMES.map((i) => ATOMY[i].j + 1); d.doma = 1; };
	d.nastav = ({ varianta = d.varianta, otoceno = d.otoceno, zapojeno = d.zapojeno }) => {
		const zmena = varianta !== d.varianta || (d.zapojeno && !zapojeno);
		if (varianta !== d.varianta) { d.w = otoceno ? -1 : 1; d.b = otoceno ? 1 : 0; }
		Object.assign(d, { varianta, otoceno, zapojeno }); if (zmena) d.znovu();
	};
	d.krok = (dt) => {
		d.cas += dt; if (!d.zapojeno) return;
		const cil = d.otoceno ? -1 : 1; d.w += mez(cil - d.w, -dt * 4, dt * 4);
		if (d.varianta === 'n' || d.varianta === 'p') {
			d.doma = max(0, d.doma - dt * 2);
			if (d.varianta === 'n') { const c = 0.17 * d.w * dt; d.u = d.u.map((u) => (((u + c) % 1) + 1) % 1); d.drat += c * d.u.length * ROZTEC; }       // elektrony ke kladnému pólu
			else { const c = 1.15 * d.w * dt; d.q = d.q.map((q) => (((q - c) % MIST) + MIST) % MIST); d.drat += ((c * d.q.length) / MIST) * ROZTEC; }  // díry k zápornému pólu
			return;
		}
		// dioda: b = 0 propustný směr, 1 závěrný směr
		d.b += mez((d.otoceno ? 1 : 0) - d.b, -dt / 0.75, dt / 0.75);
		const led = d.varianta === 'led', c = (led ? 0.55 : 0.13) * (1 - d.b) * (d.otoceno ? 0 : 1) * dt;
		d.faze += c; d.drat += c * (led ? 4 : 2 * POCET) * ROZTEC;
	};
	d.vrstva = () => { const e = hladce(d.b), [a, b] = d.varianta === 'led' ? [VRSTVA.ledUzka, VRSTVA.ledSiroka] : [VRSTVA.uzka, VRSTVA.siroka]; return a + (b - a) * e; };
	d.sviti = () => (d.varianta === 'led' ? 1 - hladce(d.b) : 0);
	d.tece = () => d.zapojeno && (d.varianta === 'n' || d.varianta === 'p' || !d.otoceno);
	d.snimek = () => {
		const v = zaklad(d.cas, 0.02), e = hladce(d.b);
		if (d.varianta === 'n') d.u.forEach((u, k) => {
			const x = -XK + 2 * XK * u, a = ATOMY[PRIMES[k]].p, h = hypot(a[1], a[2]), t = d.cas * 2.6 + k * 2;
			const drzi = [a[0] + (k ? -0.36 : 0.36) + 0.1 * cos(t), (a[1] / h) * 0.28 + 0.08 * sin(t), (a[2] / h) * 0.28 + 0.08 * sin(t)]; // volný elektron u fosforu, ze kterého pochází
			v.volne.push({ p: mix(vKanalu(x, k, d.cas), drzi, hladce(d.doma)), sila: kraj(x) });
		});
		if (d.varianta === 'p') d.q.forEach((q, k) => ukazDiru(v, ATOMY[PRIMES[k]].retez, q, 1, true));
		if (d.varianta === 'dioda') {
			let ne = 0, nd = 0;
			for (const l of DRAHY) {
				const k = l.elektron ? ne++ : nd++, u = (((d.faze + posun(k)) % 1) + 1) % 1, x = -XK + 2 * XK * u; // elektrony od typu N k typu P
				const okraj = -2.62 + (k % 3) * 0.42, xe = x + (min(x, okraj) - x) * e;                            // závěrný směr: k okraji
				(l.elektron ? v.volne : v.diry).push({ p: [l.elektron ? xe : -xe, l.y, l.z], sila: kraj(x) + (1 - kraj(x)) * e });
			}
		}
		if (d.varianta === 'led') for (let k = 0; k < 4; k++) {
			const u = (((d.faze + k / 4) % 1) + 1) % 1, x = -0.78 + ((k * 2 + (k > 1 ? 1 : 0)) % 4) * 0.52, y = -0.62 + 0.52 * hladce(u) * (1 - e); // elektron zdola, díra shora, setkají se na přechodu
			const sila = mez(u / 0.1) * mez((1 - u) / 0.1); const s = sila + (1 - sila) * e;
			v.volne.push({ p: [x, y, CIP.z + 0.12], sila: s }); v.diry.push({ p: [x, -y, CIP.z + 0.12], sila: s });
			v.zablesky ??= []; v.zablesky.push({ p: [x, 0, CIP.z + 0.12], sila: (u < 0.22 ? 1 - u / 0.22 : 0) * (1 - e) });
		}
		return v;
	};
	d.znovu();
	return d;
}

// ════ obvod: dráty od svorek zdroje k elektrodám. Kladný posun `drat` = elektrony jdou zleva krystalem doprava ════
export const ZDROJ = { y: -3.3, x: 1.1, r: 0.36 }, SPINAC = [-2.75, -1.75], DOLE = -1.25;
export const OBVOD = {
	krystal: { vlevo: [[-ZDROJ.x, ZDROJ.y], [-XK - 0.09, ZDROJ.y], [-XK - 0.09, DOLE]], vpravo: [[XK + 0.09, DOLE], [XK + 0.09, ZDROJ.y], [ZDROJ.x, ZDROJ.y]] },
	led: { vlevo: [[-ZDROJ.x, ZDROJ.y], [-XK - 0.09, ZDROJ.y], [-XK - 0.09, -2.4], [-0.95, -2.4], [-0.95, -1.0]], vpravo: [[0.35, 0.8], [0.62, 1.25], [1.4, 1.2], [1.52, 0.95], [1.52, -2.4], [XK + 0.09, -2.4], [XK + 0.09, ZDROJ.y], [ZDROJ.x, ZDROJ.y]] },
};
/** Lomená čára: délka a místo ve vzdálenosti d od začátku. */
export function cesta(body) {
	const d = [0]; for (let i = 1; i < body.length; i++) d.push(d[i - 1] + hypot(body[i][0] - body[i - 1][0], body[i][1] - body[i - 1][1]));
	return { delka: d[d.length - 1], misto(s) { let i = 1; while (i < d.length - 1 && d[i] < s) i++; return mix(body[i - 1], body[i], (s - d[i - 1]) / (d[i] - d[i - 1])); } };
}
export const ZABER = [[-3.6, -3.62, -0.4], [3.6, 3.1, 0.4]];
