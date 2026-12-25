// Hranol a kapka duhy: stavba 3D dílů a jejich děj. Dráhy světla i míchání barev počítá fyzika.js.
import { Mesh, InstancedMesh, BoxGeometry, CylinderGeometry, SphereGeometry, CapsuleGeometry, CircleGeometry, PlaneGeometry, LatheGeometry, ExtrudeGeometry, EdgesGeometry, LineSegments, LineBasicMaterial, Shape, BufferGeometry, Float32BufferAttribute, MeshBasicMaterial, MeshStandardMaterial, CanvasTexture, SRGBColorSpace, DoubleSide, Matrix4, Quaternion, Vector2, Vector3, Color } from 'three';
import * as F from './fyzika.js';
import { popis, POSUVNIK, stavovaVeta } from './popis.js';

const SVIT = new Color('#ff7a00'), Y = new Vector3(0, 1, 0), DOBA = 2.4, KLID = 1.4; // s: průchod světla a pauza po Spustit
const DILKY = { hranol: [4, 6, 34], spojka: [4, 6, 18, 3, 26], kapka: [6, 14, 14, 22] };
const VENKU = { od: -11, do: 23.5 };
const hexZ = (c) => { const k = new Color().setRGB(...c); return k; };

/**
 * Těleso svazku: průřezy z fyziky vytažené do hloubky. Barvy jsou v každém místě spočítané, délka se řídí počtem kreslených průřezů.
 * Boky mají průměr krajní šestiny svazku: samotný lem je tenký jako vlas a přes celou hloubku by vypadal jako pruh navíc.
 */
function teleso(mesh, R, hloubka) {
	const K = R[0].barvy.length, L = Math.round(K / 6), pos = [], col = [], idx = [], V = 2 * K + 4, prumer = (b) => [0, 1, 2].map((i) => b.reduce((s, c) => s + c[i], 0) / b.length);
	R.forEach((r, i) => {
		const h = hloubka(r), bod = (k, z, c) => { pos.push(r.a[0] + (r.b[0] - r.a[0]) * k, r.a[1] + (r.b[1] - r.a[1]) * k, z); col.push(...c); };
		for (const z of [h, -h]) for (let q = 0; q < K; q++) bod(q / (K - 1), z, r.barvy[q]);
		for (const [k, c] of [[0, prumer(r.barvy.slice(0, L))], [1, prumer(r.barvy.slice(-L))]]) for (const z of [h, -h]) bod(k, z, c);
		if (i) { const a = (i - 1) * V, b = i * V, ctyr = (p, q) => idx.push(a + p, b + p, a + q, a + q, b + p, b + q); for (let q = 0; q < K - 1; q++) { ctyr(q, q + 1); ctyr(K + q, K + q + 1); } ctyr(2 * K, 2 * K + 1); ctyr(2 * K + 2, 2 * K + 3); }
	});
	mesh.geometry.dispose(); const g = mesh.geometry = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('color', new Float32BufferAttribute(col, 3)); g.setIndex(idx); g.userData = { pruh: 12 * K, R };
}

/** Zásoba tyček, každá může mít svou barvu. */
function tycky(r, nejvic, hran = 8) {
	const q = new InstancedMesh(new CylinderGeometry(r, r, 1, hran), new MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), nejvic); q.frustumCulled = false; q.count = 0;
	const m4 = new Matrix4(), a = new Vector3(), b = new Vector3(), d = new Vector3(), kv = new Quaternion(), mer = new Vector3(), c = new Color();
	return { q, smaz() { q.count = 0; }, cara(p, s, barva) { if (q.count >= nejvic) return; a.set(p[0], p[1], 0); b.set(s[0], s[1], 0); d.copy(b).sub(a); const l = d.length(); if (l < 1e-4) return; kv.setFromUnitVectors(Y, d.normalize()); q.setMatrixAt(q.count, m4.compose(a.add(b).multiplyScalar(0.5), kv, mer.set(1, l, 1))); q.setColorAt(q.count++, c.setRGB(...barva)); },
		hotovo() { q.instanceMatrix.needsUpdate = true; if (q.instanceColor) q.instanceColor.needsUpdate = true; q.computeBoundingSphere(); q.visible = q.count > 0; } };
}

