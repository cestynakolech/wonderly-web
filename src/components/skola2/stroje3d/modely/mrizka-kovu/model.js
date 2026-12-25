// Drát zblízka: stavba scény a děj. Pohyb elektronů počítá pohyb.js, obvod a rozměry rozmery.js.
import { InstancedMesh, Mesh, Group, Object3D, BoxGeometry, CylinderGeometry, SphereGeometry, ConeGeometry, TorusGeometry, CircleGeometry, MeshBasicMaterial, DoubleSide, Matrix4, Vector3, Quaternion, Color, Sphere } from 'three';
import * as Z from './rozmery.js';
import { vytvorPohyb, pole, STOPA } from './pohyb.js';
import { popisPro } from './popis.js';

const TAU = Math.PI * 2, DOBA_PAKY = 0.25, PAKA_UHEL = 0.55, OCAS = 6; // OCAS = kolik článků stopy má každý elektron
const SEDA = new Color('#ccd2d8'), ZABLESK = new Color('#ffe94d'), ZAR = new Color('#ff3b1f'), MED = new Color('#d9772f'), NIKL = new Color('#8496a3'), BILA = new Color('#ffffff');
const LET = { od: 4.2, do: -3.2, doba: 7 }; // posun drátu při průletu: kamera stojí, drát jede proti ní
const mezi = (a, b, t) => a + (b - a) * t;

