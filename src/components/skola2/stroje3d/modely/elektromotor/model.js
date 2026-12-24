// Stejnosměrný elektromotor: stavba 3D dílů a jejich pohyb. Ovládání, kameru, řez i rozložení řeší jádro, směry počítá fyzika.js.
import { Shape, ExtrudeGeometry, BoxGeometry, CylinderGeometry, ConeGeometry, TubeGeometry, TorusGeometry, CurvePath, LineCurve3, QuadraticBezierCurve3, CatmullRomCurve3, Vector3, Quaternion, Matrix4, Group, Mesh, InstancedMesh, MeshBasicMaterial } from 'three';
import { POLOMER, KOMUTATOR, MEZERA, KARTACEK, zbytek, stavMotoru, polohaKroku, chod, polohaChodu, rychlostChodu } from './fyzika.js';
import { popis } from './popis.js';

const PI = Math.PI, V = (x, y, z) => new Vector3(x, y, z);
const CERVENA = '#e03131', MODRA = '#1971c2', SILA = '#2f9e44', PROUD = '#e8590c';
const REZ = -0.45; // výška řezu póly
const KZ = [1.75, 2.35]; // komutátor podél osy
const BZ = 2.05; // kartáčky podél osy
const ZD = [0, -2.05, 2.75]; // baterie

/** Lomená čára se zaoblenými rohy. */
function cesta(body, r = 0.12) {
	const c = new CurvePath();
	let z = body[0];
	for (let i = 1; i < body.length - 1; i++) {
		const p = body[i], a = p.clone().sub(body[i - 1]), b = body[i + 1].clone().sub(p), q = Math.min(r, a.length() / 2.2, b.length() / 2.2);
		const od = p.clone().addScaledVector(a.normalize(), -q), k = p.clone().addScaledVector(b.normalize(), q);
		c.add(new LineCurve3(z, od)); c.add(new QuadraticBezierCurve3(od, p, k)); z = k;
	}
	c.add(new LineCurve3(z, body[body.length - 1]));
	return c;
}
const kvadr = (x0, x1, y0, y1, z0, z1) => new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
const valec = (r, z0, z1, d = 32) => new CylinderGeometry(r, r, z1 - z0, d).rotateX(PI / 2).translate(0, 0, (z0 + z1) / 2);

/** Písmena a znaménka tahem štětce, čtou se zepředu (+z). */
const TAHY = {
	N: [[[-0.36, -0.5], [-0.36, 0.5], [0.36, -0.5], [0.36, 0.5]]],
	F: [[[-0.26, -0.5], [-0.26, 0.5], [0.32, 0.5]], [[-0.26, 0.04], [0.2, 0.04]]],
	S: [[[0.34, 0.33], [0.12, 0.5], [-0.16, 0.48], [-0.33, 0.27], [-0.2, 0.07], [0.14, -0.06], [0.34, -0.27], [0.16, -0.48], [-0.14, -0.5], [-0.35, -0.32]]],
	'+': [[[-0.42, 0], [0.42, 0]], [[0, -0.42], [0, 0.42]]],
	'−': [[[-0.42, 0], [0.42, 0]]],
};
function znak(z, vyska, sila = 0.085) {
	return TAHY[z].map((t) => {
		const b = t.map(([x, y]) => V(x, y, 0));
		return new TubeGeometry(z === 'S' ? new CatmullRomCurve3(b) : cesta(b, 0.02), z === 'S' ? 40 : 14, sila, 8).scale(vyska, vyska, vyska * 0.35);
	});
}

