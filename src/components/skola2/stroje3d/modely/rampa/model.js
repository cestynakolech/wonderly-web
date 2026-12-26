// Bedna na rampě: stavba 3D dílů a kreslení. Polohy, síly a práci počítá vypocet.js.
import { Mesh, Group, BoxGeometry, CylinderGeometry, ConeGeometry, TorusGeometry, ExtrudeGeometry, BufferGeometry, Float32BufferAttribute, Shape, MeshBasicMaterial, MeshStandardMaterial, Vector3, Matrix4, Box3 } from 'three';
import * as V from './vypocet.js';
import { popisPro, BARVY, spoj } from './popis.js';

const OSA = new Vector3(0, 1, 0), TAU = Math.PI * 2, B = V.BEDNA, STRED = 0.07 + B.b / 2; // výška středu bedny nad nápravami
const valec = (r, l, d = 20) => new CylinderGeometry(r, r, l, d);
/** Šipka dlouhá přesně l od místa a. */
function sipka(n, barva, r = 0.05) {
	const g = n.efekt(new Group()), m = new MeshBasicMaterial({ color: barva }), t = new Mesh(valec(r, 1, 12).translate(0, 0.5, 0), m), h = new Mesh(new ConeGeometry(r * 3, r * 6.4, 16).translate(0, -r * 3.2, 0), m); g.add(t, h); g.name = 'sipka';
	return { g, dej(a, smer, l, kdy = true) { const k = Math.min(1, l / (r * 8)), hl = r * 6.4 * k; g.userData.l = l; g.visible = kdy && l > 0.06; if (!g.visible) return; g.position.set(...a); g.quaternion.setFromUnitVectors(OSA, smer); h.scale.setScalar(k); h.position.y = l; t.scale.y = Math.max(1e-3, l - hl * 0.9); } };
}
/** Cedulka, kterou model hýbe: dej(místo, kdy). */
function cedulka(n, text, barva) { const c = { misto: [0, 0, 0], kdy: false }; n.popisek(spoj(text), c.misto, barva, function () { this.misto.set(...c.misto); return c.kdy; }); return (misto, kdy) => { c.kdy = kdy; if (kdy) c.misto.splice(0, 3, ...misto); }; }
/** Dřevěná bedna na kolečkách; počátek je uprostřed mezi nápravami. */
function bedna(n, barva) {
	const g = n.skupina('bedna'), drevo = n.material('bedna', barva, { kov: 0, drsnost: 0.8 }), lat = n.material('bedna', '#b9793a', { kov: 0, drsnost: 0.8 }), guma = n.material('bedna', '#343a40', { kov: 0, drsnost: 0.7 }), bila = n.material('bedna', '#f1f3f5', { kov: 0, drsnost: 0.6 }), kola = [];
	const q = (w, h, d, x, y, z, m) => n.pridej('bedna', new BoxGeometry(w, h, d).translate(x, y, z), m, { v: g });
	q(B.a - 0.03, B.b - 0.03, B.c - 0.03, 0, STRED, 0, drevo);
	for (const z of [-1, 1]) { for (const y of [-1, 1]) q(B.a, 0.08, 0.04, 0, STRED + y * (B.b / 2 - 0.04), z * (B.c / 2 - 0.02), lat); for (const x of [-1, 1]) q(0.08, B.b, 0.04, x * (B.a / 2 - 0.04), STRED, z * (B.c / 2 - 0.02), lat); }
	for (const x of [-1, 1]) for (const y of [-1, 1]) q(0.04, 0.08, B.c, x * (B.a / 2 - 0.02), STRED + y * (B.b / 2 - 0.04), 0, lat);
	for (const x of [-B.naprav / 2, B.naprav / 2]) { const k = new Group(); k.position.x = x; g.add(k); kola.push(k); for (const z of [-0.24, 0.24]) { n.pridej('bedna', valec(B.r, 0.07, 24).rotateX(TAU / 4).translate(0, 0, z), guma, { v: k }); n.pridej('bedna', new BoxGeometry(B.r * 1.5, 0.035, 0.085).translate(0, 0, z), bila, { v: k }); } }
	n.tukaci('bedna', new BoxGeometry(B.a + 0.12, B.b + 0.25, B.c + 0.1).translate(0, STRED - 0.05, 0), { v: g });
	g.name = 'bedna'; return { g, kola };
}
const hmota = (barva) => new MeshStandardMaterial({ color: barva, roughness: 0.9 });
/** Pruh cesty podél bodů, y se bere z bodu. */
function pas(body, sirka, zdvih) {
	const pos = [], idx = [], n = body.length;
	body.forEach((b, i) => { const a = body[Math.max(0, i - 1)], c = body[Math.min(n - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[2] - a[2]) || 1, x = ((c[2] - a[2]) / l) * (sirka / 2), z = (-(c[0] - a[0]) / l) * (sirka / 2); pos.push(b[0] + x, b[1] + zdvih, b[2] + z, b[0] - x, b[1] + zdvih, b[2] - z); if (i) idx.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i); });
	const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(idx); return g;
}