function postav(n, ovladac) {
	const vlastni = [], svuj = (id, m) => { vlastni.push([id, m, m.opacity]); return m; }; // materiály, které jádro nemá měnit
	const sklo = (id, barva, o) => svuj(id, new MeshStandardMaterial({ color: barva, metalness: 0, roughness: 0.08, transparent: true, opacity: o, depthWrite: false }));
	const pojmenuj = (jmeno, o) => { o.name = jmeno; return o; }, matny = { kov: 0, drsnost: 0.8 }, kov = { kov: 0.5, drsnost: 0.45 };
	const box = (x, y, z) => new BoxGeometry(x, y, z);
	const svazekMesh = (id, jmeno) => { const m = pojmenuj(jmeno, new Mesh(new BufferGeometry(), new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, toneMapped: false }))); m.frustumCulled = false; m.renderOrder = 1; n.pridej(id, m); return m; };
	/** Neviditelné válce kolem svazku, aby do něj šlo klepnout prstem. */
	const obal = (id, r) => { const t = tycky(r, 8, 6); t.q.userData.neviditelny = true; n.pridej(id, t.q); const h = t.hotovo; t.hotovo = () => { h(); t.q.visible = false; }; return t; };

	// ── hranol: těleso, hrany, zdroj světla, spojka, stínítko ──
	const hranol = pojmenuj('hranol', n.skupina('hranol'));
	{
		const s = new Shape(F.vrcholy(0).map((p) => new Vector2(...p))), g = new ExtrudeGeometry(s, { depth: F.HRANOL.delka, bevelEnabled: false }).translate(0, 0, -F.HRANOL.delka / 2);
		const m = n.pridej('hranol', g, sklo('hranol', '#a9dcff', 0.26), { v: hranol }); m.renderOrder = 4;
		const h = new LineSegments(new EdgesGeometry(g), new LineBasicMaterial({ color: '#e7f5ff', toneMapped: false })); h.raycast = () => {}; h.renderOrder = 5; hranol.add(h);
	}
	const osaZ = (g, d, u) => { d.position.set(u[0], u[1], 0); d.rotation.z = F.uhel(F.OSA) * F.RAD; return g; };
	{ // zdroj: skříňka se štěrbinou
		const g = n.skupina('svetlo'), z = F.paprsekHranolem(535, 0, 0, false).body[0]; g.position.set(z[0], z[1], 0); g.rotation.z = 30 * F.RAD; const m = n.material('svetlo', '#868e96', kov);
		n.pridej('svetlo', box(2.2, 2.2, 3.4).translate(-1.12, 0, 0), m, { v: g }); n.pridej('svetlo', new PlaneGeometry(2 * F.SVAZEK.pulZ + 0.2, F.SVAZEK.sirka + 0.2).rotateY(Math.PI / 2).translate(0.005, 0, 0), new MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), { v: g });
	}
	const cocka = pojmenuj('spojka', n.skupina('spojka'));
	{
		const { R, pul, otvor, stred } = F.SPOJKA, N = 24, plocha = (r) => pul - R + Math.sqrt(R * R - r * r), prof = [...Array(N + 1)].map((_, i) => new Vector2((otvor * i) / N, -plocha((otvor * i) / N)));
		osaZ(null, cocka, stred); const g = new LatheGeometry([...prof, ...prof.map((p) => new Vector2(p.x, -p.y)).reverse()], 64).rotateZ(-Math.PI / 2);
		n.pridej('spojka', g, sklo('spojka', '#8fd0f7', 0.34), { v: cocka }).renderOrder = 4;
		n.pridej('spojka', new LatheGeometry([[otvor, -0.3], [otvor + 0.35, -0.3], [otvor + 0.35, 0.3], [otvor, 0.3], [otvor, -0.3]].map((p) => new Vector2(...p)), 64).rotateZ(-Math.PI / 2), n.material('spojka', '#ced4da', { ...kov, oboustranny: true }), { v: cocka });
	}
	const { pul: P, pulZ: PZ } = F.STINITKO, BODU = 40, stin = n.skupina('stinitko'), el = document.createElement('canvas'), c2 = el.getContext('2d'); el.width = 2 * PZ * BODU; el.height = 2 * P * BODU;
	const tex = new CanvasTexture(el); tex.colorSpace = SRGBColorSpace; tex.anisotropy = 4; osaZ(null, stin, F.STINITKO.stred);
	n.pridej('stinitko', box(0.4, 2 * P + 0.5, 2 * PZ + 0.5).translate(0.23, 0, 0), n.material('stinitko', '#ced4da', matny), { v: stin });
	const platno = pojmenuj('platno', n.pridej('stinitko', new PlaneGeometry(2 * PZ, 2 * P).rotateY(-Math.PI / 2), new MeshBasicMaterial({ map: tex, toneMapped: false }), { v: stin })); platno.userData.el = el;
	const svHranol = [svazekMesh('svetlo', 'svazek-bily'), svazekMesh('spektrum', 'svazek-barevny')], obHranol = [obal('svetlo', 0.9), obal('spektrum', 0.9)];

	/** Co dopadne na stínítko: každý řádek plátna sečte barvy, které na něj přijdou. */
	function promitni(st, sviti) {
		c2.fillStyle = '#414b59'; c2.fillRect(0, 0, el.width, el.height);
		if (sviti) {
			const R = F.VLNY.map((nm) => [-1, 1].map((k) => F.naStinitku(F.paprsekHranolem(nm, (k * F.SVAZEK.sirka) / 2, st.natoceni, st.spojka).body.at(-1))).sort((a, b) => a - b));
			const h = F.SVAZEK.pulZ * (st.spojka ? Math.abs(1 - (F.STINITKO.u - F.SPOJKA.u) / F.OHNISKO) : 1), zesil = Math.max(h, 0.2);
			for (let y = 0; y < el.height; y++) { const v = P - (y + 0.5) / BODU, b = F.smes((i) => R[i][0] <= v && v <= R[i][1]); if (b) { c2.fillStyle = hexZ(b).getStyle(); c2.fillRect((PZ - zesil) * BODU, y, 2 * zesil * BODU, 1); } }
		}
		tex.needsUpdate = true;
	}

	// ── velká kapka ──
	const kapkaG = n.skupina('kapka'), VR = F.paprsekKapkou(535, 0).body;
	pojmenuj('kapka', n.pridej('kapka', new SphereGeometry(F.KAPKA.R, 64, 40), sklo('kapka', '#8fd3ff', 0.36), { v: kapkaG })).renderOrder = 4;
	{ const g = new CylinderGeometry(F.KAPKA.R, F.KAPKA.R, 0.01, 96, 1, true).rotateX(Math.PI / 2), o = new LineSegments(new EdgesGeometry(g, 1), new LineBasicMaterial({ color: '#e7f5ff', transparent: true, opacity: 0.9, toneMapped: false })); o.raycast = () => {}; kapkaG.add(o); }
	const znacka = (id, p, b) => { n.pridej(id, new SphereGeometry(0.45, 20, 14).translate(p[0], p[1], 0), n.material(id, b, { kov: 0, drsnost: 0.6 })); n.tukaci(id, new SphereGeometry(1.5, 10, 8).translate(p[0], p[1], 0.4)); };
	znacka('lom', VR[1], '#ffd43b'); znacka('lom', VR[3], '#ffd43b'); znacka('odraz', VR[2], '#ff8787');
	const svKapka = [svazekMesh('paprsek', 'kapka-bily'), svazekMesh('barvy', 'kapka-barevny')], obKapka = [obal('paprsek', 0.9), obal('barvy', 0.9)];
	const RK = F.svazek(F.paprsekKapkou, F.KAPKA.sirka, DILKY.kapka); teleso(svKapka[0], RK.filter((r) => r.usek === 0), () => F.KAPKA.pulZ); teleso(svKapka[1], RK.filter((r) => r.usek > 0), () => F.KAPKA.pulZ);
	obKapka[0].cara(VR[0], VR[1], [1, 1, 1]); obKapka[1].cara(VR[3], VR[4], [1, 1, 1]); obKapka[1].cara(VR[1], VR[2], [1, 1, 1]); obKapka[1].cara(VR[2], VR[3], [1, 1, 1]); obKapka.forEach((o) => o.hotovo());

	// ── Slunce, pozorovatel a déšť ──
	const kluk = pojmenuj('pozorovatel', n.skupina('pozorovatel'));
	{
		const p = (g, b) => n.pridej('pozorovatel', g, n.material('pozorovatel', b, matny), { v: kluk });
		for (const z of [-0.24, 0.24]) p(new CapsuleGeometry(0.19, 0.75, 6, 12).translate(-0.55, 0.55, z), '#364fc7');
		p(new CapsuleGeometry(0.46, 0.65, 8, 18).translate(-0.55, 1.62, 0), '#e8590c'); p(new SphereGeometry(0.5, 28, 20).translate(-0.48, F.OKO, 0), '#f1c9a5');
		p(new SphereGeometry(0.54, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.45).rotateZ(0.35).translate(-0.52, F.OKO + 0.05, 0), '#5c3d2e'); for (const z of [-0.17, 0.17]) p(new SphereGeometry(0.08, 12, 8).translate(-0.03, F.OKO, z), '#1b1b1b');
		n.tukaci('pozorovatel', new CylinderGeometry(1, 1, 3.8, 10).translate(-0.5, 1.8, 0), { v: kluk });
	}
	{
		const g = n.skupina('slunce'), s = [VENKU.od + 0.9, F.OKO - (VENKU.od + 0.9) * Math.tan(F.VYSKA_SLUNCE * F.RAD)]; g.position.set(s[0], s[1], 0); g.name = 'slunce';
		n.pridej('slunce', new SphereGeometry(1.15, 36, 24), new MeshBasicMaterial({ color: '#ffe45c', toneMapped: false }), { v: g }); n.tukaci('slunce', new SphereGeometry(1.8, 12, 8), { v: g });
		const zar = new Mesh(new CircleGeometry(1.9, 40), new MeshBasicMaterial({ color: '#ffe066', transparent: true, opacity: 0.22, depthWrite: false, toneMapped: false })); zar.raycast = () => {}; g.add(zar);
	}
	const zem = n.efekt(new Mesh(box(VENKU.do - VENKU.od, 0.4, 7).translate((VENKU.do + VENKU.od) / 2, -0.2, 0), new MeshStandardMaterial({ color: '#5c7a4a', metalness: 0, roughness: 0.95 })));
	const kapky = pojmenuj('kapky', new InstancedMesh(new SphereGeometry(F.RK, 20, 14), svuj('dest', new MeshStandardMaterial({ color: '#ffffff', metalness: 0, roughness: 0.2, transparent: true, opacity: 0.6, depthWrite: false })), F.KAPKY.length));
	{ const m4 = new Matrix4(), c = new Color('#a9c4d8'); F.KAPKY.forEach((k, i) => { kapky.setMatrixAt(i, m4.makeTranslation(k[0], k[1], 0)); kapky.setColorAt(i, c); }); kapky.computeBoundingSphere(); kapky.renderOrder = 4; n.pridej('dest', kapky); }
	const bileP = tycky(0.055, 40), barevneP = tycky(0.075, 90), obDuha = obal('duha', 0.45); pojmenuj('duha-bile', n.efekt(bileP.q)); bileP.q.raycast = () => {}; pojmenuj('duha-barevne', n.pridej('duha', barevneP.q));
	obDuha.q.userData.dil = 'duha';

	/** Paprsky k pozorovateli: bílé světlo do kapky, dva lomy a odraz uvnitř, barva do oka. k = 0 až 1, jak daleko světlo došlo. */
	function kresliDuhu(x, k, sviti) {
		const oko = [x, F.OKO], sviti2 = []; bileP.smaz(); barevneP.smaz(); obDuha.smaz(); const c = new Color();
		F.KAPKY.forEach((S, i) => {
			const nm = F.doOka(S, oko); c.set('#a9c4d8');
			if (nm) {
				const b = F.barva(nm), { body: [a, z, e] } = F.kapkou(nm, F.duhovy(nm).b, S, F.RK, F.SVETLO), z0 = [a[0] - 8 * F.SVETLO[0], a[1] - 8 * F.SVETLO[1]], cast = (p, q, od, kam) => { const t = Math.min(1, Math.max(0, (k - od) / (kam - od))); return t > 0 ? [p, [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]] : null; };
				sviti2.push({ nm, S, a, z, e });
				if (sviti) { const u = [cast(z0, a, 0, 0.45), cast(a, z, 0.45, 0.48), cast(z, e, 0.48, 0.51), cast(e, oko, 0.51, 1)]; if (u[0]) bileP.cara(...u[0], [1, 1, 1]); for (const q of u.slice(1)) if (q) barevneP.cara(...q, b); if (k > 0.45) c.setRGB(...b); }
			}
			kapky.setColorAt(i, c);
		});
		if (sviti && sviti2.length) { sviti2.sort((p, q) => q.nm - p.nm); for (const q of [sviti2[0], sviti2[sviti2.length >> 1], sviti2.at(-1)]) obDuha.cara([oko[0] + (q.e[0] - oko[0]) * 0.18, oko[1] + (q.e[1] - oko[1]) * 0.18], q.e, [1, 1, 1]); }
		kapky.instanceColor.needsUpdate = true; bileP.hotovo(); barevneP.hotovo(); obDuha.hotovo(); ovladac.duha = sviti2; return sviti2;
	}

	// ── stav a ovládání ──
	const st = ovladac.st = { natoceni: 0, natoceniCil: 0, spojka: false, cesta: 3, misto: 0, x: F.MISTA[0], svit: 1, svitCil: 1 }; // svit = jak daleko světlo došlo (0 až 1)
	const koren = n.platno.closest('[data-m3]'), scenaEl = koren.querySelector('.m3-scena'), e = Object.fromEntries(['posuv', 'cislo', 'nazev', 'spojka', 'stav'].map((x) => [x, koren.querySelector(`[data-hd="${x}"]`)]));
	const pis = (o, t) => { if (o.textContent !== t) o.textContent = t; };
	let stav = null, varianta = null, krok = -1, jel = false, pauza = 0, klicH = '', klicS = '', klicD = '', duha = [];
	const useky = (v) => { const D = v === 'hranol' ? DILKY[st.spojka ? 'spojka' : 'hranol'] : DILKY.kapka, s = D.reduce((a, b) => a + b, 0); let q = 0; return [0, ...D.map((x) => (q += x) / s)]; };
	const konec = () => (varianta === 'kapka' ? useky('kapka')[st.cesta + 1] : 1);
	function panel() {
		const p = POSUVNIK[varianta], v = p.co === 'natoceni' ? st.natoceniCil : st[p.co];
		if (e.posuv.dataset.pro !== varianta) { e.posuv.dataset.pro = varianta; e.posuv.min = p.od; e.posuv.max = p.do; e.posuv.step = p.krok; pis(e.nazev, p.nazev); }
		if (Number(e.posuv.value) !== v) e.posuv.value = v; e.posuv.setAttribute('aria-valuetext', p.cislo(v)); pis(e.cislo, p.cislo(v));
		e.spojka.hidden = varianta !== 'hranol'; e.spojka.setAttribute('aria-pressed', String(st.spojka)); pis(e.spojka, st.spojka ? 'Vyndat spojku' : 'Vložit spojku'); pis(e.stav, stavovaVeta(varianta, { ...st, natoceni: st.natoceniCil }));
	}
	const rucne = () => { n.zrusKrok(); stav.bezi = false; stav.vykon = 0; };
	const nastav = (co, v) => { if (co === 'natoceni') st.natoceniCil = v; else st[co] = v; };
	const zasad = (b) => { if (st.spojka !== b) { const u = useky('hranol')[3]; st.spojka = b; st.svit = Math.min(st.svit, u); } st.svitCil = 1; };
	e.posuv.addEventListener('input', () => { rucne(); nastav(POSUVNIK[varianta].co, Number(e.posuv.value)); st.svitCil = konec(); panel(); n.zmena(); });
	e.spojka.addEventListener('click', () => { rucne(); zasad(!st.spojka); panel(); n.zmena(); });

	// ── popisky ──
	const hotovo = (s, v) => s.varianta === v && s.proud && st.svit > 0.999, posun = (p, k) => [p[0] + F.PRICNE[0] * k, p[1] + F.PRICNE[1] * k];
	const naMisto = (o, p, z = 0) => { o.misto.set(p[0], p[1], z); return true; };
	const BILA = F.paprsekHranolem(535, 0, 0, false).body;
	n.popisek('bílé světlo', [(BILA[0][0] + BILA[1][0]) / 2 - 0.6, (BILA[0][1] + BILA[1][1]) / 2 + 2.6, 0], '#2b2a26', (s) => s.varianta === 'hranol' && s.proud);
	const uStin = (nm, k) => function (s) { if (!hotovo(s, 'hranol') || st.spojka) return false; const [a, b] = F.paprsekHranolem(nm, 0, st.natoceni, false).body.slice(-2); return naMisto(this, posun([0, 1].map((i) => a[i] + (b[i] - a[i]) * 0.66), k)); }; // vedle svazku, aby pruh na stínítku zůstal vidět
	n.popisek('červená', [0, 0, 0], '#c92a2a', uStin(690, 3)); n.popisek('fialová', [0, 0, 0], '#7b1fd1', uStin(405, -2.4));
	n.popisek('zase bílé světlo', [0, 0, 0], '#2b2a26', function (s) { return hotovo(s, 'hranol') && st.spojka && naMisto(this, [F.STINITKO.stred[0] - 6.5, F.STINITKO.stred[1] - 2.6]); });
	const doslo = (s, i) => s.varianta === 'kapka' && s.proud && st.cesta >= i && st.svit > useky('kapka')[i] - 0.001;
	n.popisek('1. lom', [VR[1][0] - 1.6, VR[1][1] + 1.7, 0], '#2b2a26', (s) => doslo(s, 1)); n.popisek('odraz', [VR[2][0] + 2.7, VR[2][1] + 0.6, 0], '#2b2a26', (s) => doslo(s, 2)); n.popisek('2. lom', [VR[3][0] + 2.6, VR[3][1] - 0.6, 0], '#2b2a26', (s) => doslo(s, 3));
	for (const [nm, nazev, b, k] of [[690, 'červená', '#c92a2a', -1], [405, 'fialová', '#7b1fd1', 1]]) { const { body, smery } = F.paprsekKapkou(nm, 0), [p, q] = body.slice(-2), d = smery[3]; n.popisek(nazev, [0, 1].map((i) => p[i] + (q[i] - p[i]) * (nm === 690 ? 0.52 : 0.55) + (nm === 690 ? 2.7 : 3.6) * k * [d[1], -d[0]][i]).concat(0), b, (s) => hotovo(s, 'kapka')); }
	// popisek leží u paprsku krajní barvy; cestou mezi místy krajní barva chvíli svítit nemusí
	const uPaprsku = (i, k, dy) => function (s) { const q = duha.at(i); return hotovo(s, 'pohled') && st.x === F.MISTA[st.misto] && !!q && naMisto(this, [st.x + (q.e[0] - st.x) * k, F.OKO + (q.e[1] - F.OKO) * k + dy]); };
	n.popisek('červená', [0, 0, 0], '#c92a2a', uPaprsku(0, 0.3, 3)); n.popisek('fialová', [0, 0, 0], '#7b1fd1', uPaprsku(-1, 0.5, -1.7));

	return function obnov(s) {
		stav = s;
		if (s.varianta !== varianta) { varianta = s.varianta; st.svit = varianta === 'kapka' ? 0 : 0; st.cesta = 3; st.svitCil = konec(); if (s.dt === 0 || n.omezeny) st.svit = st.svitCil; scenaEl.classList.toggle('hd-venku', varianta === 'pohled'); }
		if (s.krok !== krok || (ovladac.znovu && s.krok >= 0)) {
			krok = s.krok; const k = popis.kroky[krok]?.kam;
			if (k) {
				if (k.natoceni != null) { if (k.natoceni && Math.abs(st.natoceni - k.natoceni) < 1) st.natoceni = 0; st.natoceniCil = k.natoceni; }
				if (k.spojka != null) zasad(k.spojka);
				if (k.cesta != null) st.cesta = k.cesta;
				if (k.misto != null) { if (k.misto && Math.abs(st.x - F.MISTA[k.misto]) < 0.5) st.x = F.MISTA[0]; st.misto = k.misto; }
				if (k.od != null) st.svit = varianta === 'kapka' ? useky('kapka')[k.od] : 0; else if (varianta !== 'kapka') st.svit = 1;
				st.svitCil = konec(); if (n.omezeny) st.svit = st.svitCil;
			}
		}
		ovladac.znovu = false;
		if (s.krok >= 0) { s.bezi = false; s.vykon = 0; }
		if (s.krok < 0 && s.vybrane.includes('spojka') && !st.spojka) zasad(true); // spojka se vloží, když ji žák hledá
		// Spustit: světlo vyráží od začátku pořád znovu
		if (s.bezi && !jel) { st.cesta = 3; st.svitCil = 1; st.svit = 0; pauza = KLID; }
		if (jel && !s.bezi) st.svitCil = konec();
		jel = s.bezi;
		let hybe = false; const dt = Math.max(s.dt, 0.001);
		if (st.svit > st.svitCil) st.svit = st.svitCil;
		if (st.svit < st.svitCil) { st.svit = n.omezeny && !s.bezi ? st.svitCil : Math.min(st.svitCil, st.svit + dt / DOBA); hybe = true; }
		else if (s.bezi) { pauza -= dt; if (pauza <= 0) { st.svit = 0; pauza = KLID; } hybe = true; }
		for (const [x, cil, r] of [['natoceni', st.natoceniCil, 4], ['x', F.MISTA[st.misto], 3.5]]) { const d = cil - st[x]; if (!d) continue; st[x] = n.omezeny || Math.abs(d) < 0.02 ? cil : st[x] + d * (1 - Math.exp(-dt * r)); hybe = true; }
		for (const [id, m, o] of vlastni) { const vyb = s.vybrane.includes(id); m.emissive.copy(SVIT); m.emissiveIntensity = vyb ? 0.35 : 0; m.opacity = s.vybrane.length && !vyb ? o * 0.6 : o; }

		zem.visible = varianta === 'pohled'; bileP.q.visible = varianta === 'pohled' && bileP.q.count > 0;
		/** Ukáže svazek jen tak daleko, kam světlo došlo. */
		const usekni = (m, od) => { const { pruh, R } = m.geometry.userData, cele = m === svHranol[1] || m === svHranol[0] ? useky('hranol') : useky('kapka'); let k = 0; for (let i = 1; i < R.length; i++) if (R[i].usek === R[i - 1].usek ? cele[R[i].usek] + (cele[R[i].usek + 1] - cele[R[i].usek]) * R[i].t <= st.svit + 1e-6 : cele[R[i].usek] <= st.svit + 1e-6) k = i; m.geometry.setDrawRange(0, k * pruh); m.visible = s.proud && k > 0; };
		if (varianta === 'hranol') {
			hranol.rotation.z = -st.natoceni * F.RAD; cocka.visible = st.spojka;
			const k = [st.natoceni, st.spojka].join();
			if (k !== klicH) {
				klicH = k; const D = DILKY[st.spojka ? 'spojka' : 'hranol'], R = F.svazek((nm, b) => F.paprsekHranolem(nm, b, st.natoceni, st.spojka), F.SVAZEK.sirka, D), H = F.SVAZEK.pulZ;
				const hl = (r) => (st.spojka && r.usek >= 3 ? H * Math.max(0.02, Math.abs(1 - (r.usek === 3 ? 0 : (r.t * (F.STINITKO.u - F.SPOJKA.u)) / F.OHNISKO))) : H); // spojka svádí svazek k sobě i do hloubky
				teleso(svHranol[0], R.filter((r) => r.usek === 0), hl); teleso(svHranol[1], R.filter((r) => r.usek > 0), hl);
				const g = F.paprsekHranolem(535, 0, st.natoceni, st.spojka).body; for (const o of obHranol) o.smaz(); obHranol[0].cara(g[0], g[1], [1, 1, 1]); for (let i = 2; i < g.length - 1; i++) obHranol[1].cara(g[i], g[i + 1], [1, 1, 1]); obHranol.forEach((o) => o.hotovo());
			}
			svHranol.forEach((m) => usekni(m));
			const ks = [k, s.proud && st.svit > 0.999].join(); if (ks !== klicS) { klicS = ks; promitni(st, s.proud && st.svit > 0.999); }
		} else if (varianta === 'kapka') svKapka.forEach((m) => usekni(m));
		else {
			kluk.position.x = st.x; const k = [st.x, st.svit, s.proud].join(); if (k !== klicD) { klicD = k; duha = kresliDuhu(st.x, st.svit, s.proud); }
		}
		panel();
		return hybe;
	};
}

