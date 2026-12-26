// Přečerpávací elektrárna: stavba 3D dílů a pohyb. Rozměry, trasy a děj určuje vypocet.js.
import { InstancedMesh, BoxGeometry, CylinderGeometry, ConeGeometry, TubeGeometry, TorusGeometry, CatmullRomCurve3, BufferGeometry, Float32BufferAttribute, Shape, ShapeGeometry, ExtrudeGeometry, Matrix4, Quaternion, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rotacni, venec, TAU } from '../../jadro/tvary.js';
import * as V from './vypocet.js';
import { popis, BARVY } from './popis.js';

const { HORNI, DOLNI, STENA: S, STROJ: T, GENERATOR: G, HALA, HORA, TRUBKA: R, PLAST } = V;
const NAHORU = new Vector3(0, 1, 0), REZ = '#b2503a', v3 = (p) => new Vector3(...p);
const box = (x0, x1, y0, y1, z0, z1) => new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
const tyc = (a, b, r, n = 6) => { const p = v3(a), q = v3(b), s = q.clone().sub(p); return new CylinderGeometry(r, r, s.length(), n).applyQuaternion(new Quaternion().setFromUnitVectors(NAHORU, s.clone().normalize())).translate(...p.add(q).multiplyScalar(0.5).toArray()); };
const slij = (tvary) => mergeGeometries(tvary.map((t) => { const g = t.index ? t.toNonIndexed() : t; g.deleteAttribute('uv'); return g; }));
const obrys = (body) => { const o = new Shape(); body.forEach(([x, y], i) => o[i ? 'lineTo' : 'moveTo'](x, y)); return o; };
const deska = (body, z0, z1) => new ExtrudeGeometry(obrys(body), { depth: z1 - z0, bevelEnabled: false }).translate(0, 0, z0);
const HL = { horni: [HORNI.x[0] - S, HORNI.x[1] + S], dolni: [DOLNI.x[0] - S, DOLNI.x[1] + S] }, OKRAJ = HORNI.dno + HORNI.hloubka, BREH = DOLNI.dno + DOLNI.hloubka, ZV = HORNI.z + S;
const POSUV = (o, k, d) => o.map(([p, n]) => [p[0] + n[0] * k, p[1] + n[1] * k, d]); // okraj trubky posunutý o k do strany

