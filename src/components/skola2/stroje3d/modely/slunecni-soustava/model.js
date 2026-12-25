// Sluneční soustava: stavba 3D těles a jejich pohyb. Dráhy, velikosti a rozvržení počítá data.js, povrchy textury.js, štítky stitky.js.
import {
	Mesh, InstancedMesh, Group, SphereGeometry, IcosahedronGeometry, RingGeometry, BufferGeometry, Float32BufferAttribute, CanvasTexture, SRGBColorSpace, RepeatWrapping,
	MeshBasicMaterial, SpriteMaterial, Sprite, Points, PointsMaterial, PointLight, AdditiveBlending, DoubleSide, Color, Matrix4, Vector2, Vector3, Sphere, Raycaster, Plane,
} from 'three';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import * as D from './data.js';
import { popis, MERITKO } from './popis.js';
import { POVRCHY, REZ, zare } from './textury.js';
import { vytvorStitky } from './stitky.js';

const { TAU, STUPEN, PLANETY } = D, PRECHOD = 0.9; // s, přechod mezi pohledy
const SEDA = new Color('#5d6272'), ORANZ = '#ff922b';
// sklon osy (stupně, otočení kolem směru pohledu), natočení k divákovi [x, y], čím se planeta dívá na diváka, rychlost otáčení (Venuše opačně, sklon 177°)
const OSA = { merkur: [0, 0, 0, 1], venuse: [177, 0, 0, 1], zeme: [-23, 0, -105, 1], mars: [-25, 0, 40, 1], jupiter: [-3, 0, -165, 1.6], saturn: [-27, 14, 0, 1.6], uran: [98, 0, 0, 1.2], neptun: [-28, 0, 60, 1.2] };
const KLIN = [TAU / 8, (3 * TAU) / 8]; // výřez řezu míří k divákovi
const vychoziRychlost = (varianta) => (varianta === 'dalky' ? 6 : 1); // ve Vzdálenostech se planety za měsíc skoro nepohnou, proto půl roku za sekundu
let R = null; // stav právě postaveného modelu

