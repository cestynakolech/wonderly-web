// Aneroid a manometr v řezu: stavba 3D dílů a kreslení. Rozměry, tlak i polohu ručičky počítá mechanika.js.
import { Color, Mesh, Group, BoxGeometry, CylinderGeometry, ConeGeometry, SphereGeometry, TorusGeometry, RingGeometry, CircleGeometry, ExtrudeGeometry, Shape, BufferGeometry, Float32BufferAttribute, MeshBasicMaterial, CanvasTexture, SRGBColorSpace } from 'three';
import * as T from './mechanika.js';
import { popisPro } from './popis.js';

const CYKLUS = 26, NASOBEK = 4, TAU = Math.PI * 2, REZ = '#b2503a', SEDA = new Color('#ccd2d8');
const R = 2.75, STUPNICE = [1.92, 2.72], OBLOUK = (84 * Math.PI) / 180; // pouzdro a stupnice; stupnice zabírá horní část kruhu

/** Plocha z mřížky bodů f(i/m, j/k); prepis ji přepočítá na nový tvar. */
function sit(m, k, f) {
	const g = new BufferGeometry(), idx = [];
	for (let i = 0; i < m; i++) for (let j = 0; j < k; j++) { const a = i * (k + 1) + j, b = a + k + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
	g.setAttribute('position', new Float32BufferAttribute(new Float32Array((m + 1) * (k + 1) * 3), 3)); g.setIndex(idx);
	g.userData = { m, k }; return prepis(g, f);
}
function prepis(g, f) {
	const { m, k } = g.userData, a = g.attributes.position;
	for (let i = 0; i <= m; i++) for (let j = 0; j <= k; j++) a.setXYZ(i * (k + 1) + j, ...f(i / m, j / k));
	a.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
}

function postav(n, nastaveni) {
	const P = T.PRISTROJE[nastaveni], H = P.hloubka, A = nastaveni === 'aneroid', barva = (id) => popisPro(nastaveni).dily.find((d) => d.id === id).barva;
	const kov = (id, b = barva(id), o) => n.material(id, b, { kov: 0.35, drsnost: 0.42, oboustranny: true, ...o }), rez = (id) => n.material(id, REZ, { kov: 0, drsnost: 0.75, oboustranny: true });
	const materialy = [], puvodni = n.material; n = { ...n, material: (id, b, o) => { const m = puvodni(id, b, o); materialy.push([id, m]); return m; } };
	const pojmenuj = (nazev, o) => { o.name = nazev; return o; };
	const valec = (id, m, r, a, b, o) => { const d = Math.hypot(...a.map((x, i) => b[i] - x)), g = new CylinderGeometry(r, r, d, 20).translate(0, d / 2, 0); if (a[2] !== b[2]) g.rotateX(Math.PI / 2); return n.pridej(id, g.translate(a[0], a[1], Math.min(a[2], b[2]) === a[2] ? a[2] : b[2]), m, o); }; // jen svisle nebo podél z

	// ── pouzdro: dno, plášť a čelo; přední půlka v řezu zmizí, stupnici pak drží sloupky ──
	const plast = kov('pouzdro'), vnitrek = kov('pouzdro', '#e8d9bf', { kov: 0, drsnost: 0.8 }), rezP = rez('pouzdro');
	const D = A ? [0, TAU] : [-0.045, TAU - 0.21]; // u manometru je dole otvor pro přípojku
	const kruh = (r, z) => (i, j) => { const u = D[0] + (D[1] - D[0]) * i, q = r[0] + (r[1] - r[0]) * j; return [q * Math.sin(u), -q * Math.cos(u), z[0] + (z[1] - z[0]) * j]; };
	for (const [z0, z1, predni] of [[-H, 0, false], [0, H, true]]) { n.pridej('pouzdro', sit(96, 1, kruh([R + 0.1, R + 0.1], [z0, z1])), plast, { predni }); n.pridej('pouzdro', sit(96, 1, kruh([R, R], [z0, z1])), vnitrek, { predni }); }
	n.pridej('pouzdro', sit(96, 1, kruh([R, R + 0.1], [0, 0])), rezP); n.pridej('pouzdro', new CircleGeometry(R + 0.1, 96).translate(0, 0, -H), vnitrek);
	n.pridej('pouzdro', new TorusGeometry(R + 0.06, 0.09, 12, 96).translate(0, 0, H), plast, { predni: true });
	const ocel = kov('pouzdro', '#868e96');
	for (const u of [-1.25, -0.45, 0.45, 1.25]) valec('pouzdro', ocel, 0.055, [2.6 * Math.sin(u), 2.6 * Math.cos(u), -H], [2.6 * Math.sin(u), 2.6 * Math.cos(u), H - 0.01]);

	// ── stupnice: čárky leží tam, kam ručičku dovede mechanismus ──
	const S = P.stupnice, obraz = document.createElement('canvas'); obraz.width = obraz.height = 2048;
	const c = obraz.getContext('2d'), px = 1024 / STUPNICE[1]; c.fillStyle = '#fdfcf7'; c.fillRect(0, 0, 2048, 2048); c.translate(1024, 1024); c.textAlign = 'center'; c.textBaseline = 'middle';
	const cara = (p, r0, r1, w, b = '#2b2a26') => { c.save(); c.rotate(-P.stav(p).rucicka); c.strokeStyle = b; c.lineWidth = w * px; c.beginPath(); c.moveTo(0, -r0 * px); c.lineTo(0, -r1 * px); c.stroke(); c.restore(); };
	for (let p = S.od; p <= S.do + 1e-9; p += S.dilek) { const velka = Math.abs(p / S.cisla - Math.round(p / S.cisla)) < 1e-9; cara(p, 1.98, velka ? 2.2 : 2.12, velka ? 0.045 : 0.025); if (velka) { c.save(); c.rotate(-P.stav(p).rucicka); c.fillStyle = '#2b2a26'; c.font = `bold ${(A ? 0.3 : 0.46) * px}px Arial, sans-serif`; c.fillText(T.cislo(p).replace('\u00a0', '\u2009'), 0, -2.44 * px); c.restore(); } }
	if (S.znacka) cara(S.znacka, 1.95, 2.24, 0.07, '#e8590c');
	c.rotate(A ? -1.33 : 1.05); c.fillStyle = '#2b2a26'; c.font = `bold ${0.3 * px}px Arial, sans-serif`; c.fillText(S.jednotka, 0, -2.44 * px);
	const bila = n.material('cifernik', '#ffffff', { kov: 0, drsnost: 0.9, oboustranny: true }), cela = n.material('cifernik', '#fdfcf7', { kov: 0, drsnost: 0.9, oboustranny: true });
	bila.map = new CanvasTexture(obraz); bila.map.colorSpace = SRGBColorSpace; bila.map.anisotropy = 8;
	pojmenuj('stupnice', n.pridej('cifernik', new RingGeometry(...STUPNICE, 96, 1, Math.PI / 2 - OBLOUK, 2 * OBLOUK).translate(0, 0, H), bila));
	const deska = n.pridej('cifernik', new CircleGeometry(R, 96).translate(0, 0, H - 0.03), cela, { predni: true });

	// ── ručička s hřídelí a krátkým ramenem, na které je připojené táhlo ──
	const otocna = pojmenuj('rucicka', n.skupina('rucicka')), tmava = kov('rucicka'), Z = H + 0.07, zr = A ? 0.2 : 0.3;
	const hrot = new Shape(); hrot.moveTo(-0.075, -0.5); hrot.lineTo(0.075, -0.5); hrot.lineTo(0.07, 0.3); hrot.lineTo(0.02, 2.14); hrot.lineTo(-0.02, 2.14); hrot.lineTo(-0.07, 0.3);
	n.pridej('rucicka', new ExtrudeGeometry(hrot, { depth: 0.04, bevelEnabled: false }).translate(0, 0, Z), tmava, { v: otocna });
	n.pridej('rucicka', new CylinderGeometry(0.14, 0.14, 0.1, 28).rotateX(Math.PI / 2).translate(0, 0, Z + 0.04), tmava, { v: otocna }); valec('rucicka', tmava, 0.06, [0, 0, zr], [0, 0, Z], { v: otocna });
	const rameno = n.skupina('rucicka'), delkaR = Math.hypot(...P.stav(P.od).tyc[1]), telesoR = (g, m = tmava, v = rameno) => n.pridej('rucicka', g, m, { v });
	telesoR(new BoxGeometry(delkaR, 0.12, 0.05).translate(delkaR / 2, 0, zr)); for (const x of [0, delkaR]) telesoR(new CylinderGeometry(0.1, 0.1, 0.06, 24).rotateX(Math.PI / 2).translate(x, 0, zr));

	// ── táhlo mezi mechanismem a ramenem ručičky ──
	const tyc = pojmenuj('tahlo', n.skupina('tahlo')), fialova = kov('tahlo'), [t0, t1] = P.stav(P.od).tyc, delkaT = Math.hypot(t1[0] - t0[0], t1[1] - t0[1]), zt = zr - 0.09;
	n.pridej('tahlo', new BoxGeometry(delkaT, 0.09, 0.05).translate(delkaT / 2, 0, zt), fialova, { v: tyc });
	for (const x of [0, delkaT]) n.pridej('tahlo', new CylinderGeometry(0.095, 0.095, 0.06, 24).rotateX(Math.PI / 2).translate(x, 0, zt), fialova, { v: tyc });

	// ── šipky tlaku ──
	const mSipek = new MeshBasicMaterial({ color: A ? '#1864ab' : '#c92a2a' }), sipky = pojmenuj('sipky', n.efekt(new Group()));
	/** Šipka s hrotem v bodě a směrem dolů; otoc = natočení v obraze. */
	const sipka = (otoc = 0) => { const g = new Group(), d = new Mesh(new CylinderGeometry(0.035, 0.035, 1, 12).translate(0, 0.5, 0), mSipek), h = new Mesh(new ConeGeometry(0.1, 0.2, 18).rotateX(Math.PI).translate(0, 0.1, 0), mSipek); g.add(d, h); g.rotation.z = otoc; sipky.add(g); return { g, delka(l) { g.visible = l > 0.05; const v = Math.min(1, l / 0.25); h.scale.setScalar(v); d.position.y = 0.15 * v; d.scale.set(v, Math.max(0.001, l - 0.15 * v), v); } }; };

	const slozeny = (s) => s.rozlozeni < 0.02, jenSlozene = [deska]; // co je v rozloženém přístroji schované i bez řezu: deska pod stupnicí a přední půlka trubičky, aby byla vidět kapalina
	const mech = A ? stavAneroid() : stavManometr();

	function stavAneroid() {
		const K = T.KRABICKA, plech = kov('krabicka'), dutina = kov('krabicka', '#dfe6ec', { kov: 0.1, drsnost: 0.7 }), rezK = rez('krabicka'), oran = kov('viko'), spodV = kov('viko', '#ffc078'), rezV = rez('viko');
		// kruhová plocha nebo pás kolem svislé osy krabičky: zadní půlka stojí, přední v řezu zmizí
		const otoc = (f, u0) => (i, j) => { const u = u0 + Math.PI * i, [r, y] = f(j); return [K.x + r * Math.cos(u), y, r * Math.sin(u)]; };
		const obe = (id, f, m, k = 1) => [[Math.PI, false], [0, true]].map(([u0, predni]) => { const g = sit(48, k, otoc(f, u0)); n.pridej(id, g, m, { predni }); return (f2) => prepis(g, otoc(f2, u0)); });
		const usecka = (a, b) => (j) => [a[0] + (b[0] - a[0]) * j, a[1] + (b[1] - a[1]) * j], ri = K.r - K.stena, di = K.dno + K.stena;
		obe('krabicka', usecka([0, K.dno], [K.r, K.dno]), plech); obe('krabicka', usecka([K.r, K.dno], [K.r, K.okraj - K.viko]), plech); obe('krabicka', usecka([ri, di], [ri, K.okraj - K.viko]), dutina); obe('krabicka', usecka([0, di], [ri, di]), dutina);
		const deska = (x0, x1, y0, y1) => n.pridej('krabicka', sit(1, 1, (i, j) => [K.x + x0 + (x1 - x0) * i, y0 + (y1 - y0) * j, 0]), rezK);
		deska(-K.r, K.r, K.dno, di); deska(-K.r, -ri, di, K.okraj - K.viko); deska(ri, K.r, di, K.okraj - K.viko);
		const vrch = (p) => (j) => [K.r * j, T.vikoY(K.r * j, p)], spodek = (p) => (j) => [K.r * j, T.vikoY(K.r * j, p) - K.viko], hrana = (p) => (i, j) => { const x = -K.r + 2 * K.r * i; return [K.x + x, T.vikoY(Math.abs(x), p) - K.viko * j, 0.001]; };
		const plochy = [[vrch, obe('viko', vrch(1013), oran, 44)], [spodek, obe('viko', spodek(1013), spodV, 44)]]; obe('viko', usecka([K.r, K.okraj], [K.r, K.okraj - K.viko]), oran);
		const rezVika = pojmenuj('viko-rez', n.pridej('viko', sit(96, 1, hrana(1013)), rezV)), sloupek = n.skupina('viko'), vys = T.PRISTROJE.aneroid.stav(1013).vrch - T.vikoY(0, 1013);
		n.pridej('viko', new CylinderGeometry(0.065, 0.065, vys, 20).translate(0, -vys / 2, 0), oran, { v: sloupek }); n.pridej('viko', new CylinderGeometry(0.17, 0.17, 0.05, 24).translate(0, -vys + 0.025, 0), oran, { v: sloupek });
		// držák krabičky a čep páky patří k pouzdru
		n.pridej('pouzdro', new BoxGeometry(1.5, 0.1, H + 0.0).translate(K.x, K.dno - 0.055, -H / 2), ocel); valec('pouzdro', ocel, 0.07, [T.PAKA.x, T.PAKA.y, -H], [T.PAKA.x, T.PAKA.y, 0.1]);
		const paka = pojmenuj('paka', n.skupina('paka')), zelena = kov('paka'); paka.position.set(T.PAKA.x, T.PAKA.y, 0);
		n.pridej('paka', new BoxGeometry(T.PAKA.delka, 0.13, 0.12).translate(T.PAKA.delka / 2, 0.05, 0), zelena, { v: paka }); n.pridej('paka', new CylinderGeometry(0.13, 0.13, 0.14, 24).rotateX(Math.PI / 2), zelena, { v: paka });
		n.pridej('paka', new CylinderGeometry(0.05, 0.05, 0.16, 18).rotateX(Math.PI / 2).translate(T.PAKA.delka, 0, 0.08), zelena, { v: paka });
		const tlaci = [-0.88, -0.48, 0.48, 0.88].map((x) => ({ x, s: sipka() }));
		n.popisek('uvnitř není vzduch', [K.x, K.dno + 0.42, 0], '#1864ab', (s) => slozeny(s) && s.rez && s.krok === 1);
		return (m) => {
			for (const [f, casti] of plochy) casti.forEach((zmen) => zmen(f(m.p))); prepis(rezVika.geometry, hrana(m.p));
			sloupek.position.set(K.x, m.vrch, 0); paka.rotation.z = m.naklon;
			for (const { x, s } of tlaci) { s.g.position.set(K.x + x, T.vikoY(Math.abs(x), m.p) + 0.03, -0.12); s.delka(0.26 + (0.3 * (m.p - 960)) / 100); }
		};
	}

	function stavManometr() {
		const Q = T.TRUBICKA, N = T.NADOBA, mosaz = kov('trubicka'), uvnitr = kov('trubicka', '#fff3d6', { kov: 0, drsnost: 0.8 }), rezT = rez('trubicka'), ocelN = kov('nadoba'), uvnitrN = kov('nadoba', '#eaf1f5', { kov: 0, drsnost: 0.8 }), rezN = rez('nadoba'), modra = n.material('kapalina', barva('kapalina'), { kov: 0, drsnost: 0.3, oboustranny: true });
		// nádoba: válec s osou x, vpředu rozříznutý
		const nadoba = n.skupina('nadoba'); nadoba.position.set(N.x, N.y, 0); const L = N.pul, w = N.stena;
		n.rotacni('nadoba', [[-L, 0], [-L, N.r - 0.12], [-L + 0.12, N.r], [L - 0.12, N.r], [L, N.r - 0.12], [L, 0], [L - w, 0], [L - w, N.r - 0.16], [L - 0.16, N.r - w], [-L + 0.16, N.r - w], [-L + w, N.r - 0.16], [-L + w, 0]], ocelN, { v: nadoba, rez: true });
		// trubka: cesta(t) → bod osy a směr ven; mez = poloměr
		const pul = (cesta, r, u0) => (i, j) => { const [x, y, nx, ny] = cesta(i), u = u0 + Math.PI * j; return [x + nx * r * Math.cos(u), y + ny * r * Math.cos(u), r * Math.sin(u)]; };
		const okraj = (cesta, s) => (i, j) => { const [x, y, nx, ny] = cesta(i), r = s * (Q.dovnitr + (Q.ven - Q.dovnitr) * j); return [x + nx * r, y + ny * r, 0]; };
		const trubka = (id, m, cesta, mv, mi, mr) => { const casti = [[pul, Q.ven, Math.PI, mv], [pul, Q.dovnitr, Math.PI, mi], [pul, Q.ven, 0, mv, true], [okraj, 1, 0, mr], [okraj, -1, 0, mr]].map(([f, r, u0, mat, predni]) => { const g = sit(m, f === pul ? 14 : 1, f(cesta, r, u0)); const cast = n.pridej(id, g, mat, { predni }); if (predni && id === 'trubicka') jenSlozene.push(cast); return [g, f, r, u0]; }); return (c2) => casti.forEach(([g, f, r, u0]) => prepis(g, f(c2, r, u0))); };
		const O = T.OHYB, x0 = T.ZACATEK[0] - O, y1 = T.ZACATEK[1] - O, y0 = N.y + N.r - w - 0.02;
		trubka('nadoba', 1, (i) => [x0, y0 + (y1 - y0) * i, -1, 0], ocelN, uvnitrN, rezN); trubka('nadoba', 16, (i) => { const u = (i * Math.PI) / 2; return [x0 + O - O * Math.cos(u), y1 + O * Math.sin(u), -Math.cos(u), Math.sin(u)]; }, ocelN, uvnitrN, rezN);
		n.pridej('nadoba', new BoxGeometry(2 * Q.dovnitr, w + 0.05, 0.004).translate(x0, N.y + N.r - w / 2, 0.004), uvnitrN); // otvor ve stěně nádoby
		const osa = (o) => (i) => { const u = o.uhel * i; return [...T.bodTrubicky(o, u), Math.sin(u), -Math.cos(u)]; };
		const o0 = T.oblouk(0), ohni = trubka('trubicka', 90, osa(o0), mosaz, uvnitr, rezT);
		const konec = pojmenuj('konec-trubicky', n.skupina('trubicka')); n.pridej('trubicka', new SphereGeometry(Q.ven + 0.015, 28, 18), mosaz, { v: konec }); n.pridej('trubicka', new CylinderGeometry(0.05, 0.05, 0.26, 18).rotateX(Math.PI / 2).translate(0, 0, 0.13), mosaz, { v: konec });
		// kapalina leží u uzavřeného konce, který je nejníž; hladina je vodorovná a objem stálý
		const hladinaU = (o) => { const y = T.bodTrubicky(o, o.uhel - Q.kapalina / o.r)[1]; return (k) => TAU - Math.acos((o.stred[1] - y) / (o.r + k)); };
		const re = Q.dovnitr - 0.004, telo = (o) => { const h = hladinaU(o); return (i, j) => { const v = Math.PI * (1 + j), k = re * Math.cos(v), a = h(k); return [...T.bodTrubicky(o, a + (o.uhel - a) * i, k), re * Math.sin(v)]; }; }, celo = (o) => { const h = hladinaU(o); return (i, j) => { const k = re * (2 * j - 1), a = h(k); return [...T.bodTrubicky(o, a + (o.uhel - a) * i, k), -0.002]; }; };
		const vikoK = (o) => { const h = hladinaU(o); return (i, j) => { const v = Math.PI * (1 + i), k = re * Math.cos(v); return [...T.bodTrubicky(o, h(k), k), re * Math.sin(v) * j]; }; };
		const kapalina = [['telo', telo, 20, 14], ['celo', celo, 20, 6], ['hladina', vikoK, 14, 1]].map(([nazev, f, a, b]) => { const g = sit(a, b, f(o0)); pojmenuj('kapalina-' + nazev, n.pridej('kapalina', g, modra)); return [g, f]; });
		const tlaci = [[0.1, 1], [0.95, 1], [-0.95, 1], [-0.95, -1], [-0.4, -1], [0.1, -1], [0.95, -1]].map(([x, s]) => ({ s: sipka(s > 0 ? Math.PI : 0), m: [N.x + x, N.y + s * (N.r - w - 0.02)] }));
		for (const s of [-1, 1]) tlaci.push({ s: sipka((s * Math.PI) / 2), m: [N.x + s * (N.pul - w - 0.02), N.y] });
		return (m) => {
			ohni(osa(m.oblouk)); konec.position.set(...m.tyc[0], 0); for (const [g, f] of kapalina) prepis(g, f(m.oblouk));
			for (const { s, m: [x, y] } of tlaci) { s.g.position.set(x, y, 0); s.delka(0.12 * Math.min(1, m.p / 0.3) + 0.11 * m.p); }
		};
	}

	// ── popisky a posuvník ──
	const kde = A ? [1.75, -0.95, 0] : [1.75, -3.05, 0];
	n.popisek('tlak stoupá', kde, '#c2410c', (s) => slozeny(s) && hybe && smer > 0); n.popisek('tlak klesá', kde, '#1864ab', (s) => slozeny(s) && hybe && smer < 0);
	const koren = n.platno.closest('[data-m3]'), posuv = koren.querySelector('[data-tl=tlak]'), udaj = koren.querySelector('[data-tl=udaj]');
	let hybe = false, smer = 0, dozniva = 0, drzi = false, jel = false, cykly = null, tlak = null, stav = null;
	const naBary = (p) => { const c = Math.round(p), d = Math.floor(p); return Math.abs(p - c) < 0.01 ? ['0 barů', '1 bar', '2 bary', '3 bary'][c] : `mezi ${d} a ${d + 1} ${d ? 'bary' : 'barem'}`; }; // pro čtečku obrazovky, celá čísla
	const naPosuv = () => { if (!stav) return; const p = Number(posuv.value); n.zrusKrok(); stav.bezi = false; stav.vykon = 0; stav.cykly = Math.floor(stav.cykly) + P.faze(p); dozniva = 0.5; n.zmena(); };
	posuv.addEventListener('input', naPosuv);
	for (const [d, b] of [['pointerdown', true], ['pointerup', false], ['pointercancel', false]]) posuv.addEventListener(d, () => { drzi = b; });

	const obnov = (s) => {
		stav = s;
		// Spustit z prodlevy začne rovnou tam, kde se tlak mění; jinak by se několik vteřin nic nehnulo
		if (s.bezi && !jel) cykly = s.cykly = Math.floor(s.cykly) + P.rozjezd(s.faze);
		jel = s.bezi;
		// jádro v kroku nevybrané díly silně zešedí; tady stačí méně, ať je pořád čitelná ručička a stupnice
		if (s.krok >= 0) for (const [id, m] of materialy) if (!s.vybrane.includes(id)) m.color.copy(m.userData.barva).lerp(SEDA, id === 'cifernik' || id === 'rucicka' ? 0 : 0.3);
		// šipky a popisky jen když se tlak právě mění nebo o nich mluví krok; po Zastavit a po přepnutí zmizí
		const skok = cykly === null ? 0 : Math.abs(s.cykly - cykly), p = P.tlak(s.faze);
		dozniva = Math.max(0, dozniva - (s.dt || 0));
		hybe = (skok > 0 && skok < 3 * Math.max(s.dt, 0.016) / CYKLUS) || dozniva > 0; // rychlý přejezd na začátek kroku se nepopisuje
		if (tlak !== null && (skok > 0)) smer = Math.abs(p - tlak) < 1e-7 ? 0 : Math.sign(p - tlak);
		cykly = s.cykly;
		for (const m of jenSlozene) m.visible = !s.rez && slozeny(s);
		sipky.visible = slozeny(s) && s.rez && (hybe || !!popisPro(nastaveni).kroky[s.krok]?.sipky);
		if (p !== tlak) {
			tlak = p; const m = P.stav(p); mech(m);
			otocna.rotation.z = m.rucicka; rameno.rotation.z = m.klika;
			const [a, b] = m.tyc; tyc.position.set(a[0], a[1], 0); tyc.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]);
			if (!drzi && Math.abs(Number(posuv.value) - p) > 1e-6) posuv.value = p;
			const t = A ? `${T.cislo(p)} hPa` : naBary(p); if (udaj && udaj.textContent !== t) udaj.textContent = t; posuv.setAttribute('aria-valuetext', t);
		}
		return hybe; // ještě jeden snímek, aby šipky po zastavení zmizely
	};
	return obnov;
}

export function modelPro(nastaveni = 'aneroid') {
	const H = T.PRISTROJE[nastaveni].hloubka, A = nastaveni === 'aneroid';
	const slozeny = [[-2.9, A ? -2.9 : -4.38, -H], [2.9, 2.9, H]], rozlozeny = A ? [[-8.15, -3.7, -H], [6.65, 3.25, H]] : [[-8.85, -5.6, -H], [7.45, 4.05, H]];
	let t = 0; // jak moc je přístroj rozložený: záběr se rozšiřuje s díly
	return { ...popisPro(nastaveni), postav: (n) => { const obnov = postav(n, nastaveni); return (s) => { t = s.rozlozeni; return obnov(s); }; }, rychlost: NASOBEK / CYKLUS, otacekNaCyklus: NASOBEK, zaber: () => slozeny.map((b, i) => b.map((x, k) => x + (rozlozeny[i][k] - x) * t)) };
}
export const model = modelPro('aneroid');
