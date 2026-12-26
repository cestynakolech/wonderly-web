// Štěpení uranu, řetězová reakce a slučování: stavba 3D dílů a kreslení. Polohy, počty a průběh počítá vypocet.js.
import { Mesh, Group, SphereGeometry, TorusGeometry, CylinderGeometry, ConeGeometry, InstancedMesh, MeshBasicMaterial, Matrix4, Quaternion, Vector3, Sphere, Color, BackSide } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as V from './vypocet.js';
import { popis, BARVY, VETY } from './popis.js';

const SEDA = new Color('#ccd2d8'), NIC = 1e-4, NAHORU = new Vector3(0, 1, 0), { plus, krat } = V;
const naTelefonu = globalThis.matchMedia?.('(max-width: 640px)'), nalezato = globalThis.matchMedia?.('(max-height: 500px)'), malyObraz = globalThis.matchMedia?.('(max-height: 500px), (min-width: 641px) and (max-width: 860px)');
/** Naležato a na malém tabletu je obraz malý a cedulky jsou vůči němu větší, proto stojí od kuličky dál. */
const dal = () => (malyObraz?.matches ? 1.5 : 1);
/** Bílé znaménko plus přímo na povrchu protonu, vždy otočené ke kameře. */
function znamenkoPlus(m) {
	m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
	{ vec3 w = normalize(vViewPosition), u = normalize(cross(vec3(0., 1., 0.), w)), q = normalize(vNormal); vec2 b = abs(vec2(dot(q, u), dot(q, cross(w, u))));
	float k = min(.14, .5 * (fwidth(b.x) + fwidth(b.y)) + .01), a = max(min(1. - smoothstep(.15 - k, .15 + k, b.x), 1. - smoothstep(.6 - k, .6 + k, b.y)), min(1. - smoothstep(.15 - k, .15 + k, b.y), 1. - smoothstep(.6 - k, .6 + k, b.x)));
	diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.), a); }`); };
}

function postav(n, st) {
	const mat = (id, barva) => n.material(id, barva, { kov: 0, drsnost: 0.42 });
	const mProton = mat('protony', BARVY.proton), mNeutron = mat('neutrony', BARVY.neutron); znamenkoPlus(mProton);
	const M = new Matrix4(), kde = new Vector3(), otoceni = new Quaternion(), mira = new Vector3(), smer = new Vector3(), klid = new Quaternion();
	const dej = (m, i, bod, k, q = klid) => m.setMatrixAt(i, M.compose(kde.set(...bod), q, mira.setScalar(Math.max(NIC, k))));
	const osa = (d) => otoceni.setFromUnitVectors(NAHORU, smer.set(...d));
	const sada = (id, tvar, material, kolik, v) => { const m = new InstancedMesh(tvar, material, kolik); m.frustumCulled = false; m.boundingSphere = new Sphere(new Vector3(), 60); n.pridej(id, m, null, { v }); return m; };
	const efekty = Object.fromEntries(popis.varianty.map((v) => [v.id, n.efekt(new Group())])), skupiny = { stepeni: [], retez: [], slucovani: [] };
	const skupina = (id, v) => { const g = n.skupina(id); skupiny[v].push(g); return g; };
	const hotovo = (...m) => m.forEach((x) => { x.instanceMatrix.needsUpdate = true; });

	// ── společné: šipky směru letu, záblesk, průsvitný obal jádra, cedulky ──
	const tvarSipky = mergeGeometries([new CylinderGeometry(0.05, 0.05, 0.34, 12).translate(0, 0.17, 0), new ConeGeometry(0.14, 0.3, 18).translate(0, 0.49, 0)]), DELKA = 0.64, mSipky = new MeshBasicMaterial({ color: BARVY.sipka });
	const sipky = (v, kolik) => { const m = new InstancedMesh(tvarSipky, mSipky, kolik); m.frustumCulled = false; m.name = 'sipky'; efekty[v].add(m); return m; };
	/** Šipka před částicí o poloměru r: kde ukázat a kdy ne, řekne `k` (0 = schovat). */
	const sipka = (m, i, bod, d, r, k) => dej(m, i, plus(bod, d, r + 0.06), k, osa(d));
	const zablesk = (v, kolik = 1) => { const mt = new MeshBasicMaterial({ color: '#ffe066', transparent: true, depthWrite: false }), m = new InstancedMesh(new SphereGeometry(1, 32, 20), mt, kolik); m.frustumCulled = false; m.name = 'zablesk'; m.renderOrder = 2; efekty[v].add(m); return { m, mt }; };
	const obaly = [];
	const obal = (id, v, barva) => { const g = skupina(id, v), m = mat(id, barva); m.side = BackSide; n.pridej(id, new Mesh(new SphereGeometry(1, 48, 32), m), null, { v: g }); obaly.push([m, id]); return (bod, r) => { g.visible = r > 0.01; if (g.visible) { g.position.set(...bod); g.scale.setScalar(r); } }; };
	const cedulka = (text, barva = '#2b2a26') => { const c = { misto: [0, 0, 0], kdy: false }; n.popisek(text, c.misto, barva, function () { this.misto.set(...c.misto); return c.kdy; }); return (misto, kdy) => { c.kdy = kdy; if (kdy) c.misto = misto; }; };
	const OR = '#c2410c', nad = (b, r) => plus(b, [0, r + 0.45 * dal(), 0]), pod = (b, r) => plus(b, [0, -r - 0.12, 0]), vedle = (b, k) => plus(b, [0.95 * k * dal(), 0.12 * dal(), 0.24 * k * dal()]);

	// ── 1. štěpení ──
	const J = V.jadroUranu(), kulicka = new SphereGeometry(V.R, 22, 14), protonu = J.proton.filter(Boolean).length;
	const A = { p: sada('protony', kulicka, mProton, protonu, skupina('protony', 'stepeni')), n: sada('neutrony', kulicka, mNeutron, V.PRED.A - protonu, skupina('neutrony', 'stepeni')), sipky: sipky('stepeni', 1 + V.NOVYCH), zab: zablesk('stepeni'), uran: obal('uran', 'stepeni', BARVY.uran), ba: obal('ulomky', 'stepeni', BARVY.baryum), kr: obal('ulomky', 'stepeni', BARVY.krypton) };
	const poradi = []; { let a = 0, b = 0; J.proton.forEach((p, i) => { poradi[i] = p ? a++ : b++; }); }
	const cA = { neutron: cedulka('neutron', OR), uran: cedulka(`jádro uranu ${V.URAN.A}`), uvnitr: cedulka(`${V.PRED.A} nukleonů`), energie: cedulka('energie', '#a61e1e'), ba: cedulka('baryum'), kr: cedulka('krypton'), nove: V.SMERY.map(() => cedulka('neutron', OR)) };
	function kresliStepeni(f, jde) {
		const q = V.stepeni(f), r = J.polomer;
		q.body.forEach((b, i) => dej(J.proton[i] ? A.p : A.n, poradi[i], b, q.mira)); hotovo(A.p, A.n);
		sipka(A.sipky, 0, q.prvni, krat(V.PRILET, -1), V.R, q.leti && V.T.zasah - f > 0.045 ? 1 : 0);
		q.nove.forEach((b, k) => sipka(A.sipky, k + 1, b, V.SMERY[k], V.R, q.vylety ? 1 : 0)); hotovo(A.sipky);
		A.uran([0, 0, 0], q.celek ? (r + 0.1) * q.mira : 0); A.ba(q.stredy.ba, q.celek ? 0 : (J.polomery.ba + 0.1) * q.mira); A.kr(q.stredy.kr, q.celek ? 0 : (J.polomery.kr + 0.1) * q.mira);
		dej(A.zab.m, 0, [0, 0, 0], q.zablesk === null ? 0 : 1.2 + 1.7 * q.zablesk); A.zab.mt.opacity = 0.36 * (1 - (q.zablesk ?? 1)); hotovo(A.zab.m);
		const ven = jde && q.doba === 'hotovo' && f > 0.44;
		cA.neutron(nad(q.prvni, V.R), jde && f < 0.09); cA.uran(pod([0, 0, 0], r), jde && q.leti); cA.uvnitr(pod([0, 0, 0], r), jde && q.doba === 'kmita');
		cA.energie([-1.25, r + 0.45, 0], jde && q.zablesk !== null && f < 0.5); cA.ba(pod(q.stredy.ba, J.polomery.ba), ven); cA.kr(pod(q.stredy.kr, J.polomery.kr), ven);
		q.nove.forEach((b, k) => cA.nove[k](k ? vedle(b, k > 1 ? 1 : -1) : nad(b, V.R), ven && f > 0.58));
		return VETY.stepeni[q.doba];
	}

	// ── 2. řetězová reakce ──
	const N = V.RETEZ.length, pruh = (r, ...y) => mergeGeometries(y.map((k) => new TorusGeometry(r * Math.sqrt(1 - k * k), 0.035, 8, 40).rotateX(Math.PI / 2).translate(0, k * r, 0)));
	const mPruh = mat('ulomky', '#2b2a26'), gU = skupina('ulomky', 'retez');
	const B = { u: sada('uran', new SphereGeometry(V.RU, 36, 24), mat('uran', BARVY.uran), N, skupina('uran', 'retez')), ba: sada('ulomky', new SphereGeometry(V.RBA, 30, 20), mat('ulomky', BARVY.baryum), N, gU), kr: sada('ulomky', new SphereGeometry(V.RKR, 30, 20), mat('ulomky', BARVY.krypton), N, gU), baP: sada('ulomky', pruh(V.RBA, 0), mPruh, N, gU), krP: sada('ulomky', pruh(V.RKR, 0.36, -0.36), mPruh, N, gU), n: sada('neutrony', new SphereGeometry(V.RN, 20, 14), mNeutron, V.NEUTRONY.length, skupina('neutrony', 'retez')), sipky: sipky('retez', V.NEUTRONY.length), zab: V.KOLA.map(() => zablesk('retez', N)) };
	const cB = { neutron: cedulka('neutron', OR), uran: cedulka(`jádro uranu ${V.URAN.A}`) }, naklon = new Quaternion(), kolem = new Quaternion(), napric = new Vector3();
	function kresliRetez(f, jde) {
		const q = V.retez(f), k = q.mira;
		q.jadra.forEach((j, i) => {
			const { osa: o, kolo } = V.RETEZ[i]; dej(B.u, i, V.RETEZ[i].misto, j.cele ? k : 0);
			naklon.setFromUnitVectors(NAHORU, smer.set(...o)); kolem.setFromAxisAngle(napric.set(1, 0, 0), 12 * f + i); naklon.multiply(kolem);
			for (const m of [B.ba, B.baP]) dej(m, i, j.ba, j.cele ? 0 : k, naklon); for (const m of [B.kr, B.krP]) dej(m, i, j.kr, j.cele ? 0 : k, naklon);
			B.zab.forEach((z, c) => { const je = c === kolo && j.zablesk !== null; dej(z.m, i, V.RETEZ[i].misto, je ? 0.5 + 0.6 * j.zablesk : 0); if (je) z.mt.opacity = 0.55 * (1 - j.zablesk); });
		});
		q.neutrony.forEach((x, i) => { const w = V.NEUTRONY[i]; dej(B.n, i, x.bod, x.je ? k : 0); sipka(B.sipky, i, x.bod, w.smer, V.RN, !x.je || x.usel < (i ? 0.3 : 0) ? 0 : w.jadro === null ? 0.72 : x.zbyva < 0.45 ? 0 : Math.min(0.72, (x.zbyva - 0.16) / DELKA)); });
		if (q.znovu) dej(B.n, 0, V.NEUTRONY[0].od, k); // příští první neutron už je na začátku své dráhy
		hotovo(B.u, B.ba, B.kr, B.baP, B.krP, B.n, B.sipky, ...B.zab.map((z) => z.m));
		cB.neutron(nad(q.neutrony[0].bod, V.RN), jde && f < 0.055); cB.uran(pod([0, 0, 0], V.RU), jde && q.kol === 0 && !q.znovu);
		return VETY.retez[f >= V.TR.konec ? 4 : q.kol];
	}

	// ── 3. slučování ──
	const velka = new SphereGeometry(V.RF, 40, 28);
	const C = { p: sada('protony', velka, mProton, V.HELIUM.Z, skupina('protony', 'slucovani')), n: sada('neutrony', velka, mNeutron, V.VODIK.A + V.VODIK_2.A - V.HELIUM.Z, skupina('neutrony', 'slucovani')), sipky: sipky('slucovani', 3), zab: zablesk('slucovani'), h: [0, 1].map(() => obal('vodik', 'slucovani', BARVY.vodik)), he: obal('helium', 'slucovani', BARVY.helium) };
	const cC = { h: [0, 1].map(() => cedulka('jádro vodíku')), he: cedulka('jádro helia'), neutron: cedulka('neutron', OR), energie: cedulka('energie', '#a61e1e') };
	function kresliSlucovani(f, jde) {
		const q = V.slucovani(f); let a = 0, b = 0; const rHe = V.RF * 2.55, blizko = V.delka(q.stredy[0]), ven = q.doba === 'hotovo';
		q.body.forEach((x, i) => dej(V.slouceniProton(i) ? C.p : C.n, V.slouceniProton(i) ? a++ : b++, x, q.mira)); hotovo(C.p, C.n);
		q.stredy.forEach((x, i) => { const d = krat(V.SMER_F, i ? -1 : 1), rH = V.OBAL_F[i]; sipka(C.sipky, i, x, d, rH, q.doba === 'leti' && blizko > V.OBAL_F[0] + DELKA + 0.4 ? 1 : 0); C.h[i](x, q.spojeno ? 0 : rH * q.mira); cC.h[i](pod(x, rH), jde && q.doba === 'leti' && blizko > 1.9); }); sipka(C.sipky, 2, q.volny, V.SMER_F, V.RF, ven ? 1 : 0); hotovo(C.sipky);
		C.he(q.helium, q.spojeno ? rHe * q.mira : 0); cC.he(pod(q.helium, rHe), jde && ven); cC.neutron(pod(q.volny, V.RF), jde && ven && f > 0.48); cC.energie([0, rHe + 0.55, 0], jde && q.zablesk !== null);
		dej(C.zab.m, 0, [0, 0, 0], q.zablesk === null ? 0 : 1.3 + 1.2 * q.zablesk); C.zab.mt.opacity = 0.36 * (1 - (q.zablesk ?? 1)); hotovo(C.zab.m);
		return VETY.slucovani[q.doba];
	}

	const KRESLI = { stepeni: kresliStepeni, retez: kresliRetez, slucovani: kresliSlucovani }, vse = Object.keys(KRESLI);
	return function obnov(s) {
		st.varianta = s.varianta; let veta;
		for (const v of vse) { const je = v === s.varianta; efekty[v].visible = je; if (!je) for (const g of skupiny[v]) g.visible = false; }
		for (const g of skupiny[s.varianta]) g.visible = true;
		for (const c of [...Object.values(cA), ...Object.values(cB), ...Object.values(cC)].flat()) c([0, 0, 0], false);
		veta = KRESLI[s.varianta](s.faze, true);
		for (const [m, id] of obaly) { if (!m.transparent) { m.transparent = true; m.needsUpdate = true; } m.depthWrite = false; m.color.copy(m.userData.barva); m.emissiveIntensity = 0; m.opacity = s.vybrane.includes(id) ? 0.6 : 0.3; }
		// jádro 3D nevybrané díly silně zešedí; tady musí zůstat poznat barva, podle které se částice rozlišují
		for (const id of ['protony', 'neutrony', 'uran', 'ulomky']) if (s.vybrane.length && !s.vybrane.includes(id)) for (const m of st.dily(id)) if (!m.transparent) m.color.copy(m.userData.barva).lerp(SEDA, 0.25);
		st.ted = { veta, faze: s.faze }; st.ukaz?.(s.varianta, ...veta);
		return false;
	};
}

const ZABER = { stepeni: [[-4, -3.7, -0.6], [3.7, 3.6, 0.6]], retez: [[-3.9, -3.1, -1.2], [4, 3.25, 1.2]], slucovani: [[-3.5, -2.3, -0.6], [4.7, 2.3, 0.6]] };
/** Na telefonu leží tlačítka lupy přes obraz: na výšku dole, naležato nahoře. Proto je tam u děje volné místo. Na větší obrazovce ho potřebuje jen řetěz, SIROKY. */
const DOLE = { stepeni: -5.4, retez: -4.6, slucovani: -2.3 }, NAHORE = { stepeni: 3.7, retez: 4.3, slucovani: 3.1 }, SIROKY = [[-4.4, -3.3, -1.2], [4.6, 4.5, 1.2]];
const zaberDeje = (v) => { const [a, b] = ZABER[v]; return naTelefonu?.matches ? [[a[0], DOLE[v], a[2]], b] : nalezato?.matches ? [a, [b[0], NAHORE[v], b[2]]] : v === 'retez' ? SIROKY : [a, b]; };
export function vytvorModel() {
	const st = { varianta: popis.vychoziVarianta, dily: () => [] };
	return {
		...popis, rychlost: 1 / V.CYKLUS, otacekNaCyklus: 1, deje: st, zaber: () => zaberDeje(st.varianta),
		postav(n) { const mat = {}, puvodni = n.material; n.material = (id, ...x) => { const m = puvodni(id, ...x); (mat[id] ??= []).push(m); return m; }; st.dily = (id) => mat[id] ?? []; return postav(n, st); },
		pripoj({ koren, scena }) {
			const s = scena.stav, krok = scena.krok, varianta = scena.varianta, stav = koren.querySelector('[data-su=stav]'), naZacatek = (f = 0) => { s.cykly = Math.floor(s.cykly + 1e-3) + f; };
			let minule = '';
			st.ukaz = (v, veta, radek) => {
				const k = v + veta + radek; if (k === minule) return; minule = k; stav.textContent = veta;
				for (const e of koren.querySelectorAll('[data-vrstva]')) { const je = e.dataset.vrstva === v; e.classList.toggle('su-skryte', !je); for (const r of e.querySelectorAll('[data-r]')) r.classList.toggle('su-ted', je && r.dataset.r === radek); }
			};
			scena.krok = (i) => { naZacatek(popis.kroky[i].faze[0]); krok(i); }; // každý krok začíná stejně, ať se na něj klepne kdykoli
			scena.varianta = (v) => { if (v !== s.varianta) naZacatek(); varianta(v); }; // jiný děj začíná od začátku
			scena.budik();
		},
		uklid() { st.ukaz = null; },
	};
}
export const model = vytvorModel();
