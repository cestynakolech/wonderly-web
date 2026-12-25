// Ucho: stavba 3D dílů a jejich pohyb. Rozměry jsou v tvar.js, výpočet kmitů v kmity.js.
import { Mesh, Group, InstancedMesh, BufferGeometry, Float32BufferAttribute, SphereGeometry, CylinderGeometry, ConeGeometry, TorusGeometry, BoxGeometry, LatheGeometry, MeshBasicMaterial, MeshStandardMaterial, Matrix4, Vector2, Vector3, Color, ShapeUtils } from 'three';
import * as Z from './tvar.js';
import * as K from './kmity.js';
import { popis } from './popis.js';

const TAU = Z.TAU, SEDA = new Color('#ccd2d8'), ZDROJ_ZBLIZKA = -1.3;
const VYREZ = { 2: [[-0.75, -1.3, -0.3], [2.3, 2.15, 0.3]], 3: [[1.5, -1.75, -0.3], [6, 1.3, 0.3]], 4: [[1.9, -1.75, -0.3], [6, 1.3, 0.3]] }; // kroky zblízka
let ted = null, ovladac = null, ohlasHlas = null; // ohlasHlas = tlačítka hlasitosti se srovnají se stavem
const deje = { t: 0, hlas: 1, statika: false, uhelKladivka: 0, uhelKovadlinky: 0, posunTrminku: 0, bubinek: 0 }; // pro zkoušky
const zvuk = K.pamet();
const misto0 = (s) => K.zpozdeni.vzduch((s?.varianta ?? 'cele') === 'cele' ? K.ZDROJ : ZDROJ_ZBLIZKA);

