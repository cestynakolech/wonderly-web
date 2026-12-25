// Jízdní kolo: stavba 3D dílů a kreslení. Rozměry a pohyb počítá mechanika.js.
import { BoxGeometry, CylinderGeometry, ConeGeometry, SphereGeometry, TorusGeometry, TubeGeometry, ExtrudeGeometry, BufferGeometry, Float32BufferAttribute, CatmullRomCurve3, Curve, Shape, Path, Mesh, InstancedMesh, Group, MeshBasicMaterial, MeshStandardMaterial, Vector3, Matrix4, Quaternion, Color } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as F from './mechanika.js';
import { popisPro } from './popis.js';

const { K, R, J } = F, PI = Math.PI, NAHORU = new Vector3(0, 1, 0), V = (p) => new Vector3(p[0], p[1], p[2] ?? 0);
const MODRA = '#1864ab', ORANZ = '#e8590c', ZLUTA = '#f2b600', ZELENA = '#2b8a3e';
const box = (x0, x1, y0, y1, z0, z1) => new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
/** Trubka mezi dvěma body. */
const trubka = (a, b, r, rb = r, hran = 14) => { const [p, q] = [V(a), V(b)], d = q.clone().sub(p), l = d.length(); return new CylinderGeometry(rb, r, l, hran).translate(0, l / 2, 0).applyQuaternion(new Quaternion().setFromUnitVectors(NAHORU, d.divideScalar(l))).translate(p.x, p.y, p.z); };
const kolem = (r, sirka, z = 0, hran = 24) => new CylinderGeometry(r, r, sirka, hran).rotateX(PI / 2).translate(0, 0, z); // válec s osou z
const slouc = (...g) => mergeGeometries(g.flat(3).map((x) => { const y = x.index ? x.toNonIndexed() : x; for (const k of Object.keys(y.attributes)) if (k !== 'position' && k !== 'normal') y.deleteAttribute(k); return y; }));
const plocha = (body) => { const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(body.flat(), 3)); g.setIndex([0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2]); return g; };
/** Ozubené kolo: N zubů, články sedí v mezerách na poloměru r. */
function ozubene(N, r, posun, z, dira, vyrezy = 0) {
	const t = new Shape(), b = (u, q) => [q * Math.cos(u), q * Math.sin(u)];
	for (let i = 0; i < N; i++) for (const [k, q] of [[0, r - 0.0045], [0.25, r - 0.001], [0.42, r + 0.0055], [0.58, r + 0.0055], [0.75, r - 0.001]]) { const p = b(posun + ((i + k) * F.TAU) / N, q); if (!i && !k) t.moveTo(...p); else t.lineTo(...p); }
	t.closePath(); t.holes.push(new Path().absarc(0, 0, dira, 0, F.TAU, true));
	for (let i = 0; i < vyrezy; i++) { const [x, y] = b((i * F.TAU) / vyrezy, r * 0.6); t.holes.push(new Path().absarc(x, y, r * 0.24, 0, F.TAU, true)); }
	return new ExtrudeGeometry(t, { depth: 0.006, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, z - 0.003);
}

/** Kam se která část posune v rozloženém kole. Zadní kolo jde i s pneumatikou doleva, přední doprava (s = −1, 1), pohon pod rám. */
const ROZKLAD = { ram: [0, 0.28, 0], sedlo: [0, 0.46, 0], drzadla: [0, 0.43, 0], pohon: [0, -0.1, 0.5], pedaly: [0, -0.1, 0.75], kola: (s) => [s * 0.3, 0, 0], pneu: (s) => [s * 0.55, 0, s * 0.3], vzduch: (s) => [s * 0.8, 0, s * 0.6] };
/** V nastavení latky jsou vedle sebe tři kruhy (ráfek, pneumatika, vzduch), proto jdou dál od sebe; řetěz níž a pedály stranou, aby měla každá jmenovka místo u svého dílu. */
const ROZKLAD_LATKY = { ...ROZKLAD, pohon: [0.5, -0.25, 0.5], pedaly: [1.5, -0.38, 0.75], kola: (s) => [s * 0.3, s < 0 ? -0.12 : 0, 0], pneu: (s) => [s * 0.65, s < 0 ? 0 : -0.12, s * 0.3], vzduch: (s) => [s, s < 0 ? -0.12 : 0, s * 0.6] };
/** Kolo z dílů. `kam` říká, ke kterému dílu modelu patří jeho části: ram, kola, pohon, pneu, vzduch, sedlo, drzadla, pedaly. */
function postavKolo(n, kam) {
	const rozklad = kam.vzduch ? ROZKLAD_LATKY : ROZKLAD, koreny = new Map(), koren = (id) => { if (!koreny.has(id)) koreny.set(id, n.skupina(id)); return koreny.get(id); };
	const materialy = [], mat = (id, b, o) => { const m = n.material(id, b, o); materialy.push(m); return m; };
	const casti = new Map(), v = (co, s = 0) => { const k = co + s; if (!casti.has(k)) casti.set(k, n.skupina(kam[co], { v: koren(kam[co]), rozlozeni: s ? rozklad[co](s) : rozklad[co] })); return casti.get(k); }; // část jede s celým kolem a při rozložení má vlastní posun
	const pod = (co, { strana, misto } = {}) => { const s = new Group(); v(co, strana).add(s); if (misto) s.position.set(...misto, 0); return s; };
	const dej = (co, g, m, kde) => n.pridej(kam[co], g, m, { v: kde ?? v(co) });
	const kov = { kov: 0.65, drsnost: 0.32 }, guma = { kov: 0, drsnost: 0.85 }, S = F.STRED, [zx, zy] = K.zadni, [px, py] = K.predni, sed = K.sedlovka, hd = K.hlavaDole, hn = K.hlavaNahore, tukaci = [];
	const tuk = (co, g, kde) => { const m = new Mesh(g); n.tukaci(kam[co], m, { v: kde ?? v(co) }); tukaci.push(m); return m; };
	const plast = (co) => mat(kam[co], kam[co] === 'plast' ? '#e08a00' : '#3b3f45', guma);

	// rám, vidlice, sedlovka a řídítka
	const lak = mat(kam.ram, '#2f8fd8', { kov: 0.25, drsnost: 0.35 }), ocel = mat(kam.ram, '#98a4af', kov), r = 0.017;
	const vzpery = [1, -1].map((s) => [trubka([S[0], S[1], s * 0.02], [zx, zy, s * 0.075], 0.008), trubka([sed[0], sed[1], s * 0.02], [zx, zy, s * 0.075], 0.007), trubka([hd[0], hd[1], s * 0.047], [px, py, s * 0.058], 0.0095), kolem(0.016, 0.01, s * 0.075).translate(zx, zy, 0), kolem(0.016, 0.01, s * 0.06).translate(px, py, 0)]);
	dej('ram', slouc(trubka(S, sed, r), trubka(sed, hn, r), trubka(S, hd, r * 1.1), trubka(hd, hn, 0.022), kolem(0.026, 0.075).translate(S[0], S[1], 0), box(hd[0] - 0.02, hd[0] + 0.02, hd[1] - 0.018, hd[1] + 0.006, -0.057, 0.057), vzpery), lak);
	const [rx, ry, rz] = J.ruka, oblouk = (s) => new TubeGeometry(new CatmullRomCurve3([[0.325, 0.835, 0], [0.345, 0.842, s * 0.09], [0.335, 0.862, s * 0.18], [rx + 0.03, ry - 0.008, s * rz], [rx - 0.05, ry - 0.012, s * (rz + 0.01)]].map(V)), 40, 0.011, 10);
	dej('ram', slouc(trubka(sed, [-0.249, 0.815], 0.0125), trubka(hn, [0.325, 0.832], 0.014), oblouk(1), oblouk(-1)), ocel);
	tuk('ram', plocha([S, sed, hn, hd].map((p) => [p[0], p[1], 0])));

	// kola: ráfek, dráty, střed, pneumatika, vzduch
	const stribro = mat(kam.kola, '#b6c0c9', kov), cerna = mat(kam.pneu, '#33363a', guma), modra = kam.vzduch && mat(kam.vzduch, '#4dabf7', { kov: 0, drsnost: 0.4 }), ventil = mat(kam.kola, '#2b2a26', guma);
	const kola = [[K.zadni, -1], [K.predni, 1]].map(([misto, s]) => {
		const casti = ['kola', 'pneu', ...(kam.vzduch ? ['vzduch'] : [])].map((co) => pod(co, { misto, strana: s })), [gk, gp, gv] = casti;
		const draty = []; for (let i = 0; i < 20; i++) { const u = (i * F.TAU) / 20, w = u + (i % 4 < 2 ? 0.5 : -0.5), z = i % 2 ? 0.03 : -0.03; draty.push(trubka([0.024 * Math.cos(w), 0.024 * Math.sin(w), z], [0.252 * Math.cos(u), 0.252 * Math.sin(u), 0], 0.0026, 0.0026, 6)); }
		dej('kola', slouc(new TorusGeometry(K.rafek - 0.003, 0.0125, 10, 72).scale(1, 1, 1.25), draty, kolem(0.016, 0.1), kolem(0.028, 0.006, 0.031), kolem(0.028, 0.006, -0.031), kolem(0.007, s < 0 ? 0.17 : 0.13)), stribro, gk);
		dej('kola', trubka([0, -0.25], [0, -K.ventilek + 0.02], 0.006), ventil, gk);
		dej('pneu', new TorusGeometry(R - K.pneu, K.pneu, 20, 96), cerna, gp);
		if (gv) dej('vzduch', new TorusGeometry(R - K.pneu, K.vzduch, 16, 96), modra, gv);
		tuk('kola', kolem(R - 0.03, 0.02, 0, 40), gk); return casti;
	});

	// pohon: převodník s klikami, pastorek, řetěz
	const tmava = mat(kam.pohon, '#7d8893', kov), jasna = mat(kam.pohon, '#c3ccd4', kov), gKlika = pod('pohon', { misto: S }), gPastorek = pod('pohon', { misto: K.zadni });
	dej('pohon', ozubene(K.zubyVpredu, F.r1, F.mezera.vpredu, K.retezZ, 0.014, 5), tmava, gKlika); dej('pohon', ozubene(K.zubyVzadu, F.r2, F.mezera.vzadu, K.retezZ, 0.012), tmava, gPastorek);
	const klika = (s) => { const y = s * K.klika, z = s * K.klikaZ; return [trubka([0, 0, z], [0, y, z], 0.0125, 0.0095), kolem(0.018, 0.02, z), kolem(0.014, 0.018, z).translate(0, y, 0), trubka([0, y, z], [0, y, s * (K.pedalZ + 0.045)], 0.005)]; };
	dej('pohon', slouc(kolem(0.0125, 2 * K.klikaZ), klika(1), klika(-1)), jasna, gKlika);
	const retez = new InstancedMesh(box(-K.clanek * 0.46, K.clanek * 0.46, -0.0048, 0.0048, -0.0055, 0.0055), mat(kam.pohon, '#ffffff', { kov: 0.4, drsnost: 0.45 }), K.clanku); // každý osmý článek je světlý, ať je vidět, že řetěz jede
	for (let i = 0; i < K.clanku; i++) retez.setColorAt(i, new Color(i % 8 ? '#4a5058' : '#ffd43b'));
	dej('pohon', retez); /* o 3 cm větší než řetěz a před nohou, ať jde na telefonu trefit */ const [ox, ov] = [F.r1 + 0.03, F.r2 + 0.03], pz = K.pedalZ; const plochaPohonu = tuk('pohon', plocha([[zx - ov, zy - ov, pz], [S[0], S[1] - ox, pz], [S[0] + ox, S[1] - ox * 0.5, pz], [S[0] + ox, S[1] + ox * 0.5, pz], [S[0], S[1] + ox, pz], [zx - ov, zy + ov, pz]]));

	// sedlo, držadla, pedály
	const sedlo = new SphereGeometry(1, 28, 16), p = sedlo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), k = 0.5 - 0.5 * Math.tanh(x * 2.2); p.setXYZ(i, -0.235 + x * 0.135, 0.832 + y * (y < 0 ? 0.012 : 0.024) + k * 0.006, p.getZ(i) * (0.026 + 0.05 * k)); } sedlo.computeVertexNormals();
	dej('sedlo', sedlo, plast('sedlo'));
	dej('drzadla', slouc([1, -1].map((s) => trubka([rx + 0.03, ry - 0.008, s * rz], [rx - 0.062, ry - 0.0125, s * (rz + 0.012)], 0.0175))), plast('drzadla'), v('drzadla'));
	const uPed = plast('pedaly'), pedaly = [1, -1].map((s) => { const g = pod('pedaly'); dej('pedaly', box(-0.045, 0.045, -0.011, 0.011, s * K.pedalZ - 0.045, s * K.pedalZ + 0.045), uPed, g); return g; });

	const m4 = new Matrix4(), osaZ = new Vector3(0, 0, 1), q4 = new Quaternion(), jedna = new Vector3(1, 1, 1), p3 = new Vector3();
	return {
		tukaci, materialy, plochaPohonu, skupina: koren,
		/** x, y = posun celého kola; d = ujetá (odtočená) vzdálenost; predniToci = přední kolo se točí také. */
		nastav(x, y, d, predniToci) {
			for (const k of koreny.values()) k.position.set(x, y, 0);
			const o = F.otoceni(d); kola.forEach((casti, i) => casti.forEach((g) => (g.rotation.z = i && !predniToci ? 0 : o.kolo)));
			gKlika.rotation.z = o.klika; gPastorek.rotation.z = o.kolo; pedaly.forEach((g, i) => { const a = F.pedal(d, i ? -1 : 1); g.position.set(a[0], a[1], 0); });
			for (let i = 0; i < K.clanku; i++) { const a = F.bodRetezu(i * K.clanek + o.retez), b = F.bodRetezu((i + 1) * K.clanek + o.retez); retez.setMatrixAt(i, m4.compose(p3.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, K.retezZ), q4.setFromAxisAngle(osaZ, Math.atan2(b[1] - a[1], b[0] - a[0])), jedna)); }
			retez.instanceMatrix.needsUpdate = true;
		},
	};
}