/** Půlka trubky podél trasy v rovině řezu: a0 až a1, PI až 2 PI je zadní půlka. */
function pultrubka(o, r0, r1, a0, a1) {
	const pos = [], idx = [], K = 14;
	for (const [r, ven] of [[r1, 1], [r0, -1]]) { const z = pos.length / 3; o.forEach(([p, n], i) => { for (let k = 0; k <= K; k++) { const a = a0 + ((a1 - a0) * k) / K; pos.push(p[0] + n[0] * r * Math.cos(a), p[1] + n[1] * r * Math.cos(a), r * Math.sin(a)); if (i && k) { const q = z + i * (K + 1) + k, w = q - K - 1; idx.push(...(ven > 0 ? [q, w, q - 1, w, w - 1, q - 1] : [q, q - 1, w, w, q - 1, w - 1])); } } }); }
	const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const pruh = (o, k0, k1) => new ShapeGeometry(obrys([...POSUV(o, k0), ...POSUV(o, k1).reverse()]));

let ted = null, st = null, zapis = null, prepni = null; // živý stav jádra, stav vody a napojení panelu

function postav(n) {
	st = V.novyStav(st?.horni); // po uspání zůstane voda tam, kde byla
	const KOV = { kov: 0.45, drsnost: 0.45, oboustranny: true }, MAT = { kov: 0, drsnost: 0.85, oboustranny: true }, HR = { kov: 0.6, drsnost: 0.35 };
	const dej = (id, barva, tvary, jak = MAT, v) => n.pridej(id, slij([tvary].flat()), n.material(id, barva, jak), v);
	const PRED = { predni: true };

	// ── nádrže: betonová vana a voda, obě stejně velké ──
	const voda = {};
	for (const [id, N, ustiX] of [['horni', HORNI, V.PRIVOD[0][0]], ['dolni', DOLNI, V.ODPAD.at(-1)[0]]]) {
		const [a, b] = N.x, d = N.dno, h = d + N.hloubka + 0.06, u = [ustiX - R, ustiX + R], beton = n.material(id, '#c3c0b4', MAT);
		const vana = (z0, z1, zad, dira) => slij([box(a - S, a, d - S, h, z0, z1), box(b, b + S, d - S, h, z0, z1), box(a, u[0], d - S, d, z0, z1), box(u[1], b, d - S, d, z0, z1), box(...u, d - S, d, ...dira), box(a - S, b + S, d - S, h, ...zad)]);
		n.pridej(id, vana(-N.z, 0, [-ZV, -N.z], [-N.z, -R]), beton); n.pridej(id, vana(0, N.z, [N.z, ZV], [R, N.z]), beton, PRED);
		dej(id, REZ, [[a - S, a, d - S, h], [b, b + S, d - S, h], [a, u[0], d - S, d], [u[1], b, d - S, d]].map(([x0, x1, y0, y1]) => box(x0, x1, y0, y1, 0, 0.006)));
		const m = n.material(id, BARVY.voda, { kov: 0, drsnost: 0.35 });
		voda[id] = [[-N.z, 0], [0, N.z]].map(([z0, z1], i) => { const w = n.pridej(id, box(a + 0.004, b - 0.004, 0, 1, z0, z1), m, { predni: !!i }); w.position.y = d; w.name = 'voda-' + id; return w; });
	}

	// ── potrubí v řezu: zadní půlka trubky, voda a šipky ──
	const trasy = [V.PRIVOD, V.ODPAD].map(V.okraje), dolu = n.skupina('potrubi', { rozlozeni: [2, -1.4, 0] }), sipky = [];
	trasy.forEach((o, i) => {
		const v = i ? { v: dolu } : {}, kov = n.material('potrubi', '#8fa3b5', KOV);
		n.pridej('potrubi', pultrubka(o, R, R + PLAST, Math.PI, TAU), kov, v); n.pridej('potrubi', pultrubka(o, R, R + PLAST, 0, Math.PI), kov, { ...v, ...PRED });
		for (const z of [1, -1]) n.pridej('potrubi', pruh(o, z * R, z * (R + PLAST)).translate(0, 0, 0.008), n.material('potrubi', REZ, MAT), v);
		n.pridej('potrubi', pruh(o, -R, R).translate(0, 0, -0.03), n.material('potrubi', '#a5d8ff', { kov: 0, drsnost: 0.5, oboustranny: true }), v);
		const c = V.cara(V.zaobli([V.PRIVOD, V.ODPAD][i])), pocet = Math.round(c.delka / 0.62), g = new InstancedMesh(new ConeGeometry(1, 1.8, 16), n.material('potrubi', BARVY.sipka, { kov: 0, drsnost: 0.5 }), pocet);
		g.frustumCulled = false; g.name = 'sipky-voda'; n.pridej('potrubi', g, null, v); sipky.push({ g, c, pocet, r: 0.135, z: 0.06, mira: 1.25 });
	});

	// ── stroj na svislé hřídeli: osa x tvaru míří vzhůru ──
	const naOse = (id) => { const g = n.skupina(id); g.position.x = T.x; g.rotation.z = Math.PI / 2; return g; };
	const tS = naOse('turbina'), tR = n.skupina('turbina', { v: tS }), gS = naOse('generator'), gR = n.skupina('generator', { v: gS });
	n.rotacni('turbina', [[T.od, R + PLAST], [T.od, T.r + 0.08], [T.do + 0.08, T.r + 0.08], [T.do + 0.08, 0.12], [T.do, 0.12], [T.do, T.r], [T.od + 0.08, T.r], [T.od + 0.08, R + PLAST]], n.material('turbina', '#8fa3b5', KOV), { v: tS, rez: true });
	n.pridej('turbina', rotacni([[T.od + 0.09, 0], [T.od + 0.09, T.r - 0.01], [T.do - 0.01, T.r - 0.01], [T.do - 0.01, 0]], Math.PI, TAU, 48), n.material('turbina', '#a5d8ff', { kov: 0, drsnost: 0.6, oboustranny: true }), { v: tS });
	n.pridej('turbina', new ShapeGeometry(obrys([[0.3, -0.35 - R], [0.42, -0.35 - R], [0.42, -0.35 + R], [0.3, -0.35 + R]])).translate(0, 0, 0.012), n.material('turbina', '#a5d8ff', { kov: 0, drsnost: 0.6, oboustranny: true })); // ústí přívodu v plášti
	n.rotacni('turbina', [[T.od + 0.12, 0], [T.kolo - 0.12, 0.1], [T.kolo - 0.05, 0.16], [T.kolo + 0.16, 0.16], [T.kolo + 0.24, 0.08], [G.od - 0.06, 0.08], [G.od - 0.06, 0]], n.material('turbina', '#c5cbd1', HR), { v: tR });
	n.pridej('turbina', venec({ x: T.kolo + 0.05, r0: 0.14, r1: T.r - 0.03, tetiva0: 0.26, tetiva1: 0.34, uhel0: 35, uhel1: 55, prohnuti: 0.04, tloustka: 0.12, pocet: 8 }), n.material('turbina', '#5f6c78', KOV), { v: tR });
	const zn = n.material('turbina', '#e8590c', MAT); n.pridej('turbina', box(0.02, 0.5, 0.06, 0.1, -0.035, 0.035), zn, { v: tR }); // značka na hřídeli: je na ní vidět otáčení
	n.tukaci('turbina', [[T.od, 0], [T.od, T.r + 0.08], [T.do, T.r + 0.08], [T.do, 0]], { v: tS });
	// oblouková šipka před hřídelí: kam se kolo točí (jedna pro den, druhá pro noc)
	const oblouk = [1, -1].map((z) => {
		const od = 0.55, k = Math.PI - 0.75, r = 0.3, g = n.skupina('turbina', { v: tS }), m = n.material('turbina', '#e8590c', MAT);
		n.pridej('turbina', new TorusGeometry(r, 0.03, 8, 28, k - od).rotateZ(od).applyMatrix4(new Matrix4().makeBasis(new Vector3(0, 1, 0), new Vector3(0, 0, 1), new Vector3(1, 0, 0))), m, { v: g });
		n.pridej('turbina', new ConeGeometry(0.1, 0.22, 14).applyQuaternion(new Quaternion().setFromUnitVectors(NAHORU, new Vector3(0, -Math.sin(k), Math.cos(k)))).translate(0, r * Math.cos(k), r * Math.sin(k)), m, { v: g });
		g.position.x = 0.27; if (z < 0) g.rotation.x = Math.PI; g.name = z > 0 ? 'oblouk-noc' : 'oblouk-den'; return g;
	});
	oblouk[1].rotation.set(0, 0, 0); oblouk[1].scale.y = -1; // zrcadlo: stejný oblouk, opačný smysl

	n.rotacni('generator', [[G.od, 0.6], [G.od, G.r], [G.do, G.r], [G.do, 0.6]], n.material('generator', '#ffd43b', { kov: 0.1, drsnost: 0.55, oboustranny: true }), { v: gS, rez: true });
	['#f08c4a', '#b197fc', '#69b87a'].forEach((b, i) => { for (const p of [0, Math.PI]) { const u = Math.PI + 0.55 + i * (Math.PI / 3) + p, uh = ((u % TAU) + TAU) % TAU; n.pridej('generator', rotacni([[G.od + 0.1, 0.5], [G.od + 0.1, 0.6], [G.do - 0.1, 0.6], [G.do - 0.1, 0.5]], u - 0.3, u + 0.3, 72), n.material('generator', b, { kov: 0.1, drsnost: 0.55, oboustranny: true }), { v: gS, predni: uh > 0.3 && uh < Math.PI - 0.1 }); } });
	n.rotacni('generator', [[G.od - 0.06, 0], [G.od - 0.06, 0.08], [G.do + 0.1, 0.08], [G.do + 0.1, 0]], n.material('generator', '#c5cbd1', HR), { v: gR });
	for (const [b, u] of [['#ee6b6b', -0.95], ['#5aaee8', Math.PI - 0.95]]) {
		const m = n.material('generator', b, { kov: 0.1, drsnost: 0.5, oboustranny: true }); n.pridej('generator', rotacni([[G.od + 0.14, 0.05], [G.od + 0.14, 0.44], [G.do - 0.14, 0.44], [G.do - 0.14, 0.05]], u, u + 1.9, 72), m, { v: gR });
		for (const x of [G.od + 0.14, G.do - 0.14]) n.pridej('generator', new ShapeGeometry(obrys([[0, 0], ...Array.from({ length: 13 }, (_, i) => { const a = u + (1.9 * i) / 12; return [-0.44 * Math.sin(a), 0.44 * Math.cos(a)]; })])).rotateY(Math.PI / 2).translate(x, 0, 0), m, { v: gR });
	}
	n.tukaci('generator', [[G.od, 0], [G.od, G.r], [G.do, G.r], [G.do, 0]], { v: gS });
	dej('generator', '#a9a294', [-1, 1].map((z) => box(T.x + z * 0.69 - 0.1, T.x + z * 0.69 + 0.1, 0, G.od, -0.3, -0.05)));

	// ── vedení do sítě ──
	const el = V.cara(V.zaobli(V.VEDENI, 0.3));
	dej('vedeni', '#4a5259', new TubeGeometry(new CatmullRomCurve3(Array.from({ length: 70 }, (_, i) => v3(el.misto((el.delka * i) / 69.01)[0]).add(new Vector3(0, 0, 0.03)))), 120, 0.035, 8), KOV);
	dej('vedeni', '#8a939c', V.STOZARY.flatMap(([x, dno, vrch, z]) => { const t = [], h = vrch + 0.3 - dno, w = (v) => 0.3 - 0.24 * (v / h), q = (i, v) => [x + (i % 4 < 2 ? -1 : 1) * w(v), dno + v, z + ((i + 1) % 4 < 2 ? -1 : 1) * w(v)]; for (let i = 0; i < 4; i++) { t.push(tyc(q(i, 0), q(i, h), 0.035, 5)); for (let k = 0; k < 5; k++) t.push(tyc(q(i, (h * k) / 5), q(i + 1, (h * (k + 1)) / 5), 0.018, 4)); } t.push(tyc([x - 0.1, vrch + 0.1, z - 0.5], [x + 0.1, vrch + 0.1, z + 0.5], 0.04, 5)); return t; }), KOV);
	{ const pocet = 11, g = new InstancedMesh(new ConeGeometry(1, 1.9, 14), n.material('vedeni', BARVY.energie, { kov: 0, drsnost: 0.5 }), pocet); g.frustumCulled = false; g.name = 'sipky-elektrina'; n.pridej('vedeni', g); sipky.push({ g, c: el, pocet, r: 0.17, z: 0.08, mira: 1.5 }); }

	// ── hora: zadní vrstvy zůstanou, přední v řezu zmizí ──
	{
		const [x0, x1] = HORA.x, y0 = HORA.dno, [[sx, sy], [mx, my], [ux, uy]] = HORA.svah, k = R + PLAST, [p1, p2] = trasy, W = T.r + 0.08, dno1 = HORNI.dno - S, dno2 = DOLNI.dno - S;
		const vnitrni = (o, z, od, po) => POSUV(o, z * k).filter(([, y]) => y < od && y > po), pd = (o) => o.map(([x, y]) => [x, y]);
		const L1 = pd(POSUV(p1, -k)).filter(([, y]) => y < dno1 - 1e-6), P1 = pd(POSUV(p1, k)).filter(([, y]) => y < dno1 - 1e-6), L2 = pd(POSUV(p2, -k)).filter(([, y]) => y < dno2 - 1e-6), P2 = pd(POSUV(p2, k)).filter(([, y]) => y < dno2 - 1e-6), px = V.PRIVOD[0][0], qx = V.ODPAD.at(-1)[0];
		const spodni = [[x0, y0], [x1, y0], [x1, BREH], [HL.dolni[1], BREH], [HL.dolni[1], dno2], [qx + k, dno2], ...L2.reverse(), [T.x - W, T.od], [T.x - W, -0.35 - k], ...L1.reverse(), [px - k, dno1], [HL.horni[0], dno1], [HL.horni[0], OKRAJ], [x0, OKRAJ]];
		const vrchni = [[px + k, dno1], ...P1, [T.x - W, -0.35 + k], [T.x - W, HALA.y[0]], [HALA.x[0], HALA.y[0]], [HALA.x[0], HALA.y[1]], [HALA.x[1], HALA.y[1]], [HALA.x[1], HALA.y[0]], [T.x + W, HALA.y[0]], [T.x + W, T.od], ...P2, [qx - k, dno2], [HL.dolni[0], dno2], [HL.dolni[0], BREH], [ux, uy], [mx, my], [sx, sy], [HL.horni[1], OKRAJ], [HL.horni[1], dno1]];
		const cely = [[x0, y0], [x1, y0], [x1, BREH], [ux, uy], [mx, my], [sx, sy], [x0, OKRAJ]];
		// hala se strojem: světlé stěny, strop a podlaha v zadní části
		{ const [a, b] = HALA.x, [c, d] = HALA.y, w = 0.05; dej('hora', '#e9e4d6', [box(a, b, c, d, -ZV, -ZV + w), box(a, a + w, c, d, -ZV, 0), box(b - w, b, c, d, -ZV, 0), box(a, b, d - w, d, -ZV, 0), box(a, b, c, c + 0.02, -ZV, 0)]); }
		const zem = [n.material('hora', '#cfa97c', MAT), n.material('hora', '#b9946a', MAT)], trava = n.material('hora', '#8fbf6a', MAT), t = 0.07;
		const nahore = (b) => [...b, ...b.map(([x, y]) => [x, y + t]).reverse()], kryt = [[[x0, OKRAJ], [HL.horni[0], OKRAJ]], [[HL.horni[1], OKRAJ], [sx, sy], [mx, my], [ux, uy], [HL.dolni[0], BREH]], [[HL.dolni[1], BREH], [x1, BREH]]], celyKryt = [[x0, OKRAJ], [sx, sy], [mx, my], [ux, uy], [x1, BREH]];
		for (const z of [-1, 1]) {
			const v = z > 0 ? PRED : {}, uvn = z > 0 ? [0, ZV] : [-ZV, 0], ven = z > 0 ? [ZV, HORA.z] : [-HORA.z, -ZV];
			for (const b of [spodni, vrchni]) n.pridej('hora', deska(b, ...uvn), zem, v);
			n.pridej('hora', deska(cely, ...ven), zem, v);
			n.pridej('hora', slij([...kryt.map((b) => deska(nahore(b), ...uvn)), deska(nahore(celyKryt), ...ven)]), trava, v);
		}
	}

	// ── popisky ──
	const slozeno = (s) => s.rozlozeni < 0.02, cele = (s) => s.krok < 0, den = (s) => s.varianta === 'den', noc = (s) => s.varianta === 'noc', V_ = '#1864ab', E_ = '#a33403';
	const pop = (t, m, b, ...kdy) => n.popisek(t, m, b, (s) => slozeno(s) && kdy.every((k) => k(s))), kr = (...i) => (s) => i.includes(s.krok);
	pop('horní nádrž', [-4.55, 2.95, 0.1], '#2b2a26', (s) => cele(s) || kr(3, 6)(s)); pop('dolní nádrž', [5.45, -0.4, 0.1], '#2b2a26', (s) => cele(s) || kr(3, 6)(s));
	pop('voda teče dolů', [-4.1, 0.9, 0.2], V_, den, (s) => cele(s) || kr(3)(s)); pop('voda teče nahoru', [-4.1, 0.9, 0.2], V_, noc, cele);
	pop('elektřina do sítě', [4.1, 5.9, -1.7], E_, den, cele); pop('elektřina ze sítě', [4.1, 5.9, -1.7], E_, noc, cele);
	pop('elektřina ze sítě', [3.6, 5.75, -1.7], E_, kr(0)); pop('elektřina do sítě', [3.6, 5.75, -1.7], E_, kr(5));
	pop('motor', [1.95, 2.55, 0.1], '#2b2a26', kr(1)); pop('čerpadlo', [2.2, -0.6, 0.1], '#2b2a26', kr(1));
	pop('voda přibývá', [-4.55, 2.95, 0.1], V_, kr(2)); pop('voda ubývá', [5.45, -0.4, 0.1], V_, kr(2));
	pop('turbína', [2.1, -0.6, 0.1], '#2b2a26', kr(4)); pop('generátor', [2.3, 2.55, 0.1], '#2b2a26', kr(5));
	pop('spotřebuje 4 000 MWh', [3.7, 5.9, -1.7], E_, kr(6), noc); pop('vrátí 3 000 MWh', [3.7, 5.9, -1.7], E_, kr(6), den);

	// ── pohyb ──
	const M4 = new Matrix4(), Q = new Quaternion(), K = new Vector3(), B = new Vector3(), D = new Vector3();
	return (s) => {
		ted = s;
		const d = V.posun(st, s), h = V.vysky(st), z = Math.sign(st.tok) || 1, sila = Math.abs(st.tok);
		if (d.stop) { s.bezi = false; }
		for (const id of ['horni', 'dolni']) for (const w of voda[id]) w.scale.y = h[id];
		tR.rotation.x = gR.rotation.x = st.uhel % TAU;
		oblouk[0].visible = z < 0; oblouk[1].visible = z > 0;
		for (const x of sipky) {
			const krokuj = x.c.delka / x.pocet, posun = (((st.draha * x.mira) % x.c.delka) + x.c.delka) % x.c.delka;
			for (let i = 0; i < x.pocet; i++) {
				const q = ((i + 0.5) * krokuj + posun) % x.c.delka, [p, smer] = x.c.misto(q), r = Math.max(1e-4, x.r * sila * Math.min(1, q / 0.25, (x.c.delka - q) / 0.25));
				x.g.setMatrixAt(i, M4.compose(B.set(p[0], p[1], p[2] + x.z), Q.setFromUnitVectors(NAHORU, D.set(...smer).multiplyScalar(z)), K.set(r, r, r)));
			}
			x.g.instanceMatrix.needsUpdate = true; x.g.boundingSphere = null;
		}
		zapis?.(s);
		if (d.prepni) prepni?.(d.prepni);
		return d.hybe;
	};
}

// ── panel a záběry ──
const CELEK = [[-5.9, -2, -1.2], [6.4, 6.1, 0.3]], ROZLOZENO = [[-10, -8.2, -1.2], [9, 7.3, 0.3]], PRED = 1.6;
const ZABERY = [null, [[-1.9, -1.8, -0.6], [2.9, 2.85, 0.6]], null, null, [[-1.5, -1.8, -0.5], [2.5, 0.9, 0.5]], null, null];

export const model = {
	...popis, rychlost: 0.2, otacekNaCyklus: 1, postav,
	zaber() {
		if (!ted) return CELEK;
		if (ted.rozlozeniCil === 0 && ZABERY[ted.krok]) return ZABERY[ted.krok];
		const e = ted.rozlozeni, vpredu = ted.rez ? 0 : PRED; // bez řezu je vidět i přední část hory
		return CELEK.map((b, i) => b.map((x, j) => +(x + (ROZLOZENO[i][j] - x) * e + (i && j === 2 ? vpredu : 0)).toFixed(2)));
	},
	pripoj({ koren, scena, karta }) {
		const q = (j) => koren.querySelector(`[data-pe=${j}]`), el = Object.fromEntries(['horni', 'dolni', 'horni-pruh', 'dolni-pruh', 'stav'].map((j) => [j, q(j)])), en = [...koren.querySelectorAll('[data-pe=energie]')];
		const pis = (e, t) => { if (e.textContent !== t) e.textContent = t; };
		// střed záběru jednoho kroku leží daleko od středu modelu: jádro ho nesmí stáhnout zpátky
		let nejdal = scena.ovl.maxDistance;
		Object.defineProperties(scena.ovl, { maxDistance: { get: () => nejdal, set: (d) => { nejdal = Math.max(nejdal, d); } }, maxTargetRadius: { get: () => 16, set() {} } });
		zapis = (s) => {
			const h = V.hladiny(st); for (const j of ['horni', 'dolni']) { pis(el[j], `${h[j]} %`); const w = `${h[j]}%`; if (el[j + '-pruh'].style.width !== w) el[j + '-pruh'].style.width = w; }
			pis(el.stav, V.veta(st, s.varianta, s.bezi || s.vykon > 0)); if (koren.dataset.rezim !== s.varianta) koren.dataset.rezim = s.varianta;
			V.PREMENY[s.varianta].forEach((x, i) => { pis(en[i], x); if (en[i].dataset.druh !== x) en[i].dataset.druh = x; });
		};
		prepni = (v) => { scena.varianta(v); karta(); };
		scena.budik();
	},
	uklid() { ted = null; zapis = null; prepni = null; },
};
