// Pokoj s topením: stavba pokoje a vykreslení děje. Děj počítá pokoj.js, ovládání řeší jádro.
import { InstancedMesh, SphereGeometry, CylinderGeometry, ConeGeometry, BoxGeometry, PlaneGeometry, ShapeGeometry, Shape, Path, LatheGeometry, MeshBasicMaterial, MeshStandardMaterial, Matrix4, Quaternion, Vector2, Vector3, Color, Mesh, Group, BufferAttribute } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { POKOJ, OKNO, TOPENI, STUL, SKLENICE, KOBEREC, SLUNCE, LZICKA, CASTICE, PAPRSKY, SMER, ROZTEC, VZDUCHU, dopad, vytvorPokoj } from './pokoj.js';
import { popis } from './popis.js';

// co má být v obraze: celý pokoj se Sluncem, nebo místo děje v kroku
const CELEK = [[-6.2, 0, -1.6], [3.45, 5.3, 1.6]];
const ZABERY = [[[-3.5, 0, -1.4], [0.9, 4.2, 1.4]], [[-3.5, 0, -1.6], [3.45, 4.9, 1.6]], [[1.1, 1.2, 0.5], [2.6, 2.85, 1.3]], [[-6.2, -0.9, -1.2], [0.7, 5.3, 1.2]], CELEK];
const ZACATKY = [0, 14, 14, 14, 14]; // kolik sekund už v kroku topení topí
const BEZ_VZDUCHU = [2, 3], BEZ_PAPRSKU = [0, 1, 2]; // krok ukazuje jen svůj způsob šíření tepla
let zaberTed = CELEK, ovl = null;
const STRED = (q) => q[0].map((v, i) => (v + q[1][i]) / 2);

