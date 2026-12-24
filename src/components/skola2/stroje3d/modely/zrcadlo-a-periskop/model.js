// Zrcadlo a periskop: stavba 3D dílů a děj. Rozměry a chod paprsků počítá fyzika.js ze zákona odrazu.
import { Group, Mesh, BoxGeometry, CylinderGeometry, SphereGeometry, CapsuleGeometry, ConeGeometry, ExtrudeGeometry, Shape, BufferGeometry, Float32BufferAttribute, MeshStandardMaterial, MeshBasicMaterial, DoubleSide, Vector3, Color } from 'three';
import { TAU } from '../../jadro/tvary.js';
import * as F from './fyzika.js';
import { popis, dilku } from './popis.js';

const SEDA = new Color('#ccd2d8'), Y = new Vector3(0, 1, 0);
const ORANZ = '#d9480f', ZELENA = '#2b8a3e', MODRA = '#1558b0', FIALOVA = '#7048e8', INK = '#2b2a26';
const DOBA_SVETLA = 0.8, PRUHLEDNOST = 0.5; // za kolik sekund světlo doběhne do oka (hodně zpomalené); jak je vidět zdánlivý obraz
const K_TVAR = [[0, 210], [37, 210], [37, 117], [108, 210], [157, 210], [75, 87], [157, 0], [108, 0], [48, 79], [37, 63], [37, 0], [0, 0]].map(([x, y]) => [(x - 78.5) / 210, y / 210 - 0.5]);
const box = (x0, x1, y0, y1, z0, z1) => new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
/** Zaoblená tyč mezi dvěma body. */
const tyc = (a, b, r) => { const A = new Vector3(...a), B = new Vector3(...b), s = B.clone().sub(A), l = s.length(); const m = new Mesh(new CapsuleGeometry(r, l, 8, 20)); m.quaternion.setFromUnitVectors(Y, s.divideScalar(l)); m.position.copy(A).add(B).multiplyScalar(0.5); m.updateMatrix(); return m.geometry.applyMatrix4(m.matrix); };
const lerp = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);

/** Poloha dějů: `ted` se plynule blíží k `cil`. Čtou ji i zkoušky. */
const deje = { ted: null, cil: null, svetlo: 0, sviti: false, vysledek: null };
let stav = null;