// ── nastavení 1: rampa a kopec ──────────────────────────────────────────────
const NEWTON = 0.0035, Z = B.c / 2 + 0.16; // délka šipky na 1 N; šipka tíhové síly je před bednou
function postavRampu(n, popis, deje) {
	const barva = (id) => popis.dily.find((q) => q.id === id).barva, S = 0.42;
	const zeme = n.efekt(new Mesh(new BoxGeometry(8.8, 0.07, 2 * S).translate(-2.6, -0.035, 0), hmota('#c9b48f')));
	const b = bedna(n, barva('bedna'));
	const plos = n.material('plosina', barva('plosina'), { kov: 0, drsnost: 0.8 }); n.pridej('plosina', new BoxGeometry(1.3, V.VYSKA, 2 * S).translate(0.65, V.VYSKA / 2, 0), plos);
	const zluta = n.material('metr', barva('metr'), { kov: 0, drsnost: 0.6 }), cerna = n.material('metr', '#2b2a26', { kov: 0, drsnost: 0.6 });
	n.pridej('metr', new BoxGeometry(0.14, V.VYSKA, 0.1).translate(1.5, V.VYSKA / 2, S - 0.05), zluta); for (const y of [0.01, 0.99]) n.pridej('metr', new BoxGeometry(0.3, 0.03, 0.12).translate(1.5, y, S - 0.05), cerna);
	const svetla = n.material('rampa', barva('rampa'), { kov: 0, drsnost: 0.6 }), tmava = n.material('rampa', '#1c7ed6', { kov: 0, drsnost: 0.6 }), bok = n.material('rampa', '#d0ebff', { kov: 0, drsnost: 0.8 }), rampy = {}, duchove = {};
	for (const l of V.DELKY) {
		const w = Math.sqrt(l * l - V.VYSKA ** 2), g = (rampy[l] = n.skupina('rampa')), u = Math.asin(V.VYSKA / l), t = new Shape(); t.moveTo(-w, 0); t.lineTo(0, V.VYSKA); t.lineTo(0, 0); t.closePath();
		n.pridej('rampa', new ExtrudeGeometry(t, { depth: 2 * S - 0.02, bevelEnabled: false }).translate(0, 0, -S + 0.01), bok, { v: g });
		for (let i = 0; i < l; i++) { const p = new Shape(), a = i / l, c = (i + 1) / l, h = 0.09, dole = (q) => Math.max(0, V.VYSKA * q - h / Math.cos(u)); p.moveTo(-w + w * a, V.VYSKA * a); p.lineTo(-w + w * c, V.VYSKA * c); p.lineTo(-w + w * c, dole(c)); p.lineTo(-w + w * a, dole(a)); p.closePath(); n.pridej('rampa', new ExtrudeGeometry(p, { depth: 2 * S, bevelEnabled: false }).translate(0, 0.002, -S), i % 2 ? tmava : svetla, { v: g }); }
		const d = (duchove[l] = n.efekt(new Mesh(new BoxGeometry(l, 0.02, 0.02).rotateZ(u).translate(-w / 2, V.VYSKA / 2, -S), new MeshBasicMaterial({ color: '#adb5bd' })))); d.name = 'duch';
	}

	// ── kopec ──
	const R = 4.45, KR = 90, UH = 240, pos = [0, V.KOPEC.H, 0], idx = [];
	for (let i = 1; i <= KR; i++) for (let j = 0; j < UH; j++) { const r = (R * i) / KR, f = (j / UH) * TAU, x = r * Math.sin(f), z = r * Math.cos(f); pos.push(x, V.teren(x, z), z); const a = 1 + (i - 1) * UH + j, c = 1 + (i - 1) * UH + ((j + 1) % UH); if (i === 1) idx.push(0, a, c); else idx.push(a - UH, a, c - UH, c - UH, a, c); }
	const tk = new BufferGeometry(); tk.setAttribute('position', new Float32BufferAttribute(pos, 3)); tk.setIndex(idx); tk.computeVertexNormals();
	const trava = n.material('kopec', barva('kopec'), { kov: 0, drsnost: 0.95 }); n.pridej('kopec', tk, trava); n.pridej('kopec', new CylinderGeometry(R, R, 0.15, 96, 1, true).translate(0, -0.075, 0), trava);
	const vyber = {};
	for (const [id, zdvih] of [['okolo', 0.025], ['prima', 0.035]]) { const t = V.CESTY[id], body = [...t.body, t.body[0]]; n.pridej(id, pas(body, 0.32, zdvih), n.material(id, barva(id), { kov: 0, drsnost: 0.9 })); vyber[id] = n.efekt(new Mesh(pas(body.slice(0, t.nahoru.length), 0.07, zdvih + 0.015), new MeshBasicMaterial({ color: '#ffd43b', side: 2 }))); }
	const auto = n.skupina('auto'), lak = n.material('auto', barva('auto'), { kov: 0.2, drsnost: 0.4 }), sklo = n.material('auto', '#d0ebff', { kov: 0.1, drsnost: 0.2 }), guma = n.material('auto', '#212529', { kov: 0, drsnost: 0.8 }), svetlo = n.material('auto', '#fff3bf', { kov: 0, drsnost: 0.4 }), a = (w, h, d, x, y, z, m) => n.pridej('auto', new BoxGeometry(w, h, d).translate(x, y, z), m, { v: auto });
	a(0.3, 0.14, 0.66, 0, 0.17, 0, lak); a(0.26, 0.13, 0.34, 0, 0.3, -0.05, sklo); a(0.27, 0.02, 0.3, 0, 0.375, -0.05, lak); for (const x of [-0.1, 0.1]) a(0.06, 0.05, 0.02, x, 0.18, 0.335, svetlo);
	for (const x of [-0.15, 0.15]) for (const z of [-0.2, 0.2]) n.pridej('auto', valec(0.08, 0.06, 18).rotateZ(TAU / 4).translate(x, 0.08, z), guma, { v: auto });
	n.tukaci('auto', new BoxGeometry(0.6, 0.6, 0.9).translate(0, 0.25, 0), { v: auto }); auto.name = 'auto';

	const sG = sipka(n, BARVY.G), sF = sipka(n, BARVY.F, 0.055), sA = sipka(n, BARVY.F, 0.06);
	const cG = cedulka(n, 'G = 600 N', BARVY.G), cM = cedulka(n, '1 m', '#2b2a26'), cF = Object.fromEntries([600, ...V.DELKY.map(V.silaRampy)].map((f) => [f, cedulka(n, `F = ${f} N`, BARVY.F)])), cA = { prima: cedulka(n, 'velká síla', BARVY.F), okolo: cedulka(n, '4krát menší síla', BARVY.F) };
	const smer = new Vector3(), bokem = new Vector3(), vzhuru = new Vector3(), M4 = new Matrix4(), DOLU = new Vector3(0, -1, 0);
	deje.kresli = (s, slozeno) => {
		const kopec = s.varianta === 'kopec', svisle = s.varianta === 'svisle', { l, cesta } = deje.n, sip = s.proud && slozeno;
		deje.cyklus = kopec ? V.cyklusCesty(cesta) : svisle ? V.CYKLUS_SVISLE : V.cyklusRampy(l);
		deje.pohledKopce = kopec;
		zeme.visible = !kopec && slozeno; zeme.scale.x = svisle ? 0.4 : 1; zeme.position.x = svisle ? 1.8 * 0.6 : 0; for (const d of V.DELKY) { rampy[d].visible = d === l; duchove[d].visible = s.varianta === 'rampa' && slozeno && d !== l; }
		for (const id of ['prima', 'okolo']) vyber[id].visible = kopec && slozeno && id === cesta;
		const q = svisle ? V.svisleVeFazi(s.faze) : V.rampaVeFazi(l, s.faze), c = Math.cos(q.sklon), si = Math.sin(q.sklon), u = [q.x - si * STRED, q.y + c * STRED];
		b.g.position.set(q.x, q.y, 0); b.g.rotation.z = q.sklon; for (const k of b.kola) k.rotation.z = -q.s / B.r;
		const lG = V.TIHA * NEWTON, lF = q.F * NEWTON; deje.sila = q;
		sG.dej([u[0], u[1], Z], DOLU, lG, sip && !kopec); cG([u[0] + (svisle ? -1.15 : 1.15), u[1] - lG + 0.45, Z], sip && !kopec);
		if (svisle) sF.dej([u[0], u[1] + B.b / 2, 0], OSA, lF, sip); else sF.dej([u[0] + (c * B.a) / 2, u[1] + (si * B.a) / 2, 0], smer.set(c, si, 0), lF, sip && !kopec);
		for (const [f, d] of Object.entries(cF)) { const ted = sip && !kopec && q.cela && Math.round(q.F) === Number(f); d(svisle ? [u[0] - 0.95, u[1] + B.b / 2 + lF * 0.75, 0] : [u[0] + c * 0.75 - si * 0.72, u[1] + si * 0.75 + c * 0.72, 0], ted); }
		cM([1.98, V.VYSKA / 2 + 0.1, S], slozeno && !kopec);
		if (kopec) {
			const p = V.autoVeFazi(cesta, s.faze); deje.auto = p; smer.set(p.pred[0] - p.zad[0], p.pred[1] - p.zad[1], p.pred[2] - p.zad[2]).normalize(); bokem.crossVectors(OSA, smer).normalize(); vzhuru.crossVectors(smer, bokem);
			auto.quaternion.setFromRotationMatrix(M4.makeBasis(bokem, vzhuru, smer)); const m = p.zad.map((v, i) => (v + p.pred[i]) / 2); auto.position.set(m[0], m[1] + 0.035, m[2]);
			const z = p.nahoru ? 1 : -1, kam = smer.multiplyScalar(z), zac = [m[0] + kam.x * 0.36 + vzhuru.x * 0.24, m[1] + kam.y * 0.36 + vzhuru.y * 0.24, m[2] + kam.z * 0.36 + vzhuru.z * 0.24]; sA.dej(zac, kam, p.sila * 1.8, sip);
			cA[cesta](cesta === 'prima' ? [m[0] - 1.05, m[1] + 0.2, m[2] + 1.05] : [m[0], m[1] + 1.5, m[2]], sip && p.cela); cA[cesta === 'prima' ? 'okolo' : 'prima'](null, false);
		} else { sA.g.visible = false; cA.prima(null, false); cA.okolo(null, false); }
		deje.volby = { l: s.varianta === 'rampa', cesta: kopec };
		deje.text = kopec ? (cesta === 'prima' ? ['Přímá cesta: velká síla', 'Cesta je krátká, ale prudká.'] : ['Serpentiny: 4krát menší síla', 'Cesta je mírná, ale 4krát delší.']) : svisle ? ['F = G = 600 N', 'Dráha je 1 m, stejná jako výška.'] : [`F = 600 · 1 : ${l} = ${V.silaRampy(l)} N`, `Dráha je ${l}krát delší než výška, síla je ${l}krát menší než tíhová.`];
	};
	deje.zaber = (s) => (s.varianta === 'kopec' ? [[[-3.9, -0.1, -3.9], [3.9, 1.8, 3.9]], [[-5.6, -0.6, -5.6], [5.6, 2.4, 5.6]]] : s.varianta === 'svisle' ? [[[-2.6, -1.75, -0.4], [2.4, 3.75, 0.5]], [[-1.6, -1.1, -0.4], [3, 2.6, 0.5]]] : [[[-6.95, -1.75, -0.4], [2.4, 2.3, 0.5]], [[-6.95, -1.1, -0.4], [3.1, 2.6, 0.5]]]);
}