function postav(n) {
	zaberTed = CELEK;
	const mat = (id, barva, dal = {}) => n.material(id, barva, { kov: 0, drsnost: 0.85, ...dal });
	const kulisa = (g, barva) => n.efekt(new Mesh(g, new MeshStandardMaterial({ color: barva, roughness: 0.95, metalness: 0 })));
	const kvadr = (x0, x1, y0, y1, z0, z1) => new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
	const { x0, x1, y1, z0, z1 } = POKOJ, sirka = x1 - x0, hloubka = z1 - z0;

	// ── pokoj: stěny jsou vidět jen zevnitř, aby po otočení nic nezakrývaly ──
	kulisa(new PlaneGeometry(sirka, y1).translate(0, y1 / 2, z0), '#fff3df');
	kulisa(new PlaneGeometry(sirka, hloubka).rotateX(-Math.PI / 2), '#e2c9a4');
	kulisa(new PlaneGeometry(sirka, hloubka).rotateX(Math.PI / 2).translate(0, y1, 0), '#fffaf0');
	kulisa(new PlaneGeometry(hloubka, y1).rotateY(-Math.PI / 2).translate(x1, y1 / 2, 0), '#fbe9cf');
	const stena = new Shape([[z0, 0], [z1, 0], [z1, y1], [z0, y1]].map((p) => new Vector2(...p)));
	stena.holes.push(new Path([[-OKNO.z, OKNO.y0], [-OKNO.z, OKNO.y1], [OKNO.z, OKNO.y1], [OKNO.z, OKNO.y0]].map((p) => new Vector2(...p))));
	kulisa(new ShapeGeometry(stena).rotateY(Math.PI / 2).translate(x0, 0, 0), '#fbe9cf');
	const h = 0.035, hrany = [];
	for (const y of [0, y1]) { for (const z of [z0, z1]) hrany.push(kvadr(x0 - h, x1 + h, y - h, y + h, z - h, z + h)); for (const x of [x0, x1]) hrany.push(kvadr(x - h, x + h, y - h, y + h, z0, z1)); }
	for (const x of [x0, x1]) for (const z of [z0, z1]) hrany.push(kvadr(x - h, x + h, 0, y1, z - h, z + h));
	kulisa(mergeGeometries(hrany), '#8a6a48');

	// ── okno, topení, koberec, stůl ──
	const ram = mat('okno', '#ffffff'), r = 0.07;
	for (const [a, b, c, d] of [[OKNO.y0 - r, OKNO.y0, -OKNO.z - r, OKNO.z + r], [OKNO.y1, OKNO.y1 + r, -OKNO.z - r, OKNO.z + r], [OKNO.y0, OKNO.y1, -OKNO.z - r, -OKNO.z], [OKNO.y0, OKNO.y1, OKNO.z, OKNO.z + r]]) n.pridej('okno', kvadr(x0 - 0.06, x0 + 0.06, a, b, c, d), ram);
	const skloM = mat('okno', '#a5d8ff', { drsnost: 0.2 });
	n.pridej('okno', kvadr(x0 - 0.015, x0 + 0.015, OKNO.y0, OKNO.y1, -OKNO.z, OKNO.z), skloM);
	const topeniM = mat('topeni', '#f06a5a', { drsnost: 0.6 }), T = TOPENI, zeber = 9;
	for (let i = 0; i < zeber; i++) { const z = -T.z + (i * 2 * T.z) / zeber; n.pridej('topeni', kvadr(T.x0, T.x1, T.y0, T.y1, z + 0.025, z + (2 * T.z) / zeber - 0.025), topeniM); }
	for (const y of [T.y0 + 0.12, T.y1 - 0.12]) n.pridej('topeni', kvadr(T.x0 + 0.06, T.x1 - 0.06, y - 0.05, y + 0.05, -T.z, T.z), topeniM);
	const koberecM = mat('koberec', '#5c4632', { drsnost: 1 });
	n.pridej('koberec', kvadr(KOBEREC.x0, KOBEREC.x1, 0.005, KOBEREC.y, KOBEREC.z0, KOBEREC.z1), koberecM);
	const skvrnaM = new MeshBasicMaterial({ color: '#ffe066', transparent: true, depthWrite: false });
	const sx0 = dopad(OKNO.y0), sx1 = dopad(OKNO.y1);
	const skvrna = n.efekt(new Mesh(new PlaneGeometry(sx1 - sx0, 2 * OKNO.z).rotateX(-Math.PI / 2).translate((sx0 + sx1) / 2, KOBEREC.y + 0.012, 0), skvrnaM));
	const drevo = [kvadr(STUL.x0, STUL.x1, STUL.y - 0.09, STUL.y, STUL.z0, STUL.z1)];
	for (const x of [STUL.x0 + 0.08, STUL.x1 - 0.08]) for (const z of [STUL.z0 + 0.08, STUL.z1 - 0.08]) drevo.push(kvadr(x - 0.05, x + 0.05, 0, STUL.y - 0.09, z - 0.05, z + 0.05));
	kulisa(mergeGeometries(drevo), '#b98553');

	// ── sklenice s čajem ──
	const S = SKLENICE, sklenkaM = mat('caj', '#dbeafe', { drsnost: 0.15, oboustranny: true }), cajM = mat('caj', '#b5540f', { drsnost: 0.4 });
	n.pridej('caj', new CylinderGeometry(S.r - 0.03, S.r - 0.03, S.hladina - S.y0 - 0.04, 40).translate(S.x, (S.hladina + S.y0 + 0.04) / 2, S.z), cajM).renderOrder = 2;
	n.pridej('caj', new LatheGeometry([[0, 0.01], [S.r, 0.01], [S.r, S.y1 - S.y0], [S.r - 0.025, S.y1 - S.y0]].map((p) => new Vector2(...p)), 40).translate(S.x, S.y0, S.z), sklenkaM).renderOrder = 3;

	// ── lžička: barva každého místa podle jeho teploty ──
	const L = LZICKA, natoc = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(L.smer[0], L.smer[1], 0)), lzicka = new Group();
	lzicka.position.set(L.a[0], L.a[1], S.z); lzicka.quaternion.copy(natoc);
	const nasad = new CylinderGeometry(0.095, 0.095, L.delka - 0.05, 20, 30).scale(1, 1, 0.38).translate(0, L.delka / 2 + 0.025, 0), nabera = new SphereGeometry(1, 24, 20).scale(0.19, 0.24, 0.07).translate(0, 0.1, 0), konec = new SphereGeometry(0.095, 20, 12).scale(1, 0.5, 0.38).translate(0, L.delka, 0);
	const tvar = mergeGeometries([nasad, nabera, konec]), bodu = tvar.attributes.position.count, vyska = tvar.attributes.position;
	tvar.setAttribute('color', new BufferAttribute(new Float32Array(bodu * 3), 3));
	const lzickaM = mat('lzicka', '#ffffff', { kov: 0.25, drsnost: 0.35 }); lzickaM.vertexColors = true;
	n.skupina('lzicka').add(lzicka);
	n.pridej('lzicka', tvar, lzickaM, { v: lzicka });
	n.tukaci('lzicka', new CylinderGeometry(0.24, 0.24, L.delka * 0.62, 8).translate(0, L.delka * 0.7, 0), { v: lzicka });
	const kulicky = (kolik, m) => { const s = new InstancedMesh(new SphereGeometry(1, 14, 10), m, kolik); s.frustumCulled = false; return s; };
	const kov = n.efekt(kulicky(CASTICE.length, new MeshBasicMaterial({ color: '#ffffff' })));
	kov.renderOrder = 1; kov.position.copy(lzicka.position); kov.quaternion.copy(natoc);

	// ── vzduch ──
	const vzduchM = mat('vzduch', '#ffffff', { drsnost: 0.5 }), vzduch = kulicky(VZDUCHU, vzduchM);
	const m4 = new Matrix4(), q0 = new Quaternion(), pm = new Vector3(), ps = new Vector3(), barva = new Color();
	const STUPNE = ['#1971c2', '#b08fc7', '#e03131'].map((c) => new Color(c));
	const teplota = (t) => { const u = Math.min(1, Math.max(0, t)) * 2; return u < 1 ? barva.copy(STUPNE[0]).lerp(STUPNE[1], u) : barva.copy(STUPNE[1]).lerp(STUPNE[2], u - 1); };
	for (let i = 0; i < VZDUCHU; i++) { vzduch.setMatrixAt(i, m4.identity()); vzduch.setColorAt(i, barva); }
	n.pridej('vzduch', vzduch);

	// ── Slunce a paprsky ──
	const slunceM = mat('slunce', '#ffd43b', { drsnost: 1 });
	n.pridej('slunce', new SphereGeometry(SLUNCE.r, 32, 24).translate(SLUNCE.x, SLUNCE.y, SLUNCE.z), slunceM);
	const svisle = new Vector3(0, 1, 0), poPaprsku = new Quaternion().setFromUnitVectors(svisle, new Vector3(SMER[0], SMER[1], 0));
	const carek = PAPRSKY.map((p) => Math.ceil(p.delka / ROZTEC) + 1), paprsky = n.efekt(new InstancedMesh(new CylinderGeometry(1, 1, 1, 8), new MeshBasicMaterial({ color: '#e67700' }), carek.reduce((a, b) => a + b)));
	paprsky.frustumCulled = false;
	const hroty = n.efekt(new Group());
	for (const p of PAPRSKY) { const k = new Mesh(new ConeGeometry(0.09, 0.2, 14), new MeshBasicMaterial({ color: '#e67700' })); k.position.set(p.od[0] + SMER[0] * (p.delka - 0.1), p.od[1] + SMER[1] * (p.delka - 0.1), p.z); k.quaternion.copy(poPaprsku); hroty.add(k); }

	// ── šipky vzduchu a názvy ──
	const sipka = (a, b, c) => { const g = new Group(), m = new MeshBasicMaterial({ color: c }), d = new Vector3(...b).sub(new Vector3(...a)), l = d.length(); g.add(new Mesh(new CylinderGeometry(0.05, 0.05, l - 0.3, 10).translate(0, (l - 0.3) / 2, 0), m), new Mesh(new ConeGeometry(0.15, 0.34, 14).translate(0, l - 0.17, 0), m)); g.position.set(...a); g.quaternion.setFromUnitVectors(svisle, d.normalize()); return n.efekt(g); };
	const nahoru = sipka([-2.35, 1.0, 1.2], [-2.35, 3.2, 1.2], '#c92a2a'), ostatni = [sipka([-1.2, 3.75, 1.2], [1.4, 3.75, 1.2], '#c92a2a'), sipka([2.95, 3.3, 1.2], [2.95, 1.2, 1.2], '#1864ab'), sipka([0.3, 0.35, 1.35], [-2.2, 0.35, 1.35], '#1864ab')];
	const TMAVA = '#2b2a26', TEPLA = '#b02525', CHLADNA = '#1864ab', RUDA = '#a04d00';
	const celek = (s) => (s.krok < 0 && !s.vybrane.length) || s.krok === 4;
	for (const [t, m, b, kdy] of [
		['proudění', [0.2, 4.4, 1.2], TEPLA, celek], ['vedení', [2.35, 3.25, 0.9], TMAVA, celek], ['záření', [-4.3, 4.35, 0], RUDA, celek],
		['teplejší vzduch', [-1.3, 2.6, 1.2], TEPLA, (s) => s.krok === 0], ['topení', [-2.75, 0.45, 1], TMAVA, (s) => s.krok === 0],
		['teplejší vzduch', [0.1, 4.4, 1.2], TEPLA, (s) => s.krok === 1], ['chladnější vzduch', [1.9, 2.4, 1.2], CHLADNA, (s) => s.krok === 1],
		['chladnější konec', [1.95, 2.75, 0.9], CHLADNA, (s) => s.krok === 2], ['teplejší konec', [1.6, 1.36, 1.3], TEPLA, (s) => s.krok === 2],
		['záření', [-4.3, 4.35, 0], RUDA, (s) => s.krok === 3], ['koberec', [-2.2, 0.45, 1.3], TMAVA, (s) => s.krok === 3],
	]) n.popisek(t, m, b, kdy);

	const p = vytvorPokoj(); p.zacni(14);
	let casPred = 0, krokPred = -1;
	n.platno.__pokoj = p; // pro zkoušky
	const vsechny = [ram, skloM, topeniM, koberecM, sklenkaM, cajM, lzickaM, vzduchM, slunceM];
	const pruhledny = (m, o) => { if (!m.transparent) { m.transparent = true; m.needsUpdate = true; } m.depthWrite = false; m.opacity = o; };
	const rohova = new Color('#ff5a36'), zluta = new Color('#ffe066');

	return function obnov(s) {
		if (s.krok >= 0 && s.krok !== krokPred) { p.zacni(ZACATKY[s.krok]); if (s.omezeny) p.jed(7); } // krok začíná vždy ze stejného stavu
		krokPred = s.krok;
		zaberTed = s.krok >= 0 ? ZABERY[s.krok] : CELEK;
		ovl?.cursor.set(...STRED(zaberTed)); // jádro drží střed pohledu v okolí tohoto bodu, zblízka by jinak pohled minul sklenici
		const dt = Math.max(0, s.cas - casPred); casPred = s.cas;
		if (dt) p.jed(dt);

		const zblizka = s.krok === 2, uzky = n.platno.clientWidth < 600;
		if (s.krok >= 0) for (const m of vsechny) { m.color.copy(m.userData.barva); m.emissiveIntensity = 0; } // v kroku pokoj nešedne, děj ukazuje záběr
		if (!s.vybrane.includes('slunce') || s.krok >= 0) { slunceM.emissive.set('#ffa800'); slunceM.emissiveIntensity = 0.45; }
		pruhledny(skloM, 0.3); pruhledny(sklenkaM, 0.18); pruhledny(cajM, zblizka ? 0.35 : 0.6);
		if (zblizka) pruhledny(lzickaM, 0.3); else if (lzickaM.transparent) { lzickaM.transparent = false; lzickaM.depthWrite = true; lzickaM.opacity = 1; lzickaM.needsUpdate = true; }

		// lžička
		const barvy = tvar.attributes.color;
		for (let i = 0; i < bodu; i++) { teplota(p.teplotaLzicky(vyska.getY(i))); barvy.setXYZ(i, barva.r, barva.g, barva.b); }
		barvy.needsUpdate = true;
		kov.visible = zblizka;
		if (zblizka) {
			CASTICE.forEach((c, i) => { const t = p.teplotaLzicky(c.l), a = 0.006 + 0.016 * t, f = p.kmity[i]; kov.setMatrixAt(i, m4.compose(pm.set(c.q + a * Math.sin(f), c.l + a * Math.cos(1.3 * f + i), 0), q0, ps.setScalar(0.026))); kov.setColorAt(i, teplota(t)); });
			kov.instanceMatrix.needsUpdate = kov.instanceColor.needsUpdate = true;
		}

		// vzduch
		vzduch.visible = !BEZ_VZDUCHU.includes(s.krok);
		const rv = uzky ? 0.105 : 0.075;
		p.vzduch.forEach((v, i) => { vzduch.setMatrixAt(i, m4.compose(pm.set(v.x, v.y, v.z), q0, ps.setScalar(rv))); vzduch.setColorAt(i, teplota(v.T)); });
		vzduch.instanceMatrix.needsUpdate = vzduch.instanceColor.needsUpdate = true;
		nahoru.visible = celek(s) || s.krok === 0 || s.krok === 1; ostatni.forEach((g) => { g.visible = celek(s) || s.krok === 1; });

		// záření: čárky běží po paprsku od Slunce ke koberci
		const zari = !BEZ_PAPRSKU.includes(s.krok), tl = uzky ? 0.038 : 0.026;
		paprsky.visible = hroty.visible = zari;
		let k = 0;
		PAPRSKY.forEach((u, j) => { for (let i = 0; i < carek[j]; i++) { const a = ((p.svetlo % ROZTEC) + (i - 1) * ROZTEC), od = Math.max(0, a), konec2 = Math.min(u.delka - 0.18, a + 0.3), d = konec2 - od, st = (od + konec2) / 2; paprsky.setMatrixAt(k++, d > 0.01 ? m4.compose(pm.set(u.od[0] + SMER[0] * st, u.od[1] + SMER[1] * st, u.z), poPaprsku, ps.set(tl, d, tl)) : m4.makeScale(0, 0, 0)); } });
		paprsky.instanceMatrix.needsUpdate = true;
		skvrna.visible = zari; skvrnaM.color.copy(zluta).lerp(rohova, p.koberec); skvrnaM.opacity = 0.4 + 0.45 * p.koberec;
	};
}

export const model = { ...popis, rychlost: 0.2, otacekNaCyklus: 1, postav, zaber: () => zaberTed, pripoj: ({ scena }) => { ovl = scena.ovl; }, uklid: () => { ovl = null; } };
