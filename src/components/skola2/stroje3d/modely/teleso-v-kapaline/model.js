// Těleso v kapalině: stavba 3D dílů a kreslení. Rozměry, děj a síly počítá fyzika.js.
import { BoxGeometry, CylinderGeometry, ConeGeometry, SphereGeometry, TorusGeometry, TubeGeometry, PlaneGeometry, BufferGeometry, Float32BufferAttribute, CatmullRomCurve3, Mesh, Group, MeshBasicMaterial, CanvasTexture, SRGBColorSpace, Vector3, Color } from 'three';
import * as F from './fyzika.js';
import { popisPro } from './popis.js';

const PI = Math.PI, SEDA = new Color('#ccd2d8'), NAHORU = new Vector3(0, 1, 0);
const BARVA_VODY = { voda: '#4dabf7', slana: '#2f86c9' };
const G = '#d6263c', VZ = '#1056a8', TLAK = '#7048e8', PUVODNI = '#c2410c';
const box = (x0, x1, y0, y1, z0, z1) => new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
const jmeno = (o, n) => { o.name = n; return o; };

/** Společné věci všech tří scén: průhledné materiály, šipky, nádoba. */
function dilna(n) {
	const stav = { sily: true }, materialy = [], pruhledne = [], mat = { kov: 0, drsnost: 0.6 };
	const material = (id, b, o = mat) => { const m = n.material(id, b, o); materialy.push([id, m]); return m; };
	const pruhledny = (id, b, kryti) => { const m = material(id, b, { kov: 0, drsnost: 0.2 }); pruhledne.push([m, kryti]); return m; };
	/** Průhledný díl: klepnutí vybere nejdřív to, co je vidět za ním. */
	const zaSklem = (o, dal, poradi) => { o.renderOrder = poradi; o.raycast = (r, z) => { const od = z.length; Mesh.prototype.raycast.call(o, r, z); for (let i = od; i < z.length; i++) z[i].distance += dal; }; return o; };
	/** Šipka od počátku vzhůru, dlouhá přesně `delka`. Síly se kreslí i přes tělesa, aby bylo vidět působiště. */
	const sipka = (barva, r, hrot, pres = 0) => {
		const m = new MeshBasicMaterial({ color: barva, ...(pres && { transparent: true, depthTest: false, depthWrite: false }) }), g = new Group();
		const d = new Mesh(new CylinderGeometry(r, r, 1, 14).translate(0, 0.5, 0), m), h = new Mesh(new ConeGeometry(r * 2.4, 1, 18).translate(0, -0.5, 0), m);
		g.add(d, h);
		if (pres) { const b = new Mesh(new SphereGeometry(r * 1.5, 14, 10), m); g.add(b); g.children.forEach((o) => (o.renderOrder = pres)); }
		g.delka = (l) => { const k = Math.min(hrot, l * 0.6); g.visible = l > 1e-3; g.userData.delka = l; h.scale.y = k; h.position.y = l; d.scale.y = Math.max(l - k * 0.95, 1e-4); };
		return n.efekt(g);
	};
	const sila = (nazev, b, r, pres) => { const g = jmeno(sipka(b, r, 0.2, pres), nazev); if (nazev.startsWith('Fg')) g.rotation.z = PI; return g; };
	/** Hranatá skleněná nádoba s kapalinou. */
	const nadoba = (nx, nz, okraj, spodek = -0.16) => {
		const s = 0.05, sklo = pruhledny('nadoba', '#b9d3e3', 0.13), hrana = material('nadoba', '#5c6670', { kov: 0.2, drsnost: 0.45 }), t = 0.035, X = nx + s, Z = nz + s;
		for (const g of [box(-X, X, 0, okraj, nz, Z), box(-X, X, 0, okraj, -Z, -nz), box(-X, -nx, 0, okraj, -nz, nz), box(nx, X, 0, okraj, -nz, nz)]) zaSklem(n.pridej('nadoba', g, sklo), 200, 3);
		for (const x of [-X, X]) for (const z of [-Z, Z]) { const o = n.pridej('nadoba', box(x - t, x + t, 0, okraj, z - t, z + t), hrana); if (z < 0) zaSklem(o, 150, 0); }
		for (const z of [-Z, Z]) n.pridej('nadoba', box(-X - t, X + t, okraj - t, okraj + t, z - t, z + t), hrana);
		for (const x of [-X, X]) n.pridej('nadoba', box(x - t, x + t, okraj - t, okraj + t, -Z, Z), hrana);
		jmeno(zaSklem(n.pridej('nadoba', box(-X - 0.1, X + 0.1, spodek, 0, -Z - 0.1, Z + 0.1), hrana), 150, 0), 'dno'); // vidět je přes vodu, klepnutí tam patří vodě
		const vm = pruhledny('voda', BARVA_VODY.voda, 0.42), voda = jmeno(zaSklem(n.pridej('voda', box(-nx, nx, 0, 1, -nz, nz), vm), 100, 1), 'voda');
		const cara = material('voda', '#0b4a86'), okrajVody = n.skupina('voda'), c = 0.018;
		for (const g of [box(-nx, nx, -c, c, nz - c, nz + c), box(-nx, nx, -c, c, -nz - c, -nz + c), box(-nx - c, -nx + c, -c, c, -nz, nz), box(nx - c, nx + c, -c, c, -nz, nz)]) n.pridej('voda', g, cara, { v: okrajVody });
		return { hladina(H) { voda.scale.y = H; okrajVody.position.y = H; }, barva(v) { vm.userData.barva.set(BARVA_VODY[v]); } };
	};
	/** Vrstva mezi původní a novou hladinou = vytlačená kapalina. */
	const vrstva = (tvar) => { const o = n.efekt(jmeno(new Mesh(tvar, new MeshBasicMaterial({ color: '#0b3f86', transparent: true, opacity: 0.45, depthWrite: false })), 'vytlacena')); o.renderOrder = 2; o.nastav = (a, b, videt) => { o.visible = videt && b - a > 1e-4; o.position.y = a; o.scale.y = Math.max(b - a, 1e-4); }; return o; };
	/** Volá se v každém snímku: jádro barvy a průhlednost přepisuje. */
	let minule = null;
	const srovnej = (s) => {
		// šipky sil jen za chodu a v kroku (i dojetém), ne po Zastavit; na úplném začátku jsou vidět. Díl vybraný uprostřed kroku nechá krok dojet, proto se pohyb pozná z cyklů.
		const jede = minule !== null && s.cykly !== minule; minule = s.cykly;
		stav.sily = jede || s.krok >= 0 || s.bezi || s.vykon > 0 || s.cykly === 0;
		for (const [m, kryti] of pruhledne) { if (!m.transparent) { m.transparent = true; m.needsUpdate = true; } m.opacity = kryti; m.depthWrite = false; }
		for (const [id, m] of materialy) { const vyb = s.vybrane.includes(id); m.color.copy(m.userData.barva); if (s.vybrane.length && !vyb && id !== 'voda') m.color.lerp(SEDA, 0.25); if (id === 'voda') m.emissiveIntensity = 0; }
		return jede; // po posledním pohybu ještě jeden snímek, ať šipky zmizí
	};
	/** Bod bez trojúhelníku: nekreslí se, jen drží místo v záběru. */
	const misto = (id, m, ...b) => { const h = new BufferGeometry(); h.setAttribute('position', new Float32BufferAttribute(b.flat(), 3)); h.setIndex([]); n.pridej(id, h, m); };
	return { stav, material, pruhledny, zaSklem, sipka, sila, nadoba, vrstva, srovnej, misto };
}

