// Nastavení „magnet“, „magnet-6“ a „vodic-civka“: magnetka se natáčí podle spočteného pole.
import { Vector3, Quaternion, Matrix4, Plane, Mesh, Group } from 'three';
import { MAGNET, CIVKA, pole, cara, silaMagnetu } from './fyzika.js';
import { geometrie } from '../../jadro/scena.js';
import * as K from './stavebnice.js';

const RAMCE = { magnet: [[-2.75, -1.6, -1.6], [2.75, 1.6, 1.9]], zeme: [[-2.85, -2.3, -1.5], [2.85, 2.6, 1.5]], dva: [[-2.8, -1.3, -1.2], [3.7, 1.3, 1.2]], vodic: [[-1.6, -1.6, -1.3], [2.95, 1.75, 1.7]], civka: [[-2.5, -2.1, -1.3], [2.6, 1.55, 1.5]] };
const TAU = Math.PI * 2, mez = (x, a, b) => Math.min(b, Math.max(a, x)), ZEME = 1.72;
const dojdi = (a, b, dt, t) => (Math.abs(b - a) < 1e-3 ? b : a + (b - a) * (1 - Math.exp(-dt / t)));

/** Společné: magnetka na místě `kde`, natočená podle funkce pole(bod) → Vector3; osa otáčení `osa`. */
function magnetkaNaMiste(n) {
	const g = n.skupina('magnetka'), strelka = K.magnetka(n, 'magnetka', g), m = new Matrix4(), q = new Quaternion(), x = new Vector3(), z = new Vector3();
	const hotovo = new Quaternion();
	return {
		g, strelka,
		/** vrací true, dokud se střelka natáčí */
		nastav(kde, B, osa, dt, hned) {
			g.position.copy(kde);
			g.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), osa);
			x.copy(B).addScaledVector(osa, -B.dot(osa)); if (x.lengthSq() < 1e-12) return false; x.normalize(); z.crossVectors(x, osa);
			q.setFromRotationMatrix(m.makeBasis(x, osa, z)); hotovo.copy(g.quaternion).invert().multiply(q); // natočení střelky v soustavě podložky
			const u = strelka.quaternion.angleTo(hotovo);
			if (hned || u < 0.004) { strelka.quaternion.copy(hotovo); return false; }
			strelka.quaternion.slerp(hotovo, 1 - Math.exp(-dt / 0.14)); return true;
		},
	};
}
/** Pole osově souměrných zdrojů v bodě, soustava zdroje: osa x otočená kvaternionem. */
function poleVBode(zdroje, bod, q) {
	const b = bod.clone().applyQuaternion(q.clone().invert()), r = Math.hypot(b.y, b.z), [bx, br] = pole(zdroje, b.x, r);
	return new Vector3(bx, r ? (br * b.y) / r : 0, r ? (br * b.z) / r : 0).applyQuaternion(q);
}
/** Místo mimo obdélník kolem tělesa a uvnitř záběru. */
function mimo(b, a, c, X, Z) {
	b.x = mez(b.x, -X, X); b.z = mez(b.z, -Z, Z);
	if (Math.abs(b.x) < a && Math.abs(b.z) < c) { if (a - Math.abs(b.x) < c - Math.abs(b.z)) b.x = b.x < 0 ? -a : a; else b.z = b.z < 0 ? -c : c; }
	return b;
}