export function modelPro(nastaveni = 'vznik') {
	const popis = popisPro(nastaveni), rozmery = nastaveni === 'rozmery', odpor = nastaveni === 'odpor', Y = Z.spodek(nastaveni);
	const LMAX = 12, SMAX = rozmery ? 6 : 3, HUSTOTA = rozmery ? 0.5 : 0.3;
	const pohled = { slozeny: [...popis.pohled.slozeny], rozlozeny: [...popis.pohled.rozlozeny] };
	const R = {}, deje = { paka: 0, tece: false, jas: 0, proud: 0, R: 0, T: 0 }; // stav ovládání; stav děje (čtou ho i zkoušky)
	let P = null, ovladej = () => {}, naVychozi = () => {};

	const vychozi = () => { Object.assign(R, { spinac: nastaveni !== 'vznik', t: 0, teplo: 0, strop: null, l: 24, S: SMAX === 6 ? 1 : 3, dohodnuty: true, let: false, detail: false, prurez: false, letCas: 0, latka: 'med' }); };
	const delka = () => (rozmery ? Z.naAtomy(R.l) : LMAX), prurez = () => (rozmery ? R.S : 3);
	/** Teplota 0 až 1: posuvník a k tomu vlastní ohřev proudem. */
	const teplota = () => R.t + (1 - R.t) * R.teplo;

	function postav(n) {
		vychozi(); Object.assign(deje, { paka: R.spinac ? 1 : 0, tece: false, jas: 0 });
		const materialy = [], mat = (id, b, o) => { const m = n.material(id, b, o); materialy.push([id, m]); return m; };
		const g = Object.fromEntries(popis.dily.map((d) => [d.id, n.skupina(d.id)])), efekty = n.efekt(new Group());
		const lesk = { kov: 0.7, drsnost: 0.35 }, m4 = new Matrix4(), kv = new Quaternion(), p0 = new Vector3(), p1 = new Vector3(), sm = new Vector3(), mer = new Vector3(), OSA = new Vector3(0, 1, 0), c = new Color();
		const spoj = (cil, a, b, r) => cil.compose(p0.copy(a).add(b).multiplyScalar(0.5), kv.setFromUnitVectors(OSA, sm.copy(b).sub(a).normalize()), mer.set(r, a.distanceTo(b), r));
		const box = (x0, x1, y0, y1, h) => new BoxGeometry(x1 - x0, y1 - y0, 2 * h).translate((x0 + x1) / 2, (y0 + y1) / 2, 0);
		const lezici = (r, x0, x1, y = Y, d = 36) => new CylinderGeometry(r, r, x1 - x0, d).rotateZ(-TAU / 4).translate((x0 + x1) / 2, y, 0);

		// ── drát: vodorovný válec, přední půlka v řezu zmizí ──
		const mDrat = mat('drat', '#f0cfae', { kov: 0, drsnost: 0.85, oboustranny: true }), obaly = {};
		for (const S of rozmery ? Z.PRUREZY : [3]) {
			const v = n.skupina('drat', { v: g.drat }), r = Z.polomer(S); obaly[S] = v;
			n.rotacni('drat', [[-0.5, r], [0.5, r], [0.5, r + 0.1], [-0.5, r + 0.1]], mDrat, { v, rez: true, cela: false, dilku: 64 });
		}
		// ── atomy a elektrony ──
		const mAtom = mat('mrizka', '#ffffff', { kov: 0, drsnost: 0.45 }), atomy = new InstancedMesh(new SphereGeometry(Z.ATOM_R, 20, 14), mAtom, LMAX * Z.RAD[SMAX]);
		const mEl = mat('elektrony', '#1c6fe0', { kov: 0, drsnost: 0.35 }), elektrony = new InstancedMesh(new SphereGeometry(Z.ELEKTRON_R, 16, 12), mEl, Math.round(LMAX * Z.RAD[SMAX] * HUSTOTA));
		const DALEKO = new Sphere(new Vector3(), 40);
		for (const [m, id] of [[atomy, 'mrizka'], [elektrony, 'elektrony']]) { m.name = id; m.frustumCulled = false; m.boundingSphere = DALEKO; for (let i = 0; i < m.count; i++) { m.setMatrixAt(i, m4.identity()); m.setColorAt(i, BILA); } n.pridej(id, m, null, { v: g[id] }); }
		// elektron je na telefonu menší než prst: chytí i těsné okolí, pokud tam není vidět atom
		const presne = elektrony.raycast.bind(elektrony), kraj = new Vector3(), koule = new Sphere();
		elektrony.raycast = (paprsek, zasahy) => {
			const pred = zasahy.length; presne(paprsek, zasahy); if (zasahy.length > pred) return;
			const naAtomu = []; atomy.raycast(paprsek, naAtomu); if (naAtomu.length) return;
			let nej = null;
			for (let i = 0; i < elektrony.count; i++) {
				elektrony.getMatrixAt(i, m4); koule.center.setFromMatrixPosition(m4).applyMatrix4(elektrony.matrixWorld); koule.radius = 0.22;
				if (paprsek.ray.intersectSphere(koule, kraj)) { const d = paprsek.ray.origin.distanceTo(kraj); if (!nej || d < nej) nej = d; }
			}
			if (nej) zasahy.push({ distance: nej, point: kraj.clone(), object: elektrony });
		};
		const clanek = new CylinderGeometry(1, 1, 1, 6), mOcas = new MeshBasicMaterial({ color: '#7fb0f5' }), mCesta = new MeshBasicMaterial({ color: '#9c36b5' });
		const ocasy = new InstancedMesh(clanek, mOcas, elektrony.count * OCAS), cesta = new InstancedMesh(clanek, mCesta, STOPA); ocasy.name = 'ocasy'; cesta.name = 'cesta';
		for (const m of [ocasy, cesta]) { m.frustumCulled = false; efekty.add(m); }

		// ── obvod: svorky na koncích drátu, přívody, spínač, baterie, žárovka ──
		const vodic = mat('baterie', '#b8622b', { kov: 0.3, drsnost: 0.45 }), [s0, s1] = Z.OBVOD.spinac, B = Z.OBVOD.baterie, KX = Z.OBVOD.x;
		const kus = (id, x0, x1, m) => n.pridej(id, lezici(0.08, x0, x1, Y, 12), m, { v: g[id] });
		const kovB = mat('baterie', '#d8b24a', lesk);
		if (rozmery) kus('baterie', -KX, -B, vodic); else { kus('baterie', -KX, s0, vodic); kus('baterie', s1, -B, vodic); } kus('baterie', B, KX, vodic);
		const svorky = [-1, 1].map((s) => {
			const prsten = n.pridej('baterie', new TorusGeometry(1, 0.045, 10, 56).rotateY(TAU / 4), kovB, { v: g.baterie });
			const privod = n.pridej('baterie', new CylinderGeometry(0.08, 0.08, 1, 12), vodic, { v: g.baterie }); privod.matrixAutoUpdate = false;
			n.pridej('baterie', new SphereGeometry(0.08, 12, 10).translate(s * KX, Y, 0), vodic, { v: g.baterie });
			return { s, prsten, privod };
		});
		n.pridej('baterie', lezici(0.58, -B, B - 0.55), mat('baterie', '#2b8a3e', { kov: 0.1, drsnost: 0.5 }), { v: g.baterie });
		n.pridej('baterie', lezici(0.58, B - 0.55, B - 0.02), mat('baterie', '#e8c04a', { kov: 0.3, drsnost: 0.4 }), { v: g.baterie });
		n.pridej('baterie', lezici(0.22, B - 0.02, B + 0.16), kovB, { v: g.baterie });
		const znak = mat('baterie', '#ffffff', { kov: 0, drsnost: 0.6 }), tma = mat('baterie', '#2b2a26', { kov: 0, drsnost: 0.6 });
		n.pridej('baterie', box(-1.2, -0.75, Y - 0.05, Y + 0.05, 0.6), znak, { v: g.baterie }); // znaménka přímo na obalu
		n.pridej('baterie', box(0.98, 1.36, Y - 0.05, Y + 0.05, 0.6), tma, { v: g.baterie }); n.pridej('baterie', box(1.12, 1.22, Y - 0.19, Y + 0.19, 0.6), tma, { v: g.baterie });
		let paka = new Object3D();
		if (!rozmery) {
		const kovS = mat('spinac', '#d0d6dc', lesk), modra = mat('spinac', '#2f6fbd', { kov: 0.1, drsnost: 0.5 });
		n.pridej('spinac', box(s0 - 0.25, s1 + 0.25, Y - 0.4, Y - 0.26, 0.32), modra, { v: g.spinac });
		for (const x of [s0, s1]) n.pridej('spinac', box(x - 0.09, x + 0.09, Y - 0.26, Y + 0.06, 0.16), kovS, { v: g.spinac });
		paka = n.skupina('spinac', { v: g.spinac }); paka.position.set(s1, Y + 0.11, 0); paka.rotation.y = Math.PI; paka.name = 'paka';
		n.pridej('spinac', box(-0.08, s1 - s0 + 0.1, -0.05, 0.05, 0.11), kovS, { v: paka }); n.pridej('spinac', box(s1 - s0 + 0.1, s1 - s0 + 0.55, -0.09, 0.09, 0.14), modra, { v: paka });
		n.tukaci('spinac', box(s0 - 0.5, s1 + 0.3, Y - 0.45, Y + 0.6, 0.35), { v: g.spinac });
		}
		const zare = [];
		if (!rozmery) {
			const X = Z.OBVOD.zarovka, kovZ = mat('zarovka', '#c3cad1', lesk), sklo = mat('zarovka', '#e4ebf0', { kov: 0.1, drsnost: 0.15 });
			n.pridej('zarovka', new CylinderGeometry(0.24, 0.24, 0.42, 28).translate(X, Y + 0.16, 0), kovZ, { v: g.zarovka });
			n.pridej('zarovka', new SphereGeometry(0.46, 32, 22).translate(X, Y + 0.76, 0), sklo, { v: g.zarovka });
			for (const [r, sila] of [[0.48, 0.95], [0.66, 0.35], [0.9, 0.18]]) { const q = new Mesh(new SphereGeometry(r, 28, 18), new MeshBasicMaterial({ color: '#ffd43b', transparent: true, depthWrite: false })); q.position.set(X, Y + 0.76, 0); q.name = 'zare'; efekty.add(q); zare.push({ q, sila }); }
		}

		// ── šipky, kóta délky, plocha průřezu, popisky ──
		const sipka = (jmeno, barva, x, y, sm1) => {
			const v = new Group(), m = new MeshBasicMaterial({ color: barva }); v.name = jmeno;
			v.add(new Mesh(new CylinderGeometry(0.1, 0.1, 3.1, 14).rotateZ(-TAU / 4).translate(-0.4, 0, 0), m), new Mesh(new ConeGeometry(0.28, 0.8, 20).rotateZ(-TAU / 4).translate(1.55, 0, 0), m));
			v.position.set(x, y, 0); if (sm1 < 0) v.rotation.y = Math.PI; efekty.add(v); return v;
		};
		const zdalky = () => !R.let && !R.detail && !R.prurez, H = 2.95;
		let smery = null, kota = null, plocha = null;
		if (!rozmery) {
			smery = { elektrony: sipka('sipka-elektrony', '#1c6fe0', 3.3, H, 1), proud: sipka('sipka-proud', '#e8590c', 3.3, H + 1.05, -1) };
			n.popisek('elektrony', [-0.6, H - 0.1, 0], '#1558b0', () => smery.elektrony.visible); n.popisek('dohodnutý směr proudu', [-2.5, H + 1.1, 0], '#b93c08', () => smery.proud.visible);
			const slovo = odpor ? 'pól' : 'svorka';
			n.popisek('− ' + slovo, [-4.75, -2.7, 0], '#1558b0', zdalky); n.popisek('+ ' + slovo, [4.8, -2.7, 0], '#c92a2a', zdalky);
			if (odpor) { n.popisek('měď', [-4.6, H - 0.1, 0], '#2b2a26', (s) => zdalky() && s.varianta === 'med'); n.popisek('konstantan', [-4.6, H - 0.1, 0], '#2b2a26', (s) => zdalky() && s.varianta === 'konstantan'); }
		} else {
			const m = new MeshBasicMaterial({ color: '#2b2a26' }); kota = new Group(); efekty.add(kota);
			kota.tyc = new Mesh(new CylinderGeometry(0.045, 0.045, 1, 10).rotateZ(-TAU / 4), m); kota.konce = [-1, 1].map((s) => new Mesh(new ConeGeometry(0.17, 0.45, 16).rotateZ((-s * TAU) / 4), m)); kota.add(kota.tyc, ...kota.konce);
			plocha = new Mesh(new CircleGeometry(1, 48).rotateY(-TAU / 4), new MeshBasicMaterial({ color: '#e8590c', transparent: true, opacity: 0.45, side: DoubleSide, depthWrite: false })); plocha.name = 'plocha'; efekty.add(plocha);
			for (const l of Z.DELKY) n.popisek(`délka ${l} m`, [0, 4.05, 0], '#2b2a26', () => zdalky() && R.l === l);
			n.popisek('průřez S = 1 mm²', [-2, 2.15, 0], '#b93c08', () => R.prurez);
			n.popisek('− pól', [-4.4, -3.35, 0], '#1558b0', zdalky); n.popisek('+ pól', [4.4, -3.35, 0], '#c92a2a', zdalky);
		}

		// ── děj ──
		let druh = null, klic = '', sledovany = -1;
		function novyDrat() { // jiná délka, průřez nebo látka: jiná mřížka
			const k = [delka(), prurez(), R.latka].join(); if (k === klic) return; klic = k;
			P = vytvorPohyb({ L: delka(), S: prurez(), hustota: HUSTOTA }); atomy.count = P.M; elektrony.count = P.N; sledovany = -1;
			// slitina: přesně 11 z 20 atomů je měď, 9 nikl (konstantan), rozházené bez pravidla
			const slitina = rozmery || R.latka === 'konstantan'; let a = 5; const nah = () => ((a = (a * 16807) % 2147483647) / 2147483647);
			const poradi = Array.from({ length: P.M }, (_, i) => [nah(), i]).sort((x, y) => x[0] - y[0]); druh = new Uint8Array(P.M);
			if (slitina) poradi.slice(0, Math.round(P.M * 0.45)).forEach(([, i]) => { druh[i] = 1; });
			for (const [S, v] of Object.entries(obaly)) { v.visible = +S === prurez(); v.scale.x = delka(); }
			mDrat.userData.barva.set(slitina ? '#d3dadd' : '#f0cfae');
			const r = Z.polomer(prurez()) + 0.12;
			for (const { s, prsten, privod } of svorky) { const x = (s * delka()) / 2; prsten.position.x = x; prsten.scale.set(1, r, r); spoj(privod.matrix, p1.set(s * KX, Y, 0).clone(), new Vector3(x, -r, 0), 1); privod.matrixWorldNeedsUpdate = true; }
			if (kota) { const L = delka(); kota.tyc.scale.x = L - 0.6; kota.konce.forEach((q, i) => { q.position.x = (i ? 1 : -1) * (L / 2 - 0.22); }); kota.position.y = 3.45; plocha.scale.setScalar(Z.polomer(prurez())); plocha.position.x = -L / 2 - 0.02; }
			if (n.omezeny) ustal();
		}
		function obvod() { // odpor drátu, proud a z něj posun elektronů
			deje.T = odpor ? teplota() : 0; deje.R = rozmery ? Z.ohmy(R.l, R.S) : odpor ? Z.odporDratu(R.latka, deje.T) : Z.odporDratu('med', 0);
			deje.proud = !deje.tece ? 0 : rozmery ? 1 / deje.R : Z.proud(deje.R) / Z.PROUD0; // rozmery: 1 = 1 Ω; jinak 1 = studená měď
			deje.posun = !deje.tece ? 0 : rozmery ? Z.posunRozmery(R.l) : Z.POSUN * deje.proud;
			P.pole = pole(deje.posun, prurez()); P.kmitani = odpor ? mezi(0.025, 0.15, deje.T) : 0.03;
		}
		/** Omezený pohyb: rovnou ustálený stav po třech sekundách, bez animace. */
		function ustal() { deje.paka = R.spinac ? 1 : 0; deje.tece = R.spinac; R.teplo = cilTepla(); R.letCas = LET.doba; obvod(); P.kroku(300); deje.jas = deje.proud; }
		const posunLetu = () => { const f = R.letCas / LET.doba; return R.let ? mezi(LET.od, LET.do, f * f * (3 - 2 * f)) : 0; };
		const cilTepla = () => (!deje.tece || !odpor ? 0 : R.strop ?? Z.ohrev(Z.odporDratu(R.latka, R.t)));

		const koren = n.platno.closest('[data-m3]'), $ = (q) => koren?.querySelector(q), $$ = (q) => [...(koren?.querySelectorAll(q) ?? [])];
		const dej = (e, k, h) => { if (e && e.getAttribute(k) !== h) e.setAttribute(k, h); }, pis = (e, t) => { if (e && e.textContent !== t) e.textContent = t; };
		function panel() {
			const b = $('[data-mk=spinac]'); dej(b, 'aria-pressed', String(R.spinac)); pis(b, R.spinac ? 'Vypnout spínač' : 'Zapnout spínač');
			for (const x of $$('[data-mk=delka]')) dej(x, 'aria-pressed', String(+x.dataset.hodnota === R.l));
			for (const x of $$('[data-mk=prurez]')) dej(x, 'aria-pressed', String(+x.dataset.hodnota === R.S));
			const t = $('[data-mk=teplota]'); if (t && document.activeElement !== t) t.value = Math.round(R.t * 100);
			const o = $('[data-mk=ohrivani]'); if (o) o.hidden = R.latka !== 'med';
			if (rozmery) pis($('.mk-vzorec'), `R = 0,50 · ${R.l} : ${R.S} = ${Z.ohmy(R.l, R.S)} Ω`);
		}
		function sloupce() {
			const sirka = (co, x) => { const e = $(`[data-mk=${co}]`), w = Math.round(Math.min(100, Math.max(0, x * 100))) + '%'; if (e && e.style.width !== w) e.style.width = w; };
			sirka('sl-teplota', 0.08 + 0.92 * deje.T); sirka('sl-odpor', deje.R / 3.3); sirka('sl-proud', deje.proud * 0.97);
		}
		/** Ruční zásah: krok skončí, pohled z kroku (průlet, detail) taky, a obraz se rozjede, aby byla změna hned vidět. */
		ovladej = (zmena) => {
			if (R.let || R.detail || R.prurez) naVychozi();
			Object.assign(R, { let: false, detail: false, prurez: false, strop: null, dohodnuty: true }, zmena); panel(); n.zrusKrok();
			if (n.omezeny) { novyDrat(); ustal(); } else n.rozjed();
			n.zmena();
		};
		panel();

		let posledniKrok = null, cas = 0, poslano = 0;
		return function obnov(s) {
			if (s.krok >= 0 && s.vybrane !== posledniKrok) { // nový krok
				posledniKrok = s.vybrane; const q = popis.kroky[s.krok].stav;
				if (q.let || q.detail) sledovany = -1;
				Object.assign(R, { spinac: q.spinac, t: q.t ?? 0, teplo: 0, strop: q.ohrev ?? (odpor ? 0 : null), dohodnuty: !!q.dohodnuty, let: !!q.let, detail: !!q.detail, prurez: !!q.prurez, letCas: 0, ...(q.l && { l: q.l, S: q.S }) });
				R.latka = s.varianta ?? 'med'; novyDrat(); if (n.omezeny) ustal(); panel();
			}
			if (odpor && s.varianta !== R.latka) { if (R.detail) naVychozi(); Object.assign(R, { latka: s.varianta, teplo: 0, t: 0, strop: null, let: false, detail: false, dohodnuty: true }); novyDrat(); if (n.omezeny) ustal(); else n.rozjed(); panel(); }
			novyDrat();
			const dt = Math.max(0, s.cas - cas); cas = s.cas;

			// páka spínače: proud jde teprve po dosednutí a přestane hned, jak se páka zvedne
			const cil = R.spinac ? 1 : 0;
			deje.paka = n.omezeny ? cil : cil ? Math.min(1, deje.paka + dt / DOBA_PAKY) : Math.max(0, deje.paka - dt / DOBA_PAKY);
			deje.tece = cil === 1 && deje.paka === 1; paka.rotation.z = (1 - deje.paka) * PAKA_UHEL;
			if (!n.omezeny) R.teplo = mezi(R.teplo, cilTepla(), 1 - Math.exp(-dt / 1.6));
			obvod(); P.jed(dt);
			deje.jas = !deje.tece ? 0 : mezi(deje.jas, deje.proud, 1 - Math.exp(-dt / 0.12)); if (n.omezeny) deje.jas = deje.proud;
			if (R.let) R.letCas = Math.min(LET.doba, R.letCas + dt);

			// barvy: jádro nevybrané díly silně zešedí, tady stačí méně
			const vyber = s.vybrane.length > 0, sedy = (id) => (vyber && !s.vybrane.includes(id) ? 0.55 : 0);
			for (const [id, m] of materialy) { m.color.copy(m.userData.barva); if (id === 'drat') m.color.lerp(ZAR, 0.4 * deje.T); m.color.lerp(SEDA, id === 'elektrony' || id === 'mrizka' ? 0 : sedy(id)); }
			mEl.emissiveIntensity = 0; mAtom.emissiveIntensity = 0; mEl.color.lerp(SEDA, sedy('elektrony')); mOcas.color.set('#7fb0f5').lerp(SEDA, sedy('elektrony'));
			const A = P.atomy, sede = sedy('mrizka');
			for (let i = 0; i < P.M; i++) {
				atomy.setMatrixAt(i, m4.makeTranslation(A[3 * i], A[3 * i + 1], A[3 * i + 2]));
				c.copy(druh[i] ? NIKL : MED).lerp(ZAR, 0.75 * deje.T).lerp(SEDA, sede); if (odpor) c.lerp(ZABLESK, 0.9 * P.zablesk[i] * (1 - sede)); atomy.setColorAt(i, c);
			}
			atomy.instanceMatrix.needsUpdate = atomy.instanceColor.needsUpdate = true;

			// elektrony se stopami; u konců drátu se plynule zmenší
			const pul = P.L / 2, bod = (cil1, i, b) => cil1.set(P.stopa[3 * (P.N * b + i)], P.stopa[3 * (P.N * b + i) + 1], P.stopa[3 * (P.N * b + i) + 2]);
			const useky = (m, i, od, kolik, r) => {
				let j = od;
				for (let b = 0; b < kolik; b++, j++) {
					if (b + 1 >= P.bodu) { m.setMatrixAt(j, m4.makeScale(0, 0, 0)); continue; }
					if (b) bod(p1, i, b); else p1.set(P.X[3 * i], P.X[3 * i + 1], P.X[3 * i + 2]);
					const konec = bod(new Vector3(), i, b + 1), d = p1.distanceTo(konec);
					if (d < 1e-4 || Math.abs(p1.x) > pul || Math.abs(konec.x) > pul) m.setMatrixAt(j, m4.makeScale(0, 0, 0)); else m.setMatrixAt(j, spoj(m4, p1, konec, r * (1 - (0.75 * b) / kolik)));
				}
			};
			const oko = R.let ? -5.3 - posunLetu() : -99; // kde v drátu je při průletu kamera: co je těsně před ní, nesmí zakrýt výhled
			for (let i = 0; i < P.N; i++) {
				const x = P.X[3 * i], k = Math.max(0.001, Math.min(1, (pul - Math.abs(x)) / 0.25, (x - oko - 1.6) / 0.8));
				elektrony.setMatrixAt(i, m4.makeScale(k, k, k).setPosition(x, P.X[3 * i + 1], P.X[3 * i + 2])); useky(ocasy, i, i * OCAS, OCAS, (R.let ? 0.045 : 0.075) * k);
			}
			ocasy.count = P.N * OCAS; elektrony.instanceMatrix.needsUpdate = ocasy.instanceMatrix.needsUpdate = true;

			// jeden sledovaný elektron s dlouhou stopou: když odletí ze záběru, vybere se jiný, který je blíž k divákovi
			cesta.visible = odpor;
			if (odpor) {
				const mez = R.detail ? 2.5 : 5.5;
				if (sledovany < 0 || Math.abs(P.X[3 * sledovany]) > mez) {
					let nej = -99; for (let i = 0; i < P.N; i++) { const x = P.X[3 * i], z = P.X[3 * i + 2] - Math.abs(P.X[3 * i + 1]) - 0.5 * Math.abs(x + mez * 0.6); if (Math.abs(x) < mez * 0.9 && z > nej) { nej = z; sledovany = i; } }
				}
				const kolik = Math.min(STOPA - 1, P.bodu - 1); // stopu má uloženou každý elektron, je tedy hned celá
				cesta.count = Math.max(1, kolik); if (kolik) useky(cesta, sledovany, 0, kolik, 0.085); else cesta.setMatrixAt(0, m4.makeScale(0, 0, 0)); cesta.instanceMatrix.needsUpdate = true;
			}
			for (let i = 0; i < P.N; i++) elektrony.setColorAt(i, BILA); elektrony.instanceColor.needsUpdate = true;

			for (const { q, sila } of zare) { q.visible = deje.jas > 0.02; q.material.opacity = sila * Math.min(1, deje.jas ** 2); }
			if (smery) { smery.elektrony.visible = deje.tece && zdalky(); smery.proud.visible = deje.tece && zdalky() && R.dohodnuty; }
			if (kota) { kota.visible = zdalky(); plocha.visible = R.prurez; }

			// průlet: kamera stojí a drát jede proti ní (jádro drží střed otáčení u počátku)
			const x = posunLetu();
			for (const [id, q] of Object.entries(g)) { q.position.x = x; q.visible = !R.detail || !['baterie', 'zarovka', 'spinac'].includes(id); } // v detailu srážek obvod jen překáží
			if (R.detail) for (const { q } of zare) q.visible = false;
		 efekty.position.x = x;
			pohled.slozeny = pohled.rozlozeny = R.let ? [-90, 0] : R.prurez ? [-68, 10] : R.detail ? [-8, 6] : [...popis.pohled.slozeny];
			if (Math.abs(s.cas - poslano) > 0.1 || n.omezeny || !s.vykon) { poslano = s.cas; sloupce(); }
			deje.x = x; deje.sledovany = sledovany;
			return false;
		};
	}

	/** Vlastní ovládání v panelu; výchozí pohled ukončí průlet i detail. */
	function pripoj({ koren, scena }) {
		naVychozi = () => scena.vychozi();
		koren.addEventListener('click', (e) => {
			const b = e.target.closest('button'); if (!b) return;
			if (b.dataset.akce === 'vychozi' && (R.let || R.detail || R.prurez)) ovladej({});
			const co = b.dataset.mk; if (!co) return;
			if (co === 'spinac') ovladej({ spinac: !R.spinac }); else if (co === 'delka') ovladej({ l: +b.dataset.hodnota }); else if (co === 'prurez') ovladej({ S: +b.dataset.hodnota });
		}, true);
		koren.querySelector('[data-mk=teplota]')?.addEventListener('input', (e) => ovladej({ t: e.target.value / 100 }));
	}

	const ZABER = rozmery ? [[-6.3, Y - 0.6, -2], [6.3, 4.3, 2]] : [[-6.2, Y - 0.6, -2], [6.2, 4.5, 2]];
	const zaber = () => (R.let ? [[-0.95, -0.95, -0.95], [0.95, 0.95, 0.95]] : R.detail ? [[-2.7, -1.75, -1], [2.7, 1.75, 1.5]] : R.prurez ? [[-3.2, -1.7, -1.7], [1.2, 2.7, 1.7]] : ZABER);
	vychozi();
	return { ...popis, pohled, rychlost: 0.2, postav, pripoj, zaber, deje, rizeni: R, get pohyb() { return P; } };
}
export const model = modelPro('vznik');
