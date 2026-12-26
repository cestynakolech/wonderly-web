// Družice kolem Země: stavba 3D dílů a kreslení. Dráhy, síly a doby počítá vypocet.js. Délky jsou v poloměrech Země.
import { Mesh, Group, BoxGeometry, CylinderGeometry, ConeGeometry, SphereGeometry, TorusGeometry, CapsuleGeometry, CircleGeometry, BufferGeometry, Float32BufferAttribute, Points, PointsMaterial, MeshBasicMaterial, CanvasTexture, SRGBColorSpace, Vector3 } from 'three';
import * as V from './vypocet.js';
import { popisPro, BARVY, NAPISY, DETI, VETY, VYZVY, spoj } from './popis.js';

const OSA = new Vector3(0, 1, 0), TAU = Math.PI * 2, valec = (r, l, d = 16) => new CylinderGeometry(r, r, l, d), kvadr = (w, h, d, x = 0, y = 0, z = 0) => new BoxGeometry(w, h, d).translate(x, y, z);
/** Šipka dlouhá přesně l od místa a. Kreslí se přes ostatní díly, aby byla vidět i uvnitř Země. */
function sipka(n, barva, r) {
	const g = n.efekt(new Group()), m = new MeshBasicMaterial({ color: barva, depthTest: false, transparent: true }), t = new Mesh(valec(r, 1, 12).translate(0, 0.5, 0), m), h = new Mesh(new ConeGeometry(r * 3, r * 6.4, 16).translate(0, -r * 3.2, 0), m), kam = new Vector3(); g.add(t, h); g.name = 'sipka'; t.renderOrder = h.renderOrder = 10;
	return { g, dej(a, smer, l, kdy = true) { const k = Math.min(1, l / (r * 8)), hl = r * 6.4 * k; g.userData.l = l; g.visible = kdy && l > 0.01; if (!g.visible) return; g.position.set(...a); g.quaternion.setFromUnitVectors(OSA, kam.set(...smer).normalize()); h.scale.setScalar(k); h.position.y = l; t.scale.y = Math.max(1e-3, l - hl * 0.9); } };
}
/** Cedulka, kterou model hýbe: dej(místo, kdy). */
const MERENI = { dalsi: 0 }; // kolik snímků ještě potřebují čerstvě zobrazené cedulky, než se změří
/** Cedulka se středem v zadaném bodě. `pul(x, y)` = kolik místa zabere půl cedulky ve směru (x, y); velikost se změří jednou pro každou velikost plátna. */
function cedulka(n, text, barva) {
	const c = { misto: [0, 0, 0], kdy: false }, t = spoj(text); let el = null, klic = '', w = t.length * 7.5, h = 20, pokusy = 0;
	n.popisek(t, c.misto, barva, function () { this.misto.set(...c.misto); return c.kdy; });
	const px = () => (n.platno.clientHeight || 270) / 3.75;
	const zmer = () => {
		const k = n.platno.clientWidth + '×' + n.platno.clientHeight; if (k === klic) return;
		el ??= [...n.platno.closest('[data-m3]').querySelectorAll('.m3-popisky > .m3-sila')].find((e) => e.textContent === t) ?? null;
		if (el?.offsetWidth) { w = el.offsetWidth; h = el.offsetHeight; klic = k; pokusy = 0; } else if (pokusy++ < 5) MERENI.dalsi = 1; else { klic = k; pokusy = 0; }
	};
	const dej = (misto, kdy) => { c.kdy = kdy; if (!kdy) return; zmer(); c.misto.splice(0, 3, misto[0], misto[1] + (h / 2 - 8) / px(), misto[2]); }; // jádro dává horní hranu 8 px nad bod
	dej.pul = (x, y) => (Math.abs(x) * w + Math.abs(y) * h) / 2 / px(); return dej;
}
/** Trubička podél bodů [x, y] v rovině obrazu; po úsecích, aby šla nakreslit jen část. */
const STEN = 6;
function trubka(body, r) {
	const pos = [], nor = [], idx = [];
	body.forEach((b, i) => { const a = body[Math.max(0, i - 1)], c = body[Math.min(body.length - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, nx = -(c[1] - a[1]) / l, ny = (c[0] - a[0]) / l; for (let j = 0; j < STEN; j++) { const u = (j / STEN) * TAU, q = [nx * Math.cos(u), ny * Math.cos(u), Math.sin(u)]; nor.push(...q); pos.push(b[0] + q[0] * r, b[1] + q[1] * r, q[2] * r); if (i) { const p = (i - 1) * STEN, k = (j + 1) % STEN; idx.push(p + j, p + STEN + j, p + k, p + k, p + STEN + j, p + STEN + k); } } });
	const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}
/** Hrubé obrysy světadílů [zeměpisná délka, šířka], kreslené vlastním kódem. */
const PEVNINY = [
	[-168, 66, -125, 70, -95, 72, -65, 60, -56, 52, -75, 38, -81, 26, -97, 26, -87, 21, -78, 8, -105, 20, -124, 40, -130, 54, -150, 60],
	[-78, 8, -50, 0, -35, -7, -48, -27, -66, -46, -70, -54, -75, -48, -70, -18, -81, -5], [-52, 82, -22, 80, -22, 70, -42, 60, -54, 68],
	[-16, 15, -16, 27, -6, 35, 10, 37, 32, 31, 43, 11, 51, 11, 40, -4, 40, -16, 26, -34, 18, -34, 9, 0, 8, 5, -8, 5], [44, -14, 50, -15, 47, -25, 44, -22],
	[-9, 37, -9, 43, 2, 50, 9, 57, 5, 60, 25, 71, 60, 69, 105, 77, 180, 69, 163, 60, 142, 55, 121, 30, 108, 10, 97, 17, 88, 21, 77, 8, 72, 20, 57, 20, 43, 12, 35, 29, 36, 36, 23, 38, 14, 38, 8, 44, 0, 39],
	[-6, 50, 1, 51, -5, 58], [114, -22, 131, -12, 142, -11, 153, -27, 148, -38, 130, -32, 116, -35], [96, 5, 106, -6, 118, -1, 112, -8, 116, 4], [131, 32, 140, 36, 144, 44, 138, 36],
	[-180, -90, -180, -75, -60, -66, 60, -67, 180, -75, 180, -90],
];
function mapaZeme() {
	const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d');
	g.fillStyle = '#2f86d6'; g.fillRect(0, 0, 1024, 512); g.lineJoin = 'round'; g.lineWidth = 6;
	PEVNINY.forEach((p, i) => { g.fillStyle = g.strokeStyle = i === 2 || i === PEVNINY.length - 1 ? '#eef4f8' : '#5da657'; g.beginPath(); for (let k = 0; k < p.length; k += 2) g.lineTo(((p[k] + 180) / 360) * 1024, ((90 - p[k + 1]) / 180) * 512); g.closePath(); g.fill(); g.stroke(); });
	const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t;
}
function hvezdy(n) {
	const b = []; for (let i = 0; i < 260; i++) { const y = 1 - (2 * (i + 0.5)) / 260, u = i * 2.39996 + Math.sin(i * 12.9) * 0.6, r = Math.sqrt(1 - y * y); b.push(90 * r * Math.cos(u), 90 * y, 90 * r * Math.sin(u)); }
	const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(b, 3)); const p = new Points(g, new PointsMaterial({ color: '#dfe6ff', size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0.7 })); p.frustumCulled = false; return n.efekt(p);
}

/** Postavička vysoká asi v, nohama v počátku. */
function postavicka(n, id, g, v, barva) {
	const m = n.material(id, barva, { kov: 0, drsnost: 0.8 }), kuze = n.material(id, '#f1c9a5', { kov: 0, drsnost: 0.8 }), vlasy = n.material(id, '#5c3d2e', { kov: 0, drsnost: 0.9 }), tma = n.material(id, '#343a40', { kov: 0, drsnost: 0.8 }), q = (t, h) => n.pridej(id, t.scale(v, v, v), h, { v: g });
	q(new CapsuleGeometry(0.13, 0.2, 6, 16).translate(0, 0.52, 0), m); q(new SphereGeometry(0.125, 20, 14).translate(0, 0.87, 0), kuze); q(new SphereGeometry(0.135, 20, 10, 0, TAU, 0, 1.25).translate(0, 0.885, -0.01), vlasy);
	for (const x of [-0.045, 0.045]) q(new SphereGeometry(0.018, 8, 6).translate(x, 0.87, 0.12), tma);
	for (const x of [-1, 1]) { q(new CapsuleGeometry(0.052, 0.27, 4, 10).translate(0, -0.15, 0).rotateZ(x * 0.12).translate(x * 0.07, 0.4, 0), m); q(kvadr(0.1, 0.06, 0.16, x * 0.1, 0.03, 0.02), tma); }
	return { m, kuze, ruka: (x, uhel) => { q(new CapsuleGeometry(0.042, 0.24, 4, 10).translate(0, -0.13, 0).rotateZ(uhel).translate(x * 0.14, 0.64, 0), m); q(new SphereGeometry(0.05, 10, 8).translate(x * 0.14 + Math.sin(uhel) * 0.31, 0.64 - Math.cos(uhel) * 0.31, 0), kuze); } };
}
/** Malá sonda s panely; počátek uprostřed. */
function sonda(n, barva) {
	const g = n.skupina('sonda'), m = n.material('sonda', barva, { kov: 0.3, drsnost: 0.5 }), p = n.material('sonda', '#4263eb', { kov: 0.2, drsnost: 0.4 }), s = n.material('sonda', '#e9ecef', { kov: 0.3, drsnost: 0.4 }), q = (t, h) => n.pridej('sonda', t, h, { v: g });
	q(kvadr(0.1, 0.1, 0.1), m); for (const x of [-1, 1]) { q(kvadr(0.05, 0.012, 0.012, x * 0.07), s); q(kvadr(0.12, 0.075, 0.012, x * 0.15), p); } q(new ConeGeometry(0.035, 0.03, 16, 1, true).rotateX(Math.PI).translate(0, 0.075, 0), s);
	n.tukaci('sonda', new SphereGeometry(0.17, 12, 8), { v: g }); return g;
}
/** Stanice zvenku: nosník, moduly a panely. */
function staniceZvenku(n) {
	const g = n.skupina('stanice'), m = n.material('stanice', '#dee2e6', { kov: 0.3, drsnost: 0.5 }), p = n.material('stanice', '#4263eb', { kov: 0.2, drsnost: 0.4 }), q = (t, h) => n.pridej('stanice', t, h, { v: g });
	q(kvadr(0.4, 0.018, 0.018), m); q(new CapsuleGeometry(0.032, 0.12, 6, 14).rotateZ(TAU / 4), m); q(new CapsuleGeometry(0.026, 0.1, 6, 14).rotateX(TAU / 4), m);
	for (const x of [-0.18, -0.12, 0.12, 0.18]) for (const y of [-1, 1]) q(kvadr(0.045, 0.1, 0.008, x, y * 0.065), p);
	n.tukaci('stanice', kvadr(0.48, 0.3, 0.2), { v: g }); return g;
}

// ── uvnitř stanice nebo lodi: přední stěna je sejmutá ───────────────────────
const RM = 1.1, LM = 3.2, PODLAHA = -0.78, RV = 7, STRED_V = -RV - 1.75, XK = 0.8;
function uvnitr(n, popis, mapa) {
	const lod = popis.nastaveni === 'druzice', g = n.skupina('stanice'), plast = n.material('stanice', '#ced4da', { kov: 0.1, drsnost: 0.7, oboustranny: true }), tm = n.material('stanice', '#868e96', { kov: 0.3, drsnost: 0.5 }), podl = n.material('stanice', '#adb5bd', { kov: 0.1, drsnost: 0.8 }), okno = n.material('stanice', '#15254f', { kov: 0, drsnost: 0.3 }), panel = n.material('stanice', '#4263eb', { kov: 0.2, drsnost: 0.4 }), q = (t, m) => n.pridej('stanice', t, m, { v: g });
	q(new CylinderGeometry(RM, RM, LM, 40, 1, true, Math.PI / 2, Math.PI).rotateZ(TAU / 4), plast);
	for (const x of [-LM / 2, LM / 2]) { q(new TorusGeometry(RM, 0.05, 10, 60).rotateY(TAU / 4).translate(x, 0, 0), tm); q(new CircleGeometry(RM, 40).rotateY(TAU / 4).translate(x, 0, 0), plast); }
	q(kvadr(LM, 0.05, 1.1, 0, PODLAHA - 0.025, -0.2), podl);
	for (const x of [-0.95, 0]) { q(new CircleGeometry(0.2, 32).translate(x, 0.32, -0.98), okno); q(new TorusGeometry(0.21, 0.03, 8, 36).translate(x, 0.32, -0.98), tm); }
	if (lod) { q(new CylinderGeometry(0.35, RM, 0.7, 40).rotateZ(-TAU / 4).translate(LM / 2 + 0.35, 0, 0), tm); q(new CylinderGeometry(0.3, 0.5, 0.45, 30).rotateZ(-TAU / 4).translate(-LM / 2 - 0.25, 0, 0), tm); }
	else for (const x of [-1, 1]) { q(kvadr(0.5, 0.06, 0.06, x * (LM / 2 + 0.25)), tm); q(kvadr(0.75, 1.7, 0.03, x * (LM / 2 + 0.8)), panel); q(kvadr(0.03, 1.7, 0.05, x * (LM / 2 + 0.8)), tm); }
	const k = n.skupina('kosmonaut'), telo = new Group(); telo.position.y = -0.55; k.add(telo); const f = postavicka(n, 'kosmonaut', telo, 1.05, '#4dabf7'); f.ruka(-1, -1.2); f.ruka(1, 1.5);
	n.tukaci('kosmonaut', kvadr(0.7, 1.15, 0.4), { v: k });
	let vaha = null;
	if (popis.dily.some((d) => d.id === 'vaha')) { vaha = n.skupina('vaha'); const z = n.material('vaha', '#ffd43b', { kov: 0, drsnost: 0.6 }), b = n.material('vaha', '#ffffff', { kov: 0, drsnost: 0.5 }), c = n.material('vaha', '#212529', { kov: 0, drsnost: 0.6 }), w = (t, m) => n.pridej('vaha', t, m, { v: vaha }); vaha.position.set(XK, PODLAHA, 0.05); const C = 0.19; w(kvadr(0.62, 0.17, 0.5, 0, 0.085), z); w(kvadr(0.2, 0.13, 0.02, C, 0.085, 0.25), b); w(new TorusGeometry(0.036, 0.009, 8, 24).scale(0.75, 1.15, 1).translate(C, 0.085, 0.265), c); n.tukaci('vaha', kvadr(0.7, 0.26, 0.6, 0, 0.09), { v: vaha }); }
	const mz = n.material('zeme', '#ffffff', { kov: 0, drsnost: 1 }); mz.map = mapa; const gz = n.skupina('zeme'); gz.position.y = STRED_V; n.pridej('zeme', new SphereGeometry(RV, 96, 60).rotateY(-1.85), mz, { v: gz });
	const co = lod ? 'loď' : 'stanici', sS = sipka(n, BARVY.F, 0.035), sK = sipka(n, BARVY.F, 0.035), cS = cedulka(n, `síla na ${co}`, NAPISY.F), cK = cedulka(n, 'síla na kosmonauta', NAPISY.F), nazev = lod ? 'Loď' : 'Stanice';
	return {
		skupiny: [g, k, vaha, gz].filter(Boolean),
		kresli(s, sip) {
			const u = s.faze * TAU, x = XK + 0.12 * Math.sin(3 * u), y = 0.16 + 0.1 * Math.sin(2 * u); gz.rotation.z = u; k.position.set(x, y, 0.1); k.rotation.z = 0.25 - V.OTOCKY * u;
			const dolu = (a) => [-a[0], STRED_V - a[1], 0]; sS.dej([-0.45, 0.05, 0.1], dolu([-0.45, 0.05]), DELKA, sip); sK.dej([x, y, 0.1], dolu([x, y]), DELKA, sip);
			cS([-0.53 - cS.pul(1, 0), -0.4, 0.1], sip); cK([1.25, -1.22, 0.1], sip); return nazev;
		},
		skryj() { sS.g.visible = sK.g.visible = false; cS(null, false); cK(null, false); },
	};
}

const DELKA = 0.75, ZR = 0.25, RR = Math.sqrt(1 - ZR * ZR); // délka šipky pro sílu na povrchu; děti stojí kousek blíž k divákovi, aby byly vidět všechny
const ZABERY = { dolu: [[-1.62, -1.62, -0.1], [1.62, 1.62, 0.1]], obeh: [[-1.6, -1.5, -0.1], [1.6, 1.6, 0.1]], vyska: [[-1.2, -1.05, -0.1], [1.2, 2.3, 0.1]], vrh: [[-1.6, -1.5, -0.1], [1.6, 1.7, 0.1]], uvnitr: [[-2.45, -2.1, -0.1], [2.45, 1.3, 0.1]] };
const UZKY_VRH = [[-1.6, -1.5, -0.1], [2.5, 1.7, 0.1]]; // na telefonu stojí Země víc vlevo, vpravo dole jsou tlačítka přiblížení
const POHLEDY = { dolu: [8, 8], obeh: [14, 12], vyska: [14, 10], vrh: [14, 12], uvnitr: [0, 6] };

function postav(n, popis, deje) {
	deje.platno = n.platno;
	const ma = (id) => popis.dily.some((d) => d.id === id), jeVar = (id) => popis.varianty.some((v) => v.id === id), barva = (id) => popis.dily.find((d) => d.id === id).barva, mapa = mapaZeme(), nebe = hvezdy(n);
	const mz = n.material('zeme', '#ffffff', { kov: 0, drsnost: 1 }); mz.map = mapa; const zeme = n.skupina('zeme'); n.pridej('zeme', new SphereGeometry(1, 64, 40).rotateY(-1.85), mz, { v: zeme });
	const stred = n.efekt(new Mesh(new SphereGeometry(0.045, 16, 12), new MeshBasicMaterial({ color: '#ffffff', depthTest: false, transparent: true }))); stred.renderOrder = 11; const cStred = cedulka(n, 'střed Země', NAPISY.tma);
	const sF = sipka(n, BARVY.F, 0.022), cF = cedulka(n, 'gravitační síla', NAPISY.F), kresli = {};
	const dovnitr = uvnitr(n, popis, mapa);

	if (jeVar('dolu')) {
		const deti = n.skupina('deti'), sily = [], micky = [], bila = n.material('micky', '#ffffff', { kov: 0, drsnost: 0.6 }), D = 0.23; // míček padá stranou od dítěte
		V.STRANY.forEach((s, i) => {
			const g = new Group(), stoj = new Group(); g.rotation.z = -i * (TAU / 4); stoj.position.set(0, RR, ZR); stoj.rotation.x = Math.asin(ZR); g.add(stoj); deti.add(g);
			postavicka(n, 'deti', stoj, 0.5, DETI[s][1]).ruka(1, 1.75); n.tukaci('deti', kvadr(0.26, 0.56, 0.2, 0, 0.27), { v: stoj });
			const f = n.pridej('deti', new CapsuleGeometry(0.021, 0.12, 4, 10).translate(0, -0.065, 0).rotateZ(-0.35).translate(-0.07, 0.32, 0), n.material('deti', DETI[s][1], { kov: 0, drsnost: 0.8 }), { v: stoj }); f.name = 'ruka';
			const m = n.skupina('micky'); n.pridej('micky', new SphereGeometry(V.MIC, 20, 14), bila, { v: m }); n.tukaci('micky', new SphereGeometry(0.11, 10, 8), { v: m }); micky.push(m); sily.push(sipka(n, BARVY.F, 0.02));
		});
		let uhel = null, cilMin = null;
		kresli.dolu = (s, sip) => {
			const cil = V.STRANY.indexOf(deje.n.strana) * (TAU / 4); let r = 0; if (cilMin === null) uhel = cil; cilMin = cil;
			r = ((cil - uhel + Math.PI) % TAU + TAU) % TAU - Math.PI; const k = s.omezeny || Math.abs(r) < 0.004 ? 1 : 1 - Math.exp(-Math.min(s.dt, 0.05) * 7); uhel += r * k; // Země se plynule dotočí na vybranou stranu
			zeme.rotation.z = deti.rotation.z = uhel;
			micky.forEach((m, i) => { const u = uhel - i * (TAU / 4) - D, h = 1 + V.micVeFazi(i, s.faze).v, sm = [-Math.sin(u) * RR, Math.cos(u) * RR, ZR], p = sm.map((x) => x * h); m.position.set(...p); sily[i].dej(p, sm.map((x) => -x), 0.5, sip); });
			cF([0.08 - cF.pul(1, 0), 0.78, 0.5], sip); return { dotaci: k < 1 };
		};
		kresli.dolu.uklid = () => { zeme.rotation.z = 0; for (const q of sily) q.g.visible = false; };
	}
	if (jeVar('obeh')) {
		const st = staniceZvenku(n), body = Array.from({ length: 161 }, (_, i) => { const u = (i / 160) * TAU; return [V.DRAHA_STANICE * Math.sin(u), V.DRAHA_STANICE * Math.cos(u)]; }); n.pridej('draha', trubka(body, 0.009), n.material('draha', '#a5d8ff', { kov: 0, drsnost: 0.6 })); n.tukaci('draha', trubka(body, 0.05));
		kresli.obeh = (s, sip) => { const q = V.obehVeFazi(s.faze); st.position.set(q.x, q.y, 0); st.rotation.z = -q.u; silaNa(q, sip); return q; };
		kresli.obeh.skupina = st;
	}
	if (ma('sonda')) {
		const so = sonda(n, barva('sonda'));
		if (jeVar('vyska')) {
			const c1000 = cedulka(n, 'Fg = 1 000 N', NAPISY.F), cFg = cedulka(n, 'Fg', NAPISY.F), cM = cedulka(n, 'm = 100 kg', NAPISY.tma);
			kresli.vyska = (s, sip) => { const q = V.vyskaVeFazi(s.faze), l = DELKA * q.F; so.position.set(0, q.d, 0); sF.dej([0, q.d, 0], [0, -1, 0], l, sip); const y = q.d - l * 0.6; c1000([0.17 + c1000.pul(1, 0), y, 0], sip && q.dole); cFg([0.17 + cFg.pul(1, 0), y, 0], sip && !q.dole); cM([0.76, q.d + 0.16, 0], true); return q; };
			kresli.vyska.uklid = () => { c1000(null, false); cFg(null, false); cM(null, false); };
		}
		if (jeVar('vrh')) {
			const seda = n.material('draha', '#868e96', { kov: 0, drsnost: 0.8 }), vybr = n.material('draha', '#dbe4ff', { kov: 0, drsnost: 0.6 }), barevna = new MeshBasicMaterial({ color: '#3bc9db' }), N = 200, cary = {};
			for (const id of Object.keys(V.RYCHLOSTI)) { const b = V.draha(id, N); cary[id] = { cela: n.pridej('draha', trubka(b, 0.007), seda), ulet: n.efekt(new Mesh(trubka(b, 0.018), barevna)) }; n.tukaci('draha', trubka(b, 0.045)); }
			const sV = sipka(n, BARVY.v, 0.02), cV = cedulka(n, 'směr letu', NAPISY.v), prach = n.efekt(new Group()), mp = new MeshBasicMaterial({ color: '#e9d8b4', transparent: true }); for (let i = 0; i < 9; i++) { const u = (i / 9) * TAU, o = new Mesh(new SphereGeometry(0.035, 10, 8), mp); o.position.set(Math.cos(u) * 0.1, 0.02 + 0.03 * (i % 3), Math.sin(u) * 0.1); prach.add(o); }
			kresli.vrh = (s, sip) => {
				const id = deje.n.rychlost, q = { ...V.vrhVeFazi(id, s.faze), id }, u = Math.atan2(q.x, q.y); deje.vrh = q; so.position.set(q.x, q.y, 0); so.rotation.z = -u;
				for (const [k, c] of Object.entries(cary)) { c.cela.material = k === id ? vybr : seda; c.cela.scale.z = k === id ? 1.6 : 1; c.ulet.visible = k === id && q.cast > 0; c.ulet.geometry.setDrawRange(0, Math.round(q.cast * N) * STEN * 6); }
				silaNa(q, sip); const v = Math.hypot(q.vx, q.vy), lv = 0.45 * v; sV.dej([q.x, q.y, 0], v ? [q.vx, q.vy, 0] : [1, 0, 0], lv, sip && v > 0); const tx = q.vx / (v || 1), ty = q.vy / (v || 1), kus = lv + 0.2 + cV.pul(tx, ty); cV([q.x + tx * kus, Math.min(1.56, q.y + ty * kus), 0], sip && v > 0);
				prach.visible = q.dopadlo; prach.position.set(q.x, q.y, 0).multiplyScalar(1 / 1.05); prach.rotation.z = -u; prach.scale.setScalar(0.6 + 2.2 * q.prach); mp.opacity = 0.9 * (1 - q.prach); return q;
			};
			kresli.vrh.uklid = () => { sV.g.visible = prach.visible = false; for (const c of Object.values(cary)) c.ulet.visible = false; cV(null, false); };
		}
	}
	/** Síla na těleso v rovině dráhy: míří do středu Země, délka podle gravitačního zákona. */
	function silaNa(q, sip) {
		const l = DELKA * q.F, r = q.d - l * 0.75, sx = q.x / q.d, sy = q.y / q.d, vedle = 0.15 + cF.pul(sy, sx), pod = 0.13 + cStred.pul(sx, sy); sF.dej([q.x, q.y, 0], [-q.x, -q.y, 0], l, sip);
		cF([sx * r - sy * vedle, sy * r + sx * vedle, 0], sip); cStred([-sx * pod, -sy * pod, 0], sip); // cedulka síly vedle šipky, cedulka středu na opačné straně než těleso
	}

	const koren = n.platno.closest('[data-m3]'), pole = ['hlavni', 'veta'].map((k) => koren.querySelector(`[data-dr=${k}]`)), volby = [...koren.querySelectorAll('[data-dr-volba]')], tlacitka = ['strana', 'rychlost'].flatMap((k) => [...koren.querySelectorAll(`[data-dr-${k}]`)].map((b) => [k, b]));
	const CYKLY = { dolu: () => V.CYKLUS_MICE, obeh: () => V.CYKLUS_OBEHU, vyska: () => V.CYKLUS_VYSKY, vrh: () => V.cyklusVrhu(deje.n.rychlost), uvnitr: () => V.CYKLUS_UVNITR }, MA_VOLBU = { strana: 'dolu', rychlost: 'vrh' };
	let krok = -1, minule = null;
	return function obnov(s) {
		if (s.krok !== krok) { krok = s.krok; if (krok >= 0) Object.assign(deje.n, popis.kroky[krok].nastav); }
		const id = s.varianta, ven = id !== 'uvnitr', sip = s.proud, zmena = minule !== null && Math.abs(s.cykly - minule) > 1e-9, jede = s.bezi || zmena; minule = s.cykly; deje.varianta = id; deje.jede = jede;
		deje.cyklus = CYKLY[id](); if (koren.dataset.drOkno !== (ven ? 'ven' : 'uvnitr')) koren.dataset.drOkno = ven ? 'ven' : 'uvnitr';
		zeme.visible = stred.visible = ven; stred.visible = ven && sip; cStred([id === 'dolu' ? -Math.max(0, cStred.pul(1, 0) - 0.4) : 0, -0.07 - cStred.pul(0, 1), 0], ven && sip); // u dětí uhne vlevo před šipkou zprava
		 for (const g of dovnitr.skupiny) g.visible = !ven; if (kresli.obeh) kresli.obeh.skupina.visible = id === 'obeh'; nebe.rotation.z = ven ? 0 : s.faze * TAU;
		for (const [k, f] of Object.entries(kresli)) if (k !== id) f.uklid?.();
		if (!ven || id === 'dolu') sF.g.visible = false; if (!ven || id === 'vyska') cF(null, false);
		const q = ven ? kresli[id](s, sip) : {}, co = ven ? null : dovnitr.kresli(s, sip); if (ven) dovnitr.skryj();
		VETY[id](q, jede, co).forEach((t, i) => { t = spoj(t); if (pole[i].textContent !== t) pole[i].textContent = t; });
		for (const v of volby) { const h = MA_VOLBU[v.dataset.drVolba] !== id; if (v.hidden !== h) v.hidden = h; }
		for (const [k, b] of tlacitka) { const p = String(b.getAttribute('data-dr-' + k) === deje.n[k]); if (b.getAttribute('aria-pressed') !== p) b.setAttribute('aria-pressed', p); }
		const mer = MERENI.dalsi > 0; MERENI.dalsi = 0; return zmena || mer || !!q.dotaci; // ještě jeden snímek po zastavení, aby věty nemluvily o pohybu
	};
}

export function modelPro(nastaveni = 'druzice') {
	const popis = popisPro(nastaveni), deje = { n: { ...popis.vychoziNastaveni }, cyklus: 4, varianta: popis.vychoziVarianta, jede: false };
	const pripoj = ({ koren, scena, karta }) => {
		// jiný pohled má jiný záběr: vrátí se výchozí, i když si ho žák předtím natočil
		const s = scena.stav, puvodni = scena.krok, prepni = scena.varianta, naZacatek = (bezi) => { scena.chod(bezi); s.cykly = Math.floor(s.cykly + 1e-3); s.faze = 0; };
		scena.krok = (i) => { s.cykly = Math.floor(s.cykly + 1e-3) + popis.kroky[i].faze[0]; puvodni(i); };
		scena.varianta = (id) => { const jina = id !== s.varianta; prepni(id); if (jina) scena.vychozi(); if (jina && s.krok < 0) naZacatek(s.bezi); };
		koren.addEventListener('click', (e) => {
			for (const k of ['strana', 'rychlost']) { const b = e.target.closest(`[data-dr-${k}]`); if (!b) continue; scena.vyber(null); deje.n[k] = b.getAttribute('data-dr-' + k); naZacatek(s.bezi || (k === 'rychlost' && !s.omezeny)); scena.budik(); karta(); }
		}, true);
	};
	const pohled = () => POHLEDY[deje.varianta];
	return { ...popis, vyzva: { 0: popis.vyzva[0], get 1() { return VYZVY[deje.varianta]; } }, pohled: { get slozeny() { return pohled(); }, get rozlozeny() { return pohled(); } }, deje, postav: (n) => postav(n, popis, deje), pripoj, get rychlost() { return 1 / deje.cyklus; }, otacekNaCyklus: 1, zaber: () => (deje.varianta === 'vrh' && deje.platno?.clientWidth < 520 ? UZKY_VRH : ZABERY[deje.varianta]) };
}
export const model = modelPro();
