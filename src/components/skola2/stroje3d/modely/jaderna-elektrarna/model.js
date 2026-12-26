// Jaderná elektrárna: stavba 3D dílů a pohyb. Trasy trubek a návaznost tepla, páry a elektřiny určuje vypocet.js.
import { InstancedMesh, Mesh, Group, BoxGeometry, CylinderGeometry, ConeGeometry, SphereGeometry, TubeGeometry, CatmullRomCurve3, BufferGeometry, Float32BufferAttribute, MeshStandardMaterial, Shape, ShapeGeometry, ExtrudeGeometry, Matrix4, Quaternion, Vector3, Color, DoubleSide } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rotacni, venec, mezi, TAU } from '../../jadro/tvary.js';
import * as V from './vypocet.js';
import { popis, BARVY } from './popis.js';

const { REAKTOR: R, KONTEJNMENT: K, PARO: P, TURBINA: T, GENERATOR: G, KOND: C, VEZ: W } = V;
const NAHORU = new Vector3(0, 1, 0), SEDA = new Color('#ccd2d8'), TEPLA = new Color(BARVY.tepla), CHLADNA = new Color(BARVY.chladna), PARA = new Color(BARVY.para), REZ = '#b2503a';
const v3 = (p) => new Vector3(...p);
const box = (x0, x1, y0, y1, z0, z1) => new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
const tyc = (a, b, r, n = 8) => { const p = v3(a), q = v3(b), s = q.clone().sub(p); return new CylinderGeometry(r, r, s.length(), n).applyQuaternion(new Quaternion().setFromUnitVectors(NAHORU, s.clone().normalize())).translate(...p.add(q).multiplyScalar(0.5).toArray()); };
const valec = (x, z, y0, y1, r, n = 14) => new CylinderGeometry(r, r, y1 - y0, n).translate(x, (y0 + y1) / 2, z);
const slij = (tvary) => mergeGeometries(tvary.map((t) => { const g = t.index ? t.toNonIndexed() : t; g.deleteAttribute('uv'); return g; }));
/** Tvar {pos, nor, idx} s osou x → svislá osa v místě [x, z]; úhel 0 až PI je přední půlka. */
function svisly(d, x, z) { const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(d.pos, 3)); g.setAttribute('normal', new Float32BufferAttribute(d.nor, 3)); g.setIndex(d.idx); return g.rotateZ(Math.PI / 2).translate(x, 0, z); }
/** Obrys nádoby se zaoblenými konci [y, r] zdola nahoru. */
const nadoba = (dno, vrch, r, h) => { const b = []; for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI / 2; b.push([dno + h * (1 - Math.cos(a)), r * Math.sin(a)]); } for (let i = 8; i >= 0; i--) { const a = (i / 8) * Math.PI / 2; b.push([vrch - h * (1 - Math.cos(a)), r * Math.sin(a)]); } return b; };
const nahoda = (i) => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };

let ted = null, st = null; // živý stav jádra a výkonu elektrárny

