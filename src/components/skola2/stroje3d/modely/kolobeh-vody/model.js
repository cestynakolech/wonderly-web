// Krajina s koloběhem vody: stavba krajiny a vykreslení dílů vody. Pohyb počítá kolobeh.js, ovládání řeší jádro.
import { BufferGeometry, Float32BufferAttribute, InstancedMesh, SphereGeometry, IcosahedronGeometry, ConeGeometry, CylinderGeometry, BoxGeometry, LatheGeometry, MeshBasicMaterial, MeshStandardMaterial, Matrix4, Quaternion, Vector2, Vector3, Euler, Color, Mesh, Group } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MEZE, JEZERO, OBLAK, REKA, TRAVA, STROMY, teren, pobrezi } from './krajina.js';
import { vytvorKolobeh, zacatek, DILU, LED_MAX, POCASI, KROKY } from './kolobeh.js';
import { popis } from './popis.js';

// co má být v obraze: celá krajina, nebo místo děje v kroku
const CELEK = [[-7, -0.9, -3.4], [7, 5.5, 3.8]];
const ZABERY = [[[-6.6, -0.2, -2.2], [1.8, 5.6, 3.4]], [[-2.6, 0.2, -1.8], [4.2, 5.2, 2.2]], [[-1.0, 0.1, 2.5], [2.1, 1.3, 3.7]], [[-1.0, 0.2, -1.8], [5.6, 5.2, 3.4]], [[0.1, 0.2, 0.4], [2.9, 1.0, 2.7]], [[-2.8, -0.1, -2.6], [6.6, 3.9, 2.8]]];
let zaberTed = CELEK;