// ── 1. těleso na siloměru ───────────────────────────────────────────────────
function postavSilomer(n, zive) {
	const D = dilna(n), T = F.T, nad = D.nadoba(T.nx, T.nz, T.okraj);
	const teleso = n.skupina('teleso'), mt = D.material('teleso', '#f2a531', { kov: 0, drsnost: 0.7 });
	jmeno(n.pridej('teleso', box(-T.x, T.x, 0, T.h, -T.z, T.z), mt, { v: teleso }), 'teleso');

	// siloměr: ručička a háček visí na pružině, deska se stupnicí je na posuvném rameni stojanu
	const kov = D.material('silomer', '#8d99a6', { kov: 0.6, drsnost: 0.35 }), bila = D.material('silomer', '#fffaf0'), tmava = D.material('silomer', '#2b2a26'), oranz = D.material('silomer', '#e8590c');
	const spodni = n.skupina('silomer'), horni = n.skupina('silomer'), S = { tyc: 0.98, nula: 0.24, deska: 1.12 }, vs = { v: spodni }, vh = { v: horni };
	n.pridej('silomer', new CylinderGeometry(0.014, 0.014, T.provazek, 8).translate(0, T.provazek / 2, 0), tmava, vs);
	n.pridej('silomer', new TorusGeometry(0.06, 0.02, 8, 20).translate(0, T.provazek, 0), kov, vs);
	n.pridej('silomer', new CylinderGeometry(0.022, 0.022, S.tyc - 0.05, 10).translate(0, T.provazek + 0.05 + S.tyc / 2, 0), kov, vs);
	jmeno(n.pridej('silomer', box(-0.2, 0.2, -0.022, 0.022, 0.03, 0.07).translate(0, T.provazek + S.tyc, 0), oranz, vs), 'rucicka');
	n.pridej('silomer', box(-0.27, 0.27, -S.deska, 0, -0.1, -0.04), bila, vh);
	for (const x of [-0.29, 0.29]) n.pridej('silomer', box(x - 0.03, x + 0.03, -S.deska, 0, -0.12, 0.02), kov, vh);
	for (const y of [0, -S.deska]) n.pridej('silomer', box(-0.32, 0.32, y - 0.03, y + 0.03, -0.12, 0.02), kov, vh);
	for (let i = 0; i <= 10; i++) jmeno(n.pridej('silomer', box(i % 5 ? 0.1 : 0.02, 0.25, -0.007, 0.007, -0.04, -0.03).translate(0, -S.nula - i * 10 * T.pruzina, 0), tmava, vh), 'dilek-' + i * 10);
	const zavity = []; for (let i = 0; i <= 90; i++) { const u = (i / 90) * 9 * 2 * PI; zavity.push(new Vector3(0.075 * Math.cos(u), -i / 90, 0.075 * Math.sin(u))); }
	const pruzina = n.pridej('silomer', new TubeGeometry(new CatmullRomCurve3(zavity), 220, 0.014, 6), kov, vh);
	const SX = T.nx + 0.55, SV = 6.05; // stojan
	n.pridej('silomer', new CylinderGeometry(0.06, 0.06, SV + 0.1, 16).translate(SX, (SV - 0.1) / 2, 0), kov); n.pridej('silomer', box(SX - 0.4, SX + 0.4, -0.16, -0.06, -0.75, 0.75), kov);
	n.pridej('silomer', box(-0.08, SX + 0.12, 0.03, 0.15, -0.06, 0.06), kov, vh); n.pridej('silomer', box(SX - 0.13, SX + 0.13, -0.05, 0.23, -0.13, 0.13), oranz, vh);

	// ── šipky ──
	const Fvz = D.sila('Fvz', VZ, 0.085, 10), Fg = D.sila('Fg', G, 0.05, 11), tlak = [];
	const sten = (nazev, mista, smer) => { for (const m of mista) { const g = jmeno(D.sipka(TLAK, 0.032, 0.13), 'tlak-' + nazev); g.quaternion.setFromUnitVectors(NAHORU, new Vector3(...smer)); g.userData.misto = m; g.userData.smer = new Vector3(...smer); tlak.push(g); } };
	const rada = (a, b) => a.flatMap((x) => b.map((y) => [x, y])), X4 = [-0.6, -0.25, 0.25, 0.6], Z2 = [-0.32, 0.32], Y2 = [0.25, 0.75];
	sten('dole', rada(X4, Z2).map(([x, z]) => [x, 0, z]), [0, 1, 0]); sten('nahore', rada(X4, Z2).map(([x, z]) => [x, T.h, z]), [0, -1, 0]);
	sten('vlevo', rada(Y2, Z2).map(([y, z]) => [-T.x, y, z]), [1, 0, 0]); sten('vpravo', rada(Y2, Z2).map(([y, z]) => [T.x, y, z]), [-1, 0, 0]);
	sten('vpredu', rada([-0.4, 0.4], Y2).map(([x, y]) => [x, y, T.z]), [0, 0, -1]); sten('vzadu', rada([-0.4, 0.4], Y2).map(([x, y]) => [x, y, -T.z]), [0, 0, 1]);
	const pas = D.vrstva(box(-T.nx, T.nx, 0, 1, -T.nz, T.nz));
	const stara = n.efekt(jmeno(new Mesh(box(-T.nx - 0.06, T.nx + 0.06, -0.015, 0.015, T.nz + 0.05, T.nz + 0.07), new MeshBasicMaterial({ color: PUVODNI })), 'puvodni')); stara.position.y = T.H0;

	// ── popisky ──
	let q = F.silomer(0, 'voda');
	const krok = (s) => s.krok + 1, cisla = (s) => s.varianta === 'voda' || !q.d, sily = (s) => D.stav.sily && krok(s) !== 3;
	const popisek = (text, barva, kde, kdy) => n.popisek(text, [0, 0, 0], barva, function (s) { const [x, y] = kde(); this.misto.set(x, y, T.z); return kdy(s); });
	const uFg = () => [-0.72, q.teziste - T.Fg * T.sila + 0.12], uFvz = () => [1.4, q.y + T.h + 0.42], uSil = () => [-1.05, horni.position.y - S.nula - q.F * T.pruzina + 0.18];
	popisek('F<sub>g</sub> = 70 N', G, uFg, sily);
	popisek('F<sub>vz</sub> = 30 N', VZ, uFvz, (s) => sily(s) && q.cele && cisla(s)); popisek('F<sub>vz</sub>', VZ, uFvz, (s) => sily(s) && q.d > 0.12 && !(q.cele && cisla(s)));
	popisek('siloměr 70 N', '#a84300', uSil, () => !q.d); popisek('siloměr 40 N', '#a84300', uSil, (s) => q.cele && cisla(s)); popisek('méně než 40 N', '#a84300', uSil, (s) => q.cele && !cisla(s));
	popisek('shora menší tlak', TLAK, () => [-1.25, q.y + T.h + 0.42], (s) => krok(s) === 3 && q.cele); popisek('zdola větší tlak', TLAK, () => [-1.25, q.y - 0.42], (s) => krok(s) === 3 && q.cele);
	popisek('vytlačená voda 30 N', '#0b3f86', () => [-2.1, q.H + 0.32], (s) => krok(s) === 5 && cisla(s)); popisek('vytlačená slaná voda', '#0b3f86', () => [-2.1, q.H + 0.32], (s) => krok(s) === 5 && !cisla(s));

	return function obnov(s) {
		zive.stav = s; q = F.silomer(s.faze, s.varianta); nad.barva(s.varianta); const jede = D.srovnej(s);
		teleso.position.y = q.y; spodni.position.y = q.y + T.h;
		const natazeni = q.F * T.pruzina, rucicka = q.y + T.h + T.provazek + S.tyc;
		horni.position.y = rucicka + S.nula + natazeni; pruzina.scale.y = S.nula + natazeni;
		nad.hladina(q.H); pas.nastav(T.H0, q.H, true); stara.visible = q.d > 1e-3;
		Fg.position.set(0, q.teziste, 0); Fg.delka(sily(s) ? T.Fg * T.sila : 0); Fvz.position.set(0, q.tezisteVody, 0); Fvz.delka(sily(s) ? q.Fvz * T.sila : 0);
		for (const g of tlak) { const [x, y, z] = g.userData.misto, h = q.H - q.y - y, l = !D.stav.sily || krok(s) === 5 || !q.d ? 0 : Math.max(0, h) * q.r * T.tlak; g.position.set(x, q.y + y, z).addScaledVector(g.userData.smer, -l); g.delka(l); }
		return jede;
	};
}

