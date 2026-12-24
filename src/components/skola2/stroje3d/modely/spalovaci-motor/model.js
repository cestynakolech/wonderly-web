// Čtyřtaktní spalovací motor: stavba dílů a pohyb. Čísla o pohybu jsou v mechanika.js, ovládání řeší jádro.
import {
	InstancedMesh, Mesh, Group, SphereGeometry, ConeGeometry, CylinderGeometry, ExtrudeGeometry, TorusGeometry, Shape, Path, Vector2, Vector3, Matrix4, Color,
	MeshBasicMaterial, PointLight, ShapeUtils, BackSide,
} from 'three';
import { popis } from './popis.js';
import { R, L, DNO, PLAST, HLAVA, HLAVA_V, VALEC_DOLE, VYSSI, VENTIL, JISKRA, HORI_OD, VSTRIK, VZNICENI, cepKliky, cepPistu, dnoPistu, vyskaPlynu, stlaceni, saci, vyfukovy } from './mechanika.js';

const PI = Math.PI, TAU = PI * 2, REZ = '#b2503a';
const oblouk = (cx, cy, r, a0, a1, kroku) => Array.from({ length: kroku + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / kroku; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
const hladce = (t) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };

// ── tvary hlavy: rovné plochy s otvory a oblé kanály ──
class Sit {
	pos = []; idx = [];
	rovina(body, kam) { // vyplněný obrys [a, b] přenesený do prostoru
		const z = this.pos.length / 3;
		for (const b of body) this.pos.push(...kam(b));
		for (const t of ShapeUtils.triangulateShape(body.map((b) => new Vector2(...b)), [])) this.idx.push(z + t[0], z + t[1], z + t[2]);
		return this;
	}
	pas(rady) { // plášť mezi řadami bodů
		const z = this.pos.length / 3, n = rady[0].length;
		rady.flat().forEach((p) => this.pos.push(...p));
		for (let i = 0; i < rady.length - 1; i++) for (let k = 0; k < n - 1; k++) { const a = z + i * n + k; this.idx.push(a, a + 1, a + n, a + 1, a + n + 1, a + n); }
		return this;
	}
	tvar() { return { pos: this.pos, idx: this.idx }; }
}

// osa pravého kanálu [x, y nad stropem, normála x, normála y, poloměr]: od sedla ventilu nahoru a obloukem ven
const PORT_Y = 0.66, PORT_R = 0.27, KRAJ = 1.35, HLOUBKA = 1.25;
const KANAL = [[VENTIL.x, 0, -1, 0, VENTIL.r], [VENTIL.x, 0.07, -1, 0, PORT_R], [VENTIL.x, 0.26, -1, 0, PORT_R],
	...Array.from({ length: 9 }, (_, i) => { const a = ((i + 1) * PI) / 18; return [0.95 - 0.4 * Math.cos(a), 0.26 + 0.4 * Math.sin(a), -Math.cos(a), Math.sin(a), PORT_R]; }), [KRAJ, PORT_Y, 0, 1, PORT_R]];

function hlava(predni) {
	const zn = predni ? 1 : -1, H = HLAVA;
	const kov = new Sit(), rez = new Sit(), saciK = new Sit(), vyfukK = new Sit();
	// strop válce se dvěma sedly
	const v = VENTIL;
	kov.rovina([[-KRAJ, 0], ...oblouk(-v.x, 0, v.r, PI, 0, 16), ...oblouk(v.x, 0, v.r, PI, 0, 16), [KRAJ, 0], [KRAJ, HLOUBKA], [-KRAJ, HLOUBKA]], ([x, z]) => [x, H, zn * z]);
	kov.rovina([[-KRAJ, 0], [KRAJ, 0], [KRAJ, HLOUBKA], [-KRAJ, HLOUBKA]], ([x, z]) => [x, H + HLAVA_V, zn * z]);
	kov.rovina([[-KRAJ, 0], [KRAJ, 0], [KRAJ, HLAVA_V], [-KRAJ, HLAVA_V]], ([x, y]) => [x, H + y, zn * HLOUBKA]);
	for (const s of [-1, 1]) {
		kov.rovina([[0, 0], ...oblouk(0, PORT_Y, PORT_R, -PI / 2, PI / 2, 16), [0, HLAVA_V], [HLOUBKA, HLAVA_V], [HLOUBKA, 0]], ([z, y]) => [s * KRAJ, H + y, zn * z]);
		(s < 0 ? saciK : vyfukK).pas(KANAL.map(([x, y, nx, ny, r]) => oblouk(0, 0, r, 0, PI, 14).map(([c, d]) => [s * (x + nx * c), H + y + ny * c, zn * d])));
		rez.rovina([...KANAL.map(([x, y, nx, ny, r]) => [x - nx * r, y - ny * r]), [KRAJ, 0]], ([x, y]) => [s * x, H + y, 0]);
	}
	const vnitrni = KANAL.map(([x, y, nx, ny, r]) => [x + nx * r, y + ny * r]);
	rez.rovina([...vnitrni, [KRAJ, HLAVA_V], [-KRAJ, HLAVA_V], ...[...vnitrni].reverse().map(([x, y]) => [-x, y])], ([x, y]) => [x, H + y, 0]);
	return { kov: kov.tvar(), rez: rez.tvar(), saciK: saciK.tvar(), vyfukK: vyfukK.tvar() };
}

function postav(n) {
	// Rozložení má dvě části: půlky válce se nejdřív rozestoupí dopředu a dozadu, teprve pak jde vše do stran.
	const koreny = popis.dily.filter((d) => d.id !== 'valec').map((d) => ({ g: n.skupina(d.id), posun: d.rozlozeni }));
	const koren = Object.fromEntries(popis.dily.filter((d) => d.id !== 'valec').map((d, i) => [d.id, koreny[i].g]));
	const svisle = (dil, v) => { const g = n.skupina(dil, { v }); g.rotation.z = PI / 2; return g; }; // osa x profilu míří vzhůru

	// ── 1 pracovní válec: zadní a přední půlka ──
	const litina = n.material('valec', '#c3ccd3', { kov: 0.45, drsnost: 0.45, oboustranny: true }), rezM = n.material('valec', REZ, { kov: 0, drsnost: 0.75, oboustranny: true });
	const modry = n.material('valec', '#8fbbe6', { kov: 0.1, drsnost: 0.6, oboustranny: true }), hnedy = n.material('valec', '#d3a188', { kov: 0.1, drsnost: 0.6, oboustranny: true });
	const obrys = [[VALEC_DOLE, 1], [VALEC_DOLE, 1.3], [VALEC_DOLE + 0.14, 1.3], [VALEC_DOLE + 0.14, 1.15]];
	for (let i = 0; i < 7; i++) { const x = 1.95 + i * 0.4; obrys.push([x, 1.15], [x, 1.3], [x + 0.1, 1.3], [x + 0.1, 1.15]); }
	obrys.push([HLAVA, 1.15], [HLAVA, 1]);
	const pulky = [-1, 1].map((s) => {
		const predni = s > 0, posun = [predni ? -5.3 : 5.3, 0, 0], g = n.skupina('valec', { rozlozeni: posun }), h = hlava(predni);
		n.rotacni('valec', obrys, litina, { v: svisle('valec', g), od: predni ? 0 : PI, do: predni ? PI : TAU, predni, dilku: 80 });
		n.pridej('valec', h.kov, litina, { v: g, predni }); n.pridej('valec', h.rez, rezM, { v: g, predni });
		n.pridej('valec', h.saciK, modry, { v: g, predni }); n.pridej('valec', h.vyfukK, hnedy, { v: g, predni });
		return { g, posun, s };
	});

	// ── 2 píst: počátek skupiny = střed čepu ──
	const pist = n.skupina('pist', { v: koren.pist }), pistS = svisle('pist', pist);
	const hlinik = n.material('pist', '#e3bb63', { kov: 0.55, drsnost: 0.38 }), tmavy = n.material('pist', '#4a4438', { kov: 0.4, drsnost: 0.5 }), ocel = n.material('pist', '#eef1f4', { kov: 0.8, drsnost: 0.25 });
	n.rotacni('pist', [[-PLAST, 0.985], [DNO, 0.985], [DNO, 0], [0.3, 0], [0.3, 0.72], [-PLAST, 0.84]], hlinik, { v: pistS, rez: true });
	for (const x of [0.2, 0.34, 0.48]) n.rotacni('pist', [[x, 0.95], [x, 0.994], [x + 0.05, 0.994], [x + 0.05, 0.95]], tmavy, { v: pistS, rez: true, cela: false });
	const vyssi = svisle('pist', pist);
	n.rotacni('pist', [[DNO, 0], [DNO, 0.985], [DNO + VYSSI, 0.985], [DNO + VYSSI, 0]], hlinik, { v: vyssi, rez: true });
	const valecek = (r, z0, z1, d = 28) => new CylinderGeometry(r, r, z1 - z0, d).rotateX(PI / 2).translate(0, 0, (z0 + z1) / 2);
	n.pridej('pist', valecek(0.13, -0.78, 0.2), ocel, { v: pist }); n.pridej('pist', valecek(0.13, 0.2, 0.78), ocel, { v: pist, predni: true });
	n.pridej('pist', valecek(0.25, -0.76, -0.22), hlinik, { v: pist }); n.pridej('pist', valecek(0.25, 0.22, 0.76), hlinik, { v: pist, predni: true });

	// ── 3 ojnice: počátek = střed velkého oka, malé oko je o L výš ──
	const ojnice = n.skupina('ojnice', { v: koren.ojnice }), modrosed = n.material('ojnice', '#8ba2b8', { kov: 0.65, drsnost: 0.36 });
	const deska = (obrysB, dira, tl) => { const s = new Shape(obrysB.map((b) => new Vector2(...b))); if (dira) s.holes.push(new Path(oblouk(dira[0], dira[1], dira[2], 0, TAU, 32).slice(0, -1).map((b) => new Vector2(...b)))); return new ExtrudeGeometry(s, { depth: tl, bevelEnabled: false }).translate(0, 0, -tl / 2); };
	n.pridej('ojnice', deska(oblouk(0, 0, 0.37, 0, TAU, 36).slice(0, -1), [0, 0, 0.255], 0.5), modrosed, { v: ojnice });
	n.pridej('ojnice', deska(oblouk(0, L, 0.235, 0, TAU, 32).slice(0, -1), [0, L, 0.135], 0.36), modrosed, { v: ojnice });
	n.pridej('ojnice', deska([[-0.24, 0.27], [0.24, 0.27], [0.13, L - 0.18], [-0.13, L - 0.18]], null, 0.14), modrosed, { v: ojnice });
	for (const s of [-1, 1]) n.pridej('ojnice', deska([[s * 0.24, 0.27], [s * 0.16, 0.31], [s * 0.07, L - 0.2], [s * 0.13, L - 0.18]], null, 0.26), modrosed, { v: ojnice });

	// ── 4 klikový hřídel ──
	const klika = n.skupina('hridel', { v: koren.hridel }), fial = n.material('hridel', '#a48be6', { kov: 0.6, drsnost: 0.38 }), svetla = n.material('hridel', '#d9d2ee', { kov: 0.75, drsnost: 0.28 });
	const rameno = () => deska([...oblouk(0, R, 0.42, 0, PI, 20), [-0.5, 0], ...oblouk(0, 0, 1.38, (200 * PI) / 180, (340 * PI) / 180, 28), [0.5, 0]], null, 0.2);
	n.pridej('hridel', rameno().translate(0, 0, -0.4), fial, { v: klika }); n.pridej('hridel', rameno().translate(0, 0, 0.4), fial, { v: klika, predni: true });
	n.pridej('hridel', valecek(0.3, -1.3, -0.27, 36), svetla, { v: klika }); n.pridej('hridel', valecek(0.3, 0.5, 1.3, 36), svetla, { v: klika, predni: true });
	n.pridej('hridel', valecek(0.25, -0.3, 0.27, 32).translate(0, R, 0), svetla, { v: klika }); n.pridej('hridel', valecek(0.25, 0.27, 0.3, 32).translate(0, R, 0), svetla, { v: klika, predni: true });

	// ── 5 a 6 ventily: počátek = spodek talíře, zavřený lícuje se stropem ──
	const ventily = {};
	for (const [id, s, barva] of [['saci', -1, '#4c8fd0'], ['vyfukovy', 1, '#d9643f']]) {
		ventily[id] = n.skupina(id, { v: koren[id] });
		ventily[id].position.x = s * VENTIL.x;
		n.rotacni(id, [[0, 0], [0, VENTIL.r - 0.004], [0.07, PORT_R - 0.004], [0.12, 0.13], [0.24, 0.055], [HLAVA_V + 0.3, 0.05], [HLAVA_V + 0.3, 0.11], [HLAVA_V + 0.42, 0.11], [HLAVA_V + 0.42, 0]], n.material(id, barva, { kov: 0.5, drsnost: 0.35 }), { v: svisle(id, ventily[id]), dilku: 40 });
	}

	// ── 7 svíčka, nebo vstřikovací tryska na stejném místě ──
	const svicka = n.skupina('zapaleni', { v: koren.zapaleni }), tryska = n.skupina('zapaleni', { v: koren.zapaleni });
	const matice = n.material('zapaleni', '#9aa3ab', { kov: 0.8, drsnost: 0.3 }), keramika = n.material('zapaleni', '#ffffff', { kov: 0, drsnost: 0.3 }), mosaz = n.material('zapaleni', '#5d7f63', { kov: 0.5, drsnost: 0.4 });
	const T = HLAVA + HLAVA_V, sv = svisle('zapaleni', svicka), tr = svisle('zapaleni', tryska);
	n.rotacni('zapaleni', [[HLAVA + 0.01, 0], [HLAVA + 0.01, 0.12], [T, 0.12], [T, 0]], matice, { v: sv, dilku: 32 });
	n.rotacni('zapaleni', [[T, 0], [T, 0.21], [T + 0.2, 0.21], [T + 0.2, 0]], matice, { v: sv, dilku: 6 });
	n.rotacni('zapaleni', [[T + 0.2, 0], [T + 0.2, 0.14], [T + 0.35, 0.11], [T + 0.7, 0.09], [T + 0.7, 0]], keramika, { v: sv, dilku: 28 });
	n.rotacni('zapaleni', [[T + 0.7, 0], [T + 0.7, 0.05], [T + 0.85, 0.05], [T + 0.85, 0]], matice, { v: sv, dilku: 20 });
	n.rotacni('zapaleni', [[HLAVA - 0.045, 0], [HLAVA - 0.045, 0.025], [HLAVA + 0.02, 0.025], [HLAVA + 0.02, 0]], keramika, { v: sv, dilku: 12 });
	n.pridej('zapaleni', deska([[0.07, HLAVA + 0.02], [0.11, HLAVA + 0.02], [0.11, HLAVA - 0.13], [-0.03, HLAVA - 0.13], [-0.03, HLAVA - 0.095], [0.07, HLAVA - 0.095]], null, 0.06), matice, { v: svicka });
	n.rotacni('zapaleni', [[HLAVA - 0.03, 0], [HLAVA - 0.03, 0.03], [HLAVA + 0.03, 0.07], [HLAVA + 0.12, 0.12], [T, 0.12], [T, 0.19], [T + 0.45, 0.19], [T + 0.5, 0.1], [T + 0.8, 0.1], [T + 0.8, 0]], mosaz, { v: tr, dilku: 32 });

	// ── plyny: podbarvení válce, kuličky, jiskra, vstřik ──
	const efekty = new Group(); n.efekt(efekty);
	const podklad = [new CylinderGeometry(0.985, 0.985, 1, 48, 1, true, PI / 2, PI), new CylinderGeometry(0.985, 0.985, 1, 64, 1, true)].map((g) => {
		const m = new Mesh(g, new MeshBasicMaterial({ transparent: true, depthWrite: false, side: BackSide })); m.renderOrder = 2; efekty.add(m); return m;
	});
	const POCET = 170, kulicky = new InstancedMesh(new SphereGeometry(0.042, 10, 8), new MeshBasicMaterial({ color: '#ffffff' }), POCET);
	kulicky.frustumCulled = false; efekty.add(kulicky);
	// vstup každé kuličky: kdy se do válce vejde další díl nasátého plynu
	const vstup = (e) => { let a = 0, b = 180; for (let i = 0; i < 30; i++) { const c = (a + b) / 2; if (cepPistu(0) - cepPistu(c) < e * 2 * R) a = c; else b = c; } return a; };
	const castice = Array.from({ length: POCET }, (_, i) => {
		const r = 0.9 * Math.sqrt((i + 0.5) / POCET), u = i * 2.399963;
		return { x: r * Math.cos(u), z: r * Math.sin(u), v: (i * 0.7548777) % 1, zac: vstup(0.05 + (0.91 * ((i * 0.5698403) % 1))), fi: i * 1.9, palivo: i % 6 === 0 };
	});
	const svetlo = new PointLight('#ff9a3c', 0, 5, 1.4); efekty.add(svetlo); svetlo.position.set(0, HLAVA - 0.3, 0.7);
	const jiskra = new Group(); efekty.add(jiskra);
	for (let i = 0; i < 9; i++) { const c = new Mesh(new ConeGeometry(0.03, i % 2 ? 0.2 : 0.32, 4).translate(0, i % 2 ? 0.1 : 0.16, 0), new MeshBasicMaterial({ color: i % 2 ? '#fff3bf' : '#ffd43b' })); c.rotation.z = (i * TAU) / 9; jiskra.add(c); }
	jiskra.position.set(0, HLAVA - 0.07, 0.12);
	const paprsky = new InstancedMesh(new ConeGeometry(0.05, 0.85, 8).translate(0, -0.425, 0).rotateZ(PI / 2 - 0.09), new MeshBasicMaterial({ color: '#2f9e44' }), 7);
	paprsky.frustumCulled = false; efekty.add(paprsky);

	// ── šipky pohybu: píst a klika ──
	const sipka = new Group(), sipkaM = new MeshBasicMaterial({ color: '#495057' }); efekty.add(sipka);
	const tyc = new Mesh(new CylinderGeometry(0.07, 0.07, 0.8, 12).translate(0, 0.1, 0), sipkaM), hrot = new Mesh(new ConeGeometry(0.2, 0.4, 16).rotateX(PI).translate(0, -0.45, 0), sipkaM);
	sipka.add(tyc, hrot);
	const toceni = new Group(); efekty.add(toceni);
	toceni.add(new Mesh(new TorusGeometry(1.72, 0.045, 8, 40, 1.0).rotateZ(-0.5), sipkaM), new Mesh(new ConeGeometry(0.15, 0.34, 14).rotateZ(PI).translate(1.72, 0, 0), sipkaM));
	toceni.children[1].rotation.z = -0.55;

	// ── popisky v obraze ──
	const uhel = (s) => s.faze * 720, slozeno = (s) => s.rozlozeni < 0.02, plyn = (s) => slozeno(s) && s.proud, zaz = (s) => s.varianta !== 'vznetovy';
	const klidne = (s) => slozeno(s) && s.uhel > 0 && (s.rychlost < 2 || s.vykon === 0); // při rychlém chodu by popisky blikaly
	const v = (a, b) => (s) => uhel(s) >= a && uhel(s) < b;
	for (const [x, f] of [[-2.05, saci], [2.05, vyfukovy]]) {
		n.popisek('otevřený', [x, 6.75, 0], '#237a35', (s) => klidne(s) && f(uhel(s)) > 0.01);
		n.popisek('zavřený', [x, 6.75, 0], '#5c5f66', (s) => klidne(s) && f(uhel(s)) <= 0.01);
	}
	const vlevo = [-2.3, 4.45, 0];
	n.popisek('vzduch a benzín', vlevo, '#1864ab', (s) => klidne(s) && plyn(s) && zaz(s) && v(0, JISKRA[0])(s));
	n.popisek('jiskra', vlevo, '#c2410c', (s) => klidne(s) && plyn(s) && zaz(s) && v(...JISKRA)(s));
	n.popisek('čistý vzduch', vlevo, '#1864ab', (s) => klidne(s) && plyn(s) && !zaz(s) && v(0, 300)(s));
	n.popisek('horký vzduch', vlevo, '#a61e4d', (s) => klidne(s) && plyn(s) && !zaz(s) && v(300, VSTRIK[0])(s));
	n.popisek('vstřik nafty', vlevo, '#237a35', (s) => klidne(s) && plyn(s) && !zaz(s) && v(...VSTRIK)(s));
	n.popisek('horké plyny', vlevo, '#c2410c', (s) => klidne(s) && plyn(s) && v(zaz(s) ? JISKRA[1] : VSTRIK[1], 540)(s));
	n.popisek('spaliny', vlevo, '#5c5f66', (s) => klidne(s) && plyn(s) && v(540, 720.1)(s));
	n.popisek('1. otáčka', [-2.3, -0.9, 0], '#5f3dc4', (s) => klidne(s) && uhel(s) < 360);
	n.popisek('2. otáčka', [-2.3, -0.9, 0], '#5f3dc4', (s) => klidne(s) && uhel(s) >= 360);

	const m = new Matrix4(), b = new Color(), b2 = new Color(), p = new Vector3();
	const barvy = { vzduch: new Color('#1c7ed6'), palivo: new Color('#2f9e44'), zar: new Color('#ffe066'), ohen: new Color('#f76707'), spaliny: new Color('#6c757d') };
	const lomena = (body, a, cil) => { let i = 1; while (i < body.length - 1 && a > body[i][0]) i++; const [a0, b0] = body[i - 1], [a1, b1] = body[i]; return cil.lerpColors(b0, b1, Math.min(1, Math.max(0, (a - a0) / (a1 - a0)))); };
	const tab = (r) => r.map(([a, c]) => [a, new Color(c)]);
	const PODKLAD = {
		zazehovy: tab([[0, '#a5d8ff'], [180, '#a5d8ff'], [HORI_OD, '#748ffc'], [368, '#ffd43b'], [420, '#ff922b'], [540, '#e9b08f'], [720, '#ced4da']]),
		vznetovy: tab([[0, '#a5d8ff'], [180, '#a5d8ff'], [300, '#d0a5e0'], [VZNICENI, '#f06595'], [382, '#ffd43b'], [430, '#ff922b'], [540, '#e9b08f'], [720, '#ced4da']]),
	};
	// osa kanálu pro kuličky: s = vzdálenost od sedla
	const naKanalu = (s, cil) => { // [x, y, nx, ny]
		if (s < 0.26) return cil.splice(0, 4, VENTIL.x, s, -1, 0), cil;
		const a = (s - 0.26) / 0.4;
		if (a < PI / 2) return cil.splice(0, 4, 0.95 - 0.4 * Math.cos(a), 0.26 + 0.4 * Math.sin(a), -Math.cos(a), Math.sin(a)), cil;
		return cil.splice(0, 4, 0.95 + s - 0.26 - 0.2 * PI, PORT_Y, 0, 1), cil;
	};
	const k4 = [0, 0, 0, 0];
	/** Poloha kuličky; t = stupně od začátku sání (u výfuku pozpátku od jeho konce), strana −1 sací, +1 výfukový kanál. Vrací velikost. */
	function kde(q, t, strana, dno, zdvih, cil) {
		const vy = dno + 0.055 + q.v * Math.max(0.02, HLAVA - dno - 0.11), c = Math.cos(q.fi), d = Math.sin(q.fi), od = t - q.zac;
		if (od >= 0) { // za ventilem: kolem talíře na své místo
			const e = hladce(od / 45), gx = strana * VENTIL.x + 0.39 * c, gy = HLAVA - Math.max(0.05, zdvih / 2);
			cil.set(gx + (q.x - gx) * e, Math.max(dno + 0.05, gy + (vy - gy) * e), 0.39 * d + (q.z - 0.39 * d) * e);
			return 1;
		}
		const s = -od * 0.032;
		if (s > 2.3) return 0;
		naKanalu(s, k4);
		const blend = Math.min(1, s / 0.2), sir = 0.39 - 0.22 * blend, h = -strana * c; // od okraje talíře se dráha stáhne kolem dříku
		cil.set(strana * (k4[0] + k4[2] * sir * h), HLAVA + k4[1] + k4[3] * sir * h - (1 - blend) * Math.max(0.05, zdvih / 2), sir * d);
		return Math.min(1, (2.3 - s) * 3);
	}

	return function obnov(s) {
		const a = s.faze * 720, vz = s.varianta === 'vznetovy', t = s.rozlozeni;
		// mechanika
		const [kx, ky] = cepKliky(a), py = cepPistu(a);
		klika.rotation.z = (-a * PI) / 180;
		ojnice.position.set(kx, ky, 0); ojnice.rotation.z = Math.asin(kx / L);
		pist.position.y = py;
		ventily.saci.position.y = HLAVA - saci(a); ventily.vyfukovy.position.y = HLAVA - vyfukovy(a);
		svicka.visible = !vz; tryska.visible = vyssi.visible = vz;

		// rozložení: rovnoměrný posun vede jádro, tady je jen oprava dráhy (na obou koncích nulová)
		const bok = hladce((t - 0.25) / 0.6) - t, vpred = 1.2 * hladce(t / 0.25) * (1 - hladce((t - 0.72) / 0.28));
		for (const k of koreny) k.g.position.set(k.posun[0] * bok, k.posun[1] * bok, 0);
		for (const k of pulky) k.g.position.set(k.posun[0] * bok, 0, k.s * vpred);

		// plyny
		const dno = dnoPistu(a, vz), vyska = HLAVA - dno, tece = plyn(s);
		podklad.forEach((o, i) => { o.visible = tece && (i === 0) === s.rez; if (!o.visible) return; o.scale.y = vyska; o.position.y = dno + vyska / 2; lomena(PODKLAD[vz ? 'vznetovy' : 'zazehovy'], a, o.material.color);
			o.material.opacity = Math.min(0.95, 0.35 + 0.6 * Math.log(stlaceni(a, vz)) / Math.log(stlaceni(0, vz)) + (a > 360 && a < 540 ? 0.35 : 0)); });
		const zapal = vz ? VZNICENI : HORI_OD, horiOd = (q) => zapal + 22 * Math.hypot(q.x, q.z);
		svetlo.intensity = tece && a > zapal && a < 540 ? 9 * hladce((a - zapal) / 14) * (1 - hladce((a - 400) / 130)) : 0;
		jiskra.visible = tece && !vz && a >= JISKRA[0] && a < JISKRA[1];
		if (jiskra.visible) jiskra.scale.setScalar(1.3 + 0.25 * Math.sin(a * 2.1));
		paprsky.visible = tece && vz && a >= VSTRIK[0] && a < VSTRIK[1];
		if (paprsky.visible) for (let i = 0; i < 7; i++) { const e = hladce((a - VSTRIK[0]) / 6) * (1 - hladce((a - VSTRIK[1] + 6) / 6)); paprsky.setMatrixAt(i, m.makeRotationY((s.rez ? PI * i / 6 : TAU * i / 7)).scale(p.set(Math.max(0.01, e), 1, 1)).setPosition(0, HLAVA - 0.035, 0)); }
		paprsky.instanceMatrix.needsUpdate = true;

		kulicky.visible = tece;
		if (tece) {
			const vyfuk = a >= 540;
			castice.forEach((q, i) => {
				let vel = kde(q, vyfuk || a > 450 ? 720 - a : a, vyfuk || a > 450 ? 1 : -1, dno, vyfuk ? vyfukovy(a) : saci(a), p);
				if (vz && q.palivo && a < 360) vel = 0; // čistý vzduch
				if (s.rez && p.z > 0) p.z = -p.z;
				kulicky.setMatrixAt(i, m.makeScale(vel, vel, vel).setPosition(p));
				const h = a - horiOd(q);
				if (h < 0) b.copy(q.palivo ? barvy.palivo : barvy.vzduch);
				else if (h < 50) b.lerpColors(barvy.zar, barvy.ohen, h / 50);
				else b.lerpColors(barvy.ohen, barvy.spaliny, hladce((a - 440) / 90));
				kulicky.setColorAt(i, b);
			});
			kulicky.instanceMatrix.needsUpdate = true; kulicky.instanceColor.needsUpdate = true;
		}

		// šipky
		const vid = klidne(s) && (s.vykon > 0 || s.krok >= 0), // po Zastavit šipky zmizí, ve stojícím kroku ukazují směr pohybu v dané době
			 doba = Math.min(3, Math.floor(s.faze * 4));
		sipka.visible = toceni.visible = vid;
		sipka.position.set(1.95, py + 0.05, 0); sipka.rotation.z = doba % 2 ? PI : 0;
		sipka.scale.setScalar(doba === 2 ? 1.35 : 1);
		tyc.material.color.set(doba === 2 ? '#e8590c' : '#495057');
	};
}

export const model = {
	...popis, rychlost: 0.5, otacekNaCyklus: 2, postav,
	// přepnutí motoru uprostřed kroku: krok se v novém motoru přehraje znovu, aby svítily jeho díly
	pripoj: ({ koren, scena, karta }) => koren.addEventListener('click', (e) => { if (e.target.closest('[data-varianta]') && scena.stav.krok >= 0) { scena.krok(scena.stav.krok); karta(); } }),
};