function postav(n) {
	st = V.novyStav();
	const KOV = { kov: 0.45, drsnost: 0.45 }, MAT = { kov: 0, drsnost: 0.8 }, OBE = { oboustranny: true };
	const rezMat = {}, plocha = (id) => (rezMat[id] ??= n.material(id, REZ, { kov: 0, drsnost: 0.75, oboustranny: true }));
	const dej = (id, barva, tvary, jak = MAT, v) => n.pridej(id, slij([tvary].flat()), n.material(id, barva, jak), { v });
	/** Svislé rotační těleso z obrysu [y, r]; v řezu přední půlka zmizí a stěna má barvu řezu. */
	const stojici = (id, profil, mat, x, z = 0, rezem = true) => {
		n.pridej(id, svisly(rotacni(profil, Math.PI, TAU, 64), x, z), mat); n.pridej(id, svisly(rotacni(profil, 0, Math.PI, 64), x, z), mat, { predni: true });
		if (rezem) for (const s of [-1, 1]) { const o = new Shape(); profil.forEach(([y, r], i) => o[i ? 'lineTo' : 'moveTo'](s * r, y)); n.pridej(id, new ShapeGeometry(o).translate(x, 0, z), rezem === true ? plocha(id) : rezem); }
	};
	const nohy = (id, x, r, vrch) => dej(id, '#7b858f', [-1, 1].flatMap((a) => [-1, 1].map((b) => valec(x + a * r, b * r, 0.02, vrch, 0.05, 8))), KOV);

	// ── reaktor: tlaková nádoba, voda, palivové tyče ──
	const plast = (dno, vrch, r, h, t) => [...nadoba(dno - t, vrch + t, r + t, h + t), ...nadoba(dno, vrch, r, h).reverse()];
	stojici('reaktor', plast(R.dno, R.vrch, R.r, 0.35, R.stena), n.material('reaktor', '#8f9ba6', { ...KOV, ...OBE }), R.x);
	{
		const voda = n.material('reaktor', '#a5d8ff', { kov: 0, drsnost: 0.5, oboustranny: true }), obrys = nadoba(R.dno, R.vrch, R.r - 0.01, 0.35), o = new Shape();
		obrys.forEach(([y, r], i) => o[i ? 'lineTo' : 'moveTo'](r, y)); [...obrys].reverse().forEach(([y, r]) => o.lineTo(-r, y));
		n.pridej('reaktor', new ShapeGeometry(o).translate(R.x, 0, -0.04), voda);
	}
	nohy('reaktor', R.x, 0.5, 1.0);
	const palivo = n.material('reaktor', BARVY.palivo, { kov: 0, drsnost: 0.5 });
	n.pridej('reaktor', slij([-0.5, -0.3, -0.1, 0.1, 0.3, 0.5].map((x) => valec(R.x + x, 0.05, R.zona[0], R.zona[1], 0.06))), palivo);
	dej('reaktor', '#5c6670', box(R.x - 0.58, R.x + 0.58, R.zona[0] - 0.07, R.zona[0], -0.03, 0.12), KOV);

	// ── regulační a havarijní tyče ──
	const zdvih = R.zona[1] - R.zona[0], tyce = n.skupina('tyce'), Y = R.zona[1], reg = [-0.4, 0, 0.4], hav = [-0.2, 0.2];
	dej('tyce', '#495057', [...reg.map((x) => valec(R.x + x, 0.05, Y, Y + 1.75, 0.055)), box(R.x - 0.47, R.x + 0.47, Y + 1.7, Y + 1.8, -0.03, 0.13)], KOV, tyce);
	dej('tyce', '#9c36b5', hav.map((x) => valec(R.x + x, 0.05, Y + 0.1, Y + 1.1, 0.05)), KOV);

	// ── kontejnment ──
	{
		const t = K.stena, kop = (r, h) => Array.from({ length: 15 }, (_, i) => { const a = (i / 14) * Math.PI / 2; return [K.vrch + h * Math.sin(a), r * Math.cos(a)]; });
		stojici('kontejnment', [[0, 0], [0, K.r], ...kop(K.r, 1.95), ...kop(K.r - t, 1.95 - t).reverse(), [0.1, K.r - t], [0.1, 0]], n.material('kontejnment', '#ddd8ca', { ...MAT, ...OBE }), K.x);
	}

	// ── parogenerátor: voda 2. okruhu kolem trubek, nahoře pára ──
	stojici('parogenerator', plast(P.dno, P.vrch, P.r, 0.3, P.stena), n.material('parogenerator', '#9aa7b4', { ...KOV, ...OBE }), P.x);
	{
		const deska = (y0, y1, barva) => { const b = nadoba(P.dno, P.vrch, P.r - 0.01, 0.3), k = [], o = new Shape(); for (let i = 0; i <= 40; i++) { const y = y0 + ((y1 - y0) * i) / 40; k.push([mezi(b, y, 1), y]); } k.forEach(([r, y], i) => o[i ? 'lineTo' : 'moveTo'](r, y)); k.reverse().forEach(([r, y]) => o.lineTo(-r, y)); n.pridej('parogenerator', new ShapeGeometry(o).translate(P.x, 0, -0.42), n.material('parogenerator', barva, { kov: 0, drsnost: 0.6, oboustranny: true })); };
		deska(P.dno, P.hladina, '#a5d8ff'); deska(P.hladina, P.vrch, BARVY.para);
	}
	nohy('parogenerator', P.x, 0.4, 1.15);

	// ── turbína a generátor na společné hřídeli ──
	const naOse = (id) => { const g = n.skupina(id); g.position.y = T.y; return g; };
	const tS = naOse('turbina'), tR = naOse('turbina'), gS = naOse('generator'), gR = naOse('generator'), rT = (x) => T.r[0] + ((T.r[1] - T.r[0]) * (x - T.od)) / (T.do - T.od);
	n.rotacni('turbina', [[T.od - 0.07, 0.14], [T.od - 0.07, T.r[0] + 0.12], [T.do + 0.07, T.r[1] + 0.12], [T.do + 0.07, 0.14], [T.do, 0.14], [T.do, T.r[1] + 0.04], [T.od, T.r[0] + 0.04], [T.od, 0.14]], n.material('turbina', '#8fa3b5', { ...KOV, ...OBE }), { v: tS, rez: true });
	const HR = { kov: 0.6, drsnost: 0.35 }, listy = n.material('turbina', '#5f6c78', { ...KOV, ...OBE });
	n.rotacni('turbina', [[T.od - 0.15, 0], [T.od - 0.15, 0.09], [T.od, 0.09], [T.od + 0.05, 0.17], [T.do - 0.05, 0.27], [T.do, 0.09], [G.od - 0.1, 0.09], [G.od - 0.1, 0]], n.material('turbina', '#c5cbd1', HR), { v: tR });
	for (let i = 0; i < 6; i++) { const x = T.od + 0.2 + i * 0.3, r = rT(x); n.pridej('turbina', venec({ x, r0: 0.17 + i * 0.02, r1: r, tetiva0: 0.15, tetiva1: 0.17, uhel0: 25, uhel1: 50, prohnuti: 0.12, tloustka: 0.12, pocet: 18 }), listy, { v: tR }); }
	{ const m = n.material('turbina', '#e8590c', MAT); n.pridej('turbina', box(T.do + 0.12, G.od - 0.14, 0.08, 0.115, -0.03, 0.03), m, { v: tR }); } // značka na hřídeli: je na ní vidět otáčení
	n.tukaci('turbina', [[T.od, 0], [T.od, T.r[0]], [T.do, T.r[1]], [T.do, 0]], { v: tS });
	n.rotacni('generator', [[G.od, 0.6], [G.od, G.r], [G.do, G.r], [G.do, 0.6]], n.material('generator', '#ffd43b', { kov: 0.1, drsnost: 0.55, oboustranny: true }), { v: gS, rez: true });
	['#f08c4a', '#b197fc', '#69b87a'].forEach((b, i) => { for (const p of [0, Math.PI]) { const u = Math.PI + 0.55 + i * (Math.PI / 3) + p, g = rotacni([[G.od + 0.12, 0.5], [G.od + 0.12, 0.6], [G.do - 0.12, 0.6], [G.do - 0.12, 0.5]], u - 0.3, u + 0.3, 72); const uh = ((u % TAU) + TAU) % TAU; n.pridej('generator', g, n.material('generator', b, { kov: 0.1, drsnost: 0.55, oboustranny: true }), { v: gS, predni: uh > 0.3 && uh < Math.PI - 0.1 }); } });
	n.rotacni('generator', [[G.od - 0.1, 0], [G.od - 0.1, 0.09], [G.do + 0.12, 0.09], [G.do + 0.12, 0]], n.material('generator', '#c5cbd1', HR), { v: gR });
	for (const [b, u] of [['#ee6b6b', -0.95], ['#5aaee8', Math.PI - 0.95]]) n.pridej('generator', rotacni([[G.od + 0.16, 0.05], [G.od + 0.16, 0.44], [G.do - 0.16, 0.44], [G.do - 0.16, 0.05]], u, u + 1.9, 72), n.material('generator', b, { kov: 0.1, drsnost: 0.5, oboustranny: true }), { v: gR });
	for (const [b, u] of [['#ee6b6b', -0.95], ['#5aaee8', Math.PI - 0.95]]) for (const x of [G.od + 0.16, G.do - 0.16]) { const o = new Shape(); o.moveTo(0, 0); for (let i = 0; i <= 12; i++) { const a = u + (1.9 * i) / 12; o.lineTo(-0.44 * Math.sin(a), 0.44 * Math.cos(a)); } n.pridej('generator', new ShapeGeometry(o).rotateY(Math.PI / 2).translate(x, 0, 0), n.material('generator', b, { kov: 0.1, drsnost: 0.5, oboustranny: true }), { v: gR }); }
	dej('generator', '#a9a294', [2.95, 3.75].flatMap((x) => [-0.6, 0.6].map((z) => valec(x, z, 0.02, 3.62, 0.07, 10))).concat(box(2.8, 4.3, 3.36, 3.46, -0.68, -0.1)));

	// ── kondenzátor ──
	const kS = n.skupina('kondenzator'); kS.position.y = C.y;
	n.rotacni('kondenzator', [[C.od - 0.06, 0], [C.od - 0.06, C.r + 0.06], [C.do + 0.06, C.r + 0.06], [C.do + 0.06, 0], [C.do, 0], [C.do, C.r], [C.od, C.r], [C.od, 0]], n.material('kondenzator', '#8fa3b5', { ...KOV, ...OBE }), { v: kS, rez: true });
	{ // zkapalněná voda na dně, jen v zadní půlce
		const o = new Shape(), h = C.hladina - C.y, r = C.r - 0.01, a = Math.asin(-h / r); o.moveTo(0, h); for (let i = 0; i <= 14; i++) { const u = a + ((Math.PI / 2 - a) * i) / 14; o.lineTo(r * Math.cos(u), -r * Math.sin(u)); }
		n.pridej('kondenzator', new ExtrudeGeometry(o, { depth: C.do - C.od - 0.02, bevelEnabled: false }).rotateY(Math.PI / 2).translate(C.od + 0.01, C.y, 0), n.material('kondenzator', BARVY.chladna, { kov: 0, drsnost: 0.4, oboustranny: true }));
	}
	for (const x of T.svody) stojici('kondenzator', [[C.y + C.r - 0.02, 0.2], [C.y + C.r - 0.02, 0.25], [T.y - rT(x) - 0.06, 0.25], [T.y - rT(x) - 0.06, 0.2]], n.material('kondenzator', '#8fa3b5', { ...KOV, ...OBE }), x);
	dej('kondenzator', '#a9a294', [0.5, 2].map((x) => box(x - 0.09, x + 0.09, 0.02, 1.36, -0.45, 0.45)));

	// ── chladicí věž ──
	{
		const t = 0.07, ven = [], uvn = []; for (let i = 0; i <= 24; i++) { const y = W.profil[0][0] + ((W.vrch - W.profil[0][0]) * i) / 24, r = mezi(W.profil, y, 1); ven.push([y, r + t]); uvn.push([y, r]); }
		stojici('vez', [...ven, ...uvn.reverse()], n.material('vez', '#d3d3cb', { ...MAT, ...OBE }), W.x, W.z);
		stojici('vez', [[0, 0], [0, 1.78], [0.4, 1.78], [0.4, 1.68], [0.06, 1.68], [0.06, 0]], n.material('vez', '#b9b5a8', { ...MAT, ...OBE }), W.x, W.z);
		n.pridej('vez', new CylinderGeometry(1.68, 1.68, 0.02, 48).translate(W.x, W.hladina, W.z), n.material('vez', BARVY.chladna, { kov: 0, drsnost: 0.35 }));
		const sloup = n.material('vez', '#a9a294', MAT), sl = [[], []]; for (let i = 0; i < 18; i++) { const u = ((i + 0.5) / 18) * TAU, z = Math.sin(u); sl[z > 0 ? 1 : 0].push(tyc([W.x + 1.66 * Math.cos(u), 0.1, W.z + 1.66 * z], [W.x + 1.62 * Math.cos(u), 0.5, W.z + 1.62 * z], 0.035, 6)); }
		n.pridej('vez', slij(sl[0]), sloup); n.pridej('vez', slij(sl[1]), sloup, { predni: true });
	}

	// ── okruhy: trubky podle vypocet.js, šipky navlečené na trubkách, čerpadla ──
	const vodni = [], sipky = [], sila = (okruh) => Math.min(1, (okruh === 'okruh1' ? st.teplo : st.para) / 0.2);
	const teplota = (barva, t, okruh) => barva.copy(CHLADNA).lerp(TEPLA, t * sila(okruh));
	for (const [id, useky] of Object.entries(V.OKRUHY)) {
		for (const u of useky) {
			if (u.uvnitr) continue;
			const b = V.bodyUseku(u), r = u.r ?? V.TRUBKA, c = V.cara(b), dilu = u.para || u.teplo[0] === u.teplo[1] ? 1 : 8, N = Math.max(4, Math.ceil(c.delka / (dilu > 1 ? 0.035 : 0.045) / dilu));
			for (let k = 0; k < dilu; k++) {
				const body = Array.from({ length: N + 1 }, (_, i) => v3(c.misto(Math.min(c.delka - 1e-6, (c.delka * (k + i / N)) / dilu))[0])), m = n.material(id, u.para ? BARVY.para : BARVY.chladna, { kov: 0.05, drsnost: 0.45 });
				n.pridej(id, new TubeGeometry(new CatmullRomCurve3(body, false, 'centripetal'), N, r, 14), m);
				if (!u.para) vodni.push({ m, id, t: u.teplo[0] + ((u.teplo[1] - u.teplo[0]) * (k + 0.5)) / dilu });
			}
		}
		for (const jm of new Set(useky.map((u) => u.cesta))) {
			const c = V.cesta(id, jm), para = useky.find((u) => u.cesta === jm).para, pocet = Math.max(2, Math.round(c.delka / (jm.startsWith('svod') ? 0.45 : 0.62)));
			const m = n.material(id, '#ffffff', { kov: 0, drsnost: 0.5 }), g = new InstancedMesh(new ConeGeometry(1, 1.7, 14), m, pocet); g.frustumCulled = false; g.name = 'sipky-' + jm;
			for (let i = 0; i < pocet; i++) g.setColorAt(i, PARA);
			n.pridej(id, g); sipky.push({ g, c, id, jm, para, pocet, posun: 0, useky: useky.filter((u) => u.cesta === jm) });
		}
	}
	const vrtule = Object.entries(V.CERPADLA).map(([id, p]) => {
		n.pridej(id, new CylinderGeometry(0.27, 0.27, 0.34, 28).rotateX(Math.PI / 2).translate(...p), n.material(id, '#69b87a', { kov: 0.1, drsnost: 0.5 }));
		const g = n.skupina(id); g.position.set(p[0], p[1], 0.18); dej(id, '#ffffff', [0, 1].map((i) => box(-0.21, 0.21, -0.04, 0.04, -0.01, 0.03).rotateZ((i * Math.PI) / 2)), MAT, g); return { id, g };
	});
	dej('okruh3', '#74c0fc', box(V.REKA.x[0], V.REKA.x[1], 0.0, 0.05, ...V.REKA.z), { kov: 0, drsnost: 0.3 });

	// ── drobné částice: bubliny, kapky, oblak ──
	const castice = (id, pocet, tvar, barva, jak = {}) => { const g = new InstancedMesh(tvar, new MeshStandardMaterial({ color: barva, roughness: 0.6, ...jak }), pocet); g.frustumCulled = false; n.pridej(id, g); return g; };
	const kulicka = new SphereGeometry(1, 10, 8), bubliny = castice('parogenerator', 26, kulicka, '#ffffff'), srazene = castice('kondenzator', 22, kulicka, '#1971c2'), kapky = castice('vez', 90, kulicka, '#1971c2'), oblak = castice('vez', 26, new SphereGeometry(1, 16, 12), '#ffffff', { roughness: 1, emissive: '#ffffff', emissiveIntensity: 0.25 });
	bubliny.name = 'bubliny'; srazene.name = 'srazene'; kapky.name = 'kapky'; oblak.name = 'oblak';

	// ── okolí: zem a vedení se stožáry (při rozložení se schová) ──
	const okoli = n.efekt(new Group()), mimo = (t, b, kov = 0) => { const m = new Mesh(slij([t].flat()), new MeshStandardMaterial({ color: b, metalness: kov, roughness: 0.8 })); okoli.add(m); return m; };
	mimo(box(-6.6, 7.95, -0.06, -0.005, -4.7, 2.1), '#dfe3d3');
	const el = V.cara(V.zaobli(V.VEDENI, 0.3)), [, , S1, S2] = V.VEDENI;
	mimo([S1, S2].flatMap(([x, y, z]) => { const t = [], h = y + 0.35, w = (v) => 0.3 - 0.24 * (v / h), q = (i, v) => [x + (i % 4 < 2 ? -1 : 1) * w(v), v, z + ((i + 1) % 4 < 2 ? -1 : 1) * w(v)]; for (let i = 0; i < 4; i++) { t.push(tyc(q(i, 0), q(i, h), 0.03, 5)); for (let k = 0; k < 6; k++) { t.push(tyc(q(i, (h * k) / 6), q(i + 1, (h * (k + 1)) / 6), 0.016, 4)); } } t.push(tyc([x - 0.35, y + 0.12, z - 0.5], [x + 0.35, y + 0.12, z + 0.5], 0.035, 5)); return t; }), '#8a939c', 0.4);
	mimo(new TubeGeometry(new CatmullRomCurve3(Array.from({ length: 60 }, (_, i) => v3(el.misto((el.delka * i) / 59.01)[0]))), 80, 0.025, 6), '#4a5259', 0.4);
	const proud = new InstancedMesh(new ConeGeometry(1, 1.9, 14), new MeshStandardMaterial({ color: BARVY.energie, roughness: 0.5 }), 9); proud.frustumCulled = false; proud.name = 'elektrina'; okoli.add(proud);

	// ── popisky ──
	const cele = (s) => s.krok < 0 || s.krok === 7, slozeno = (s) => s.rozlozeni < 0.02, kr = (i) => (s) => slozeno(s) && s.krok === i;
	n.popisek('1. okruh', [-4.2, -0.3, 0.4], '#c92a2a', (s) => slozeno(s) && (cele(s) || s.krok === 1));
	n.popisek('2. okruh', [-1.05, 5.05, 0], '#343a40', (s) => slozeno(s) && cele(s));
	n.popisek('3. okruh', [3.2, -0.12, 1.9], '#1864ab', (s) => slozeno(s) && cele(s));
	n.popisek('palivo', [R.x, 1.02, 0.1], '#7a5c00', kr(0)); n.popisek('horká voda', [-3.72, 3.35, 0], '#c92a2a', (s) => slozeno(s) && s.krok === 0);
	n.popisek('pára', [P.x, 3.2, 0.6], '#343a40', kr(2)); n.popisek('voda 2. okruhu', [P.x, 1.12, 0.6], '#1864ab', kr(2));
	n.popisek('pára', [-1.1, 4.75, 0], '#343a40', kr(3));
	n.popisek('elektřina', [1.5, 6.45, -3], BARVY.energie, (s) => slozeno(s) && s.krok === 4 && st.elektrina > 0.04);
	n.popisek('pára', [0.3, 3.3, 0.2], '#343a40', kr(5)); n.popisek('voda', [1.25, 1.4, 0.6], '#1864ab', kr(5));
	n.popisek('kapky vody', [W.x, 2.6, 0], '#1864ab', kr(6));

	// ── pohyb ──
	const M4 = new Matrix4(), Q = new Quaternion(), S = new Vector3(), B = new Vector3(), D = new Vector3(), CB = new Color(), beh = { a: 0, bub: 0, kap: 0, sraz: 0, obl: 0, el: 0 };
	const poloz = (g, i, p, r, smer, h = r) => { if (smer) Q.setFromUnitVectors(NAHORU, D.set(...smer)); else Q.identity(); g.setMatrixAt(i, M4.compose(B.set(...p), Q, S.set(r, h, r))); };
	const hotovo = (g, s) => { g.instanceMatrix.needsUpdate = true; g.boundingSphere = null; };
	return (s) => {
		ted = s;
		const hybe = V.dohon(st, s.dt, s.omezeny), krokem = s.dt * s.vykon, slozeno = s.rozlozeni < 0.05;
		tyce.position.y = -zdvih * (st.tyce / 100);
		beh.a = (beh.a + krokem * st.otacky * 4.2) % TAU; tR.rotation.x = gR.rotation.x = beh.a;
		const jas = s.vybrane.length && !s.vybrane.includes('reaktor') ? 0.4 : 1; palivo.emissive.set('#ff6b00'); palivo.emissiveIntensity = 0.75 * st.teplo * jas;
		for (const { m, id, t } of vodni) { teplota(m.userData.barva, t, id); m.color.copy(m.userData.barva); if (s.vybrane.length && !s.vybrane.includes(id)) m.color.lerp(SEDA, 0.62); }
		for (const x of sipky) {
			const pomer = x.id === 'okruh2' ? st.para : 1, tok = x.id === 'okruh2' ? (st.para > 0.03 ? 0.35 + 0.65 * st.para : 0) : 0.7;
			x.posun = (x.posun + krokem * tok * 1.15) % x.c.delka;
			for (let i = 0; i < x.pocet; i++) {
				const q = ((i + 0.5) * (x.c.delka / x.pocet) + x.posun) % x.c.delka, j = x.c.meze.findIndex((m) => q <= m.do), mez = x.c.meze[j < 0 ? x.c.meze.length - 1 : j], u = x.useky[j < 0 ? x.useky.length - 1 : j], [p, smer] = x.c.misto(q);
				const kraj = x.jm === 'okruh1' ? 1 : Math.min(1, q / 0.25, (x.c.delka - q) / 0.25), vel = (mez.tenka ? 0.105 : mez.uvnitr ? 0.11 : x.jm === 'reka' ? 0.14 : 0.2) * kraj * (x.id === 'okruh2' ? (pomer < 0.03 ? 0 : 0.6 + 0.65 * pomer) : 1) * (mez.uvnitr && !slozeno ? 0 : 1);
				poloz(x.g, i, p, Math.max(1e-4, vel), smer);
				x.g.setColorAt(i, x.para ? CB.set('#adb5bd') : teplota(CB, u.teplo[0] + (u.teplo[1] - u.teplo[0]) * ((q - mez.od) / (mez.do - mez.od)), x.id).multiplyScalar(0.72));
			}
			hotovo(x.g); x.g.instanceColor.needsUpdate = true;
		}
		for (const { id, g } of vrtule) g.rotation.z -= krokem * 5 * (id === 'okruh2' ? Math.min(1, st.para * 3) : 1);
		// pára se tvoří, sráží a odchází podle toho, kolik je tepla
		beh.bub += krokem * 0.8; beh.sraz += krokem * 0.9; beh.kap += krokem * 0.75; beh.obl += krokem * 0.16; beh.el += krokem * 1.5;
		const zlomek = (x) => x - Math.floor(x), podil = (i, pocet, k) => ((i * 0.618) % 1 < k ? 1 : 0);
		for (let i = 0; i < bubliny.count; i++) { const f = zlomek(i / bubliny.count + beh.bub), a = nahoda(i) * TAU, y = 1.45 + f * (P.hladina - 1.5); poloz(bubliny, i, [P.x + (0.1 + 0.1 * nahoda(i + 50)) * Math.cos(a) * 2.2, y, -0.1 + 0.3 * nahoda(i + 9)], podil(i, 0, st.para * 1.1) * (0.025 + 0.03 * f) + 1e-4); }
		for (let i = 0; i < srazene.count; i++) { const f = zlomek(nahoda(i) + beh.sraz); poloz(srazene, i, [C.od + 0.3 + (1.6 * (i + 0.5)) / srazene.count, 1.95 - f * f * (1.95 - C.hladina), 0.06], podil(i, 0, st.para * 1.1) * 0.032 + 1e-4); }
		for (let i = 0; i < kapky.count; i++) { const f = zlomek(nahoda(i) + beh.kap), a = nahoda(i + 200) * TAU, r = Math.sqrt(nahoda(i + 400)) * 0.98; poloz(kapky, i, [W.x + r * Math.cos(a), W.rozstrik + 0.1 - (0.4 * f + 0.6 * f * f) * (W.rozstrik + 0.1 - W.hladina), W.z + r * Math.sin(a) * (0.9)], 0.032); }
		for (let i = 0; i < oblak.count; i++) { const f = zlomek(i / oblak.count + beh.obl), a = nahoda(i + 77) * TAU, r = 0.75 * Math.sqrt(nahoda(i + 31)) * (0.8 + 0.5 * f), k = Math.sin(Math.PI * Math.min(1, f * 1.15 + 0.08)); poloz(oblak, i, [W.x + r * Math.cos(a) + 0.5 * f * f, W.vrch - 0.5 + f * (1 + 1.1 * st.para), W.z + r * Math.sin(a) * 0.7], Math.max(1e-4, (st.para > 0.03 ? 0.2 + 0.32 * st.para : 0) * k)); }
		for (let i = 0; i < proud.count; i++) { const q = zlomek(i / proud.count + beh.el / el.delka) * el.delka, [p, smer] = el.misto(q); poloz(proud, i, p, Math.max(1e-4, (st.elektrina > 0.03 ? 0.08 + 0.12 * st.elektrina : 0) * Math.min(1, q / 0.3, (el.delka - q) / 0.3)), smer); }
		[bubliny, srazene, kapky, oblak, proud].forEach(hotovo); okoli.visible = slozeno;
		zapis?.(s);
		return hybe;
	};
}

