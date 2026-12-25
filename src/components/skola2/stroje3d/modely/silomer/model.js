// Siloměr s pružinou: stavba 3D dílů a pohyb. Síly, natažení i rozměry počítá sila.js, tady se jen kreslí.
import { Mesh, Group, BoxGeometry, CylinderGeometry, ConeGeometry, SphereGeometry, TorusGeometry, ExtrudeGeometry, ShapeGeometry, Shape, Path, BufferGeometry, BufferAttribute, CanvasTexture, SRGBColorSpace, MeshBasicMaterial, MeshStandardMaterial, Color, Box3 } from 'three';
import * as S from './sila.js';
import { popisPro } from './popis.js';

const TAU = Math.PI * 2, SEDA = new Color('#ccd2d8'), VYBRANO = new Color('#ffc078'), ORANZOVA = new Color('#ff7a00');
const CERVENA = '#e03131', MODRA = '#1864ab', ZELENA = '#2b8a3e';
const W = S.SIRKA, H2 = 0.34, STENA = 0.06, VYREZ = 0.3, V_REZU = 0.16; // pouzdro: šířka, půl hloubky, tloušťka stěny, půlka štěrbiny v předku, výška stěn v řezu (nízké, aby nezakryly stupnici)

/** Drát pružiny: šroubovice stálého poloměru; delka se mění, tloušťka drátu ne. */
function pruzina(zavitu = 9, R = 0.23, drat = 0.024, poZavitu = 22, kolem = 7) {
	const n = zavitu * poZavitu, g = new BufferGeometry(), pos = new Float32Array((n + 1) * kolem * 3), nor = new Float32Array(pos.length), idx = [];
	for (let i = 0; i < n; i++) for (let j = 0; j < kolem; j++) { const a = i * kolem + j, b = i * kolem + ((j + 1) % kolem); idx.push(a, b, a + kolem, b, b + kolem, a + kolem); }
	g.setAttribute('position', new BufferAttribute(pos, 3)); g.setAttribute('normal', new BufferAttribute(nor, 3)); g.setIndex(idx);
	g.userData.delka = (L) => {
		const s = L / (zavitu * TAU), q = Math.hypot(R, s);
		for (let i = 0; i <= n; i++) {
			const t = (i / n) * zavitu * TAU, c = Math.cos(t), d = Math.sin(t), T = [(-R * d) / q, -s / q, (R * c) / q], B = [T[1] * d, T[2] * c - T[0] * d, -T[1] * c]; // T × N, N = (c, 0, d)
			for (let j = 0; j < kolem; j++) {
				const u = (j / kolem) * TAU, cu = Math.cos(u), su = Math.sin(u), N = [c * cu + B[0] * su, B[1] * su, d * cu + B[2] * su], o = (i * kolem + j) * 3;
				pos.set([R * c + drat * N[0], -s * t + drat * N[1], R * d + drat * N[2]], o); nor.set(N, o);
			}
		}
		g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; g.computeBoundingSphere(); g.computeBoundingBox();
	};
	return g;
}

/** Potištěná stupnice; uhel = otočení siloměru, číslice se natočí proti němu, aby zůstaly vodorovně. */
function potisk(co, uhel, dole) {
	const p = document.createElement('canvas'), m = 256, nahore = 0.14; p.width = W * m; p.height = Math.round((nahore - dole) * m);
	const c = p.getContext('2d'); c.fillStyle = '#ffffff'; c.fillRect(0, 0, p.width, p.height); c.fillStyle = c.strokeStyle = '#212529'; c.textAlign = 'center'; c.textBaseline = 'middle';
	const pis = (t, x, y, v) => { c.save(); c.translate((x + W / 2) * m, (nahore - y) * m); c.rotate(uhel); c.font = `bold ${v * m}px Arial, sans-serif`; c.fillText(t, 0, 0.02 * m); c.restore(); };
	for (let N = 0; N <= S.ROZSAH; N++) { const y = S.znacka(co, N); for (const [a, b] of [[-0.66, -0.33], [0.33, 0.46]]) c.fillRect((a + W / 2) * m, (nahore - y - 0.014) * m, (b - a) * m, 0.028 * m); pis(String(N), 0.62, y, 0.32); }
	pis('N', 0.62, S.znacka(co, 0) + 0.36, 0.28);
	const t = new CanvasTexture(p); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; t.userData = { nahore };
	return t;
}

