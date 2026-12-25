// Slunce, Země, Měsíc: stavba 3D a kreslení. Polohy, stíny a fáze počítá fyzika.js.
import { Mesh, SphereGeometry, CylinderGeometry, ConeGeometry, CircleGeometry, TorusGeometry, BufferGeometry, Float32BufferAttribute, Points, PointsMaterial, Sprite, SpriteMaterial, CanvasTexture, SRGBColorSpace, Group, MeshBasicMaterial, Vector3, Quaternion, Matrix4, Color, BackSide, DoubleSide } from 'three';
import * as F from './fyzika.js';
import { popis } from './popis.js';
import { oziv } from './panel.js';
import { najdi, kolem, OKOLO } from './popisky.js';

const ORANZ = new Color('#ff922b'), HNEDA = new Color('#4a2106'), // vybraný stín musí zůstat tmavý
	 OSA_Y = new Vector3(0, 1, 0);
let R = null, ted = null, kamera = null; // řízení postaveného modelu a poslední stav (kvůli záběru)

/** Povrch osvětlený jen Sluncem ze směru −x; clona = koule, která mu může stínit. Vzhled počítá sám, světla jádra na něj neplatí. */
function osvetli(m, clona, { cervena = false, skvrny = false } = {}) {
	const U = { clona: { value: clona.stred }, rClony: { value: clona.r } };
	m.onBeforeCompile = (s) => {
		Object.assign(s.uniforms, U);
		s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSvet, vNsvet, vMistni;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSvet = (modelMatrix * vec4(position, 1.)).xyz; vNsvet = mat3(modelMatrix) * normal; vMistni = normalize(position);');
		s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vSvet, vNsvet, vMistni; uniform vec3 clona; uniform float rClony;\n${F.GLSL}`)
			.replace('#include <opaque_fragment>', `float den = smoothstep(-.03, .03, -normalize(vNsvet).x), dilSlunce = castSlunce(vSvet, clona, rClony); vec3 zaklad = diffuseColor.rgb;
			${skvrny ? F.SKVRNY.map((q) => `zaklad *= 1. - .17 * smoothstep(-.015, .015, dot(vMistni, vec3(${q.slice(0, 3).map((x) => x.toFixed(4))})) - ${q[3].toFixed(4)});`).join('') : ''}
			vec3 stin = zaklad * ${cervena ? 'vec3(.42, .07, .035)' : 'vec3(.07, .08, .12)'};
			outgoingLight = mix(zaklad * vec3(.075, .09, .15), mix(stin, zaklad, dilSlunce), den);\n#include <opaque_fragment>`);
	};
}
/** Hrubé obrysy světadílů [zeměpisná délka, šířka]. */
const PEVNINY = [
	[-168, 66, -155, 71, -125, 70, -95, 72, -80, 68, -65, 60, -56, 52, -66, 44, -75, 38, -81, 26, -90, 30, -97, 26, -95, 18, -87, 21, -84, 10, -78, 8, -92, 14, -105, 20, -113, 30, -124, 40, -130, 54, -150, 60],
	[-78, 8, -62, 10, -50, 0, -35, -7, -40, -21, -48, -27, -58, -38, -66, -46, -70, -54, -75, -48, -71, -30, -70, -18, -81, -5], [-52, 82, -22, 80, -22, 70, -42, 60, -54, 68],
	[-16, 15, -16, 27, -6, 35, 10, 37, 20, 32, 32, 31, 43, 11, 51, 11, 40, -4, 40, -16, 33, -26, 26, -34, 18, -34, 12, -17, 9, 0, 8, 5, -8, 5], [44, -14, 50, -15, 47, -25, 44, -22],
	[-9, 37, -9, 43, -1, 44, 2, 50, 8, 54, 9, 57, 5, 60, 12, 66, 25, 71, 42, 67, 60, 69, 75, 73, 105, 77, 140, 72, 180, 69, 163, 60, 156, 52, 142, 55, 131, 43, 127, 36, 121, 30, 110, 20, 108, 10, 100, 13, 103, 2, 97, 17, 88, 21, 80, 14, 77, 8, 72, 20, 60, 25, 57, 20, 43, 12, 35, 29, 36, 36, 27, 37, 23, 38, 18, 41, 14, 38, 8, 44, 0, 39],
	[-6, 50, 1, 51, -2, 57, -5, 58], [114, -22, 122, -18, 131, -12, 137, -15, 142, -11, 146, -19, 153, -27, 148, -38, 138, -35, 130, -32, 116, -35], [96, 5, 106, -6, 116, 4, 118, -1, 112, -8, 105, -7], [131, -1, 147, -6, 143, -9], [131, 32, 140, 36, 144, 44, 138, 36],
	[-180, -90, -180, -75, -100, -74, -60, -66, 0, -70, 60, -67, 140, -66, 180, -75, 180, -90],
];
function mapaZeme() {
	const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d');
	g.fillStyle = '#2f86d6'; g.fillRect(0, 0, 1024, 512); g.lineJoin = 'round'; g.lineWidth = 5;
	PEVNINY.forEach((p, i) => { g.fillStyle = g.strokeStyle = i === 2 || i === PEVNINY.length - 1 ? '#eef4f8' : '#5da657'; g.beginPath(); for (let k = 0; k < p.length; k += 2) g.lineTo(((p[k] + 180) / 360) * 1024, ((90 - p[k + 1]) / 180) * 512); g.closePath(); g.fill(); g.stroke(); });
	const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t;
}
/** Klepnutí: průhledné plochy leží až za tělesy, jinak by nešlo klepnout na Měsíc ve stínu. */
const zaTelesy = (m, o) => { m.raycast = function (p, ven) { const z = []; Mesh.prototype.raycast.call(this, p, z); for (const q of z) { q.distance += o; ven.push(q); } }; return m; };