// ── nastavení 2: jeřáb a práce ──────────────────────────────────────────────
function postavPraci(n, popis, deje) {
	const barva = (id) => popis.dily.find((q) => q.id === id).barva, TRAM = 4.15, K = 0.02;
	const zeme = n.efekt(new Mesh(new BoxGeometry(5, 0.07, 0.8).translate(0, -0.035, 0), hmota('#c9b48f')));
	const b = bedna(n, barva('bedna')), zl = n.material('jerab', barva('jerab'), { kov: 0.2, drsnost: 0.5 }), tm = n.material('jerab', '#495057', { kov: 0.4, drsnost: 0.5 });
	n.pridej('jerab', new BoxGeometry(4.5, 0.2, 0.2).translate(0, TRAM, 0), zl);
	for (const x of [-2.1, 2.1]) { for (const z of [-1, 1]) { const g = new BoxGeometry(0.14, Math.hypot(TRAM, 0.5), 0.14).rotateX(-z * Math.atan(0.5 / TRAM)).translate(x, TRAM / 2, z * 0.27); n.pridej('jerab', g, zl); } n.pridej('jerab', new BoxGeometry(0.22, 0.1, 1.3).translate(x, 0.05, 0), tm); }
	const kocka = n.skupina('hak'), ocel = n.material('hak', barva('hak'), { kov: 0.6, drsnost: 0.35 }), tmH = n.material('hak', '#495057', { kov: 0.5, drsnost: 0.4 }); n.pridej('hak', new BoxGeometry(0.42, 0.24, 0.36).translate(0, TRAM - 0.16, 0), tmH, { v: kocka });
	const lano = n.pridej('hak', valec(0.03, 1, 10).translate(0, -0.5, 0), ocel, { v: kocka }), hak = n.skupina('hak', { v: kocka }); lano.position.y = TRAM - 0.28; n.pridej('hak', new BoxGeometry(0.16, 0.14, 0.12).translate(0, 0.27, 0), tmH, { v: hak }); n.pridej('hak', new TorusGeometry(0.09, 0.03, 10, 28).translate(0, 0.11, 0), ocel, { v: hak });
	n.tukaci('hak', new BoxGeometry(0.4, 0.55, 0.4).translate(0, 0.25, 0), { v: hak });
	const provaz = n.skupina('provaz'), hneda = n.material('provaz', barva('provaz'), { kov: 0, drsnost: 0.9 }); n.pridej('provaz', valec(0.03, 0.85, 10).rotateZ(TAU / 4).translate(0.425, 0, 0), hneda, { v: provaz }); n.pridej('provaz', valec(0.05, 0.4, 14).rotateX(TAU / 4).translate(0.88, 0, 0), hneda, { v: provaz }); n.tukaci('provaz', new BoxGeometry(1, 0.3, 0.5).translate(0.5, 0, 0), { v: provaz });
	const sF = sipka(n, BARVY.F, 0.055), sS = sipka(n, BARVY.s, 0.05), cF = { 50: cedulka(n, 'F = 50 N', BARVY.F), 20: cedulka(n, 'F = 20 N', BARVY.F) }, cS = Object.fromEntries(V.DRAHY.map((s) => [s, cedulka(n, `s = ${s} m`, BARVY.s)])), X = new Vector3(1, 0, 0);
	const DEJE = { zvedani: ['Síla míří nahoru a bedna jede také nahoru.', (F, s) => `W = ${F} · ${s} = ${F * s} J`], neseni: ['Síla míří nahoru, ale bedna jede vodorovně.', () => 'W = 0 J, práce se nekoná'], posun: ['Síla míří vodorovně a bedna jede stejným směrem.', (F, s) => `W = ${F} · ${s} = ${F * s} J`] };
	deje.kresli = (s, slozeno) => {
		const jak = s.varianta, d = deje.n.s, q = V.praceVeFazi(jak, d, s.faze), sip = s.proud && slozeno && !q.zpet, zved = jak === 'zvedani', x = zved ? 0 : q.ujeto - d / 2, y = B.r + (zved ? q.ujeto : jak === 'neseni' ? 1 : 0);
		deje.cyklus = V.cyklusPrace(d); deje.prace = q; zeme.visible = slozeno;
		b.g.position.set(x, y, 0); for (const k of b.kola) k.rotation.z = jak === 'posun' ? -q.ujeto / B.r : 0;
		const vrch = y + 0.07 + B.b, yh = jak === 'posun' ? 2.5 : vrch; kocka.position.x = jak === 'posun' ? 0 : x; hak.position.y = yh; lano.scale.y = TRAM - 0.28 - (yh + 0.3);
		provaz.position.set(x + B.a / 2, y + STRED, 0);
		if (jak === 'posun') sF.dej([x + B.a / 2, y + STRED, 0.12], X, q.F * K, sip); else sF.dej([x, vrch, 0.16], OSA, q.F * K, sip);
		cF[50]([x - 0.98, vrch + 0.85, 0.1], sip && q.F === 50); cF[20]([x + 0.75, y + STRED + 0.5, 0.1], sip && q.F === 20);
		if (zved) sS.dej([0.62, 0, 0.3], OSA, q.ujeto, sip); else sS.dej([-d / 2, jak === 'neseni' ? 0.75 : -0.2, 0.45], X, q.ujeto, sip);
		for (const [m, c] of Object.entries(cS)) c(zved ? [1.42, d / 2 + 0.1, 0.3] : [0, jak === 'neseni' ? 0.5 : -0.4, 0.45], sip && q.hotovo && Number(m) === d);
		const [veta, vysl] = DEJE[jak]; deje.volby = { s: true };
		deje.text = [q.hotovo || q.zpet ? vysl(q.F, d) : `Práce W = ${Math.floor(q.W)} J`, q.zpet ? 'Hotovo. Bedna se vrací na začátek.' : veta];
	};
	deje.zaber = () => [[[-2.3, -1.6, -0.6], [2.3, 4.3, 0.6]], [[-3.1, -0.3, -1.2], [2.9, 4.9, 1.8]]];
}