/** Pole, které nejde vidět, ale jde na něj klepnout dřív než na to, co je za ním (mezery mezi závity, tenké díly). */
const POLE = new MeshBasicMaterial({ colorWrite: false, depthWrite: false });
/** Klepnutí na šipku má přednost i tam, kde je nakreslená přes jiný díl. */
const napred = (m, k) => { m.raycast = function (r, z) { const v = []; Object.getPrototypeOf(this).raycast.call(this, r, v); for (const q of v) { q.distance *= k; z.push(q); } }; return m; };

function postav(n, co, st) {
	const P = S.NASTAVENI[co], dvojice = co === 'vzajemne', textury = [], materialy = [], koren = n.platno.closest('[data-m3]');
	const mat = (id, b, o) => { const m = n.material(id, b, o); materialy.push([id, m]); return m; };
	const kov = { kov: 0.65, drsnost: 0.35 }, dole = S.spodek(co), nizke = matchMedia('(max-width:999px) and (max-height:500px)'); // telefon naležato: popisky mají málo místa na výšku

	// ── jeden siloměr: osa míří dolů, závěs pružiny je v počátku ──
	function silomer(id, barva, uhly) {
		const skupiny = {}, g = (d) => (skupiny[d] ??= n.skupina(id[d])), pohyb = (d) => (skupiny[d + '+'] ??= n.skupina(id[d], { v: g(d) }));
		const obal = mat(id.pouzdro, barva, { kov: 0.15, drsnost: 0.55 }), papir = mat(id.stupnice, '#ffffff', { kov: 0, drsnost: 0.95 }), vyska = S.POUZDRO.nahore - dole, stredY = (S.POUZDRO.nahore + dole) / 2;
		const tisky = uhly.map((u) => potisk(co, u, dole + 0.05)); textury.push(...tisky); papir.map = tisky[0]; papir.userData.papir = true;
		const vPlose = (gm) => { const p = gm.attributes.position, uv = gm.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / W + 0.5, (p.getY(i) - dole - 0.05) / (0.14 - dole - 0.05)); return gm; };
		const obdelnik = (x, y0, y1) => { const s = new Shape(); s.moveTo(-x, y0); s.lineTo(x, y0); s.lineTo(x, y1); s.lineTo(-x, y1); s.closePath(); return s; };
		const okraj = W / 2 - STENA - 0.005;
		const rub = mat(id.stupnice, '#ffffff', { kov: 0, drsnost: 0.95, oboustranny: true }); rub.userData.papir = true; // zadní strana papíru, aby stupnice nezmizela, když se rozložený model otočí
		const list = (tvar, z, o) => [n.pridej(id.stupnice, vPlose(new ShapeGeometry(tvar)).translate(0, 0, z), papir, { v: g('stupnice'), ...o }), n.pridej(id.stupnice, new ShapeGeometry(tvar).translate(0, 0, z - 0.004), rub, { v: g('stupnice'), ...o })];
		const zadni = list(obdelnik(P.kryt ? okraj : W / 2, dole + 0.05, 0.14), -H2 + STENA + 0.006);
		n.pridej(id.pouzdro, new BoxGeometry(W, vyska, STENA).translate(0, stredY, -H2 + STENA / 2), obal, { v: g('pouzdro') });
		if (P.kryt) {
			const hl = 2 * H2 - STENA, casti = [[V_REZU, -H2 + STENA + V_REZU / 2, false], [hl - V_REZU, H2 - (hl - V_REZU) / 2, true]];
			for (const [h, z, predni] of casti) for (const s of [-1, 1]) n.pridej(id.pouzdro, new BoxGeometry(STENA, vyska, h).translate(s * (W / 2 - STENA / 2), stredY, z), obal, { v: g('pouzdro'), predni });
			for (const [h, z, predni] of casti) for (const y of [S.POUZDRO.nahore - STENA / 2, dole + STENA / 2]) n.pridej(id.pouzdro, new BoxGeometry(W - 2 * STENA, STENA, h).translate(0, y, z), obal, { v: g('pouzdro'), predni });
			const s = obdelnik(W / 2, dole, S.POUZDRO.nahore), dira = () => { const d = new Path(); d.moveTo(-VYREZ, dole + 0.12); d.lineTo(VYREZ, dole + 0.12); d.lineTo(VYREZ, -0.12); d.lineTo(-VYREZ, -0.12); d.closePath(); return d; };
			s.holes.push(dira()); n.pridej(id.pouzdro, new ExtrudeGeometry(s, { depth: STENA, bevelEnabled: false }).translate(0, 0, H2), obal, { v: g('pouzdro'), predni: true });
			const l = obdelnik(okraj, dole + 0.05, 0.14); l.holes.push(dira()); list(l, H2 + STENA + 0.006, { predni: true });
		} else n.pridej(id.stupnice, new BoxGeometry(0.62, 0.1, H2 + 0.3).translate(0, 0.1, -0.05), obal, { v: g('stupnice') });
		n.pridej(id.zaves, new TorusGeometry(0.13, 0.04, 10, 28).translate(0, S.POUZDRO.nahore + 0.14, 0), id.zaves === id.pouzdro ? obal : mat(id.zaves, barva, { kov: 0.15, drsnost: 0.55 }), { v: g('zaves') }); // závěs nahoře
		// pružina visí na kolíku, na jejím konci je ukazatel a tyčka s háčkem
		const ocel = mat(id.pruzina, '#adb5bd', { kov: 0.75, drsnost: 0.3 }), sit = pruzina(); sit.userData.delka(S.L0);
		n.pridej(id.pruzina, sit, ocel, { v: g('pruzina') }); n.pridej(id.pruzina, new CylinderGeometry(0.26, 0.26, 0.05, 28).translate(0, 0.01, 0), ocel, { v: g('pruzina') });
		const pole = (d, gm, v, k = 1) => napred(n.pridej(id[d], gm, POLE, { v }), k), poleP = pole('pruzina', new BoxGeometry(0.5, 1, 0.5).translate(0, -0.5, 0), g('pruzina'), 0.999);
		const modra = mat(id.ukazatel, dvojice ? CERVENA : '#1971c2', { kov: 0.1, drsnost: 0.5 }), u = pohyb('ukazatel');
		n.pridej(id.ukazatel, new BoxGeometry(1.28, 0.05, 0.05).translate(-0.02, -S.L0, -0.245), modra, { v: u }); n.pridej(id.ukazatel, new CylinderGeometry(0.27, 0.27, 0.05, 28).translate(0, -S.L0, 0), modra, { v: u });
		pole('ukazatel', new BoxGeometry(1.1, 0.22, 0.1).translate(-0.1, -S.L0, 0.2), u, 0.995);
		const tmava = mat(id.hacek, '#5c636a', kov), tyc = mat(id.ukazatel, '#5c636a', kov), h = pohyb('hacek'), T = S.tycka(co), r = S.HACEK.r, yS = -S.L0 - T - r;
		n.pridej(id.ukazatel, new CylinderGeometry(0.045, 0.045, T, 14).translate(0, -S.L0 - T / 2, 0), tyc, { v: u }); pole('ukazatel', new BoxGeometry(0.2, T, 0.1).translate(0, -S.L0 - T / 2, 0.05), u, 0.995); // tyčka k háčku patří k ukazateli
		n.pridej(id.hacek, new TorusGeometry(r, S.HACEK.drat, 10, 32, TAU * 0.76).rotateZ(-TAU * 0.51).translate(0, yS, 0), tmava, { v: h }); // otevřený nahoře vlevo
		pole('hacek', new BoxGeometry(0.62, 0.52, 0.3).translate(0, yS + 0.08, 0), h, 0.99);
		return {
			papir, tisky, skupiny, zadni,
			natahni(x) { sit.userData.delka(S.L0 + x); poleP.scale.y = S.L0 + x; u.position.y = h.position.y = -x; },
			poloz(x, y, uhel) { for (const d of ['pouzdro', 'zaves', 'stupnice', 'pruzina', 'ukazatel', 'hacek']) { const q = g(d); q.position.set(x, y, 0); q.rotation.z = uhel; } },
		};
	}

	// ── šipka síly: začíná v počátku své skupiny a míří dolů; kreslí se přes ostatní, aby byla vždycky vidět ──
	const sipka = (id, barva) => {
		const v = n.skupina(id), m = mat(id, barva, { kov: 0, drsnost: 1 }), bila = new MeshBasicMaterial({ color: '#ffffff', depthTest: false }); m.depthTest = false; m.userData.sipka = true;
		const telo = (r, kus) => [new CylinderGeometry(r, r, 1, 14).translate(0, -0.5, 0), new ConeGeometry(kus, 1, 20).rotateX(Math.PI).translate(0, 0.5, 0)];
		const [o1, o2] = telo(0.085, 0.215).map((q) => { const o = new Mesh(q, bila); o.renderOrder = 8; v.add(o); return o; }), [a, b] = telo(0.055, 0.16).map((q) => { const o = napred(n.pridej(id, q, m, { v }), 0.01); o.renderOrder = 9; return o; });
		const pole = napred(n.pridej(id, new BoxGeometry(0.17, 1, 0.1).translate(0, -0.5, 0), POLE, { v }), 0.02);
		const bod = n.pridej(id, new SphereGeometry(0.09, 20, 14), m, { v }); bod.renderOrder = 10; napred(bod, 0.01);
		return (L, videt) => { v.visible = videt && L > 0.02; if (!v.visible) return v; const h = Math.min(0.3, 0.6 * L); a.scale.y = L - h; o1.scale.y = L - h + 0.02; b.scale.y = h; b.position.y = -L; o2.scale.y = h + 0.09; o2.position.y = -L - 0.045; const r = st.stav?.rozlozeni ?? 0, vys = Math.max(L, 0.6 * r); pole.scale.set(1 + 2.4 * r, vys, 1); pole.position.y = (vys - L) / 2; return v; /* v rozloženém je kolem šipky volno, tak ať jde trefit i prstem vedle, a krátká i nad a pod */ };
	};

	const drevo = (id, b = '#a0673a') => mat(id, b, { kov: 0, drsnost: 0.8 }), popisky = {};
	const popisek = (klic, text, barva) => { popisky[klic] = { misto: [0, 0, 0], videt: false, text }; let ted = text; n.popisek(text, [0, 0, 0], barva, function () { const p = popisky[klic]; this.misto.set(...p.misto); if (p.text !== ted) this.el.textContent = ted = p.text; return p.videt; }); };
	const stul = (x0, x1, y) => { const m = new Mesh(new BoxGeometry(x1 - x0, 2 * y, 0.16), new MeshStandardMaterial({ color: '#d9bd94', roughness: 0.95 })); m.position.set((x0 + x1) / 2, 0, -H2 - 0.1); m.name = 'stul'; return n.efekt(m); };
	const provaz = (id, m, v, delka) => { n.pridej(id, new CylinderGeometry(0.035, 0.035, delka, 10).translate(0, -delka / 2, 0), m, { v }); n.pridej(id, new CylinderGeometry(0.1, 0.1, 0.9, 18).rotateZ(TAU / 4).translate(0, -delka, 0), m, { v }); napred(n.pridej(id, new BoxGeometry(0.34, delka, 0.2).translate(0, -delka / 2, 0), POLE, { v }), 0.999); };
	let nakresli;
	const slozeno = (s) => s.rozlozeni < 0.02; // stojan, stůl a popisky patří jen ke složenému siloměru

	if (!dvojice) {
		const X = S.nejvic(co), uhly = co === 'sila' ? [0, TAU / 4] : [0], silo = silomer({ zaves: 'zaves', pouzdro: co === 'sila' ? 'pouzdro' : 'stupnice', stupnice: 'stupnice', pruzina: 'pruzina', ukazatel: 'ukazatel', hacek: 'hacek' }, '#7c93a8', uhly), sip = sipka('sipka', CERVENA);
		// nosič visí okem na háčku, závaží se zářezem na něj najíždějí ze strany
		const nos = n.skupina('zavazi'), ocel = mat('zavazi', '#6c757d', kov), mosaz = mat('zavazi', '#d0a72c', { kov: 0.55, drsnost: 0.35 }), H = S.nosic(co), oko = 0.1;
		n.pridej('zavazi', new TorusGeometry(oko, 0.03, 8, 24).rotateY(TAU / 4).translate(0, 0.03 - oko, 0), ocel, { v: nos }); n.pridej('zavazi', new CylinderGeometry(0.035, 0.035, H - 2 * oko, 12).translate(0, -(H + 2 * oko) / 2 + 0.02, 0), ocel, { v: nos }); n.pridej('zavazi', new CylinderGeometry(S.KOTOUC.r, S.KOTOUC.r, 0.05, 40).translate(0, -H - 0.025, 0), ocel, { v: nos });
		const tvar = new Shape(), zarez = 0.06, a0 = Math.asin(zarez / S.KOTOUC.r); tvar.absarc(0, 0, S.KOTOUC.r, Math.PI + a0, 3 * Math.PI - a0, false); tvar.lineTo(0, zarez); tvar.lineTo(0, -zarez); tvar.closePath();
		const kotouc = new ExtrudeGeometry(tvar, { depth: S.KOTOUC.vyska, bevelEnabled: false, curveSegments: 40 }).rotateX(-TAU / 4), kotouce = Array.from({ length: P.max }, (_, i) => { const m = n.pridej('zavazi', kotouc, mosaz, { v: nos }); m.name = 'zavazi-' + i; return [m, -H + i * S.KOTOUC.krok + 0.008]; });
		// stojan, u tahu do strany stůl se sloupkem
		const stojan = n.efekt(new Group()), sm = new MeshStandardMaterial({ color: '#868e96', metalness: 0.5, roughness: 0.45 }), dm = new MeshStandardMaterial({ color: '#8a6238', roughness: 0.9 }), dno = S.pusobiste(co, X) - Math.max(H + 0.1, P.max * P.sipka) - 0.25, vrch = S.POUZDRO.nahore + 0.36;
		const tyc = (g, m, x, y, z) => { const o = new Mesh(g, m); o.position.set(x, y, z); stojan.add(o); };
		tyc(new CylinderGeometry(0.07, 0.07, vrch - dno, 18), sm, -1.35, (vrch + dno) / 2, -0.15); tyc(new CylinderGeometry(0.06, 0.06, 1.75, 18).rotateZ(TAU / 4), sm, -0.55, vrch - 0.05, -0.08); tyc(new BoxGeometry(2.9, 0.14, 1.5), dm, -0.3, dno, 0);
		tyc(new TorusGeometry(0.09, 0.03, 8, 22).rotateY(TAU / 4), sm, 0, S.POUZDRO.nahore + 0.27, 0);
		const lezato = co === 'sila' && n.efekt(new Group()), konec = -S.pusobiste(co, X) + 2.45;
		let struna;
		if (lezato) { lezato.add(stul(-1, konec + 0.45, 1.35)); const k = new Mesh(new CylinderGeometry(0.09, 0.09, 0.95, 20).rotateX(TAU / 4), dm); k.position.set(-S.POUZDRO.nahore - 0.19, 0, 0); lezato.add(k); struna = n.skupina('provazek'); provaz('provazek', drevo('provazek'), struna, 2.35); }
		st.zaber = () => (st.lezi ? [[-0.95, -1.3, -0.4], [konec + 0.35, 1.3, 0.3]] : [[-1.7, dno, -0.4], [1.45, vrch + 0.05, 0.5]]);
		popisek('F', '', '#c92a2a'); popisek('bod', 'působiště', '#2b2a26'); popisek('mimo', 'mimo rozsah', '#c2410c'); popisek('zpet', '', '#2b2a26');
		nakresli = (s, F, x) => {
			const lezi = st.lezi = s.varianta === 'stranou', uhel = lezi ? TAU / 4 : 0, K = S.pusobiste(co, x), L = F * P.sipka, na = (px, py) => (lezi ? [-py, px, 0] : [px, py, 0]);
			silo.papir.map = silo.tisky[lezi ? 1 : 0]; for (const m of silo.zadni) m.visible = !P.kryt || s.rez; silo.natahni(x); silo.poloz(0, 0, uhel); stojan.visible = !lezi && slozeno(s); if (lezato) lezato.visible = lezi && slozeno(s);
			nos.position.y = K; kotouce.forEach(([m, y], i) => { m.visible = st.g > i + 0.001; m.position.set(1.5 * S.prijezd(st.g, i) + 1.15 * s.rozlozeni, y + 0.1 * i * s.rozlozeni, 0); }); // rozložená závaží leží vedle nosiče, každé zvlášť
			if (struna) { struna.position.set(-K, 0, 0); struna.rotation.z = uhel; }
			const v = sip(L, s.proud); v.position.set(...na(0, K)); v.rotation.z = uhel;
			const p = popisky, klid = !st.jede;
			// v malém obrazu je na jednotku jen pár pixelů: cedulka se odsune tak, aby začínala až vedle šipky a nezakryla ji
			const px = 0.9 * (lezi ? n.platno.clientWidth / (konec + 1.3) : n.platno.clientHeight / (vrch - dno)) || 50, vedle = (c, x0) => Math.max(x0, 0.26 + (6 + 4.2 * c.text.length) / px);
			p.F.videt = s.proud && F > 0.05; p.F.text = `F = ${Math.round(F)} N`; if (!klid && Math.abs(F - Math.round(F)) > 0.02) p.F.videt = false;
			p.F.misto = lezi ? [-K + L / 2 + 0.1, Math.max(0.62, 28 / px), 0] : [vedle(p.F, 1.06), K - 0.42, 0];
			p.bod.videt = s.proud && F > 0.05 && (!!st.krok?.pusobiste || (s.krok < 0 && ['hacek', 'sipka'].includes(s.vybrane[0]))); p.bod.misto = lezi ? [-K, -0.62, 0] : [vedle(p.bod, 1.02), K + (nizke.matches ? 0.6 : 0.3), 0];
			p.mimo.videt = klid && F > S.ROZSAH + 0.02; p.mimo.misto = [vedle(p.mimo, 1.6), -(S.L0 + x) + 0.08, 0];
			p.zpet.videt = klid && co === 'deformace' && F < 0.01 && (S.trvale(st.nej) > 0 || !!st.krok?.popisek); p.zpet.text = S.trvale(st.nej) > 0 ? 'zůstala protažená' : 'vrátila se na nulu'; p.zpet.misto = [vedle(p.zpet, 2.2), -(S.L0 + x) + 0.1, 0];
		};
	} else {
		const id = (s) => ({ zaves: s, pouzdro: s, stupnice: s, pruzina: 'pruziny', ukazatel: 'ukazatele', hacek: 'hacky' }), L = silomer(id('levy'), '#4c86c6', [TAU / 4]), R = silomer(id('pravy'), '#4f9f63', [-TAU / 4]);
		R.skupiny.hacek.rotation.order = 'ZYX'; // pravý háček je kolem své osy otočený o čtvrt otáčky, aby se do levého zahákl
		const sL = sipka('sipky', MODRA), sP = sipka('sipky', ZELENA), kraj = S.dvojice('oba', P.max).kraj, okraj = kraj + 0.62, pv = drevo('provazky'), vL = n.skupina('provazky'), vP = n.skupina('provazky');
		provaz('provazky', pv, vL, 0.45); provaz('provazky', pv, vP, 0.45); const deska = stul(-okraj - 0.1, okraj + 0.1, 1.6);
		n.pridej('sloupek', new CylinderGeometry(0.12, 0.12, 1.05, 24).rotateX(TAU / 4).translate(kraj - 0.17, 0, 0.05), drevo('sloupek', '#7a4a21')); n.pridej('sloupek', new BoxGeometry(0.62, 1.5, 0.12).translate(kraj - 0.1, 0, -0.42), drevo('sloupek', '#8a6238'));
		st.zaber = () => [[-okraj, -1.5, -0.4], [okraj, 1.5, 0.4]];
		popisek('L', '', '#2b2a26'); popisek('P', '', '#2b2a26'); popisek('modra', 'levý táhne pravý', MODRA); popisek('zelena', 'pravý táhne levý', ZELENA);
		nakresli = (s, F, x) => {
			const d = S.dvojice(s.varianta, F), D = S.OKO; st.dvojice = d;
			for (const m of [...L.zadni, ...R.zadni]) m.visible = s.rez; L.natahni(x); R.natahni(x); L.poloz(d.vlevo + D, 0, TAU / 4); R.poloz(d.vpravo - D, 0, -TAU / 4); R.skupiny.hacek.rotation.y = TAU / 4;
			deska.visible = slozeno(s); const od = s.rozlozeni; vL.position.set(d.vlevo + 0.05 - od, 0, 0); vL.rotation.z = -TAU / 4; vP.position.set(d.vpravo - 0.05 + od, 0, 0); vP.rotation.z = TAU / 4; vP.visible = s.varianta === 'oba';
			const l = F * P.sipka, a = sL(l, s.proud), b = sP(l, s.proud); a.position.set(d.stred, 0, 0); b.position.set(d.stred, 0, 0); a.rotation.z = -TAU / 4; b.rotation.z = TAU / 4;
			const p = popisky, cele = !st.jede || Math.abs(F - Math.round(F)) < 0.02;
			p.L.text = p.P.text = `${Math.round(F)} N`; p.L.videt = p.P.videt = cele; const stredni = 0.5 * (S.znacka(co, 0) + S.znacka(co, P.max));
			p.L.misto = [d.vlevo + D - stredni, 1.42, 0]; p.P.misto = [d.vpravo - D + stredni, 1.42, 0];
			p.modra.videt = p.zelena.videt = s.proud && F > 0.05; const n = nizke.matches; p.modra.misto = [d.stred - (n ? 1.75 : 1.15), n ? -1.05 : -0.85, 0]; p.zelena.misto = [d.stred + (n ? 1.75 : 1.15), n ? -1.05 : -1.95, 0]; // telefon naležato: vedle sebe, níž je lupa
		};
	}

	// ── rozložení: posun dílů dělá jádro, tady se jen vybere posun podle varianty a jmenovky se drží dílů, i když se pružina natahuje ──
	const popis = popisPro(co), casti = popis.dily.map((d) => ({ d, stitek: d.stitek, stitekPosun: d.stitekPosun, g: n.skupina(d.id).parent })), roh = new Box3();
	let vrstva = null;
	const slozenyZaber = st.zaber;
	st.zaber = () => { const a = slozenyZaber(), t = st.stav?.rozlozeni ?? 0, b = popis.zaberRozlozeny[st.lezi ? 'stranou' : 'hlavni']; return a.map((r, i) => r.map((q, j) => q + (b[i][j] - q) * t)); };
	const posun = (s) => { const v = popis.varianty?.find((x) => x.id === s.varianta)?.dily; for (const { d, stitek, stitekPosun, g } of casti) { const j = g.userData.jednotka; d.stitek = v?.[d.id]?.stitek ?? stitek; d.stitekPosun = v?.[d.id]?.stitekPosun ?? stitekPosun; j.posun = v?.[d.id]?.rozlozeni ?? d.rozlozeni; g.position.fromArray(j.posun).multiplyScalar(s.rozlozeni); } };
	const jmenovky = (s) => {
		if (s.rozlozeni < 0.9) return;
		vrstva ??= koren.querySelector('.m3-popisky');
		casti.forEach(({ d, g }, i) => {
			const b = g.userData.jednotka.box.makeEmpty(); g.updateMatrixWorld(true);
			const projdi = (o) => { if (!o.visible) return; if (o.isMesh && o.userData.dil && o.material !== POLE) { o.geometry.boundingBox ?? o.geometry.computeBoundingBox(); b.union(roh.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)); } o.children.forEach(projdi); };
			for (const o of g.children) { projdi(o); if (popis.paroveDily?.includes(d.id) && !b.isEmpty()) break; } // dvojice dílů: jmenovka je u levého
			const je = !b.isEmpty(); if (je) b.translate(g.position.clone().negate()); else b.set(g.position.clone().set(0, 0, 0), g.position.clone().set(0, 0, 0));
			const el = vrstva?.children[i]; if (el) el.style.visibility = je ? '' : 'hidden'; // schovaná šipka nemá jmenovku
		});
	};

	// ── pohyb: st.g jde plynule po celých číslech z cesty, síla a natažení se z něj počítají v každém snímku ──
	const F = () => (co === 'vzajemne' || st.lezi ? st.g : S.silaZavazi(st.g));
	const posuv = koren.querySelector('[data-si=sila]'), udaj = koren.querySelector('[data-si=udaj]'), nazev = koren.querySelector('[data-si=nazev]');
	const zapis = (el, t) => { if (el.textContent !== t) el.textContent = t; };
	const cil = () => st.cesta.at(-1) ?? st.g;
	st.jdi = (cesta, { od, nova } = {}) => { if (nova) st.nej = 0; if (od != null) st.g = od; st.cesta = [...cesta]; st.v = 0; if (nova && st.g > cesta[0]) st.g = cesta[0]; };
	st.jdi([P.zacatek]); st.g = P.zacatek; st.cesta = [];
	let krok = -1, usek = -1, bezel = false;
	st.uklid = () => { for (const t of textury) t.dispose(); };
	return function obnov(s) {
		st.stav = s; st.lezi = s.varianta === 'stranou';
		st.krok = s.krok >= 0 ? popisPro(co).kroky[s.krok] : null;
		if (s.krok !== krok || st.znovu) { krok = s.krok; if (st.krok) st.jdi(st.krok.cesta, st.krok); st.znovu = false; }
		if (st.znovuChod) bezel = st.znovuChod = false; // Zastavit a Spustit v jediném snímku je taky nový začátek
		if (s.bezi) {
			const D = S.DEJ[co];
			if (!bezel) { let i = D.findIndex((x, j) => x !== st.g && (D.at(j - 1) === st.g || S.trvale(st.nej) > 0)); if (i < 0) i = co === 'deformace' ? 0 : D.findIndex((x) => Math.abs(x - st.g) >= 0.5); if (S.trvale(st.nej) > 0) i = 0; s.cykly = Math.floor(s.cykly) + (s.faze > (i / D.length) * S.KONEC_DEJE ? 1 : 0) + (i / D.length) * S.KONEC_DEJE + 1e-6; usek = -1; }
			else if (s.faze >= S.KONEC_DEJE) s.cykly = Math.floor(s.cykly) + 1;
			const i = S.usekDeje(co, ((s.cykly % 1) + 1) % 1);
			if (i !== usek) { usek = i; const nova = co === 'deformace' && i === 0; st.jdi([D[i]], { nova, od: nova && st.g > 1 ? 0 : null }); /* nová pružina začíná prázdná, ať závaží hned přijíždějí */ }
		}
		bezel = s.bezi;
		// pohyb k cíli: jedno závaží aspoň 0,4 s, celá cesta nejvýš asi 1,5 s
		let dt = s.dt || 0;
		while (st.cesta.length && (dt > 0 || s.omezeny)) {
			const r = st.cesta[0] - st.g; st.v ||= Math.max(2.5, Math.abs(r) / 1.4);
			if (s.omezeny || Math.abs(r) <= st.v * dt) { dt -= Math.abs(r) / st.v; st.g = st.cesta.shift(); st.v = 0; st.nej = Math.max(st.nej, F()); } else { st.g += Math.sign(r) * st.v * dt; dt = 0; }
		}
		st.jede = st.cesta.length > 0; const sila = F(); st.nej = Math.max(st.nej, sila); st.F = sila; st.x = S.natazeni(co, sila, st.nej);
		posun(s); nakresli(s, sila, st.x); jmenovky(s); if (!slozeno(s)) for (const p of Object.values(popisky)) p.videt = false;
		// vybraný díl svítí, ostatní zešednou jen trochu, ať jde pořád číst stupnice; šipka barvu nemění
		if (s.vybrane.length) for (const [id, m] of materialy) {
			const vyb = s.vybrane.includes(id);
			if (m.userData.sipka) { m.color.copy(m.userData.barva); m.emissiveIntensity = 0; } else if (!vyb) m.color.copy(m.userData.barva).lerp(SEDA, m.userData.papir ? 0 : 0.45); else if (m.userData.papir) { m.color.copy(VYBRANO); m.emissiveIntensity = 0; } else { m.color.copy(m.userData.barva).lerp(ORANZOVA, 0.8); m.emissiveIntensity = 0.3; }
		}
		const c = cil(), hmot = !st.lezi && !dvojice, t = hmot ? `${c * 100} g` : `${c} N`; zapis(udaj, t); posuv.setAttribute('aria-valuetext', t); if (co === 'sila') zapis(nazev, st.lezi ? 'Tah' : 'Závaží');
		if (!st.drzi && Number(posuv.value) !== c) posuv.value = c;
		return st.jede;
	};
}