/** Koule s výřezem: souřadnice povrchu sedí s celou koulí, posun = natočení povrchu. */
function kouleSVyrezem(posun) {
	const g = new SphereGeometry(1, 72, 48, KLIN[1], TAU - (KLIN[1] - KLIN[0])), uv = g.attributes.uv;
	for (let i = 0; i < uv.count; i++) uv.setX(i, (KLIN[1] + uv.getX(i) * (TAU - (KLIN[1] - KLIN[0]))) / TAU - posun / TAU);
	return g;
}
/** Plochy řezu: dva půlkruhy, barva podle vzdálenosti od středu. */
function plochyRezu(barvy) {
	const pos = [], bar = [], idx = [], N = 40;
	for (const fi of KLIN) {
		const zac = pos.length / 3;
		barvy.forEach(([ro, b]) => { const c = new Color(b); for (let j = 0; j <= N; j++) { const u = (j / N) * Math.PI, s = ro * Math.sin(u) * 0.999; pos.push(-Math.cos(fi) * s, ro * Math.cos(u) * 0.999, Math.sin(fi) * s); bar.push(c.r, c.g, c.b); } });
		for (let i = 0; i < barvy.length - 1; i++) for (let j = 0; j < N; j++) { const a = zac + i * (N + 1) + j, b = a + N + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
	}
	const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('color', new Float32BufferAttribute(bar, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** Prstenec v rovině rovníku složený z pásů [od, do, barva]. */
function prstenec(pasy, od = 0, uhel = TAU) {
	const pos = [], bar = [], idx = [], N = 96;
	for (const [r0, r1, b] of pasy) {
		const zac = pos.length / 3, c = new Color(b);
		for (let j = 0; j <= N; j++) for (const r of [r0, r1]) { const f = od + (uhel * j) / N; pos.push(-Math.cos(f) * r, 0, Math.sin(f) * r); bar.push(c.r, c.g, c.b); }
		for (let j = 0; j < N; j++) { const a = zac + j * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
	}
	const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('color', new Float32BufferAttribute(bar, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const PASY = {
	saturn: [[1.24, 1.38, '#8f8468'], [1.38, 1.53, '#b9ab84'], [1.53, 1.7, '#e6d6a8'], [1.7, 1.95, '#f2e6c2'], [2.03, 2.2, '#cdbd94'], [2.21, 2.27, '#c2b48e']],
	uran: [[1.62, 1.7, '#7e93a0']],
};

function postav(n) {
	const textury = [], textura = (platno) => { const t = new CanvasTexture(platno); t.colorSpace = SRGBColorSpace; t.wrapS = RepeatWrapping; t.anisotropy = 4; textury.push(t); return t; };
	const povrch = Object.fromEntries(Object.entries(POVRCHY).map(([id, f]) => [id, textura(f())]));
	const planetky = [], barevne = []; // materiály, kterým model sám řídí zešednutí
	const mat = (id, volby = {}, dalsi = {}) => { const m = n.material(id, '#ffffff', { kov: 0, drsnost: 0.85, ...volby }); Object.assign(m, dalsi); barevne.push([id, m]); return m; };

	// ── světlo jde od Slunce; stálé světlo jádra jen zeslabit, aby byla poznat i odvrácená strana ──
	const svetlo = n.efekt(new PointLight('#fff6e4', 3.1, 0, 0)), svet = svetlo.parent;
	for (const o of svet.children) if (o.isDirectionalLight) o.intensity = 0.25; else if (o.isHemisphereLight) o.intensity = 0.5;
	svet.environmentIntensity = 0.3;

	// ── hvězdné pozadí ──
	{ const b = [], h = (i) => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); }; for (let i = 0; i < 260; i++) { const u = h(i) * 2 - 1, f = h(i + 500) * TAU, c = Math.sqrt(1 - u * u); b.push(130 * c * Math.cos(f), 130 * u, 130 * c * Math.sin(f)); }
		const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(b, 3)); n.efekt(new Group()).add(new Points(g, new PointsMaterial({ color: '#8f9bc4', size: 1.4, sizeAttenuation: false }))); }

	// ── tělesa ──
	const koule = new SphereGeometry(1, 72, 48), tela = {};
	const slunceMat = (id) => { const m = n.material(id, '#000000', { kov: 0, drsnost: 1 }); m.emissiveMap = povrch.slunce; return m; };
	const mSlunce = [slunceMat('slunce'), slunceMat('stred')];
	for (const p of PLANETY) {
		const { id } = p, g = n.skupina(id), [sklon, kX, natoceni, rychlost] = OSA[id];
		g.rotation.x = kX * STUPEN; if (id === 'uran') g.rotation.y = 25 * STUPEN; // aby byly vidět prstence
		const osa = n.skupina(id, { v: g }); osa.rotation.z = sklon * STUPEN;
		const m = mat(id, {}, { map: povrch[id] }), toci = n.skupina(id, { v: osa }), rez = n.skupina(id, { v: osa });
		n.pridej(id, new Mesh(koule, m), null, { v: toci }).name = 'koule-' + id;
		n.pridej(id, new Mesh(kouleSVyrezem(natoceni * STUPEN), m), null, { v: rez });
		const [uvnitr, okraj] = REZ[id], pevny = D.KAMENNE.includes(id);
		const vrstvy = pevny ? [[0, uvnitr], [0.9, uvnitr], [0.9, okraj], [1, okraj]] : [[0, uvnitr], [0.25, uvnitr], [0.5, new Color(uvnitr).lerp(new Color(okraj), 0.33)], [0.75, new Color(uvnitr).lerp(new Color(okraj), 0.68)], [1, okraj]];
		n.pridej(id, new Mesh(plochyRezu(vrstvy), mat(id, { oboustranny: true, drsnost: 1 }, { vertexColors: true })), null, { v: rez });
		let prsten = null;
		if (PASY[id]) { const mP = mat(id, { oboustranny: true, drsnost: 1 }, { vertexColors: true }); prsten = n.pridej(id, new Mesh(prstenec(PASY[id]), mP), null, { v: osa }); n.pridej(id, new Mesh(prstenec(PASY[id], KLIN[1], TAU - (KLIN[1] - KLIN[0])), mP), null, { v: rez }); }
		tela[id] = { g, toci, rez, prsten, natoceni: natoceni * STUPEN, rychlost };
	}
	const slunce = n.pridej('slunce', new Mesh(koule, mSlunce[0]), null, { v: n.skupina('slunce') }), gSlunce = slunce.parent;
	const zar = n.efekt(new Group()), mZar = new SpriteMaterial({ map: textura(zare()), blending: AdditiveBlending, depthWrite: false, transparent: true }); zar.add(new Sprite(mZar));
	// pohled Vzdálenosti: Slunce s kamennými planetami je jeden díl, na telefonu by se do nich jednotlivě trefit nedalo
	const stred = { slunce: n.pridej('stred', new Mesh(koule, mSlunce[1]), null) };
	for (const id of D.KAMENNE) stred[id] = n.pridej('stred', new Mesh(koule, mat('stred', {}, { map: povrch[id] })), null);

	// ── dráhy: tenké čáry stálé šířky ──
	const drahy = PLANETY.map((p) => {
		const b = []; for (let i = 0; i <= 240; i++) { const [x, z] = D.bodDrahy(p, (i / 240) * TAU); b.push(x, 0, z); }
		const m = new LineMaterial({ color: '#7d8cc9', linewidth: 1.5, transparent: true, depthWrite: false }), c = n.efekt(new Line2(new LineGeometry().setPositions(b), m)); c.name = 'draha-' + p.id; c.frustumCulled = false; return { id: p.id, c, m };
	});
	// přísluní a odsluní Merkuru
	const body = ['prisluni', 'odsluni'].map((id, i) => { const o = n.efekt(new Mesh(new SphereGeometry(0.13, 20, 12), new MeshBasicMaterial({ color: i ? '#74c0fc' : '#ffa94d' }))); o.name = id; return { id, o, bod: D.bodDrahy(PLANETY[0], i * Math.PI) }; });

	// ── pás planetek ──
	{ let q = 20261224; const h = () => (q = (Math.imul(q, 1664525) + 1013904223) >>> 0) / 4294967296; for (let i = 0; i < D.PAS.pocet; i++) { const a = D.PAS.od + (D.PAS.do - D.PAS.od) * h(); planetky.push({ A: D.PAS.A0 + ((a - D.PAS.od) / (D.PAS.do - D.PAS.od)) * (D.PAS.A1 - D.PAS.A0), T: a ** 1.5, f: h() * TAU, y: (h() - 0.5) * 0.16, r: 0.028 + 0.055 * h() ** 3, o: h() * TAU }); } }
	const pas = new InstancedMesh(new IcosahedronGeometry(1, 0), mat('pas', { drsnost: 1 }), planetky.length); pas.name = 'pas'; pas.frustumCulled = false; n.pridej('pas', pas, null); pas.boundingSphere = new Sphere(new Vector3(), 14);
	barevne.find(([id]) => id === 'pas')[1].userData.barva.set('#d8c3a0');

	// ── kroužek kolem vybraného tělesa ──
	const kruh = new RingGeometry(0.93, 1, 72), mKruh = new MeshBasicMaterial({ color: ORANZ, side: DoubleSide, depthTest: false, transparent: true });
	const krouzky = Object.fromEntries([...PLANETY.map((p) => p.id), 'slunce', 'stred'].map((id) => { const o = n.efekt(new Mesh(kruh, mKruh)); o.name = 'kruh-' + id; o.renderOrder = 5; o.visible = false; return [id, o]; }));

	// ── stav ──
	const TELA = [...PLANETY.map((p) => p.id), 'slunce'], stav = { rozvrzeni: 'obeh', e: 1, rez: false, otaceni: 0, t: 0 };
	const ted = {}, odkud = {}, poloosy = {}, poloosyOd = {}; let pasTed = 1, pasOd = 1, alfa = 1, alfaOd = 1, krokMinule = null;
	const uzke = () => { const w = n.platno.clientWidth, h = n.platno.clientHeight; return !!w && !!h && (w / h < 1.6 || (stav.rozvrzeni === 'zblizka' && h < 400)); }; // na nízkém obrazu jsou planety zblízka menší, ať se k nim vejdou jména
	const PAS_K = { obeh: 1, elipsa: D.ZVETSENI, dalky: 0.165, velikosti: 0.165, slunce: 0.165, zblizka: 0.165 };
	const cilRozvrzeni = (s) => {
		if (s.krok >= 0) return popis.kroky[s.krok].rozvrzeni;
		if (s.varianta === 'velikosti') return s.vybrane.includes('slunce') ? 'slunce' : 'velikosti';
		if (s.varianta === 'obeh' && stav.rozvrzeni === 'elipsa' && !s.vybrane.some((id) => id === 'pas' || D.PLYNNE.includes(id))) return 'elipsa'; // zůstane přiblížené, dokud nevybereš něco mimo obraz
		return s.varianta;
	};
	R = { stav, ted, poloosy, planetky, pas, slunce, tela, prirad: null, uzke, zaber: () => D.zaber(stav.rozvrzeni, uzke()), odelipsuj() { if (stav.rozvrzeni === 'elipsa') zmenRozvrzeni('obeh'); }, uvolni() { textury.forEach((t) => t.dispose()); } };
	function zmenRozvrzeni(r) {
		for (const id in ted) odkud[id] = { p: [...ted[id].p], r: ted[id].r };
		Object.assign(poloosyOd, poloosy); pasOd = pasTed; alfaOd = alfa;
		stav.rozvrzeni = r; stav.e = n.omezeny || !R.scena ? 1 : 0;
		R.scena?.vychozi();
	}

	const m4 = new Matrix4(), sm = new Vector3(), bila = new Color('#ffffff');
	return function obnov(s) {
		if (s.krok >= 0 && s.vybrane !== krokMinule) { krokMinule = s.vybrane; stav.rez = popis.kroky[s.krok].rez; s.rychlost = vychoziRychlost(s.varianta); }
		if (s.krok < 0) krokMinule = null;
		const cil = cilRozvrzeni(s); if (cil !== stav.rozvrzeni) zmenRozvrzeni(cil);
		const u = uzke(); // až po změně rozvržení, závisí na něm
		if (stav.rez && s.varianta === 'zblizka' && (s.bezi || s.vykon > 0)) { s.bezi = false; s.vykon = 0; } // rozříznutá planeta se netočí
		const r = stav.rozvrzeni, sDrahami = D.sDrahami(r), t = Math.max(0, s.cykly); stav.t = t; // jeden cyklus = jeden rok
		if (stav.e < 1) stav.e = Math.min(1, stav.e + s.dt / PRECHOD);
		const e = stav.e * stav.e * (3 - 2 * stav.e), mezi = (a, b) => a + (b - a) * e;
		if (!n.omezeny || s.bezi) stav.otaceni += s.dt * s.vykon * 0.5;

		for (const id of TELA) { const c = D.misto(id, r, t, u), o = odkud[id] ?? c; ted[id] = e >= 1 ? c : { p: c.p.map((x, i) => mezi(o.p[i], x)), r: o.r * (c.r / o.r) ** e }; }
		for (const p of PLANETY) { const c = sDrahami ? D.poloosa(p.id, r) : poloosyOd[p.id] ?? p.A; poloosy[p.id] = mezi(poloosyOd[p.id] ?? c, c); }
		pasTed = mezi(pasOd, PAS_K[r]); alfa = mezi(alfaOd, sDrahami ? 1 : 0);

		// tělesa
		const rezat = stav.rez && s.varianta === 'zblizka', vyber = s.vybrane;
		for (const p of PLANETY) {
			const x = tela[p.id], q = ted[p.id]; x.g.position.set(...q.p); x.g.scale.setScalar(q.r);
			x.toci.rotation.y = x.natoceni + stav.otaceni * x.rychlost; x.toci.visible = !rezat; x.rez.visible = rezat; if (x.prsten) x.prsten.visible = !rezat;
		}
		gSlunce.position.set(...ted.slunce.p); gSlunce.scale.setScalar(ted.slunce.r); gSlunce.rotation.y = stav.otaceni * 0.4;
		for (const id in stred) { stred[id].position.set(...ted[id].p); stred[id].scale.setScalar(ted[id].r); }
		const vidSlunce = s.varianta !== 'zblizka';
		zar.position.set(...ted.slunce.p); zar.scale.setScalar(Math.max(ted.slunce.r * 4.4, 0.5)); zar.visible = vidSlunce && ted.slunce.r < 3;
		if (sDrahami) svetlo.position.set(...ted.slunce.p); else svetlo.position.set(-26, 9, 34);
		// dráhy
		for (const d of drahy) { const v = vyber.includes(d.id) && vyber.length < 8, a = alfa * (r === 'dalky' && D.KAMENNE.includes(d.id) ? 0.6 : 1); d.c.visible = a > 0.01; d.c.scale.setScalar(poloosy[d.id]); d.m.opacity = a; d.m.color.set(v ? ORANZ : '#7d8cc9'); d.m.linewidth = v ? 2.6 : 1.5; }
		for (const b of body) { b.o.visible = r === 'elipsa' && stav.e >= 1; b.o.position.set(b.bod[0] * poloosy.merkur, 0, b.bod[1] * poloosy.merkur); }
		// planetky: každá obíhá svou rychlostí
		if (s.varianta === 'obeh') { planetky.forEach((q, i) => { const f = q.f + (t / q.T) * TAU, A = q.A * pasTed; m4.makeRotationY(q.o).scale(sm.setScalar(q.r * Math.min(1.4, pasTed))).setPosition(Math.cos(f) * A, q.y, -Math.sin(f) * A); pas.setMatrixAt(i, m4); }); pas.instanceMatrix.needsUpdate = true; }

		// vybrané těleso má kroužek, ostatní trochu potemní; barvu planety nic nemění
		for (const [id, m] of barevne) { m.emissiveIntensity = 0; m.color.copy(m.userData.barva); if (vyber.length && !vyber.includes(id)) m.color.lerp(SEDA, 0.5); }
		for (const m of mSlunce) { m.color.set('#000000'); m.emissive.copy(bila); m.emissiveIntensity = 1; }
		const kam = R.scena?.kamera;
		for (const [id, o] of Object.entries(krouzky)) {
			const q = ted[id === 'stred' ? 'slunce' : id], cele = id === 'stred' ? 0.72 : q.r * (id === 'saturn' && s.varianta !== 'velikosti' && s.varianta !== 'zblizka' ? 1.7 : id === 'uran' && s.varianta !== 'zblizka' ? 1.35 : s.varianta === 'zblizka' ? 1.04 : 1.12) + (s.varianta === 'zblizka' ? 0.06 : 0.13);
			o.visible = vyber.includes(id) && R.scena?.videt(R.scena.dily.get(id)) && q.r < 5 && stav.e > 0.5; if (!o.visible) continue;
			o.position.set(...q.p); o.scale.setScalar(cele); if (kam) o.quaternion.copy(kam.quaternion);
		}
		R.prirad?.(s);
		return stav.e < 1;
	};
}

/** Štítky, pruh s měřítkem, čas, tlačítko Řez a přesné klepnutí na malá pohybující se tělesa. */
function pripoj({ koren, scena, karta }) {
	const $ = (v) => koren.querySelector(v), s = scena.stav, { kamera, ovl } = scena, platno = $('canvas'), obal = $('.m3-scena'), stop = new AbortController(), pridane = [];
	const prvek = (druh, trida, kam) => { const el = document.createElement(druh); el.className = trida; kam.append(el); pridane.push(el); return el; };
	const pruh = prvek('p', 'ss-meritko', obal), cas = prvek('p', 'ss-cas', obal), tlRez = prvek('button', 'ss-rez', $('.m3-ovladani'));
	tlRez.type = 'button'; tlRez.textContent = 'Řez'; $('[data-akce=chod]').after(tlRez);
	const stitky = vytvorStitky(obal, popis.dily.slice(0, 8)), rychlosti = $('.m3-rychlost');
	for (const [id, t] of [['slunce', 'Slunce'], ['okraj', 'Slunce, klepni na něj'], ['pas', 'pás planetek'], ['stred', 'Slunce a planety 1 až 4'], ['prisluni', 'přísluní'], ['odsluni', 'odsluní'], ['kamenne', 'Kamenné: pevný povrch'], ['plynne', 'Plynné: bez pevného povrchu']]) stitky.text(id, t);
	R.scena = scena;

	const v = new Vector3(), osa = new Vector3(), osaPohledu = new Vector3();
	/** Střed a poloměr tělesa v bodech obrazu. */
	const naObraz = (p, r = 0) => {
		const w = platno.clientWidth, h = platno.clientHeight; kamera.getWorldDirection(osaPohledu); v.set(...p); const hloubka = osa.copy(v).sub(kamera.position).dot(osaPohledu); v.project(kamera);
		return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h, r: (r * h) / 2 / Math.tan((kamera.fov * STUPEN) / 2) / hloubka, hloubka };
	};
	const videt = (id) => scena.videt(scena.dily.get(id));
	const planety = () => PLANETY.filter((p) => videt(p.id)).map((p) => ({ id: p.id, ...naObraz(R.ted[p.id].p, R.ted[p.id].r) })).filter((q) => q.hloubka > 1);

	let pruhText = '', casText = '';
	R.prirad = () => {
		const { rozvrzeni: r, e } = R.stav, w = platno.clientWidth, h = platno.clientHeight, sD = D.sDrahami(r); if (!w || !h) return;
		const m = MERITKO[s.varianta]; if (m !== pruhText) pruh.textContent = pruhText = m;
		cas.hidden = !sD; const c = 'Uplynulo: ' + D.casSlovy(R.stav.t); if (c !== casText) cas.textContent = casText = c;
		tlRez.hidden = s.varianta !== 'zblizka'; tlRez.setAttribute('aria-pressed', String(R.stav.rez)); rychlosti.hidden = !sD;

		kamera.updateMatrixWorld();
		const T = planety(), sl = naObraz(R.ted.slunce.p, R.ted.slunce.r), jednotka = naObraz([0, 0, 0], 1).r, seznam = [], u = R.uzke();
		const text = (id, p, q = {}) => seznam.push({ id, r: 0, ...naObraz(p), ...q });
		if (e > 0.6) {
			if (r === 'elipsa') D.PLANETY.slice(0, 1).forEach((p) => [['prisluni', 0], ['odsluni', Math.PI]].forEach(([id, E]) => { const [x, z] = D.bodDrahy(p, E); text(id, [x * R.poloosy.merkur, 0, z * R.poloosy.merkur], { r: 6 }); }));
			if (r === 'dalky') seznam.push({ id: 'stred', ...sl, r: jednotka * 0.75, jen: ['pod', 'nad'] });
			if (r === 'zblizka') { const y = D.rada(u); text('kamenne', [-4.6, y + 2.1, 0], { jen: ['stred'], posun: true }); text('plynne', [-4.6, u ? -0.93 : -0.52, 0], { jen: ['stred'], posun: true }); }
			if (r === 'velikosti') text('okraj', [-10.5, 4.9, 0], { jen: ['stred'], posun: true });
			if (r === 'slunce') seznam.push({ id: 'slunce', ...sl, jen: ['stred'] });
		}
		const malo = (r === 'velikosti' && w < 560) || (r === 'zblizka' && h < 230); // jména se sem nevejdou: jen čísla, zato z kterékoli strany
		const vyb = (q) => s.vybrane.includes(q.id), poradi = [...T].reverse().sort((a, b) => vyb(b) - vyb(a));
		for (const q of poradi) {
			// na malém obrazu jsou kamenné planety příliš blízko u sebe: číslo mají jen vybrané
			if (sD && jednotka < 24 && !vyb(q) && D.KAMENNE.includes(q.id)) continue;
			const rr = !vyb(q) ? q.r : r === 'zblizka' ? q.r * 1.04 + 0.06 * jednotka : q.r * 1.15 + 0.14 * jednotka;
			seznam.push({ ...q, r: q.id === 'saturn' && sD ? rr * 1.25 : rr, vybrany: vyb(q), jen: sD || malo ? undefined : r === 'zblizka' ? ['pod'] : ['pod', 'nad'] });
		}
		if (sD && r !== 'dalky') { seznam.push({ id: 'slunce', ...sl, r: sl.r * 1.2, jen: ['pod', 'nad'] }); if (r === 'obeh' && (jednotka > 24 || s.vybrane.includes('pas'))) { const f = 262 * STUPEN, A = 5.12; text('pas', [Math.cos(f) * A, 0, -Math.sin(f) * A], { jen: ['pod', 'stred', 'nad'] }); } }
		const lupa = $('.m3-lupa'), prekazky = [{ x0: lupa.offsetLeft, y0: lupa.offsetTop, x1: lupa.offsetLeft + lupa.offsetWidth, y1: lupa.offsetTop + lupa.offsetHeight }];
		if (sD) prekazky.push({ x0: cas.offsetLeft, y0: cas.offsetTop, x1: cas.offsetLeft + cas.offsetWidth, y1: cas.offsetTop + cas.offsetHeight });
		if (r === 'zblizka' || r === 'velikosti') seznam.sort((a, b) => !!a.posun - !!b.posun); // planety mají přednost před popisky skupin
		stitky.ukaz(seznam, prekazky, [...T, ...(sD ? [{ id: 'slunce', ...sl }] : [])], w, h, malo || r === 'slunce'); // vedle celého Slunce je na jména málo místa, stačí čísla
	};

	// ── klepnutí: rozhoduje vzdálenost prstu od tělesa v obrazu ──
	const paprsek = new Raycaster(), bod = new Vector2(), rovina = new Plane(new Vector3(0, 1, 0), 0), vJadru = scena.dilNa;
	scena.dilNa = (x, y) => {
		kamera.updateMatrixWorld();
		const T = planety().map((q) => ({ ...q, d: Math.hypot(q.x - x, q.y - y) - q.r }));
		if (videt('stred')) { const q = naObraz([0, 0, 0], 0.72); T.push({ id: 'stred', ...q, d: Math.hypot(q.x - x, q.y - y) - q.r }); }
		if (videt('slunce') && R.ted.slunce.r < 5) { const q = naObraz(R.ted.slunce.p, R.ted.slunce.r); T.push({ id: 'slunce', ...q, d: Math.hypot(q.x - x, q.y - y) - q.r }); }
		const uvnitr = T.filter((q) => q.d <= 0).sort((a, b) => a.hloubka - b.hloubka)[0]; if (uvnitr) return uvnitr.id;
		paprsek.setFromCamera(bod.set((x / platno.clientWidth) * 2 - 1, 1 - (y / platno.clientHeight) * 2), kamera);
		for (const [id, o] of [['pas', R.pas], ['slunce', R.slunce]]) if (videt(id) && paprsek.intersectObject(o, false).length) return id;
		const nej = T.sort((a, b) => a.d - b.d)[0]; if (nej && nej.d <= 8) return nej.id;
		if (videt('pas') && paprsek.ray.intersectPlane(rovina, v)) { const A = Math.hypot(v.x, v.z), k = R.stav.rozvrzeni === 'elipsa' ? D.ZVETSENI : 1; if (A > (D.PAS.A0 - 0.12) * k && A < (D.PAS.A1 + 0.12) * k) return 'pas'; }
		return nej && nej.d <= 20 ? nej.id : D.sDrahami(R.stav.rozvrzeni) ? null : vJadru(x, y);
	};

	koren.addEventListener('click', (e) => {
		const b = e.target.closest('button'); if (!b) return;
		if (b.dataset.varianta && b.dataset.varianta !== s.varianta) { scena.vyber(null); R.stav.rez = false; s.rychlost = vychoziRychlost(b.dataset.varianta); }
		if (b.dataset.akce === 'vychozi') R.odelipsuj();
		if (b.dataset.akce === 'vychozi' && s.krok >= 0) scena.vyber(null);
		if (b.dataset.akce === 'chod' && !s.bezi && R.stav.rez && s.varianta === 'zblizka') { R.stav.rez = false; if (s.krok >= 0) scena.vyber(null); } // rozříznuté planety se před otáčením složí
	}, { capture: true, signal: stop.signal });
	tlRez.addEventListener('click', () => { R.stav.rez = !R.stav.rez; if (s.krok >= 0) scena.vyber(null); if (R.stav.rez) scena.chod(false); karta(); scena.budik(); }, { signal: stop.signal });
	// po přepnutí omezeného pohybu nebo písma se štítky přeměří samy; tady jen první vykreslení
	document.fonts?.ready.then(() => { if (!stop.signal.aborted) scena.budik(); });
	R.uklid = () => { stop.abort(); stitky.uklid(); pridane.forEach((x) => x.remove()); rychlosti.hidden = false; };
	ovl.enablePan = false; // posunutý střed by planety odvezl ze záběru
	scena.budik();
}

export const model = {
	...popis, postav, pripoj, rychlost: 1 / 12, // jedna sekunda = jeden měsíc
	zaber: () => R?.zaber() ?? D.zaber('obeh', false),
	get pohled() { const p = [0, D.sDrahami(R?.stav.rozvrzeni ?? 'obeh') ? 42 : 2]; return { slozeny: p, rozlozeny: p }; },
	uklid() { R?.uklid?.(); R?.uvolni(); R = null; },
	get rizeni() { return R; }, // pro zkoušky
};
