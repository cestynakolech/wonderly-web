// Reostat a otočný potenciometr: stavba 3D dílů a jejich děj. Obvod, rozměry a cesty vodičů počítá rozmery.js.
import { InstancedMesh, Mesh, BoxGeometry, CylinderGeometry, SphereGeometry, ConeGeometry, TorusGeometry, TubeGeometry, PlaneGeometry, ExtrudeGeometry, RingGeometry, Shape, Curve, CatmullRomCurve3, CanvasTexture, SRGBColorSpace, MeshBasicMaterial, MeshStandardMaterial, Matrix4, Vector3, Color } from 'three';
import { TAU } from '../../jadro/tvary.js';
import * as Z from './rozmery.js';
import * as R from './rozlozeni.js';
import { popis } from './popis.js';

const SEDA = new Color('#ccd2d8'), ROZTEC = 0.85, RYCHLOST = 1.5; // šipky: rozestup, posun za sekundu při 1 200 mA
const DOBA_PAKY = 0.3, JEZDEC = 1.1, DOBA_POUZDRA = 0.35; // jezdec projede celou dráhu za 1 / 1,1 s
const BARVA = { zapojeno: '#ff7a1a', mimo: '#737b86', vystup: '#1098ad', zbytek: '#ffb74d' };
const [REO, OTO] = [Z.REOSTAT, Z.OTOC], ZP = Z.PREDEK.z;
let ted = null, platno = null, ovladace = null, velky = null;
const cisla = globalThis.matchMedia?.(R.JEN_CISLA);
/** 0 malý obraz, 1 velký jen s čísly, 2 užší s názvy, 3 širší s názvy */
const jeVelky = () => platno?.clientWidth >= R.VELKY.sirka && platno.clientHeight >= R.VELKY.vyska ? (cisla?.matches ? 1 : platno.clientWidth < R.VELKY.uzsi ? 2 : 3) : 0;
const slozeno = (s) => s.rozlozeni < R.SLOZENO;
/** Skutečný stav obvodu v daném okamžiku: počítá se z polohy jezdce, ve které právě je. */
export const deje = { f: 0.5, cil: 0.5, paka: 0, tece: false, pouzdro: false, jas: 0, rucka: 0, ...Z.obvod('reostat', 0.5, false) };

class Drat extends Curve { // odporový drát: šroubovice má stálou rychlost, přepočet podle délky není potřeba
	constructor(f) { super(); this.f = f; }
	getPoint(t, cil = new Vector3()) { return cil.set(...this.f(t)); }
	getUtoTmapping(u) { return u; }
}