/** Jezdec: trup a ruce drží, nohy počítá mechanika.js. */
function postavJezdce(n) {
	const g = n.skupina('jezdec'), materialy = [], mat = (b, drsnost = 0.75) => { const m = n.material('jezdec', b, { kov: 0, drsnost }); materialy.push(m); return m; }, dej = (t, m, v = g) => n.pridej('jezdec', t, m, { v });
	const kuze = mat('#eebd96'), triko = mat('#e03131'), kalhoty = mat('#34495e'), boty = mat('#f8f9fa'), helma = mat('#fcc419', 0.35), koule = (p, r) => new SphereGeometry(r, 20, 14).translate(...p), vejce = (p, a, b, c) => new SphereGeometry(1, 20, 14).scale(a, b, c).translate(...p);
	const kost = (a, b, r, rb) => [trubka(a, b, r, rb, 18), koule(a, r), koule(b, rb)], [hx, hy] = J.hlava;
	const ruce = [1, -1].map((s) => { const a = [J.rameno[0], J.rameno[1] - 0.01, s * (J.rameno[2] - 0.02)], b = [J.ruka[0], J.ruka[1] + 0.025, s * J.ruka[2]]; return [a, F.kloub(a, b, J.paze, J.predlokti, [-0.2, -1, s * 0.25]), b]; });
	const trup = new TubeGeometry(new CatmullRomCurve3([[-0.235, 0.9], [-0.2, 1.02], [-0.1, 1.17], [0.02, 1.28]].map(V)), 28, 0.1, 20), p = trup.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * (1.05 + (0.45 * Math.max(0, p.getY(i) - 0.95)) / 0.35)); trup.computeVertexNormals();
	dej(slouc(trup, vejce([0.02, 1.275, 0], 0.098, 0.085, 0.15), ruce.map(([a, l]) => kost(a, l, 0.046, 0.036))), triko);
	dej(vejce([-0.235, 0.915, 0], 0.115, 0.085, 0.125), kalhoty);
	dej(slouc(koule(J.hlava, 0.095), trubka([0.03, 1.3], [0.07, 1.42], 0.045, 0.042), koule([hx + 0.092, hy - 0.012, 0], 0.017), ruce.map(([, l, b]) => [kost(l, b, 0.032, 0.026), koule(b, 0.034)])), kuze);
	dej(slouc([1, -1].map((s) => koule([hx + 0.082, hy + 0.012, s * 0.036], 0.011))), mat('#2b2a26'));
	dej(new SphereGeometry(0.113, 28, 12, 0, F.TAU, 0, PI * 0.47).scale(1.1, 1, 0.95).rotateZ(0.12).translate(hx - 0.005, hy + 0.018, 0), helma);
	const nohy = [1, -1].map((s) => {
		const stehno = new Group(), lytko = new Group(), bota = new Group(); g.add(stehno, lytko, bota);
		dej(slouc(kost([0, 0, 0], [0, J.stehno, 0], 0.066, 0.046)), kalhoty, stehno); dej(slouc(kost([0, 0, 0], [0, J.lytko, 0], 0.044, 0.03)), kalhoty, lytko);
		dej(slouc(vejce([0.045, -0.045, 0], 0.105, 0.032, 0.04), vejce([-0.01, -0.02, 0], 0.05, 0.05, 0.037), box(-0.05, 0.14, -0.0745, -0.06, -0.034, 0.034)), boty, bota);
		return { s, stehno, lytko, bota };
	});
	const smer = new Vector3(), natahni = (o, a, b) => { o.position.set(...a); o.quaternion.setFromUnitVectors(NAHORU, smer.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize()); };
	return { materialy, skupina: g, nastav(x, y, d) { g.position.set(x, y, 0); for (const o of nohy) { const q = F.noha(d, o.s); natahni(o.stehno, q.kycel, q.koleno); natahni(o.lytko, q.koleno, q.kotnik); o.bota.position.set(...q.kotnik); } } };
}