// ── nastavení 3: dvě lana ───────────────────────────────────────────────────
const DESET = 0.45; // délka šipky na 10 N
function postavLana(n, popis, deje) {
	const barva = (id) => popis.dily.find((q) => q.id === id).barva, Y = 0.93, ZV = 1.25;
	const zeme = n.efekt(new Group()), svetla = hmota('#e9dfc8'), tmava = hmota('#d8c9a6'); for (let i = 0; i < 18; i++) zeme.add(new Mesh(new BoxGeometry(0.5, 0.05, 5).translate(-4.25 + i * 0.5, -0.05, 0.1), i % 2 ? svetla : tmava));
	const b = bedna(n, barva('bedna')); b.g.scale.setScalar(ZV);
	const kr = n.skupina('krouzek'); n.pridej('krouzek', new TorusGeometry(0.26, 0.045, 12, 40).rotateX(TAU / 4), n.material('krouzek', barva('krouzek'), { kov: 0.5, drsnost: 0.35 }), { v: kr }); n.tukaci('krouzek', valec(0.32, 0.14), { v: kr });
	const lana = ['lano1', 'lano2'].map((id) => { const g = n.skupina(id), m = n.material(id, barva(id), { kov: 0, drsnost: 0.8 }), t = n.material(id, '#495057', { kov: 0, drsnost: 0.6 }); n.pridej(id, valec(0.04, 2.5, 12).rotateZ(TAU / 4).translate(1.25, 0, 0), m, { v: g }); n.pridej(id, valec(0.06, 0.5, 14).rotateX(TAU / 4).translate(2.5, 0, 0), t, { v: g }); n.tukaci(id, new BoxGeometry(2.3, 0.2, 0.34).translate(1.45, 0, 0), { v: g }); return g; });
	const sily = [[BARVY.F1, 0.05], [BARVY.F2, 0.05], [BARVY.R, 0.06]].map(([c, r]) => { const q = sipka(n, c, r), znacky = Array.from({ length: 6 }, (_, i) => { const z = new Mesh(valec(r * 1.7, 0.025, 14).translate(0, DESET * (i + 1), 0), new MeshBasicMaterial({ color: '#ffffff' })); q.g.add(z); return z; }); return { ...q, znacky, hlava: r * 6.4 }; });
	const bod = n.efekt(new Mesh(valec(0.1, 0.04), new MeshBasicMaterial({ color: '#2b2a26' }))), cary = [0, 1].map(() => { const g = n.efekt(new Group()), m = new MeshBasicMaterial({ color: '#495057' }); for (let i = 0; i < 14; i++) g.add(new Mesh(new BoxGeometry(0.08, 0.02, 0.03), m)); return g; });
	const c1 = cedulka(n, 'F₁ = 40 N', BARVY.F1), c2 = cedulka(n, 'F₂ = 30 N', '#237032'), cR = Object.fromEntries(Object.keys(V.UHLY).map((id) => { const v = V.vyslednice(id); return [id, cedulka(n, `F = ${v.asi ? 'asi ' : ''}${v.cele} N`, '#b03a00')]; }));
	const smer = (u) => new Vector3(Math.cos(u), 0, -Math.sin(u)), TEXTY = { stejne: 'Stejný směr: síly sečteme.', maly: 'Výslednice je úhlopříčka rovnoběžníku.', velky: 'Větší úhel, menší výslednice.', opacne: 'Opačný směr: menší sílu odečteme.' };
	const NAPIS = { stejne: 'F = 40 + 30 = 70 N', maly: 'F = asi 65 N', velky: 'F = 50 N', opacne: 'F = 40 − 30 = 10 N' };
	deje.kresli = (s, slozeno) => {
		const id = s.varianta, v = V.vyslednice(id), q = V.lanaVeFazi(s.faze), x = q.x, sip = s.proud && slozeno && !q.zpet, rada = id === 'stejne' || id === 'opacne', o = id === 'stejne' ? [-0.26, 0.26] : [0, 0], oR = id === 'opacne' ? 0.3 : 0;
		deje.cyklus = V.CYKLUS_LAN; deje.lana = { ...v, id }; zeme.visible = slozeno;
		b.g.position.set(x, B.r * ZV, 0); for (const k of b.kola) k.rotation.z = -x / (B.r * ZV); kr.position.set(x, Y, 0);
		[v.a1, v.a2].forEach((u, i) => { lana[i].position.set(x - (i && id === 'opacne' ? 1.7 * deje.rozlozeni : 0), Y, o[i]); lana[i].rotation.y = u; sily[i].dej([x, Y + 0.12, o[i]], smer(u), (V.SILY[i] / 10) * DESET, sip); });
		sily[2].dej([x, Y + 0.14, oR], smer(0), (v.F / 10) * DESET, sip);
		sily.forEach((f) => f.znacky.forEach((z, i) => { z.visible = DESET * (i + 1) < f.g.userData.l - f.hlava - 0.02; }));
		bod.visible = sip; bod.position.set(x, Y + 0.16, 0);
		const konec = [v.a1, v.a2].map((u, i) => smer(u).multiplyScalar((V.SILY[i] / 10) * DESET)); cary.forEach((g, i) => { g.visible = sip && !rada; const a = konec[i], d = konec[1 - i], l = d.length(); g.rotation.y = Math.atan2(-d.z, d.x); g.children.forEach((k, j) => { const t = (j + 0.5) * 0.14; k.visible = t < l; k.position.x = t; }); g.position.set(x + a.x, Y + 0.12, a.z); });
		const vedle = (i) => { const u = [v.a1, v.a2][i], l = konec[i].length() * 0.5, k = i ? 0.66 : -0.6; return [x + Math.cos(u) * l + Math.sin(u) * k, Y, -Math.sin(u) * l + Math.cos(u) * k + o[i]]; }; // cedulka leží vedle šipky, ne na ní
		c1(id === 'opacne' ? [x + 1.2, Y, -0.45] : vedle(0), sip); c2(id === 'opacne' ? [x - 1.1, Y, -0.45] : vedle(1), sip); for (const [k, c] of Object.entries(cR)) c([x + (v.F / 10) * DESET + (id === 'opacne' ? 1.1 : 0.55), Y, id === 'opacne' ? 0.42 : 0.5], sip && k === id);
		deje.volby = {}; deje.text = [NAPIS[id], TEXTY[id]];
	};
	deje.zaber = () => [[[-3.5, 0, -1.9], [4.6, 1, 3.4]], [[-3.7, -0.5, -2.4], [4.3, 1.9, 2.7]]];
}

