// Hydraulický zvedák: stavba 3D dílů a pohyb. Rozměry, dráhy a síly jsou ve fyzika.js.
import { BufferGeometry, Float32BufferAttribute, BoxGeometry, CylinderGeometry, ConeGeometry, ExtrudeGeometry, Shape, ShapeUtils, Vector2, Mesh, Group, MeshBasicMaterial } from 'three';
import { rotacni, TAU } from '../../jadro/tvary.js';
import { geometrie } from '../../jadro/scena.js';
import * as F from './fyzika.js';
import { popis } from './popis.js';

const PI = Math.PI, VAR = Object.keys(F.POMERY);
const kvadr = (x0, x1, y0, y1, z0, z1) => new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
/** Rovná plocha řezu profilu [výška, r] pod daným úhlem. */
function celo(profil, u) {
	const b = profil.map((p) => new Vector2(...p)), g = new BufferGeometry();
	g.setAttribute('position', new Float32BufferAttribute(b.flatMap((p) => [p.x, p.y * Math.cos(u), p.y * Math.sin(u)]), 3));
	g.setIndex(ShapeUtils.triangulateShape(b, []).flat()); g.computeVertexNormals();
	return g;
}

function postav(n) {
	const kov = { kov: 0.55, drsnost: 0.42 }, plast = { kov: 0.1, drsnost: 0.5 };
	const REZ = { nadoby: '#b2503a', maly: '#2f7d46', velky: '#6b55b5', kapalina: '#f4b03a' }, rezMat = {};
	for (const id in REZ) rezMat[id] = n.material(id, REZ[id], { kov: 0, drsnost: 0.75, oboustranny: true });
	const pohyb = { maly: n.skupina('maly'), velky: n.skupina('velky'), auto: n.skupina('auto') };
	const promenne = []; // sítě, které mají pro každou velikost velkého pístu vlastní tvar

	// svislé rotační těleso: profil [výška, r] je pro každou variantu zvlášť, nebo jeden společný.
	// Úhel 0 míří doleva (-x), PI/2 k divákovi, PI doprava. Přední půlka v řezu zmizí.
	function svisle(id, profil, mat, x, { v, mezera = 0, vpravo = false, dilku = 96 } = {}) {
		const osa = n.skupina(id, { v }); osa.position.x = x; osa.rotation.z = PI / 2;
		const ruzne = typeof profil === 'function', tvar = (f) => (ruzne ? Object.fromEntries(VAR.map((k) => [k, f(profil(k), typeof mezera === 'function' ? mezera(k) : mezera)])) : f(profil, mezera));
		const sit = (f, m, predni) => { const g = tvar(f), o = n.pridej(id, ruzne ? g[popis.vychoziVarianta] : g, m, { v: osa, predni }); if (ruzne) promenne.push([o, g]); return o; };
		for (const predni of [false, true]) {
			const [a, b] = predni ? [0, PI] : [PI, TAU];
			// mezera ve stěně, kterou protéká kapalina do trubky: u levé nádoby vpravo, u pravé vlevo
			const meze = (m) => (vpravo === predni ? [a, b - m] : [a + m, b]);
			sit((p, m) => geometrie(rotacni(p, ...meze(m), dilku)), mat, predni);
			for (const i of [0, 1]) sit((p, m) => celo(p, meze(m)[i]), rezMat[id], predni);
		}
		return osa;
	}

	// ── nádoby, trubka a podstavec ──
	const ocel = n.material('nadoby', '#b9c2ca', kov), K = F.KANAL;
	for (const [x, r, vrch, vpravo] of [[F.X1, () => F.R1, F.VRCH1, true], [F.X2, F.r2, F.VRCH2, false]]) {
		const pas = (y0, y1) => (v) => [[y0, r(v)], [y1, r(v)], [y1, r(v) + F.STENA], [y0, r(v) + F.STENA]];
		svisle('nadoby', (v) => [[-F.DNO, 0], [0, 0], [0, r(v) + F.STENA], [-F.DNO, r(v) + F.STENA]], ocel, x);
		svisle('nadoby', pas(0, K.y0), ocel, x);
		svisle('nadoby', pas(K.y0, K.y1), ocel, x, { vpravo, mezera: (v) => Math.asin(K.z / r(v)) });
		svisle('nadoby', pas(K.y1, vrch), ocel, x);
	}
	/** Vodorovný kvádr mezi nádobami, dlouhý podle varianty; přední půlka v řezu zmizí. */
	const vodorovne = (id, mat, y0, y1, z0, z1, presah, predni) => {
		const g = Object.fromEntries(VAR.map((v) => [v, kvadr(F.X1 + F.R1 + presah, F.X2 - F.r2(v) - presah, y0, y1, z0, z1)]));
		promenne.push([n.pridej(id, g[popis.vychoziVarianta], mat, { predni }), g]);
	};
	const t = K.stena, zv = K.z + t;
	for (const p of [false, true]) {
		const [z0, z1] = p ? [0, zv] : [-zv, 0];
		vodorovne('nadoby', ocel, K.y1, K.y1 + t, z0, z1, 0.06, p);
		vodorovne('nadoby', ocel, K.y0 - t, K.y0, z0, z1, 0.06, p);
		vodorovne('nadoby', ocel, K.y0, K.y1, p ? K.z : -zv, p ? zv : -K.z, 0.06, p);
	}
	for (const y of [K.y1, K.y0 - t]) vodorovne('nadoby', rezMat.nadoby, y, y + t, -0.001, 0.002, 0.06, false);
	n.pridej('nadoby', kvadr(-3.95, 4.8, -F.DNO - 0.2, -F.DNO, -1.45, 1.45), n.material('nadoby', '#6f7a84', kov));

	// ── kapalina: pod každým pístem válec přesně k jeho spodku, mezi nimi trubka ──
	const olej = n.material('kapalina', '#f0a830', { kov: 0, drsnost: 0.35 });
	const sloupec = (x, r) => svisle('kapalina', (v) => [[0, 0], [1, 0], [1, r(v)], [0, r(v)]], olej, x);
	const kap1 = sloupec(F.X1, () => F.R1), kap2 = sloupec(F.X2, F.r2); // výška 1, na skutečnou se natáhne
	for (const p of [false, true]) vodorovne('kapalina', p ? olej : rezMat.kapalina, K.y0, K.y1, p ? 0 : -K.z, p ? K.z : 0, -0.04, p);

	// ── malý píst s tyčí a držadlem ──
	const zelena = n.material('maly', '#51b36b', plast);
	const disk = (r, d) => { const z = 0.03; return [[0, 0], [0, r], [F.PIST - z, r], [F.PIST, r - z], [F.PIST, d]]; };
	svisle('maly', [...disk(F.R1, 0.17), [F.DRZADLO - F.H1, 0.17], [F.DRZADLO - F.H1, 0]], zelena, F.X1, { v: pohyb.maly }).position.y = F.H1;
	const drz = n.skupina('maly', { v: pohyb.maly }); drz.position.set(F.X1, F.DRZADLO, 0); drz.rotation.z = PI / 2;
	n.rotacni('maly', [[0, 0], [0, 0.55], [0.05, 0.6], [0.11, 0.6], [0.16, 0.55], [0.16, 0]], zelena, { v: drz });

	// ── velký píst s tyčí a plošinou ──
	const fialova = n.material('velky', '#9a86d8', plast), tyc = F.VRCH2 - F.H2;
	svisle('velky', (v) => [...disk(F.r2(v), 0.4), [tyc, 0.4], [tyc, 0]], fialova, F.X2, { v: pohyb.velky }).position.y = F.H2;
	n.pridej('velky', kvadr(F.X2 - 2.6, F.X2 + 2.6, F.VRCH2, F.KOLA, -1.15, 1.15), fialova, { v: pohyb.velky });

	// ── auto stojí koly na plošině ──
	const vozik = n.skupina('auto', { v: pohyb.auto }); vozik.position.set(F.X2, F.KOLA, 0);
	const va = { v: vozik }, lak = n.material('auto', '#3f86c9', { kov: 0.25, drsnost: 0.35 }), sklo = n.material('auto', '#22384a', { kov: 0.2, drsnost: 0.2 }), guma = n.material('auto', '#2b2d30', { kov: 0, drsnost: 0.85 }), chrom = n.material('auto', '#d8dde2', kov), svetlo = n.material('auto', '#ffe9a8', plast), zadni = n.material('auto', '#c92a2a', plast);
	const KOLO = 0.36, OSA = 1.35;
	const vytahni = (body, sirka, oblouky) => {
		const s = new Shape(); s.moveTo(...body[0]);
		if (oblouky) for (const x of [-OSA, OSA]) { s.lineTo(x - 0.44, body[0][1]); s.absarc(x, KOLO, 0.45, PI + 0.21, -0.21, true); }
		for (const b of body.slice(1)) s.lineTo(...b);
		s.closePath();
		return new ExtrudeGeometry(s, { depth: sirka - 0.1, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 2, curveSegments: 14 }).translate(0, 0, -(sirka - 0.1) / 2);
	};
	n.pridej('auto', vytahni([[-2.2, 0.27], [2.2, 0.27], [2.25, 0.6], [2.1, 0.78], [1.15, 0.9], [-2.15, 0.92], [-2.27, 0.7]], 1.84, true), lak, va);
	n.pridej('auto', vytahni([[-1.75, 0.88], [1.15, 0.88], [0.42, 1.4], [-1.25, 1.42]], 1.56), lak, va);
	for (const z of [-0.79, 0.79]) for (const o of [[[-1.5, 0.96], [-0.42, 0.96], [-0.42, 1.34], [-1.18, 1.34]], [[-0.3, 0.96], [0.82, 0.96], [0.33, 1.33], [-0.3, 1.34]]]) {
		const s = new Shape(o.map((b) => new Vector2(...b))); n.pridej('auto', new ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false }).translate(0, 0, z - 0.01), sklo, va);
	}
	const okno = (x0, y0, x1, y1) => { const d = Math.hypot(x1 - x0, y1 - y0); return new BoxGeometry(d, 0.02, 1.3).rotateZ(Math.atan2(y1 - y0, x1 - x0)).translate((x0 + x1) / 2, (y0 + y1) / 2, 0); };
	n.pridej('auto', okno(1.09, 0.98, 0.52, 1.385), sklo, va); n.pridej('auto', okno(-1.74, 0.98, -1.35, 1.4), sklo, va);
	for (const z of [-0.62, 0.62]) { n.pridej('auto', kvadr(2.2, 2.3, 0.56, 0.7, z - 0.17, z + 0.17), svetlo, va); n.pridej('auto', kvadr(-2.33, -2.2, 0.6, 0.76, z - 0.15, z + 0.15), zadni, va); }
	for (const x of [-OSA, OSA]) for (const z of [-0.8, 0.8]) {
		const valec = (r, d, posun) => new CylinderGeometry(r, r, d, 40).rotateX(PI / 2).translate(x, KOLO, z + Math.sign(z) * posun);
		n.pridej('auto', valec(KOLO, 0.24, 0), guma, va); n.pridej('auto', valec(0.21, 0.03, 0.12), chrom, va);
	}
	{ // místo pro šipku F₁ v záběru: bod bez trojúhelníku se nekreslí
		const h = new BufferGeometry(); h.setAttribute('position', new Float32BufferAttribute([F.X1, 6.75, 0], 3)); h.setIndex([]);
		n.pridej('nadoby', h, ocel);
	}

	// ── šipky sil a tlaku ──
	const cervena = new MeshBasicMaterial({ color: '#d6263c' }), modra = new MeshBasicMaterial({ color: '#173a8a' });
	/** Šipka od počátku vzhůru; delka() ji natáhne a hrot nechá stejný. */
	const sipka = (mat, r, hrot) => {
		const g = new Group(), d = new Mesh(new CylinderGeometry(r, r, 1, 16).translate(0, 0.5, 0), mat), h = new Mesh(new ConeGeometry(r * 2.4, hrot, 20).translate(0, -hrot / 2, 0), mat);
		g.add(d, h); g.userData.sipka = true;
		g.delka = (l) => { g.userData.delka = l; d.scale.y = l - hrot * 0.9; h.position.y = l; };
		return n.efekt(g);
	};
	const sila1 = sipka(cervena, 0.09, 0.24), sila2 = sipka(cervena, 0.09, 0.24);
	sila1.rotation.z = PI;
	const tlak = { maly: [sipka(modra, 0.045, 0.14)], velky: [0, 1, 2, 3].map(() => sipka(modra, 0.045, 0.14)), stena: [sipka(modra, 0.045, 0.14), sipka(modra, 0.045, 0.14)] };
	tlak.stena[0].rotation.z = PI / 2; tlak.stena[1].rotation.z = -PI / 2;

	// ── stupnice: proužek ukazuje, o kolik dílků se píst posunul ──
	const stupnice = (x, y0, smer, z0) => {
		const g = n.efekt(new Group()), bila = new MeshBasicMaterial({ color: '#fffaf0' }), cara = new MeshBasicMaterial({ color: '#2b2a26' });
		const kus = (m, sx, a, b, z) => { const o = new Mesh(new BoxGeometry(1, 1, 0.02), m); o.scale.set(sx, Math.abs(b - a), 1); o.position.set(x, (a + b) / 2, z); g.add(o); return o; };
		g.position.z = z0; kus(cara, 0.4, y0 - 0.03, y0 + smer * F.ZDVIH + 0.03, -0.01).scale.y = F.ZDVIH + 0.06;
		kus(bila, 0.34, y0, y0 + smer * F.ZDVIH, 0);
		for (let i = 0; i <= F.DILKU; i++) { const y = y0 + smer * i * F.DILEK; kus(cara, 0.36, y - 0.013, y + 0.013, 0.02); }
		const p = kus(new MeshBasicMaterial({ color: '#ff922b' }), 0.24, y0, y0 + 1, 0.01);
		g.draha = (d) => { p.visible = d > 1e-4; p.scale.y = Math.max(d, 1e-4); p.position.y = y0 + (smer * d) / 2; p.userData.draha = d; };
		return g;
	};
	const st1 = stupnice(F.X1 - 0.95, F.DRZADLO, -1, 0), st2 = stupnice(F.X2 + 2.95, F.VRCH2, 1, 1.15);

	let d1 = 0, d2 = 0;
	const sily = (s) => s.rozlozeni < 0.02 && F.tlaci(s.faze);
	const naKonci = (s) => s.rozlozeni < 0.02 && Math.abs(d1 - F.ZDVIH) < 1e-3;
	n.popisek('malá síla F₁', [F.X1 + 1.15, 0, 0], '#c2183a', function (s) { this.misto.y = F.DRZADLO - d1 + 0.75; return sily(s); });
	for (const v of VAR) {
		n.popisek(`velká síla F₂ = ${F.POMERY[v]} · F₁`, [F.X2 + 0.2, 0, 1.2], '#c2183a', function (s) { this.misto.y = F.KOLA + d2 + F.TIHA + 0.3; return s.varianta === v && sily(s); });
		n.popisek(`${F.DILKU / F.POMERY[v]} dílky`, [F.X2 + 2.85, F.VRCH2 - 0.15, 1.15], '#a84300', (s) => s.varianta === v && naKonci(s));
	}
	n.popisek(`${F.DILKU} dílků`, [F.X1 - 0.75, F.DRZADLO - F.ZDVIH - 0.2, 0], '#a84300', naKonci);

	let tvar = popis.vychoziVarianta;
	return model.obnov = function obnov(s) { // model.obnov čte zkouška fyziky
		const v = s.varianta;
		if (v !== tvar) { tvar = v; for (const [o, g] of promenne) o.geometry = g[v]; }
		// při rozkládání se písty vrátí do klidové polohy, ať se díly nekryjí; objem platí i přitom
		const e = Math.max(0, 1 - s.rozlozeni * 4);
		d1 = F.s1(s.faze) * e; d2 = F.s2(v, d1);
		pohyb.maly.position.y = -d1; pohyb.velky.position.y = pohyb.auto.position.y = d2;
		const h1 = F.H1 - d1, h2 = F.H2 + d2;
		kap1.scale.x = h1; kap2.scale.x = h2; // osa x tělesa míří svisle

		for (const m of [olej, rezMat.kapalina]) m.color.copy(m.userData.barva); // kapalina nešedne, je na ní vidět tlak
		const jde = sily(s), l = F.F1(v), r = F.r2(v), z = 0.06;
		for (const o of [sila1, sila2]) o.visible = jde;
		sila1.delka(l); sila1.position.set(F.X1, F.DRZADLO + 0.16 - d1 + l, 0);
		sila2.delka(F.TIHA); sila2.position.set(F.X2 + 0.2, F.KOLA + d2, 1.2);
		// tlak: každá modrá šipka patří stejně velké ploše S₁, proto je jich pod velkým pístem 2 nebo 4
		const p = l * 0.62, videt = jde && s.rez, m = F.POMERY[v];
		for (const a of [...tlak.maly, ...tlak.velky, ...tlak.stena]) { a.visible = videt; a.delka(p); }
		tlak.maly[0].position.set(F.X1, h1 - p, z);
		tlak.velky.forEach((a, i) => { a.visible &&= i < m; a.position.set(F.X2 + (((i + 0.5) / m) * 2 - 1) * r, h2 - p, z); });
		tlak.stena[0].position.set(F.X1 - F.R1 + p, 0.2, z); tlak.stena[1].position.set(F.X2 + r - p, 0.2, z);
		for (const g of [st1, st2]) g.visible = s.rozlozeni < 0.02;
		st1.draha(d1); st2.draha(d2);
	};
}

export const model = { ...popis, rychlost: 0.16, otacekNaCyklus: 1, postav };