/** Pomůcky mimo díly: čáry pohybu, šipky, body. */
function znacky(n) {
	const barva = (b) => new MeshBasicMaterial({ color: b, transparent: true, depthTest: false, depthWrite: false });
	const skupina = () => n.efekt(new Group());
	const sipka = (b, tl = 0.016) => { const g = new Group(), m = barva(b), d = new Mesh(new CylinderGeometry(tl, tl, 1, 12).translate(0, 0.5, 0), m), h = new Mesh(new ConeGeometry(tl * 2.8, 1, 18).translate(0, -0.5, 0), m); g.add(d, h); d.renderOrder = h.renderOrder = 12; g.miri = (x, y, z, dx, dy) => { const l = Math.hypot(dx, dy), k = Math.min(0.1, l * 0.55); g.position.set(x, y, z); g.quaternion.setFromUnitVectors(NAHORU, new Vector3(dx / l, dy / l, 0)); h.position.y = l; h.scale.y = k; d.scale.y = l - k * 0.9; }; return n.efekt(g); };
	const bod = (b, r) => n.efekt(new Mesh(new SphereGeometry(r, 18, 12), new MeshBasicMaterial({ color: b })));
	/** Čára, která roste od začátku: krivka(k) pro k od 0 do 1. */
	const cara = (b, krivka, r = 0.0125) => { const c = new Curve(); c.getPoint = c.getPointAt = (k) => krivka(k); c.getTangentAt = (k) => c.getTangent(k); /* podle času, ne podle délky: konec čáry je vždy u bodu */ const g = new TubeGeometry(c, 120, r, 8), o = new Mesh(g, barva(b)); o.renderOrder = 8; o.kus = (k) => { o.visible = k > 0.004; g.setDrawRange(0, Math.round(Math.min(1, k) * 120) * 48); }; o.kus(0); return o; };
	return { skupina, sipka, bod, cara, barva };
}