function postav(n, popis, deje) {
	({ rampa: postavRampu, prace: postavPraci, lana: postavLana })[popis.nastaveni](n, popis, deje);
	const skupiny = Object.fromEntries(popis.dily.map((d) => { const g = n.skupina(d.id), k = g.parent; k.remove(g); return [d.id, k]; }));
	const koren = n.platno.closest('[data-m3]'), pole = ['hlavni', 'veta'].map((k) => koren.querySelector(`[data-ra=${k}]`)), volby = [...koren.querySelectorAll('[data-ra-volba]')], tlacitka = ['l', 'cesta', 's'].flatMap((k) => [...koren.querySelectorAll(`[data-ra-${k}]`)].map((b) => [k, b]));
	const box = new Box3(), kus = new Box3(), A = new Vector3(), C = new Vector3(); let krok = -1;
	/** Jmenovka patří tam, kde díl právě je, ne doprostřed celé jeho dráhy. */
	function jmenovky(s) {
		for (const d of popis.dily) {
			if (!skupiny[d.id].visible) continue;
			skupiny[d.id].updateWorldMatrix(true, true); box.makeEmpty(); skupiny[d.id].traverseVisible((m) => { if (!m.isMesh) return; m.geometry.boundingBox ?? m.geometry.computeBoundingBox(); box.union(kus.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld)); });
			const b = deje.boxDilu(d.id, s.rozlozeni); box.getCenter(A); b.getCenter(C); const y = d.stitek === 'dole' ? box.min.y - b.min.y : box.max.y - b.max.y; deje.stitky[d.id].splice(0, 3, A.x - C.x, y, A.z - C.z);
		}
	}
	return function obnov(s) {
		const K = popis.kroky[s.krok], slozeno = s.rozlozeni < 0.02; deje.rozlozeni = s.rozlozeni; deje.s = s;
		if (!slozeno && (s.bezi || K)) { const f = K?.faze[0] ?? 0; s.cykly = Math.floor(s.cykly + 1e-3) + f; s.faze = f; } // dokud díly nejsou u sebe, děj čeká na začátku
		if (s.krok !== krok) { krok = s.krok; if (krok >= 0) Object.assign(deje.n, popis.kroky[krok].nastav); }
		deje.kresli(s, slozeno);
		if (deje.boxDilu && s.rozlozeni > 0.9) jmenovky(s);
		pole.forEach((p, i) => { const t = spoj(deje.text[i]); if (p.textContent !== t) p.textContent = t; });
		for (const v of volby) { const h = !deje.volby[v.dataset.raVolba]; if (v.hidden !== h) v.hidden = h; }
		for (const [k, b] of tlacitka) { const p = String(b.getAttribute('data-ra-' + k) === String(deje.n[k])); if (b.getAttribute('aria-pressed') !== p) b.setAttribute('aria-pressed', p); }
		return false;
	};
}