function postav(n) {
	const materialy = [], puvodni = n.material; n = { ...n, material: (id, b, o) => { const m = puvodni(id, b, o); materialy.push([id, m]); return m; } };
	const kuze = { kov: 0, drsnost: 0.8 }, kost = { kov: 0, drsnost: 0.55 };
	const skupiny = {}, sk = (id) => (skupiny[id] ??= n.skupina(id)); // vnitřní skupina opraví rovnou dráhu jádra na cestu bez srážek
	const geo = (pos, idx, nor) => { const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setIndex(idx); if (nor) g.setAttribute('normal', new Float32BufferAttribute(nor, 3)); else g.computeVertexNormals(); return g; };
	/** Síť řádky × sloupce z funkce bod(i, j) → [x, y, z] a normala(i, j). */
	const sit = (r, c, bod, normala) => { const pos = [], nor = [], idx = []; for (let i = 0; i <= r; i++) for (let j = 0; j <= c; j++) { pos.push(...bod(i, j)); if (normala) nor.push(...normala(i, j)); if (i && j) { const a = (i - 1) * (c + 1) + j - 1, d = a + c + 1; idx.push(a, d, a + 1, a + 1, d, d + 1); } } return geo(pos, idx, normala && nor); };
	const obe = (o) => ({ ...o, oboustranny: true });

	// ── ušní boltec: zadní polovina zůstává, přední (k divákovi) v řezu zmizí ──
	{
		const m = n.material('boltec', '#eeb79b', obe(kuze)), rez = n.material('boltec', '#d98a72', obe(kuze)), A = 40, F = 96, v = sk('boltec');
		const cela = (rub) => sit(A, F, (i, j) => Z.boltec(i / A, (j / F) * TAU, rub));
		for (const rub of [false, true]) {
			const g = cela(rub), p = g.attributes.position.array, q = g.attributes.normal.array, W = F + 1;
			for (let i = 0; i <= A; i++) for (let k = 0; k < 3; k++) { const a = (i * W) * 3 + k, b = (i * W + F) * 3 + k; q[a] = q[b] = (q[a] + q[b]) / 2; }
			const kus = (sl) => sit(A, sl.length - 1, (i, j) => [0, 1, 2].map((k) => p[(i * W + sl[j]) * 3 + k]), (i, j) => [0, 1, 2].map((k) => q[(i * W + sl[j]) * 3 + k]));
			const od = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => (a + i) % F);
			n.pridej('boltec', kus(od(F / 4, (3 * F) / 4)), m, { v }); n.pridej('boltec', kus(od((3 * F) / 4, F + F / 4)), m, { v, predni: true });
		}
		for (const [a, b, predni] of [[0.25, 0.75, false], [0.75, 1.25, true]]) for (const o of [0, 1]) n.pridej('boltec', sit(F / 2, 1, (i, j) => Z.boltec(o, (a + ((b - a) * i) / (F / 2)) * TAU, !!j)), m, { v, predni }); // okraj a hrana u zvukovodu
		for (const f of [TAU / 4, (3 * TAU) / 4]) n.pridej('boltec', sit(A, 1, (i, j) => Z.boltec(i / A, f, !!j)), rez, { v });
	}
	// ── zvukovod ──
	{
		const m = n.material('zvukovod', '#e3a283', kuze), rez = n.material('zvukovod', '#c9745a', obe(kuze)), v = sk('zvukovod'), b = Z.ZVUKOVOD.map(([x, r]) => new Vector2(x, r)), tr = ShapeUtils.triangulateShape(b, []).flat();
		n.rotacni('zvukovod', Z.ZVUKOVOD, m, { v, rez: true, cela: false });
		n.pridej('zvukovod', geo([...b.flatMap((p) => [p.x, p.y, 0]), ...b.flatMap((p) => [p.x, -p.y, 0])], [...tr, ...tr.map((i) => i + b.length)]), rez, { v });
	}
	// ── bubínek: blána, vrchol jde přesně s rukojetí kladívka ──
	const bub = (() => {
		const m = n.material('bubinek', '#aebccb', { kov: 0, drsnost: 0.4, oboustranny: true }), R = 16, F = 64, v = sk('bubinek'), klid = [], w = [], idx = [];
		for (let j = 0; j <= F; j++) for (let i = 0; i <= R; i++) { const r = (Z.BUBINEK.r * i) / R, f = TAU / 4 + (j / F) * TAU; klid.push(Z.bubinekX(r), r * Math.sin(f), r * Math.cos(f)); w.push(Z.bubinekW(r)); if (i && j) { const a = (j - 1) * (R + 1) + i - 1, d = a + R + 1; idx.push(a, d, a + 1, a + 1, d, d + 1); } }
		const g = geo([...klid], idx), mesh = n.pridej('bubinek', g, m, { v }); mesh.name = 'blana'; mesh.frustumCulled = false;
		const lem = n.material('bubinek', '#7f90a3', { kov: 0, drsnost: 0.6 });
		const lemy = [TAU / 4, -TAU / 4].map((od) => n.pridej('bubinek', new TorusGeometry(Z.BUBINEK.r - 0.01, 0.032, 10, 40, TAU / 2).rotateZ(od).rotateY(TAU / 4).translate(-Z.BUBINEK.hloubka, 0, 0), lem, { v })).filter((o) => { o.geometry.computeBoundingBox(); return o.geometry.boundingBox.max.z > 0.5; }); // přední polovina lemu
		return { g, klid, w, idx: idx.length, lemy };
	})();
	// ── kůstky ──
	const elipsoid = ({ stred, polomery }) => new SphereGeometry(1, 36, 24).scale(...polomery).translate(...stred);
	const osa = (id) => { const g = n.skupina(id, { v: sk(id) }), h = new Group(); g.position.set(...Z.OSA, 0); h.position.set(-Z.OSA[0], -Z.OSA[1], 0); g.add(h); g.name = 'osa-' + id; return [g, h]; };
	const [kladivko, hK] = osa('kladivko'), [kovadlinka, hV] = osa('kovadlinka');
	{ const m = n.material('kladivko', '#f5e6bd', kost); n.pridej('kladivko', Z.roura(Z.KLADIVKO.rukojet), m, { v: hK }); n.pridej('kladivko', elipsoid(Z.KLADIVKO.hlava), m, { v: hK }); }
	{ const m = n.material('kovadlinka', '#e3bf7c', kost); n.pridej('kovadlinka', elipsoid(Z.KOVADLINKA.telo), m, { v: hV }); for (const r of [Z.KOVADLINKA.dlouhy, Z.KOVADLINKA.kratky]) n.pridej('kovadlinka', Z.roura(r), m, { v: hV }); }
	const trminek = n.skupina('trminek', { v: sk('trminek') }), hT = new Group(); trminek.add(hT); trminek.name = 'trminek'; hT.position.set(-Z.OKENKO.x, -Z.OKENKO.y, 0); trminek.position.set(Z.OKENKO.x, Z.OKENKO.y, 0);
	{
		const m = n.material('trminek', '#c98f4a', kost), { x0, x1, r } = Z.TRMINEK.deska; n.pridej('trminek', Z.roura(Z.TRMINEK.hlavicka), m, { v: hT }); for (const q of Z.TRMINEK.ramena) n.pridej('trminek', Z.roura(q), m, { v: hT });
		n.pridej('trminek', new CylinderGeometry(r, r, x1 - x0, 32).rotateZ(TAU / 4).translate((x0 + x1) / 2, Z.OKENKO.y, 0), m, { v: hT });
		n.tukaci('trminek', new BoxGeometry(0.7, 0.5, 0.1).translate(1.5, Z.OKENKO.y, 0), { v: hT }); // jde klepnout i mezi ramena
	}
	// ── pružné okénko ──
	const okno = (() => {
		const m = n.material('okenko', '#a978e8', { kov: 0, drsnost: 0.45, oboustranny: true }), R = 14, F = 40, klid = [], w = [], idx = [];
		for (let j = 0; j <= F; j++) for (let i = 0; i <= R; i++) { const r = (Z.OKENKO.r * i) / R, f = (j / F) * TAU; klid.push(Z.OKENKO.x, Z.OKENKO.y + r * Math.sin(f), r * Math.cos(f)); w.push(Z.okenkoW(r)); if (i && j) { const a = (j - 1) * (R + 1) + i - 1, d = a + R + 1; idx.push(a, d, a + 1, a + 1, d, d + 1); } }
		const g = geo([...klid], idx); n.pridej('okenko', g, m, { v: sk('okenko') }).name = 'okenko';
		n.pridej('okenko', new TorusGeometry(Z.OKENKO.r + 0.025, 0.045, 10, 40).rotateY(TAU / 4).translate(Z.OKENKO.x - 0.045, Z.OKENKO.y, 0), n.material('okenko', '#7d4fc4', { kov: 0, drsnost: 0.6 }), { v: sk('okenko') });
		return { g, klid, w };
	})();

	// ── hlemýžď: trubice po prstencích, na konci zakulacená ──
	const N = 280, prst = (vule) => {
		const v = Array.from({ length: N + 1 }, (_, i) => { const s = (Z.DELKA * i) / N, m = Z.misto(s); return { ...m, s, r: m.r - vule, sklon: 0 }; }), k = v[N];
		for (const h of [0.4, 0.8, 1.15, TAU / 4]) v.push({ ...k, c: k.c.map((x, i) => x + k.t[i] * k.r * Math.sin(h)), r: k.r * Math.cos(h), sklon: Math.sin(h) });
		return v;
	};
	const vne = prst(0), uvnitr = prst(Z.HLEMYZD.stena), kapka = prst(Z.HLEMYZD.stena + 0.006), PSI = 14;
	const bodP = (p, a, b) => [p.c[0] + p.n[0] * a * p.r, p.c[1] + p.n[1] * a * p.r, p.c[2] + b * p.r];
	const pul = (P, od, zn) => { const u = (j) => od + (j / PSI) * (TAU / 2); return sit(P.length - 1, PSI, (i, j) => bodP(P[i], Math.cos(u(j)), Math.sin(u(j))), (i, j) => { const p = P[i], c = Math.cos(u(j)), k = Math.sqrt(1 - p.sklon ** 2); return [0, 1, 2].map((q) => zn * ((p.n[q] * c + (q === 2 ? Math.sin(u(j)) : 0)) * k + p.t[q] * p.sklon)); }); };
	const predniUlita = [];
	{
		const m = n.material('hlemyzd', '#9a8ad6', obe(kost)), rez = n.material('hlemyzd', '#6f5bb8', obe(kost)), v = sk('hlemyzd');
		for (const od of [TAU / 2, 0]) { const kusy = [n.pridej('hlemyzd', pul(vne, od, 1), m, { v }), n.pridej('hlemyzd', pul(uvnitr, od, -1), m, { v }), n.pridej('hlemyzd', sit(1, PSI, (i, j) => { const u = od + (j / PSI) * (TAU / 2); return bodP((i ? vne : uvnitr)[0], Math.cos(u), Math.sin(u)); }), rez, { v })]; if (!od) predniUlita.push(...kusy); }
		for (const a of [-1, 1]) n.pridej('hlemyzd', sit(vne.length - 1, 1, (i, j) => bodP((j ? vne : uvnitr)[i], a, 0), () => [0, 0, 1]), rez, { v });
	}
	// ── kapalina: v řezu hladká plocha s vlnkami, čárky v ní se posouvají sem a tam ──
	const SL = 8, kap = (() => {
		const m = n.material('kapalina', '#6cc0f2', { kov: 0, drsnost: 0.3, oboustranny: true }), v = sk('kapalina');
		n.pridej('kapalina', pul(kapka, TAU / 2, 1), m, { v }); const CR = 8, celo = sit(CR, PSI, (i, j) => { const u = TAU / 2 + (j / PSI) * (TAU / 2), b = bodP(kapka[0], (i / CR) * Math.cos(u), (i / CR) * Math.sin(u)); return [b[0] + 0.02, b[1], b[2]]; }); n.pridej('kapalina', celo, m, { v }).frustumCulled = false; // čelo kapaliny těsně za okénkem, hýbe se s ním
		const klid = [...celo.attributes.position.array], w = Array.from({ length: klid.length / 3 }, (_, i) => Z.okenkoW((Math.floor(i / (PSI + 1)) / CR) * kapka[0].r));
		const g = sit(kapka.length - 1, SL, (i, j) => bodP(kapka[i], -1 + (2 * j) / SL, 0)), mesh = n.pridej('kapalina', g, m, { v }); mesh.name = 'hladina'; mesh.frustumCulled = false;
		const mista = []; for (let s = 0.42; s < Z.DELKA - 0.3; s += 0.42) for (const a of s < Z.ZACATEK_ZAVITU + 0.1 ? [-0.45, 0.45] : [0.62]) mista.push([s + (a > 0.5 ? 0 : a > 0 ? 0.12 : -0.05), a]);
		const carky = new InstancedMesh(new SphereGeometry(1, 12, 8), n.material('kapalina', '#1864ab', kost), mista.length); carky.name = 'carky'; carky.frustumCulled = false; n.pridej('kapalina', carky, null, { v }); carky.raycast = () => {};
		return { g, mista, carky, celo: { g: celo, klid, w } };
	})();
	// ── vláskové buňky ──
	const bun = (() => {
		const v = sk('bunky'), pas = n.material('bunky', '#f7b3c6', obe(kuze)), telo = n.material('bunky', '#f0719a', kost), vlas = n.material('bunky', '#a61e4d', kost), P = uvnitr.filter((p) => p.s >= Z.ZACATEK_ZAVITU - 0.1 && !p.sklon);
		n.pridej('bunky', sit(P.length - 1, 4, (i, j) => bodP(P[i], [-0.97, -0.97, -0.6, -0.12, -0.12][j], [0.0, 0.1, 0.12, 0.1, 0.0][j])), pas, { v });
		const tela = new InstancedMesh(new SphereGeometry(1, 16, 12), telo, Z.BUNKY.length), vlasy = new InstancedMesh(new ConeGeometry(1, 1, 8).translate(0, 0.5, 0), vlas, Z.BUNKY.length * 3), m4 = new Matrix4();
		const B = Z.BUNKY.map((s) => { const m = Z.misto(s), r = m.r - Z.HLEMYZD.stena; return { s, m, r, w: Math.min(0.13, 0.46 * r) }; });
		B.forEach(({ s, m, r, w }, i) => { m4.makeBasis(new Vector3(...m.t).multiplyScalar(w), new Vector3(...m.n).multiplyScalar(0.34 * r), new Vector3(0, 0, 0.3 * r)).setPosition(...Z.vTrubici(s, -0.52, 0.16)); tela.setMatrixAt(i, m4); });
		vlasy.name = 'vlasy'; vlasy.frustumCulled = false; for (const o of [tela, vlasy]) n.pridej('bunky', o, null, { v }); vlasy.raycast = () => {};
		return { B, vlasy };
	})();
	// ── sluchový nerv: jádro v ose ulity, vlákna od buněk, kmen k mozku ──
	const kmen = Z.krivka(Z.NERV.kmen, 16);
	{
		const m = n.material('nerv', '#f5c542', kost), v = sk('nerv');
		n.pridej('nerv', new LatheGeometry([new Vector2(0, Z.NERV.jadro[0][0]), ...Z.NERV.jadro.map(([z, r]) => new Vector2(r, z)), new Vector2(0, -0.6)], 36).rotateX(TAU / 4).translate(...Z.HLEMYZD.stred, 0), n.material('nerv', '#f5c542', obe(kost)), { v });
		n.pridej('nerv', Z.roura(Z.NERV.kmen, { dil: 16, kolem: 24 }), m, { v }); for (const q of Z.NERV.vlakna) n.pridej('nerv', Z.roura(q, { dil: 3, kolem: 8 }), m, { v });
	}

	// ── vzduch: tečky kmitají na místě, zhuštění postupují k bubínku ──
	let sem = 7; const nah = () => { sem = (sem * 16807) % 2147483647; return sem / 2147483647; };
	const tecky = [];
	while (tecky.length < 420) { const x = -4.6 + nah() * 4.6, y = (nah() * 2 - 1) * 0.72, z = -nah() * 0.6, r = Math.hypot(y, z); if (r < 0.7 && x < Z.bubinekX(r) - 0.26) tecky.push([x, y, z]); }
	while (tecky.length < 860) { const x = K.ZDROJ + nah() * 2.6, y = -2.3 + nah() * 5, z = -nah() * 0.7, r = Math.hypot(y, z), f = Math.atan2(y, z), a = Math.min(1, (r - 0.82) / (Z.okraj(f) - 0.82)); if (x < (a > 0 ? Z.boltec(a, f, false)[0] : -4.5) - 0.45) tecky.push([x, y, z]); }
	const vzduch = n.efekt(new InstancedMesh(new SphereGeometry(0.042, 8, 6), new MeshBasicMaterial({ color: '#2f7fc1' }), tecky.length)); vzduch.name = 'vzduch'; vzduch.frustumCulled = false;
	// ── signál na nervu ──
	const delky = [0]; for (let i = 1; i < kmen.length; i++) delky.push(delky[i - 1] + Math.hypot(...[0, 1, 2].map((k) => kmen[i][k] - kmen[i - 1][k])));
	const DN = delky[delky.length - 1], KROUZKU = Math.ceil(DN / K.V_SIGNAL / K.T) + 1, signal = n.efekt(new Group()); signal.name = 'signal';
	for (let i = 0; i < KROUZKU; i++) signal.add(new Mesh(new TorusGeometry(1, 0.2, 10, 28), new MeshStandardMaterial({ color: '#f76707', emissive: '#f76707', emissiveIntensity: 0.55 })));
	const naKmeni = (d) => { let i = 1; while (i < delky.length - 1 && delky[i] < d) i++; const u = (d - delky[i - 1]) / (delky[i] - delky[i - 1]), a = kmen[i - 1], b = kmen[i]; return { p: [0, 1, 2, 3].map((k) => a[k] + (b[k] - a[k]) * u), t: new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize() }; };
	// ── měřítko výchylky pod bubínkem ──
	const merka = n.efekt(new Group()), mM = new MeshBasicMaterial({ color: '#c92a2a' }), yM = -1.22; merka.name = 'merka';
	const carka = new Mesh(new BoxGeometry(1, 0.05, 0.05), mM), kraje = [0, 1].map(() => new Mesh(new BoxGeometry(0.045, 0.22, 0.05), mM)), ruka = new Mesh(new ConeGeometry(0.075, 0.17, 4), new MeshBasicMaterial({ color: '#2b2a26' })); merka.add(carka, ...kraje, ruka);

	// ── popisky ──
	const slozeno = (s) => s.rozlozeni < 0.02, krok = (...k) => (s) => slozeno(s) && k.includes(s.krok), INK = '#2b2a26';
	n.popisek('zvuk →', [-5.6, 2.75, 0], '#1558b0', (s) => slozeno(s) && s.varianta === 'cele' && zvuk.cil > 0);
	n.popisek('výchylka bubínku', [-0.25, -1.62, 0], '#c92a2a', (s) => slozeno(s) && s.varianta === 'zblizka' && zvuk.cil > 0 && ![3, 4].includes(s.krok));
	n.popisek('kladívko', [-0.35, 1.95, 0], INK, krok(2)); n.popisek('kovadlinka', [1.1, 2.06, 0], INK, krok(2)); n.popisek('třmínek', [1.6, -0.05, 0], INK, krok(2));
	n.popisek('pružné okénko', [2.2, 1.0, 0], INK, krok(3)); n.popisek('do mozku', [6.6, 0.4, 0], '#b93c08', (s) => slozeno(s) && zvuk.cil > 0 && ![2, 3, 4].includes(s.krok));

	// ── děj ──
	const m4 = new Matrix4(), osaT = new Vector3(), e1 = new Vector3(), e2 = new Vector3(), Zz = new Vector3(0, 0, 1);
	let kroku = -1, predtim = null;
	const membrana = (o, posun) => { const p = o.g.attributes.position.array; for (let i = 0; i < o.w.length; i++) { const d = posun(o.klid, i * 3); for (let k = 0; k < 3; k++) p[i * 3 + k] = o.klid[i * 3 + k] + o.w[i] * d[k]; } o.g.attributes.position.needsUpdate = true; o.g.computeVertexNormals(); };
	return function obnov(s) {
		ted = s;
		if (s.krok !== kroku) { // nový krok: své nastavení hlasitosti, první krok pustí zvuk od začátku
			kroku = s.krok; const k = model.kroky[kroku];
			if (k) { deje.hlas = k.hlas ?? 1; if (k.znovu) zvuk.znovu(deje.t, 0); ohlasHlas?.(); }
		}
		if (s.varianta !== predtim) { predtim = s.varianta; if (zvuk.cil) zvuk.znovu(deje.t, 0); } // jiný výřez: vlna přijde znovu od kraje
		if (s.rozlozeniCil > 0) s.bezi = false; // v rozloženém uchu zvuk nejde
		const klid = !slozeno(s), start = misto0(s);
		deje.statika = s.omezeny && !s.bezi && s.krok >= 0 && !klid; // omezený pohyb: krok ukáže jeden nehybný okamžik
		const chci = !klid && (s.bezi || deje.statika) ? K.HLASITOST[deje.hlas] : 0;
		if (klid) { if (zvuk.cil || zvuk.v(deje.t)) zvuk.ustalene(0); if (zvuk.zmena > -1e8) zvuk.ustalene(0); }
		else if (deje.statika) { zvuk.ustalene(chci); deje.t = K.zpozdeni.bubinek + K.T * 40.25; }
		else { if (chci !== zvuk.cil) zvuk.nastav(deje.t, chci); }
		const dobiha = Math.max(K.POSLEDNI, K.zpozdeni.signal + K.T + DN / K.V_SIGNAL) - start + K.NABEH, hybe = !deje.statika && !klid && (zvuk.cil > 0 || deje.t - zvuk.zmena < dobiha);
		if (hybe && !(s.omezeny && !s.bezi)) deje.t += s.dt; else if (s.omezeny && !s.bezi && !deje.statika) zvuk.ustalene(0);
		const t = deje.t;

		// vybraný díl svítí, ostatní jen trochu zešednou, ať jsou pořád poznat
		if (s.vybrane.length) for (const [id, m] of materialy) if (!s.vybrane.includes(id)) m.color.copy(m.userData.barva).lerp(SEDA, 0.35);
		for (const [id, g] of Object.entries(skupiny)) { const p = Z.cesta(id, s.rozlozeni), k = Z.CIL[id]; g.position.set(...p.map((x, i) => x - k[i] * s.rozlozeni)); }

		// kladívko s bubínkem, kovadlinka, třmínek a okénko
		const uK = K.vychylka(zvuk, t, K.zpozdeni.bubinek, start), uV = K.vychylka(zvuk, t, K.zpozdeni.kovadlinka, start), T3 = K.trminek(uV), vrch = K.otoc([0, 0], uK);
		kladivko.rotation.z = uK; kovadlinka.rotation.z = uV; trminek.position.x = Z.OKENKO.x + T3.posun; trminek.rotation.z = T3.naklon;
		Object.assign(deje, { uhelKladivka: uK, uhelKovadlinky: uV, posunTrminku: T3.posun, bubinek: vrch[0] });
		membrana(bub, () => [vrch[0], vrch[1], 0]);
		const nk = Math.tan(T3.naklon); for (const o of [okno, kap.celo]) membrana(o, (p, i) => [T3.posun - (p[i + 1] - Z.OKENKO.y) * nk, 0, 0]);
		const pulBubinku = s.rez && s.varianta === 'cele' && s.rozlozeni < 0.5; // v celém uchu je rozříznutý i bubínek, aby bylo vidět na kladívko
		bub.g.setDrawRange(0, bub.idx); if (pulBubinku) bub.g.setDrawRange(0, bub.idx / 2); bub.lemy.forEach((o) => (o.visible = !pulBubinku));
		predniUlita.forEach((o) => (o.visible = !s.rez && !klid));

		// kapalina: posun podél trubice, vlnky na řezu, čárky a vlásky
		const posun = (x) => K.kapalina(zvuk, t, x, start), P = kapka, p = kap.g.attributes.position.array, W = SL + 1;
		for (let i = 0; i < P.length; i++) { const q = P[i], u = q.sklon ? 0 : posun(q.s) * Math.min(1, (Z.DELKA - q.s) / 0.5); for (let j = 0; j < W; j++) { const a = -1 + (2 * j) / SL, k = (i * W + j) * 3, okraj = 1 - a * a; for (let c = 0; c < 3; c++) p[k + c] = q.c[c] + q.n[c] * a * q.r + (i < 3 ? q.t[c] * u * okraj : 0); p[k + 2] += 0.3 * u * okraj * Math.min(1, q.s); } }
		kap.g.attributes.position.needsUpdate = true; kap.g.computeVertexNormals();
		kap.mista.forEach(([x, a], i) => { const q = Math.min(Z.DELKA - 0.1, x + posun(x)), m = Z.misto(q), r = m.r - Z.HLEMYZD.stena, v = Z.vTrubici(q, a, 0.16); kap.carky.setMatrixAt(i, m4.makeBasis(e1.set(...m.t).multiplyScalar(0.34 * r), e2.set(...m.n).multiplyScalar(0.1 * r), osaT.set(0, 0, 0.1 * r)).setPosition(...v)); });
		kap.carky.instanceMatrix.needsUpdate = true;
		bun.B.forEach(({ s: x, m, r, w }, i) => { const f = Math.max(-0.95, Math.min(0.95, posun(x) * 5.2)), c = Math.cos(f), q = Math.sin(f);
			for (let j = 0; j < 3; j++) { const b = Z.vTrubici(x, -0.24, 0.18), o = (j - 1) * 0.5 * w; e1.set(m.n[0] * c + m.t[0] * q, m.n[1] * c + m.t[1] * q, 0); e2.set(e1.y, -e1.x, 0); m4.makeBasis(e2.multiplyScalar(0.075 * r), e1.multiplyScalar(0.56 * r), osaT.copy(Zz).multiplyScalar(0.075 * r)).setPosition(b[0] + m.t[0] * o, b[1] + m.t[1] * o, b[2]); bun.vlasy.setMatrixAt(i * 3 + j, m4); } });
		bun.vlasy.instanceMatrix.needsUpdate = true;

		// vzduch, signál, měřítko
		const cele = s.varianta === 'cele', zvukTu = !klid && (hybe || deje.statika);
		vzduch.visible = !klid && (cele ? s.rez : zvukTu);
		if (vzduch.visible) { tecky.forEach(([x, y, z], i) => { const u = K.otoc([0, 0], K.vychylka(zvuk, t, K.zpozdeni.vzduch(x), start))[0]; m4.identity().setPosition(x + u, y, z); if (!cele && x < ZDROJ_ZBLIZKA) m4.makeScale(0, 0, 0); vzduch.setMatrixAt(i, m4); }); vzduch.instanceMatrix.needsUpdate = true; }
		signal.visible = zvukTu; const D0 = K.zpozdeni.signal;
		signal.children.forEach((o, i) => { // jeden kroužek za kmit; vyjde jen tehdy, když buňky opravdu kmitaly
			const kmitu = Math.floor((t - D0) / K.T) - i, vysel = D0 + kmitu * K.T, d = (t - vysel) * K.V_SIGNAL; o.visible = d >= 0 && d <= DN && zvuk.v(vysel - Math.max(0, D0 - start)) > 0.02; if (!o.visible) return;
			const { p: q, t: smer } = naKmeni(d), zaoblit = Math.min(1, d / 0.3, (DN - d) / 0.2); o.position.set(q[0], q[1], q[2]); o.quaternion.setFromUnitVectors(Zz, smer); o.scale.setScalar(Math.max(0.01, (q[3] + 0.01) * (0.85 + 0.15 * zaoblit)));
		});
		merka.visible = !cele && !klid && zvuk.cil > 0 && ![3, 4].includes(s.krok);
		if (merka.visible) { const A = zvuk.v(t - Math.max(0, K.zpozdeni.bubinek - start)), a = K.otoc([0, 0], -A)[0], b = K.otoc([0, 0], A)[0]; carka.scale.x = Math.max(0.01, b - a); carka.position.set((a + b) / 2, yM, 0); kraje[0].position.set(a, yM, 0); kraje[1].position.set(b, yM, 0); ruka.position.set(vrch[0], yM + 0.16, 0); ruka.rotation.z = Math.PI; }
		return hybe;
	};
}