function postav(n) {
	zaberTed = CELEK;
	const plocho = (id, barva, dal = {}) => { const m = n.material(id, barva, { kov: 0, drsnost: 0.9, ...dal }); m.flatShading = true; return m; };
	const geo = (pos, idx) => { const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };

	// ── země: síť výšek rozdělená na louku a horu, s čelními stěnami z hlíny ──
	const X0 = -3, NX = 72, NZ = 56, x = (i) => X0 + ((MEZE.x1 - X0) * i) / NX, z = (j) => MEZE.z0 + ((MEZE.z1 - MEZE.z0) * j) / NZ;
	const pos = [], louka = [], hora = [];
	for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) pos.push(x(i), teren(x(i), z(j)), z(j));
	for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
		const a = j * (NX + 1) + i, b = a + NX + 1, vys = (pos[a * 3 + 1] + pos[b * 3 + 4]) / 2;
		(vys > 1.2 ? hora : louka).push(a, b, a + 1, a + 1, b, b + 1);
	}
	const loukaM = plocho('louka', '#8ac46b'), hlina = plocho('louka', '#9c7a55', { oboustranny: true }), skala = plocho('hora', '#a69b8d');
	n.pridej('louka', geo(pos, louka), loukaM);
	n.pridej('hora', geo(pos, hora), skala);
	const stena = []; const stenaI = [];
	const pas = (body) => body.forEach(([px, pz], i) => { const q = stena.length / 3; stena.push(px, teren(px, pz), pz, px, MEZE.dno, pz); if (i) stenaI.push(q - 2, q - 1, q, q, q - 1, q + 1); });
	pas(Array.from({ length: NX + 1 }, (_, i) => [x(i), MEZE.z1])); pas(Array.from({ length: NZ + 1 }, (_, j) => [MEZE.x1, z(NZ - j)])); pas(Array.from({ length: NX + 1 }, (_, i) => [x(NX - i), MEZE.z0]));
	n.pridej('louka', geo(stena, stenaI), hlina);
	// sněhová čepice: kopie terénu, která vystoupí nad povrch jen nad sněžnou čarou
	const snihM = plocho('hora', '#ffffff'), cepice = n.pridej('hora', geo(pos, hora), snihM), cp = cepice.geometry.attributes.position;
	let cara = -1;
	const sneznaCara = (y) => { if (Math.abs(y - cara) < 0.008) return; cara = y; for (const i of new Set(hora)) { const h = pos[i * 3 + 1], k = h - y + 0.12 * Math.sin(5 * pos[i * 3] + 3 * pos[i * 3 + 2]); cp.setY(i, h + Math.min(0.07, Math.max(-0.08, k * 0.5))); } cp.needsUpdate = true; };

	// ── moře, řeka, jezero ──
	const voda = { kov: 0.05, drsnost: 0.75 };
	const moreM = n.material('more', '#4dabf7', voda), sirka = -0.9 - MEZE.x0;
	n.pridej('more', new BoxGeometry(sirka, -MEZE.dno - 0.01, 7.97).translate(MEZE.x0 + sirka / 2, MEZE.dno / 2 - 0.02, 0), moreM);
	moreM.envMapIntensity = 0.4;
	const rekaM = n.material('reka', '#339af0', { ...voda, oboustranny: true });
	for (const [a, b] of [[0, REKA.vtok + 1], [REKA.vytok - 1, REKA.usti + 1]]) {
		const p = [], id = [];
		for (let i = a; i <= b; i++) { const q = REKA.body[i], u = REKA.body[Math.max(0, i - 1)], v = REKA.body[Math.min(REKA.body.length - 1, i + 1)], dx = v[0] - u[0], dz = v[2] - u[2], l = Math.hypot(dx, dz), w = (0.13 + 0.05 * (i / REKA.usti)) * Math.min(1, 0.25 + i / 14); p.push(q[0] - (dz / l) * w, q[1], q[2] + (dx / l) * w, q[0] + (dz / l) * w, q[1], q[2] - (dx / l) * w); if (i > a) { const k = p.length / 3; id.push(k - 4, k - 3, k - 2, k - 2, k - 3, k - 1); } }
		n.pridej('reka', geo(p, id), rekaM);
		// širší neviditelný pás, aby šlo na řeku klepnout i prstem
		n.tukaci('reka', geo(p.map((c, i) => { const s = REKA.body[a + Math.floor(i / 6)], o = i % 3; return o === 1 ? c + 0.06 : s[o] + (c - s[o]) * 2; }), id));
	}
	const jezeroM = n.material('jezero', '#4dabf7', voda); jezeroM.envMapIntensity = rekaM.envMapIntensity = 0.4;
	const kolo = (r0, r1, y) => { const p = [], id = [], m = 40; for (let i = 0; i <= m; i++) { const u = (i / m) * Math.PI * 2; for (const r of [r0, r1]) p.push(JEZERO.x + r * Math.cos(u), y, JEZERO.z + r * Math.sin(u)); if (i) { const k = p.length / 3; id.push(k - 4, k - 2, k - 3, k - 3, k - 2, k - 1); } } return geo(p, id); };
	n.pridej('jezero', kolo(0, JEZERO.r + 0.03, JEZERO.y), jezeroM);
	const ledM = n.material('jezero', '#e3fafc', { kov: 0.05, drsnost: 0.35 }), led = n.pridej('jezero', kolo(JEZERO.r, JEZERO.r + 0.05, JEZERO.y + 0.025), ledM), lp = led.geometry.attributes.position;
	let ledu = -1;
	const zamrzni = (k) => { if (Math.abs(k - ledu) < 0.004) return; ledu = k; const r = JEZERO.r * (1 - k); for (let i = 0; i <= 40; i++) { const u = (i / 40) * Math.PI * 2; lp.setX(i * 2, JEZERO.x + r * Math.cos(u)); lp.setZ(i * 2, JEZERO.z + r * Math.sin(u)); } lp.needsUpdate = true; };

	// ── tráva, stromy ──
	const m4 = new Matrix4(), q4 = new Quaternion(), svisle = new Vector3(0, 1, 0), va = new Vector3(), vb = new Vector3(), vm = new Vector3();
	const mezi2 = (sit, i, a, b, w) => { va.set(...a); vb.set(...b); const d = vb.clone().sub(va), l = d.length(); q4.setFromUnitVectors(svisle, d.normalize()); sit.setMatrixAt(i, m4.compose(va, q4, vm.set(w, l, w))); };
	const travaM = plocho('louka', '#4f9a3c'), trava = new InstancedMesh(new ConeGeometry(0.035, 1, 5).translate(0, 0.5, 0), travaM, TRAVA.length);
	TRAVA.forEach((t, i) => mezi2(trava, i, t.pata, t.spicka, 1));
	n.pridej('louka', trava);
	const korunaM = plocho('louka', '#3f8a4a'), kmenM = plocho('louka', '#7a5a3a');
	const koruny = new InstancedMesh(new ConeGeometry(0.3, 1, 7).translate(0, 0.5, 0), korunaM, STROMY.length), kmeny = new InstancedMesh(new CylinderGeometry(0.05, 0.06, 0.3, 6).translate(0, 0.1, 0), kmenM, STROMY.length);
	STROMY.forEach((s, i) => { koruny.setMatrixAt(i, m4.makeScale(s.v, s.v, s.v).setPosition(s.x, s.y + 0.2, s.z)); kmeny.setMatrixAt(i, m4.makeScale(1, 1, 1).setPosition(s.x, s.y, s.z)); });
	n.pridej('louka', koruny); n.pridej('louka', kmeny);

	// ── oblak a Slunce ──
	const oblakM = plocho('oblak', '#ffffff'), kusy = 17, oblak = new InstancedMesh(new IcosahedronGeometry(1, 2), oblakM, kusy);
	for (let i = 0; i < kusy; i++) { const k = i / (kusy - 1), okraj = 0.65 + 0.35 * Math.sin(Math.PI * k), r = okraj * (0.72 + 0.16 * Math.sin(i * 2.4)); oblak.setMatrixAt(i, m4.makeScale(r * 1.25, r * 0.72, r * 1.05).setPosition(OBLAK.x0 + (OBLAK.x1 - OBLAK.x0) * k, 4.95 + 0.12 * Math.sin(i * 1.9), -0.4 + 1.05 * Math.sin(i * 2.1) * okraj)); }
	n.pridej('oblak', oblak);
	const slunceM = n.material('slunce', '#ffd43b', { kov: 0, drsnost: 1 });
	n.pridej('slunce', new IcosahedronGeometry(0.62, 3).translate(-6.2, 4.9, -1.8), slunceM);
	const paprsky = new InstancedMesh(new ConeGeometry(0.1, 0.36, 5).translate(0, 0.95, 0), slunceM, 10);
	for (let i = 0; i < 10; i++) paprsky.setMatrixAt(i, m4.makeRotationZ((i / 10) * Math.PI * 2).setPosition(-6.2, 4.9, -1.8));
	n.pridej('slunce', paprsky);

	// ── díly vody: tvar a barva podle skupenství ──
	const sit = (g, m) => { const s = new InstancedMesh(g, m, DILU); s.frustumCulled = false; s.count = 0; return n.efekt(s); };
	const kapka = new LatheGeometry([[0, -1], [0.62, -0.78], [0.92, -0.25], [0.78, 0.3], [0.36, 0.95], [0, 1.6]].map((p) => new Vector2(...p)), 9);
	const paze = [0, 1, 2].map((i) => new BoxGeometry(2.5, 0.42, 0.42).rotateZ((i * Math.PI) / 3));
	const tela = { kapalina: sit(kapka, new MeshStandardMaterial({ color: '#1864ab', roughness: 0.3 })), plyn: sit(new SphereGeometry(1, 9, 7), new MeshBasicMaterial({ color: '#ff922b', transparent: true, opacity: 0.85 })), 'pevná látka': sit(mergeGeometries(paze), new MeshStandardMaterial({ color: '#22b8cf', roughness: 0.6 })) };
	const lezi = new Quaternion().setFromEuler(new Euler(-Math.PI / 2, 0, 0)), otoc = new Quaternion(), osaZ = new Vector3(0, 0, 1);

	// ── šipky a názvy ──
	const sipka = (a, b, barva) => { const g = new Group(), mat = new MeshBasicMaterial({ color: barva }); va.set(...a); vb.set(...b); const d = vb.clone().sub(va), l = d.length(); q4.setFromUnitVectors(svisle, d.normalize()); g.add(new Mesh(new CylinderGeometry(0.07, 0.07, l - 0.4, 10).translate(0, (l - 0.4) / 2, 0), mat), new Mesh(new ConeGeometry(0.2, 0.45, 14).translate(0, l - 0.225, 0), mat)); g.position.set(...a); g.quaternion.copy(q4); g.userData.smer = d.toArray(); return n.efekt(g); };
	const usti = REKA.body[REKA.usti];
	const sipky = [sipka([-4.8, 0.5, 1.6], [-3.5, 3.6, 0.8], '#e8590c'), sipka([1.6, 3.7, 1.6], [1.6, 1.3, 1.6], '#1971c2'), sipka([usti[0] + 1.5, 0.62, usti[2] + 0.1], [usti[0] - 0.1, 0.3, usti[2] + 0.35], '#1971c2')];
	const celek = (s) => s.krok < 0 && !s.vybrane.length;
	n.popisek('výpar', [-4.9, 2.6, 1.4], '#c2410c', celek); n.popisek('srážky', [2.5, 2.7, 1.6], '#1864ab', celek); n.popisek('odtok řekou', [-1.2, 1.15, 2.2], '#1864ab', celek);
	const stitky = [[['voda → pára', [-4.4, 1.7, 2]]], [['pára → kapičky', [1, 4.5, 1.6]], ['déšť', [2.6, 2.2, 1.6]]], [['pára → kapičky rosy', [0.6, 1.35, 3.1]]], [['pára → ledové krystalky', [2.2, 4.6, 1.6]], ['jinovatka', [0.2, 1.3, 3.1]]], [['voda → led', [1.5, 0.95, 1.5]]], [['sníh → voda', [4.4, 2.9, 0]], ['do moře', [-1.7, 0.75, 2]]]];
	stitky.forEach((p, i) => p.forEach(([t, m]) => n.popisek(t, m, '#2b2a26', (s) => s.krok === i)));

	const koren = n.platno.closest('[data-m3]'), cisla = koren ? [...koren.querySelectorAll('[data-voda]')] : [];
	const k = vytvorKolobeh(); k.obnov(zacatek('teplo'));
	let casPred = 0, krokPred = -1, varPred = 'teplo', snezna = 3, zamrz = 0, bilo = 0, skok = true;
	const bila = new Color('#f4f8fb'), pm = new Vector3(), pq = new Quaternion(), ps = new Vector3();
	n.platno.__kolobeh = k; // pro zkoušky

	return function obnov(s) {
		const mraz = s.varianta === 'mraz';
		if (s.krok >= 0 && s.krok !== krokPred) { k.obnov(zacatek(s.krok)); if (s.omezeny) k.jed(s.krok === 5 ? 3 : 7, KROKY[s.krok]); skok = true; } // krok začíná vždy ze stejného stavu
		else if (s.varianta !== varPred && s.krok < 0 && s.vykon === 0 && !s.bezi) { k.obnov(zacatek(s.varianta)); skok = true; } // stojící model ukáže rovnou výsledek
		krokPred = s.krok; varPred = s.varianta;
		zaberTed = s.krok >= 0 ? ZABERY[s.krok] : CELEK;
		const dt = Math.max(0, s.cas - casPred); casPred = s.cas;
		if (dt) k.jed(dt, s.krok >= 0 ? KROKY[s.krok] : POCASI[mraz ? 'mraz' : 'teplo']);

		// sníh, led a zbělení louky podle skutečného počtu dílů
		let naHore = 0, naLouce = 0, naJezere = 0;
		for (const d of k.dily) if (d.stav === 'led') naJezere++; else if (d.stav === 'snih') { if (d.y > 1.2) naHore++; else naLouce++; }
		const p = skok ? 1 : 1 - Math.exp(-dt * 1.5); skok = false;
		snezna += (3.1 - 1.9 * Math.min(1, naHore / 40) - snezna) * p; zamrz += (naJezere / LED_MAX - zamrz) * p; bilo += (Math.min(1, naLouce / 26) - bilo) * p;
		sneznaCara(snezna); zamrzni(Math.min(1, zamrz)); led.visible = zamrz > 0.01;
		if (s.krok >= 0) for (const m of [loukaM, hlina, skala, snihM, moreM, rekaM, ledM, travaM, korunaM, kmenM, oblakM, slunceM]) { m.color.copy(m.userData.barva); m.emissiveIntensity = 0; } // v kroku krajina nešedne, děj ukazuje záběr
		if (s.krok >= 0 || !s.vybrane.length) { loukaM.color.copy(loukaM.userData.barva).lerp(bila, 0.85 * bilo); korunaM.color.copy(korunaM.userData.barva).lerp(bila, 0.45 * bilo); }
		if (!s.vybrane.includes('slunce')) { slunceM.emissive.set('#ffa800'); slunceM.emissiveIntensity = 0.45; }
		// oblak je v krocích 2 a 4 průhledný, aby bylo vidět dovnitř
		const pruhledny = s.krok === 1 || s.krok === 3; if (oblakM.transparent !== pruhledny) { oblakM.transparent = pruhledny; oblakM.depthWrite = !pruhledny; oblakM.needsUpdate = true; }
		oblakM.opacity = pruhledny ? 0.3 : 1;

		const uzky = n.platno.clientWidth < 600 ? 1.5 : 1, blizko = s.krok === 2 || s.krok === 4 ? 0.62 : 1, r0 = 0.085 * uzky * blizko, pocty = { kapalina: 0, plyn: 0, 'pevná látka': 0 };
		for (const d of k.dily) {
			const t = tela[d.skup], drobna = d.stav === 'oblak' ? 0.75 : d.stav === 'rosa' ? 0.8 : 1, r = r0 * drobna * (d.stav === 'pada' ? 1.15 : 1) * (1 + 0.9 * d.puls), pl = d.stav === 'more' || d.stav === 'reka' || d.stav === 'jezero';
			const pod = d.stav === 'puda' ? -0.14 : d.stav === 'jezero' && Math.hypot(d.x - JEZERO.x, d.z - JEZERO.z) > JEZERO.r * (1 - zamrz) ? -0.12 : 0; // v půdě a pod ledem
			pm.set(d.x, d.y + pod + (pl ? r * 0.3 : d.stav === 'led' ? 0.05 : 0), d.z);
			if (d.skup === 'pevná látka') { otoc.setFromAxisAngle(osaZ, d.otoc + (d.stav === 'pada' ? 0.8 * d.t : 0)); pq.copy(otoc); if (d.stav === 'led' || d.stav === 'snih') pq.premultiply(lezi); } else pq.identity();
			t.setMatrixAt(pocty[d.skup]++, m4.compose(pm, pq, ps.set(r, pl ? r * 0.55 : r, r)));
		}
		for (const u in tela) { tela[u].count = pocty[u]; tela[u].instanceMatrix.needsUpdate = true; }
		sipky.forEach((g) => { g.visible = celek(s); });
		for (const e of cisla) { const v = String(e.dataset.voda === 'celkem' ? pocty.kapalina + pocty.plyn + pocty['pevná látka'] : pocty[e.dataset.voda]); if (e.textContent !== v) e.textContent = v; }
	};
}

export const model = { ...popis, rychlost: 0.2, otacekNaCyklus: 1, postav, zaber: () => zaberTed };