/** Společné pro oba pohyblivé modely: která jízda se kreslí, plynulé přepnutí pohledu, klid po zastavení. `pevna` = varianta, ve které silnice stojí a kolo jede. */
function rezie(zive, pevna) {
	const r = { od: 0, prechod: null, aktivni: false }; let minule = null, krok = -2, varianta;
	r.krokuj = (s) => {
		const jede = minule !== null && s.cykly !== minule; minule = s.cykly;
		if (s.krok !== krok || s.varianta !== varianta || zive.znovu) { r.od = s.krok >= 0 ? (s.omezeny ? Math.round(s.cykly - 1) : Math.ceil(s.cykly - 1e-3)) : s.cykly; krok = s.krok; varianta = s.varianta; zive.znovu = false; }
		// šipky a nápisy jen za jízdy a v kroku (i dojetém), po Zastavit zmizí; čára zůstane
		r.aktivni = jede || s.krok >= 0 || s.bezi || s.vykon > 0;
		const cil = s.varianta === pevna ? 0 : 1;
		if (r.prechod === null || s.omezeny) r.prechod = cil; else if (r.prechod !== cil) r.prechod += Math.sign(cil - r.prechod) * Math.min(Math.abs(cil - r.prechod), Math.min(s.dt, 0.05) / 0.45);
		const naS = F.naSilnici(s.cykly), f = s.faze > 0.9995 ? 1 : s.faze, dojizdi = s.krok >= 0 && s.cykly < r.od; // dojíždí = kolo teprve jede na začátek kroku
		r.t = F.plynule(r.prechod); r.e = F.plynule(s.rozlozeni); r.slozeno = s.rozlozeni < 0.02; r.okoli = Math.max(0, 1 - s.rozlozeni * 2.5); r.aktivni &&= r.slozeno; // rozložené kolo stojí uprostřed samo
		r.x = naS * (1 - r.t) * (1 - r.e); r.posunCary = r.x - naS;
		r.cara = dojizdi ? 0 : f; r.kruh = Math.max(0, Math.min(1, s.cykly - r.od)); if (r.kruh > 0.9995) r.kruh = 1;
		r.kryti = s.vykon > 0 && s.varianta === pevna ? Math.min(1, f / 0.05, (1 - f) / 0.05) : 1; // volná jízda po silnici: na konci se kolo rozplyne a znovu se objeví na začátku
		return jede || r.prechod !== cil;
	};
	return r;
}
const DOBA = 4; // s na 2 m při volné jízdě
const kryti = (materialy, k) => { for (const m of materialy) { if (!m.alphaHash) { m.alphaHash = true; m.needsUpdate = true; } m.opacity = Math.max(0.001, k); } };
/** Okolí kola (jezdec, silnice, strom, stojan) se při rozkládání rozplyne; dokud je kolo složené, materiál se nemění. */
const okoli = (skupina, materialy, r) => { skupina.visible = r.okoli > 0; if (r.okoli < 1 || materialy[0].alphaHash) kryti(materialy, r.okoli); };
/** Klepnutí mezi dráty nebo do rámu patří kolu, i když je za ním vidět krajina. */
const zaKolem = (o, tukaci) => { o.raycast = (r, z) => { if (tukaci.some((t) => { const q = []; Mesh.prototype.raycast.call(t, r, q); return q.length; })) return; Mesh.prototype.raycast.call(o, r, z); }; return o; };