// ── panel a záběry ──
let zapis = null;
// na užších obrazovkách jsou tlačítka lupy nahoře, rozložený model proto uhne níž
const CELEK = [[-6.4, 0.1, -1], [7.6, 5.7, 1]], ROZLOZENO = [[-11.6, -5.8, -1], [9.9, 7.3, 1]], LUPA = 3;
const ZABERY = [[[-6.1, 0.55, -0.5], [-3.3, 4.3, 0.5]], [[-6.3, 0, -0.6], [-1.8, 3.6, 0.6]], [[-3.7, 0.9, -0.6], [-1.4, 4.3, 0.6]], [[-2.9, 2.9, -1], [2.9, 6.8, 1]], [[-0.2, 3, -1], [4.6, 7.4, 1]], [[-0.7, 0.9, -0.8], [3.7, 4.2, 0.8]], [[2.4, 0, -2.4], [8, 6, 0]]];

export const model = {
	...popis, rychlost: 0.2, otacekNaCyklus: 1, postav,
	zaber() {
		if (!ted) return CELEK;
		if (ted.rozlozeniCil === 0 && ZABERY[ted.krok]) return ZABERY[ted.krok];
		const e = ted.rozlozeni; return e < 0.001 ? CELEK : CELEK.map((b, i) => b.map((x, j) => +(x + (ROZLOZENO[i][j] + (i && j === 1 && innerWidth < 1000 ? LUPA : 0) - x) * e).toFixed(2)));
	},
	pripoj({ koren, scena }) {
		const q = (j) => koren.querySelector(`[data-je=${j}]`), el = Object.fromEntries(['posuvnik', 'zasunuti', 'vykon', 'stav', 'teplo', 'para', 'elektrina'].map((j) => [j, q(j)]));
		const pis = (e, t) => { if (e.textContent !== t) e.textContent = t; };
		// střed záběru jednoho kroku leží daleko od středu modelu: jádro ho nesmí stáhnout zpátky
		let nejdal = scena.ovl.maxDistance;
		Object.defineProperties(scena.ovl, { maxDistance: { get: () => nejdal, set: (d) => { nejdal = Math.max(nejdal, d); } }, maxTargetRadius: { get: () => 16, set() {} } });
		zapis = (s) => {
			pis(el.zasunuti, V.poloha(st.zasunuti)); pis(el.vykon, `${V.vykon(st.zasunuti)} %`); pis(el.stav, V.veta(st, s.bezi || s.vykon > 0));
			for (const j of ['teplo', 'para', 'elektrina']) { const w = `${Math.round(st[j] * 100)}%`; if (el[j].style.width !== w) el[j].style.width = w; }
		};
		el.posuvnik.addEventListener('input', () => { st.zasunuti = +el.posuvnik.value; el.posuvnik.setAttribute('aria-valuetext', V.poloha(st.zasunuti)); if (!scena.stav.omezeny && !scena.stav.bezi) scena.chod(true); koren.querySelector('canvas').dispatchEvent(new CustomEvent('m3-zmena', { bubbles: true })); scena.budik(); });
		scena.budik();
	},
	uklid() { ted = null; zapis = null; },
};
