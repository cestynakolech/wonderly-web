// Krychle částic: kreslení. Pohyb počítá pohyb.js, texty jsou v popis.js, panel v panel.js.
import { InstancedMesh, Mesh, SphereGeometry, IcosahedronGeometry, CylinderGeometry, ConeGeometry, BoxGeometry, MeshBasicMaterial, Matrix4, Vector3, Quaternion, Sphere, BackSide, Group } from 'three';
import { popisPro } from './popis.js';
import { vytvorPohyb, KROK, POLOMER, A } from './pohyb.js';
import { zadani, KRIVKY, SIRKA_PLYNU } from './krivky.js';
import { vytvorPanel } from './panel.js';

const SPOJU = 620, STOPA = 260;

export function vytvorModel(nastaveni = 'prehled') {
	const popis = popisPro(nastaveni), teplo = popis.rezim === 'teplo', faze = teplo || popis.rezim === 'skupenstvi', smes = popis.rezim === 'smes', energie = popis.rezim === 'energie';
	const tempo = smes ? 3.6 : 2; // jednotek modelu za sekundu
	let P, R = { latka: 'krystal', q: 0, vic: false, jede: false, prepazka: smes, zrnko: false, vetsi: false, kT: smes ? 0.7 : 0.6, stala: 0.05, sirky: [5 * A, 11] }, sledovany = 0;

	function priprav(q = R.q) { // nový začátek
		if (faze) {
			const navic = { rozmer: [5 * A, popis.vyska, 5 * A], jadro: popis.jadro, hladina: popis.hladina };
			if (popis.rezim === 'skupenstvi') { q = R.stala; navic.rozmer[0] = R.sirky[0]; navic.sirkaPlynu = R.sirky[0]; }
			P = vytvorPohyb(zadani.latka(popis.krivky[R.latka], q, navic));
			if (popis.rezim === 'skupenstvi') { P.n.sirkaPlynu = 0; P.sirkaCil = R.sirky[R.vetsi ? 1 : 0]; }
			sledovany = popis.jadro ? 0 : P.mista.findIndex((m) => m.i.join() === '3,3,4');
			R.q = q;
		} else if (energie) { P = vytvorPohyb(zadani.plyn(R.kT, R.vic ? 100 : 50)); sledovany = 3; }
		else { P = vytvorPohyb(R.zrnko ? zadani.zrnko(R.kT) : zadani.smes(R.kT, true)); if (!R.zrnko) P.prepazka = R.prepazka; sledovany = R.zrnko ? 0 : -1; }
		stopa.length = 0;
	}
	const stopa = [];
	priprav(0);

	function postav(n) {
		const koule = () => new SphereGeometry(1, 16, 11), daleko = new Sphere(new Vector3(8, 4, 3), 60), m = new Matrix4(), v = new Vector3(), w = new Vector3(), osaY = new Vector3(0, 1, 0), kv = new Quaternion(), mer = new Vector3();
		const hromada = (id, tvar, mat, pocet, efekt) => { const h = new InstancedMesh(tvar, mat, pocet); h.frustumCulled = false; h.boundingSphere = daleko; for (let i = 0; i < pocet; i++) h.setMatrixAt(i, m.makeScale(0, 0, 0)); return efekt ? n.efekt(h) : n.pridej(id, h, null); };
		const barva = (id) => popis.dily.find((d) => d.id === id)?.barva, je = (id) => popis.dily.some((d) => d.id === id);
		const castice = hromada('castice', koule(), n.material('castice', barva('castice'), { kov: 0, drsnost: 0.42 }), 160);
		const druhe = je('druhe') ? hromada('druhe', koule(), n.material('druhe', barva('druhe'), { kov: 0, drsnost: 0.42 }), 160) : null;
		const jedna = n.pridej('sledovana', new Mesh(new SphereGeometry(1, 24, 16), n.material('sledovana', barva('sledovana'), { kov: 0, drsnost: 0.42 })), null);
		const spoje = je('vazby') ? hromada('vazby', new CylinderGeometry(1, 1, 1, 6, 1, true), n.material('vazby', '#868e96', { kov: 0, drsnost: 0.7 }), SPOJU) : null;
		const cesta = hromada(null, new IcosahedronGeometry(1, 0), new MeshBasicMaterial({ color: smes ? '#e03131' : barva('sledovana') }), STOPA, true);

		// nádoba: 12 hran, dno a sklo vzadu; velikost se mění
		const hrany = hromada('nadoba', new CylinderGeometry(0.045, 0.045, 1, 8), n.material('nadoba', barva('nadoba'), { kov: 0.2, drsnost: 0.5 }), 12);
		const sklo = n.efekt(new Mesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial({ color: '#8fb8d8', transparent: true, opacity: 0.16, side: BackSide, depthWrite: false })));
		n.tukaci('nadoba', new BoxGeometry(1, 1, 1)); const tuk = hrany.parent.children.find((o) => o.userData.neviditelny);
		const obrys = (h, x0, y0, z0, x1, y1, z1, sila = 1) => { let i = 0; for (const [a, b] of [[y0, z0], [y0, z1], [y1, z0], [y1, z1]]) h.setMatrixAt(i++, m.compose(v.set((x0 + x1) / 2, a, b), kv.setFromAxisAngle(w.set(0, 0, 1), Math.PI / 2), mer.set(sila, x1 - x0, sila))); if (y1 !== y0) for (const [a, b] of [[x0, z0], [x0, z1], [x1, z0], [x1, z1]]) h.setMatrixAt(i++, m.compose(v.set(a, (y0 + y1) / 2, b), kv.identity(), mer.set(sila, y1 - y0, sila))); for (const [a, b] of [[x0, y0], [x0, y1], [x1, y0], [x1, y1]]) h.setMatrixAt(i++, m.compose(v.set(a, b, (z0 + z1) / 2), kv.setFromAxisAngle(w.set(1, 0, 0), Math.PI / 2), mer.set(sila, z1 - z0, sila))); h.instanceMatrix.needsUpdate = true; };
		const cara = je('cara') ? hromada('cara', new CylinderGeometry(0.06, 0.06, 1, 8), n.material('cara', barva('cara'), { kov: 0, drsnost: 0.6 }), 12) : null;
		const plat = je('prepazka') ? n.pridej('prepazka', new Mesh(new BoxGeometry(0.1, 1, 1), n.material('prepazka', barva('prepazka'), { kov: 0.1, drsnost: 0.6 })), null) : null;
		let vytazeno = R.prepazka ? 0 : 1;

		// teplo: šipky po stranách nádoby; silnice pod jedoucím tělesem
		const sipky = teplo ? hromada(null, new ConeGeometry(0.34, 0.85, 14).rotateZ(-Math.PI / 2), new MeshBasicMaterial({ color: '#e03131' }), 6, true) : null;
		let smer = 0;
		if (teplo) n.popisek('teplo', [-1.25, 6.1, 5 * A / 2], '#c92a2a', () => smer !== 0);
		const cesticka = energie ? hromada(null, new BoxGeometry(1, 0.06, 0.3), new MeshBasicMaterial({ color: '#868e96' }), 12, true) : null;
		if (energie) n.popisek('těleso jede →', [6.5, -1.1, 5 * A], '#2b2a26', () => R.jede);
		let ujeto = 0;

		const panel = vytvorPanel(n.platno, { popis, naPosuv, naPrepinac });
		const krivka = () => { if (teplo) panel.krivka(KRIVKY[popis.krivky[R.latka]], popis.poznamky?.[R.latka]); };
		const naQ = (x) => (popis.obracene ? 1 - x : x);
		const kTz = (x) => 0.4 + x * (smes ? 1.6 : 1), zkT = (k) => (k - 0.4) / (smes ? 1.6 : 1);
		function tlacitka() { popis.prepinace.forEach((q, i) => panel.stiskni(i, q.latka ? R.latka === q.latka : q.vic ? R.vic : q.jede ? R.jede : q.prepazka ? R.prepazka && !R.zrnko : q.zrnko ? R.zrnko : R.vetsi)); }
		function poZmene(nechKrok) { tlacitka(); if (!nechKrok) n.zrusKrok(); if (n.omezeny) dokonci(); else n.rozjed(); n.zmena(); }
		function dokonci() { // omezený pohyb: rovnou výsledek, bez animace
			if (faze && teplo) { P.dojed(P.qCil); } else if (faze) { P.jed(2500); } else { P.jed(smes && !P.prepazka ? 9000 : 2500); }
			vytazeno = P.prepazka ? 0 : 1; stopa.length = 0;
		}
		function naPosuv(x) {
			if (teplo) { P.qCil = R.q = naQ(x); P.rychlostQ = 0.05; } else P.kTCil = R.kT = kTz(x);
			poZmene();
		}
		function naPrepinac(i, b) {
			const q = popis.prepinace[i];
			if (q.latka) { R.latka = q.latka; priprav(naQ(0)); krivka(); panel.posuvHned(0); }
			else if (q.vic) { R.vic = b; if (b) P.pocetCil = 100; else priprav(); }
			else if (q.jede) R.jede = b;
			else if (q.vetsi) { R.vetsi = b; P.sirkaCil = R.sirky[b ? 1 : 0]; }
			else if (q.prepazka) { const novy = R.zrnko || b; R.zrnko = false; R.prepazka = b; if (novy) priprav(); else P.prepazka = false; }
			else if (q.zrnko) { R.zrnko = b; R.prepazka = !b; R.kT = 1.2; priprav(); panel.posuvHned(zkT(R.kT)); }
			poZmene(q.vetsi); // zvětšení nádoby patří ke kroku, věta zůstane
		}
		function naKrok(k) {
			const c = k.stav;
			if (teplo) {
				if (R.latka !== c.latka || Math.abs(P.q - c.od) > 0.03) { R.latka = c.latka; priprav(c.od); krivka(); }
				P.qCil = R.q = c.do; P.rychlostQ = Math.abs(c.do - P.q) / (c.trvani * tempo) + 1e-4;
			} else if (faze) { Object.assign(R, { stala: c.stala, sirky: c.sirky, vetsi: false }); priprav(); }
			else if (energie) { const zmena = (P.pocetCil > 50) !== !!c.vic; Object.assign(R, { kT: c.kT, vic: !!c.vic, jede: !!c.jede }); if (zmena && !c.vic) priprav(); P.pocetCil = c.vic ? 100 : 50; P.kTCil = c.kT; }
			else {
				const novy = c.prepazka || c.zrnko || c.znovu || R.zrnko || !P.prepazka;
				Object.assign(R, { kT: c.kT, zrnko: !!c.zrnko, prepazka: !!c.prepazka });
				if (novy) { const chci = R.prepazka; R.prepazka = true; priprav(); R.prepazka = chci; vytazeno = R.zrnko ? 1 : 0; }
				P.kTCil = c.kT; if (!R.zrnko) P.prepazka = R.prepazka;
			}
			if (!teplo && popis.posuvnik) panel.posuvHned(zkT(R.kT)); else if (teplo) panel.posuvHned(naQ(c.do));
			tlacitka(); if (n.omezeny) dokonci();
		}
		krivka(); tlacitka(); if (teplo) panel.posuvHned(naQ(P.q) ); else if (popis.posuvnik) panel.posuvHned(zkT(R.kT));

		let posledniKrok = null, cas = 0, zbytek = 0, snimek = 0, e0 = 0;
		const kulicka = (h, i, x, y, z, r) => h.setMatrixAt(i, m.makeScale(r, r, r).setPosition(x, y, z));
		return function obnov(s) {
			if (s.krok >= 0 && s.vybrane !== posledniKrok) { posledniKrok = s.vybrane; naKrok(popis.kroky[s.krok]); }
			const dt = Math.max(0, s.cas - cas); cas = s.cas;
			zbytek += (dt * tempo) / KROK;
			const kroku = Math.min(smes ? 24 : 14, Math.floor(zbytek)); zbytek = Math.min(1, zbytek - kroku);
			if (kroku > 0) P.jed(kroku);
			const X = P.X, N = P.pocet;

			let a = 0, b = 0;
			for (let i = 0; i < N; i++) { if (i === sledovany) continue; const r = P.polomer(i); if (druhe && !R.zrnko && i >= 80) kulicka(druhe, b++, X[3 * i], X[3 * i + 1], X[3 * i + 2], r); else kulicka(castice, a++, X[3 * i], X[3 * i + 1], X[3 * i + 2], r); }
			castice.count = Math.max(1, a); castice.instanceMatrix.needsUpdate = true;
			if (druhe) { druhe.count = Math.max(1, b); if (!b) druhe.setMatrixAt(0, m.makeScale(0, 0, 0)); druhe.instanceMatrix.needsUpdate = true; }
			jedna.visible = sledovany >= 0;
			if (sledovany >= 0) { jedna.position.set(X[3 * sledovany], X[3 * sledovany + 1], X[3 * sledovany + 2]); jedna.scale.setScalar(P.polomer(sledovany) * (popis.jadro ? 1.03 : 1)); }

			// stopa obarvené částice
			if (kroku > 0 && sledovany >= 0 && !popis.jadro && ++snimek % 2 === 0) { stopa.push([X[3 * sledovany], X[3 * sledovany + 1], X[3 * sledovany + 2]]); if (stopa.length > (smes ? STOPA : 90)) stopa.shift(); }
			for (let i = 0; i < STOPA; i++) { const q = stopa[i]; if (q) kulicka(cesta, i, q[0], q[1], q[2], smes ? 0.055 : 0.03 + (0.05 * i) / stopa.length); else cesta.setMatrixAt(i, m.makeScale(0, 0, 0)); }
			cesta.instanceMatrix.needsUpdate = true;
			if (cesta.material.depthTest === !!smes) { cesta.material.depthTest = !smes; cesta.renderOrder = 3; cesta.material.needsUpdate = true; } // cesta zrnka je vidět i přes částice

			if (spoje) {
				let k = 0; const amorf = R.latka === 'amorf', tuhost = P.tuhost();
				const spoj = (i, j) => { if (k >= SPOJU) return; v.set(X[3 * i], X[3 * i + 1], X[3 * i + 2]); w.set(X[3 * j], X[3 * j + 1], X[3 * j + 2]).sub(v); const d = w.length(); if (d > 1.6) return; v.addScaledVector(w, 0.5); kv.setFromUnitVectors(osaY, w.divideScalar(d)); spoje.setMatrixAt(k++, m.compose(v, kv, mer.set(0.07, d, 0.07))); };
				if (amorf) { if (tuhost > 0) for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { const r = Math.hypot(X[3 * i] - X[3 * j], X[3 * i + 1] - X[3 * j + 1], X[3 * i + 2] - X[3 * j + 2]); if (r < 1.12 && ((i * 73 + j * 151) % 97) / 97 < tuhost) spoj(i, j); } }
				else for (const q of soused()) { const i = P.mista[q[0]].kdo, j = P.mista[q[1]].kdo; if (i >= 0 && j >= 0) spoj(i, j); }
				spoje.count = Math.max(1, k); if (!k) spoje.setMatrixAt(0, m.makeScale(0, 0, 0)); spoje.instanceMatrix.needsUpdate = true;
			}

			obrys(hrany, 0, 0, 0, P.sirka, P.vyska, P.hloubka);
			for (const o of [sklo, tuk]) { o.scale.set(P.sirka, P.vyska, P.hloubka); o.position.set(P.sirka / 2, P.vyska / 2, P.hloubka / 2); }
			if (cara) { const y = popis.cara[R.latka]; cara.count = 8; obrys(cara, -0.08, y, -0.08, P.sirka + 0.08, y, P.hloubka + 0.08); }
			if (plat) { const c = P.prepazka ? 0 : 1; vytazeno += (c - vytazeno) * (n.omezeny ? 1 : Math.min(1, dt * 3)); plat.scale.set(1, P.vyska - 0.02, P.hloubka - 0.02); plat.position.set(P.sirka / 2, P.vyska / 2 + vytazeno * (P.vyska + 0.4), P.hloubka / 2); plat.visible = !R.zrnko && vytazeno < 0.97; }
			if (sipky) {
				smer = s.vykon > 0 && P.q !== P.qCil ? Math.sign(P.qCil - P.q) : 0;
				for (let i = 0; i < 6; i++) { const vlevo = i < 3, f = (s.cas * 0.7 + (i % 3) * 0.33) % 1, od = smer > 0 ? 1.5 - 1.1 * f : 0.4 + 1.1 * f, r = smer ? Math.sin(Math.PI * f) : 0; sipky.setMatrixAt(i, m.compose(v.set(vlevo ? -od : P.sirka + od, 1.5 + (i % 3) * 1.6, P.hloubka * 0.7), kv.setFromAxisAngle(osaY, vlevo === smer > 0 ? 0 : Math.PI), mer.set(r, r, r))); }
				sipky.instanceMatrix.needsUpdate = true;
			}
			if (cesticka) { if (R.jede) ujeto += dt * 3; for (let i = 0; i < 12; i++) cesticka.setMatrixAt(i, m.makeTranslation(((((i * 1.6 - ujeto) % 19.2) + 19.2) % 19.2) - 3.1, -0.45, P.hloubka / 2)); cesticka.instanceMatrix.needsUpdate = true; }

			if (teplo) { panel.ukaz({ q: P.q, stav: P.stav, smer: s.vykon > 0 ? Math.sign(P.qCil - P.q) : 0 }); }
			else if (energie) { e0 += (P.energie() - e0) * (kroku ? 0.06 : e0 ? 0 : 1); panel.ukaz({ teplota: P.kT / 1.6, energie: e0 / (100 * 1.5 * 1.6) }); }
		};
	}
	let sousede = null;
	const soused = () => { if (sousede?.P === P) return sousede.s; const s = []; P.mista.forEach((a, i) => P.mista.forEach((b, j) => { if (j > i && Math.abs(a.i[0] - b.i[0]) + Math.abs(a.i[1] - b.i[1]) + Math.abs(a.i[2] - b.i[2]) === 1) s.push([i, j]); })); sousede = { P, s }; return s; };

	/** Co má být v obraze: nádoba v konečné velikosti a místo pro šipky. */
	function zaber() {
		const o = teplo ? 1.7 : 0.15, dole = energie ? -1.2 : -0.1, plyn = faze && popis.rezim !== 'skupenstvi' && P.sirkaCil > 5 * A + 0.01, sirka = plyn ? SIRKA_PLYNU : popis.rezim === 'skupenstvi' ? Math.max(...R.sirky) : P.sirka;
		return [[-o, dole, 0], [sirka + o, P.vyska + (smes && !R.zrnko ? 0.2 : 0), P.hloubka]];
	}
	return { ...popis, rychlost: 0.5, otacekNaCyklus: 1, postav, zaber, get pohyb() { return P; }, get rizeni() { return R; } };
}
export { vytvorModel as modelPro };
export const model = vytvorModel('prehled');