// ── tyčový magnet, Země, dva magnety ─────────────────────────────────────
export function magnety(model) {
	const st = { pohled: 'magnet', souhlas: false }, dva = model.nastaveni === 'magnet-6';
	const p = { ctx: null, kde: null, natoc: 0, x2: 0, u2: 0, volny: false, tahne: false, dvaT: 0 };
	const X1 = -1.55, DOTYK = 2 * MAGNET.pul, KAM = { pritah: 1.25, odpud: 0.3, konec: 1.6 }; // mezery mezi magnety na začátku a dosah síly
	let mag, mag2, strelka, cary, cary2, zeme, popN;
	const q0 = new Quaternion(), qZ = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), -Math.PI / 2 + (11 * Math.PI) / 180), q = new Quaternion();

	let barvy;
	function postav(n) {
		barvy = K.staleBarvy(n.material); n = { ...n, material: barvy.m };
		mag = n.skupina('magnet'); K.tycovyMagnet(n, 'magnet', mag);
		strelka = magnetkaNaMiste(n);
		const L = MAGNET.pul - 0.02, uvnitr = ([x, r]) => Math.abs(x) < L && r < 0.45;
		cary = K.polozkaCar(n, K.plochaCar(K.carySamotnehoMagnetu([0.72, 1.15, 1.7]), { rovin: 6, posun: 0.5, uvnitr }));
		if (dva) { mag2 = n.skupina('magnet2'); K.tycovyMagnet(n, 'magnet2', mag2); cary2 = K.polozkaCar(n, K.plochaCar([])); } else {
			zeme = n.skupina('zeme'); zeme.rotation.z = Math.PI / 2;
			const obl = (r, a, b, k = 40) => Array.from({ length: k + 1 }, (_, i) => { const u = a + ((b - a) * i) / k; return [r * Math.cos(u), r * Math.sin(u)]; });
			// zeměkoule s výřezem k divákovi, aby byl vidět pomyslný magnet uvnitř; úhel PI/2 = k divákovi
			const od = Math.PI / 2 + 0.78, k = Math.PI / 2 - 0.78 + TAU, mo = n.material('zeme', '#74b9e6', { kov: 0, drsnost: 0.75, oboustranny: true });
			n.rotacni('zeme', [...obl(ZEME, 0, Math.PI), ...obl(ZEME - 0.13, Math.PI, 0)], mo, { v: zeme, od, do: k, dilku: 72 });
			const sit = [], R = ZEME + 0.006, na = (x, u) => { const r = Math.sqrt(Math.max(0, R * R - x * x)); return [x, r * Math.cos(u), r * Math.sin(u)]; };
			for (const x of [-0.95, 0, 0.95]) sit.push(K.trubka(Array.from({ length: 49 }, (_, i) => na(x, od + ((k - od) * i) / 48)), 0.012, 5));
			for (let i = 0; i <= 6; i++) sit.push(K.trubka(Array.from({ length: 33 }, (_, j) => na(R * Math.cos(0.06 + ((Math.PI - 0.12) * j) / 32), od + ((k - od) * i) / 6)), 0.012, 5));
			n.pridej('zeme', K.slouc(sit), n.material('zeme', '#e7f5ff', { kov: 0, drsnost: 0.7 }), { v: zeme });
			n.pridej('zeme', K.slouc([1, -1].map((s) => K.valec(0.03, 0.03, 0.5, { p: [s * (ZEME + 0.1), 0, 0], r: [0, 0, Math.PI / 2] }))), n.material('zeme', '#495057', { kov: 0.4, drsnost: 0.5 }), { v: zeme });
			popN = K.polozkaCar(n, K.plochaCar(K.carySamotnehoMagnetu([2.25, 2.75], [4.4, 3.2]), { rovin: 6, posun: 0.5, uvnitr: ([x, r]) => Math.hypot(x, r) < ZEME }));
			n.popisek('severní zeměpisný pól', [0, ZEME + 0.55, 0], '#2b2a26', (s) => st.pohled === 'zeme' && !!p.ctx); n.popisek('jižní zeměpisný pól', [0, -ZEME - 0.2, 0], '#2b2a26', (s) => st.pohled === 'zeme' && !!p.ctx);
		}
		return obnov;
	}
	const draha = (f, z) => { const a = Math.PI / 2 + TAU * f; return z ? new Vector3(2.35 * Math.cos(-a + Math.PI), 2.35 * Math.sin(-a + Math.PI), 0) : new Vector3(2.3 * Math.cos(a), 0, 1.5 * Math.sin(a)); };
	const osaP = () => (st.pohled === 'zeme' ? new Vector3(0, 0, 1) : new Vector3(0, 1, 0));

	let caryKlic = '';
	function kresliDva(s, vid) {
		mag.position.x = X1; mag2.position.x = p.x2; mag2.rotation.y = p.u2;
		cary2.visible = vid && s.proud;
		const c = Math.cos(p.u2), klic = Math.abs(c) < 0.99 ? 'nic' : `${p.x2.toFixed(2)}${c > 0}`;
		if (cary2.visible && klic !== caryKlic) { // čáry obou magnetů dohromady, znovu spočtené pro každou polohu
			caryKlic = klic; let v = [];
			if (klic !== 'nic') { const zdr = [K.zdrojMagnet(X1, 1), K.zdrojMagnet(p.x2, Math.sign(c))], m = { krok: 0.1, meze: [4.6, 2.3], delka: 90 }; for (const r of [0.75, 1.25]) v.push(cara(zdr, X1, r, m).body, cara(zdr, p.x2, r, m).body); const g = p.x2 - X1 - DOTYK; if (c > 0 && g > 0.15) for (const r of [0.12, 0.3]) v.push(cara(zdr, (X1 + p.x2) / 2, r, m).body); }
			cary2.userData.nastav(K.plochaCar(v, { rovin: 6, posun: 0.5, uvnitr: ([x, r]) => r < 0.45 && (Math.abs(x - X1) < 1.18 || Math.abs(x - p.x2) < 1.18) }));
		}
	}
	function obnov(s) {
		if (!p.ctx) { p.x2 = X1 + DOTYK + KAM.pritah; const z = !dva && s.faze >= 0.5; q.copy(z ? qZ : q0); mag.quaternion.copy(q); mag.position.x = dva && s.faze >= 0.5 ? X1 : 0; if (dva) mag2.position.x = p.x2; strelka.g.position.copy(draha(s.faze, z)); return false; }
		barvy.obnov();
		const dt = s.dt ?? 0, z = st.pohled === 'zeme', d2 = st.pohled === 'dva', hned = s.omezeny; let dal = false;
		K.ukaz(strelka.g, !d2); if (zeme) K.ukaz(zeme, z); if (mag2) K.ukaz(mag2, d2);
		p.natoc = hned ? +z : dojdi(p.natoc, +z, dt, 0.18); if (p.natoc !== +z) dal = true;
		q.slerpQuaternions(q0, qZ, p.natoc); mag.quaternion.copy(q); cary.quaternion.copy(q); mag.position.x = 0;
		if (p.skryte > 0) { p.skryte -= dt; dal = true; } // krok „Indukční čáry“: čáry se znovu objeví, i když už vidět byly
		cary.visible = s.proud && !z && !d2 && !(p.skryte > 0); if (popN) { popN.quaternion.copy(q); popN.visible = s.proud && z; }
		if (d2) {
			const cil = st.souhlas ? Math.PI : 0;
			if (p.u2 !== cil) { // otočit jde jen v mezeře
				const kam = X1 + DOTYK + 0.15; if (hned) p.u2 = cil; else if (p.x2 < kam) p.x2 = Math.min(kam, p.x2 + 2 * dt); else { const e = cil - p.u2, o = (dt * Math.PI) / 0.5; p.u2 = Math.abs(e) <= o ? cil : p.u2 + Math.sign(e) * o; } dal = true;
			} else if (p.volny && !p.tahne) { // tlumený pohyb: rychlost úměrná síle, daleko ji zastaví tření
				const g = p.x2 - X1 - DOTYK, F = silaMagnetu(Math.max(0, g));
				if (hned) p.x2 = X1 + DOTYK + (st.souhlas ? KAM.konec : 0); else if (st.souhlas ? g < KAM.konec : g > 0 && g < KAM.konec) { p.x2 += (st.souhlas ? 1 : -1) * Math.min(1.5 * F, 6) * dt; if (p.x2 < X1 + DOTYK) p.x2 = X1 + DOTYK; dal = true; } else p.volny = false;
			}
			kresliDva(s, true);
			return dal;
		}
		if (cary2) cary2.visible = false;
		const cil = p.ruka ?? draha(s.faze, z);
		if (!p.kde || hned) p.kde = cil.clone(); else if (s.bezi && !p.dojezd) p.kde.copy(cil); else { p.kde.lerp(cil, 1 - Math.exp(-dt / 0.08)); if (p.kde.distanceTo(cil) < 0.01) { p.kde.copy(cil); p.dojezd = false; } else dal = true; }
		const B = poleVBode([K.zdrojMagnet()], p.kde, q);
		return strelka.nastav(p.kde, B, osaP(), dt, hned) || dal;
	}
	const spustDva = () => { p.x2 = X1 + DOTYK + (st.souhlas ? KAM.odpud : KAM.pritah); p.u2 = st.souhlas ? Math.PI : 0; p.volny = true; };
	function zmenVolbu(co, h) {
		if (co === 'souhlas' && st.pohled !== 'dva') st.pohled = 'dva';
		if (co === 'souhlas' && p.ctx) K.ramec(p.ctx.scena, RAMCE.dva);
		if (co === 'pohled' && st.pohled !== h) { p.ruka = null; if (p.ctx) K.ramec(p.ctx.scena, RAMCE[h]); p.dojezd = true; if (h === 'dva') { p.x2 ||= X1 + DOTYK + KAM.pritah; spustDva(); } }
		st[co] = h; if (co === 'souhlas') { if (p.x2 - X1 - DOTYK > KAM.konec - 0.05) p.x2 = X1 + DOTYK + KAM.pritah; p.volny = true; } p.ctx?.scena.budik();
	}
	function pripoj(ctx) {
		p.ctx = ctx; const { koren, scena } = ctx, s = scena.stav, srovnej = voleb(koren), puv = { krok: scena.krok, chod: scena.chod, vyber: scena.vyber }; K.ramec(scena, RAMCE[st.pohled]);
		scena.krok = (i) => { const k = model.kroky[i]; for (const [a, b] of Object.entries(k.nastav)) zmenVolbu(a, b); p.ruka = null; p.dojezd = true; p.skryte = k.objev && s.proud && !s.omezeny ? 0.4 : 0; if (k.cary != null) s.proud = k.cary; if (k.pust) spustDva(); srovnej(); s.cykly = 0; puv.krok(i); };
		scena.chod = (b) => { if (b) { p.ruka = null; p.dojezd = true; if (st.pohled === 'dva') { zmenVolbu('pohled', 'magnet'); srovnej(); } } puv.chod(b); };
		scena.vyber = (id) => { const h = { zeme: 'zeme', magnet2: 'dva', magnetka: st.pohled === 'dva' ? 'magnet' : null }[id]; if (h && st.pohled !== h) { zmenVolbu('pohled', h); srovnej(); } puv.vyber(id); };
		let od = new Vector3();
		const zacni = () => { puv.chod(false); s.vykon = 0; if (s.krok >= 0) puv.vyber(null); ctx.karta(); };
		return {
			magnetka: { rovina: () => new Plane(osaP(), 0), zacni: (b) => { zacni(); od = p.kde.clone().sub(b); p.ruka = p.kde.clone(); p.dojezd = true; },
				tahni: (b) => { const c = b.clone().add(od); if (st.pohled === 'zeme') { c.z = 0; const r = c.length() || 1; c.multiplyScalar(mez(r, ZEME + 0.6, 2.9) / r); } else { c.y = 0; mimo(c, 1.72, 0.88, 2.7, 1.9); } p.ruka = c; p.dojezd = true; } },
			magnet2: { smi: () => p.u2 === (st.souhlas ? Math.PI : 0), zacni: (b) => { zacni(); od.set(p.x2 - b.x, 0, 0); p.tahne = true; }, tahni: (b) => { p.x2 = mez(b.x + od.x, X1 + DOTYK + (st.souhlas ? 0.02 : 0), X1 + DOTYK + 2); }, pust: () => { p.tahne = false; p.volny = true; } },
		};
	}
	let voleb = () => () => {};
	model.rychlost = 0.12;
	return { postav, pripoj, st, p, voleb: (f) => { voleb = (koren) => f(koren, st, zmenVolbu); } };
}