function postav(n) {
	platno = n.platno;
	const materialy = [], mat = (id, b, o) => { const m = n.material(id, b, o); materialy.push([id, m]); return m; };
	const prid = (id, g, m, v) => n.pridej(id, g, m, { v }), box = (a, b, c, x = 0, y = 0, z = 0) => new BoxGeometry(a, b, c).translate(x, y, z);
	const valec = (r, h, x, y, z, osa = 'y', d = 28) => { const g = new CylinderGeometry(r, r, h, d); if (osa === 'x') g.rotateZ(TAU / 4); if (osa === 'z') g.rotateX(TAU / 4); return g.translate(x, y, z); };
	const krivka = (b, r, d = 24) => new TubeGeometry(new CatmullRomCurve3(b.map((q) => new Vector3(...q)), false, 'centripetal'), d, r, 10);
	const vodic = (body, r) => { // rovné úseky, v rozích zaoblené
		const b = [body[0]]; for (let i = 1; i < body.length - 1; i++) { const [p, q, s] = [body[i - 1], body[i], body[i + 1]]; for (const c of [p, s]) { const l = Math.hypot(...q.map((x, j) => c[j] - x)), k = Math.min(0.14, l / 2) / l; b.push(q.map((x, j) => x + (c[j] - x) * k)); } }
		b.push(body[body.length - 1]); return krivka(b, r, b.length * 8);
	};
	const leskly = { kov: 0.75, drsnost: 0.32 }, matny = { kov: 0, drsnost: 0.75 };
	const pohyb = {}; // skupiny, kterými děj hýbe
	const skup = (id) => ({ reostat: n.skupina(id), otocny: n.skupina(id) }), dvojice = Object.fromEntries(['drat', 'nosic', 'jezdec', 'svorky'].map((id) => [id, skup(id)]));

	const deska = n.efekt(new Mesh(box(8.9, 0.2, 6.4, 0, -0.1, 0.1), new MeshStandardMaterial({ color: '#3f6b57', roughness: 0.85 }))); deska.name = 'deska';

	// ── odporový drát: dva kusy téhož vinutí, hranici mezi nimi posouvá jezdec ──
	const mA = mat('drat', '#ffffff', { kov: 0.1, drsnost: 0.5 }), mB = mat('drat', '#ffffff', { kov: 0.35, drsnost: 0.45 }), DILKU = Z.ZAVITU * 16, HRAN = 6;
	const vinuti = Object.fromEntries(['reostat', 'otocny'].map((k) => {
		const kusy = [mA, mB].map((m, i) => { const g = new TubeGeometry(new Drat(Z.DRAT[k]), DILKU, Z[k === 'reostat' ? 'REOSTAT' : 'OTOC'].drat, HRAN), o = prid('drat', g, m, dvojice.drat[k]); o.name = `vinuti-${k}-${i}`; return g; });
		return [k, kusy];
	}));
	const rozdel = (k, f) => { const i = Math.round(f * DILKU) * HRAN * 6; vinuti[k][0].setDrawRange(0, i); vinuti[k][1].setDrawRange(i, DILKU * HRAN * 6 - i); };

	// ── posuvný reostat ──
	{
		const g = dvojice.nosic.reostat, keram = mat('nosic', '#efe8d8', matny), kov = mat('nosic', '#aeb6bf', leskly), { y, z, kraj } = REO;
		prid('nosic', valec(REO.valec, 5.3, 0, y, z, 'x', 48), keram, g);
		for (const s of [-1, 1]) { prid('nosic', box(0.14, 2.62, 0.3, s * (kraj + 0.12), 1.33, z), kov, g); prid('nosic', valec(0.8, 0.12, s * (kraj - 0.1), y, z, 'x', 48), kov, g); prid('nosic', box(0.4, 0.12, 1.5, s * (kraj + 0.05), 0.06, z + 0.1), kov, g); }
		// kovová tyč jezdce je v bočnicích izolovaně, proud z ní jde jen do svorky
		const j = dvojice.jezdec.reostat, mJ = mat('jezdec', '#4da3dd', { kov: 0.25, drsnost: 0.4 }), tyc = mat('jezdec', '#d5dbe1', leskly), cerna = mat('jezdec', '#33363b', matny);
		prid('jezdec', valec(0.07, 6.5, 0.05, REO.tyc, z, 'x'), tyc, j); prid('jezdec', valec(0.15, 0.24, -3.25, REO.tyc, z, 'x'), cerna, j);
		for (const s of [-1, 1]) prid('jezdec', valec(0.13, 0.17, s * (kraj + 0.12), REO.tyc, z, 'x'), cerna, j);
		const voz = n.skupina('jezdec', { v: j }); voz.name = 'jezdec-reostat'; pohyb.voz = voz;
		prid('jezdec', box(0.56, 0.36, 0.46, 0, REO.tyc, z), mJ, voz); prid('jezdec', new CylinderGeometry(0.13, 0.06, REO.tyc - 0.18 - (y + REO.navin + REO.drat), 20).translate(0, (REO.tyc - 0.18 + y + REO.navin + REO.drat) / 2, z), tyc, voz); prid('jezdec', valec(0.12, 0.2, 0, REO.tyc + 0.26, z), cerna, voz);
	}
	// ── otočné provedení ──
	{
		const g = dvojice.nosic.otocny, iz = mat('nosic', '#e8dcc2', matny), { z, r, y } = OTO;
		prid('nosic', valec(OTO.pouzdro + 0.08, 0.1, 0, 0.05, z, 'y', 64), iz, g); prid('nosic', box(2.5, 0.1, 1.2, 0, 0.05, 0.5), iz, g);
		// jádro vinutí: válcovitý pás stočený do oblouku, na koncích s patkami
		class Oblouk extends Curve { getPoint(t, cil = new Vector3()) { const [x, q] = Z.naOblouku(-0.025 + 1.05 * t); return cil.set(x, y, q); } }
		prid('nosic', new TubeGeometry(new Oblouk(), 96, OTO.jadro, 20), iz, g);
		for (const t of [-0.025, 1.025]) { const [x, q] = Z.naOblouku(t); prid('nosic', new SphereGeometry(OTO.jadro, 20, 14).translate(x, y, q), iz, g); prid('nosic', valec(0.1, y, x, y / 2, q), iz, g); }
		const j = dvojice.jezdec.otocny, mJ = mat('jezdec', '#4da3dd', { kov: 0.25, drsnost: 0.4 }), kov = mat('jezdec', '#d5dbe1', leskly);
		const rameno = n.skupina('jezdec', { v: j }); rameno.name = 'jezdec-otocny'; rameno.position.z = z; pohyb.rameno = rameno; // v klidu míří k divákovi, otáčí se kolem svislé osy
		const vrch = y + OTO.navin + OTO.drat;
		prid('jezdec', valec(0.24, 0.16, 0, 0.8, 0), mJ, rameno); prid('jezdec', box(0.2, 0.06, r - 0.05, 0, 0.8, r / 2), mJ, rameno); prid('jezdec', box(0.17, 0.83 - vrch, 0.12, 0, (0.83 + vrch) / 2, r), kov, rameno);
		const h = n.skupina('hridelka'); h.name = 'hridelka'; h.position.z = z; pohyb.hridelka = h;
		const mH = mat('hridelka', '#c9d0d6', leskly), mK = mat('hridelka', '#6741d9', { kov: 0.05, drsnost: 0.5 }), bila = mat('hridelka', '#ffffff', matny);
		prid('hridelka', valec(0.09, 0.4, 0, 1.0, 0), mH, h); prid('hridelka', new CylinderGeometry(0.26, 0.3, 0.26, 40).translate(0, 1.16, 0), mK, h); prid('hridelka', box(0.07, 0.02, 0.2, 0, 1.295, 0.15), bila, h); prid('hridelka', box(0.07, 0.25, 0.03, 0, 1.16, 0.285), bila, h);
	}
	// pouzdro: nahoře otvor pro hřídelku, dole vpředu otvor pro svorky
	const pouzdro = n.skupina('pouzdro'), mP = mat('pouzdro', '#d9a441', { kov: 0.45, drsnost: 0.4, oboustranny: true }); pouzdro.name = 'pouzdro';
	prid('pouzdro', new CylinderGeometry(OTO.pouzdro, OTO.pouzdro, 0.6, 72, 1, true).translate(0, 0.66, OTO.z), mP, pouzdro); prid('pouzdro', new RingGeometry(0.13, OTO.pouzdro, 72, 1).rotateX(-TAU / 4).translate(0, 0.96, OTO.z), mP, pouzdro);
	prid('pouzdro', new CylinderGeometry(OTO.pouzdro, OTO.pouzdro, 0.26, 72, 1, true, 0.62, TAU - 1.24).translate(0, 0.23, OTO.z), mP, pouzdro);

	// ── svorky ──
	{
		const kov = mat('svorky', '#d8b24a', { kov: 0.6, drsnost: 0.35 }), cerna = mat('svorky', '#33363b', matny), P = Z.SVORKY.reostat, O = Z.SVORKY.otocny, a = dvojice.svorky.reostat, b = dvojice.svorky.otocny;
		const cast = Object.fromEntries(Object.keys(R.SVORKY).map((k) => [k, n.skupina('svorky', { v: a })])); pohyb.svorky = cast;
		for (const [s, p] of [[-1, P.leva], [1, P.prava]]) {
			const g = s < 0 ? cast.leva : cast.prava; prid('svorky', valec(0.13, 0.44, p[0], p[1] - 0.02, p[2]), kov, g); prid('svorky', valec(0.16, 0.16, p[0], p[1] + 0.26, p[2]), cerna, g);
			const k = Z.DRAT.reostat(s < 0 ? 0 : 1); prid('svorky', krivka([k, [s * 2.6, 1.85, -0.72], [s * 2.72, 1.1, -0.34], [p[0], 0.35, p[2]]], 0.045), kov, g);
		}
		prid('svorky', valec(0.14, 0.24, P.jezdec[0], P.jezdec[1], P.jezdec[2], 'x'), kov, cast.jezdec); prid('svorky', valec(0.17, 0.14, P.jezdec[0] + 0.16, P.jezdec[1], P.jezdec[2], 'x'), cerna, cast.jezdec);
		n.tukaci('svorky', box(0.55, 0.6, 0.6, P.jezdec[0] + 0.1, P.jezdec[1], P.jezdec[2]), { v: cast.jezdec });
		for (const [k, p] of Object.entries(O)) {
			prid('svorky', valec(0.13, 0.2, p[0], 0.2, p[2]), kov, b); prid('svorky', valec(0.15, 0.12, p[0], 0.36, p[2]), cerna, b);
			if (k === 'jezdec') { prid('svorky', box(0.12, 0.04, p[2] - OTO.z, 0, 0.13, (p[2] + OTO.z) / 2), kov, b); prid('svorky', valec(0.11, 0.62, 0, 0.42, OTO.z), kov, b); } // pásek pod mezerou v oblouku ke středu a nahoru k jezdci
			else { const q = Z.DRAT.otocny(k === 'leva' ? 0 : 1); prid('svorky', krivka([q, [q[0], 0.55, q[2] + 0.36], [p[0], 0.24, p[2] - 0.12], [p[0], 0.2, p[2]]], 0.04), kov, b); }
			n.tukaci('svorky', box(0.6, 0.5, 0.6, p[0], 0.25, p[2]), { v: b });
		}
	}

	// ── baterie, spínač, vodiče ──
	{
		const { plus, minus, spinac: [s0, s1] } = Z.PREDEK, X = (plus + minus) / 2, tma = mat('zdroj', '#3f4b5f', matny), rudy = mat('zdroj', '#c0392b', matny), kov = mat('zdroj', '#d9dee3', leskly), bila = mat('zdroj', '#ffffff', matny);
		prid('zdroj', box(1.35, 0.75, 0.8, X - 0.225, 0.375, ZP), tma); prid('zdroj', box(0.45, 0.75, 0.8, X + 0.675, 0.375, ZP), rudy);
		for (const x of [plus - 0.08, minus + 0.08]) prid('zdroj', box(0.16, 0.24, 0.3, x, 0.14, ZP), kov);
		for (const [x, svisle] of [[X + 0.675, true], [X - 0.65, false]]) { prid('zdroj', box(0.26, 0.02, 0.07, x, 0.755, ZP), bila); if (svisle) prid('zdroj', box(0.07, 0.02, 0.26, x, 0.755, ZP), bila); }
		const modra = mat('spinac', '#2f86d0', matny), ks = mat('spinac', '#d9dee3', leskly), drz = mat('spinac', '#1c4f82', matny), xs = (s0 + s1) / 2;
		prid('spinac', box(s1 - s0 + 0.16, 0.12, 0.7, xs, 0.06, ZP), modra); for (const x of [s0 + 0.17, s1 - 0.17]) prid('spinac', box(0.2, 0.34, 0.24, x, 0.25, ZP), ks);
		for (const x of [s0, s1]) prid('spinac', box(0.2, 0.06, 0.2, x + (x === s0 ? 0.06 : -0.06), 0.14, ZP), ks);
		const paka = n.skupina('spinac'); paka.name = 'paka'; paka.position.set(s0 + 0.17, 0.46, ZP); prid('spinac', box(s1 - s0 - 0.2, 0.08, 0.12, (s1 - s0 - 0.34) / 2, 0, 0), ks, paka); prid('spinac', valec(0.09, 0.4, s1 - s0 - 0.12, 0, 0, 'x'), drz, paka);
		pohyb.paka = paka;
	}
	const mV = mat('vodice', '#e8743b', { kov: 0.15, drsnost: 0.5 }), mM = mat('vodice', '#4dabf7', { kov: 0.1, drsnost: 0.5 }), sady = Object.fromEntries(Object.entries(Z.VODICE).map(([k, { draty, meri }]) => {
		const g = n.skupina('vodice'); for (const d of draty) prid('vodice', vodic(d, 0.06), mV, g); for (const d of meri) prid('vodice', vodic(d, 0.045), mM, g);
		if (meri.length) prid('vodice', new SphereGeometry(0.11, 18, 12).translate(...meri[1][0]), mM, g); return [k, g];
	}));

	// ── žárovka ──
	const bila = mat('zarovka', '#f1ede4', matny), mosaz = mat('zarovka', '#d8b24a', leskly), patice = mat('zarovka', '#c5cbd1', leskly), sklo = mat('zarovka', '#dcecf5', { kov: 0, drsnost: 0.08, oboustranny: true }), vlakno = mat('zarovka', '#5a5f66', { kov: 0.4, drsnost: 0.5 }), XZ = Z.PREDEK.zarovka, YB = 1.12;
	prid('zarovka', box(1.2, 0.16, 0.8, XZ, 0.08, ZP), bila); prid('zarovka', valec(0.32, 0.3, XZ, 0.31, ZP), bila); for (const s of [-1, 1]) prid('zarovka', box(0.2, 0.1, 0.24, XZ + s * 0.64, 0.12, ZP), mosaz);
	prid('zarovka', valec(0.22, 0.3, XZ, 0.56, ZP), patice); for (const y of [0.5, 0.58, 0.66]) prid('zarovka', new TorusGeometry(0.225, 0.022, 8, 32).rotateX(TAU / 4).translate(XZ, y, ZP), patice);
	const banka = prid('zarovka', new SphereGeometry(0.46, 36, 24).translate(XZ, YB, ZP), sklo); banka.renderOrder = 2;
	for (const s of [-1, 1]) prid('zarovka', krivka([[XZ + s * 0.06, 0.68, ZP], [XZ + s * 0.15, 1.12, ZP]], 0.018, 8), patice);
	prid('zarovka', krivka(Array.from({ length: 41 }, (_, i) => [XZ - 0.15 + (0.3 * i) / 40, 1.12 + 0.05 * Math.sin((i / 40) * 5 * TAU), ZP + 0.05 * Math.cos((i / 40) * 5 * TAU)]), 0.018, 120), vlakno);
	const zare = [[0.2, 0.95], [0.5, 0.55], [0.85, 0.28]].map(([r, sila], i) => { const o = n.efekt(new Mesh(new SphereGeometry(r, 32, 20), new MeshBasicMaterial({ color: i ? '#ffd43b' : '#fff3bf', transparent: true, depthWrite: false }))); o.position.set(XZ, YB, ZP); o.name = 'zare'; o.renderOrder = 3; return { o, sila }; });

	// ── voltmetr: šikmý ciferník 0 až 12 V nakreslený vlastním kódem ──
	const rucka = (() => {
		const c = document.createElement('canvas'); c.width = 384; c.height = 300; const k = c.getContext('2d'), [x, y, r] = [192, 250, 165];
		k.fillStyle = '#fff'; k.fillRect(0, 0, 384, 300); k.strokeStyle = k.fillStyle = '#2b2a26'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.lineWidth = 8; k.beginPath(); k.arc(x, y, r, -Math.PI / 2 - 0.9, -Math.PI / 2 + 0.9); k.stroke();
		for (let i = 0; i <= 12; i++) { const u = -0.9 + 0.15 * i, s = Math.sin(u), q = -Math.cos(u), d = i % 3 ? 14 : 28; k.beginPath(); k.moveTo(x + s * r, y + q * r); k.lineTo(x + s * (r - d), y + q * (r - d)); k.stroke(); if (!(i % 3)) { k.font = 'bold 46px sans-serif'; k.fillText(i, x + s * (r + 32), y + q * (r + 32)); } }
		k.font = 'bold 84px sans-serif'; k.fillText('V', x, 190);
		const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
		const [vx, vz] = Z.PREDEK.voltmetr, g = n.skupina('voltmetr'); g.position.set(vx, 0, vz);
		const tv = new Shape(); [[-0.55, 0], [0.55, 0], [0.55, 0.22], [-0.55, 0.95]].forEach((b, i) => (i ? tv.lineTo(...b) : tv.moveTo(...b)));
		prid('voltmetr', new ExtrudeGeometry(tv, { depth: 1.5, bevelEnabled: false }).rotateY(-TAU / 4).translate(0.75, 0, 0), mat('voltmetr', '#3b8fd0', matny), g);
		const ram = n.skupina('voltmetr', { v: g }); ram.position.set(0, 0.585, 0); ram.rotation.x = -(TAU / 4 - Math.atan2(0.73, 1.1));
		const plocha = mat('voltmetr', '#e9ecee', { kov: 0, drsnost: 1 }); plocha.map = t; plocha.envMapIntensity = 0.35; prid('voltmetr', new PlaneGeometry(1.38, 1.08).translate(0, 0.02, 0.012), plocha, ram);
		const ru = n.skupina('voltmetr', { v: ram }); ru.name = 'rucka'; ru.position.set(0, -0.34, 0.03); const cerv = mat('voltmetr', '#c92a2a', matny); prid('voltmetr', box(0.035, 0.6, 0.01, 0, 0.3, 0), cerv, ru); prid('voltmetr', valec(0.06, 0.03, 0, 0, 0, 'z'), cerv, ru);
		return ru;
	})();

	// ── šipky dohodnutého směru proudu ──
	const VSECH = 60, sipky = n.efekt(new InstancedMesh(new ConeGeometry(0.15, 0.4, 16), new MeshBasicMaterial({ color: '#ffe500' }), VSECH)); sipky.name = 'sipky'; sipky.frustumCulled = false;

	// ── popisky v obraze: jen když jezdec stojí v jedné z pěti poloh ──
	const INK = '#2b2a26', POLOHY = [0, 0.25, 0.5, 0.75, 1], stoji = (v, f) => (s) => slozeno(s) && s.varianta === v && deje.f === f && deje.cil === f;
	n.popisek('12 V', [0.6, 0, 2.75], INK, slozeno); // znaménka jsou přímo na baterii
	for (const f of POLOHY) {
		const o = Z.R_DRAT * f, x = Math.max(-0.9, REO.x0 + 2.5 * f);
		n.popisek(`zapojeno ${o} Ω`, [x, 0.42, -0.35], '#a33b00', stoji('reostat', f));
		n.popisek(`zapojeno ${o} Ω`, [-3, 0.1, -1.1], '#a33b00', (s) => stoji('otocny', f)(s) && !deje.pouzdro);
		n.popisek(`${Z.U * f} V`, [-2.7, 2.1, ZP], '#0b6473', (s) => stoji('delic', f)(s) && deje.tece);
		for (const v of ['reostat', 'otocny']) n.popisek(`proud ${Math.round(Z.obvod(v, f).proud)} mA`, [2.9, 0, 2.75], '#8a3b00', (s) => stoji(v, f)(s) && deje.tece);
	}

	// ── děj ──
	const dily = popis.dily.map(({ id }) => [id, n.skupina(id).parent]);
	const m4 = new Matrix4(), smer = new Vector3(), bok = new Vector3(), ven = new Vector3(), k = (a, cil, o) => (a < cil ? Math.min(cil, a + o) : Math.max(cil, a - o));
	let varianta = null, volba = null, plan = null, zapnuto = false, posun = 0, pouzdroTed = 0, podpis = '', cary = [], klicCar = '', bylRozlozeny = false;
	const konecKroku = () => { if (ted.krok >= 0) { n.zrusKrok(); n.zmena(); } };
	ovladace = {
		poloha(f) { plan = null; deje.cil = f; konecKroku(); n.prekresli(); },
		pouzdro() { deje.pouzdro = !deje.pouzdro; if (ted.vybrane.length) n.zrusKrok(); n.zmena(); },
	};
	const kresliSipky = (s) => {
		const klic = s.varianta + deje.f; if (klic !== klicCar) { klicCar = klic; cary = Z.cesty(s.varianta, deje.f).map(Z.cara); }
		let i = 0; if (deje.tece && s.proud) for (const c of cary) for (let q = posun % ROZTEC; q < c.delka && i < VSECH; q += ROZTEC, i++) {
			const { bod, smer: t } = c.misto(q), r = Math.max(0.001, Math.min(1, q / 0.3, (c.delka - q) / 0.3));
			smer.set(...t); bok.set(0, 1, 0); if (Math.abs(smer.y) > 0.9) bok.set(1, 0, 0); ven.crossVectors(bok, smer).normalize(); bok.crossVectors(smer, ven);
			sipky.setMatrixAt(i, m4.makeBasis(bok.multiplyScalar(r), smer.multiplyScalar(r), ven.multiplyScalar(r)).setPosition(...bod));
		}
		sipky.count = i; sipky.visible = i > 0; sipky.instanceMatrix.needsUpdate = true;
	};

	return function obnov(s) {
		ted = s; const dt = s.omezeny ? 1e3 : s.dt; let hybe = false;
		const krok = s.krok >= 0 ? popis.kroky[s.krok] : null;
		if (s.varianta !== varianta) { varianta = s.varianta; deje.paka = 0; if (!krok) deje.pouzdro = false; ovladace.jmenovky?.(); }
		if (velky !== jeVelky()) ovladace.jmenovky?.();
		const rozklada = s.rozlozeniCil > 0; // součástky od sebe: obvod je rozpojený
		if (rozklada && s.bezi) { s.bezi = false; s.vykon = 0; n.zmena(); }
		if (krok && s.vybrane !== volba) { s.bezi = zapnuto = krok.zapnuto; deje.pouzdro = krok.pouzdro; plan = { f: krok.f, cekej: 0.3 }; deje.cil = krok.od; if (s.omezeny) { plan = null; deje.cil = krok.f; } }
		else if (krok && s.bezi !== zapnuto) { plan = null; n.zrusKrok(); n.zmena(); } // žák v kroku přepnul spínač: věta kroku už neplatí
		else if (!krok && !rozklada && (s.vybrane !== volba || bylRozlozeny) && varianta !== 'reostat') { if (s.vybrane.includes('pouzdro')) deje.pouzdro = true; else if (['drat', 'nosic', 'jezdec'].some((x) => s.vybrane.includes(x))) deje.pouzdro = false; } // vybraný díl musí být vidět
		volba = s.vybrane; zapnuto = s.bezi; bylRozlozeny = rozklada; if (s.krok < 0) plan = null;

		// jezdec dojede na začátek kroku, chvilku počká a pak ukáže změnu
		deje.f = k(deje.f, deje.cil, dt * JEZDEC); if (deje.f !== deje.cil) hybe = true;
		else if (plan) { hybe = true; plan.cekej -= dt; if (plan.cekej <= 0) { deje.cil = plan.f; plan = null; } }
		const sepnout = s.bezi && slozeno(s) ? 1 : 0; deje.paka = k(deje.paka, sepnout, dt / DOBA_PAKY); if (deje.paka !== sepnout) hybe = true;
		deje.tece = sepnout === 1 && deje.paka === 1;
		Object.assign(deje, Z.obvod(varianta, deje.f, deje.tece)); // proud, odpor, jas i napětí vždy z téhle polohy
		if (deje.tece && !s.omezeny) posun += (s.dt * RYCHLOST * deje.proud) / 1200;

		// poloha dílů
		for (const [id, g] of dily) g.position.set(...R.posun(id, varianta, s.rozlozeni));
		for (const [k, g] of Object.entries(pohyb.svorky)) g.position.set(...R.SVORKY[k]).multiplyScalar(s.rozlozeni);
		const co = Z.druh(varianta); for (const id of ['drat', 'nosic', 'jezdec', 'svorky']) for (const d of ['reostat', 'otocny']) dvojice[id][d].visible = d === co;
		for (const [v, g] of Object.entries(sady)) g.visible = v === varianta;
		rozdel(co, deje.f); const delic = varianta === 'delic', [bA, bB] = delic ? [BARVA.vystup, BARVA.zbytek] : [BARVA.zapojeno, BARVA.mimo];
		mA.userData.barva.set(bA); mB.userData.barva.set(bB);
		pohyb.voz.position.x = Z.dotyk('reostat', deje.f)[0]; pohyb.rameno.rotation.y = pohyb.hridelka.rotation.y = -Z.uhel(deje.f);
		pohyb.paka.rotation.z = (1 - deje.paka) * 0.7;
		rucka.rotation.z = 0.9 - (1.8 * deje.vystup) / Z.U;

		// pouzdro se objeví nebo zmizí plynule
		const pc = (deje.pouzdro || rozklada) && varianta !== 'reostat' ? 1 : 0; pouzdroTed = k(pouzdroTed, pc, dt / DOBA_POUZDRA); if (pouzdroTed !== pc) hybe = true;
		pouzdro.visible = pouzdroTed > 0; const pruhl = pouzdroTed < 1; if (mP.transparent !== pruhl) { mP.transparent = pruhl; mP.needsUpdate = true; } mP.opacity = pouzdroTed; mP.depthWrite = !pruhl;

		// nevybrané díly zešednou jen mírně, zapojená část drátu nikdy: je to hlavní věc v obraze
		for (const [id, m] of materialy) { m.color.copy(m.userData.barva); if (s.vybrane.length && !s.vybrane.includes(id) && id !== 'drat') m.color.lerp(SEDA, 0.3); if (id === 'drat') m.emissiveIntensity = s.vybrane.includes('drat') ? 0.1 : 0; }
		// žárovka
		const sviti = varianta !== 'delic' && deje.jas > 0;
		for (const { o, sila } of zare) { o.visible = sviti; o.material.opacity = sila * Math.sqrt(deje.jas); }
		if (sviti) { vlakno.emissive.set('#ffb000'); vlakno.emissiveIntensity = 0.5 + 2 * deje.jas; } else vlakno.emissive.set('#ff7a00');
		if (!sklo.transparent) { sklo.transparent = true; sklo.needsUpdate = true; } sklo.opacity = 0.3; sklo.depthWrite = false;
		kresliSipky(s);

		const p = [varianta, deje.f, deje.cil, deje.tece, deje.pouzdro].join(); if (p !== podpis) { podpis = p; ovladace.panel?.(); }
		return hybe;
	};
}