/** Silnice s bílými čarami; čáry se opakují po půl metru a na kraji se oříznou. */
function postavSilnici(n, tukaci) {
	const O = F.OKRAJ, skupina = n.skupina('silnice'), materialy = [], dej = (g, m) => zaKolem(n.pridej('silnice', g, m, { v: skupina }), tukaci), mat = (b) => { const m = n.material('silnice', b, { kov: 0, drsnost: 0.95 }); materialy.push(m); return m; };
	dej(box(-O, O, -0.07, 0, -0.42, 0.42), mat('#8b9198')); const trava = mat('#a9cf8f'); dej(box(-O, O, -0.07, -0.006, -1.25, -0.42), trava); dej(box(-O, O, -0.07, -0.006, 0.42, 0.7), trava);
	const bila = mat('#ffffff'), cary = []; for (const z of [-0.36, 0.34]) for (let i = 0; i < 9; i++) cary.push([dej(box(-0.5, 0.5, 0, 0.004, z - 0.015, z + 0.015), bila), i]);
	const stin = n.efekt(new Mesh(new CylinderGeometry(1, 1, 0.001, 40).scale(0.78, 1, 0.13).translate(0, 0.004, 0), new MeshBasicMaterial({ color: '#2b2a26', transparent: true, opacity: 0.2, depthWrite: false }))); stin.renderOrder = 1;
	return { stin, skupina, materialy, nastav(posun) { const p = F.zbytek(posun, 0.5); for (const [o, i] of cary) { const a = Math.max(-O, (i - 4) * 0.5 + p - 0.14), b = Math.min(O, (i - 4) * 0.5 + p + 0.14); o.visible = b - a > 0.002; if (o.visible) { o.position.x = (a + b) / 2; o.scale.x = b - a; } } } };
}
const naHlave = (k) => new Vector3(-1 + 2 * k + J.bod[0], J.bod[1], 0.125), carVentilku = (k) => { const b = F.bodKola(2 * k, K.ventilek); return new Vector3(-1 + 2 * k + K.zadni[0] + b[0], K.zadni[1] + b[1], 0.04); };
const kruznice = (r) => (k) => { const b = F.bodKola(2 * k, r); return new Vector3(b[0], b[1], 0.04); };

