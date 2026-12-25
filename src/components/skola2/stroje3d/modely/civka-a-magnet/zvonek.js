// Nastavení „elektromagnet“: cívka s jádrem a elektrický zvonek. Proud teče jen tehdy, když se přerušovač opravdu dotýká.
import { CIVKA } from './fyzika.js';
import { geometrie } from '../../jadro/scena.js';
import * as K from './stavebnice.js';

const TAU = Math.PI * 2, CEP = [1.72, -1.5], VYCHYLKA = 0.165, DOTYK = 0.055; // čep kotvy, největší natočení, natočení, při kterém se kontakt rozpojí (rad)
const PLISEK = 2.05, HROT = CEP[0] + 0.3; // výška plíšku nad čepem, špička přerušovače
export const natoceni = (f) => VYCHYLKA * Math.sin(Math.PI * f) ** 2;
export const sepnuto = (u) => u < DOTYK;
/** Kolik čar kreslit: víc závitů, větší proud a jádro = silnější pole. */
export const uroven = ({ zavity, proudu, jadro }) => (jadro ? [4, 6, 8] : [1, 2, 3])[Math.log2((zavity / 6) * proudu)];
const RAMCE = { magnet: [[-3.55, -2.7, -1], [2.6, 2.25, 1]], zvonek: [[-2.75, -2.7, -0.8], [2.8, 3.25, 0.8]] };

