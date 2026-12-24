// Rozvodná síť: stavba 3D dílů a kreslení. Trasu vodičů určuje trasa.js, čísla fyzika.js.
import { InstancedMesh, Mesh, Group, BoxGeometry, CylinderGeometry, ConeGeometry, TorusGeometry, SphereGeometry, TubeGeometry, CatmullRomCurve3, BufferGeometry, Float32BufferAttribute, MeshBasicMaterial, MeshStandardMaterial, Matrix4, Quaternion, Vector3, Sphere, Color } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as F from './fyzika.js';
import * as T from './trasa.js';
import { popis } from './popis.js';

const NAHORU = new Vector3(0, 1, 0), SEDA = new Color('#ccd2d8');
const v3 = (p) => new Vector3(...p);

// ── tvary ──
const box = (x0, x1, y0, y1, z0, z1) => new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
/** Tyč mezi dvěma body. */
const tyc = (a, b, r, n = 6) => { const p = v3(a), q = v3(b), s = q.clone().sub(p); return new CylinderGeometry(r, r, s.length(), n).applyQuaternion(new Quaternion().setFromUnitVectors(NAHORU, s.clone().normalize())).translate(...p.add(q).multiplyScalar(0.5).toArray()); };
/** Svislý válec se středem dna v bodě p. */
const valec = (p, r, h, r2 = r, n = 16) => new CylinderGeometry(r2, r, h, n).translate(p[0], p[1] + h / 2, p[2]);
const drat = (body, r) => new TubeGeometry(new CatmullRomCurve3(body.map(v3), false, 'centripetal'), body.length * 2, r, 6);
/** Plochy (seznamy bodů proti směru hodin při pohledu zvenku) → tvar s ostrými hranami. */
function zPloch(plochy) {
	const pos = [];
	for (const p of plochy) for (let i = 1; i < p.length - 1; i++) pos.push(...p[0], ...p[i], ...p[i + 1]);
	const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
/** Šikmá deska střechy od okapu [y0, z0] k hřebeni [y1, z1]. */
const strecha = (x0, x1, y0, z0, y1, z1, t = 0.06) => { const d = Math.hypot(y1 - y0, z1 - z0), a = Math.atan2(y1 - y0, z0 - z1); return new BoxGeometry(x1 - x0, t, d).rotateX(a).translate((x0 + x1) / 2, (y0 + y1) / 2 + t / 2, (z0 + z1) / 2); };
const stit = (x, y0, y1, z0, z1, t) => { const m = (z0 + z1) / 2, A = [x, y0, z1], B = [x, y0, z0], H = [x, y1, m], A2 = [x + t, y0, z1], B2 = [x + t, y0, z0], H2 = [x + t, y1, m]; return zPloch([[A, H, B], [A2, B2, H2], [A, A2, H2, H], [B, H, H2, B2]]); };

let ted = null; // živý stav jádra: podle něj se řídí záběr a pohled

function postav(n) {
	const materialy = [], MATNY = { kov: 0, drsnost: 0.8 }, KOV = { kov: 0.45, drsnost: 0.5 };
	const kusy = new Map(); // tvary jednoho dílu a jedné barvy se slijí do jednoho
	const pridej = (id, barva, tvar, jak = MATNY) => { const klic = id + barva; if (!kusy.has(klic)) kusy.set(klic, { id, barva, jak, tvary: [] }); for (const t of [tvar].flat()) { const g = t.index ? t.toNonIndexed() : t; g.deleteAttribute('uv'); kusy.get(klic).tvary.push(g); } };
	const OCEL = '#8a939c', IZOL = '#a5532a', DRAT = '#4a5259', BETON = '#c4c0b4';

	// ── společné stavební kusy ──
	/** Výstražná značka: žlutý trojúhelník s bleskem, líc k +z. */
	const znacka = (id, x, y, z, m = 1) => {
		const a = 0.17 * m, tr = (r, zz) => zPloch([[[x - r, y - r * 0.58, zz], [x + r, y - r * 0.58, zz], [x, y + r * 1.15, zz]]]);
		pridej(id, '#1f1e1b', [tr(a, z), zPloch([[[x + a, y - a * 0.58, z - 0.004], [x - a, y - a * 0.58, z - 0.004], [x, y + a * 1.15, z - 0.004]]])]); pridej(id, '#ffd43b', tr(a * 0.8, z + 0.006));
		const b = (px, py) => [x + px * a, y + py * a, z + 0.012];
		pridej(id, '#1f1e1b', zPloch([[b(0.1, 0.62), b(-0.22, 0.08), b(0.02, 0.08)], [b(-0.02, 0.18), b(0.22, 0.18), b(-0.1, -0.38)]]));
	};
	const izolator = (id, p, h, r = 0.05) => { for (let i = 0; i < 4; i++) pridej(id, IZOL, valec([p[0], p[1] + (h * i) / 4, p[2]], r, (h / 4) * 0.55, r * 0.55, 10)); pridej(id, IZOL, valec(p, r * 0.4, h, r * 0.4, 8)); };
	/** Příhradový stožár s okénkem pro prostřední vodič. */
	const stozar = (id, s) => {
		const m = s.m, [rx, rz] = s.rada, S = T.STOZAR, P = (a, y, b) => [s.x + (rx * a + rz * b) * m, y * m, s.z + (rz * a - rx * b) * m]; // a = napříč vedením, b = podél
		const t = [], w = (y) => 0.36 + (0.1 - 0.36) * (y / S.pas), r = 0.028 * Math.max(m, 0.8), rohy = [[-1, -1], [1, -1], [1, 1], [-1, 1]], hl = [0, 0.75, 1.35, 1.85, S.pas];
		const roh = (i, y) => P(rohy[i % 4][0] * w(y), y, rohy[i % 4][1] * w(y));
		for (let i = 0; i < 4; i++) { t.push(tyc(roh(i, 0), roh(i, S.pas), r * 1.25)); for (let j = 1; j < hl.length; j++) { t.push(tyc(roh(i, hl[j - 1]), roh(i + 1, hl[j]), r * 0.75), tyc(roh(i + 1, hl[j - 1]), roh(i, hl[j]), r * 0.75), tyc(roh(i, hl[j]), roh(i + 1, hl[j]), r * 0.75)); } }
		const kr = S.roztec + 0.14, vid = 0.52;
		for (const z of [-1, 1]) for (const b of [-0.1, 0.1]) { t.push(tyc(P(z * 0.1, S.pas, b), P(z * vid, S.vrch, b), r)); t.push(tyc(P(z * vid, S.vrch, b), P(z * kr, S.vrch, 0), r * 0.9), tyc(P(z * vid, S.vrch + 0.2, 0), P(z * vid, S.vrch, b), r * 0.8)); }
		for (const b of [-0.1, 0.1]) t.push(tyc(P(-vid, S.vrch, b), P(vid, S.vrch, b), r)); // břevno
		t.push(tyc(P(-kr, S.vrch, 0), P(-vid, S.vrch + 0.2, 0), r * 0.8), tyc(P(kr, S.vrch, 0), P(vid, S.vrch + 0.2, 0), r * 0.8), tyc(P(-vid, S.vrch + 0.2, 0), P(vid, S.vrch + 0.2, 0), r * 0.8));
		pridej(id, OCEL, t, KOV);
		for (let k = 0; k < 3; k++) { const p = T.naStozaru(s, k); izolator(id, p, (S.vrch - S.zaves) * m, 0.055 * m); }
		pridej(id, BETON, rohy.map(([a, b]) => { const p = P(a * 0.36, 0, b * 0.36); return box(p[0] - 0.11, p[0] + 0.11, 0, 0.09, p[2] - 0.11, p[2] + 0.11); }));
	};
	/** Sloup místního vedení: vodiče stojí na izolátorech nad břevnem. */
	const sloup = (id, s) => {
		const vr = T.SLOUP.zaves * s.m, h = vr - 0.2 * s.m, r = (T.SLOUP.roztec + 0.08) * s.m, [a, b] = s.rada;
		pridej(id, '#a08c74', valec([s.x, 0, s.z], 0.075 * s.m, h, 0.055 * s.m, 12)); pridej(id, OCEL, box(s.x - (a ? r : 0.045), s.x + (a ? r : 0.045), h - 0.07, h, s.z - (b ? r : 0.045), s.z + (b ? r : 0.045)), KOV);
		for (let k = 0; k < 3; k++) { const p = T.naSloupu(s, k); izolator(id, [p[0], h, p[2]], vr - h, 0.045 * s.m); }
	};
	const vodice = (id, usek, r = 0.02) => pridej(id, DRAT, [0, 1, 2].map((k) => drat(T.pruves(usek(k)), r)), KOV);
	/** Velký transformátor: nádoba s chladicími žebry, nahoře vodorovný válec a průchodky s izolátory. */
	const transformator = (id, barva) => {
		const t = T.TRAFA[id], m = t.m, kusyT = [], u = Math.atan2(-t.osa[1], t.osa[0]), na = (g) => g.rotateY(u).translate(t.x, 0, t.z);
		kusyT.push(na(box(-0.5 * m, 0.5 * m, 0.14, 0.95 * m, -0.62 * m, 0.62 * m)));
		for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const x = (-0.42 + i * 0.12) * m; kusyT.push(na(box(x - 0.022, x + 0.022, 0.24, 0.86 * m, s > 0 ? 0.62 * m : -0.78 * m, s > 0 ? 0.78 * m : -0.62 * m))); }
		pridej(id, barva, kusyT, { kov: 0.15, drsnost: 0.55 });
		pridej(id, '#5c6670', [na(box(-0.56 * m, 0.56 * m, 0.95 * m, 1.0 * m, -0.68 * m, 0.68 * m)), na(new CylinderGeometry(0.12 * m, 0.12 * m, 0.9 * m, 18).rotateX(Math.PI / 2).translate(0, 1.2 * m, 0)), ...[-0.3, 0.3].map((z) => na(box(-0.03, 0.03, 0.98 * m, 1.12 * m, z * m - 0.03, z * m + 0.03)))], KOV);
		for (const s of ['vstup', 'vystup']) for (let k = 0; k < 3; k++) { const p = T.pruchodka(id, s, k); izolator(id, [p[0], 1.0 * m, p[2]], p[1] - 1.0 * m, 0.07 * m); }
		pridej(id, BETON, na(box(-0.75 * m, 0.75 * m, 0, 0.14, -0.9 * m, 0.9 * m)));
	};
	const portal = (id, p) => { const r = p.roztec + 0.22, h = p.y + 0.2, [a, b] = p.rada.map(Math.abs), kon = [-1, 1].map((s) => [p.x + a * r * s, 0, p.z + b * r * s]);
		pridej(id, OCEL, [...kon.map((q) => valec(q, 0.05, h, 0.04, 8)), tyc([kon[0][0], h, kon[0][2]], [kon[1][0], h, kon[1][2]], 0.045, 8)], KOV); for (let k = 0; k < 3; k++) izolator(id, T.naPortalu(p, k), 0.2, 0.045); };
	/** Oplocený prostor se štěrkem; mezery v plotu nejsou. */
	const areal = (id, x0, x1, z0, z1, h = 0.5) => {
		pridej(id, '#d5cfc0', box(x0, x1, 0, 0.025, z0, z1)); const t = [];
		for (const [a, b] of [[[x0, z0], [x1, z0]], [[x1, z0], [x1, z1]], [[x1, z1], [x0, z1]], [[x0, z1], [x0, z0]]]) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), N = Math.round(L / 0.13), q = (i, y) => [a[0] + ((b[0] - a[0]) * i) / N, y, a[1] + ((b[1] - a[1]) * i) / N];
			for (let i = 0; i < N; i++) t.push(tyc(q(i, 0), q(i, h), i % 5 ? 0.008 : 0.024, 4)); for (const y of [0.08, h - 0.02]) t.push(tyc(q(0, y), q(N, y), 0.014, 4)); }
		pridej(id, '#5f7f68', t); znacka(id, x0 + 0.6, 0.3, z1 + 0.03, 1);
	};

	// ── elektrárna: vpředu otevřená hala s alternátorem ──
	{
		const E = 'elektrarna', [x0, x1, z0, z1, h] = [-7.35, -5.2, -3.9, -2.55, 1.6];
		pridej(E, '#e8a87c', [box(x0, x1, 0, h, z0, z0 + 0.08), box(x0, x0 + 0.08, 0, h, z0, z1), box(x1 - 0.08, x1, 0, h, z0, z1)]); pridej(E, '#8c5a3c', box(x0 - 0.05, x1 + 0.05, h, h + 0.07, z0 - 0.05, z1 - 0.62)); pridej(E, '#c9c2b2', box(x0, x1, 0, 0.05, z0, z1 + 0.05));
		pridej(E, '#c98760', valec([-6.9, 0, -4.25], 0.24, 2.7, 0.17, 24)); pridej(E, '#ffffff', valec([-6.9, 2.3, -4.25], 0.187, 0.16, 0.184, 24));
	}
	const AX = -6.2, AY = 0.78, AZ = -2.85, rotor = n.skupina('elektrarna'); rotor.position.set(AX, AY, AZ);
	pridej('elektrarna', '#6c7680', [new TorusGeometry(0.6, 0.085, 12, 48).translate(AX, AY, AZ), box(AX - 0.55, AX + 0.55, 0.05, 0.16, AZ - 0.25, AZ + 0.25), box(AX - 0.4, AX - 0.25, 0.1, 0.42, AZ - 0.08, AZ + 0.08), box(AX + 0.25, AX + 0.4, 0.1, 0.42, AZ - 0.08, AZ + 0.08)], KOV);
	for (let i = 0; i < 3; i++) for (let j = -1; j <= 1; j++) pridej('elektrarna', '#d9730d', new TorusGeometry(0.15, 0.036, 8, 20).rotateY(Math.PI / 2).translate(0.55 * 0 + j * 0.075, 0.6, 0).rotateZ((-i * 2 * Math.PI) / 3).translate(AX, AY, AZ)); // tři cívky po třetině kruhu
	const pul = (barva, s) => { const m = n.material('elektrarna', barva, { kov: 0.1, drsnost: 0.5 }); materialy.push(['elektrarna', m]); n.pridej('elektrarna', new BoxGeometry(0.17, 0.38, 0.16).translate(0, 0.19 * s, 0), m, { v: rotor }); };
	pul('#e03131', 1); pul('#1971c2', -1);
	vodice('elektrarna', T.VODICE.trafo, 0.022);

	// ── cesta: transformátory, vedení, rozvodny ──
	transformator('trafo', '#f3a63b'); vodice('dalkove', T.VODICE.dalkove, 0.024); T.VELKE.forEach((s) => stozar('dalkove', s));
	areal('rozvodna', 4.95, 7.75, -4.25, -1.7); transformator('rozvodna', '#6fb4ee'); T.PORTALY.rozvodna.forEach((p) => portal('rozvodna', p)); vodice('rozvodna', T.VODICE.rozvodna); vodice('rozvodna', T.VODICE.rozvodnaVen);
	vodice('stredni', T.VODICE.stredni); T.STREDNI.forEach((s) => stozar('stredni', s));
	areal('stanice', 4.95, 7.75, 0.8, 3.45); transformator('stanice', '#5fcfdf'); T.PORTALY.stanice.forEach((p) => portal('stanice', p)); vodice('stanice', T.VODICE.stanice); vodice('stanice', T.VODICE.staniceVen);
	vodice('mistni', T.VODICE.mistni); T.SLOUPY.slice(0, 2).forEach((s) => sloup('mistni', s));
	// druhá větev: kabel pod zemí, je vidět v otevřeném výkopu
	pridej('stanice', '#1f1e1b', drat(T.KABELY.vZemi, 0.05)); pridej('stanice', '#7a5c3e', [box(6.55, 7.05, -0.16, -0.12, 3.47, 4.35), box(6.53, 6.56, -0.16, 0.005, 3.47, 4.35), box(7.04, 7.07, -0.16, 0.005, 3.47, 4.35)]);

	// ── transformátor na sloupu ──
	{
		const id = 'trafosloup', q = T.TRAFO_SLOUP, s = T.SLOUPY[2]; sloup(id, s); vodice(id, T.VODICE.naSloupu, 0.016);
		pridej(id, OCEL, [box(q.x, q.x + 0.55, q.y - 0.05, q.y, q.z - 0.28, q.z + 0.28), tyc([q.x, q.y - 0.4, q.z], [q.x + 0.42, q.y - 0.04, q.z], 0.025)], KOV);
		pridej(id, '#57bd6c', [box(q.x + 0.1, q.x + 0.5, q.y, q.y + 0.34, q.z - 0.3, q.z + 0.3), ...[-1, 1].flatMap((z) => [0, 1, 2, 3].map((i) => box(q.x + 0.15 + i * 0.09, q.x + 0.18 + i * 0.09, q.y + 0.04, q.y + 0.3, q.z + z * 0.34 - 0.05, q.z + z * 0.34 + 0.05)))], { kov: 0.15, drsnost: 0.55 });
		for (let k = 0; k < 3; k++) { const p = T.naTrafuSloupu(k); izolator(id, [p[0], q.y + 0.34, p[2]], q.vrch - q.y - 0.34, 0.035); }
		pridej(id, '#1f1e1b', tyc([q.x + 0.12, q.y + 0.2, q.z], T.KABELY.dum[0], 0.03)); znacka(id, q.x, 0.62, q.z + 0.09, 0.8);
	}

	// ── domy: přední stěna prvního domu chybí ──
	const D = T.DUM, x0 = D.x - D.sirka / 2, x1 = D.x + D.sirka / 2, z0 = D.z - D.hloubka / 2, z1 = D.z + D.hloubka / 2, STENA = z1 - 0.5;
	pridej('dum', '#ffe3b8', [box(x0, x1, 0, D.okap, z0, z0 + 0.07), box(x0, x0 + 0.08, 0, D.okap, z0, z1), box(x1 - 0.08, x1, 0, D.okap, z0, z1), stit(x0, D.okap, D.hreben, z0, z1, 0.08), stit(x1 - 0.08, D.okap, D.hreben, z0, z1, 0.08)]);
	pridej('dum', '#f4ead6', box(x0 + 0.08, x1 - 0.08, 0.05, D.okap, STENA - 0.05, STENA)); pridej('dum', '#b98c5e', box(x0, x1, 0, 0.05, z0, z1 + 0.02));
	pridej('dum', '#c0503a', [strecha(x0 - 0.08, x1 + 0.08, D.okap - 0.06, z1 + 0.1, D.hreben, D.z - 0.02), strecha(x0 - 0.08, x1 + 0.08, D.okap - 0.06, z0 - 0.1, D.hreben, D.z + 0.02)]);
	for (const d of T.DOMKY) { const [a, b, c, e] = [d.x - d.sirka / 2, d.x + d.sirka / 2, d.z - d.hloubka / 2, d.z + d.hloubka / 2];
		pridej('dum', '#f5dcc0', [box(a, b, 0, d.okap, c, e), stit(a, d.okap, d.hreben, c, e, 0.05), stit(b - 0.05, d.okap, d.hreben, c, e, 0.05)]); pridej('dum', '#c0503a', [strecha(a - 0.08, b + 0.08, d.okap - 0.05, e + 0.1, d.hreben, d.z - 0.02), strecha(a - 0.08, b + 0.08, d.okap - 0.05, c - 0.1, d.hreben, d.z + 0.02)]);
		pridej('dum', '#6b4a32', box(d.x - 0.12, d.x + 0.12, 0, 0.5, e, e + 0.02)); pridej('dum', '#74a9cf', [box(a + 0.18, a + 0.42, 0.32, 0.58, e, e + 0.02), box(b - 0.42, b - 0.18, 0.32, 0.58, e, e + 0.02)]); }
	pridej('dum', OCEL, [[x1 - 0.12, D.z], [x0 + 0.12, D.z]].map(([x, z]) => valec([x, D.hreben - 0.1, z], 0.03, 0.24, 0.03, 8)), KOV);
	pridej('dum', '#1f1e1b', [drat(T.pruves(T.KABELY.dum), 0.03), ...T.KABELY.domky.map((k) => drat(T.pruves(k), 0.026))]);
	// svítidlo v pokoji
	const LX = D.x + 0.62, LZ = STENA + 0.24; pridej('dum', '#3a3f45', [tyc([LX, D.okap, LZ], [LX, 1.02, LZ], 0.012), new ConeGeometry(0.2, 0.17, 24, 1, true).translate(LX, 0.98, LZ)]); pridej('dum', '#eef1f3', new SphereGeometry(0.085, 20, 14).translate(LX, 0.87, LZ));
	const zar = [[0.1, 0.95], [0.19, 0.4], [0.32, 0.16]].map(([r, sila]) => { const o = n.efekt(new Mesh(new SphereGeometry(r, 24, 16), new MeshBasicMaterial({ color: '#ffd43b', transparent: true, depthWrite: false }))); o.position.set(LX, 0.87, LZ); o.name = 'svetlo'; return { o, sila }; });
	// zásuvka, hodně zvětšená: vlevo fázový vodič, vpravo nulovací, nahoře ochranný kolík
	const ZX = D.x - 0.42, ZY = 0.62, zf = STENA;
	pridej('zasuvka', '#fbfbfa', box(ZX - 0.37, ZX + 0.37, ZY - 0.37, ZY + 0.37, zf, zf + 0.05)); pridej('zasuvka', '#cfd4d9', new TorusGeometry(0.28, 0.025, 10, 48).translate(ZX, ZY, zf + 0.055)); pridej('zasuvka', '#e6e9ec', new CylinderGeometry(0.27, 0.27, 0.01, 48).rotateX(Math.PI / 2).translate(ZX, ZY, zf + 0.053));
	pridej('zasuvka', '#1f1e1b', [-1, 1].map((s) => new CylinderGeometry(0.043, 0.043, 0.01, 24).rotateX(Math.PI / 2).translate(ZX + s * 0.105, ZY, zf + 0.06))); pridej('zasuvka', '#b08d3c', new CylinderGeometry(0.03, 0.03, 0.12, 16).rotateX(Math.PI / 2).translate(ZX, ZY + 0.17, zf + 0.11), { kov: 0.8, drsnost: 0.3 });

	// ── srovnání: dvě vedení se stejným výkonem a odporem ──
	const S = T.SROVNANI;
	S.velkeX.forEach((x) => stozar('vedeniV', { x, z: S.velkeZ, m: 0.95, rada: [0, 1] })); vodice('vedeniV', (k) => T.vodicSrovnani(true, k), 0.022);
	S.maleX.forEach((x) => sloup('vedeniN', { x, z: S.maleZ, m: S.mMale, rada: [0, 1] })); vodice('vedeniN', (k) => T.vodicSrovnani(false, k), 0.022);
	for (const z of [S.velkeZ, S.maleZ]) pridej('ztraty', '#c9c2b2', box(S.sloupekX(z) - 0.42, S.sloupekX(z) + 0.42, 0, 0.1, z - 0.42, z + 0.42));

	// slití tvarů: jeden tvar na díl a barvu
	for (const { id, barva, jak, tvary } of kusy.values()) { const m = n.material(id, barva, jak); materialy.push([id, m]); n.pridej(id, mergeGeometries(tvary), m); }
	const cervena = n.material('ztraty', '#e03131', { kov: 0, drsnost: 0.6 }); materialy.push(['ztraty', cervena]);
	const sloupky = [[S.velkeZ, F.NAPETI.dalkove], [S.maleZ, F.NAPETI.mistni]].map(([z, U]) => { const o = n.pridej('ztraty', new CylinderGeometry(0.3, 0.3, 1, 32).translate(0, 0.5, 0), cervena); o.position.set(S.sloupekX(z), 0.1, z); o.name = 'sloupek-' + U; return { o, vyska: F.sloupek(U) }; });

	// klepnutí mezi dráty vybere vedení
	for (const [id, a] of [['dalkove', [-3.2, 5, 2.3, 3.4, -4, -2]], ['stredni', [5.7, 6.9, 1.4, 2.2, -1.7, 0.8]], ['mistni', [0.7, 4.9, 1.4, 1.9, 1.7, 2.5]], ['vedeniV', [-5.1, 5.1, 2.3, 3.2, -2.6, -0.8]], ['vedeniN', [-5.1, 5.1, 1.9, 2.4, 1.4, 2.4]]]) n.tukaci(id, box(...a));

	// ── krajina (nejde vybrat) ──
	const krajina = {};
	for (const [v, x0, x1, z0, z1, stromy] of [['cesta', -8, 8.2, -4.8, 4.35, [[-3.4, 0.2], [-1.2, -0.4], [0.7, 0.3], [2.6, -0.5], [4, 0.6], [-7.2, 1], [2.9, 3.9], [-0.6, 3.9], [-6.9, -0.9]]], ['srovnani', -5.6, 7.8, -3, 3.1, [[-4.6, 0.3], [-1.7, 0], [1.9, 0.2], [4.3, -0.1]]]]) {
		const g = new Group(), mm = (b) => new MeshStandardMaterial({ color: b, roughness: 0.95 }); g.name = 'krajina-' + v;
		const zeme = v === 'cesta' ? [box(x0, x1, -0.3, 0, z0, 3.47), box(x0, 6.55, -0.3, 0, 3.47, z1), box(7.05, x1, -0.3, 0, 3.47, z1), box(6.55, 7.05, -0.3, -0.16, 3.47, z1)] : [box(x0, x1, -0.3, 0, z0, z1)];
		g.add(new Mesh(mergeGeometries(zeme), mm('#a9cf86')));
		g.add(new Mesh(mergeGeometries(stromy.map(([x, z]) => valec([x, 0, z], 0.05, 0.25, 0.04, 8))), mm('#7a5c3e')), new Mesh(mergeGeometries(stromy.flatMap(([x, z], i) => [new ConeGeometry(0.27, 0.6, 10).translate(x, 0.5, z), new ConeGeometry(0.2, 0.45, 10).translate(x, 0.8 + (i % 3) * 0.03, z)])), mm('#5b9a56')));
		krajina[v] = n.efekt(g);
	}

	// ── šipky ──
	const sipky = (nazev, pocet, barva) => {
		const g = mergeGeometries([new ConeGeometry(0.15, 0.26, 16).translate(0, 0.12, 0), new CylinderGeometry(0.06, 0.06, 0.26, 12).translate(0, -0.12, 0)]), o = n.efekt(new InstancedMesh(g, new MeshBasicMaterial({ color: barva }), pocet)); o.name = nazev; o.frustumCulled = false; o.boundingSphere = new Sphere(new Vector3(), 50); return o; };
	const cesta = (body) => { const v = body.map(v3).filter((p, i, a) => !i || p.distanceTo(a[i - 1]) > 1e-6), d = [0]; for (let i = 1; i < v.length; i++) d.push(d[i - 1] + v[i].distanceTo(v[i - 1])); return { delka: d[d.length - 1], misto(q, bod, smer) { let i = 1; while (i < d.length - 1 && d[i] < q) i++; smer.subVectors(v[i], v[i - 1]).normalize(); bod.copy(v[i - 1]).addScaledVector(smer, q - d[i - 1]); } }; };
	const NAD = 0.2, zvedni = (b) => b.map(([x, y, z]) => [x, y + NAD, z]);
	const hlavni = cesta(zvedni(T.cestaEnergie())), vetev = cesta(T.pruves(T.KABELY.vZemi).map(([x, y, z]) => [x, y + 0.13, z]));
	const pocetH = Math.round(hlavni.delka / 0.95), energie = sipky('sipky-energie', pocetH + 3, '#d9480f');
	const PO = 8, proudy = [true, false].map((velke) => ({ velke, U: velke ? F.NAPETI.dalkove : F.NAPETI.mistni, sit: sipky('sipky-proud-' + (velke ? 'V' : 'N'), 3 * PO, '#6741d9'), cary: [0, 1, 2].map((k) => cesta(T.pruves(T.vodicSrovnani(velke, k)))) }));
	const m4 = new Matrix4(), bod = new Vector3(), smer = new Vector3(), kv = new Quaternion(), mer = new Vector3();
	const poloz = (sit, i, c, q, velikost) => { c.misto(q, bod, smer); if (velikost < 0) smer.negate(); mer.setScalar(Math.max(1e-6, Math.abs(velikost))); sit.setMatrixAt(i, m4.compose(bod, kv.setFromUnitVectors(NAHORU, smer), mer)); };

	// ── popisky ──
	const V = (U) => F.cislo(U) + '\u00a0V', modra = '#1864ab', vKroku = (k) => (s) => s.varianta === 'cesta' && s.krok === k, kde = (...k) => (s) => s.varianta === 'cesta' && (s.krok < 0 || k.includes(s.krok));
	n.popisek(V(F.NAPETI.elektrarna), [-5.9, 2.2, -3], modra, kde(1)); n.popisek(V(F.NAPETI.dalkove), [-0.7, 3.75, -3], modra, kde(2)); n.popisek(V(F.NAPETI.elektrarna), [-4.75, 1.85, -3], modra, vKroku(0)); n.popisek(V(F.NAPETI.dalkove), [-3, 2.95, -3], modra, vKroku(1)); n.popisek(V(F.NAPETI.dalkove), [5.6, 2.45, -3], modra, vKroku(3));
	n.popisek(V(F.NAPETI.stredni), [6.4, 2.85, -0.5], modra, kde(3)); n.popisek(V(F.NAPETI.mistni), [3, 2.35, 2.1], modra, kde()); n.popisek(V(F.NAPETI.mistni), [1.2, 2.3, 2.1], modra, vKroku(4)); n.popisek(V(F.NAPETI.mistni), [4.9, 2.0, 2.3], modra, vKroku(3));
	n.popisek(V(F.NAPETI.dum), [-1.1, 2.5, 2.3], modra, kde()); n.popisek(V(F.NAPETI.dum), [-0.75, 1.3, 2.1], modra, vKroku(4)); n.popisek(V(F.NAPETI.dum), [ZX, 0.2, STENA], modra, vKroku(5));
	for (const [t, x, y] of [['fázový vodič', ZX - 0.5, ZY - 0.12], ['nulovací vodič', ZX + 0.62, ZY - 0.12], ['ochranný kolík', ZX, ZY + 0.42]]) n.popisek(t, [x, y, zf + 0.1], '#2b2a26', vKroku(5));
	const sr = (s) => s.varianta === 'srovnani', jde = (s) => sr(s) && tece;
	n.popisek(V(F.NAPETI.dalkove), [-3.9, 3.65, S.velkeZ], modra, sr); n.popisek(V(F.NAPETI.mistni), [-3.9, 2.75, S.maleZ], modra, sr);
	n.popisek(`proud ${F.proud(F.NAPETI.dalkove)}\u00a0A`, [0.6, 3.65, S.velkeZ], '#5f3dc4', jde); n.popisek(`proud ${F.proud(F.NAPETI.mistni)}\u00a0A`, [0.6, 2.75, S.maleZ], '#5f3dc4', jde);
	n.popisek(`ztráty ${F.cislo(F.ztraty(F.NAPETI.dalkove))}\u00a0W`, [S.sloupekX(S.velkeZ), 3.65, S.velkeZ], '#c92a2a', jde); n.popisek(`ztráty ${F.cislo(F.ztraty(F.NAPETI.mistni))}\u00a0W`, [S.sloupekX(S.maleZ), 3.35, S.maleZ], '#c92a2a', jde);

	// ── děj ──
	let volba = null, bezelo = false, vypnuto = false, tece = false;
	return function obnov(s) {
		ted = s;
		// při omezeném pohybu krok ukáže stojící obrázek; když ho žák sám zastaví, zůstane vypnutý do další volby kroku
		if (s.vybrane !== volba) { volba = s.vybrane; vypnuto = false; } else if (bezelo && !s.bezi) vypnuto = true;
		bezelo = s.bezi;
		const ukazka = s.krok >= 0 && s.omezeny && !s.bezi && !vypnuto, sila = ukazka ? 1 : s.vykon, naCeste = s.varianta === 'cesta';
		tece = sila > 0;
		// v kroku nevybrané díly zešednou jen mírně, ať je krajina pořád poznat
		for (const [id, m] of materialy) if (s.krok >= 0 && !s.vybrane.includes(id)) m.color.copy(m.userData.barva).lerp(SEDA, 0.3);
		for (const v of ['cesta', 'srovnani']) krajina[v].visible = s.varianta === v;
		rotor.rotation.z = -s.uhel;
		for (const { o, sila: k } of zar) { o.visible = naCeste && tece; o.material.opacity = k * sila; }
		energie.visible = naCeste && tece;
		if (energie.visible) {
			const krok = hlavni.delka / pocetH, posun = s.cykly * 5;
			for (let i = 0; i < pocetH; i++) { const q = (i * krok + posun) % hlavni.delka; poloz(energie, i, hlavni, q, sila * Math.min(1, q / 0.3, (hlavni.delka - q) / 0.3)); }
			for (let i = 0; i < 3; i++) { const q = ((i * vetev.delka) / 3 + posun) % vetev.delka; poloz(energie, pocetH + i, vetev, q, sila * 0.8 * Math.min(1, q / 0.25, (vetev.delka - q) / 0.25)); }
			energie.instanceMatrix.needsUpdate = true;
		}
		const f = F.faze(s.uhel);
		for (const { U, sit, cary } of proudy) {
			sit.visible = !naCeste && tece; if (!sit.visible) continue;
			const max = 1.1 * (F.proud(U) / F.proud(F.NAPETI.mistni)) ** 0.2; // menší proud má menší šipku, ale pořád viditelnou (ne v poměru, říká to věta pod modelem)
			cary.forEach((c, k) => { const i = f[k], v = sila * max * Math.sign(i) * Math.sqrt(Math.abs(i)); for (let j = 0; j < PO; j++) poloz(sit, k * PO + j, c, ((j + 0.5) * c.delka) / PO, v); }); sit.instanceMatrix.needsUpdate = true;
		}
		for (const { o, vyska } of sloupky) { o.visible = !naCeste && tece; o.scale.y = Math.max(1e-4, vyska * sila); }
	};
}

