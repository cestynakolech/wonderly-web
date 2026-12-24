// Krystal křemíku a dioda: stavba 3D dílů. Polohy atomů, elektronů a děr i jejich děj počítá krystal.js.
import { InstancedMesh, Mesh, Group, BoxGeometry, CylinderGeometry, SphereGeometry, ConeGeometry, TorusGeometry, CircleGeometry, PlaneGeometry, TubeGeometry, CurvePath, LineCurve3, MeshBasicMaterial, Matrix4, Quaternion, Sphere, Vector3, Color, BackSide } from 'three';
import { TAU } from '../../jadro/tvary.js';
import * as K from './krystal.js';
import { popisPro, NASTAVENI } from './popis.js';

const SEDA = new Color('#ccd2d8'), CHLADNA = new Color('#7f9dbd'), HORKA = new Color('#e0704f'), OSA = new Vector3(0, 1, 0);
const BARVY = { n: '#ffb3c1', p: '#ecd6a0', vrstva: '#98a2ac', elektron: '#1c6fe0', dira: '#1b6b2d' };

function postav(n, nastaveni, deje) {
	const V = nastaveni === 'vlastni', dej = V ? K.dejVlastni() : K.dejPrimesi(); deje.dej = dej;
	const materialy = [], mat = (id, b, o) => { const m = n.material(id, b, o); materialy.push([id, m]); return m; };
	const matny = { kov: 0, drsnost: 0.7 }, kov = { kov: 0.7, drsnost: 0.35 };
	const box = (x0, x1, y0, y1, z0, z1) => new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
	const idAtomy = V ? 'atomy' : 'kremik', idE = V ? 'volne' : 'elektrony';

	// ── hromadné tvary: nepoužité kusy leží daleko mimo obraz ──
	const m4 = new Matrix4(), q4 = new Quaternion(), v1 = new Vector3(), v2 = new Vector3(), v3 = new Vector3();
	const hromada = (id, tvar, material, pocet) => { const m = new InstancedMesh(tvar, material, pocet); m.frustumCulled = false; m.boundingSphere = new Sphere(new Vector3(), 2000); n.pridej(id, m); for (let i = 0; i < pocet; i++) skryj(m, i); return m; };
	const skryj = (m, i) => m.setMatrixAt(i, m4.makeScale(0.01, 0.01, 0.01).setPosition(0, -900, 0));
	const poloz = (m, i, p, s = 1) => (s < 0.03 ? skryj(m, i) : m.setMatrixAt(i, m4.makeScale(s, s, s).setPosition(...p)));
	const spoj = (m, i, a, b, s = 1) => { v1.set(...a); v2.set(...b); v3.subVectors(v2, v1); const l = v3.length(); q4.setFromUnitVectors(OSA, v3.divideScalar(l)); m.setMatrixAt(i, m4.compose(v1.add(v2).multiplyScalar(0.5), q4, v3.set(s, l, s))); };

	// ── krystal ──
	const mAtom = mat(idAtomy, '#7f9dbd', { kov: 0.1, drsnost: 0.45 }), gAtom = new SphereGeometry(K.R.atom, 32, 22);
	const atomy = hromada(idAtomy, gAtom, mAtom, 20);
	const primes = V ? {} : { n: hromada('fosfor', gAtom, mat('fosfor', '#f08c00', { kov: 0.1, drsnost: 0.45 }), 2), p: hromada('hlinik', gAtom, mat('hlinik', '#ae3ec9', { kov: 0.1, drsnost: 0.45 }), 2) };
	const vazby = hromada('vazby', new CylinderGeometry(K.R.vazba, K.R.vazba, 1, 10), mat('vazby', '#98a2ac', matny), K.VAZBY.length);
	const idV = V ? 'valencni' : 'vazby', valencni = hromada(idV, new SphereGeometry(K.R.vazebny, 18, 12), mat(idV, '#5b9be6', { kov: 0, drsnost: 0.4 }), K.ELEKTRONY.length + 6);

	// ── volné elektrony se znaménkem − a díry se znaménkem +; natáčejí se ke kameře ──
	const mE = mat(idE, BARVY.elektron, { kov: 0, drsnost: 0.35 }), mBila = mat(idE, '#ffffff', matny), mD = mat('diry', '#ffffff', matny), mZ = mat('diry', BARVY.dira, matny);
	const kE = new SphereGeometry(K.R.volny, 26, 18), kMinus = new BoxGeometry(0.2, 0.055, 0.03).translate(0, 0, K.R.volny), kDisk = new CircleGeometry(K.R.dira, 28).translate(0, 0, 0.09), kKruh = new TorusGeometry(K.R.dira, 0.04, 10, 32).translate(0, 0, 0.09), kP1 = new BoxGeometry(0.22, 0.06, 0.03).translate(0, 0, 0.11), kP2 = new BoxGeometry(0.06, 0.22, 0.03).translate(0, 0, 0.11), kTuk = new SphereGeometry(0.33, 10, 8);
	const elektron = () => { const g = n.skupina(idE); n.pridej(idE, kE, mE, { v: g }); n.pridej(idE, kMinus, mBila, { v: g }); n.tukaci(idE, kTuk, { v: g }); return g; };
	const dira = () => { const g = n.skupina('diry'); n.pridej('diry', kDisk, mD, { v: g }); for (const k of [kKruh, kP1, kP2]) n.pridej('diry', k, mZ, { v: g }); n.tukaci('diry', kTuk, { v: g }); return g; };
	mD.side = 2; const elektrony = Array.from({ length: 6 }, elektron), diry = Array.from({ length: 8 }, dira);
	const rozmisti = (pole, kusy, s0, sceny) => pole.forEach((g, i) => { const k = kusy[i]; g.visible = !!k && k.sila > 0.05; if (!g.visible) return; g.position.set(...sceny(k.p)); g.scale.setScalar(s0 * k.sila); if (deje.kamera) g.quaternion.copy(deje.kamera.quaternion); });

	// ── zdroj: baterie se otáčí kolem svislé osy, takže je vidět výměna pólů ──
	const mDrat = mat('zdroj', '#d9773a', { kov: 0.3, drsnost: 0.45 }), mKov = mat('zdroj', '#c3cad1', kov), mModra = mat('zdroj', '#2f6fbd', matny), mCerv = mat('zdroj', '#d6393f', matny), mZnak = mat('zdroj', '#ffffff', matny), mKul = mat('zdroj', BARVY.elektron, { kov: 0, drsnost: 0.35 });
	const Z = K.ZDROJ, baterie = n.skupina('zdroj'); baterie.position.y = Z.y; baterie.name = 'baterie';
	const valec = (x0, x1, r) => new CylinderGeometry(r, r, x1 - x0, 32).rotateZ(TAU / 4).translate((x0 + x1) / 2, 0, 0);
	n.pridej('zdroj', valec(-Z.x + 0.05, 0, Z.r), mModra, { v: baterie }); n.pridej('zdroj', valec(0, Z.x - 0.05, Z.r), mCerv, { v: baterie });
	for (const s of [-1, 1]) { n.pridej('zdroj', valec(Math.min(s * (Z.x - 0.06), s * (Z.x + 0.05)), Math.max(s * (Z.x - 0.06), s * (Z.x + 0.05)), 0.15), mKov, { v: baterie }); // znaménka zpředu i zezadu
		const zn = s * (Z.r + 0.005); n.pridej('zdroj', box(-0.72, -0.38, -0.045, 0.045, zn - 0.02, zn + 0.02), mZnak, { v: baterie }); n.pridej('zdroj', box(0.38, 0.72, -0.045, 0.045, zn - 0.02, zn + 0.02), mZnak, { v: baterie }); n.pridej('zdroj', box(0.505, 0.595, -0.17, 0.17, zn - 0.02, zn + 0.02), mZnak, { v: baterie }); }
	const [s0, s1] = K.SPINAC, trubka = (body, v, r = 0.055, m = mDrat) => { const c = new CurvePath(); for (let i = 1; i < body.length; i++) c.add(new LineCurve3(new Vector3(...body[i - 1], 0), new Vector3(...body[i], 0))); for (let i = 1; i < body.length; i++) { n.pridej('zdroj', new CylinderGeometry(r, r, Math.hypot(body[i][0] - body[i - 1][0], body[i][1] - body[i - 1][1]), 12).applyQuaternion(new Quaternion().setFromUnitVectors(OSA, new Vector3(body[i][0] - body[i - 1][0], body[i][1] - body[i - 1][1], 0).normalize())).translate((body[i][0] + body[i - 1][0]) / 2, (body[i][1] + body[i - 1][1]) / 2, 0), m, { v }); if (i > 1) n.pridej('zdroj', new SphereGeometry(r, 12, 8).translate(...body[i - 1], 0), m, { v }); } };
	const obvody = {};
	for (const co of V ? ['krystal'] : ['krystal', 'led']) {
		const g = n.skupina('zdroj'), { vlevo, vpravo } = K.OBVOD[co];
		trubka([vlevo[0], [s1, Z.y]], g); trubka([[s0, Z.y], ...vlevo.slice(1)], g); trubka(vpravo.slice(co === 'led' ? 3 : 0), g); if (co === 'led') trubka(vpravo.slice(0, 4), g, 0.035, mKov);
		const cesty = [K.cesta(vlevo), K.cesta(vpravo)], pocty = cesty.map((c) => Math.floor(c.delka / K.ROZTEC));
		const m = new InstancedMesh(new SphereGeometry(0.1, 16, 10), mKul, pocty[0] + pocty[1] + 4); m.frustumCulled = false; m.boundingSphere = new Sphere(new Vector3(), 2000); m.name = 'drat-' + co; n.pridej('zdroj', m, null, { v: g });
		obvody[co] = { g, cesty, m };
	}
	for (const x of [s0, s1]) n.pridej('zdroj', box(x - 0.07, x + 0.07, Z.y - 0.1, Z.y + 0.1, -0.12, 0.12), mKov);
	const paka = n.skupina('zdroj'); paka.position.set(s0, Z.y + 0.08, 0); n.pridej('zdroj', box(0, s1 - s0 + 0.06, -0.03, 0.03, -0.08, 0.08), mKov, { v: paka }); n.tukaci('zdroj', box(s0 - 0.2, s1 + 0.2, Z.y - 0.25, Z.y + 0.45, -0.2, 0.2));
	const elektrody = n.skupina('zdroj'); for (const s of [-1, 1]) n.pridej('zdroj', box(Math.min(s * K.XK, s * (K.XK + 0.18)), Math.max(s * K.XK, s * (K.XK + 0.18)), -1.3, 1.3, -1.1, 1.1), mKov, { v: elektrody });

	// ── kousek diody: ze všech stran je vidět dovnitř (kreslí se jen vzdálené stěny) ──
	let vrstvy = null, led = null;
	if (!V) {
		const { y, z } = K.BLOK, stena = (sx, sy, rx, ry, p) => new PlaneGeometry(sx, sy).rotateX(rx).rotateY(ry).translate(...p);
		const tunel = (id, barva, hrana) => { const g = n.skupina(id), m = mat(id, barva, { kov: 0, drsnost: 0.85 }), mh = mat(id, hrana, matny); for (const s of [stena(1, 2 * y, 0, 0, [0.5, 0, -z]), stena(1, 2 * y, 0, Math.PI, [0.5, 0, z]), stena(1, 2 * z, -TAU / 4, 0, [0.5, -y, 0]), stena(1, 2 * z, TAU / 4, 0, [0.5, y, 0])]) n.pridej(id, s, m, { v: g }); // hrany, ať má kousek tvar
			for (const a of [-1, 1]) for (const b of [-1, 1]) n.pridej(id, box(0, 1, a * y - 0.035, a * y + 0.035, b * z - 0.035, b * z + 0.035), mh, { v: g }); return g; };
		vrstvy = { n: tunel('typn', BARVY.n, '#cf5f7e'), p: tunel('typp', BARVY.p, '#ab8740'), h: tunel('hradlova', BARVY.vrstva, '#5c656e') };
		const C = K.CIP, gl = {}; for (const [k, id, a, b, barva] of [['n', 'typn', -C.y, 0, BARVY.n], ['p', 'typp', 0, C.y, BARVY.p]]) { gl[k] = n.skupina(id); n.pridej(id, box(-C.x, C.x, a, b, -C.z, C.z), mat(id, barva, matny), { v: gl[k] }); }
		gl.h = n.skupina('hradlova'); n.pridej('hradlova', box(-C.x - 0.01, C.x + 0.01, -1, 1, -C.z - 0.01, C.z + 0.01), mat('hradlova', BARVY.vrstva, matny), { v: gl.h });
		// pouzdro: zadní půlka, rotační těleso kolem svislé osy
		const osa = n.skupina('pouzdro'); osa.rotation.z = TAU / 4;
		const kopule = (r, od, kam) => Array.from({ length: 13 }, (_, i) => { const u = od + ((kam - od) * i) / 12; return [0.2 + r * Math.sin(u), r * Math.cos(u)]; });
		const profil = [[-1.95, 0], [-1.95, 2.05], [-1.7, 2.05], [-1.7, 1.85], ...kopule(1.85, 0, TAU / 4).slice(0, -1), [2.05, 0], [1.88, 0], ...kopule(1.68, TAU / 4, 0).slice(1), [-1.62, 1.68], [-1.62, 0]];
		const mP = mat('pouzdro', '#ffe08a', { kov: 0, drsnost: 0.35 });
		n.rotacni('pouzdro', profil, mP, { v: osa, od: Math.PI, do: TAU }); // plocha řezu tmavší žlutou místo cihlové
		const mRez = osa.children.find((c) => c.material !== mP).material; mRez.userData.barva.set('#e0a100');
		const misky = n.skupina('zdroj'); n.pridej('zdroj', box(-1.25, 1.25, -0.98, -C.y, -0.7, 0.7), mKov, { v: misky });
		const svetlo = n.efekt(new Group()), mZ1 = new MeshBasicMaterial({ color: '#ffd43b', transparent: true, depthWrite: false, opacity: 0, side: BackSide }), mPap = new MeshBasicMaterial({ color: '#f59f00' }); svetlo.name = 'svetlo';
		const zar = new Mesh(new SphereGeometry(2.12, 36, 24), mZ1); zar.position.y = 0.2; svetlo.add(zar);
		for (const u of [8, 40, 72, 108, 140, 172]) { const a = (u * TAU) / 360, p = new Mesh(new CylinderGeometry(0.05, 0.05, 0.36, 10), mPap); p.position.set(2.45 * Math.cos(a), 0.2 + 2.45 * Math.sin(a), 0); p.rotation.z = a - TAU / 4; svetlo.add(p); }
		const jiskry = Array.from({ length: 4 }, () => n.efekt(new Mesh(new SphereGeometry(0.3, 18, 12), new MeshBasicMaterial({ color: '#fff3bf', transparent: true, depthWrite: false }))));
		led = { gl, osa, misky, svetlo, mZ1, mP, mRez, jiskry };
	}

	// ── šipky pohybu: modrá elektrony, zelená díry ──
	const sipka = (barva, x) => { const g = n.efekt(new Group()), m = new MeshBasicMaterial({ color: barva }); g.add(new Mesh(new CylinderGeometry(0.05, 0.05, 0.85, 12).rotateZ(TAU / 4).translate(-0.15, 0, 0), m), new Mesh(new ConeGeometry(0.15, 0.34, 18).rotateZ(-TAU / 4).translate(0.42, 0, 0), m)); g.position.set(x, -2.3, 0); return g; };
	const sE = sipka(BARVY.elektron, 1.7), sD = sipka(BARVY.dira, -1.7); sE.name = 'sipka-elektrony'; sD.name = 'sipka-diry';

	// ── popisky ──
	const MODRA = '#1558b0', ZELENA = '#1b6b2d', CERV = '#c92a2a', INK = '#2b2a26', ORANZ = '#a33c00';
	const st = { tece: false, elektronu: false, der: false, otoceno: false, pocet: 0, zapojeno: false };
	n.popisek('− pól', [-2.75, -1.75, 0], MODRA, () => !st.otoceno); n.popisek('+ pól', [2.75, -1.75, 0], CERV, () => !st.otoceno);
	n.popisek('+ pól', [-2.75, -1.75, 0], CERV, () => st.otoceno); n.popisek('− pól', [2.75, -1.75, 0], MODRA, () => st.otoceno);
	n.popisek('elektrony', [1.7, -2.6, 0], MODRA, () => sE.visible); n.popisek('díry', [-1.7, -2.6, 0], ZELENA, () => sD.visible);
	if (V) for (const [k, t] of [[0, 'žádný volný elektron'], [1, '1 volný elektron, 1 díra'], [2, '2 volné elektrony, 2 díry'], [3, '3 volné elektrony, 3 díry'], [4, '4 volné elektrony, 4 díry']]) n.popisek(t, [-2.6, 2.95, 0], INK, () => st.pocet === k);
	else {
		const u = (i, dy) => { const p = K.doSceny(K.ATOMY[i].p); return [p[0], p[1] + dy, p[2]]; }, je = (...x) => (s) => x.includes(s.varianta);
		for (const [v, t, b] of [['n', 'fosfor', ORANZ], ['p', 'hliník', '#862e9c']]) { n.popisek(t, u(K.PRIMES[0], -0.42), b, je(v)); n.popisek(t, u(K.PRIMES[1], 0.75), b, je(v)); }
		n.popisek('typ N: volné elektrony navíc', [-2.4, 2.95, 0], INK, je('n')); n.popisek('typ P: díry navíc', [-2.6, 2.95, 0], INK, je('p'));
		n.popisek('typ N', [-2.2, 1.65, 0], '#a61e4d', je('dioda')); n.popisek('typ P', [2.2, 1.65, 0], '#6b4e16', je('dioda')); n.popisek('hradlová vrstva', [0, 1.65, 0], INK, je('dioda'));
		n.popisek('typ P', [-1.75, 0.5, 0.6], '#6b4e16', je('led')); n.popisek('typ N', [-1.75, -0.3, 0.6], '#a61e4d', je('led'));
		n.popisek('propustný směr: proud prochází', [-2.4, 2.95, 0], '#2b6b1f', (s) => s.varianta === 'dioda' && !st.otoceno); n.popisek('závěrný směr: proud neprochází', [-2.4, 2.95, 0], CERV, (s) => s.varianta === 'dioda' && st.otoceno);
		n.popisek('propustný směr: LED svítí', [-2.5, 2.95, 0], '#2b6b1f', (s) => s.varianta === 'led' && !st.otoceno); n.popisek('závěrný směr: LED nesvítí', [-2.5, 2.95, 0], CERV, (s) => s.varianta === 'led' && st.otoceno);
	}

	// ── děj ──
	const mira = { sousede: 0, elektrony: 0, paka: 0, bat: 0, teplo: 0 };
	const barvaAtomu = new Color(), stred = new Set([K.STRED, ...K.SOUSEDE]);
	let klic = null, krokMinule = -1;
	return function obnov(s) {
		const kr = s.krok >= 0 ? NASTAVENI[nastaveni].kroky[s.krok] : null, vkroku = s.krok !== krokMinule && !!kr;
		if (vkroku) s.proud = V ? kr.zdroj : !!kr.otoceno; // krok si zapojení nastaví sám, pak ho smí změnit tlačítko
		krokMinule = s.krok;
		const zapojeno = V ? s.proud : kr ? kr.zdroj : true, otoceno = !V && s.proud, novy = [s.varianta, zapojeno, otoceno].join();
		if (V) dej.nastav({ teplota: s.varianta, zdroj: zapojeno }); else dej.nastav({ varianta: s.varianta, otoceno, zapojeno });
		if (vkroku && V && !kr.preskok && !kr.zdroj) dej.znovu();
		if (vkroku && V && kr.preskok) { if (!dej.pocet()) for (let i = 0; i < 60; i++) dej.krok(1 / 60); for (const p of dej.pary) p.do = 0; }
		if (s.omezeny && (novy !== klic || vkroku) && klic !== null) for (let i = 0; i < 110 || (i < 260 && dej.snimek().preskoky.length); i++) dej.krok(1 / 60); // bez pohybu: rovnou ustálený stav, kdy žádný elektron právě nepřeskakuje
		klic = novy;
		const dt = s.dt * s.vykon; if (dt > 0) for (let zbyva = dt; zbyva > 1e-6; zbyva -= 1 / 60) dej.krok(Math.min(zbyva, 1 / 60));

		// plynulé přechody vzhledu běží i ve stojícím modelu
		let hybe = false; const k = s.omezeny ? 1 : 1 - Math.exp(-s.dt / 0.12), jdi = (co, cil) => { const r = cil - mira[co]; if (Math.abs(r) < 0.004) mira[co] = cil; else { mira[co] += r * k; hybe = true; } return mira[co]; };
		const du = jdi('sousede', kr?.duraz === 'sousede' ? 1 : 0), de = jdi('elektrony', kr?.duraz === 'elektrony' ? 1 : 0);
		paka.rotation.z = (1 - jdi('paka', zapojeno ? 1 : 0)) * 0.55; baterie.rotation.y = jdi('bat', otoceno ? 1 : 0) * Math.PI;
		const teplo = V ? jdi('teplo', { studeny: 0, zahraty: 0.55, horky: 1 }[s.varianta]) : 0;

		const mrizka = V || s.varianta === 'n' || s.varianta === 'p', co = s.varianta === 'led' ? 'led' : 'krystal', v = dej.snimek();
		st.tece = V ? zapojeno && dej.pocet() > 0 : dej.tece(); st.otoceno = otoceno; st.zapojeno = zapojeno; st.pocet = V ? dej.pocet() : 0;
		deje.snimek = v; deje.st = st;

		// jádro nevybrané díly silně zešedí; tady stačí méně, elektrony a díry zůstávají barevné vždy
		if (V) { barvaAtomu.copy(CHLADNA).lerp(HORKA, teplo); mAtom.userData.barva.copy(barvaAtomu); if (!s.vybrane.length || s.vybrane.includes(idAtomy)) mAtom.color.copy(barvaAtomu); }
		if (s.vybrane.length) for (const [id, m] of materialy) if (!s.vybrane.includes(id)) m.color.copy(m.userData.barva).lerp(SEDA, id === idE || id === 'diry' || m === mKul || m === mCerv || m === mModra || (id === 'pouzdro' && dej.sviti() > 0) ? 0 : 0.4);

		// oranžový svit jádra by z modré udělal fialovou a ze zelené olivovou: vybraný díl se místo toho zvětší a ostatní zešednou
		for (const [id, m] of materialy) if (id !== 'zdroj' && id !== 'pouzdro' || m === mKul || m === mCerv || m === mModra || m === mZnak) m.emissiveIntensity = 0;
		const vyb = (id) => (s.vybrane.includes(id) ? 1 : 0), vA = 1 + 0.12 * vyb(idAtomy) * (1 - du), vV = 1 + 0.25 * Math.max(de, vyb(idV)), vB = 1 + 0.5 * vyb('vazby') * (1 - de);
		const P = v.atomy.map(K.doSceny), maly = (i) => (stred.has(i) ? 1 + 0.12 * du : 1 - 0.55 * du);
		P.forEach((p, i) => { const pr = K.PRIMES.indexOf(i), kde = !V && pr >= 0 ? primes[s.varianta] : null; if (mrizka && !kde) poloz(atomy, i, p, maly(i) * vA); else skryj(atomy, i); if (mrizka && kde) poloz(kde, pr, p, 1.12 + 0.12 * vyb(s.varianta === 'n' ? 'fosfor' : 'hlinik')); });
		K.VAZBY.forEach((b, i) => { if (!mrizka) return skryj(vazby, i); const a = P[b.atom], c = b.soused >= 0 ? P[b.soused] : K.mix(a, K.doSceny(v.atomy[b.atom].map((x, j) => x + b.smer[j])), 0.55), ma = b.atom === K.STRED || b.soused === K.STRED; spoj(vazby, i, a, c, (ma ? 1 + 0.9 * du : 1 - 0.6 * du) * vB); });
		v.elektrony.forEach((e, i) => { const b = K.ELEKTRONY[i], ma = b.atom === K.STRED || b.soused === K.STRED; if (!mrizka || e.chybi) skryj(valencni, i); else poloz(valencni, i, K.doSceny(e.p), vV * (ma ? 1 : 1 - 0.55 * du)); });
		for (let i = 0; i < 6; i++) { const e = v.preskoky[i]; if (mrizka && e) poloz(valencni, 80 + i, K.doSceny(e.p), 1.35); else skryj(valencni, 80 + i); }
		for (const m of [atomy, vazby, valencni, primes.n, primes.p]) if (m) m.instanceMatrix.needsUpdate = true;
		const stejne = (p) => p, me = s.varianta === 'led' ? 0.8 : 1, kam = mrizka ? K.doSceny : stejne;
		rozmisti(elektrony, v.volne, me * (1 + 0.18 * vyb(idE)), kam); rozmisti(diry, v.diry, me * (1 + 0.18 * vyb('diry')), kam);

		// drát: elektrony jdou od záporného pólu, na zvednuté páce žádné nejsou
		elektrody.visible = co !== 'led';
		for (const [id, o] of Object.entries(obvody)) {
			o.g.visible = id === co; if (id !== co) continue; let i = 0;
			for (const c of o.cesty) { const N = Math.floor(c.delka / K.ROZTEC), roz = c.delka / N; // celý počet roztečí: na obou koncích zároveň jeden zmizí a jeden přibude
				for (let j = 0; j < N; j++) { const d = ((((j + 0.5 + dej.drat / K.ROZTEC) * roz) % c.delka) + c.delka) % c.delka, [x, y] = c.misto(d), naPace = y === Z.y && x > s0 + 0.02 && x < s1 - 0.02; poloz(o.m, i++, [x, y + (naPace ? 0.08 : 0), 0], naPace && !(zapojeno && mira.paka > 0.95) ? 0 : Math.min(1, d / 0.12, (c.delka - d) / 0.12)); } }
			while (i < o.m.count) skryj(o.m, i++); o.m.instanceMatrix.needsUpdate = true;
		}
		const smer = otoceno ? -1 : 1, sip = st.tece && co !== 'led';
		sE.visible = sip && s.varianta !== 'p'; sD.visible = sip && s.varianta !== 'n'; sE.scale.x = smer; sD.scale.x = -smer;

		if (!V) {
			const h = dej.vrstva(), jeD = s.varianta === 'dioda', jeL = s.varianta === 'led';
			for (const g of Object.values(vrstvy)) g.visible = jeD; for (const g of Object.values(led.gl)) g.visible = jeL; led.osa.visible = led.misky.visible = jeL;
			if (jeD) { vrstvy.n.position.x = -K.XK; vrstvy.n.scale.x = K.XK - h; vrstvy.h.position.x = -h; vrstvy.h.scale.x = 2 * h; vrstvy.p.position.x = h; vrstvy.p.scale.x = K.XK - h; }
			if (jeL) led.gl.h.scale.y = h;
			const sv = dej.sviti(); led.svetlo.visible = jeL && sv > 0.02; led.mZ1.opacity = 0.3 * sv; if (jeL) { led.mRez.color.copy(led.mRez.userData.barva); led.mRez.emissiveIntensity = 0; led.mP.emissive.set(s.vybrane.includes('pouzdro') ? '#ff7a00' : '#ffc400'); led.mP.emissiveIntensity = Math.max(0.55 * sv, s.vybrane.includes('pouzdro') ? 0.2 : 0); }
			led.jiskry.forEach((j, i) => { const z = v.zablesky?.[i]; j.visible = !!z && z.sila > 0.02; if (j.visible) { j.position.set(...z.p); j.material.opacity = 0.9 * z.sila; j.scale.setScalar(0.6 + 0.8 * (1 - z.sila)); } });
		}
		return hybe;
	};
}

/** Vlastní ovládání: přepnutí krystal rozhýbe a zruší krok, aby po něm nic starého nesvítilo. */
function pripoj({ koren, scena }, deje) {
	const s = scena.stav; deje.kamera = scena.kamera; scena.proud(false);
	koren.addEventListener('click', (e) => {
		const b = e.target.closest('button'); if (!b) return;
		const jinam = b.dataset.varianta && b.dataset.varianta !== s.varianta, proud = b.dataset.akce === 'proud';
		if (!jinam && !proud) return;
		if (s.krok >= 0) scena.vyber(null);
		if (jinam && popisPro(deje.nastaveni).proud === 'Otočit zdroj') scena.proud(false); // každý druh začíná se zdrojem ve výchozí poloze
		if (!s.omezeny) { scena.chod(true); s.vykon = Math.max(s.vykon, 0.6); } // změna je vidět hned
	}, true);
}

export function modelPro(nastaveni = 'vlastni') {
	const deje = { nastaveni, kamera: null };
	return { ...popisPro(nastaveni), deje, postav: (n) => postav(n, nastaveni, deje), pripoj: (x) => pripoj(x, deje), rychlost: 0.25, zaber: () => K.ZABER };
}
export const model = modelPro('vlastni');
