// Meteorologická stanice: stavba 3D dílů a jejich děj. Rozměry a výpočty jsou ve fyzika.js.
import { Group, Mesh, InstancedMesh, BoxGeometry, CylinderGeometry, SphereGeometry, ConeGeometry, TorusGeometry, LatheGeometry, TubeGeometry, BufferGeometry, Float32BufferAttribute, CatmullRomCurve3, MeshBasicMaterial, MeshStandardMaterial, DoubleSide, Matrix4, Quaternion, Vector2, Vector3, Color } from 'three';
import * as F from './fyzika.js';
import * as Q from './rozlozeni.js';
import { popis } from './popis.js';

const { BUDKA: B, STOZAR: T, KRIZ: K, KOROUHEV: V, SRAZKOMER: N, KOULE: O } = F, TAU = Math.PI * 2;
const SEDA = new Color('#ccd2d8'), SVIT = new Color('#ff7a00'), INK = '#2b2a26', MODRA = '#1558b0', HNEDA = '#8a3b00';
const R = F.pocatek(); // stav stanice: počasí, vítr, čas, voda, stopa (čtou ho i zkoušky)
let ted = null, api = null, klid = false, platno = null;
const slozeno = (s) => s.rozlozeni < Q.SLOZENO;

function postav(n) {
	const materialy = [], mat = (id, b, o = {}) => { const m = n.material(id, b, { kov: 0, drsnost: 0.75, ...o }); materialy.push([id, m]); return m; };
	const box = (x0, x1, y0, y1, z0, z1) => new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
	const valec = (r, y0, y1, x, z, r2 = r, d = 32) => new CylinderGeometry(r2, r, y1 - y0, d).translate(x, (y0 + y1) / 2, z);
	const m4 = new Matrix4(), q = new Quaternion(), v3 = new Vector3(), w3 = new Vector3(), Y = new Vector3(0, 1, 0);
	klid = n.omezeny; platno = n.platno;

	// ── zem (nejde vybrat) ──
	const zem = n.efekt(new Mesh(new CylinderGeometry(3.3, 3.3, 0.08, 72).translate(-0.1, -0.045, 0), new MeshStandardMaterial({ color: '#8fc27a', roughness: 1 })));

	// ── budka: bílé stěny z šikmých lamel, mezi kterými proudí vzduch ──
	{
		const bila = mat('budka', '#ffffff', { drsnost: 0.6 }), sx = B.sirka / 2, sz = B.hloubka / 2, L = 11, krok = (B.nahore - B.dole - 0.1) / L;
		const p = (g, v) => n.pridej('budka', g, bila, { v }), x = (a) => B.x + a, z = (a) => B.z + a;
		for (const a of [-1, 1]) for (const b of [-1, 1]) p(box(x(a * sx - 0.035), x(a * sx + 0.035), 0, B.nahore, z(b * sz - 0.035), z(b * sz + 0.035)));
		for (const b of [-1, 1]) p(box(x(-sx), x(sx), 0.7, 0.76, z(b * sz - 0.02), z(b * sz + 0.02)));
		p(box(x(-sx), x(sx), B.dole - 0.04, B.dole, z(-sz), z(sz))); p(box(x(-sx), x(sx), B.nahore - 0.03, B.nahore, z(-sz), z(sz)));
		const strecha = new BufferGeometry(), [a, b, d, e] = [sx + 0.16, sz + 0.16, B.nahore, B.nahore + 0.24], S = [[-a, d, -b], [a, d, -b], [a, d, b], [-a, d, b], [-a + 0.12, e, 0], [a - 0.12, e, 0]].map(([i, j, k]) => [x(i), j, z(k)]);
		strecha.setAttribute('position', new Float32BufferAttribute([[3, 2, 5], [3, 5, 4], [1, 0, 4], [1, 4, 5], [0, 3, 4], [2, 1, 5], [0, 1, 2], [0, 2, 3]].flat().flatMap((i) => S[i]), 3)); strecha.computeVertexNormals(); p(strecha);
		// lamely: vnější hrana je níž, aby dovnitř nepršelo ani nesvítilo slunce
		const lamely = (v, delka, umisti) => { const g = new BoxGeometry(delka, 0.012, 0.13), i = new InstancedMesh(g, bila, L); for (let k = 0; k < L; k++) i.setMatrixAt(k, umisti(B.dole + 0.05 + (k + 0.5) * krok)); n.pridej('budka', i, null, { v }); };
		const sklon = (yaw) => new Quaternion().setFromAxisAngle(Y, yaw).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.75)), jedna = new Vector3(1, 1, 1);
		lamely(undefined, B.sirka - 0.06, (y) => new Matrix4().compose(new Vector3(B.x, y, B.z - sz), sklon(Math.PI), jedna));
		for (const s of [-1, 1]) lamely(undefined, B.hloubka - 0.06, (y) => new Matrix4().compose(new Vector3(B.x + s * sx, y, B.z), sklon((s * TAU) / 4), jedna));
		for (const [i, s] of [[0, -1], [1, 1]]) { // dvoje dveře na pantech
			const g = n.skupina('budka'), w = sx - 0.045, dv = (l0, l1, y0, y1) => p(box(Math.min(-s * l0, -s * l1), Math.max(-s * l0, -s * l1), y0, y1, -0.02, 0.02), g);
			dvere[i] = g; g.position.set(B.x + s * (sx - 0.04), 0, B.z + sz + 0.02);
			dv(0, 0.04, B.dole, B.nahore - 0.03); dv(w - 0.04, w, B.dole, B.nahore - 0.03); dv(0.04, w - 0.04, B.dole, B.dole + 0.05); dv(0.04, w - 0.04, B.nahore - 0.08, B.nahore - 0.03);
			lamely(g, w - 0.07, (y) => new Matrix4().compose(new Vector3((-s * w) / 2, y, 0), sklon(0), jedna));
		}
	}

	// ── teploměr a vlhkoměr v budce ──
	{
		const x = B.x - 0.24, z = B.z - 0.05, y = B.teplomer, deska = mat('teplomer', '#e6c48f'), cerv = mat('teplomer', '#d9252b', { drsnost: 0.4 }), tma = mat('teplomer', INK), bila = mat('teplomer', '#ffffff');
		n.pridej('teplomer', box(x - 0.11, x + 0.11, y - 0.08, y + 0.46, z - 0.02, z), deska); n.pridej('teplomer', box(x - 0.018, x + 0.018, y, y + 0.42, z, z + 0.014), bila);
		n.pridej('teplomer', new SphereGeometry(0.034, 24, 16).translate(x, y, z + 0.03), cerv); n.pridej('teplomer', valec(0.011, y, y + 0.24, x, z + 0.022, 0.011, 16), cerv);
		for (let i = 0; i <= 8; i++) n.pridej('teplomer', box(x + 0.03, x + (i % 2 ? 0.055 : 0.08), y + 0.08 + i * 0.04 - 0.003, y + 0.08 + i * 0.04 + 0.003, z, z + 0.004), tma);
		n.pridej('teplomer', box(x - 0.02, x + 0.02, B.dole, y - 0.08, z - 0.03, z - 0.01), deska);
	}
	const rucka = (() => {
		const x = B.x + 0.24, y = B.teplomer + 0.16, z = B.z - 0.05, ram = mat('vlhkomer', '#a9793f', { drsnost: 0.5 }), bila = mat('vlhkomer', '#ffffff'), tma = mat('vlhkomer', INK);
		n.pridej('vlhkomer', new CylinderGeometry(0.2, 0.2, 0.04, 48).rotateX(TAU / 4).translate(x, y, z), ram); n.pridej('vlhkomer', new CylinderGeometry(0.172, 0.172, 0.006, 48).rotateX(TAU / 4).translate(x, y, z + 0.022), bila);
		for (const [barva, od] of [['#f2b134', TAU / 4], ['#3f8fe0', 0]]) n.pridej('vlhkomer', new TorusGeometry(0.135, 0.014, 8, 24, TAU / 4).rotateZ(od).translate(x, y, z + 0.024), mat('vlhkomer', barva));
		n.pridej('vlhkomer', box(x - 0.02, x + 0.02, B.dole, y - 0.19, z - 0.03, z - 0.01), ram);
		const g = n.skupina('vlhkomer'); g.name = 'rucka'; g.position.set(x, y, z + 0.034); n.pridej('vlhkomer', box(-0.007, 0.007, -0.03, 0.125, -0.004, 0.004), tma, { v: g }); n.pridej('vlhkomer', new SphereGeometry(0.018, 16, 12), tma, { v: g });
		return g;
	})();

	// ── stožár, anemometr, korouhev ──
	const kov = { kov: 0.4, drsnost: 0.45 };
	{
		const m = mat('stozar', '#7d8792', kov); n.pridej('stozar', valec(0.045, 0, T.vyska, T.x, T.z, 0.035), m); n.pridej('stozar', valec(0.14, 0, 0.05, T.x, T.z), m);
		n.pridej('stozar', new CylinderGeometry(0.028, 0.028, 2 * T.rameno, 20).rotateZ(TAU / 4).translate(T.x, T.vyska - 0.03, T.z), m);
		for (const x of [K.x, V.x]) n.pridej('stozar', valec(0.026, T.vyska - 0.058, T.vyska + 0.06, x, T.z), m);
		n.tukaci('stozar', valec(0.1, 0, 2.5, T.x, T.z, 0.1, 12));
	}
	const kriz = n.skupina('kriz'); kriz.name = 'kriz'; kriz.position.set(K.x, K.y, K.z);
	{
		const m = mat('kriz', '#4a5260', kov), sedo = mat('kriz', '#4a5260', { ...kov, oboustranny: true }), oranz = mat('kriz', '#ff7b1c', { oboustranny: true });
		n.pridej('kriz', valec(0.02, T.vyska + 0.06, K.y, K.x, K.z), m); n.pridej('kriz', new SphereGeometry(0.045, 24, 16), m, { v: kriz });
		for (let i = 0; i < 3; i++) { // vypouklá strana misky jde napřed, vítr se opírá do duté
			const g = n.skupina('kriz', { v: kriz }); g.rotation.y = (i * TAU) / 3; if (!i) g.name = 'miska';
			n.pridej('kriz', new CylinderGeometry(0.013, 0.013, K.r - K.miska, 12).rotateZ(TAU / 4).translate((K.r - K.miska) / 2, 0, 0), m, { v: g });
			n.pridej('kriz', new SphereGeometry(K.miska, 32, 16, 0, TAU, 0, TAU / 4).rotateX(-TAU / 4).translate(K.r, 0, 0), i ? sedo : oranz, { v: g });
		}
		n.tukaci('kriz', valec(K.r + 0.1, K.y - 0.12, K.y + 0.12, K.x, K.z, K.r + 0.1, 24));
	}
	const korouhev = n.skupina('korouhev'); korouhev.name = 'korouhev'; korouhev.position.set(V.x, V.y, V.z);
	{
		const m = mat('korouhev', '#c92a2a', { drsnost: 0.5 }), t = mat('korouhev', '#4a5260', kov);
		n.pridej('korouhev', valec(0.02, T.vyska + 0.06, V.y, V.x, V.z), t); n.pridej('korouhev', new SphereGeometry(0.038, 20, 14), t, { v: korouhev });
		n.pridej('korouhev', new CylinderGeometry(0.014, 0.014, 0.56, 12).rotateZ(TAU / 4).translate(-0.02, 0, 0), t, { v: korouhev });
		n.pridej('korouhev', new ConeGeometry(0.055, 0.15, 24).rotateZ(-TAU / 4).translate(0.33, 0, 0), m, { v: korouhev }); // hrot míří proti větru
		n.pridej('korouhev', box(-0.44, -0.2, -0.12, 0.12, -0.008, 0.008), m, { v: korouhev });
		n.tukaci('korouhev', valec(0.42, V.y - 0.14, V.y + 0.14, V.x, V.z, 0.42, 24));
	}

	// ── srážkoměr: plášť má vpředu výřez, uvnitř stojí odměrná nádoba ──
	const lathe = (body, od = 0, uhel = TAU) => new LatheGeometry(body.map(([r, y]) => new Vector2(r, y)), 56, od, uhel).translate(N.x, 0, N.z);
	const VYREZ = 1.0, OTOC = -0.28; // výřez je natočený ke kameře
	const sklo = new MeshStandardMaterial({ color: '#e3f3fb', roughness: 0.15, transparent: true, opacity: 0.32, depthWrite: false, side: DoubleSide });
	const voda = mat('odmerka', '#1c8fdc', { drsnost: 0.25 }), proud = n.efekt(new Mesh(new CylinderGeometry(0.012, 0.012, 1, 10), new MeshBasicMaterial({ color: '#1c8fdc' })));
	let sloupec;
	{
		const m = mat('srazkomer', '#a9b4be', { ...kov, oboustranny: true }), tma = mat('odmerka', INK), t = 0.025;
		n.pridej('srazkomer', lathe([[N.plast, 0], [N.plast, N.hrdlo], [N.plast - t, N.hrdlo], [N.plast - t, 0], [N.plast, 0]], OTOC + VYREZ, TAU - 2 * VYREZ), m);
		for (const s of [-1, 1]) { const u = OTOC + s * VYREZ, r = N.plast - t / 2; n.pridej('srazkomer', new BoxGeometry(0.012, N.hrdlo, t).rotateY(u).translate(N.x + Math.sin(u) * r, N.hrdlo / 2, N.z + Math.cos(u) * r), m); }
		n.pridej('srazkomer', valec(N.plast, 0, 0.05, N.x, N.z, N.plast, 48), m);
		n.pridej('srazkomer', lathe([[0.03, N.strop], [0.03, N.hrdlo], [N.plast, N.hrdlo + 0.23], [N.nalevka, N.vrch], [N.nalevka + 0.015, N.vrch], [N.nalevka + 0.015, N.vrch - 0.03], [N.plast + 0.01, N.hrdlo + 0.2], [0.05, N.hrdlo - 0.02], [0.045, N.strop], [0.03, N.strop]]), m);
		n.pridej('odmerka', valec(N.odmerka + 0.02, 0.05, N.dno, N.x, N.z), mat('odmerka', '#dfe6ec'));
		const s = n.pridej('odmerka', valec(N.odmerka + 0.012, N.dno, N.strop - 0.03, N.x, N.z), sklo); s.renderOrder = 2;
		sloupec = n.pridej('odmerka', new CylinderGeometry(N.odmerka, N.odmerka, 1, 40).translate(0, 0.5, 0), voda); sloupec.name = 'voda'; sloupec.position.set(N.x, N.dno, N.z);
		for (let i = 0; i <= N.dilku; i++) { // stupnice po 1 mm, delší čárka po 5 mm
			const uhel = i % 10 === 0 ? 0.85 : i % 5 === 0 ? 0.62 : 0.4, a = new TorusGeometry(N.odmerka + 0.016, i % 5 ? 0.0028 : 0.0045, 6, 12, uhel).rotateX(-TAU / 4).rotateY(OTOC + 0.6 - TAU / 4 - uhel); // čárky končí na stejném místě vpravo
			n.pridej('odmerka', a.translate(N.x, F.hladina(i), N.z), tma);
		}
	}

	// ── heliograf: koule, držák a proužek papíru ──
	const pas = (r, o0, o1) => { // pás podél dráhy soustředěného světla
		const pos = [], idx = [], D = 72; for (let i = 0; i <= D; i++) { const h = F.DEN.od - 0.45 + ((F.HODIN + 0.9) * i) / D; pos.push(...F.naPapiru(h, o0, r), ...F.naPapiru(h, o1, r)); if (i < D) idx.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2); }
		const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
	};
	const krivka = (o, r) => new TubeGeometry(new CatmullRomCurve3(Array.from({ length: 25 }, (_, i) => new Vector3(...F.naPapiru(F.DEN.od - 0.55 + ((F.HODIN + 1.1) * i) / 24, o, r)))), 72, 0.013, 8);
	const kovova = mat('heliograf', '#8a7440', kov), papir = mat('papir', '#fff6d6', { oboustranny: true, drsnost: 0.9 }), carka = mat('papir', '#7a8794');
	const koule = n.pridej('heliograf', new SphereGeometry(O.r, 48, 32).translate(O.x, O.y, O.z), new MeshStandardMaterial({ color: '#cfe9fb', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.5, depthWrite: false })); koule.renderOrder = 3;
	n.pridej('heliograf', valec(0.2, 0, 0.06, O.x, O.z), kovova); n.pridej('heliograf', valec(0.055, 0.06, 0.8, O.x, O.z), kovova); n.pridej('heliograf', valec(0.09, 0.8, 0.84, O.x, O.z), kovova);
	n.pridej('heliograf', valec(0.022, 0.84, O.y - O.r + 0.01, O.x, O.z), kovova);
	for (const o of [-1, 1]) n.pridej('heliograf', krivka(o * (F.SIRKA_PAPIRU + 0.012), F.OHNISKO), kovova);
	{ const dole = F.naPapiru(12, -(F.SIRKA_PAPIRU + 0.012)); n.pridej('heliograf', new TubeGeometry(new CatmullRomCurve3([new Vector3(O.x, 0.82, O.z), new Vector3(O.x, 0.82, dole[2] - 0.05), new Vector3(...dole)]), 24, 0.02, 10), kovova); }
	n.tukaci('heliograf', new SphereGeometry(O.r + 0.05, 24, 16).translate(O.x, O.y + 0.05, O.z)); n.tukaci('heliograf', valec(0.13, 0, 0.8, O.x, O.z, 0.13, 12));
	n.pridej('papir', pas(F.OHNISKO, -F.SIRKA_PAPIRU, F.SIRKA_PAPIRU), papir);
	const naPas = (h, r, o = 0) => { const d = F.keSlunci(h), a = new Vector3(...F.OSA), k = new Vector3(...d), t = new Vector3().crossVectors(a, k); return new Matrix4().makeBasis(t, a, k).setPosition(...F.naPapiru(h, o, r)); };
	for (let h = F.DEN.od; h <= F.DEN.do; h++) n.pridej('papir', new BoxGeometry(0.004, F.SIRKA_PAPIRU * 2, 0.008).applyMatrix4(naPas(h, F.OHNISKO)), carka);
	const stopa = new InstancedMesh(new BoxGeometry((F.OHNISKO * Math.PI * F.HODIN) / 12 / F.DILKU + 0.002, 0.032, 0.016), mat('papir', '#4a2208', { drsnost: 1 }), F.DILKU); stopa.name = 'stopa'; stopa.frustumCulled = false; n.pridej('papir', stopa);
	const dilek = Array.from({ length: F.DILKU }, (_, i) => naPas(F.DEN.od + ((i + 0.5) * F.HODIN) / F.DILKU, F.OHNISKO)), nic = new Matrix4().makeScale(0, 0, 0);
	stopa.raycast = () => {}; // klepnutí zachytí papír pod ní

	// ── počasí: slunce s paprsky, mraky, kapky, vítr ──
	const slunce = n.efekt(new Group()); slunce.name = 'slunce';
	const zluta = new MeshBasicMaterial({ color: '#ffc21a' }), svetlo = new MeshBasicMaterial({ color: '#ffd84d', transparent: true, opacity: 0.38, depthWrite: false, side: DoubleSide });
	const kotouc = new Mesh(new SphereGeometry(0.24, 32, 20), zluta), dovnitr = new Mesh(new CylinderGeometry(0.17, 0.17, 1, 28, 1, true).translate(0, 0.5, 0), svetlo), kuzel = new Mesh(new CylinderGeometry(0.17, 0.008, 1, 28, 1, true).translate(0, 0.5, 0), svetlo), bodSvetla = new Mesh(new SphereGeometry(0.022, 16, 12), new MeshBasicMaterial({ color: '#ff5a00' }));
	for (let i = 0; i < 10; i++) { const g = new Mesh(new BoxGeometry(0.03, 0.13, 0.03).translate(0, 0.36, 0), zluta); g.rotation.z = (i * TAU) / 10; kotouc.add(g); }
	kotouc.name = 'kotouc'; bodSvetla.name = 'bod'; slunce.add(kotouc, dovnitr, kuzel, bodSvetla);
	const mraky = n.efekt(new Group()), sedy = new MeshStandardMaterial({ color: '#8d99a5', roughness: 1 }); mraky.name = 'mraky';
	for (const [x, z, s] of [[-2.2, -0.3, 1], [-0.95, -0.7, 1.15], [0.3, -0.2, 1.05], [1.45, -0.6, 1.1], [2.3, 0, 0.8]]) for (const [a, b, r] of [[-0.42, 0, 0.3], [0, 0.08, 0.42], [0.42, 0, 0.32]]) { const g = new Mesh(new SphereGeometry(r * s, 28, 18), sedy); g.scale.y = 0.62; g.position.set(x + a * s, 4.05 + b, z); mraky.add(g); }
	const KAPEK = 260, kapky = n.efekt(new InstancedMesh(new BoxGeometry(0.012, 0.13, 0.012), new MeshBasicMaterial({ color: '#1f78c8' }), KAPEK)); kapky.name = 'kapky'; kapky.frustumCulled = false;
	const zlom = (x) => x - Math.floor(x), kde = Array.from({ length: KAPEK }, (_, i) => { // rovnoměrně po celé stanici, část napevno nad srážkoměrem
		const nad = i < 34, u = TAU * zlom(i * 0.618034), r = Math.sqrt(nad ? (i + 0.5) / 34 : zlom(i * 0.754878)) * (nad ? N.nalevka * 0.95 : 2.9), x = (nad ? N.x : -0.1) + r * Math.cos(u), z = (nad ? N.z : 0) + r * Math.sin(u);
		return [x, F.konecKapky(x, z), z, zlom(i * 0.5698403)];
	});
	const SIPEK = 26, modra = new MeshBasicMaterial({ color: '#4d8fc4', transparent: true, opacity: 0.75 });
	const telo = n.efekt(new InstancedMesh(new BoxGeometry(1, 0.016, 0.016).translate(-0.5, 0, 0), modra, SIPEK)), hrot = n.efekt(new InstancedMesh(new ConeGeometry(0.035, 0.11, 10).rotateZ(-TAU / 4), modra, SIPEK)); telo.name = 'vitr'; telo.frustumCulled = hrot.frustumCulled = false;

	// ── výška teploměru: 2 m nad zemí ──
	const kota = n.efekt(new Group()), tmava = new MeshBasicMaterial({ color: INK }), kx = B.x + B.sirka / 2 + 0.3, kz = B.z + 0.35; kota.name = 'kota';
	kota.add(new Mesh(box(kx - 0.01, kx + 0.01, 0.1, B.teplomer - 0.1, kz - 0.01, kz + 0.01), tmava), new Mesh(new ConeGeometry(0.045, 0.13, 16).translate(kx, B.teplomer - 0.065, kz), tmava), new Mesh(new ConeGeometry(0.045, 0.13, 16).rotateZ(Math.PI).translate(kx, 0.065, kz), tmava), new Mesh(box(B.x + B.sirka / 2 + 0.04, kx + 0.07, B.teplomer - 0.008, B.teplomer + 0.008, kz - 0.01, kz + 0.01), tmava));

	// ── popisky: v celé stanici názvy přístrojů, u přiblíženého přístroje to, co měří ──
	const misto = (co) => (s) => slozeno(s) && zaberTed() === co, C = misto('cela'), W = misto('vitr'), D = misto('dest'), S = misto('slunce'), U = misto('uvnitr');
	n.popisek('budka', [B.x, -0.08, B.z + 0.4], INK, C); n.popisek('heliograf', [O.x - 0.3, -0.08, O.z + 0.6], INK, C); n.popisek('srážkoměr', [N.x + 0.5, -0.08, N.z + 0.3], INK, C); n.popisek('anemometr', [K.x - 0.25, K.y + 0.42, K.z], INK, C); n.popisek('korouhev', [V.x + 0.95, V.y - 0.2, V.z], INK, C);
	n.popisek('2 m', [kx + 0.24, 1.05, kz], INK, misto('budka'));
	n.popisek('teploměr', [B.x - 0.32, 1.87, B.z + 0.1], INK, (s) => U(s) && R.otevreni > 0.9); n.popisek('vlhkoměr', [B.x + 0.32, 1.87, B.z + 0.1], INK, (s) => U(s) && R.otevreni > 0.9);
	const otacekTed = () => Math.round((klid && !ted.bezi ? F.uhlovaRychlost(R.vitr) : R.omega * ted.vykon) * 10 / TAU);
	for (let i = 0; i <= F.otacekZa10s(F.NEJSILNEJSI); i++) n.popisek(F.otacky(i), [K.x + 0.05, K.y - 0.42, K.z], MODRA, (s) => W(s) && otacekTed() === i);
	for (const i of [0, 10, 20]) n.popisek(`${i} mm`, [N.x - 0.5, F.hladina(i) + 0.03, N.z + 0.1], INK, D);
	for (let i = 0; i <= F.HODIN * F.MM_ZA_HODINU; i++) n.popisek(`voda: ${i} mm`, [N.x + 0.44, F.hladina(i) + 0.03, N.z + 0.12], MODRA, (s) => D(s) && F.milimetry(R) === i);
	for (const h of [8, 12, 16]) n.popisek(`${h} h`, F.naPapiru(h, h === 12 ? -0.17 : 0, h === 12 ? F.OHNISKO : F.OHNISKO + 0.2), INK, S);
	for (let i = 0; i <= F.HODIN; i++) n.popisek(`stopa: ${F.hodin(i)}`, [O.x, 0.68, O.z + 0.3], HNEDA, (s) => S(s) && F.sviceno(R) === i);

	// ── děj ──
	const dily = popis.dily.map(({ id }) => [id, n.skupina(id).parent]);
	const jednotka = new Vector3(1, 1, 1), osaX = new Vector3(1, 0, 0);
	let posledniKrok = null, stopaKolik = -1, posun = 0, prselo = 0;
	return function obnov(s) {
		ted = s;
		if (s.krok >= 0 && s.vybrane !== posledniKrok) naKrok(model.kroky[s.krok].nastav, s);
		posledniKrok = s.vybrane;
		const rozklada = s.rozlozeniCil > 0, cela = slozeno(s); // rozložená stanice stojí a počasí na ní není vidět
		if (rozklada && s.bezi) { s.bezi = false; s.vykon = 0; n.zmena(); }
		for (const [id, g] of dily) g.position.set(...Q.posun(id, s.rozlozeni));
		zem.scale.x = 1 + 0.25 * s.rozlozeni;
		const dt = s.bezi || s.vykon > 0 ? s.dt * s.vykon : 0;
		if (dt > 0) { F.vitr(R, dt); F.hodiny(R, dt * F.DEN.zaSekundu); }
		else if (klid) { R.korouhev = R.smer; R.otaceni = 0; }
		// dveře se otevřou i na stojící stanici; při rozložení jimi vyjedou přístroje ven
		const cil = R.dvere || rozklada ? 1 : 0; R.otevreni = klid ? cil : R.otevreni + Math.sign(cil - R.otevreni) * Math.min(Math.abs(cil - R.otevreni), s.dt / F.DVERE.doba);
		const e = R.otevreni * R.otevreni * (3 - 2 * R.otevreni), dest = R.pocasi === 'dest';

		// vybraný díl svítí, ostatní zešednou jen mírně; budka zůstane bílá, protože o bílé barvě mluví text
		for (const [id, m] of materialy) { const vyb = s.vybrane.includes(id); if (s.vybrane.length && !vyb) m.color.copy(m.userData.barva).lerp(SEDA, 0.3); if (vyb) { m.emissive.copy(SVIT); m.emissiveIntensity = id === 'budka' ? 0.04 : 0.14; } }

		kriz.rotation.y = R.kriz; korouhev.rotation.y = R.korouhev + Math.PI;
		dvere.forEach((g, i) => { g.rotation.y = (i ? 1 : -1) * e * F.DVERE.uhel[i]; });
		rucka.rotation.z = dest ? -1.05 : 0.35;
		const h = F.hladina(R.mm) - N.dno; sloupec.visible = h > 1e-4; sloupec.scale.y = Math.max(h, 1e-4);
		proud.visible = cela && dest && R.cas < F.DEN.do; if (proud.visible) { proud.scale.y = N.strop - N.dno - h; proud.position.set(N.x, (N.strop + N.dno + h) / 2, N.z); }

		const k = R.stopa.reduce((a, b) => a + b, 0); if (k !== stopaKolik) { stopaKolik = k; for (let i = 0; i < F.DILKU; i++) stopa.setMatrixAt(i, R.stopa[i] ? dilek[i] : nic); stopa.instanceMatrix.needsUpdate = true; }
		slunce.visible = cela && !dest; mraky.visible = kapky.visible = cela && dest;
		if (!dest) {
			v3.set(...F.keSlunci(R.cas)); q.setFromUnitVectors(Y, v3);
			kotouc.position.set(O.x, O.y, O.z).addScaledVector(v3, F.SLUNCE); if (api) kotouc.quaternion.copy(api.kamera.quaternion);
			dovnitr.position.set(O.x, O.y, O.z); dovnitr.quaternion.copy(q); dovnitr.scale.y = F.SLUNCE - 0.2;
			bodSvetla.position.set(...F.naPapiru(R.cas)); kuzel.position.copy(bodSvetla.position); kuzel.quaternion.copy(q); kuzel.scale.y = F.OHNISKO;
		} else {
			prselo += dt * 5.5; const [wx, , wz] = F.kam(R.smer), sk = 0.05 * R.vitr; // silnější vítr kapky víc sklání
			v3.set(-wx * sk, 1, -wz * sk).normalize(); q.setFromUnitVectors(Y, v3);
			for (let i = 0; i < KAPEK; i++) { const [x, y0, z, f] = kde[i], y = 3.95 - zlom(f + prselo / 3.95) * 3.95, o = y - y0; m4.compose(w3.set(x - wx * sk * o, y, z - wz * sk * o), q, jednotka); kapky.setMatrixAt(i, o < 0.07 ? nic : m4); }
			kapky.instanceMatrix.needsUpdate = true;
		}
		{ // šipky větru: letí s větrem, delší = silnější vítr
			posun += dt * R.vitr * 0.8; const [wx, , wz] = F.kam(R.smer), L = 0.1 + 0.1 * R.vitr, fouka = cela && R.vitr > 0; q.setFromUnitVectors(osaX, v3.set(wx, 0, wz)); telo.visible = hrot.visible = fouka;
			if (fouka) for (let i = 0; i < SIPEK; i++) {
				const p = zlom(i * 0.618034 + posun / 5.6) * 5.6 - 2.8, bok = (zlom(i * 0.754878 + 0.2) - 0.5) * 3.6, y = 0.35 + 3.35 * zlom(i * 0.5698403 + 0.11), x = -0.1 + wx * p - wz * bok, z = 0.2 + wz * p + wx * bok, okraj = zaberTed() !== 'cela' && z > (zaberTed() === 'vitr' ? 0.7 : 0.1) ? 0 : Math.min(1, (2.8 - Math.abs(p)) / 0.4); // u přiblíženého přístroje nesmí šipka zakrýt výhled
				telo.setMatrixAt(i, m4.compose(w3.set(x, y, z), q, v3.set(L * okraj, okraj, okraj))); hrot.setMatrixAt(i, m4.compose(w3.set(x + wx * 0.05, y, z + wz * 0.05), q, v3.set(okraj, okraj, okraj)));
			}
			telo.instanceMatrix.needsUpdate = hrot.instanceMatrix.needsUpdate = true;
		}
		kota.visible = cela && zaberTed() === 'budka';
		if (api) { api.scena.environmentIntensity = dest ? 0.6 : 0.75; const [a, b] = model.zaber(); api.ovl.cursor.set(...a.map((x, i) => (x + b[i]) / 2)); }
		model.deje.otacky = otacekTed(); udaje();
		return R.otevreni !== cil;
	};
	function naKrok(k, s) {
		R.pocasi = k.pocasi; R.vitr = k.vitr; R.dvere = k.dvere;
		if (k.otoc) R.smer += TAU / 4;
		if (k.od != null) { F.novyDen(R); const p = R.pocasi; R.pocasi = 'slunce'; F.hodiny(R, k.od); R.pocasi = p; if (klid && !k.od) F.hodiny(R, 4); } // bez pohybu rovnou ukáže výsledek po 4 hodinách
		else if (F.vecer(R)) F.novyDen(R);
		if (klid) s.bezi = false;
	}
}
const zaberTed = () => F.MISTO[ted?.vybrane[0]] ?? 'cela';
let udaje = () => {}, dvere = [];