// ── 1. vůči čemu se pohybuje ────────────────────────────────────────────────
function postavVztah(n, zive) {
	const vse = Object.fromEntries(['ram', 'kola', 'pohon', 'pneu', 'sedlo', 'drzadla', 'pedaly'].map((c) => [c, 'kolo']));
	const kolo = postavKolo(n, vse), jezdec = postavJezdce(n), silnice = postavSilnici(n, kolo.tukaci), Z = znacky(n), r = rezie(zive, 'silnice');
	const stromy = [-1, 0, 1].map((i) => { // každý strom má vlastní barvy, aby se na kraji mohl rozplynout sám
		const g = n.skupina('strom'), m = [n.material('strom', '#9a7350', { kov: 0, drsnost: 0.9 }), n.material('strom', '#79b97b', { kov: 0, drsnost: 0.9 })], koule = (x, y, z, q) => new SphereGeometry(q, 22, 16).translate(x, y, z), dej = (t, b) => zaKolem(n.pridej('strom', t, b, { v: g }), kolo.tukaci);
		dej(trubka([0, -0.01, -0.85], [0, 1.1, -0.85], 0.05, 0.035), m[0]); dej(slouc(koule(0, 1.36, -0.85, 0.31), koule(-0.2, 1.2, -0.83, 0.21), koule(0.21, 1.22, -0.86, 0.22), koule(0.04, 1.16, -0.7, 0.2)), m[1]); return { g, m, i };
	});
	const vSilnici = Z.skupina(), vKole = Z.skupina(), usecka = Z.cara(MODRA, naHlave), vlna = Z.cara(ORANZ, carVentilku), kruh = Z.cara(ORANZ, kruznice(K.ventilek)); vSilnici.add(usecka, vlna); vKole.add(kruh);
	const bodHlavy = Z.bod(MODRA, 0.026), bodVentilku = Z.bod(ORANZ, 0.026), sJezdce = Z.sipka(ZELENA, 0.02), sStromu = Z.sipka(ZELENA, 0.02);
	let xs = 0; const naSil = (s) => s.varianta === 'silnice', nad = (text, b, x, y, kdy) => n.popisek(text, [0, y, 0], b, function (s) { this.misto.x = x(); return r.aktivni && kdy(s); });
	nad('vůči silnici v pohybu', ZELENA, () => r.x - 0.15, 1.8, (s) => naSil(s) && [-1, 0].includes(s.krok)); nad('vůči kolu v klidu', MODRA, () => r.x + 0.08, 1.8, (s) => !naSil(s) && [-1, 1].includes(s.krok));
	nad('vůči kolu v pohybu', ZELENA, () => xs, 1.86, (s) => !naSil(s) && s.krok === 2);
	nad('trajektorie jezdcovy hlavy', MODRA, () => r.posunCary - 0.35, 1.74, (s) => s.krok === 3 && r.cara > 0); nad('dráha s = 2 m', MODRA, () => r.posunCary - 0.35, 1.32, (s) => s.krok === 3 && r.cara === 1);
	nad('trajektorie ventilku', '#b8420a', () => r.posunCary - 0.75, 0.8, (s) => s.krok === 4 && r.cara > 0.35); nad('trajektorie ventilku', '#b8420a', () => r.x - 0.95, 0.92, (s) => s.krok === 5 && r.kruh > 0.1);
	return function obnov(s) {
		const dal = r.krokuj(s), d = F.JIZDA * s.cykly, posun = F.krajina(r.x, s.cykly), kr = s.krok, volne = kr < 0, sil = naSil(s);
		kolo.nastav(r.x, 0, d, true); jezdec.nastav(r.x, 0, d); silnice.nastav(posun); silnice.stin.position.x = r.x; silnice.stin.material.opacity = 0.2 * r.kryti; silnice.stin.visible = r.slozeno; kryti(kolo.materialy, r.kryti); kryti(jezdec.materialy, r.kryti * r.okoli); jezdec.skupina.visible = r.okoli > 0; okoli(silnice.skupina, silnice.materialy, r);
		xs = 9; for (const o of stromy) { const x = F.zbytek(F.STROM + posun) + 2 * o.i, a = Math.abs(x); o.g.position.x = x; o.g.visible = a < F.STROM_DO && r.okoli > 0; kryti(o.m, r.okoli * Math.min(1, (F.STROM_DO - a) / (F.STROM_DO - F.STROM_OD))); if (a < Math.abs(xs)) xs = x; }
		if (kr === 2 && r.kruh > 0) xs = F.STROM - 2 * r.kruh; // nápis jde celý krok s tím stromem, který byl na začátku vpravo
		vSilnici.visible = vKole.visible = r.slozeno; vSilnici.position.x = r.posunCary; vKole.position.set(r.x + K.zadni[0], K.zadni[1], 0); vKole.rotation.z = F.otoceni(F.JIZDA * r.od).kolo;
		usecka.kus(sil && (volne || kr === 3) ? r.cara : 0); vlna.kus(sil && (volne || kr === 4) ? r.cara : 0); kruh.kus(!sil && (volne || kr === 5) ? r.kruh : 0);
		const b = F.bodKola(d, K.ventilek); bodVentilku.position.set(r.x + K.zadni[0] + b[0], K.zadni[1] + b[1], 0.04); bodVentilku.visible = r.kryti > 0.5 && r.slozeno; bodHlavy.position.set(r.x + J.bod[0], J.bod[1], 0.125); bodHlavy.visible = r.kryti > 0.5 && r.slozeno && (volne || kr === 3);
		sJezdce.visible = r.aktivni && sil && [-1, 0, 3].includes(kr) && r.kryti > 0.5; sJezdce.miri(r.x + 0.34, 1.16, 0, 0.42, 0);
		sStromu.visible = r.aktivni && !sil && (volne || kr === 2) && Math.abs(xs) < F.STROM_OD; sStromu.miri(xs - 0.4, 1.3, -0.85, -0.42, 0);
		return dal;
	};
}

