// Těžiště: tvary, poloha těžiště a pohyb. Bez three.js, aby šel výpočet zkoušet i bez prohlížeče.
// Všechno se počítá z rozměrů nakreslených těles. y míří svisle vzhůru, délky jsou jednotky scény.
export const RAD = Math.PI / 180, G = 14; // G = tíhové zrychlení v jednotkách scény

// ── vektory a otočení (čtveřice [x, y, z, w]) ──
export const plus = (a, b, k = 1) => a.map((x, i) => x + k * b[i]), krat = (a, k) => a.map((x) => x * k), skalar = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const delka = (a) => Math.hypot(...a), jednotkovy = (a) => krat(a, 1 / delka(a)), kriz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const osa = (o, u) => { const s = Math.sin(u / 2); return [o[0] * s, o[1] * s, o[2] * s, Math.cos(u / 2)]; };
export const slozit = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const otoc = (q, v) => { const t = krat(kriz(q, v), 2); return plus(plus(v, t, q[3]), kriz(q, t)); };
const prechod = (a, b, k) => { const z = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, q = a.map((x, i) => x + (z * b[i] - x) * k), d = Math.hypot(...q); return q.map((x) => x / d); };
const hladce = (k) => k * k * (3 - 2 * k), KLID = [0, 0, 0, 1], NAHORU = [0, 1, 0];
/** Vodorovný směr pod úhlem f (0 = doprava, 90 = k divákovi) a osa, kolem které se svislice naklání tímhle směrem. */
export const smerem = (f) => [Math.cos(f * RAD), 0, Math.sin(f * RAD)], osaNaklonu = (d) => [d[2], 0, -d[0]];

// ── 1. skleněný hrneček: stěna, dno a ucho (půlka prstence) ze stejného skla ──
export const HRN = { R: 1, r: 0.86, H: 2.1, dno: 0.22, ucho: { x: 0.93, y: 1.08, rho: 0.56, t: 0.12 } };
export const vHrnecku = ([x, y, z]) => { const q = Math.hypot(x, z), u = HRN.ucho; return (y >= 0 && y <= HRN.H && q <= HRN.R && (q >= HRN.r || y <= HRN.dno)) || (x >= u.x && Math.hypot(Math.hypot(x - u.x, y - u.y) - u.rho, z) <= u.t); };
/** Těžiště hrnečku: stěna a dno vzorcem, ucho součtem malých dílků (jen část, která vyčnívá ze stěny). */
export const T_HRN = (() => {
	const { R, r, H, dno, ucho: u } = HRN, dily = [[Math.PI * (R * R - r * r) * H, [0, H / 2, 0]], [Math.PI * r * r * dno, [0, dno / 2, 0]]], A = 180, B = 24, C = 48;
	let V = 0, m = [0, 0, 0];
	for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) for (let k = 0; k < C; k++) {
		const a = Math.PI * ((i + 0.5) / A - 0.5), q = (u.t * (j + 0.5)) / B, b = (2 * Math.PI * (k + 0.5)) / C, o = u.rho + q * Math.cos(b), p = [u.x + o * Math.cos(a), u.y + o * Math.sin(a), q * Math.sin(b)];
		if (Math.hypot(p[0], p[2]) <= R) continue;
		const dV = o * q * (Math.PI / A) * (u.t / B) * ((2 * Math.PI) / C); V += dV; m = plus(m, p, dV);
	}
	dily.push([V, krat(m, 1 / V)]);
	const M = dily.reduce((s, d) => s + d[0], 0); return dily.reduce((s, [v, t]) => plus(s, t, v / M), [0, 0, 0]);
})();
const naUchu = (a) => { const u = HRN.ucho, o = u.rho + u.t; return [u.x + o * Math.cos(a * RAD), u.y + o * Math.sin(a * RAD), 0]; }, naKruhu = (r, y, a) => [r * Math.cos(a * RAD), y, r * Math.sin(a * RAD)];
/** Body závěsu na hrnečku; natoc = kam se visící hrneček otočí uchem (stupně od pravé strany). */
export const BODY = [{ id: 'ucho', p: naUchu(50), natoc: 0 }, { id: 'okraj', p: naKruhu(0.93, HRN.H, 160), natoc: 20 }, { id: 'dno', p: naKruhu(1, 0.05, -100), natoc: 15 }];
export const HAK = [0, 3.55, 0], KYV_OSA = [Math.sin(25 * RAD), 0, Math.cos(25 * RAD)], KYV0 = 38 * RAD;
/** Natočení hrnečku, při kterém je těžiště přesně pod bodem závěsu. */
export const visi = BODY.map(({ p, natoc }) => {
	const d = jednotkovy(plus(T_HRN, p, -1)), dolu = [0, -1, 0], o = kriz(d, dolu), q = osa(jednotkovy(o), Math.atan2(delka(o), skalar(d, dolu))), u = otoc(q, [1, 0, 0]);
	return slozit(osa(NAHORU, Math.atan2(u[2], u[0]) - natoc * RAD), q);
});
/** Fyzické kyvadlo: zrychlení náklonu u. Délka = vzdálenost těžiště od závěsu, setrvačnost podle válce této velikosti. */
export const zrychleniKyvu = (i, u) => { const d = delka(plus(T_HRN, BODY[i].p, -1)); return (-G * d * Math.sin(u)) / (d * d + 0.85); };