function postav(n) {
	const mat = (id, barva, o) => n.material(id, barva, { kov: 0, drsnost: 1, ...o });
	const zeme0 = { stred: new Vector3(), r: F.RZ }, mesic0 = { stred: new Vector3(), r: F.RM };
	// ── Slunce ──
	const mSlunce = mat('slunce', '#ffd43b'); mSlunce.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = diffuseColor.rgb;\n#include <opaque_fragment>'); };
	n.pridej('slunce', new SphereGeometry(F.RS, 48, 32).translate(F.X_SLUNCE, 0, 0), mSlunce);
	const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 30, 64, 64, 64); gr.addColorStop(0, 'rgba(255,224,102,.75)'); gr.addColorStop(1, 'rgba(255,224,102,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
	const zare = new Sprite(new SpriteMaterial({ map: new CanvasTexture(c), depthWrite: false })); zare.scale.setScalar(F.RS * 3.6); zare.position.set(F.X_SLUNCE, 0, 0); zare.raycast = () => {}; n.efekt(new Group()).add(zare);
	// ── Země ──
	const mZeme = mat('zeme', '#ffffff'); mZeme.map = mapaZeme(); osvetli(mZeme, mesic0);
	const koule = n.pridej('zeme', new Mesh(new SphereGeometry(F.RZ, 64, 40), mZeme)); koule.rotation.y = -1.85;
	// ── Měsíc ──
	const mMesic = mat('mesic', '#f3f0e6'); osvetli(mMesic, zeme0, { cervena: true, skvrny: true });
	const gMesic = n.skupina('mesic'); n.pridej('mesic', new Mesh(new SphereGeometry(F.RM, 48, 32), mMesic), null, { v: gMesic });
	// ── dráha Měsíce a rovina dráhy Země ──
	const mDraha = mat('draha', '#ffa94d'), prstenec = n.skupina('draha'); mDraha.onBeforeCompile = mSlunce.onBeforeCompile;
	const kruh = (r) => new TorusGeometry(F.D, r, 10, 160).rotateX(Math.PI / 2);
	n.pridej('draha', kruh(0.022), mDraha, { v: prstenec }); n.tukaci('draha', kruh(0.13), { v: prstenec });
	// ── průhledné plochy ──
	const pruhledny = (id, barva, strana, sila) => { const m = mat(id, barva); m.side = strana; m.onBeforeCompile = mSlunce.onBeforeCompile; m.userData.sila = sila; return m; };
	const mRovina = pruhledny('rovina', '#91a7ff', DoubleSide, 0.3), mStinZ = pruhledny('stinZeme', '#060916', BackSide, 0.78), mStinM = pruhledny('stinMesice', '#060916', BackSide, 0.78), mPolo = pruhledny('polostin', '#0d1330', BackSide, 0.42), mPoloM = pruhledny('polostin', '#0d1330', BackSide, 0.42);
	const mPruhledne = [mRovina, mStinZ, mStinM, mPolo, mPoloM];
	const rovina = zaTelesy(n.pridej('rovina', new CircleGeometry(4.5, 72).rotateX(-Math.PI / 2), mRovina), 300); rovina.renderOrder = 1;
	/** Plášť stínu podél osy +x od 0 do délky d. */
	const plast = (r0, r1, d) => new CylinderGeometry(r1, r0, d, 56, 1, true).translate(0, d / 2, 0).rotateZ(-Math.PI / 2);
	const DZ = 5.3, st = zaTelesy(n.pridej('stinZeme', plast(F.RZ, F.polomerStinu(F.RZ, F.DS, DZ), DZ), mStinZ), 100); st.renderOrder = 3;
	const pz = zaTelesy(n.pridej('polostin', plast(F.RZ, F.polomerPolostinu(F.RZ, F.DS, DZ), DZ), mPolo), 200); pz.renderOrder = 2;
	const gStinM = n.skupina('stinMesice'), gPoloM = n.skupina('polostin');
	const DM = 3.6, sm = zaTelesy(n.pridej('stinMesice', plast(F.RM, 0, 1), mStinM, { v: gStinM }), 100); sm.renderOrder = 5;
	const pm = zaTelesy(n.pridej('polostin', plast(F.RM, F.polomerPolostinu(F.RM, F.DS - F.D, DM), DM), mPoloM, { v: gPoloM }), 200); pm.renderOrder = 4;

	// ── efekty: světlo, směr pohledu, hvězdy, kroužek vybraného tělesa ──
	const zluta = new MeshBasicMaterial({ color: '#ffd43b' }), paprsky = n.efekt(new Group()); paprsky.name = 'paprsky';
	for (const z of [-2.1, 0, 2.1]) paprsky.add(new Mesh(new CylinderGeometry(0.03, 0.03, 0.6, 8).rotateZ(-Math.PI / 2).translate(-4.75, 0, z), zluta), new Mesh(new ConeGeometry(0.1, 0.25, 14).rotateZ(-Math.PI / 2).translate(-4.35, 0, z), zluta));
	const cara = n.efekt(new Group()), bila = new MeshBasicMaterial({ color: '#ffffff' }); cara.name = 'pohled'; const CAR = 9, delka = F.D - F.RZ - F.RM - 0.16;
	for (let i = 0; i < CAR; i++) cara.add(new Mesh(new CylinderGeometry(0.018, 0.018, (delka / CAR) * 0.55, 6).translate(0, F.RZ + 0.08 + (delka * (i + 0.5)) / CAR, 0), bila));
	const b = []; for (let i = 0; i < 260; i++) { const y = 1 - (2 * (i + 0.5)) / 260, u = i * 2.39996 + Math.sin(i * 12.9) * 0.6, r = Math.sqrt(1 - y * y); b.push(90 * r * Math.cos(u), 90 * y, 90 * r * Math.sin(u)); }
	const gh = new BufferGeometry(); gh.setAttribute('position', new Float32BufferAttribute(b, 3)); const hvezdy = new Points(gh, new PointsMaterial({ color: '#dfe6ff', size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0.7 })); hvezdy.frustumCulled = false; hvezdy.onBeforeRender = (_r, _s, k) => { kamera = k; }; n.efekt(new Group()).add(hvezdy);
	const krouzky = Object.fromEntries([['slunce', F.RS], ['zeme', F.RZ], ['mesic', F.RM]].map(([id, r]) => {
		const o = new Mesh(new TorusGeometry(r * 1.06 + 0.06, 0.025, 8, 72), new MeshBasicMaterial({ color: '#ff922b' })), g1 = n.efekt(new Group()), stred = new Vector3(), kam = new Vector3(), q = new Quaternion(), jedna = new Vector3(1, 1, 1), m4 = new Matrix4();
		o.name = 'krouzek-' + id; o.frustumCulled = false; g1.add(o);
		o.onBeforeRender = (_r, _s, k) => { stred.setFromMatrixPosition(g1.matrixWorld); kam.setFromMatrixPosition(k.matrixWorld); q.setFromRotationMatrix(m4.lookAt(kam, stred, k.up)); o.matrixWorld.compose(stred, q, jedna); };
		return [id, g1];
	})); krouzky.slunce.position.set(F.X_SLUNCE, 0, 0);

	// ── popisky: jdou za tělesy (jádro čte misto při každém snímku); místo v bodech obrazu hledá popisky.js ──
	const M = new Vector3(), P = new Vector3(), blizko = (s) => s.krok === 6, zpredu = () => M.z > 0.4;
	const POPISKY = [
		['Slunce', (s) => s.krok < 4, () => [F.X_SLUNCE + 0.25, 0.25, F.RS]],
		['Země', () => true, () => (zpredu() ? [0, F.RZ + 0.5, 0] : [0, -F.RZ - 0.18, 0])],
		['Měsíc', () => true, () => [M.x, M.y + (mesicDole() ? -F.RM - 0.28 : F.RM + 0.5), M.z]],
		['stín Země', (s) => s.varianta === 'mine' || (s.varianta === 'zatmeni' && !blizko(s)), () => [4.2, zpredu() && ted?.varianta === 'zatmeni' ? 1.25 : -0.8 - 1.1 * F.mez(M.z) * F.mez(M.x), 0]],
		['stín Měsíce', blizko, () => [-1.95, 0.62, 0]],
	], mesicDole = () => zpredu() || (ted?.varianta === 'zatmeni' && M.x < -1.5);
	let mista = {}; const drzi = {}; // strana, na které popisek naposled byl: drží ji, dokud je volná, aby nepřeskakoval
	/** Spočítá místa všech popisků naráz. Jádro kreslí horní hranu popisku 8 bodů nad promítnutým místem. */
	function rozmisti(s) {
		mista = Object.fromEntries(POPISKY.filter((p) => p[1](s)).map(([t, , kde]) => [t, kde()]));
		const e = document.querySelector('[data-m3=slunce-zeme-mesic] .m3-scena'), w = e?.clientWidth, h = e?.clientHeight; if (!w || !h || !kamera) return;
		const naObraz = (v) => { P.set(...v).project(kamera); return [((P.x + 1) / 2) * w, ((1 - P.y) / 2) * h, P.z]; }, nahoru = new Vector3().setFromMatrixColumn(kamera.matrixWorld, 1);
		const kotouc = (x, y, z, r) => { const [a, b, hl] = naObraz([x, y, z]), c = naObraz([x + nahoru.x * r, y + nahoru.y * r, z + nahoru.z * r]); return { x: a, y: b, hl, r: Math.hypot(c[0] - a, c[1] - b) + 1 }; };
		const slunce = kotouc(F.X_SLUNCE, 0, 0, F.RS), zeme = kotouc(0, 0, 0, F.RZ), mesic = kotouc(M.x, M.y, M.z, F.RM), telesa = [slunce, zeme, mesic];
		const velke = e.closest('.szm-velky'), pevne = [...e.querySelectorAll(velke ? '.m3-lupa' : '.szm-nebe, .m3-lupa')].map((q) => [q.offsetLeft, q.offsetTop, q.offsetLeft + q.offsetWidth, q.offsetTop + q.offsetHeight]); pevne.push([0, h - 34, 134, h]); // vlevo dole je „není v měřítku“
		const stitky = new Map([...e.querySelectorAll('.m3-sila')].map((q) => [q.textContent, q]));
		const rozmer = (t) => { const q = stitky.get(t); q.hidden = false; return [q.offsetWidth, q.offsetHeight]; };
		const poloz = (t, kandidati) => { const r = rozmer(t), [x, y, hl] = naObraz(mista[t]), m = najdi(kandidati(r, x, y - 8), r, [...telesa, ...pevne], [w, h]); pevne.push(m.o); P.set((m.x / w) * 2 - 1, 1 - ((m.y + 8) / h) * 2, hl).unproject(kamera); mista[t] = P.toArray(); return m; };
		if (mista.Slunce) { const [a, b] = rozmer('Slunce'), [x, y] = naObraz(mista.Slunce); pevne.push([x - a / 2, y - 8, x + a / 2, y - 8 + b]); } // leží na Slunci záměrně
		const kolemTelesa = (t, k, dole) => { if (drzi[t]?.dole !== dole) drzi[t] = { dole, i: 0 }; const m = poloz(t, (r, _x, y) => { const q = kolem(k, r, dole, y); return [q[drzi[t].i], ...q]; }); if (m.i > 0) drzi[t].i = m.i <= 5 ? m.i - 1 : 0; };
		kolemTelesa('Země', zeme, !zpredu());
		kolemTelesa('Měsíc', mesic, mesicDole());
		for (const t of ['stín Země', 'stín Měsíce']) if (mista[t]) poloz(t, (_r, x, y) => OKOLO.map(([a, b]) => [x + a, y + b]));
	}
	for (const [t] of POPISKY) n.popisek(t, [0, 0, 0], '#2b2a26', function (s) { if (t === 'Slunce') rozmisti(s); if (mista[t]) this.misto.set(...mista[t]); return !!mista[t]; });

	const kv = new Quaternion(), smer = new Vector3(), X = new Vector3(1, 0, 0), osy = new Matrix4(); let minKrok = -1, minVar = null;
	return function obnov(s) {
		// přepnutí varianty zruší krok; jeho díly pak nesmějí dál svítit
		if (minVar !== null && s.varianta !== minVar && minKrok >= 0 && s.krok < 0 && s.vybrane.length) { n.zrusKrok(); n.zmena(); }
		minVar = s.varianta; minKrok = s.krok; ted = s;
		M.set(...F.mistoMesice(s.faze, s.varianta)); gMesic.position.copy(M); mesic0.stred.copy(M);
		const O = F.osyPohledu(s.faze); gMesic.quaternion.setFromRotationMatrix(osy.makeBasis(new Vector3(...O.vpravo), new Vector3(...O.nahoru), new Vector3(...O.kOku)));
		prstenec.rotation.set(s.varianta === 'zatmeni' ? F.SKLON : 0, 0, s.varianta === 'zatmeni' ? 0 : F.SKLON);
		// stín Měsíce míří od (vzdáleného) Slunce
		smer.set(M.x + F.DS, M.y, M.z); const d = smer.length(); kv.setFromUnitVectors(X, smer.normalize());
		for (const q of [gStinM, gPoloM]) { q.position.copy(M); q.quaternion.copy(kv); } gStinM.scale.x = (F.RM * d) / (F.RS - F.RM);
		cara.quaternion.setFromUnitVectors(OSA_Y, smer.copy(M).normalize()); cara.visible = s.varianta === 'faze'; paprsky.visible = s.krok !== 6;
		krouzky.zeme.visible = s.vybrane.includes('zeme'); krouzky.slunce.visible = s.vybrane.includes('slunce'); krouzky.mesic.visible = s.vybrane.includes('mesic'); krouzky.mesic.position.copy(M);
		// barvy drží význam (světlo a stín), proto nešednou; vybraný díl má kroužek nebo oranžovou barvu
		for (const m of [mSlunce, mZeme, mMesic]) { m.color.copy(m.userData.barva); m.emissiveIntensity = 0; }
		mDraha.color.copy(m0(mDraha)); if (s.vybrane.includes('draha')) mDraha.color.set('#ff6b00'); mDraha.emissiveIntensity = 0;
		mPruhledne.forEach((m, i) => { const vyb = s.vybrane.includes(['rovina', 'stinZeme', 'stinMesice', 'polostin', 'polostin'][i]); if (!m.transparent) { m.transparent = true; m.needsUpdate = true; } m.depthWrite = false; m.emissiveIntensity = 0; m.opacity = m.userData.sila; m.color.copy(m0(m)); if (vyb) { m.color.copy(i ? HNEDA : ORANZ); m.opacity = i ? 0.8 : 0.45; } });
		// stín Měsíce je důležitý kolem novu; za Zemí by se pletl se stínem Země, proto tam zmizí (vybraný zůstane)
		const sila = F.mez(0.5 - M.x / 1.5); for (const [m, q, id] of [[mStinM, gStinM, 'stinMesice'], [mPoloM, gPoloM, 'polostin']]) { const k = s.vybrane.includes(id) ? 1 : sila; m.opacity *= k; q.visible = k > 0; }
		R?.ukaz?.(s.faze, s.varianta);
	};
}
const m0 = (m) => m.userData.barva;