// ── 2. tři kvádry ───────────────────────────────────────────────────────────
function postavKvadry(n, zive, sily) {
	const D = dilna(n), P = F.P, nad = D.nadoba(P.nx, P.nz, P.okraj, sily ? -1.05 : -0.16), barvy = { drevo: '#e08a3c', stejny: '#51b36b', hlinik: '#b9c2ca' };
	const tyc = D.material('drzaky', '#5c6670', { kov: 0.5, drsnost: 0.4 }), prisavka = D.material('drzaky', '#e8590c'), K = P.drzak;
	const kusy = F.KVADRY.map((id) => {
		const g = n.skupina(id), x = P.x[id], v = { v: g }, m = D.material(id, barvy[id], id === 'hlinik' ? { kov: 0.45, drsnost: 0.4 } : { kov: 0, drsnost: 0.7 });
		g.position.x = x; jmeno(n.pridej(id, box(-P.a, P.a, 0, P.h, -P.a, P.a), m, v), id);
		const d = n.skupina('drzaky'); d.position.x = x;
		jmeno(n.pridej('drzaky', new CylinderGeometry(K.rd, K.rd, K.hd, 24).translate(0, K.hd / 2, 0), prisavka, { v: d }), 'prisavka-' + id); n.pridej('drzaky', new CylinderGeometry(K.r, K.r, K.delka, 12).translate(0, K.hd + K.delka / 2, 0), tyc, { v: d });
		return { g, d, x, Fvz: sily && D.sila('Fvz-' + id, VZ, 0.075, 10), Fg: sily && D.sila('Fg-' + id, G, 0.045, 11) };
	});
	let q = F.plovani(0, 'voda');
	const HUST = { drevo: 'dřevo<br>700 kg/m³', stejny: '<br>1 000 kg/m³', hlinik: 'hliník<br>2 700 kg/m³' };
	F.KVADRY.forEach((id, i) => {
		n.popisek(HUST[id].replace(/^<br>/, ''), [P.x[id] - (id === 'stejny' ? 0.12 : 0), P.okraj + 0.75, 0], '#2b2a26', () => true);
		if (!sily) return;
		const videt = (s) => D.stav.sily && s.krok !== 0, pop = (t, b, y) => n.popisek(t, [P.x[id] + 0.42, 0, P.a], b, function (s) { this.misto.y = y(q.kvadry[i]); return videt(s); });
		pop('F<sub>vz</sub>', VZ, (k) => k.tezisteVody + k.Fvz * P.sila + 0.16); pop('F<sub>g</sub>', G, (k) => k.teziste - k.Fg * P.sila + 0.1);
	});
	return function obnov(s) {
		zive.stav = s; q = F.plovani(s.faze, s.varianta); nad.barva(s.varianta); const jede = D.srovnej(s); nad.hladina(q.H);
		kusy.forEach((o, i) => {
			const k = q.kvadry[i]; o.g.position.y = k.y; o.d.position.y = q.drzaky[i];
			if (!sily) return;
			const jde = D.stav.sily && s.krok !== 0; // první krok porovnává jen velikost
			o.Fg.position.set(o.x, k.teziste, 0); o.Fg.delka(jde ? k.Fg * P.sila : 0); o.Fvz.position.set(o.x, k.tezisteVody, 0); o.Fvz.delka(jde ? k.Fvz * P.sila : 0);
		});
		return jede;
	};
}