// ── 2. kvádr na naklápěcí podložce ──
export const KV = { a: 1, h: 2 }, DESKA = { r: 2.65, tl: 0.12, kloub: 2.05 }, NEJVIC = 40;
/** Největší náklon (stupně), který stojící kvádr vydrží směrem f: svislice z těžiště prochází právě hranou podstavy. */
export const mez = (f) => Math.atan(KV.a / KV.h / Math.max(Math.abs(Math.cos(f * RAD)), Math.abs(Math.sin(f * RAD)))) / RAD;
/** Směr tíhy v souřadnicích podložky nakloněné o u stupňů směrem f. */
export const tiha = (u, f) => { const d = smerem(f); return [d[0] * Math.sin(u * RAD), -Math.cos(u * RAD), d[2] * Math.sin(u * RAD)]; };
export const HRANY = [[1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1]];
/** Poloha kvádru převráceného o al přes hranu d (souřadnice podložky, y = 0 je její povrch). Střed kvádru je jeho těžiště. */
export const kvadr = (d, al) => { const e = krat(d, KV.a / 2), q = osa(osaNaklonu(d), al); return { q, p: plus(e, otoc(q, [-e[0], KV.h / 2, -e[2]])) }; };
/** Úhlové zrychlení překlápění přes hranu d: moment tíhy ku momentu setrvačnosti kvádru kolem hrany. */
export const zrychleniPadu = (d, al, u, f) => { const r = plus(kvadr(d, al).p, d, -KV.a / 2), g = tiha(u, f); return (G * skalar(kriz(r, g), osaNaklonu(d))) / ((KV.a ** 2 + KV.h ** 2) / 3); };
/** Kde svislice z bodu t protne podložku. */
export const pata = (t, u, f) => { const g = tiha(u, f); return plus(t, g, -t[1] / g[1]); };
/** Podstava: [střed, poloviční rozměry] stojícího nebo ležícího kvádru. */
export const podstava = (hrana) => hrana == null ? [[0, 0, 0], [KV.a / 2, KV.a / 2]] : [krat(HRANY[hrana], KV.a / 2 + KV.h / 2), hrana % 2 ? [KV.a / 2, KV.h / 2] : [KV.h / 2, KV.a / 2]];
export const uvnitr = (b, [s, [x, z]]) => Math.abs(b[0] - s[0]) <= x && Math.abs(b[2] - s[2]) <= z;