/** Vlastní ovládání: hlasitost a složení ucha před puštěním zvuku. */
function pripoj({ koren, scena }) {
	ovladac = scena.ovl;
	const s = scena.stav, hlas = koren.querySelector('.m3-hlas'), tl = [...hlas.querySelectorAll('button')];
	const chod = koren.querySelector('[data-akce=chod]'); chod.after(hlas);
	const obnov = () => tl.forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.hlas === deje.hlas)));
	ohlasHlas = obnov; obnov();
	const slozit = () => { if (s.rozlozeniCil > 0) scena.rozloz(0); };
	koren.addEventListener('click', (e) => {
		const b = e.target.closest('button'); if (!b) return;
		if (b.dataset.hlas) { slozit(); if (s.krok >= 0 && model.kroky[s.krok].hlas != null) scena.vyber(null); deje.hlas = +b.dataset.hlas; obnov(); scena.chod(true); }
		if (b.dataset.varianta && b.dataset.varianta !== s.varianta) { scena.vyber(null); scena.vychozi(); }
		if (b.dataset.akce === 'chod' && !s.bezi) slozit();
	}, true);
}

export const model = {
	...popis, postav, pripoj, deje, kmity: K, zvuk, rychlost: 0.2,
	get pohled() { return { slozeny: ted?.varianta === 'zblizka' ? [16, 12] : popis.pohled.slozeny, rozlozeny: popis.pohled.rozlozeny }; },
	zaber: () => {
		const v = ted?.varianta ?? 'cele', b = Z.zaber(popis.dily.filter((d) => !d.varianty || d.varianty.includes(v)).map((d) => d.id), ted?.rozlozeni ?? 0, v === 'cele' ? [[K.ZDROJ, -2.7, -0.5], [7.05, 3.3, 0.5]] : VYREZ[ted?.krok] ?? [[-0.7, -1.8, -0.4], [7, 2.2, 0.3]]);
		ovladac?.cursor.set(...b[0].map((x, i) => (x + b[1][i]) / 2)); // meze posunu pohledu se počítají od středu výřezu, ne od nuly
		return b;
	},
};