function postav(n) {
	// ── 1 stator: podkovovitý magnet, v řezu zmizí horní část pólů ──
	const pol = { kov: 0.1, drsnost: 0.5 }, bila = n.material('stator', '#ffffff', { kov: 0, drsnost: 0.6 });
	for (const [s, barva, tmava, pismeno] of [[-1, CERVENA, '#a61e1e', 'N'], [1, MODRA, '#0b4f8f', 'S']]) {
		const mat = n.material('stator', barva, pol), rezM = n.material('stator', tmava, { kov: 0, drsnost: 0.8 });
		const x = (a, b) => (s > 0 ? [a, b] : [-b, -a]), Z = [-1.2, 1.2];
		n.pridej('stator', kvadr(...x(1.55, 2.7), REZ, 1.4, ...Z), mat, { predni: true });
		n.pridej('stator', kvadr(...x(1.55, 2.7), -2.4, REZ, ...Z), mat);
		n.pridej('stator', kvadr(...x(0, 1.55), -2.4, -1.55, ...Z), mat);
		n.pridej('stator', kvadr(...x(1.57, 2.68), REZ, REZ + 0.004, Z[0] + 0.02, Z[1] - 0.02), rezM);
		for (const g of znak(pismeno, 0.8)) n.pridej('stator', g.translate(s * 2.12, -1.3, 1.2), bila);
		for (const g of znak(pismeno, 1)) n.pridej('stator', g.rotateY((s * PI) / 2).translate(s * 2.7, -1.35, 0), bila);
	}

	// ── otáčivé díly: jedna hřídel, stejný úhel ──
	const rotory = {};
	for (const id of ['civka', 'hridel', 'komutator']) rotory[id] = n.skupina(id);

	// 2 cívka: jeden souvislý vodič, šest závitů kolem jádra; hřídel prochází středem mezi nimi
	const W = [-0.42, -0.3, -0.18, 0.18, 0.3, 0.42], R = POLOMER, ZC = 1.25;
	const zavity = [V(0.4, -0.06, KZ[0] + 0.05), V(0.4, -0.06, 1.55), V(R, W[0], ZC + 0.12)];
	W.forEach((w, i) => {
		zavity.push(V(R, w, -ZC), V(-R, w, -ZC));
		if (i < W.length - 1) zavity.push(V(-R, w, ZC), V(0.6, w, ZC), V(R, W[i + 1], ZC));
		else zavity.push(V(-R, w, ZC + 0.12), V(-0.4, 0.06, 1.55), V(-0.4, 0.06, KZ[0] + 0.05));
	});
	n.pridej('civka', new TubeGeometry(cesta(zavity), 620, 0.052, 7), n.material('civka', '#e8a25a', { kov: 0.55, drsnost: 0.4 }), { v: rotory.civka });
	const jadro = n.material('civka', '#8d979f', { kov: 0.7, drsnost: 0.5 });
	for (const [a, b] of [[-0.5, -0.125], [0.125, 0.5]]) n.pridej('civka', kvadr(-1.08, 1.08, a, b, -1.15, 1.15), jadro, { v: rotory.civka });
	for (const s of [-1, 1]) n.pridej('civka', kvadr(...(s > 0 ? [0.125, 1.08] : [-1.08, -0.125]), -0.126, 0.126, -1.15, 1.15), jadro, { v: rotory.civka });

	// 3 hřídel s ryskou, na které je vidět otáčení
	n.pridej('hridel', valec(0.12, -1.9, 2.85), n.material('hridel', '#c5cbd1', { kov: 1, drsnost: 0.25 }), { v: rotory.hridel });
	const ryska = n.material('hridel', '#2b2a26', { kov: 0.1, drsnost: 0.6 });
	for (const [a, b] of [[-1.88, -1.3], [2.42, 2.84]]) n.pridej('hridel', kvadr(0.09, 0.135, -0.03, 0.03, a, b), ryska, { v: rotory.hridel });

	// 4 komutátor: polovina A patří ke straně A cívky
	const vysec = (r0, r1, a, b) => { const t = new Shape(); t.absarc(0, 0, r1, a, b, false); t.absarc(0, 0, r0, b, a, true); return new ExtrudeGeometry(t, { depth: KZ[1] - KZ[0], bevelEnabled: false, curveSegments: 28 }).translate(0, 0, KZ[0]); };
	for (const [stred, barva] of [[0, '#ffd43b'], [PI, '#f08c00']]) n.pridej('komutator', vysec(0.24, KOMUTATOR, stred - PI / 2 + MEZERA, stred + PI / 2 - MEZERA), n.material('komutator', barva, { kov: 0.45, drsnost: 0.35 }), { v: rotory.komutator });
	n.pridej('komutator', new ExtrudeGeometry((() => { const t = new Shape(); t.absarc(0, 0, 0.24, 0, 2 * PI, false); const d = new Shape(); d.absarc(0, 0, 0.12, 0, 2 * PI, true); t.holes.push(d); return t; })(), { depth: KZ[1] - KZ[0], bevelEnabled: false, curveSegments: 28 }).translate(0, 0, KZ[0]), n.material('komutator', '#f1f3f5', { kov: 0, drsnost: 0.8 }), { v: rotory.komutator });

	// ── 5 kartáčky: konec je vybraný do oblouku podle komutátoru ──
	const uhlik = n.material('kartacky', '#343a40', { kov: 0.2, drsnost: 0.6 }), plisek = n.material('kartacky', '#adb5bd', { kov: 0.85, drsnost: 0.35 });
	for (const s of [-1, 1]) {
		const t = new Shape(), b = Math.asin(KARTACEK / KOMUTATOR);
		t.moveTo(0.95, -KARTACEK); t.lineTo(0.95, KARTACEK);
		for (let i = 0; i <= 8; i++) { const u = b - (2 * b * i) / 8; t.lineTo(KOMUTATOR * Math.cos(u), KOMUTATOR * Math.sin(u)); }
		const g = new ExtrudeGeometry(t, { depth: 0.4, bevelEnabled: false }).translate(0, 0, BZ - 0.2);
		n.pridej('kartacky', s < 0 ? g.rotateZ(PI) : g, uhlik);
		n.pridej('kartacky', kvadr(...(s > 0 ? [0.92, 1.12] : [-1.12, -0.92]), -0.17, 0.17, BZ - 0.27, BZ + 0.27), plisek);
	}

	// ── 6 zdroj: tužková baterie, dva kontakty a vodiče ke kartáčkům ──
	const [, yb, zb] = ZD, baterie = n.skupina('zdroj'), kontakt = n.material('zdroj', '#adb5bd', { kov: 0.85, drsnost: 0.35 });
	baterie.position.set(0, yb, zb);
	const lezi = (r, a, b) => new CylinderGeometry(r, r, b - a, 32).rotateZ(PI / 2).translate((a + b) / 2, 0, 0); // plus je vlevo
	n.pridej('zdroj', lezi(0.36, -0.5, 1), n.material('zdroj', '#69b87a', { kov: 0.1, drsnost: 0.45 }), { v: baterie });
	n.pridej('zdroj', lezi(0.36, -1, -0.5), n.material('zdroj', '#ffd43b', { kov: 0.3, drsnost: 0.4 }), { v: baterie });
	n.pridej('zdroj', lezi(0.13, -1.12, -1), kontakt, { v: baterie });
	n.pridej('zdroj', lezi(0.3, 1, 1.04), kontakt, { v: baterie });
	const inkoust = n.material('zdroj', '#2b2a26', { kov: 0, drsnost: 0.7 });
	for (const ry of [0, PI]) for (const [z, x] of [['+', -0.75], ['−', 0.7]]) for (const g of znak(z, 0.36, 0.13)) n.pridej('zdroj', g.translate(ry ? -x : x, 0, 0.36).rotateY(ry), inkoust, { v: baterie });
	const vodice = [];
	for (const s of [-1, 1]) {
		n.pridej('zdroj', kvadr(...(s > 0 ? [1.12, 1.18] : [-1.18, -1.12]), yb - 0.3, yb + 0.3, zb - 0.25, zb + 0.25), kontakt);
		const c = cesta([V(s * 1.18, yb, zb), V(s * 1.42, yb, zb), V(s * 1.42, 0, BZ), V(s * 1.12, 0, BZ)], 0.2);
		vodice.push(c);
		n.pridej('zdroj', new TubeGeometry(c, 40, 0.05, 8), n.material('zdroj', '#495057', { kov: 0.1, drsnost: 0.5 }));
	}

	// ── efekty ──────────────────────────────────────────────────────────────
	const plocha = (b) => new MeshBasicMaterial({ color: b });
	/** Šipka ze začátku ve směru +y délky d. */
	const sipka = (d, r, mat, matHrot = mat) => { const g = new Group(), h = r * 4.2; g.add(new Mesh(new CylinderGeometry(r, r, d - h, 12).translate(0, (d - h) / 2, 0), mat), new Mesh(new ConeGeometry(r * 2.4, h, 18).translate(0, d - h / 2, 0), matHrot)); return g; };

	// indukční čáry od N k S
	const pole = n.efekt(new Group()), dolniPole = n.efekt(new Group()), seda = plocha('#868e96'), tmavseda = plocha('#495057');
	for (const y of [1.15, 0, -1.3]) for (const z of [-0.8, 0.8]) {
		if (y === 0 && z < 0) continue;
		const g = sipka(3.06, 0.022, seda, tmavseda);
		g.children[1].geometry = new ConeGeometry(0.085, 0.24, 14).translate(0, 2.94, 0);
		g.rotation.z = -PI / 2; g.position.set(-1.53, y, y === 0 ? 1.42 : z);
		(y < REZ ? dolniPole : pole).add(g);
	}

	// síly na obě strany cívky
	const zelena = plocha(SILA), sily = ['A', 'B'].map((jmeno) => {
		const g = n.efekt(new Group()), telo = sipka(1.15, 0.085, zelena), f = new Group();
		for (const t of znak('F', 0.36, 0.12)) f.add(new Mesh(t, zelena));
		g.name = 'sila' + jmeno; g.add(telo, f);
		return { jmeno, g, telo, f };
	});

	// proud: šipky, které jedou vodičem; dráha je zadaná od plus pólu při zapojeni = 1
	const kuzel = new ConeGeometry(0.15, 0.36, 14), oranz = plocha(PROUD);
	const proudnice = (c, pocet, rodic, nesmi = () => false) => { const m = new InstancedMesh(kuzel, oranz, pocet); m.frustumCulled = false; rodic.add(m); return { c, pocet, m, nesmi, delka: c.getLength() }; };
	const pevne = n.efekt(new Group()), otacive = n.efekt(new Group());
	pevne.name = 'proudVodice'; otacive.name = 'proudCivka';
	const vedeni = vodice.map((c) => proudnice(c, 5, pevne)); // od baterie ke kartáčku
	const smycka = proudnice(cesta([V(0.4, 0, KZ[0]), V(0.4, 0, 1.55), V(R, 0, ZC + 0.1), V(R, 0, -ZC), V(-R, 0, -ZC), V(-R, 0, ZC + 0.1), V(-0.4, 0, 1.55), V(-0.4, 0, KZ[0])]), 12, otacive, (p) => Math.abs(p.x) < 0.42);
	const nahoru = V(0, 1, 0), q = new Quaternion(), mat = new Matrix4(), jedna = V(1, 1, 1), nula = V(0, 0, 0), t1 = V(0, 0, 0);
	const posun = (p, smer, cas) => {
		for (let i = 0; i < p.pocet; i++) {
			const f = ((((i + 0.5) / p.pocet + (smer * cas * 0.55) / p.delka) % 1) + 1) % 1, b = p.c.getPointAt(f);
			q.setFromUnitVectors(nahoru, t1.copy(p.c.getTangentAt(f)).multiplyScalar(smer).normalize());
			p.m.setMatrixAt(i, mat.compose(b, q, p.nesmi(b) ? nula : jedna.setScalar(Math.min(1, f * 9, (1 - f) * 9))));
		}
		p.m.instanceMatrix.needsUpdate = true;
	};

	// kam se rotor otáčí
	const toceni = n.efekt(new Group()), cerna = plocha('#2b2a26'), OB = 1.72;
	toceni.name = 'toceni';
	toceni.add(new Mesh(new TorusGeometry(OB, 0.045, 8, 40, PI / 3).rotateZ(PI / 3), cerna), new Mesh(new ConeGeometry(0.15, 0.34, 14).rotateZ(PI / 6 + PI / 2).translate(OB * Math.cos((2 * PI) / 3), OB * Math.sin((2 * PI) / 3), 0), cerna));
	toceni.position.z = 0.9;

	// ── stav nad rámec jádra: zapojení zdroje a dráha otáčení ──
	let zapojeni = 1, draha = chod(polohaKroku(0, 1), 0, 1, 1), okamzik = null, uhel = polohaKroku(0, 1), min = null, st = stavMotoru(uhel, 1, false), brzdi = false;
	const tl = pripojTlacitko(() => { obrat(); n.prekresli(); });
	function obrat() {
		const jede = min && (min.vykon > 0 || min.bezi), u = min?.uhel ?? 0;
		const v = okamzik ? 0 : jede ? rychlostChodu(draha, u) : -zapojeni;
		zapojeni = -zapojeni;
		if (okamzik) okamzik = { odchylka: zbytek(uhel - polohaKroku(u, zapojeni)), cas: min.cas };
		else draha = chod(uhel, u, v, zapojeni);
		tl.ukaz(zapojeni < 0);
	}

	n.popisek('proud teď neteče', [-2.15, -2.7, 1.2], '#495057', (s) => s.proud && s.rozlozeni < 0.02 && stav.zapnuto && !st.tece);
	n.popisek('síly teď rotor brzdí', [-2.15, -2.7, 1.2], '#237a35', (s) => s.proud && s.rozlozeni < 0.02 && st.tece && brzdi);
	const stav = { zapnuto: false };

	function obnov(s) {
		const stoji = !s.bezi && s.vykon === 0, krok = popis.kroky[s.krok];
		if (min && s.krok !== min.krok && s.krok === 4) obrat();
		// okamžik kroku: rotor vede jádro podle fáze, nejdřív plynule dojede do správné polohy
		const zmena = min && (s.krok !== min.krok || (min.vykon === 0 && !min.bezi && s.cykly !== min.cykly));
		if (okamzik && (!stoji || !krok?.faze)) { okamzik = null; draha = chod(uhel, s.uhel, zapojeni, zapojeni); }
		else if (!okamzik && stoji && krok?.faze && zmena) okamzik = { odchylka: zbytek(uhel - polohaKroku(s.uhel, zapojeni)), cas: s.cas };
		if (min && min.vykon === 0 && s.vykon > 0 && draha.v0 !== draha.v1) draha = chod(uhel, s.uhel, zapojeni, zapojeni); // rozjezd z klidu
		uhel = okamzik ? polohaKroku(s.uhel, zapojeni) + okamzik.odchylka * (s.omezeny ? 0 : 1 - Math.min(1, (s.cas - okamzik.cas) / 0.5)) : polohaChodu(draha, s.uhel);
		stav.zapnuto = s.bezi || !!okamzik || (s.omezeny && stoji && s.krok >= 0);
		st = stavMotoru(uhel, zapojeni, stav.zapnuto);
		const v = okamzik ? zapojeni : rychlostChodu(draha, s.uhel);
		brzdi = st.moment * v < -1e-6;
		min = { krok: s.krok, cykly: s.cykly, uhel: s.uhel, vykon: s.vykon, bezi: s.bezi, cas: s.cas };

		for (const id in rotory) rotory[id].rotation.z = uhel;
		baterie.rotation.y = zapojeni > 0 ? 0 : PI;

		const videt = s.proud && s.rozlozeni < 0.02;
		dolniPole.visible = videt; pole.visible = videt && !s.rez;
		pevne.visible = otacive.visible = videt && st.tece;
		if (videt && st.tece) {
			posun(vedeni[0], zapojeni, s.cas); posun(vedeni[1], -zapojeni, s.cas);
			posun(smycka, -st.proudA, s.cas); // dráha vede stranou A dozadu
			otacive.rotation.z = uhel;
		}
		for (const { jmeno, g, telo, f } of sily) {
			g.visible = videt && st.tece;
			if (!g.visible) continue;
			const { misto, sila } = st[jmeno], k = Math.sign(sila[1]);
			g.position.set(misto[0], misto[1] + 0.12 * k, ZC + 0.2);
			telo.quaternion.setFromUnitVectors(nahoru, t1.set(...sila).normalize());
			f.position.set(misto[0] > 0 ? 0.4 : -0.4, 0.78 * k, 0);
		}
		toceni.visible = videt && (!stoji || !!okamzik) && Math.abs(v) > 0.05;
		toceni.scale.x = v < 0 ? -1 : 1;
	}
	obnov.stavMotoru = () => ({ uhel, zapojeni, v: okamzik ? zapojeni : rychlostChodu(draha, min.uhel), ...st, zapnuto: stav.zapnuto });
	model.zkouska = obnov.stavMotoru;
	return obnov;
}

/** Tlačítko pro obrácení proudu. Patří jen elektromotoru, jádro o něm neví. */
function pripojTlacitko(klepnuti) {
	const koren = document.querySelector('[data-m3="elektromotor"]'), rada = koren.querySelector('.m3-ovladani');
	rada.querySelector('.em-obrat')?.remove();
	rada.querySelector('style')?.remove();
	const styl = document.createElement('style'); // telefon: čtyři tlačítka na jednom řádku, aby byl model vidět i při tažení posuvníku
	styl.textContent = '@media(max-width:640px){[data-m3="elektromotor"] .m3-ovladani{gap:.3rem}[data-m3="elektromotor"] .m3-ovladani>button{padding:.3rem .32rem;font-size:.92rem}}';
	rada.append(styl);
	const b = document.createElement('button');
	b.type = 'button'; b.className = 'em-obrat'; b.textContent = 'Obrátit proud'; b.setAttribute('aria-pressed', 'false');
	rada.querySelector('.m3-posuv').before(b);
	b.addEventListener('click', klepnuti);
	return { ukaz: (ano) => b.setAttribute('aria-pressed', String(ano)) };
}

export const model = { ...popis, rychlost: 0.4, otacekNaCyklus: 1, postav };