// ── 3. rovnovážné polohy: kulička v misce, koule na podlaze, tužka na špičce ──
export const MISKA = { x: -2.7, R: 1.3, tl: 0.07, okraj: 62, spodek: 0.2 }, KOULE = { x: 0, r: 0.32, posun: 0.62 }, KULICKA = 0.32, VYCHYLKA = 45 * RAD;
export const TUZKA = { x: 2.5, r: 0.12, hrot: 0.36, L: 1.9 };
export const T_TUZKA = (() => { const { r, hrot, L } = TUZKA, k = (Math.PI * r * r * hrot) / 3, v = Math.PI * r * r * (L - hrot); return (k * 0.75 * hrot + v * ((hrot + L) / 2)) / (k + v); })();
const PSI = Math.atan2(TUZKA.hrot, TUZKA.r), RAMENO = Math.hypot(TUZKA.hrot, TUZKA.r), RO = MISKA.R - KULICKA;
export const vMisce = (d, u) => [MISKA.x + RO * Math.sin(u) * d[0], MISKA.spodek + MISKA.R - RO * Math.cos(u), RO * Math.sin(u) * d[2]];
/** Kutálející se koule (bez prokluzu) v kulové misce: zrychlení je 5/7 zrychlení klouzajícího tělesa. */
export const zrychleniMisky = (u) => (-5 / 7) * (G / RO) * Math.sin(u);
/** Tužka nakloněná o b směrem d: nejdřív stojí na špičce, pak dosedne i hrana ořezané části. Vrací polohu špičky a osu. */
export const tuzka = (d, b) => { const o = plus(krat(d, Math.sin(b)), NAHORU, Math.cos(b)), n = plus(krat(d, Math.cos(b)), NAHORU, -Math.sin(b)), S = [TUZKA.x, 0, 0]; return { osa: o, spicka: b <= PSI ? S : plus(plus(plus(S, d, RAMENO), o, -TUZKA.hrot), n, -TUZKA.r), opora: b < PSI ? S : plus(S, d, RAMENO) }; };
export const teziTuzky = (d, b) => { const t = tuzka(d, b); return plus(t.spicka, t.osa, T_TUZKA); };
export const zrychleniTuzky = (d, b) => { const r = plus(teziTuzky(d, b), tuzka(d, b).opora, -1); return (G * skalar(r, d)) / (skalar(r, r) + TUZKA.L ** 2 / 12); };
export const SMERY = [-25, 20, -65];