// ── záběry ──
const CELEK = { faze: [[-8.2, -3.4, -0.1], [4.2, 5.2, 0.1]], mine: [[-8.2, -2.6, -0.1], [5.4, 5.4, 0.1]], zatmeni: [[-8.2, -3.2, -0.1], [5.4, 5.2, 0.1]] };
const POHLEDY = { faze: [-6, 25], mine: [-4, 9], zatmeni: [-6, 12] };
const KROKY = { 4: { z: [[-4.6, -2.3, -0.1], [5.4, 4.2, 0.1]], p: [-4, 8] }, 5: { z: [[-3.2, -1.7, -0.1], [5.2, 3.6, 0.1]], p: [-10, 14] }, 6: { z: [[-5, -1.4, -0.1], [1.2, 3.1, 0.1]], p: [-26, 14] } };
/** Okénko vlevo nahoře by zakrylo Slunce nebo Měsíc. Záběr proto nechá vlevo místo široké jako okénko; kde by se tím tělesa moc zmenšila (úzká scéna), posune je pod okénko do volného místa dole. */
let okenko = 0; // pravý okraj okénka v px; ve velkém pohledu platí poslední známý
function uhni([a, b]) {
	const e = document.querySelector('[data-m3=slunce-zeme-mesic] .m3-scena'), w = e?.clientWidth, h = e?.clientHeight, o = e?.querySelector('.szm-nebe');
	if (!w || !h || !o) return [a, b];
	if (!o.closest('.szm-velky')) okenko = o.offsetLeft + o.offsetWidth + 10;
	const sx = b[0] - a[0], sy = b[1] - a[1], k = Math.min(w / sx, h / sy) / 1.05, uzsi = Math.min(k, (w - okenko) / sx);
	if ((w - sx * k) / 2 >= okenko) return [a, b];
	if (uzsi > 0.8 * k) return [[a[0] - Math.max(0, (2 * okenko - w) / uzsi + sx), a[1], a[2]], b];
	return [a, [b[0], b[1] + Math.max(0, (0.99 * h) / k - sy), b[2]]];
}
export const model = {
	...popis, postav, rychlost: 0.07, otacekNaCyklus: 1,
	zaber: () => uhni(KROKY[ted?.krok]?.z ?? CELEK[ted?.varianta ?? 'faze']),
	get pohled() { const p = KROKY[ted?.krok]?.p ?? POHLEDY[ted?.varianta ?? 'faze']; return { slozeny: p, rozlozeny: p }; },
	pripoj({ koren, scena, karta }) {
		// jádro drží meze pohledu podle posledního záběru; při přiblížení na krok by kamera skočila
		let nejdal = scena.ovl.maxDistance;
		Object.defineProperties(scena.ovl, { maxDistance: { get: () => nejdal, set: (d) => { nejdal = Math.max(nejdal, d); } }, maxTargetRadius: { get: () => 14, set() {} } });
		const s = scena.stav, p = oziv(koren, {
			jenVesmir: () => s.krok === 4,
			poloha(f) { scena.vyber(null); scena.chod(false); s.vykon = 0; s.cykly = Math.floor(s.cykly) + f; scena.budik(); karta(); },
		});
		R = { ukaz: p.ukaz, prepni: p.prepni, uklid: p.uklid };
		if (s.cykly === 0) s.cykly = 0.13; // začíná se srpkem, na kterém je vidět světlo i stín
		scena.budik();
	},
	uklid() { R?.uklid?.(); R = null; ted = null; kamera = null; },
};
