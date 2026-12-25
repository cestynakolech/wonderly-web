// Parní stroj a parní turbína: stavba dílů a pohyb. Čísla o pohybu jsou v mechanika.js, ovládání řeší jádro.
import {
	InstancedMesh, Mesh, Group, SphereGeometry, ConeGeometry, CylinderGeometry, BoxGeometry, ExtrudeGeometry, ShapeGeometry, TubeGeometry, CatmullRomCurve3,
	Shape, Path, Vector2, Vector3, Matrix4, Color, MeshBasicMaterial, MeshStandardMaterial, BackSide,
} from 'three';
import { popis } from './popis.js';
import { venec } from '../../jadro/tvary.js';
import {
	KX, R, L, TYC, CX, PUL, PIST, SEDLO, KANAL, VYFUK, USTI, DUTINA, OKRAJ, TV, CEP_X, CEP_Y, TYC_V, VYSTR, cepKliky, cepOjnice, pist, soupatko, stredVystredniku, hladce,
	NABOJ, TETIVA, TRYSKY, KOLA, PLAST, polomer, PREVOD, LOP_TRYSKA, LOP_KOLO, stoceni, OSOVA,
} from './mechanika.js';

const PI = Math.PI, TAU = PI * 2, REZ = '#b2503a';
const v2 = (b) => b.map((p) => new Vector2(...p));
const obloukBody = (cx, cy, r, a0, a1, k) => Array.from({ length: k + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / k; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
const kruhBody = (cx, cy, r, k = 40) => obloukBody(cx, cy, r, 0, TAU, k).slice(0, -1);
const tvar2 = (body, diry = []) => { const s = new Shape(v2(body)); for (const d of diry) s.holes.push(new Path(v2(d))); return s; };
/** Deska z obrysu v rovině xy, od z0 do z1. */
const deska = (body, z0, z1, diry) => new ExtrudeGeometry(tvar2(body, diry), { depth: z1 - z0, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, z0);
const kvadr = (x0, x1, y0, y1, z0, z1) => new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
const valecZ = (r, z0, z1, d = 32) => new CylinderGeometry(r, r, z1 - z0, d).rotateX(PI / 2).translate(0, 0, (z0 + z1) / 2);
const ctverec = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

// názvy trubek jsou vidět jen při pohledu zepředu: z boku a zezadu by se kryly mezi sebou i s tlačítky
let ovl = null;
let ceka = null; // co se zastavilo vypnutím páry a po zapnutí se má zase rozjet: 'chod' nebo 'krok' (platí i po uspání modelu)
const zepredu = () => { const az = ovl?.getAzimuthalAngle() ?? 0; return az > -0.6 && az < 0.42; };

function postav(n) {
	const ocel = { kov: 0.7, drsnost: 0.32 }, litina = { kov: 0.4, drsnost: 0.5, oboustranny: true }, rezVzhled = { kov: 0, drsnost: 0.75, oboustranny: true };
	const svisle = (id, x, z = 0) => { const g = n.skupina(id); g.position.set(x, 0, z); g.rotation.z = PI / 2; return g; }; // osa profilu míří vzhůru
	const plochaRezu = (id, body, m, diry, o = {}) => n.pridej(id, new ShapeGeometry(tvar2(body, diry)).translate(0, 0, 0.003), m, o);
	/** Kus s obrysem v řezu: zadní půlka, přední půlka (v řezu zmizí) a barevná plocha řezu. */
	const pulky = (id, body, hloubka, m, rezM, o = {}) => { n.pridej(id, deska(body, -hloubka, 0), m, o); n.pridej(id, deska(body, 0, hloubka), m, { ...o, predni: true }); plochaRezu(id, body, rezM, [], o); };

	// ═══ PARNÍ STROJ ═══
	// ── válec, kanály a výfuková trubka ──
	const mv = n.material('valec', '#c3ccd3', litina), rv = n.material('valec', REZ, rezVzhled), uvnitr = n.material('valec', '#9aa5ae', { kov: 0.1, drsnost: 0.8, oboustranny: true });
	const osaV = n.skupina('valec'); osaV.position.x = CX;
	const kus = (profil, mezera = 0) => { n.rotacni('valec', profil, mv, { v: osaV, od: PI, do: TAU - mezera, dilku: 80 }); n.rotacni('valec', profil, mv, { v: osaV, od: mezera, do: PI, predni: true, dilku: 80 }); };
	kus([[-USTI[0], 1], [-USTI[0], 1.18], [USTI[0], 1.18], [USTI[0], 1]]);
	const MEZERA = 0.42; // šířka ústí kanálu ve stěně válce
	for (const s of [-1, 1]) kus([[s * USTI[0], 1], [s * USTI[0], 1.18], [s * PUL, 1.18], [s * PUL, 1]], MEZERA);
	kus([[-PUL - 0.2, 0], [-PUL - 0.2, 1.18], [-PUL, 1.18], [-PUL, 0]]);
	kus([[PUL, 0.11], [PUL, 1.18], [PUL + 0.2, 1.18], [PUL + 0.2, 0.3], [PUL + 0.42, 0.3], [PUL + 0.42, 0.11]]);
	const kanal = [[USTI[0], 1.0], [USTI[1], 1.0], [USTI[1], 1.42], [KANAL[1], 1.7], [KANAL[1], SEDLO], [KANAL[0], SEDLO], [KANAL[0], 1.52], [USTI[0], 1.27]];
	const BZ = 0.62, KZ = 0.4;
	for (const s of [-1, 1]) {
		const k = kanal.map(([x, y]) => [CX + s * x, y]);
		plochaRezu('valec', [[s * 1.5, 1.18], [s * PUL, 1.18], [s * PUL, 1.42], [s * KANAL[1], 1.7], [s * KANAL[1], SEDLO], [s * 1.5, SEDLO]].map(([x, y]) => [CX + x, y]), rv);
		// vnitřek kanálu: zadní stěna a boky
		n.pridej('valec', new ShapeGeometry(tvar2(k)).translate(0, 0, -KZ), uvnitr);
		const pos = [], idx = [];
		for (const [i, j] of [[1, 2], [2, 3], [3, 4], [5, 6], [6, 7], [7, 0]]) { const z = pos.length / 3; for (const [q, h] of [[i, 0], [j, 0], [i, -KZ], [j, -KZ]]) pos.push(...k[q], h); idx.push(z, z + 1, z + 2, z + 1, z + 3, z + 2); }
		n.pridej('valec', { pos, idx }, uvnitr);
	}
	plochaRezu('valec', [[-USTI[0], 1.18], [USTI[0], 1.18], [USTI[0], 1.27], [KANAL[0], 1.52], [KANAL[0], SEDLO], [VYFUK, SEDLO], [VYFUK, 1.55], [-VYFUK, 1.55], [-VYFUK, SEDLO], [-KANAL[0], SEDLO], [-KANAL[0], 1.52], [-USTI[0], 1.27]].map(([x, y]) => [CX + x, y]), rv);
	for (const x of [-VYFUK, VYFUK]) n.pridej('valec', kvadr(CX + x - 0.004, CX + x + 0.004, 1.55, SEDLO, -BZ, 0), uvnitr);
	n.pridej('valec', kvadr(CX - VYFUK, CX + VYFUK, 1.545, 1.553, -BZ, 0), uvnitr);
	// vnější stěny bloku s kanály a sedlo s otvory
	const sedlo = (z0, z1) => { // vodorovná plocha z pásů mezi otvory
		const pasy = [[-1.5, -KANAL[1]], [-KANAL[0], -VYFUK], [VYFUK, KANAL[0]], [KANAL[1], 1.5]], d = 0.006;
		return pasy.map(([a, b]) => kvadr(CX + a, CX + b, SEDLO - d, SEDLO, z0, z1));
	};
	for (const p of [false, true]) {
		const z = p ? 1 : -1, zz = (a, b) => [Math.min(z * a, z * b), Math.max(z * a, z * b)], o = { predni: p };
		n.pridej('valec', kvadr(CX - 1.5, CX + 1.5, 0.98, SEDLO, ...zz(BZ - 0.01, BZ)), mv, o);
		for (const s of [-1, 1]) n.pridej('valec', kvadr(CX + s * 1.5 - 0.005, CX + s * 1.5 + 0.005, 1.0, SEDLO, ...zz(0, BZ)), mv, o);
		for (const g of sedlo(...zz(0, KZ))) n.pridej('valec', g, mv, o);
		n.pridej('valec', kvadr(CX - 1.5, CX + 1.5, SEDLO - 0.006, SEDLO, ...zz(KZ, BZ)), mv, o);
	}
	// výfuk: dozadu a pak vzhůru za přívodem páry
	const VZ = -1.0, VRCH = 3.75;
	const mvy = n.material('valec', '#8b98a3', { kov: 0.4, drsnost: 0.5, oboustranny: true });
	const vyfuk = new CatmullRomCurve3([[0, 1.7, -0.6], [0, 1.7, -0.78], [0, 1.75, -0.94], [0, 1.95, VZ], [0, 2.3, VZ], [0, VRCH, VZ]].map(([x, y, z]) => new Vector3(CX + x, y, z)), false, 'catmullrom', 0.3);
	n.pridej('valec', new TubeGeometry(vyfuk, 40, 0.2, 20), mvy);
	const lem = svisle('valec', CX, VZ); n.rotacni('valec', [[VRCH - 0.1, 0.19], [VRCH - 0.1, 0.27], [VRCH, 0.27], [VRCH, 0.19]], mvy, { v: lem, dilku: 32 });

	// ── přívod páry: komora šoupátka a trubka od kotle ──
	const mp = n.material('privod', '#d98c5f', litina), rp = n.material('privod', '#a8482f', rezVzhled), PX = CX - 0.8, STROP = 2.75;
	for (const b of [ctverec(CX - 1.25, CX - 1.13, SEDLO, STROP + 0.12), ctverec(CX - 1.13, PX - 0.2, STROP, STROP + 0.12), ctverec(PX + 0.2, CX + 1.13, STROP, STROP + 0.12)]) pulky('privod', b, BZ, mp, rp);
	for (const b of [ctverec(CX + 1.13, CX + 1.25, SEDLO, TV - 0.075), ctverec(CX + 1.13, CX + 1.25, TV + 0.075, STROP + 0.12)]) pulky('privod', b, BZ, mp, rp); // mezerou jde tyč
	n.pridej('privod', kvadr(CX - 1.13, CX + 1.13, SEDLO, STROP, -BZ, -BZ + 0.1), mp); n.pridej('privod', kvadr(CX - 1.13, CX + 1.13, SEDLO, STROP, BZ - 0.1, BZ), mp, { predni: true });
	n.pridej('privod', kvadr(PX - 0.2, PX + 0.2, STROP, STROP + 0.12, -BZ, -0.2), mp); n.pridej('privod', kvadr(PX - 0.2, PX + 0.2, STROP, STROP + 0.12, 0.2, BZ), mp, { predni: true });
	const trubka = svisle('privod', PX);
	n.rotacni('privod', [[STROP, 0.2], [STROP, 0.27], [VRCH - 0.1, 0.27], [VRCH - 0.1, 0.34], [VRCH, 0.34], [VRCH, 0.2]], mp, { v: trubka, rez: true, dilku: 40 });
	const ucpavka = n.skupina('privod'); ucpavka.position.set(CX, TV, 0);
	n.rotacni('privod', [[1.25, 0.07], [1.25, 0.17], [1.42, 0.17], [1.42, 0.07]], mp, { v: ucpavka, rez: true, dilku: 32 });

	// neviditelný bod: záběr nechá místo pro popisky nad trubkami a pro šipku u setrvačníku
	// (dva rohy; při rozložení se schovají dovnitř přívodu, aby neposouvaly záběr ani jmenovku)
	for (const [x, posun] of [[CX - 1.5, 1.2], [KX + 2.09, CX - KX - 2.1]]) n.pridej('privod', kvadr(x, x + 0.01, 4.45, 4.5, -0.1, 0), mp, { v: n.skupina('privod', { rozlozeni: [posun, -1.5, 0] }) }).visible = false;

	// ── píst s tyčí a křížovou hlavou: počátek = střed pístu ──
	const pistG = n.skupina('pist'), mpi = n.material('pist', '#e3bb63', { kov: 0.5, drsnost: 0.4 }), rpi = n.material('pist', '#f0d28d', rezVzhled), tma = n.material('pist', '#4a4438', { kov: 0.4, drsnost: 0.5 }), tyc = n.material('pist', '#e9edf0', { kov: 0.75, drsnost: 0.25 });
	const vp = { v: pistG }, OCH = TYC; // čep ojnice od středu pístu
	n.rotacni('pist', [[-PIST, 0], [-PIST, 0.985], [PIST, 0.985], [PIST, 0]], mpi, { ...vp, rez: true, cela: false, dilku: 80 });
	plochaRezu('pist', ctverec(-PIST, PIST, -0.985, 0.985), rpi, [], vp);
	for (const x of [-0.12, 0.05]) n.rotacni('pist', [[x, 0.93], [x, 0.996], [x + 0.07, 0.996], [x + 0.07, 0.93]], tma, { ...vp, rez: true, dilku: 80 });
	n.rotacni('pist', [[-PIST - 0.07, 0], [-PIST - 0.07, 0.1], [OCH - 0.3, 0.1], [OCH - 0.3, 0]], tyc, { ...vp, dilku: 32 });
	n.pridej('pist', kvadr(OCH - 0.34, OCH - 0.24, -0.28, 0.24, -0.26, 0.26), mpi, vp);
	for (const s of [-1, 1]) n.pridej('pist', kvadr(OCH - 0.25, OCH + 0.26, -0.28, 0.24, s > 0 ? 0.14 : -0.26, s > 0 ? 0.26 : -0.14), mpi, vp);
	n.pridej('pist', kvadr(OCH - 0.34, OCH + 0.3, -0.36, -0.28, -0.5, 0.5), mpi, vp);
	n.pridej('pist', valecZ(0.1, -0.3, 0.3).translate(OCH, 0, 0), tyc, vp);

	// ── šoupátko: počátek = střed šoupátka na sedle ──
	const sou = n.skupina('soupatko'), ms = n.material('soupatko', '#4c8fd0', { kov: 0.45, drsnost: 0.4, oboustranny: true }), rs = n.material('soupatko', '#2f6fb3', rezVzhled), mst = n.material('soupatko', '#7fb0e0', ocel);
	const VS = 0.42, obrysS = [[-OKRAJ, 0], [-DUTINA, 0], [-DUTINA, 0.13], [-DUTINA + 0.1, 0.2], [DUTINA - 0.1, 0.2], [DUTINA, 0.13], [DUTINA, 0], [OKRAJ, 0], [OKRAJ, VS - 0.08], [OKRAJ - 0.1, VS], [-OKRAJ + 0.1, VS], [-OKRAJ, VS - 0.08]];
	pulky('soupatko', obrysS, 0.42, ms, rs, { v: sou });
	n.pridej('soupatko', kvadr(-OKRAJ, OKRAJ, 0, VS - 0.08, -0.48, -0.42), ms, { v: sou }); n.pridej('soupatko', kvadr(-OKRAJ, OKRAJ, 0, VS - 0.08, 0.42, 0.48), ms, { v: sou, predni: true });
	const ZV = -0.82, konec = CEP_X - CX;
	const tycS = n.skupina('soupatko', { v: sou }); tycS.position.y = TV - SEDLO;
	n.rotacni('soupatko', [[OKRAJ - 0.02, 0], [OKRAJ - 0.02, 0.06], [konec + 0.1, 0.06], [konec + 0.1, 0]], mst, { v: tycS, dilku: 24 });
	n.pridej('soupatko', valecZ(0.07, ZV - 0.12, 0.09, 24).translate(konec, 0, 0), mst, { v: tycS });
	const vyst = n.skupina('soupatko'); // tyč výstředníku: počátek = střed výstředníku, míří k čepu
	n.pridej('soupatko', deska(kruhBody(0, 0, 0.62), ZV - 0.1, ZV + 0.1, [kruhBody(0, 0, 0.5)]), ms, { v: vyst });
	n.pridej('soupatko', deska([[0.56, -0.16], [TYC_V - 0.08, -0.06], [TYC_V - 0.08, 0.06], [0.56, 0.16]], ZV - 0.05, ZV + 0.05), mst, { v: vyst });
	n.pridej('soupatko', deska(kruhBody(TYC_V, 0, 0.14, 28), ZV - 0.07, ZV + 0.07, [kruhBody(TYC_V, 0, 0.072, 24)]), ms, { v: vyst });

	// ── klika s hřídelem a ojnice ──
	const klika = n.skupina('klika'); klika.position.x = KX;
	const mk = n.material('klika', '#a48be6', { kov: 0.55, drsnost: 0.4 }), mk2 = n.material('klika', '#d9d2ee', { kov: 0.75, drsnost: 0.28 }), mo = n.material('klika', '#8b74d6', { kov: 0.55, drsnost: 0.4 });
	// klika je nakreslená s čepem vlevo (a = 0)
	n.pridej('klika', deska([...obloukBody(-R, 0, 0.27, PI / 2, (3 * PI) / 2, 18), ...obloukBody(0, 0, 0.42, -PI / 2, PI / 2, 18)], -0.42, -0.2), mk, { v: klika });
	n.pridej('klika', valecZ(0.15, -0.3, 0.2).translate(-R, 0, 0), mk2, { v: klika });
	n.pridej('klika', valecZ(0.2, -2.45, -0.18, 36), mk2, { v: klika });
	const ojnice = n.skupina('klika'); // počátek = čep kliky, míří doleva
	n.pridej('klika', deska(kruhBody(0, 0, 0.27), -0.14, 0.14, [kruhBody(0, 0, 0.155, 32)]), mo, { v: ojnice });
	n.pridej('klika', deska(kruhBody(-L, 0, 0.19, 32), -0.12, 0.12, [kruhBody(-L, 0, 0.105, 28)]), mo, { v: ojnice });
	n.pridej('klika', deska([[-0.24, -0.13], [-0.24, 0.13], [-L + 0.16, 0.085], [-L + 0.16, -0.085]], -0.07, 0.07), mo, { v: ojnice });
	const vystrednik = n.skupina('klika', { v: klika }); // kotouč výstředníku na hřídeli
	{ const [x, y] = stredVystredniku(0); n.pridej('klika', valecZ(0.495, ZV - 0.09, ZV + 0.09, 40).translate(x - KX, y, 0), mk, { v: vystrednik }); }

	// ── setrvačník za klikou ──
	const kolo = n.skupina('setrvacnik'); kolo.position.x = KX;
	const mz = n.material('setrvacnik', '#5f9e6e', { kov: 0.35, drsnost: 0.5 }), mz2 = n.material('setrvacnik', '#8fc49c', { kov: 0.35, drsnost: 0.5 }), RK = 2, ZK = [-1.95, -1.5];
	n.pridej('setrvacnik', deska(kruhBody(0, 0, RK, 96), ...ZK, [kruhBody(0, 0, RK - 0.36, 80)]), mz, { v: kolo });
	n.pridej('setrvacnik', deska(kruhBody(0, 0, 0.42), ...ZK, [kruhBody(0, 0, 0.205, 32)]), mz, { v: kolo });
	for (let i = 0; i < 6; i++) { const g = deska([[0.38, -0.12], [RK - 0.34, -0.08], [RK - 0.34, 0.08], [0.38, 0.12]], -1.8, -1.65).rotateZ((i * PI) / 3 + 0.35); n.pridej('setrvacnik', g, i ? mz : mz2, { v: kolo }); } // jedno rameno je světlejší: je vidět otáčení
	n.tukaci('setrvacnik', deska(kruhBody(0, 0, RK - 0.3, 24), -1.75, -1.7), { v: kolo });

	// ── základ, ložiska a vedení křížové hlavy: jen doplněk, nejde vybrat ──
	const zakladS = new Group(), zakladT = new Group(); n.efekt(zakladS); n.efekt(zakladT);
	const kamen = new MeshStandardMaterial({ color: '#d3cabb', roughness: 0.95, metalness: 0 }), zelezo = new MeshStandardMaterial({ color: '#8d969e', roughness: 0.55, metalness: 0.4 });
	const dopln = (g, m, kam) => kam.add(new Mesh(g, m));
	dopln(kvadr(CX - 1.75, KX + 0.75, -2.1, -1.4, -1.15, 0.8), kamen, zakladS); dopln(kvadr(KX - 0.6, KX + 0.6, -2.1, -1.4, -2.75, -2.1), kamen, zakladS);
	for (const x of [-0.95, 0.95]) dopln(kvadr(CX + x - 0.2, CX + x + 0.2, -1.4, -1.08, -0.55, 0.55), zelezo, zakladS);
	for (const [a, b] of [[-0.66, -0.46], [-2.42, -2.16]]) dopln(deska([[KX - 0.5, -1.4], [KX + 0.5, -1.4], ...obloukBody(KX, 0, 0.36, -0.2, PI + 0.2, 20)], a, b, [kruhBody(KX, 0, 0.202, 32)]), zelezo, zakladS);
	const VL = CX + 1.95, VR = KX - 1.42;
	for (const s of [-1, 1]) { const z = s > 0 ? [0.26, 0.5] : [-0.5, -0.26]; dopln(kvadr(VL, VR, -0.5, -0.365, ...z), zelezo, zakladS); for (const x of [VL, VR - 0.16]) dopln(kvadr(x, x + 0.16, -1.4, -0.5, ...z), zelezo, zakladS); }

	// ═══ PARNÍ TURBÍNA ═══ osa x, střed [0, 0]
	// ── plášť s přívodem nahoře a výstupem dole ──
	const mt = n.material('plast', '#c3ccd3', litina), T = 0.16, VX = -3.2, OX = 0.6, OR = 0.42;
	const osaP = n.skupina('plast'), sek = (x0, x1, r, dole, w) => { // stěna s otvorem nahoře nebo dole
		const p = [[x0, r], [x0, r + T], [x1, r + T], [x1, r]];
		n.rotacni('plast', p, mt, { v: osaP, od: dole ? PI + w : PI, do: dole ? TAU : TAU - w, dilku: 80 }); n.rotacni('plast', p, mt, { v: osaP, od: dole ? 0 : w, do: dole ? PI - w : PI, predni: true, dilku: 80 });
	};
	n.rotacni('plast', [[VX + 0.3, 1.05], [VX + 0.3, 1.05 + T], [PLAST[0][0], 1.05 + T], ...PLAST.slice(1).map(([x, r]) => [x, r + T]), [OX - OR, 1.9 + T], [OX - OR, 1.9], ...[...PLAST].reverse()], mt, { rez: true, dilku: 96 });
	n.rotacni('plast', [[-3.76, 0.2], [-3.76, 1.05 + T], [VX - 0.3, 1.05 + T], [VX - 0.3, 1.05], [-3.6, 1.05], [-3.6, 0.2]], mt, { rez: true, dilku: 80 });
	sek(VX - 0.3, VX + 0.3, 1.05, false, 0.29); sek(OX - OR, OX + OR, 1.9, true, 0.225);
	n.rotacni('plast', [[OX + OR, 1.9], [OX + OR, 1.9 + T], [1.3, 1.9 + T], [1.3, 0.2], [1.14, 0.2], [1.14, 1.9]], mt, { rez: true, dilku: 96 });
	const pt = svisle('plast', VX), po = svisle('plast', OX);
	n.rotacni('plast', [[1.02, 0.3], [1.02, 0.39], [2.5, 0.39], [2.5, 0.47], [2.6, 0.47], [2.6, 0.3]], mt, { v: pt, rez: true, dilku: 40 });
	n.rotacni('plast', [[-2.75, OR], [-2.75, OR + 0.17], [-2.65, OR + 0.17], [-2.65, OR + 0.09], [-1.86, OR + 0.09], [-1.86, OR]], mt, { v: po, rez: true, dilku: 48 });

	// ── trysky: stojící věnce mezi koly. Zadní a přední půlka zvlášť ──
	const mn = n.material('trysky', '#4c8fd0', { kov: 0.4, drsnost: 0.42, oboustranny: true });
	for (const [i, x] of TRYSKY.entries()) {
		const r1 = polomer(x) + 0.05, pocet = 22 + 2 * i, g = venec({ x, r0: NABOJ + 0.06, r1, tetiva0: TETIVA, tetiva1: TETIVA, ...LOP_TRYSKA, tloustka: 0.1, pocet, vysky: 3, obrys: 6, posun: 0.5 });
		const naKus = g.idx.length / pocet, casti = [[], []];
		for (let l = 0; l < pocet; l++) casti[l + 0.5 < pocet / 2 ? 1 : 0].push(...g.idx.slice(l * naKus, (l + 1) * naKus)); // první půlka je z > 0
		casti.forEach((idx, p) => { const pouzite = new Map(), pos = [], ix = idx.map((q) => { if (!pouzite.has(q)) { pouzite.set(q, pos.length / 3); pos.push(...g.pos.slice(q * 3, q * 3 + 3)); } return pouzite.get(q); }); n.pridej('trysky', { pos, idx: ix }, mn, { predni: !!p }); });
		n.rotacni('trysky', [[x - 0.15, NABOJ + 0.03], [x - 0.15, NABOJ + 0.09], [x + 0.15, NABOJ + 0.09], [x + 0.15, NABOJ + 0.03]], mn, { rez: true, cela: false, dilku: 64 });
	}

	// ── lopatky a hřídel ──
	const rotor = n.skupina('lopatky'), hrid = n.skupina('hridel'), ml = n.material('lopatky', '#e3bb63', { kov: 0.5, drsnost: 0.36 }), ml2 = n.material('lopatky', '#c79a3c', { kov: 0.5, drsnost: 0.4 }), oznac = n.material('lopatky', '#e8590c', { kov: 0.1, drsnost: 0.5 });
	for (const [i, x] of KOLA.entries()) {
		const r1 = polomer(x) - 0.05, pocet = 26 + 2 * i, k = { x, r0: NABOJ + 0.05, r1, tetiva0: TETIVA, tetiva1: TETIVA * 0.92, ...LOP_KOLO, tloustka: 0.13, vysky: 5, obrys: 6 };
		n.pridej('lopatky', venec({ ...k, pocet }), ml, { v: rotor });
		n.rotacni('lopatky', [[x - 0.17, NABOJ - 0.02], [x - 0.17, NABOJ + 0.08], [x + 0.17, NABOJ + 0.08], [x + 0.17, NABOJ - 0.02]], ml2, { v: rotor, dilku: 64 });
		n.pridej('lopatky', kvadr(x - 0.172, x + 0.172, NABOJ + 0.02, NABOJ + 0.1, -0.05, 0.05), oznac, { v: rotor });
		n.tukaci('lopatky', [[x - 0.16, NABOJ], [x - 0.16, r1], [x + 0.16, r1], [x + 0.16, NABOJ]], { v: rotor });
	}
	const mh = n.material('hridel', '#b9a7ec', { kov: 0.6, drsnost: 0.35 }), mh2 = n.material('hridel', '#9a7fe0', { kov: 0.5, drsnost: 0.4 }), znak = n.material('hridel', '#fff3bf', { kov: 0.1, drsnost: 0.6 });
	n.rotacni('hridel', [[-4.15, 0], [-4.15, 0.17], [-2.78, 0.17], [-2.78, NABOJ], [0.05, NABOJ], [0.3, 0.17], [2.0, 0.17], [2.0, 0]], mh, { v: hrid, dilku: 64 });
	n.rotacni('hridel', [[1.5, 0.15], [1.5, 0.42], [1.72, 0.42], [1.72, 0.15]], mh2, { v: hrid, dilku: 48 });
	for (const u of [0, TAU / 3, (2 * TAU) / 3]) n.pridej('hridel', kvadr(1.49, 1.73, 0.36, 0.44, -0.045, 0.045).rotateX(u), znak, { v: hrid }); // značky, na kterých je vidět otáčení

	// ── generátor ──
	const mg = n.material('generator', '#5f9e6e', { kov: 0.35, drsnost: 0.5 }), mg2 = n.material('generator', '#477a54', { kov: 0.4, drsnost: 0.5 });
	const gen = [[1.95, 0.2], [1.95, 0.75], [2.1, 1.0]]; for (let i = 0; i < 7; i++) { const x = 2.22 + i * 0.24; gen.push([x, 1.0], [x, 1.08], [x + 0.1, 1.08], [x + 0.1, 1.0]); } gen.push([3.95, 1.0], [4.1, 0.75], [4.1, 0], [2.0, 0], [2.0, 0.2]);
	n.rotacni('generator', gen, mg, { dilku: 72 });
	n.pridej('generator', kvadr(2.7, 3.4, 0.95, 1.3, -0.3, 0.3), mg2); // svorkovnice
	for (const x of [2.35, 3.45]) n.pridej('generator', kvadr(x, x + 0.3, -1.9, -0.8, -0.65, 0.65), mg2);

	dopln(kvadr(-4.0, -0.35, -2.75, -1.9, -1.0, 1.0), kamen, zakladT); dopln(kvadr(1.75, 4.3, -2.75, -1.9, -1.0, 1.0), kamen, zakladT);
	for (const x of [-3.5, -1.6]) dopln(kvadr(x, x + 0.3, -1.9, x < -3 ? -1.12 : -1.44, -0.5, -0.1), zelezo, zakladT);
	dopln(kvadr(-4.05, -3.85, -1.9, 0.25, -0.35, -0.17), zelezo, zakladT);

	// ═══ PÁRA A ŠIPKY ═══
	const HORKA = new Color('#f2660c'), POUZITA = new Color('#7c93a8'), b = new Color(), p = new Vector3(), m4 = new Matrix4();
	const efS = new Group(), efT = new Group(); n.efekt(efS); n.efekt(efT);
	const kulicky = (kolik, r, kam) => { const k = new InstancedMesh(new SphereGeometry(r, 10, 8), new MeshBasicMaterial({ color: '#ffffff' }), kolik); k.frustumCulled = false; kam.add(k); return k; };
	// podbarvení prostoru vlevo a vpravo od pístu
	const podklad = [-1, 1].map((strana) => [0, 1].map((cely) => { const m = new Mesh(new CylinderGeometry(0.99, 0.99, 1, 56, 1, true, cely ? 0 : PI / 2, cely ? TAU : PI).rotateZ(PI / 2), new MeshBasicMaterial({ transparent: true, opacity: 0.55, depthWrite: false, side: BackSide })); m.userData.strana = strana; m.renderOrder = 2; efS.add(m); return m; }));
	const parnikS = kulicky(300, 0.05, efS), parnikT = kulicky(420, 0.05, efT);
	const vstup = (e) => (Math.acos(1 - 2 * e) * 180) / PI; // kdy píst uvolní díl e celého objemu
	const RYCH = 0.05, PRED = 74, PO = 92; // rychlost v trubkách na 1°, kolik stupňů před vstupem a po výstupu je kulička vidět
	const castice = Array.from({ length: 300 }, (_, i) => {
		const j = Math.floor(i / 2), r = 0.2 + 0.68 * Math.sqrt((j + 0.5) / 150), u = j * 2.399963;
		return { strana: i % 2 ? 1 : -1, y: r * Math.cos(u), z: r * Math.sin(u), v: (j * 0.7548777) % 1, zac: vstup(0.05 + 0.9 * ((j * 0.5698403) % 1)), dx: ((j * 0.6180340) % 1) * 2 - 1, dy: ((j * 0.4142136) % 1) * 2 - 1, dz: ((j * 0.7320508) % 1) * 2 - 1 };
	});
	// střednice cest páry: přívod (pozpátku od ústí ve válci) a výfuk (od ústí ven); [x od středu válce ve směru strany, y, z, volný poloměr]
	const cesta = (body) => { const d = [0]; for (let i = 1; i < body.length; i++) d.push(d[i - 1] + Math.hypot(body[i][0] - body[i - 1][0], body[i][1] - body[i - 1][1], body[i][2] - body[i - 1][2])); return { d, delka: d.at(-1), na(s, cil) { let i = 1; while (i < d.length - 1 && s > d[i]) i++; const t = Math.min(1, Math.max(0, (s - d[i - 1]) / (d[i] - d[i - 1]))); for (let k = 0; k < 4; k++) cil[k] = body[i - 1][k] + (body[i][k] - body[i - 1][k]) * t; return cil; } }; };
	const kan = [[1.27, 1.0, -0.15, 0.07], [1.27, 1.3, -0.15, 0.07], [0.62, 1.6, -0.15, 0.06], [0.56, SEDLO, -0.15, 0.06]];
	const privody = [-1, 1].map((s) => { const k = kan.map(([x, ...z]) => [s * x, ...z]); return cesta([...k, [s * 0.68, 1.98, -0.15, 0.05], [s * 1.04, 2.04, -0.16, 0.05], [s * 0.93, 2.45, -0.16, 0.14], ...(s > 0 ? [[0, 2.52, -0.16, 0.16]] : []), [-0.8, 2.56, -0.14, 0.13], [-0.8, 3.7, -0.14, 0.13]]); });
	const vyfuky = [-1, 1].map((s) => cesta([...kan.map(([x, ...z]) => [s * x, ...z]), [s * 0.3, 1.95, -0.15, 0.04], [0, 1.9, -0.15, 0.05], [0, 1.7, -0.25, 0.08], [0, 1.7, -0.75, 0.1], [0, 2.0, VZ, 0.1], [0, VRCH, VZ, 0.13], [0, VRCH + 0.55, VZ, 0.2]]));
	const q4 = [0, 0, 0, 0];

	// ── šipky ──
	const sipkaM = (c) => new MeshBasicMaterial({ color: c });
	const tlak = new Group(), oranz = sipkaM('#d9480f'); efS.add(tlak); tlak.name = 'tlak'; // hrot v počátku, míří doprava
	const drik = new Mesh(new CylinderGeometry(0.12, 0.12, 1, 16).rotateZ(PI / 2).translate(-0.5, 0, 0), oranz), hrot = new Mesh(new ConeGeometry(0.29, 0.42, 24).rotateZ(-PI / 2).translate(-0.21, 0, 0), oranz); tlak.add(drik, hrot);
	/** Oblouková šipka po bodech, hrot na konci. */
	const obloukSipka = (body, r, kam) => { const c = new CatmullRomCurve3(body.map((x) => new Vector3(...x))), g = new Group(), m = sipkaM('#495057'); g.add(new Mesh(new TubeGeometry(c, 32, r, 10), m)); const h = new Mesh(new ConeGeometry(r * 3.4, r * 8, 18).translate(0, r * 3, 0), m); h.position.copy(c.getPoint(1)); h.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), c.getTangent(1)); g.add(h); kam.add(g); return g; };
	const toceniS = obloukSipka(Array.from({ length: 9 }, (_, i) => { const u = 1.25 - i * 0.1; return [KX + 2.24 * Math.cos(u), 2.24 * Math.sin(u), -1.7]; }), 0.05, efS);
	const toceniT = obloukSipka(Array.from({ length: 9 }, (_, i) => { const u = -0.35 + i * 0.2; return [1.6, 0.62 * Math.cos(u), 0.62 * Math.sin(u)]; }), 0.045, efT);

	// ── rozložení: rovnoměrný posun vede jádro, tady je jen oprava dráhy (na obou koncích nulová), aby díly neprojely skrz sebe ──
	const slozeno = (s) => s.rozlozeni < 0.02, kde = Object.fromEntries(popis.dily.map((d) => [d.id, { g: n.skupina(d.id).parent, cil: d.rozlozeni }]));
	/** Plášť a trysky se nejdřív rozevřou na přední a zadní půlku a na svém místě se zase zavřou. */
	const pulkyDilu = (id) => { const v = []; kde[id].g.traverse((o) => { if (!o.isMesh) return; o.geometry.computeBoundingBox(); const { min, max } = o.geometry.boundingBox; v.push([o, max.z > 0.02 && min.z > -0.02 ? 1 : -1]); }); return v; };
	const rozevri = { plast: pulkyDilu('plast'), trysky: pulkyDilu('trysky') };
	let minuleT = 0;
	function rozloz(t) {
		const u = (a, b) => hladce((t - a) / (b - a)), draha = (id, x, y = x, z = 0) => { const { g, cil } = kde[id]; g.position.set(cil[0] * x, cil[1] * y, z); };
		draha('privod', 0, u(0, 1)); // nejdřív se zvedne komora, teprve pak z ní vyjede šoupátko
		draha('soupatko', u(0.45, 1));
		draha('klika', u(0.25, 1), 0, 1.9 * u(0, 0.25) * (1 - u(0.66, 0.95))); // hřídel se vysune dopředu ze setrvačníku
		draha('setrvacnik', u(0.25, 1));
		draha('plast', u(0.1, 0.9)); draha('trysky', u(0.5, 0.95)); draha('lopatky', u(0.5, 1)); draha('hridel', u(0.4, 1));
		if (t === minuleT) return;
		minuleT = t;
		for (const [id, z] of [['plast', 2.1 * u(0, 0.18) * (1 - u(0.8, 1))], ['trysky', 1.8 * u(0.25, 0.45) * (1 - u(0.9, 1))]]) for (const [o, strana] of rozevri[id]) o.position.z = strana * z;
	}
	/** Podstavec není díl: při rozkládání zmizí. */
	const podstavec = (t) => { for (const m of [kamen, zelezo]) { m.transparent = t > 0; m.opacity = Math.max(0, 1 - t * 6); } return t * 6 < 1; };

	// ── popisky v obraze ──
	const stroj = (s) => s.varianta === 'stroj', turb = (s) => !stroj(s), jdePara = (s) => s.proud && slozeno(s), klidne = (s) => s.rychlost < 2 || s.vykon === 0;
	n.popisek('pára z kotle', [CX - 1.15, 4.2, 0], '#b03a06', (s) => stroj(s) && jdePara(s) && zepredu());
	n.popisek('použitá pára', [CX + 2.0, 4.2, 0], '#44586a', (s) => stroj(s) && jdePara(s) && zepredu());
	const jede = (s) => s.vykon > 0 || (s.krok >= 0 && s.proud && (s.omezeny || !!popis.kroky[s.krok].faze)), // po Zastavit šipky zmizí, ve stojícím kroku ukazují směr
		 tlaci = (s, k) => { const a = s.faze * 360; return stroj(s) && jdePara(s) && klidne(s) && jede(s) && (k < 0 ? a > 14 && a < 166 : a > 194 && a < 346); };
	n.popisek('pára tlačí doprava', [CX, -1.6, 0.8], '#b03a06', (s) => tlaci(s, -1));
	n.popisek('pára tlačí doleva', [CX, -1.6, 0.8], '#b03a06', (s) => tlaci(s, 1));
	n.popisek('horká pára', [VX + 1.25, 2.55, 0], '#b03a06', (s) => turb(s) && jdePara(s) && zepredu());
	n.popisek('použitá pára', [OX, -2.95, 0.5], '#44586a', (s) => turb(s) && jdePara(s) && zepredu());

	// ── dráha páry turbínou ──
	const D1 = 1.5, D2 = 2.9, D3 = D2 + 2.95, D4 = D3 + 1.9, DELKA = D4 + 1.1; // trubka, rozvod kolem osy, mezi lopatkami, sběr dolů, výstup
	const parT = Array.from({ length: 420 }, (_, i) => ({ s: (i / 420) * DELKA, fi: ((i * 2.399963) % TAU) - PI, w: (i * 0.7548777) % 1, x: Math.cos(i * 1.7) * Math.sqrt((i * 0.37) % 1), z: Math.sin(i * 1.7) * Math.sqrt((i * 0.37) % 1) }));
	const POD = 1.45; // odkud se pára po obvodu sbírá dolů
	function vTurbine(q, posun, cil) {
		const s = (((q.s + posun) % DELKA) + DELKA) % DELKA, naR = (x) => NABOJ + 0.12 + q.w * (polomer(x) - NABOJ - 0.22);
		const kolem = (x, r, u) => cil.set(x, r * Math.cos(u), r * Math.sin(u));
		if (s < D1) cil.set(VX + 0.22 * q.x, 2.5 - s, 0.22 * q.z);
		else if (s < D2) { const t = (s - D1) / (D2 - D1), e = hladce(t); kolem(VX + 0.22 * q.x * (1 - e) + 0.35 * e, 1.0 + (naR(-2.85) - 1.0) * e, q.fi * e + (0.22 * q.z) * (1 - e)); }
		else {
			const konecny = q.fi + stoceni(0.1), x = Math.min(0.1, -2.85 + (s - D2)); // 0.92 osové rychlosti drží mechanika.js
			if (s < D3) kolem(x, naR(x), q.fi + stoceni(x));
			else {
				const cile = PI * (2 * Math.round((konecny - PI) / TAU) + 1), t = Math.min(1, (s - D3) / (D4 - D3)), e = hladce(t);
				if (s < D4) kolem(0.1 + (OX - 0.1 + 0.3 * q.x) * e, naR(0.1) + (POD - naR(0.1)) * e, konecny + (cile - konecny + 0.2 * q.z) * e);
				else { const y0 = -POD * Math.cos(0.2 * q.z), z0 = -POD * Math.sin(0.2 * q.z); cil.set(OX + 0.3 * q.x, y0 - (s - D4) * 1.35, z0); }
			}
		}
		return { k: hladce((s - D2 + 0.3) / (D3 - D2 + 0.3)), vel: Math.min(1, s * 6, (DELKA - s) * 6) };
	}

	toceniS.name = toceniT.name = 'toceni'; parnikS.name = parnikT.name = 'para';

	return function obnov(s) {
		const a = s.faze * 360, jeStroj = stroj(s);
		rozloz(s.rozlozeni);
		const stoji = podstavec(s.rozlozeni), para = jdePara(s);
		zakladS.visible = jeStroj && stoji; zakladT.visible = !jeStroj && stoji;
		efS.visible = jeStroj; efT.visible = !jeStroj;
		// mechanika stroje
		const [kx, ky] = cepKliky(a), ox = cepOjnice(a), px = pist(a), v = soupatko(a), [ex, ey] = stredVystredniku(a);
		klika.rotation.z = kolo.rotation.z = (-a * PI) / 180;
		ojnice.position.set(kx, ky, 0); ojnice.rotation.z = Math.atan2(ky, kx - ox);
		pistG.position.x = px;
		sou.position.set(CX + v, SEDLO, 0);
		vyst.position.set(ex, ey, 0); vyst.rotation.z = Math.atan2(CEP_Y - ey, CEP_X + v - ex);
		// turbína
		const ot = s.uhel * PREVOD; rotor.rotation.x = hrid.rotation.x = ot;

		if (jeStroj) {
			for (const [i, strana] of [-1, 1].entries()) {
				const c = strana < 0 ? a : (a + 180) % 360, [x0, x1] = strana < 0 ? [CX - PUL, px - PIST] : [px + PIST, CX + PUL];
				const horka = c < 180 ? hladce(c / 14) : 1 - hladce((c - 180) / 14);
				podklad[i].forEach((o, j) => { o.visible = para && !!j !== s.rez; o.position.x = (x0 + x1) / 2; o.scale.x = Math.max(0.01, x1 - x0); o.material.color.set('#c3d0db').lerp(b.set('#ffb27a'), horka); });
			}
			parnikS.visible = para;
			if (para) {
				castice.forEach((q, i) => {
					const c = strana0(q, a), d = ((((c - q.zac + PRED) % 360) + 360) % 360) - PRED, si = q.strana < 0 ? 0 : 1;
					let vel = 1, ven = 0;
					const [x0, x1] = q.strana < 0 ? [CX - PUL + 0.07, px - PIST - 0.07] : [CX + PUL - 0.07, px + PIST + 0.07]; // od dna válce k pístu
					const mx = x0 + (x1 - x0) * q.v;
					const naCeste = (ces, ss) => { ces.na(ss, q4); p.set(CX + q4[0] + q4[3] * q.dx, q4[1] + q4[3] * q.dy, q4[2] + 0.13 * q.dz); };
					if (d < 0) { naCeste(privody[si], -d * RYCH); vel = hladce((privody[si].delka + d * RYCH) / 0.2 + 1) * hladce((d + PRED) / 5); }
					else if (d < 180) {
						const e = hladce(d / 38) * (1 - hladce((d - 146) / 34)), uy = 0.93;
						const ux = CX + q.strana * 1.27;
						p.set(ux + (mx - ux) * e, uy + (q.y - uy) * e, -0.15 + (q.z + 0.15) * e);
						// blízko ústí nesmí kulička do pístu
						p.x = q.strana < 0 ? Math.min(p.x, Math.max(x0, px - PIST - 0.06)) : Math.max(p.x, Math.min(x0, px + PIST + 0.06));
						ven = c >= 180 ? hladce((c - 180) / 20) : 0;
					} else { ven = 1; naCeste(vyfuky[si], (d - 180) * RYCH); vel = 1 - hladce((d - 180 - PO + 10) / 10); }
					if (s.rez && p.z > 0) p.z = -p.z;
					parnikS.setMatrixAt(i, m4.makeScale(vel, vel, vel).setPosition(p));
					parnikS.setColorAt(i, b.copy(HORKA).lerp(POUZITA, ven));
				});
				parnikS.instanceMatrix.needsUpdate = true; parnikS.instanceColor.needsUpdate = true;
			}
			// velká šipka: kam pára právě tlačí píst; hrot se opírá o píst
			const doprava = a < 180, c = doprava ? a : a - 180, volno = 2 * PUL - 2 * PIST - Math.abs((doprava ? CX + PUL - PIST : CX - PUL + PIST) - px) - 0.12, delka = Math.min(1.15, volno);
			tlak.visible = para && jede(s) && klidne(s) && c > 14 && c < 166 && delka > 0.2;
			if (tlak.visible) { const k = Math.min(1, delka / 0.75); tlak.position.set(px + (doprava ? -1 : 1) * (PIST + 0.03), -0.45, 0.05); tlak.rotation.y = doprava ? 0 : PI; hrot.scale.setScalar(k); drik.scale.set(Math.max(0.02, delka - 0.36 * k), k, k); drik.position.x = -0.36 * k; }
		} else {
			parnikT.visible = para;
			if (para) {
				parT.forEach((q, i) => { const { k, vel } = vTurbine(q, ot * OSOVA, p); parnikT.setMatrixAt(i, m4.makeScale(vel, vel, vel).setPosition(p)); parnikT.setColorAt(i, b.copy(HORKA).lerp(POUZITA, k)); });
				parnikT.instanceMatrix.needsUpdate = true; parnikT.instanceColor.needsUpdate = true;
			}
		}
		toceniS.visible = toceniT.visible = slozeno(s) && jede(s) && klidne(s);
	};
}
const strana0 = (q, a) => (q.strana < 0 ? a : (a + 180) % 360);

export const model = {
	...popis, rychlost: 0.4, otacekNaCyklus: 1, postav,
	pripoj({ scena }) {
		ovl = scena.ovl;
		// bez páry se nic netočí: vypnutá pára nechá stroj i turbínu doběhnout, Spustit a kroky ji samy zapnou
		const s = scena.stav, { chod, proud, krok } = scena, sParou = () => { ceka = null; if (!s.proud) proud(true); };
		scena.chod = (b) => { if (b) sParou(); chod(b); };
		scena.krok = (i) => { sParou(); krok(i); };
		scena.proud = (b) => {
			const k = scena.krokTed(s.krok), co = ceka;
			proud(b);
			if (b) {
				ceka = null;
				if (co === 'chod') chod(true); else if (co === 'krok' && k?.faze) krok(s.krok);
			} else if (s.bezi) { ceka = 'chod'; chod(false); }
			else if (!s.vykon) {
				const jel = k?.faze && !s.omezeny && Math.abs(s.faze - k.stoj) > 0.001; // krok ještě nedojel na své místo
				chod(false);
				if (jel) { ceka = 'krok'; s.vykon = Math.min(1, (k.stoj - k.faze[0]) / k.trvani / (model.rychlost * s.rychlost)); } // doběh z rychlosti kroku
			}
		};
	},
};