// ── 2. posuvný, otáčivý a složený pohyb ─────────────────────────────────────
function postavPohyby(n, zive) {
	const kolo = postavKolo(n, { ram: 'ram', sedlo: 'ram', drzadla: 'ram', kola: 'kola', pneu: 'kola', pohon: 'pohon', pedaly: 'pohon' }), jezdec = postavJezdce(n), silnice = postavSilnici(n, kolo.tukaci), Z = znacky(n), r = rezie(zive, 'jede');
	for (const g of [kolo.skupina('ram'), kolo.skupina('kola'), jezdec.skupina]) g.traverse((o) => { if (o.isMesh) zaKolem(o, [kolo.plochaPohonu]); }); // pás řetězu patří pohonu, i když je před ním noha
	const h = K.zdvih; // sloupky stojanu drží osy obou kol z obou stran
	const gStojan = n.skupina('stojan'), mStojan = n.material('stojan', '#7a828a', { kov: 0.4, drsnost: 0.5 }); n.pridej('stojan', slouc(box(-0.72, 0.72, -0.03, 0, -0.24, 0.24), [[K.zadni, 0.098], [K.predni, 0.082]].map(([o, z]) => [z, -z].map((q) => [trubka([o[0] - 0.1, 0, q * 1.5], [o[0], o[1] + h, q], 0.012), trubka([o[0] + 0.1, 0, q * 1.5], [o[0], o[1] + h, q], 0.012), kolem(0.02, 0.016, q).translate(o[0], o[1] + h, 0)]))), mStojan, { v: gStojan });
	const vSilnici = Z.skupina(), vKole = Z.skupina(), vlna = Z.cara(ORANZ, carVentilku), cestaOsy = Z.cara(ZELENA, (k) => new Vector3(-1.5 + 2 * k, R, 0.11)), body = [K.sedlovka, K.hlavaNahore, K.zadni];
	const usecky = body.map((p) => Z.cara(ZELENA, (k) => new Vector3(-1 + 2 * k + p[0], p[1], 0.1))); vSilnici.add(vlna, cestaOsy, ...usecky);
	const velka = Z.cara(ORANZ, kruznice(K.ventilek)), mala = Z.cara(ZLUTA, kruznice(K.odrazka)); vKole.add(velka, mala);
	const ventilek = Z.bod(ORANZ, 0.024), odrazka = Z.bod(ZLUTA, 0.024), sipky = body.map(() => Z.sipka(ZELENA)), bodyRamu = body.map(() => Z.bod(ZELENA, 0.022)), sVent = Z.sipka('#b8420a', 0.012), sOdr = Z.sipka('#a07800', 0.012), sOsa = Z.sipka(ZELENA, 0.018);
	// oblouková šipka otáčení nad zadním kolem a čárkovaná osa otáčení
	const toceni = Z.skupina(), mo = Z.barva('#b8420a'), ro = R + 0.07, u1 = 0.95, u2 = 2.4, hrot = new Mesh(new ConeGeometry(0.045, 0.1, 18), mo), pas = new Mesh(new TorusGeometry(ro, 0.016, 10, 40, u2 - u1).rotateZ(u1), mo); hrot.position.set(ro * Math.cos(u1 - 0.08), ro * Math.sin(u1 - 0.08), 0); hrot.rotation.z = u1 + PI; toceni.add(pas, hrot); pas.renderOrder = hrot.renderOrder = 12;
	const osa = Z.skupina(), mosa = Z.barva('#2b2a26'); for (let i = -4; i <= 4; i++) { const o = new Mesh(kolem(0.0075, 0.06, i * 0.095, 10), mosa); o.renderOrder = 13; osa.add(o); }
	let vyska = 0; const nad = (text, b, x, y, z, kdy) => n.popisek(text, [0, 0, z], b, function (s) { this.misto.x = x(); this.misto.y = y(); return r.aktivni && kdy(s); });
	nad('stejný směr i rychlost', ZELENA, () => r.x - 0.15, () => 1.78, 0, (s) => s.krok === 0); nad('osa otáčení', '#2b2a26', () => r.x + K.zadni[0] + 0.02, () => R + vyska - 0.02, 0.45, (s) => s.krok === 1);
	nad('ventilek: rychleji', '#b8420a', () => r.x + K.zadni[0], () => vyska + 2 * R + 0.12, 0, (s) => s.krok === 2); nad('odrazka: pomaleji', '#7a5c00', () => r.x + K.zadni[0] - 0.34, () => 0.03, 0.24, (s) => s.krok === 2);
	nad('posuvný pohyb osy', ZELENA, () => r.posunCary - 0.95, () => 0.17, 0.4, (s) => s.krok === 3); nad('otáčivý pohyb', '#b8420a', () => r.x - 0.72, () => 0.9, 0, (s) => s.krok === 3);
	nad('trajektorie ventilku', '#b8420a', () => r.posunCary - 0.75, () => 0.8, 0, (s) => s.krok === 4 && r.cara > 0.35);
	return function obnov(s) {
		const dal = r.krokuj(s), d = F.JIZDA * s.cykly, kr = s.krok, st = s.varianta === 'stojan', volne = kr < 0, kruhy = st && (volne || kr === 1 || kr === 2); vyska = K.zdvih * r.t * (1 - r.e);
		kolo.nastav(r.x, vyska, d, !st); jezdec.nastav(r.x, vyska, d); silnice.nastav(1); silnice.stin.position.x = r.x; silnice.stin.material.opacity = 0.2 * r.kryti; silnice.stin.visible = !st && r.slozeno; kryti(kolo.materialy, r.kryti); kryti(jezdec.materialy, r.kryti * r.okoli); jezdec.skupina.visible = r.okoli > 0; okoli(silnice.skupina, silnice.materialy, r); okoli(gStojan, [mStojan], r);
		const [cx, cy] = [r.x + K.zadni[0], R + vyska], v = F.bodKola(d, K.ventilek), o = F.bodKola(d, K.odrazka);
		vSilnici.visible = vKole.visible = r.slozeno; vSilnici.position.x = r.posunCary; vKole.position.set(cx, cy, 0); vKole.rotation.z = F.otoceni(F.JIZDA * r.od).kolo;
		vlna.kus(!st && (volne || kr === 4) ? r.cara : 0); cestaOsy.kus(!st && (volne || kr === 3) ? r.cara : 0); for (const u of usecky) u.kus(kr === 0 ? r.cara : 0); velka.kus(kruhy ? r.kruh : 0); mala.kus(kruhy ? r.kruh : 0);
		ventilek.position.set(cx + v[0], cy + v[1], 0.045); odrazka.position.set(cx + o[0], cy + o[1], 0.045); ventilek.visible = r.kryti > 0.5 && r.slozeno; odrazka.visible = st && r.slozeno;
		for (const [g, b] of [[sVent, v], [sOdr, o]]) { g.visible = r.aktivni && st && (volne || kr === 2); g.miri(cx + b[0], cy + b[1], 0.05, b[1] * 1.25, -b[0] * 1.25); } // šipka rychlosti: kolmo na spojnici s osou, délka podle vzdálenosti od osy
		body.forEach((p, i) => { bodyRamu[i].visible = kr === 0; sipky[i].visible = r.aktivni && kr === 0; bodyRamu[i].position.set(r.x + p[0], p[1], 0.1); sipky[i].miri(r.x + p[0], p[1], 0.1, 0.36, 0); });
		sOsa.visible = r.aktivni && kr === 3; sOsa.miri(cx, cy, 0.11, 0.42, 0); toceni.visible = r.aktivni && (kr === 3 || kr === 1); toceni.position.set(cx, cy, 0.03); osa.visible = kr === 1; osa.position.set(cx, cy, 0);
		return dal;
	};
}