// ── 3. odměrný válec ────────────────────────────────────────────────────────
function cislice(text) {
	const c = document.createElement('canvas'); c.width = 128; c.height = 64;
	const k = c.getContext('2d'); k.font = 'bold 50px Arial, sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.lineWidth = 10; k.lineJoin = 'round'; k.strokeStyle = '#ffffff'; k.strokeText(text, 64, 34); k.fillStyle = '#2b2a26'; k.fillText(text, 64, 34);
	const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t;
}
function postavValec(n, zive) {
	const D = dilna(n), O = F.O, R = O.R, sklo = D.pruhledny('valec', '#b9d3e3', 0.16), hrana = D.material('valec', '#5c6670', { kov: 0.2, drsnost: 0.45 }), cerna = D.material('valec', '#2b2a26');
	const vnejsi = R + O.sklo, trubka = D.zaSklem(n.pridej('valec', new CylinderGeometry(vnejsi, vnejsi, O.okraj, 64, 1, true).translate(0, O.okraj / 2, 0), sklo), 200, 3); trubka.name = 'sklo';
	n.pridej('valec', new TorusGeometry(vnejsi, 0.035, 10, 64).rotateX(PI / 2).translate(0, O.okraj, 0), hrana); jmeno(D.zaSklem(n.pridej('valec', new CylinderGeometry(1.45, 1.55, 0.18, 6).translate(0, -0.09, 0), hrana), 150, 0), 'dno');
	// stupnice: oblouky na skle od levého obrysu (tam se dívá oko) dopředu
	for (let ml = 0; ml <= O.rozsah; ml += O.dilek) {
		const velky = ml % 50 === 0, uhel = velky ? 0.95 : 0.6; // oblouk v rovině xz od úhlu PI (vlevo) k divákovi
		jmeno(n.pridej('valec', new TorusGeometry(vnejsi + 0.005, velky ? 0.017 : 0.01, 5, 24, uhel).rotateX(PI / 2).rotateY(PI).translate(0, ml * O.ml, 0), cerna), 'dilek-' + ml);
		if (velky && ml) { const u = PI - uhel - 0.2, m = D.pruhledny('valec', '#ffffff', 1), o = n.pridej('valec', new PlaneGeometry(0.52, 0.26).rotateY(PI / 2 - u).translate((vnejsi + 0.03) * Math.cos(u), ml * O.ml, (vnejsi + 0.03) * Math.sin(u)), m); m.map = cislice(String(ml)); o.renderOrder = 4; }
	}
	const vm = D.pruhledny('voda', BARVA_VODY.voda, 0.42), voda = jmeno(D.zaSklem(n.pridej('voda', new CylinderGeometry(R, R, 1, 64).translate(0, 0.5, 0), vm), 100, 1), 'voda');
	const okraj = n.pridej('voda', new TorusGeometry(R, 0.018, 8, 64).rotateX(PI / 2), D.material('voda', '#0b4a86'));

	// kámen na provázku, provázek se odvíjí z klacíku položeného na okraji válce
	const kamen = n.skupina('kamen'), kg = new BufferGeometry(); kg.setAttribute('position', new Float32BufferAttribute(F.KAMEN.b.flat(), 3)); kg.setIndex(F.KAMEN.t.flat()); kg.computeVertexNormals();
	jmeno(n.pridej('kamen', kg, D.material('kamen', '#a1887f', { kov: 0, drsnost: 0.95 }), { v: kamen }), 'kamen');
	const nit = D.material('kamen', '#495057'), rk = 0.07, yk = O.okraj + 0.035 + rk, klacik = n.skupina('kamen'); klacik.position.set(-rk, yk, 0);
	n.pridej('kamen', new CylinderGeometry(rk, rk, 2.7, 14).rotateX(PI / 2), D.material('kamen', '#b08455'), { v: klacik }); n.pridej('kamen', box(-0.02, 0.02, rk - 0.01, rk + 0.02, -1.35, 1.35), D.material('kamen', '#6d4c2f'), { v: klacik });
	const provazek = jmeno(n.pridej('kamen', new CylinderGeometry(0.012, 0.012, 1, 8).translate(0, -0.5, 0), nit), 'provazek'); provazek.position.y = yk;
	const vrchKamene = Math.max(...F.KAMEN.b.map((p) => p[1]));

	// oko a přímka pohledu
	const oko = n.skupina('oko'), rO = 0.36; // osa x míří tam, kam se oko dívá
	n.pridej('oko', new SphereGeometry(rO, 32, 24), D.material('oko', '#fffaf0', { kov: 0, drsnost: 0.35 }), { v: oko });
	const kruh = (r, d, b) => n.pridej('oko', new SphereGeometry(rO + d, 32, 8, 0, 2 * PI, 0, Math.asin(r / rO)).rotateZ(-PI / 2), D.material('oko', b, { kov: 0, drsnost: 0.3 }), { v: oko }); kruh(0.25, 0.008, '#4263eb'); kruh(0.13, 0.016, '#17181a');
	n.pridej('oko', new SphereGeometry(rO + 0.03, 32, 12, 0, 2 * PI, 0, PI * 0.42).rotateZ(PI / 2), D.material('oko', '#e8b58f'), { v: oko }); // víčko je vzadu, ať je vidět, kam se oko dívá
	const paprsek = n.efekt(jmeno(new Mesh(new CylinderGeometry(0.02, 0.02, 1, 8).translate(0, 0.5, 0), new MeshBasicMaterial({ color: '#e8590c', transparent: true, depthTest: false })), 'pohled')); paprsek.renderOrder = 9;
	const znacka = n.efekt(jmeno(new Mesh(new SphereGeometry(0.075, 16, 12), new MeshBasicMaterial({ color: '#e8590c', transparent: true, depthTest: false })), 'cteni')); znacka.renderOrder = 10;
	const pas = D.vrstva(new CylinderGeometry(R, R, 1, 64).translate(0, 0.5, 0));

	let q = F.valec(0, 'zprima'); const smer = new Vector3();
	const vedle = (text, barva, y, kdy, x = 1.95) => n.popisek(text, [x, 0, 0], barva, function (s) { this.misto.y = y(); return kdy(s); });
	vedle('V₁ = 120 ml', '#a84300', () => O.V1 * O.ml, (s) => q.ml < O.V1 + 1e-6 || s.krok === 3); vedle('V₂ = 160 ml', '#a84300', () => q.H + 0.2, () => q.cele); vedle('V = 40 ml', '#0b3f86', () => (q.H + O.V1 * O.ml) / 2 + 0.1, (s) => s.krok === 3 && q.cele);
	const uOka = (text, v) => n.popisek(text, [O.oko.x + (v === 'zdola' ? 0 : 0.35), 0, 0], v === 'zprima' ? '#2b7a3d' : '#c2183a', function (s) { this.misto.y = q.oko[1] + 0.68; return s.varianta === v; });
	uOka('čte víc', 'shora'); uOka('čte méně', 'zdola'); uOka('čte správně', 'zprima');

	return function obnov(s) {
		zive.stav = s; q = F.valec(s.faze, s.varianta); D.srovnej(s);
		voda.scale.y = q.H; okraj.position.y = q.H; kamen.position.y = q.y;
		const konec = q.y + vrchKamene - 0.03; provazek.scale.y = yk - konec; klacik.rotation.z = -(yk - konec) / rk; // odvíjí se bez prokluzu
		oko.position.set(q.oko[0], q.oko[1], 0); smer.set(-q.oko[0], q.H - q.oko[1], 0); const l = smer.length(); smer.normalize();
		oko.rotation.z = Math.atan2(smer.y, smer.x); paprsek.position.copy(oko.position).addScaledVector(smer, rO + 0.04); paprsek.quaternion.setFromUnitVectors(NAHORU, smer); paprsek.scale.y = l - rO - 0.04;
		znacka.position.set(-R, q.cteni, 0); pas.nastav(O.V1 * O.ml, q.H, s.krok !== 0);
	};
}