function pripoj({ koren, scena, karta }, st) {
	const s = scena.stav, posuv = koren.querySelector('[data-si=sila]'), rucne = (cesta, o) => { if (s.krok >= 0) scena.vyber(null); scena.chod(false); s.vykon = 0; st.jdi(cesta, o); scena.budik(); karta(); };
	posuv.addEventListener('input', () => rucne([Number(posuv.value)]));
	posuv.addEventListener('pointerdown', () => { st.drzi = true; });
	for (const t of ['pointerup', 'pointercancel', 'blur']) posuv.addEventListener(t, () => { st.drzi = false; scena.budik(); });
	koren.querySelector('[data-si=nova]')?.addEventListener('click', () => rucne([0], { nova: true, od: 0 }));
	koren.addEventListener('click', (e) => {
		const b = e.target.closest('button');
		if (b?.dataset.krok) { st.znovu = true; scena.budik(); } // stejný krok podruhé se přehraje znovu
		if (b?.dataset.akce === 'chod') st.znovuChod = true;
		if (b?.dataset.varianta) scena.vychozi(); // po otočení nebo přiblížení by jinak byla druhá poloha mimo záběr
	});
}

export function modelPro(co = 'sila') {
	const st = { g: S.NASTAVENI[co].zacatek, nej: 0, cesta: [], v: 0, F: 0, x: 0, lezi: false }; // st je vidět i pro zkoušky
	return { ...popisPro(co), postav: (n) => postav(n, co, st), pripoj: (o) => pripoj(o, st), uklid: () => st.uklid?.(), deje: st, rychlost: 0.36, otacekNaCyklus: 4, zaber: () => st.zaber() };
}
export const model = modelPro('sila');