/** Tlačítka jádra: opakované klepnutí na krok ho pustí znovu, nová varianta vrátí výchozí pohled. */
function pripoj({ koren, scena }, ovladac) {
	const s = scena.stav;
	koren.addEventListener('click', (e) => {
		const b = e.target.closest('button'); if (!b) return;
		if (b.dataset.krok || b.dataset.akce === 'dalsi') ovladac.znovu = true;
		if (b.dataset.varianta && b.dataset.varianta !== s.varianta) { scena.vyber(null); scena.chod(false); s.vykon = 0; scena.vychozi(); }
		if (b.dataset.akce === 'chod' && s.krok >= 0) scena.vyber(null);
	}, true);
}

const ZABER = { hranol: [[-12.5, -18.5, -3], [27, 5, 3]], kapka: [[-13.5, -14.2, -5], [9.5, 7.6, 5]], pohled: [[VENKU.od, -0.4, -3], [VENKU.do, 14.6, 3]] };
const ovladac = {}; let ted = popis.vychoziVarianta;
export const model = {
	...popis, ovladac, rychlost: 0.2,
	postav: (n) => { const obnov = postav(n, ovladac); return (s) => { ted = s.varianta; return obnov(s); }; },
	pripoj: (x) => pripoj(x, ovladac),
	zaber: () => ZABER[ted],
};