function postav(n) {
	const koren = n.platno.closest('[data-m3]'), materialy = [], skupiny = {};
	const mat = (id, b, o) => { const m = n.material(id, b, o); materialy.push([id, m]); return m; }, sk = (id) => (skupiny[id] ??= n.skupina(id));
	const matny = { kov: 0, drsnost: 0.8 }, jmeno = (o, x) => { o.name = x; return o; };
	deje.ted = { d: F.VZDALENOST.start, oko: F.OKO.start, sklon: F.SKLON.start }; deje.cil = { ...deje.ted }; deje.svetlo = 0;

	// ── paprsek: lomená čára s hroty a kuličkami, které ukazují směr světla ──
	const cara = new CylinderGeometry(1, 1, 1, 10), hrot = new ConeGeometry(1, 1, 16), kulicka = new SphereGeometry(1, 14, 10);
	const polozTyc = (m, a, b, r) => { const s = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = s.length(); m.visible = l > 1e-4; if (!m.visible) return; m.position.set(...lerp(a, b, 0.5)); m.quaternion.setFromUnitVectors(Y, s.divideScalar(l)); m.scale.set(r, l, r); };
	const paprsek = (kam, barva, r, nazev) => {
		const g = jmeno(new Group(), nazev), m = new MeshBasicMaterial({ color: barva }), svetla = new MeshBasicMaterial({ color: '#ffe066' }); kam.add(g);
		const kus = (geo, k, mt = m) => Array.from({ length: k }, () => { const x = new Mesh(geo, mt); g.add(x); return x; });
		const usecky = kus(cara, 4), hroty = kus(hrot, 4), kulicky = kus(kulicka, 3, svetla);
		return (body, dobeh, cas) => { // dobeh 0 až 1: kam už světlo došlo
			const L = body.slice(1).map((b, i) => Math.hypot(...b.map((x, k) => x - body[i][k]))), celkem = L.reduce((a, b) => a + b, 0); let zbyva = celkem * dobeh;
			g.visible = dobeh > 0; g.userData.body = body;
			usecky.forEach((u, i) => {
				const je = i < L.length && zbyva > 0; u.visible = hroty[i].visible = je; if (!je) return;
				const k = Math.min(1, zbyva / L[i]); zbyva -= L[i]; polozTyc(u, body[i], lerp(body[i], body[i + 1], k), r);
				hroty[i].visible = k > 0.62 && L[i] > 0.7; const s = new Vector3(...body[i + 1].map((x, q) => x - body[i][q])).normalize();
				hroty[i].position.set(...lerp(body[i], body[i + 1], 0.58)); hroty[i].quaternion.setFromUnitVectors(Y, s); hroty[i].scale.set(r * 2.7, r * 8, r * 2.7);
			});
			kulicky.forEach((q, i) => { let x = (((cas * 1.6) / celkem + i / kulicky.length) % 1) * celkem; q.visible = dobeh === 1; let j = 0; while (j < L.length - 1 && x > L[j]) x -= L[j++]; q.position.set(...lerp(body[j], body[j + 1], x / L[j])); q.scale.setScalar(r * 2.3); });
		};
	};
	const carkovana = (kam, barva, r, kusu, nazev) => { const g = jmeno(new Group(), nazev), m = new MeshBasicMaterial({ color: barva, transparent: true, opacity: 0.85 }); kam.add(g); const u = Array.from({ length: kusu }, () => { const x = new Mesh(cara, m); g.add(x); return x; }); return (a, b, vidno) => { g.visible = vidno; g.userData.body = [a, b]; if (vidno) u.forEach((x, i) => polozTyc(x, lerp(a, b, (i + 0.2) / kusu), lerp(a, b, (i + 0.8) / kusu), r)); }; };
	const oko = (id) => { // hledí směrem +z své skupiny, zornice je v bodě [0, 0, r]
		const g = n.skupina(id), r = F.OKO_R, cepicka = (k, u) => new SphereGeometry(r * k, 32, 12, 0, TAU, 0, u).rotateX(TAU / 4);
		n.pridej(id, new SphereGeometry(r * 0.985, 36, 24), mat(id, '#ffffff', { kov: 0, drsnost: 0.3 }), { v: g }); n.pridej(id, cepicka(1, 0.72), mat(id, '#1971c2', { kov: 0, drsnost: 0.3 }), { v: g }); n.pridej(id, cepicka(1.015, 0.36), mat(id, '#15171a', { kov: 0, drsnost: 0.2 }), { v: g });
		return jmeno(g, id);
	};

	// ══ 1. rovinné zrcadlo ══
	const efZ = n.efekt(jmeno(new Group(), 'efekty-zrcadlo')), D = F.DILEK, plny = (b) => new MeshStandardMaterial({ color: b, roughness: 0.9, metalness: 0 });
	const svetly = plny('#efe3c4'), tmavy = plny('#d8c597');
	for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const kraj = Math.min((i + 1) * D, 3.75), [a, b] = [s * i * D, s * kraj].sort((p, q) => p - q); efZ.add(new Mesh(box(a, b, -0.08, 0, -1.7, 1.75), i % 2 ? tmavy : svetly)); }

	// postava stojí čelem k zrcadlu (+x), pravá ruka je tedy na straně +z
	const postava = (id, v) => {
		const kuze = mat(id, '#f0bd95', matny), triko = mat(id, '#1098ad', matny), kalhoty = mat(id, '#364fc7', matny), boty = mat(id, '#5c4033', matny), vlasy = mat(id, '#7a4a21', matny), bila = mat(id, '#ffffff', matny), tma = mat(id, '#22252a', matny), micek = mat(id, '#f76707', { kov: 0, drsnost: 0.45 });
		const p = (g, m, kam = v) => n.pridej(id, g, m, { v: kam });
		for (const z of [-0.14, 0.14]) { p(tyc([0, 0.16, z], [0, 0.72, z], 0.1), kalhoty); p(new CapsuleGeometry(0.075, 0.2, 6, 16).rotateZ(TAU / 4).translate(0.07, 0.075, z), boty); }
		p(new CapsuleGeometry(0.26, 0.42, 10, 28).scale(0.72, 1, 1).translate(0, 1.0, 0), triko); p(box(-0.15, 0.15, 0.68, 0.82, -0.235, 0.235), kalhoty);
		p(new CylinderGeometry(0.075, 0.075, 0.16, 18).translate(0, 1.46, 0), kuze); p(new SphereGeometry(0.235, 32, 24).translate(0, 1.7, 0), kuze);
		p(new SphereGeometry(0.255, 32, 20, 0, TAU, 0, 1.75).rotateZ(0.42).translate(-0.02, 1.715, 0), vlasy);
		for (const z of [-0.085, 0.085]) p(new SphereGeometry(0.034, 14, 10).translate(0.217, 1.71, z), tma);
		p(new CapsuleGeometry(0.016, 0.1, 4, 10).rotateX(TAU / 4).translate(0.21, 1.6, 0), tma); p(new SphereGeometry(0.035, 12, 8).translate(0.24, 1.655, 0), kuze);
		// písmeno K na prsou i na zádech, pokaždé čitelné zepředu té strany
		for (const s of [1, -1]) { const t = new Shape(); K_TVAR.forEach(([x, y], i) => t[i ? 'lineTo' : 'moveTo'](x * 0.36, y * 0.36)); p(new ExtrudeGeometry(t, { depth: 0.05, bevelEnabled: false }).rotateY((s * TAU) / 4).translate(s * 0.15, 1.07, 0), bila); }
		p(tyc([0, 1.24, -0.29], [0.03, 0.8, -0.4], 0.072), triko); p(new SphereGeometry(0.082, 18, 14).translate(0.035, 0.72, -0.415), kuze); // levá ruka dole
		const ruka = new Group(), R = [0, 1.24, 0.27], M = F.MICEK.map((x, i) => x - R[i]); ruka.position.set(...R); v.add(ruka); // pravá ruka nahoře s míčkem
		p(tyc([0, 0, 0], lerp([0, 0, 0], M, 0.72), 0.072), triko, ruka); p(new SphereGeometry(0.082, 18, 14).translate(...lerp([0, 0, 0], M, 0.86)), kuze, ruka); p(new SphereGeometry(0.115, 24, 18).translate(...M), micek, ruka);
		return ruka;
	};
	const predmet = jmeno(sk('predmet'), 'postava'), souramerny = n.skupina('obraz'); souramerny.scale.x = -1; // celý obraz = osová souměrnost podle roviny x = 0
	const obraz = jmeno(new Group(), 'postava-obraz'); souramerny.add(obraz);
	const ruce = [postava('predmet', predmet), postava('obraz', obraz)], jenHloubka = new MeshBasicMaterial({ colorWrite: false }), matObrazu = materialy.filter(([id]) => id === 'obraz').map(([, m]) => m);

	// průhledný obraz: napřed jen hloubka, aby pod povrchem neprosvítaly vnitřní části
	obraz.traverse((m) => { if (m.isMesh) m.userData.hloubka = true; }); obraz.traverse((m) => { if (m.userData.hloubka) { const h = new Mesh(m.geometry, jenHloubka); h.renderOrder = 1; m.userData.kHloubce = h; } });
	obraz.traverse((m) => { if (m.userData.kHloubce) { const h = m.userData.kHloubce; delete m.userData.kHloubce; m.add(h); } });
	const { z: ZZ, vyska: VZ, ram, tl } = F.ZRCADLO, rm = mat('zrcadlo', '#7a5230', { kov: 0, drsnost: 0.6 }), sklo = mat('zrcadlo', '#a9c4d6', { kov: 0.55, drsnost: 0.12, oboustranny: true });
	for (const s of [-1, 1]) n.pridej('zrcadlo', box(-0.03, tl + 0.02, 0, VZ, s > 0 ? ZZ : -ZZ - ram, s > 0 ? ZZ + ram : -ZZ), rm);
	n.pridej('zrcadlo', box(-0.03, tl + 0.02, VZ - ram, VZ, -ZZ, ZZ), rm); n.pridej('zrcadlo', box(-0.03, tl + 0.02, 0, 0.06, -ZZ, ZZ), rm);
	jmeno(n.pridej('zrcadlo', box(0, 0.012, 0.06, VZ - ram, -ZZ, ZZ), sklo), 'sklo');
	const okoZ = oko('oko');
	const pZ = [[F.MICEK, ORANZ, 'micek'], [F.BOTA, ZELENA, 'bota']].map(([b, c, co]) => ({ b, kresli: paprsek(efZ, c, 0.026, 'paprsek-' + co), prodluz: carkovana(efZ, c, 0.019, 11, 'prodlouzeni-' + co) }));
	// kóty na podlaze: od předmětu k zrcadlu a od zrcadla k obrazu
	const kotaM = new MeshBasicMaterial({ color: FIALOVA }), koty = [-1, 1].map((s) => { const g = jmeno(new Group(), 'kota' + s); efZ.add(g); const u = [0, 1, 2].map(() => { const m = new Mesh(cara, kotaM); g.add(m); return m; }); return (x) => { const z = 1.6; polozTyc(u[0], [0, 0.03, z], [s * x, 0.03, z], 0.024); polozTyc(u[1], [s * x, 0.03, z - 0.16], [s * x, 0.03, z + 0.13], 0.024); polozTyc(u[2], [s * 0.03, 0.03, z - 0.16], [s * 0.03, 0.03, z + 0.13], 0.024); }; });
	const stinitko = jmeno(new Group(), 'stinitko'); efZ.add(stinitko); stinitko.add(new Mesh(box(-0.02, 0.02, 0.2, 2.35, -0.95, 0.95), plny('#ffffff')), new Mesh(box(-0.05, 0.05, 0, 0.2, -0.95, 0.95), plny('#868e96')), ...[-1, 1].map((s) => new Mesh(box(-0.04, 0.04, 0.1, 2.4, s > 0 ? 0.95 : -1.0, s > 0 ? 1.0 : -0.95), plny('#495057'))), new Mesh(box(-0.04, 0.04, 2.35, 2.4, -0.95, 0.95), plny('#495057')));

	// ══ 2. periskop ══
	const efP = n.efekt(jmeno(new Group(), 'efekty-periskop')), T = F.TRUBICE, [, yh] = F.HORNI, [, yd] = F.DOLNI, H = F.HLADINA;
	const voda = (z0, z1) => { const g = new Group(), m = new MeshStandardMaterial({ color: '#3b9ddd', roughness: 0.25, transparent: true, opacity: 0.42, depthWrite: false }); g.add(new Mesh(box(-5, 3.1, -3, H, z0, z1), m)); efP.add(g); return g; };
	voda(-1.5, -1.25); const vodaPredni = voda(1.25, 1.5), dno = new Mesh(box(-5, 3.1, -3.12, -3, -1.5, 1.5), plny('#c9b27c')); efP.add(dno);
	const hladinka = new Mesh(box(-5, 3.1, H - 0.02, H, -1.25, 0), new MeshStandardMaterial({ color: '#74c0fc', roughness: 0.2, transparent: true, opacity: 0.55, depthWrite: false })), hladinkaP = new Mesh(box(-5, 3.1, H - 0.02, H, 0, 1.25), hladinka.material); efP.add(hladinka, hladinkaP);
	const S = F.STROM, breh = new Mesh(new CapsuleGeometry(0.9, 0.35, 10, 32).rotateZ(TAU / 4).scale(1, 0.56, 1).translate(S.x, S.pata - 0.5, 0), plny('#69b34c')), skala = new Mesh(new CylinderGeometry(0.95, 1.05, H + 3.35, 36).scale(0.95, 1, 1).translate(S.x + 0.05, (S.pata - 0.55 - 3) / 2, 0), plny('#a08058')); breh.name = 'breh'; efP.add(breh, skala);
	const kmen = mat('strom', '#7b5236', matny), listi = mat('strom', '#2f9e44', matny), vyskaS = S.vrch - S.pata;
	n.pridej('strom', new CylinderGeometry(0.07, 0.1, 0.55, 18).translate(S.x, S.pata + 0.27, 0), kmen); n.pridej('strom', new SphereGeometry(0.42, 32, 24).scale(1, (vyskaS - 0.34) / 0.84, 1).translate(S.x, S.vrch - (vyskaS - 0.34) / 2, 0), listi);

	// trubice má čtvercový průřez, v řezu zmizí všechno před rovinou z = 0
	const tr = mat('trubice', '#868e96', { kov: 0.5, drsnost: 0.45 }), t = T.tl, [w, h] = [T.w, T.hrdlo], zt = T.z;
	const obe = (x0, x1, y0, y1) => { n.pridej('trubice', box(x0, x1, y0, y1, -zt, 0), tr); n.pridej('trubice', box(x0, x1, y0, y1, 0, zt), tr, { predni: true }); };
	obe(-h, w + t, yh + w, yh + w + t); obe(w, w + t, yd + w, yh + w); obe(w, h, yd + w, yd + w + t); obe(-h, -w, yh - w - t, yh - w); obe(-w - t, -w, yd - w, yh - w); obe(-w - t, h, yd - w - t, yd - w);
	for (const [z0, z1, predni] of [[-zt - t, -zt, false], [zt, zt + t, true]]) for (const [x0, x1, y0, y1] of [[-h, w + t, yh - w - t, yh + w + t], [-w - t, w + t, yd + w + t, yh - w - t], [-w - t, h, yd - w - t, yd + w + t]]) n.pridej('trubice', box(x0, x1, y0, y1, z0, z1), tr, { predni });

	const zrc = (id, [x, y], strana) => { // odrazná plocha prochází osou otáčení; odráží jen strana s kolmicí
		const g = n.skupina(id); g.position.set(x, y, 0); jmeno(g, id);
		n.pridej(id, box(-F.PUL, F.PUL, 0, 0.02, -0.44, 0.44), mat(id, '#d5e6f2', { kov: 0.9, drsnost: 0.08 }), { v: g }); n.pridej(id, box(-F.PUL, F.PUL, 0.02, 0.07, -0.44, 0.44), mat(id, '#6741d9', { kov: 0, drsnost: 0.6 }), { v: g });
		return (a) => { g.rotation.z = (-a * Math.PI) / 180 + (strana > 0 ? Math.PI : 0); };
	};
	const otocHorni = zrc('horni', F.HORNI, -1); zrc('dolni', F.DOLNI, 1)(45);

	const trup = mat('ponorka', '#5c6b7a', { kov: 0.35, drsnost: 0.55, oboustranny: true }), gt = n.skupina('ponorka'), gv = n.skupina('ponorka'); gt.position.y = yd - 0.05; gv.rotation.z = TAU / 4;
	const obl = (x0, x1, r, k) => { const b = []; for (let i = 0; i <= 14; i++) { const u = (i * Math.PI) / 28; b.push([x0 + r * (1 - Math.cos(u)) * k, r * Math.sin(u)]); } for (let i = 14; i >= 0; i--) { const u = (i * Math.PI) / 28; b.push([x1 - r * (1 - Math.cos(u)) * k, r * Math.sin(u)]); } return b; };
	const plast = (ven, dovnitr) => [...ven, ...dovnitr.reverse()];
	const [KX, KZ, ALFA] = [w + t, zt + t, 0.72]; // kde trupem a věží prochází trubice
	for (const [x0, x1, dira] of [[-2.3, -KX, 0], [-KX, KX, ALFA], [KX, 2.85, 0]]) { // plášť trupu po kusech, uprostřed nahoře je otvor pro trubici
		const cast = (b) => b.filter(([x]) => (x0 === -2.3 || x > x0) && (x1 === 2.85 || x < x1)), ven = obl(-2.3, 2.85, 1.02, 1), vni = obl(-2.21, 2.76, 0.93, 1), bok = (x, r) => (Math.abs(x) === KX ? [[x, r]] : []);
		const profil = plast([...bok(x0, 1.02), ...cast(ven), ...bok(x1, 1.02)], [...bok(x0, 0.93), ...cast(vni), ...bok(x1, 0.93)]);
		n.rotacni('ponorka', profil, trup, { v: gt, od: dira, do: Math.PI, predni: true }); n.rotacni('ponorka', profil, trup, { v: gt, od: Math.PI, do: TAU - dira });
	}
	const VR = 0.98; n.rotacni('ponorka', [[-0.95, VR - 0.08], [0.02, VR - 0.08], [0.02, VR], [-0.95, VR]], trup, { v: gv, rez: true }); // věž (osa x skupiny míří nahoru)
	for (const q of [-1, 1]) { // strop věže s otvorem pro trubici
		const o = new Shape(); o.moveTo(KX, 0); o.lineTo(VR, 0); for (let i = 1; i <= 24; i++) o.lineTo(VR * Math.cos((i * Math.PI) / 24), VR * Math.sin((i * Math.PI) / 24)); o.lineTo(-KX, 0); o.lineTo(-KX, KZ); o.lineTo(KX, KZ); o.closePath();
		n.pridej('ponorka', new ExtrudeGeometry(o, { depth: 0.07, bevelEnabled: false }).rotateX(q * Math.PI / 2).translate(0, q > 0 ? 0.09 : 0.02, 0), trup, { predni: q > 0 });
	}
	const okoP = oko('okoP'); okoP.position.set(F.ZORNICE[0] + F.OKO_R, F.ZORNICE[1], 0); okoP.lookAt(-5, F.ZORNICE[1], 0);

	const pP = [ORANZ, '#e8590c', ZELENA].map((c, i) => paprsek(efP, c, i === 1 ? 0.034 : 0.022, 'paprsek-strom' + i));
	// úhel dopadu a úhel odrazu u horního zrcadla
	const vysec = (barva, nazev) => { const g = new BufferGeometry(), KU = 16; g.setAttribute('position', new Float32BufferAttribute(new Float32Array((KU + 2) * 3), 3)); g.setIndex(Array.from({ length: KU }, (_, i) => [0, i + 1, i + 2]).flat()); const m = jmeno(new Mesh(g, new MeshBasicMaterial({ color: barva, transparent: true, opacity: 0.6, side: DoubleSide, depthWrite: false })), nazev); m.frustumCulled = false; efP.add(m); return (a, b) => { const p = g.attributes.position; p.setXYZ(0, yhX, yh, 0.02); for (let i = 0; i <= KU; i++) { const u = a + ((b - a) * i) / KU; p.setXYZ(i + 1, yhX + 0.42 * Math.cos(u), yh + 0.42 * Math.sin(u), 0.02); } p.needsUpdate = true; m.userData.uhly = [a, b]; }; }, yhX = F.HORNI[0];
	const vysece = [vysec('#ff922b', 'uhel-dopadu'), vysec('#4dabf7', 'uhel-odrazu')], kolmice = carkovana(efP, INK, 0.014, 5, 'kolmice');

	// ── popisky (jejich místa jsou pevná, proto má každá poloha svůj) ──
	const v = (co) => (s) => s.varianta === co, krok = (s, co) => !!popis.kroky[s.krok]?.[co], C = deje.cil;
	for (let d = F.VZDALENOST.od; d <= F.VZDALENOST.do; d++) {
		const tady = (s) => v('zrcadlo')(s) && C.d === d, x = d * D, p = Math.max(1.0, x), k = Math.max(0.72, x / 2);
		n.popisek('předmět', [-p, 2.3, 0], INK, (s) => tady(s) && !krok(s, 'ruce')); n.popisek('zdánlivý obraz', [p + 0.25, 2.4, 0], MODRA, (s) => tady(s) && !krok(s, 'ruce') && !krok(s, 'stinitko'));
		n.popisek(dilku(d), [-k, -0.02, 1.9], '#5f3dc4', tady); n.popisek(dilku(d), [k, -0.02, 1.9], '#5f3dc4', tady);
		n.popisek('pravá ruka', [-p, 2.45, 0.6], ORANZ, (s) => tady(s) && krok(s, 'ruce')); n.popisek('vypadá jako levá', [p + 0.2, 2.45, 0.6], ORANZ, (s) => tady(s) && krok(s, 'ruce'));
		n.popisek('stínítko je prázdné', [p + 0.2, 2.65, 0], INK, (s) => tady(s) && krok(s, 'stinitko'));
	}
	n.popisek('hladina', [2.45, H + 0.18, 0], MODRA, (s) => v('periskop')(s) && s.rozlozeni < 0.02);
	for (let a = F.SKLON.od; a <= F.SKLON.do; a += F.SKLON.krok) { const tady = (s) => v('periskop')(s) && C.sklon === a && deje.svetlo === 1 && s.rez; n.popisek(`úhel dopadu ${F.uhel(a)}°`, [-2.1, 1.6, 0], '#b93c08', tady); n.popisek(`úhel odrazu ${F.uhel(a)}°`, [-2.1, 1.04, 0], MODRA, tady); }

	// ── posuvníky ──
	const posuv = Object.fromEntries(['d', 'oko', 'sklon'].map((k) => [k, koren.querySelector(`[data-zp=${k}]`)])), hlaska = koren.querySelector('.zp-stav'), udaj = koren.querySelector('[data-zp=udaj]'), tlRez = koren.querySelector('[data-akce=rez]'), rozklad = koren.querySelector('.m3-posuv'), radky = [...koren.querySelectorAll('[data-zp-varianta]')];
	for (const [k, e] of Object.entries(posuv)) {
		e.value = C[k];
		e.addEventListener('input', () => { n.zrusKrok(); C[k] = Number(e.value); if (k !== 'd') n.rozjed(); n.zmena(); }); // místo oka a sklon mají smysl jen se světlem
	}
	const text = (e, t) => { if (e.textContent !== t) e.textContent = t; };

	// ── děj ──
	let krokMinule = -1, varianta = null, tau = 0.16, mavani = 0;
	return function obnov(s) {
		stav = s; const T0 = deje.ted, k = popis.kroky[s.krok], slozeny = s.rozlozeni < 0.02, dt = k && !slozeny ? 0 : s.dt || 0; // krok začne, až když je periskop složený
		if (s.varianta !== varianta) { varianta = s.varianta; deje.svetlo = 0; const per = varianta === 'periskop'; for (const r of radky) r.hidden = r.dataset.zpVarianta !== varianta; tlRez.hidden = rozklad.hidden = !per; efZ.visible = !per; efP.visible = per; }
		if (s.krok !== krokMinule) { // krok nastaví, odkud a kam se věci pohnou
			krokMinule = s.krok; tau = k?.tau ?? 0.16; if (k) { Object.assign(T0, k.od); Object.assign(C, k.kam); if (k.od && k.zapnuto) deje.svetlo = 1; }
		}
		if (k) s.bezi = !!k.zapnuto; // o světle rozhoduje krok
		if (s.rozlozeniCil > 0) s.bezi = false; // rozebraným periskopem světlo neprojde
		if (!s.bezi) s.vykon = 0;
		let hybe = false;
		for (const q of ['d', 'oko', 'sklon']) { const r = C[q] - T0[q]; if (s.omezeny || Math.abs(r) < (q === 'sklon' ? 0.1 : 0.01)) T0[q] = C[q]; else { T0[q] += r * (1 - Math.exp(-dt / tau)); hybe = true; } if (document.activeElement !== posuv[q] || k) { if (Number(posuv[q].value) !== C[q]) posuv[q].value = C[q]; } }
		deje.sviti = s.bezi; deje.svetlo = !s.bezi || !slozeny ? 0 : s.omezeny ? 1 : Math.min(1, deje.svetlo + dt / DOBA_SVETLA); if (s.bezi && deje.svetlo < 1) hybe = true;
		const cas = s.omezeny ? 0.3 : s.cas;
		// jádro nevybrané díly silně zešedí; tady stačí méně, ať zůstanou poznat
		if (s.vybrane.length) for (const [id, m] of materialy) if (!s.vybrane.includes(id)) m.color.copy(m.userData.barva).lerp(SEDA, 0.3);

		if (varianta === 'zrcadlo') {
			const mava = !!k?.ruce && !s.omezeny; mavani = mava ? mavani + dt : 0; if (mava) hybe = true;
			for (const r of ruce) r.rotation.x = 0.22 * Math.sin(mavani * 5);
			predmet.position.x = obraz.position.x = -T0.d * D;
			for (const m of matObrazu) if (!m.transparent || m.opacity !== PRUHLEDNOST) { if (!m.transparent) m.needsUpdate = true; m.transparent = true; m.opacity = PRUHLEDNOST; m.depthWrite = true; }
			if (!sklo.transparent) { sklo.transparent = true; sklo.needsUpdate = true; } sklo.opacity = 0.42; sklo.depthWrite = false;
			souramerny.visible = !k?.stinitko; stinitko.visible = !!k?.stinitko; stinitko.position.x = T0.d * D;
			koty[0](T0.d * D); koty[1](T0.d * D);
			const E = F.mistoOka(T0.oko), body = pZ.map((p) => { const P = F.bodPredmetu(T0.d, p.b); return [P, F.odrazDoOka(P, E), E]; }), hledi = lerp(body[0][1], body[1][1], 0.5), sm = new Vector3(...hledi).sub(new Vector3(...E)).normalize();
			okoZ.position.set(...E).addScaledVector(sm, -F.OKO_R); okoZ.lookAt(...hledi);
			pZ.forEach((p, i) => { p.kresli(body[i], deje.svetlo, cas); p.prodluz(body[i][1], F.zrcadlove(body[i][0]), deje.svetlo === 1 && !k?.stinitko); });
			text(hlaska, `Předmět je ${dilku(C.d)} před zrcadlem, obraz ${dilku(C.d)} za zrcadlem.`);
			posuv.d.setAttribute('aria-valuetext', dilku(C.d)); posuv.oko.setAttribute('aria-valuetext', `místo ${C.oko} z ${F.OKO.do}`);
		} else {
			otocHorni(T0.sklon); vodaPredni.visible = hladinkaP.visible = !s.rez;
			const tri = F.paprskyStromu(T0.sklon), r = tri[1].odrazy[0], vidno = deje.svetlo === 1 && s.rez; deje.vysledek = F.paprskyStromu(C.sklon).map((q) => q.konec);
			tri.forEach((q, i) => pP[i](q.body.map(([x, y]) => [x, y, 0]), deje.svetlo, cas));
			const u = Math.atan2(r.n[1], r.n[0]), zpet = Math.atan2(-r.dopad[1], -r.dopad[0]), od = Math.atan2(r.odraz[1], r.odraz[0]), blizko = (a) => a + TAU * Math.round((u - a) / TAU);
			vysece[0](blizko(zpet), u); vysece[1](u, blizko(od)); for (const x of ['uhel-dopadu', 'uhel-odrazu']) efP.getObjectByName(x).visible = vidno;
			kolmice([0, yh, 0.03], [r.n[0] * 0.6, yh + r.n[1] * 0.6, 0.03], vidno);
			const doOka = deje.vysledek.every((q) => q === 'oko'); text(udaj, `${C.sklon}°`); posuv.sklon.setAttribute('aria-valuetext', `sklon ${C.sklon} stupňů`);
			text(hlaska, !deje.sviti ? 'Pusť světlo a sleduj, kam dojde.' : doOka ? 'Světlo dojde do oka.' : 'Světlo skončí na stěně trubice, do oka nedojde.');
		}
		return hybe;
	};
}

/** Vlastní ovládání: ruční zásah uprostřed kroku krok zruší; s variantou se mění i řez. */
function pripoj({ koren, scena }) {
	const s = scena.stav;
	koren.addEventListener('click', (e) => {
		const b = e.target.closest('button'); if (!b) return;
		if (b.dataset.akce === 'chod' && s.rozlozeniCil > 0) scena.rozloz(0); // světlo se pustí do složeného periskopu
		if (b.dataset.varianta && b.dataset.varianta !== s.varianta) { scena.rozloz(0); scena.vyber(null); scena.chod(false); s.vykon = 0; scena.rez(b.dataset.varianta === 'periskop'); scena.vychozi(); }
		if (b.dataset.akce === 'chod' && s.krok >= 0) scena.vyber(null);
	}, true);
}

export const model = {
	...popis, postav, pripoj, deje, rychlost: 0.2,
	zaber: () => ((stav?.varianta ?? popis.vychoziVarianta) === 'zrcadlo' ? [[-3.65, -0.1, -1.3], [3.65, 2.75, 1.5]] : [[-4.95, -3.1, -0.6], [3.05 + 5.15 * (stav?.rozlozeni ?? 0), 3.0, 0.6]]), // s rozložením se záběr rozšíří doprava
};