const SCENY = {
	silomer: { postav: postavSilomer, cas: F.T.cas, nabeh: 0.8, poloha: (f, v) => [F.silomer(f, v).y], zaber: [[-2.05, -0.16, -1.4], [2.75, 6.1, 1.4]] },
	plovani: { postav: (n, z) => postavKvadry(n, z, true), cas: F.P.cas, nabeh: 0.6, poloha: (f, v) => { const q = F.plovani(f, v); return [...q.kvadry.map((k) => k.y), ...q.drzaky]; }, zaber: [[-3.2, -1.05, -1.15], [3.2, 4.35, 1.15]], telefon: [[-3.2, -1.05, -1.15], [3.2, 5.5, 1.15]] },
	hustota: { postav: (n, z) => postavKvadry(n, z, false), cas: F.P.cas, nabeh: 0.6, poloha: (f, v) => { const q = F.plovani(f, v); return [...q.kvadry.map((k) => k.y), ...q.drzaky]; }, zaber: [[-3.2, -0.2, -1.15], [3.2, 4.35, 1.15]], telefon: [[-3.2, -0.2, -1.15], [3.2, 5.4, 1.15]] }, // v úzkém okně zůstane nahoře místo pro tlačítka lupy
	objem: { postav: postavValec, cas: F.O.cas, nabeh: 0.6, poloha: (f, v) => [F.draha(F.O.draha, f)], zaber: [[-3.5, -0.2, -1.4], [2.6, 5.75, 1.4]] },
};
/** Přepnutí varianty, které zruší krok, v jádru v3 nechá díly toho kroku dál svítit. Tady se výběr zruší také. */
function pripoj({ koren, scena, karta }) {
	let pred = -1; const naPrepinaci = (e) => e.target.closest('[data-varianta]');
	koren.addEventListener('click', (e) => { if (naPrepinaci(e)) pred = scena.stav.krok; }, true);
	koren.addEventListener('click', (e) => { if (naPrepinaci(e) && pred >= 0 && scena.stav.krok < 0) { scena.vyber(null); karta(); } });
}
/** Spustit v místě, kde se děj na chvíli zastavil: začne rovnou tam, kde se těleso zase hýbe. Jinak by se několik vteřin nic nehnulo a tlačítko by vypadalo rozbité. Děj, čísla ani kroky se nemění. */
function rozjezd(S, obnov) {
	const VIDET = 0.1, KROK = 0.004; let jel = false, pomoc = false; // desetina jednotky je na telefonu asi 5 bodů obrazu; S.nabeh = za kolik sekund ji má těleso urazit
	/** O kolik se něco pohne během `cas` sekund děje od fáze f. */
	const hne = (f, v, cas) => { const a = S.poloha(f % 1, v); let m = 0; for (let k = 1; k <= 4; k++) S.poloha((f + (k * cas) / 4 / S.cas) % 1, v).forEach((y, i) => { m = Math.max(m, Math.abs(y - a[i])); }); return m; };
	return (s) => {
		if (s.bezi && !jel) {
			let o = 0; pomoc = hne(s.faze, s.varianta, 0.4) < VIDET;
			if (pomoc) while (o < 1 && hne(s.faze + o, s.varianta, S.nabeh) < VIDET) o += KROK;
			if (o < 1) { s.cykly += o; s.faze = (s.faze + o) % 1; }
		}
		if (!s.bezi || s.vykon >= 1) pomoc = false;
		if (pomoc) s.cykly += ((s.dt ?? 0) * (1 - s.vykon)) / S.cas; // jádro se rozjíždí pomalu, tady hned plnou rychlostí
		jel = s.bezi;
		return obnov(s);
	};
}
export function modelPro(nastaveni) {
	const popis = popisPro(nastaveni), S = SCENY[popis.nastaveni], NASOBEK = 6; let platno; // uhel v jádru se za celý děj otočí šestkrát
	return { ...popis, pripoj, rychlost: NASOBEK / S.cas, otacekNaCyklus: NASOBEK, zaber: () => (S.telefon && platno?.clientWidth < 900 ? S.telefon : S.zaber), postav: (n) => { platno = n.platno; return rozjezd(S, (popis.zive.obnov = S.postav(n, popis.zive))); } }; // obnov čte zkouška fyziky
}
export const model = modelPro();