// ── stav všech tří pokusů a jejich pohyb v čase ──
const KROCEK = 1 / 240;
export function pokus() {
	const z = { bod: 0, u: 0, w: 0, t: 9, cary: [0], q: visi[0], p: null, od: null }, n = { u: 0, f: 0, cilU: 0, cilF: 0, al: 0, w: 0, hrana: null, lezi: false };
	const nova = () => ({ t: 9, d: smerem(SMERY[0]) }), r = { misto: 0, miska: { ...nova(), u: 0, w: 0 }, koule: { ...nova(), a: [0, 0, 0], b: [0, 0, 0], q0: KLID }, tuzka: { ...nova(), b: 0, w: 0, bylo: 0 } };
	const usadHrnecek = () => { // bod závěsu je na háčku; prvních 0,45 s ruka hrneček převěšuje
		const q = slozit(osa(KYV_OSA, z.u), visi[z.bod]), p = plus(HAK, otoc(q, BODY[z.bod].p), -1), k = hladce(Math.min(1, z.t / 0.45));
		z.q = z.od && k < 1 ? prechod(z.od.q, q, k) : q; z.p = z.od && k < 1 ? plus(krat(z.od.p, 1 - k), p, k) : p;
	};
	usadHrnecek();
	const visiKlidne = () => z.t >= 0.45 && z.u === 0 && z.w === 0;
	const koule = () => { const k = Math.min(1, r.koule.t / 0.9), e = 1 - (1 - k) ** 2; return plus(krat(r.koule.a, 1 - e), r.koule.b, e); };
	const natoceniKoule = () => { const v = plus(koule(), r.koule.a, -1), s = delka(v); return s < 1e-9 ? r.koule.q0 : slozit(osa(osaNaklonu(krat(v, 1 / s)), s / KOULE.r), r.koule.q0); };
	const api = {
		zaves: z, naklon: n, rovnovaha: r, visiKlidne, vKlidu: () => r.miska.t >= 9 && r.koule.t >= 0.9 && r.tuzka.t >= 9,
		koule: () => plus([KOULE.x, KOULE.r, 0], koule()), natoceniKoule,
		/** Zavěsí hrneček za bod i. cary = které těžnice už jsou nakreslené (když se neudá, zůstanou). */
		zaves_(i, cary) { if (cary) z.cary = cary; z.od = { q: z.q, p: z.p }; z.bod = i; z.u = KYV0; z.w = 0; z.t = 0; usadHrnecek(); },
		smaz() { z.cary = visiKlidne() ? [z.bod] : []; },
		naklon_(u, f = n.cilF) { n.cilU = Math.min(NEJVIC, Math.max(0, u)); n.cilF = f; },
		postav() { Object.assign(n, { al: 0, w: 0, hrana: null, lezi: false }); },
		/** Vychýlí jedno těleso, nebo všechna. odZacatku = koule se nejdřív vrátí doprostřed. */
		vychyl(co, odZacatku, misto = r.misto) {
			r.misto = misto;
			const d = smerem(SMERY[r.misto++ % SMERY.length]);
			for (const k of co ? [co] : ['miska', 'koule', 'tuzka']) {
				const o = r[k]; if (k === 'koule') { const q = odZacatku ? KLID : natoceniKoule(); o.a = odZacatku ? [0, 0, 0] : koule(); o.b = krat(d, KOULE.posun); o.q0 = q; }
				if (k === 'miska') o.u = o.w = 0; if (k === 'tuzka') { o.bylo = o.b; o.dBylo = o.d; o.w = 0; }
				o.d = d; o.t = 0;
			}
		},
		/** Posune čas o dt sekund. Vrací true, dokud se něco hýbe. */
		dal(dt, co) {
			let zije = false; const kolik = Math.max(1, Math.round(dt / KROCEK)), h = dt / kolik;
			for (let i = 0; i < kolik; i++) zije = (co === 'zaves' ? krokZaves(h) : co === 'naklon' ? krokNaklon(h) : krokRovnovaha(h));
			if (co === 'zaves') usadHrnecek();
			return zije;
		},
	};
	function krokZaves(h) {
		if (visiKlidne()) return false;
		z.t += h;
		if (z.t >= 0.45) { z.w += (zrychleniKyvu(z.bod, z.u) - 3.2 * z.w) * h; z.u += z.w * h; if (Math.abs(z.u) < 0.004 && Math.abs(z.w) < 0.03) { z.u = z.w = 0; if (!z.cary.includes(z.bod)) z.cary = [...z.cary, z.bod]; } }
		return true;
	}
	function krokNaklon(h) {
		const k = (a, b, v) => (Math.abs(b - a) <= v * h ? b : a + Math.sign(b - a) * v * h), pred = [n.u, n.f];
		n.u = k(n.u, n.cilU, 30); const df = ((n.cilF - n.f + 540) % 360) - 180; n.f = Math.abs(df) <= 120 * h ? n.cilF : n.f + Math.sign(df) * 120 * h;
		if (n.lezi) return n.u !== pred[0] || n.f !== pred[1];
		if (n.hrana == null) { let nej = 1e-9; HRANY.forEach((d, i) => { const a = zrychleniPadu(d, 0, n.u, n.f); if (a > nej) { nej = a; n.hrana = i; } }); }
		if (n.hrana != null) { n.w += zrychleniPadu(HRANY[n.hrana], n.al, n.u, n.f) * h; n.al += n.w * h; if (n.al <= 0) { n.al = n.w = 0; n.hrana = null; } else if (n.al >= Math.PI / 2) { n.al = Math.PI / 2; n.w = 0; n.lezi = true; } }
		return n.hrana != null || n.u !== pred[0] || n.f !== pred[1];
	}
	function krokRovnovaha(h) {
		let zije = false; const m = r.miska, k = r.koule, t = r.tuzka;
		if (m.t < 9) { zije = true; m.t += h; if (m.t < 0.4) m.u = VYCHYLKA * hladce(m.t / 0.4); else { m.w += (zrychleniMisky(m.u) - 2.2 * m.w) * h; m.u += m.w * h; if (Math.abs(m.u) < 0.01 && Math.abs(m.w) < 0.03) { m.u = m.w = 0; m.t = 9; } } }
		if (k.t < 0.9) { zije = true; k.t += h; }
		if (t.t < 9) { zije = true; t.t += h;
			if (t.bylo && t.t < 0.45) { t.b = t.bylo * (1 - hladce(t.t / 0.45)); } // ruka tužku nejdřív zase postaví
			else { if (t.bylo) { t.bylo = 0; t.b = 0; } if (t.b < 4 * RAD && t.w === 0) { t.b += 14 * RAD * h; } else { t.w += zrychleniTuzky(t.d, t.b) * h; t.b += t.w * h; if (t.b >= Math.PI / 2) { t.b = Math.PI / 2; t.w = 0; t.t = 9; } } } }
		return zije;
	}
	/** Směr, kterým se tužka právě kloní (při stavění zpátky ještě ten starý). */
	api.smerTuzky = () => (r.tuzka.bylo ? r.tuzka.dBylo : r.tuzka.d);
	return api;
}