// ── 3. látky ────────────────────────────────────────────────────────────────
function postavLatky(n) {
	const kolo = postavKolo(n, { ram: 'ram', kola: 'kola', pohon: 'pohon', pneu: 'pneu', vzduch: 'vzduch', sedlo: 'plast', drzadla: 'plast', pedaly: 'plast' }), h = -K.zdvih;
	const stojan = n.efekt(new Mesh(slouc(box(-0.72, 0.72, h - 0.03, h, -0.24, 0.24), [[K.zadni, 0.098], [K.predni, 0.082]].map(([o, z]) => [z, -z].map((q) => [trubka([o[0] - 0.1, h, q * 1.5], [o[0], o[1], q], 0.01), trubka([o[0] + 0.1, h, q * 1.5], [o[0], o[1], q], 0.01)]))), new MeshStandardMaterial({ color: '#7a828a', metalness: 0.4, roughness: 0.5 })));
	const co = (text, b, misto, kdy) => n.popisek(text, misto, b, (s) => s.rozlozeni < 0.02 && kdy.includes(s.krok));
	co('jedno těleso: jízdní kolo', '#2b2a26', [0, 1.06, 0], [0]); co('ocel', '#1864ab', [0.1, 0.87, 0], [1, 5]); co('guma', '#2b2a26', [0.62, 0.72, 0], [2, 5]); co('plast', '#a85d00', [-0.3, 0.99, 0], [3, 5]); co('vzduch', '#1864ab', [-0.62, 0.74, 0], [4, 5]);
	return function obnov(s) { kolo.nastav(0, 0, F.JIZDA * s.cykly, false); stojan.visible = s.rozlozeni < 0.02; };
}

const SIROKY = [[-1.95, -0.07, -0.6], [1.95, 2.0, 0.6]], STOJAN = [[-1.02, -0.03, -0.25], [1.02, 1.95, 0.25]], KOLO = [[-0.98, -0.03, -0.24], [0.02, 0.98, 0.24]];
const SLOZENE = [[-0.92, -0.13, -0.26], [0.92, 1.2, 0.26]], ROZLOZENE = [[-1.5, -0.1, 0], [1.5, 1.3, 0]], ROZLOZENE_LATKY = [[-2.05, -0.3, 0], [2.45, 1.3, 0]];
const SCENY = { vztah: [postavVztah, () => SIROKY], pohyby: [postavPohyby, (s) => (s?.varianta !== 'stojan' ? SIROKY : s.krok === 1 || s.krok === 2 ? KOLO : STOJAN)], latky: [postavLatky, () => SLOZENE] };
const OKOLI = ['jezdec', 'strom', 'silnice', 'stojan']; // v rozloženém kole vidět nejsou
export function modelPro(nastaveni) {
	const popis = popisPro(nastaveni), zive = {}, [postav, slozene] = SCENY[popis.nastaveni], rozlozene = popis.nastaveni === 'latky' ? ROZLOZENE_LATKY : ROZLOZENE;
	const pripoj = ({ koren, scena }) => {
		/** Opakované klepnutí na týž krok přehraje čáru znovu od začátku. */
		koren.addEventListener('click', (e) => { if (e.target.closest('[data-krok],[data-akce=dalsi]')) zive.znovu = true; }, true);
		if (popis.nastaveni === 'latky') koren.querySelector('.m3-popisky .m3-jmeno:nth-child(5) i').textContent = 'Vzduch'; // celý název je v seznamu, nad modrý kruh se nevejde
		// rozložené kolo nejede; Spustit, přepínač i výběr jezdce nebo okolí ho nejdřív složí (krok ho skládá sám)
		const s = scena.stav, { rozloz, chod, varianta, vyber } = scena, sloz = () => { if (s.rozlozeniCil > 0) { rozloz(0); koren.querySelector('.m3-posuv input').value = 0; } }; // jádro nepřepíše posuvník, na kterém ještě stojí výběr klávesnice
		scena.rozloz = (t) => { if (t > 0) { chod(false); s.vykon = 0; } rozloz(t); };
		scena.chod = (b) => { if (b) sloz(); chod(b); };
		scena.varianta = (id) => { sloz(); varianta(id); };
		scena.vyber = (id) => { if (OKOLI.includes(id)) sloz(); vyber(id); };
	};
	/** Záběr se s posuvníkem plynule mění, aby kolo neujelo z obrazu ani zčásti rozložené. */
	const zaber = () => { const a = slozene(zive.stav), t = Math.min(1, (zive.stav?.rozlozeniCil ?? 0) / 0.6); return a.map((p, i) => p.map((c, j) => c + (rozlozene[i][j] - c) * t)); };
	/** Dokud kolo není složené, děj čeká na místě. */
	const cekej = (s) => { if (s.rozlozeni > 0.02) { zive.stoji ??= s.cykly; s.cykly = zive.stoji; s.faze = ((s.cykly % 1) + 1) % 1; } else zive.stoji = null; };
	return { ...popis, pripoj, rychlost: 1 / DOBA, otacekNaCyklus: 1, zaber, postav: (n) => { const obnov = postav(n, zive); return (s) => { zive.stav = s; cekej(s); return obnov(s); }; } };
}
export const model = modelPro();