/** Vlastní ovládání: počasí, vítr, dveře. Zásah zruší krok, ale přiblížený přístroj zůstane před očima. */
function pripoj({ koren, scena, karta }) {
	const s = scena.stav, $ = (v) => koren.querySelector(v), tl = (co) => $(`[data-ms=${co}]`), posuv = tl('vitr'), pis = (co, t) => { const e = $(`[data-udaj=${co}]`); if (e.textContent !== t) e.textContent = t; }, stisk = (co, b) => tl(co).getAttribute('aria-pressed') !== String(b) && tl(co).setAttribute('aria-pressed', b);
	api = scena;
	// přibližujeme i přístroje na kraji stanice: jádro by střed otáčení drželo u středu scény a při oddálení by obraz skočil
	let nejdal = 0;
	Object.defineProperty(scena.ovl, 'maxTargetRadius', { get: () => 6, set() {} }); Object.defineProperty(scena.ovl, 'maxDistance', { get: () => nejdal || Infinity, set(x) { if (Number.isFinite(x)) nejdal = zaberTed() === 'cela' ? x : Math.max(nejdal, x); } });
	udaje = () => {
		pis('cas', `${Math.floor(R.cas + 1e-6)} hodin`); pis('vitr', F.otacky(model.deje.otacky)); pis('mm', `${F.milimetry(R)} mm`); pis('svit', F.hodin(F.sviceno(R)));
		stisk('slunce', R.pocasi === 'slunce'); stisk('dest', R.pocasi === 'dest'); if (koren.dataset.pocasi !== R.pocasi) koren.dataset.pocasi = R.pocasi;
		const t = R.dvere ? 'Zavřít budku' : 'Otevřít budku'; if (tl('dvere').textContent !== t) tl('dvere').textContent = t;
		if (Number(posuv.value) !== R.vitr) posuv.value = R.vitr;
	};
	const sloz = () => { if (s.rozlozeniCil > 0) scena.rozloz(0); }, zrus = () => { if (s.krok >= 0) scena.vyber(null); };
	const zasah = (jed) => { sloz(); if (s.krok >= 0) scena.vyber(s.vybrane[0]); if (jed && !klid) scena.chod(true); karta(); scena.budik(); };
	const co = {
		pocasi(p) { const zmena = R.pocasi !== p; R.pocasi = p; if (F.vecer(R)) F.novyDen(R); if (klid && zmena) F.hodiny(R, 2); zasah(true); },
		den() { F.novyDen(R); zasah(true); },
		dvere() { R.dvere = !R.dvere; scena.vyber(R.dvere ? 'teplomer' : 'budka'); zasah(false); },
		smer() { R.smer += TAU / 4; if (!R.vitr) R.vitr = 2; zasah(true); },
	};
	let misto = 'cela';
	koren.addEventListener('click', (e) => {
		const b = e.target.closest('button'), a = b?.dataset.ms;
		if (a) (a === 'slunce' || a === 'dest' ? co.pocasi(a) : co[a]?.());
		if (b?.dataset.akce === 'vychozi') { scena.vyber(null); karta(); }
		// teploměr a vlhkoměr jsou za dveřmi: kdo si je vybere v seznamu, tomu se budka otevře
		if (b?.dataset.dil && ['teplomer', 'vlhkomer'].includes(s.vybrane[0])) { R.dvere = true; scena.budik(); }
		if (s.rozlozeniCil === 0 && zaberTed() !== misto) { misto = zaberTed(); scena.vychozi(); } // jiný přístroj: kamera se k němu přesune, i když si žák model natočil
	});
	posuv.addEventListener('input', () => { R.vitr = Number(posuv.value); zasah(true); });
	// rozložený model: krok už neplatí, spuštění stanici nejdřív složí
	koren.addEventListener('click', (e) => {
		const b = e.target.closest('button'); if (!b) return;
		if (['sloz', 'rozloz'].includes(b.dataset.akce)) zrus();
		if (b.dataset.akce === 'chod' && !s.bezi) sloz();
	}, true);
	koren.querySelector('.m3-posuv input').addEventListener('input', zrus, true);
	for (const d of scena.model.dily) { // jmenovka sedí na viditelné části dílu
		const [bod, kde] = Q.JMENOVKY[d.id], x = scena.boxDilu(d.id, 1);
		d.stitek = kde; d.stitekPosun = [bod[0] - (x.min.x + x.max.x) / 2, bod[1] - (kde === 'dole' ? x.min.y : x.max.y), bod[2] - (x.min.z + x.max.z) / 2];
	}
	udaje();
}

export const model = { ...popis, postav, pripoj, deje: { stav: R, otacky: 0 }, rychlost: 0.1, zaber: () => Q.zaber(ted?.rozlozeni ?? 0, F.ZABERY[zaberTed()], platno?.clientWidth < 500) };