export function modelPro(nastaveni = 'rampa') {
	const popis = popisPro(nastaveni), deje = { n: { ...popis.vychoziNastaveni }, cyklus: 4, rozlozeni: 0, volby: {}, text: ['', ''], stitky: Object.fromEntries(popis.dily.map((d) => [d.id, [0, 0, 0]])) };
	const pripoj = ({ koren, scena, karta }) => {
		const s = scena.stav, puvodni = scena.krok, rozloz = scena.rozloz, chod = scena.chod, prepni = scena.varianta, naZacatek = () => { chod(false); s.vykon = 0; s.cykly = Math.floor(s.cykly + 1e-3); s.faze = 0; };
		deje.boxDilu = scena.boxDilu;
		scena.rozloz = (t) => { if (t > 0) naZacatek(); rozloz(t); };
		scena.chod = (b) => { if (b && s.rozlozeniCil > 0) rozloz(0); chod(b); };
		scena.krok = (i) => { s.cykly = Math.floor(s.cykly + 1e-3) + popis.kroky[i].faze[0]; puvodni(i); };
		scena.varianta = (id) => { const jina = id !== s.varianta; prepni(id); if (jina && s.krok < 0) naZacatek(); };
		koren.addEventListener('click', (e) => {
			for (const k of ['l', 'cesta', 's']) { const b = e.target.closest(`[data-ra-${k}]`); if (!b) continue; const h = b.getAttribute('data-ra-' + k); scena.vyber(null); deje.n[k] = k === 'cesta' ? h : Number(h); naZacatek(); scena.budik(); karta(); }
		}, true);
	};
	const zaber = () => { const [a, b] = deje.zaber(deje.s ?? { varianta: popis.vychoziVarianta }); return a.map((r, i) => r.map((v, j) => v + (b[i][j] - v) * deje.rozlozeni)); };
	const pohled = { get slozeny() { return deje.pohledKopce ? popis.pohledKopce : popis.pohled.slozeny; }, get rozlozeny() { return deje.pohledKopce ? popis.pohledKopce : popis.pohled.rozlozeny; } };
	return { ...popis, pohled, dily: popis.dily.map((d) => ({ ...d, stitekPosun: deje.stitky[d.id] })), deje, postav: (n) => postav(n, popis, deje), pripoj, get rychlost() { return 1 / deje.cyklus; }, otacekNaCyklus: 1, zaber };
}
export const model = modelPro();