export function elektromagnet(model) {
	const st = { pohled: 'magnet', jadro: true, zavity: 6, proudu: 1, obraceny: false }, p = { ctx: null, u: 0, j: 1, otoc: 0, posun: 0, I: 0, stisk: 0 };
	let jadro, kotva, kladivko, plisek, bat, knoflik, vin = {}, dratM, dratZ, cary, tvary = {}, poly, sipky = {}, jenZvonek = [];

	function postav(n) {
		const civka = n.skupina('civka'), med = n.material('civka', K.BARVY.med, { kov: 0.45, drsnost: 0.38 });
		for (const N of [6, 12]) { const t = K.vinuti(N, 1, Math.PI, 0.055); vin[N] = n.pridej('civka', K.slouc([t.zadni, t.predni]), med, { v: civka }); }
		n.rotacni('civka', K.profilValce, n.material('civka', K.BARVY.plast, { kov: 0, drsnost: 0.6 }), { v: civka });
		jadro = n.skupina('jadro'); n.pridej('jadro', K.valec(0.5, 0.5, 2.5, { p: [0.05, 0, 0], r: [0, 0, Math.PI / 2] }, 40), n.material('jadro', '#9aa3ab', { kov: 0.7, drsnost: 0.35 }), { v: jadro });
		const b = n.skupina('baterie'); b.position.set(-0.1, -2.3, 0); bat = n.skupina('baterie', { v: b }); K.baterie(n, 'baterie', bat);
		const tl = n.skupina('tlacitko'); tl.position.set(-1.95, -2.3, 0); n.pridej('tlacitko', K.slouc([K.kvadr(0.75, 0.22, 0.6)]), n.material('tlacitko', '#f1f3f5', { kov: 0, drsnost: 0.6 }), { v: tl });
		knoflik = n.skupina('tlacitko', { v: tl }); n.pridej('tlacitko', K.valec(0.2, 0.2, 0.24, { p: [0, 0.2, 0] }), n.material('tlacitko', '#f0564a', { kov: 0, drsnost: 0.45 }), { v: knoflik });
		kotva = n.skupina('kotva'); kotva.position.set(...CEP, 0);
		const ocel = n.material('kotva', '#74c0fc', { kov: 0.35, drsnost: 0.4 });
		n.pridej('kotva', K.slouc([K.kvadr(0.14, 2.35, 0.5, { p: [0, 1.17, 0] }), K.valec(0.11, 0.11, 0.62, { r: [Math.PI / 2, 0, 0] })]), ocel, { v: kotva });
		plisek = n.skupina('kotva', { v: kotva }); plisek.position.set(0.07, 1.2, 0); n.pridej('kotva', K.kvadr(0.035, 0.95, 0.26, { p: [0.02, 0.475, 0] }), n.material('kotva', '#e8c468', { kov: 0.6, drsnost: 0.35 }), { v: plisek });
		kladivko = n.skupina('kladivko'); kladivko.position.set(...CEP, 0);
		n.pridej('kladivko', K.slouc([K.valec(0.045, 0.045, 1.55, { p: [0, 3.12, 0] }), K.koule(0.2, { p: [0, 3.9, 0] })]), n.material('kladivko', '#9775fa', { kov: 0.3, drsnost: 0.4 }), { v: kladivko });
		// miska zvonku se dotkne kladívka právě při největší výchylce
		const X = CEP[0] - 3.9 * Math.sin(VYCHYLKA) - 0.2, y = CEP[1] + 3.9 * Math.cos(VYCHYLKA), R = 0.85, zv = n.skupina('zvonek'); zv.position.set(X - R, y, 0); zv.rotation.y = -Math.PI / 2;
		const obl = (r, k = 14) => Array.from({ length: k + 1 }, (_, i) => { const a = (i / k) * (Math.PI / 2); return [0.55 * r * Math.cos(a), r * Math.sin(a)]; });
		n.rotacni('zvonek', [...obl(R), ...obl(R - 0.06).reverse()], n.material('zvonek', '#e3b341', { kov: 0.75, drsnost: 0.25, oboustranny: true }), { v: zv });
		n.pridej('zvonek', K.valec(0.09, 0.09, 0.14, { p: [0.5, 0, 0], r: [0, 0, -Math.PI / 2] }), n.material('zvonek', '#868e96', { kov: 0.6, drsnost: 0.4 }), { v: zv });
		const pr = n.skupina('prerusovac'), yP = CEP[1] + PLISEK; n.pridej('prerusovac', K.slouc([K.hrot([HROT + 0.11, yP, 0], [-1, 0, 0], 0.08, 0.22), K.valec(0.08, 0.08, 0.3, { p: [HROT + 0.36, yP, 0], r: [0, 0, Math.PI / 2] }), K.kvadr(0.26, 0.42, 0.42, { p: [HROT + 0.6, yP, 0] })]), n.material('prerusovac', '#51a866', { kov: 0.4, drsnost: 0.4 }), { v: pr });
		jenZvonek = [kotva, kladivko, zv, pr];

		// rozvod: + baterie (vlevo) → tlačítko → cívka zleva doprava → zpět do −; u zvonku ještě přes kotvu a přerušovač
		const L = [[-0.95, -2.3, 0], [-1.6, -2.3, 0]], L2 = [[-2.3, -2.3, 0], [-2.6, -2.3, 0], [-2.6, -1.25, 0], [-0.8, -1.25, 0], [-0.8, -CIVKA.polomer, 0]].map((q) => [...q]);
		const M = [[0.8, -CIVKA.polomer, 0], [0.8, -1.25, 0], [1.15, -1.25, 0], [1.15, -2.3, 0], [0.75, -2.3, 0]], Z1 = [[0.8, -CIVKA.polomer, 0], [0.8, -1.5, 0], [CEP[0] - 0.1, -1.5, 0]], Z2 = [[HROT + 0.6, yP - 0.2, 0], [HROT + 0.6, -2.3, 0], [0.75, -2.3, 0]];
		const [a, c, m, z1, z2] = [L, L2, M, Z1, Z2].map((q) => K.zaobli(q, 0.16));
		dratM = K.dratEfekt(n); dratM.userData.nastav([a, c, m]); dratZ = K.dratEfekt(n); dratZ.userData.nastav([a, c, z1, z2]);
		for (const N of [6, 12]) {
			const sr = Array.from({ length: 40 * N + 1 }, (_, i) => K.sroubovice(N, 1, Math.PI, i / (40 * N)));
			const zac = [...a, ...c, ...sr];
			sipky['magnet' + N] = K.sipkyProudu(n, 24 + N); sipky['magnet' + N].userData.cesta([...zac, ...m, a[0]]);
			sipky['zvonek' + N] = K.sipkyProudu(n, 28 + N); sipky['zvonek' + N].userData.cesta([...zac, ...z1, [CEP[0], CEP[1], 0.27], [CEP[0], yP, 0.27], [HROT, yP, 0], ...z2, a[0]]);
		}
		cary = K.polozkaCar(n, K.plochaCar([])); poly = K.tabulkyPolu(n);
		return obnov;
	}
	let urovenTed = -1;
	function kresli(s, zv) {
		kotva.rotation.z = kladivko.rotation.z = p.u; jadro.position.x = -2.3 * (1 - p.j); knoflik.position.y = -0.09 * p.stisk; bat.rotation.y = Math.PI - p.otoc; // + vlevo
		// pružný plíšek se opírá o hrot přerušovače, dokud kotva neujde víc než DOTYK
		const mistoHrotu = Math.cos(p.u) * (HROT - CEP[0]) + Math.sin(p.u) * PLISEK, kam = Math.min(mistoHrotu, Math.cos(DOTYK) * (HROT - CEP[0]) + Math.sin(DOTYK) * PLISEK);
		plisek.rotation.z = -Math.atan2(kam - 0.07 - 0.0375, PLISEK - 1.2);
		for (const N of [6, 12]) K.ukaz(vin[N], N === st.zavity);
		const slozeny = s.rozlozeni < 0.02; for (const g of jenZvonek) K.ukaz(g, zv || s.rozlozeni > 0.001 || s.rozlozeniCil > 0);
		dratM.visible = slozeny && !zv; dratZ.visible = slozeny && zv;
		const tece = p.I !== 0 && slozeny; cary.visible = tece && s.proud; poly.N.visible = poly.S.visible = tece;
		const h = Math.round(uroven({ ...st, jadro: p.j > 0.95 })); if (tece && h !== urovenTed) { urovenTed = h; cary.userData.nastav(tvary[h] ??= K.plochaCar(K.caryCivky(h), { rovin: 4, posun: 0.5, sila: 0.012 + 0.001 * h })); }
		cary.rotation.y = p.I < 0 ? Math.PI : 0; poly.N.position.set(1.12 * p.I, 1.28, 0); poly.S.position.set(-1.12 * p.I, 1.28, 0); // pravotočivé vinutí, proud zleva doprava → N vpravo
		for (const [k, m] of Object.entries(sipky)) { m.visible = tece && k === (zv ? 'zvonek' : 'magnet') + st.zavity; if (m.visible) m.userData.krok(p.posun, p.I); }
	}
	function obnov(s) {
		if (!p.ctx) { p.u = natoceni(s.faze); kresli({ ...s, proud: false }, true); p.u = 0; return false; }
		const dt = s.dt ?? 0, k = model.kroky[s.krok], hned = s.omezeny, zv = st.pohled === 'zvonek', f = hned && k?.klid && !s.bezi ? k.klid : s.faze; let dal = false;
		if (zv && !st.jadro) st.jadro = true;
		if (k?.vklad && !s.bezi) p.j = Math.min(1, f / 0.5) ** 2 * (3 - 2 * Math.min(1, f / 0.5)); // krok: jádro zajede do cívky
		else { const c = st.jadro ? 1 : 0; if (hned) p.j = c; else if (p.j !== c) { p.j = c > p.j ? Math.min(1, p.j + dt / 0.8) : Math.max(0, p.j - dt / 0.8); dal = true; } }
		const cil = st.obraceny ? Math.PI : 0; if (hned) p.otoc = cil; if (p.otoc !== cil) { const d = cil - p.otoc, o = (dt * Math.PI) / 0.5; p.otoc = Math.abs(d) <= o ? cil : p.otoc + Math.sign(d) * o; dal = true; }
		const krokZv = zv && !!k?.faze && !s.bezi, stisk = s.rozlozeniCil === 0 && (s.bezi || krokZv || (hned && !!k?.proud));
		p.stisk = stisk ? 1 : 0;
		if (zv && (s.bezi || krokZv || (hned && stisk))) p.u = natoceni(hned && k?.proud && !s.bezi ? 0 : f);
		else { if (p.u) { p.u = Math.max(0, p.u - dt * 0.35); dal = true; } if (!krokZv) s.cykly = k?.faze ? s.cykly : 0; } // po uvolnění tlačítka se kotva vrátí
		p.I = stisk && p.otoc === cil && (!zv || sepnuto(p.u)) ? (st.obraceny ? -1 : 1) : 0;
		if (p.I && !hned) { p.posun += dt * 0.03 * st.proudu * p.I; if (s.bezi) dal = true; }
		kresli(s, zv);
		return dal;
	}
	function zmenVolbu(co, h) { if (co === 'pohled' && h !== st.pohled && p.ctx) { p.ctx.scena.stav.cykly = 0; p.u = 0; K.ramec(p.ctx.scena, RAMCE[h]); } if (co === 'jadro' && !h && st.pohled !== 'magnet') { st.pohled = 'magnet'; K.ramec(p.ctx.scena, RAMCE.magnet); } st[co] = h; if (st.pohled === 'zvonek') st.jadro = true; p.ctx?.scena.budik(); }
	function pripoj(ctx) {
		p.ctx = ctx; const { koren, scena } = ctx, s = scena.stav, srovnej = voleb(koren), puv = { krok: scena.krok, chod: scena.chod, vyber: scena.vyber, rozloz: scena.rozloz }; K.ramec(scena, RAMCE[st.pohled]);
		scena.krok = (i) => { const k = model.kroky[i]; for (const [a, b] of Object.entries(k.nastav)) zmenVolbu(a, b); srovnej(); K.ramec(scena, RAMCE[st.pohled]); s.cykly = k.faze?.[0] ?? 0; puv.krok(i); };
		scena.chod = (b) => { if (b && s.krok >= 0) s.cykly = 0; puv.chod(b); };
		scena.rozloz = (t) => { if (t > 0) { puv.chod(false); s.vykon = 0; s.cykly = 0; p.u = 0; } K.ramec(scena, t > 0 ? null : RAMCE[st.pohled]); puv.rozloz(t); };
		scena.vyber = (id) => { if (['kotva', 'kladivko', 'zvonek', 'prerusovac'].includes(id) && st.pohled !== 'zvonek' && s.rozlozeni < 0.02) { zmenVolbu('pohled', 'zvonek'); srovnej(); } puv.vyber(id); };
		return {};
	}
	let voleb = () => () => {};
	model.rychlost = 0.45;
	return { postav, pripoj, st, p, voleb: (f) => { voleb = (koren) => f(koren, st, zmenVolbu); } };
}