const SVITI = ['svítí naplno', 'svítí', 'svítí slabě', 'svítí velmi slabě', 'jen doutná'];
/** Posuvník jezdce, měřené hodnoty a tlačítko pouzdra. */
function pripoj({ koren, scena, karta }) {
	const q = (x) => koren.querySelector(`[data-po="${x}"]`), posuvnik = q('poloha'), s = scena.stav, zapis = (e, t) => { if (e.textContent !== t) e.textContent = t; };
	const sloz = () => { if (s.rozlozeniCil > 0) scena.rozloz(0); }, zrus = () => { if (s.krok >= 0) scena.vyber(null); };
	let tl = q('pouzdro'); if (!tl) { tl = Object.assign(document.createElement('button'), { type: 'button' }); tl.dataset.po = 'pouzdro'; koren.querySelector('.m3-ovladani').append(tl); }
	ovladace.panel = () => {
		const v = s.varianta, delic = v === 'delic', i = Math.round(deje.f * 4);
		zapis(q('nazev'), v === 'reostat' ? 'Poloha jezdce' : 'Otočení knoflíku');
		zapis(q('drat'), delic ? `Na zdroji: ${Z.U} V` : `Zapojený drát: ${Math.round(deje.zapojeno)} Ω`);
		zapis(q('mereni'), delic ? `Na voltmetru: ${Math.round(deje.vystup)} V` : `Proud: ${Math.round(deje.proud)} mA`);
		zapis(q('jas'), delic ? '' : `Žárovka: ${deje.tece ? SVITI[i] : 'nesvítí'}`);
		posuvnik.setAttribute('aria-valuetext', delic ? `${Z.U * deje.cil} V` : `zapojeno ${Z.R_DRAT * deje.cil} Ω`);
		if (Number(posuvnik.value) !== deje.cil * 100) posuvnik.value = deje.cil * 100;
		tl.hidden = v === 'reostat'; zapis(tl, deje.pouzdro ? 'Sundat pouzdro' : 'Nasadit pouzdro');
	};
	posuvnik.addEventListener('input', () => { ovladace.poloha(posuvnik.value / 100); karta(); });
	tl.addEventListener('click', () => { sloz(); ovladace.pouzdro(); });
	koren.addEventListener('click', (e) => { // při změně součástky se obvod odpojí a pohled se vrátí
		const v = e.target.closest('button')?.dataset.varianta; if (v && v !== s.varianta) { scena.vyber(null); scena.chod(false); s.vykon = 0; scena.vychozi(); }
	}, true);
	// rozložený model: krok už neplatí, zapnutí obvod nejdřív složí
	koren.addEventListener('click', (e) => {
		const b = e.target.closest('button'); if (!b) return;
		if (['sloz', 'rozloz'].includes(b.dataset.akce)) zrus();
		if (b.dataset.akce === 'chod' && !s.bezi) sloz();
	}, true);
	koren.querySelector('.m3-posuv input').addEventListener('input', zrus, true);
	// jmenovky sedí na dílu, který je vidět; box dílu v jádře zahrnuje obě provedení
	ovladace.jmenovky = () => {
		const v = Z.druh(s.varianta), mista = { ...R.JMENOVKY[v] }; velky = jeVelky(); if (velky && v === 'otocny') { mista.hridelka = R.VELKY.hridelka; if (velky > 1) mista.svorky = R.VELKY.svorky[velky]; }
		for (const d of scena.model.dily) {
			const [bod, kde] = mista[d.id] ?? []; d.stitek = kde ?? (R.VZDY_DOLE.includes(d.id) ? 'dole' : 'nahore'); d.stitekPosun = undefined;
			if (bod) { const b = scena.boxDilu(d.id, 1); d.stitekPosun = [bod[0] - (b.min.x + b.max.x) / 2, bod[1] - (kde === 'dole' ? b.min.y : b.max.y), bod[2] - (b.min.z + b.max.z) / 2]; }
		}
	};
	ovladace.jmenovky(); ovladace.panel();
}

export const model = {
	...popis, rychlost: 1, otacekNaCyklus: 1, postav, pripoj, deje,
	zaber() { const v = ted?.varianta ?? popis.vychoziVarianta; return R.zaber(v, ted?.rozlozeni ?? 0, Z.ZABER[v], platno?.clientWidth < 500); },
	get pohled() { const p = (ted?.varianta ?? 'reostat') === 'reostat' ? [-10, 27] : [-6, 50]; return { slozeny: p, rozlozeny: [0, 20] }; },
};