// ── záběr a pohled: krok přiblíží místo, o kterém mluví ──
const ZABERY = [
	[[-7.4, 0, -4], [-3.4, 1.9, -2.2]], [[-5.6, 0.2, -3.9], [-1.4, 3.6, -2.1]], [[-3.2, 0, -4], [4.6, 3.4, -2]], [[4.4, 0, -4.2], [7.9, 2.9, 3.6]], [[-1.7, 0, 1.4], [3, 2.1, 3]], [[-3.85, 0, 2.6], [-1.55, 1.25, 3.1]],
];
const POHLEDY = [[14, 27], [16, 27], [10, 29], [-38, 30], [12, 20], [0, 7]];
const krokTed = () => (ted?.varianta === 'cesta' && ted.krok >= 0 ? ted.krok : -1);
export const model = {
	...popis, postav, rychlost: 0.2, otacekNaCyklus: 1,
	zaber: () => (ted?.varianta === 'srovnani' ? [[-5.2, 0, -2.6], [7.4, 3.5, 2.7]] : ZABERY[krokTed()] ?? [[-7.6, 0, -4.4], [7.9, 2.9, 4]]),
	// Jádro drží střed pohledu a největší vzdálenost podle posledního záběru; při přiblížení na krok by kamera skočila. Meze proto platí podle celé krajiny.
	pripoj({ scena }) {
		let nejdal = scena.ovl.maxDistance;
		Object.defineProperties(scena.ovl, { maxDistance: { get: () => nejdal, set: (d) => { nejdal = Math.max(nejdal, d); } }, maxTargetRadius: { get: () => 14, set() {} } });
	},
	get pohled() { const p = ted?.varianta === 'srovnani' ? [12, 28] : POHLEDY[krokTed()] ?? popis.pohled.slozeny; return { slozeny: p, rozlozeny: p }; },
};