// ── vodič a cívka s proudem ──────────────────────────────────────────────
const SEVER = new Vector3(0, 0, -0.22); // slabé pole Země: sever je vzadu
export const poleVodice = (bod, I) => { const r2 = bod.x ** 2 + bod.z ** 2; return new Vector3(bod.z, 0, -bod.x).multiplyScalar(I / r2); }; // proud nahoru (+y): B = I·ŷ×r/r²
export function vodicCivka(model) {
	const st = { pohled: 'vodic', obraceny: false }, p = { ctx: null, kde: null, ruka: null, otoc: 0, posun: 0, I: 0 }, ZAV = 6, Y = 1.55;
	const KDE = { vodic: new Vector3(-0.15, 0, 1.3), civka: new Vector3(1.95, 0, 0.95) };
	const q0 = new Quaternion(), norma = 1.4 / Math.hypot(...pole([K.zdrojCivka], 1.95, 0.95));
	let vodic, civka, zdroj, strelka, kruhy, caryC, sipky = {}, poly;

	let barvy;
	function postav(n) {
		const puvMat = n.material; barvy = K.staleBarvy(puvMat); n = { ...n, material: (id, ...a) => (id === 'magnetka' || id === 'zdroj' ? barvy.m(id, ...a) : puvMat(id, ...a)) };
		const a = Y, X = 2.55;
		vodic = n.skupina('vodic'); const med = n.material('vodic', K.BARVY.med, { kov: 0.45, drsnost: 0.38 });
		const smycka = K.zaobli([[X, -0.88, 0], [X, -a, 0], [0, -a, 0], [0, a, 0], [X, a, 0], [X, 0.9, 0]], 0.2); // od svorky dole vodičem nahoru k horní svorce
		n.pridej('vodic', K.trubka(smycka, 0.055, 9), med, { v: vodic }); n.tukaci('vodic', geometrie(K.valec(0.16, 0.16, 2 * a, {}, 10)), { v: vodic });
		civka = n.skupina('civka'); const med2 = n.material('civka', K.BARVY.med, { kov: 0.45, drsnost: 0.38 }), t = K.vinuti(ZAV, 1, Math.PI, 0.055);
		const D = -1.72, L = [[-0.8, -CIVKA.polomer, 0], [-1.1, D, 0], [-0.82, D, 0]], P = [[0.88, D, 0], [1.1, D, 0], [0.8, -CIVKA.polomer, 0]];
		n.pridej('civka', K.slouc([t.zadni, t.predni, K.trubka(K.zaobli(L, 0.1), 0.055, 9), K.trubka(K.zaobli(P, 0.1), 0.055, 9)]), med2, { v: civka });
		n.rotacni('civka', K.profilValce, n.material('civka', K.BARVY.plast, { kov: 0, drsnost: 0.6 }), { v: civka });
		zdroj = n.skupina('zdroj'); zdroj.userData.uvnitr = n.skupina('zdroj', { v: zdroj }); K.baterie(n, 'zdroj', zdroj.userData.uvnitr);
		strelka = magnetkaNaMiste(n);
		// kružnice kolem svislé části vodiče; proud nahoru = vpředu míří doprava
		const kr = []; for (const y of [-0.85, 0, 0.85]) for (const r of [0.5, 0.95, 1.3]) { const b = Array.from({ length: 49 }, (_, i) => [r * Math.sin((TAU * i) / 48), y, r * Math.cos((TAU * i) / 48)]); kr.push(K.trubka(b, 0.016, 5)); for (const i of [4, 28]) kr.push(K.hrot(b[i], [b[i + 1][0] - b[i - 1][0], 0, b[i + 1][2] - b[i - 1][2]], 0.07, 0.2)); }
		kruhy = K.polozkaCar(n, K.slouc(kr)); caryC = K.polozkaCar(n, K.plochaCar(K.caryCivky(3), { rovin: 6, posun: 0.5 })); poly = K.tabulkyPolu(n);
		sipky = { vodic: K.sipkyProudu(n, 12), civka: K.sipkyProudu(n, 30) };
		sipky.vodic.userData.cesta([...smycka, smycka[0]]);
		const sr = Array.from({ length: 48 * ZAV + 1 }, (_, i) => K.sroubovice(ZAV, 1, Math.PI, i / (48 * ZAV), CIVKA.polomer)); sipky.civka.userData.cesta([...K.zaobli(L, 0.1).reverse(), ...sr, ...K.zaobli(P, 0.1).reverse(), [-0.82, D, 0]]);
		return obnov;
	}
	function rozmisti(c) { // zdroj: u vodiče svisle vpravo (+ dole), u cívky vodorovně dole (+ vpravo)
		zdroj.position.set(c ? 0 : 2.55, c ? -1.72 : 0, 0); zdroj.rotation.z = c ? 0 : -Math.PI / 2;
	}
	function obnov(s) {
		if (!p.ctx) { const c = s.faze >= 0.5; rozmisti(c); strelka.g.position.copy(KDE[c ? 'civka' : 'vodic']); return false; }
		barvy.obnov();
		const dt = s.dt ?? 0, c = st.pohled === 'civka', hned = s.omezeny, k = model.kroky[s.krok]; let dal = false;
		K.ukaz(vodic, !c); K.ukaz(civka, c); rozmisti(c);
		const cil = st.obraceny ? Math.PI : 0; if (hned) p.otoc = cil; if (p.otoc !== cil) { const d = cil - p.otoc, o = (dt * Math.PI) / 0.5; p.otoc = Math.abs(d) <= o ? cil : p.otoc + Math.sign(d) * o; dal = true; }
		zdroj.userData.uvnitr.rotation.y = p.otoc;
		const zap = s.bezi || (hned && !!k?.proud), smer = st.obraceny ? -1 : 1; // smer +1: vodičem nahoru; cívkou zprava doleva
		p.I = zap && p.otoc === cil ? smer : 0; // při otáčení zdroje je obvod rozpojený
		kruhy.visible = s.proud && !c && p.I !== 0; caryC.visible = s.proud && c && p.I !== 0;
		kruhy.rotation.x = p.I < 0 ? Math.PI : 0; caryC.rotation.y = p.I > 0 ? Math.PI : 0; // pravotočivé vinutí, proud zprava doleva → pole uvnitř míří doleva
		poly.N.visible = poly.S.visible = c && p.I !== 0; poly.N.position.set(-1.3 * p.I, 1.25, 0); poly.S.position.set(1.3 * p.I, 1.25, 0);
		if (p.I && !hned) p.posun += dt * 0.09 * p.I;
		for (const j of ['vodic', 'civka']) { sipky[j].visible = p.I !== 0 && (j === 'civka') === c; if (sipky[j].visible) { const o = j === 'civka' ? -1 : 1; sipky[j].userData.krok(p.posun * o * (c ? 0.35 : 1), p.I * o); } }
		const kam = p.ruka ?? KDE[st.pohled];
		if (!p.kde || hned) p.kde = kam.clone(); else if (p.kde.distanceTo(kam) > 0.005) { p.kde.lerp(kam, 1 - Math.exp(-dt / 0.08)); dal = true; } else p.kde.copy(kam);
		const B = SEVER.clone(); if (p.I) B.add(c ? poleVBode([K.zdrojCivka], p.kde, q0).multiplyScalar(-p.I * norma) : poleVodice(p.kde, p.I));
		if (p.kyv != null && !p.I && !hned) { // krok „Bez proudu“: vychýlená střelka se rozkývá a ustálí k severu
			p.kyv += dt; const a = 1.4 * Math.exp(-p.kyv / 0.45) * Math.cos((TAU * p.kyv) / 0.9); if (p.kyv > 2.2) p.kyv = null;
			strelka.nastav(p.kde, B.applyAxisAngle(new Vector3(0, 1, 0), p.kyv == null ? 0 : a), new Vector3(0, 1, 0), dt, true); return true;
		}
		return strelka.nastav(p.kde, B, new Vector3(0, 1, 0), dt, hned) || dal || (p.I !== 0 && !hned);
	}
	function zmenVolbu(co, h) { if (co === 'pohled' && st.pohled !== h) { p.ruka = null; if (p.ctx) K.ramec(p.ctx.scena, RAMCE[h]); } st[co] = h; p.ctx?.scena.budik(); }
	function pripoj(ctx) {
		p.ctx = ctx; const { koren, scena } = ctx, s = scena.stav, srovnej = voleb(koren), puv = { krok: scena.krok, vyber: scena.vyber }; K.ramec(scena, RAMCE[st.pohled]);
		scena.krok = (i) => { for (const [a, b] of Object.entries(model.kroky[i].nastav)) zmenVolbu(a, b); p.ruka = null; p.kyv = model.kroky[i].kyvni && !s.omezeny ? 0 : null; srovnej(); puv.krok(i); };
		scena.vyber = (id) => { if ((id === 'vodic' || id === 'civka') && st.pohled !== id) { zmenVolbu('pohled', id); srovnej(); } puv.vyber(id); };
		let od = new Vector3();
		return { magnetka: { rovina: () => new Plane(new Vector3(0, 1, 0), 0), zacni: (b) => { od = p.kde.clone().sub(b); p.ruka = p.kde.clone(); },
			tahni: (b) => { const c = b.clone().add(od); c.y = 0; if (st.pohled === 'civka') mimo(c, 1.42, 1.5, 2.5, 2.1); else { c.x = mez(c.x, -2, 1.7); c.z = mez(c.z, -1.8, 1.9); const r = Math.hypot(c.x, c.z) || 1; if (r < 0.62) c.multiplyScalar(0.62 / r); } p.ruka = c; } } };
	}
	let voleb = () => () => {};
	model.rychlost = 0.12;
	return { postav, pripoj, st, p, voleb: (f) => { voleb = (koren) => f(koren, st, zmenVolbu); } };
}
