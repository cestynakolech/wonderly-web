// Elektrolytická vana: stavba 3D dílů a kreslení. Pohyb iontů počítá pohyb.js, texty jsou v popis.js.
import { InstancedMesh, Mesh, Group, Sprite, SpriteMaterial, CanvasTexture, SRGBColorSpace, BoxGeometry, CylinderGeometry, SphereGeometry, ConeGeometry, TorusGeometry, CircleGeometry, BufferGeometry, Float32BufferAttribute, MeshBasicMaterial, MeshStandardMaterial, Matrix4, Quaternion, Vector3, Sphere, Color } from 'three';
import { VANA, KATODA, ANODA, DOLE, NAHORE, IONT, UHLIK, MED0, LZICKA, BARVA, pole, vytvorPohyb } from './pohyb.js';
import { popis, IONTY } from './popis.js';

const SEDA = new Color('#ccd2d8'), NAHORU = new Vector3(0, 1, 0), ZD = -1.15; // ZD = kde vede drát na desce
const MODRA = '#1864ab', CERVENA = '#c92a2a', KATION = '#e03131', ANIONT = '#7048e8';
const TISE = ['kapalina', 'kationty', 'anionty'], klidne = new Set(); // klidne = uhlík, železo a měď; výběr je nesmí přebarvit do oranžova: barva má význam

// cesty elektronů: ze záporného pólu do katody, z anody do kladného pólu
const DO_KATODY = [[-0.7, 4.72, ZD], [-1.15, 4.72, ZD], [-1.15, 3.5, ZD], [-1.6, 3.5, ZD], [-1.6, 3.8, ZD], [-2.2, 3.8, ZD], [-2.2, 3.5, ZD], [KATODA, NAHORE, 0]];
const Z_ANODY = [[ANODA, NAHORE, 0], [2.45, 3.5, ZD], [2.45, 3.8, ZD], [1.95, 3.8, ZD], [1.95, 3.5, ZD], [1.45, 3.5, ZD], [1.45, 4.1, ZD], [0.65, 4.1, ZD], [0.65, 4.72, ZD], [0, 4.72, ZD]];
const PACKA = 6; // tento úsek cesty z anody je páčka vypínače
function cesta(body) {
	const v = body.map((b) => new Vector3(...b)), d = [0]; for (let i = 1; i < v.length; i++) d.push(d[i - 1] + v[i].distanceTo(v[i - 1]));
	return { v, d, delka: d[d.length - 1], misto(q, bod, smer) { let i = 1; while (i < d.length - 1 && d[i] < q) i++; smer.subVectors(v[i], v[i - 1]).normalize(); bod.copy(v[i - 1]).addScaledVector(smer, q - d[i - 1]); return i - 1; } };
}

const P = vytvorPohyb(), stitky = []; // P = děj ve vaně; stitky = popisky v obraze, model je umísťuje sám
let ted = null, scena = null, zapnuto = false;

function postav(n) {
	const box = (x0, x1, y0, y1, z0, z1) => new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
	const valec = (r, y0, y1, x, z = 0, r2 = r) => new CylinderGeometry(r2, r, y1 - y0, 32).translate(x, (y0 + y1) / 2, z);
	const mat = { kov: 0, drsnost: 0.6 }, kov = { kov: 0.75, drsnost: 0.35 }, materialy = [];
	const M = (id, b, o = mat) => { const m = n.material(id, b, o); materialy.push([id, m]); return m; }, klid = (m) => { klidne.add(m); return m; };

	// ── stojan: stůl a deska, na které jsou součástky ──
	const drevo = new MeshStandardMaterial({ color: '#d9b98c', roughness: 0.8 }), stojan = n.efekt(new Group());
	for (const g of [box(-3.15, 3.15, -0.14, 0, -1.7, 1.6), box(-2.95, 2.95, 3.3, 5.02, -1.52, -1.42), box(-2.95, -2.8, 0, 3.3, -1.55, -1.45), box(2.8, 2.95, 0, 3.3, -1.55, -1.45)]) stojan.add(new Mesh(g, drevo));

	// ── nádoba s kapalinou ──
	const sklo = M('kapalina', '#dff1fb', { kov: 0, drsnost: 0.1 }), hrany = M('kapalina', '#8aa0ae'), voda = M('kapalina', '#bfe3f7', { kov: 0, drsnost: 0.2 }), { x: X, z: Z, vyska: H, hladina: HL } = VANA;
	for (const g of [box(-X - 0.05, X + 0.05, 0, H, Z, Z + 0.05), box(-X - 0.05, X + 0.05, 0, H, -Z - 0.05, -Z), box(-X - 0.05, -X, 0, H, -Z, Z), box(X, X + 0.05, 0, H, -Z, Z)]) { const o = n.pridej('kapalina', g, sklo); o.raycast = () => {}; o.renderOrder = 4; }
	for (const y of [0.02, H]) { for (const z of [-Z, Z]) n.pridej('kapalina', box(-X - 0.06, X + 0.06, y - 0.03, y + 0.03, z - 0.03, z + 0.05), hrany); for (const x of [-X, X]) n.pridej('kapalina', box(x - 0.03, x + 0.03, y - 0.03, y + 0.03, -Z, Z), hrany); }
	for (const x of [-X, X]) for (const z of [-Z, Z]) n.pridej('kapalina', box(x - 0.03, x + 0.03, 0, H, z - 0.03, z + 0.03), hrany);
	const telo = n.pridej('kapalina', box(-X, X, 0.04, HL, -Z, Z), voda); telo.raycast = () => {}; telo.renderOrder = 3; telo.name = 'kapalina';
	n.tukaci('kapalina', box(-X, X, 0, H, -Z, Z));
	const KAPALINA = { voda: ['#bfe3f7', 0.16], sul: ['#a5d8ff', 0.2], med: ['#3b9bea', 0.3] };

	// ── elektrody: dvě uhlíkové tyčinky, nebo měděná anoda a železná lžička ──
	const ukaz = {}, jenPri = (o, ...v) => { v.forEach((x) => (ukaz[x] ??= []).push(o)); return o; };
	const svorka = { katoda: M('katoda', '#74b0ea', { kov: 0.2, drsnost: 0.5 }), anoda: M('anoda', '#ff8787', { kov: 0.2, drsnost: 0.5 }) };
	for (const [id, x] of [['katoda', KATODA], ['anoda', ANODA]]) {
		jenPri(n.pridej(id, valec(UHLIK, DOLE, NAHORE, x), klid(M(id, '#4a5057', { kov: 0.1, drsnost: 0.7 }))), 'voda', 'sul');
		n.pridej(id, valec(id === 'anoda' ? 0.31 : 0.2, NAHORE - 0.28, NAHORE + 0.05, x), svorka[id]); // barevná svorka: modrá mínus, červená plus
	}
	const med = klid(M('anoda', '#c2703d', kov)), anodaDole = jenPri(n.pridej('anoda', valec(1, DOLE, HL, 0), med), 'med'); anodaDole.position.x = ANODA; anodaDole.name = 'anoda-ponorena';
	jenPri(n.pridej('anoda', valec(MED0, HL, NAHORE, ANODA), med), 'med');
	const gl = new BufferGeometry(), pocetL = LZICKA.pos.length; gl.setAttribute('position', new Float32BufferAttribute(LZICKA.pos.flat(), 3)); gl.setAttribute('color', new Float32BufferAttribute(new Float32Array(pocetL * 3), 3)); gl.setIndex(LZICKA.idx);
	const zelezo = klid(M('katoda', '#ffffff', { kov: 0.45, drsnost: 0.4 })); zelezo.vertexColors = true;
	const lzicka = jenPri(n.pridej('katoda', gl, zelezo), 'med'); lzicka.name = 'lzicka'; lzicka.frustumCulled = false;
	const cZ = new Color('#aeb7be'), cM = new Color('#c2612c'), c = new Color();
	let zmenaL = -1;
	const obnovLzicku = () => {
		if (zmenaL === P.zmena) return; zmenaL = P.zmena; const p = gl.attributes.position, b = gl.attributes.color;
		for (let i = 0; i < pocetL; i++) { const t = P.tloustka[i], q = LZICKA.pos[i], m = LZICKA.nor[i]; p.setXYZ(i, q[0] + m[0] * t, q[1] + m[1] * t, q[2] + m[2] * t); c.copy(cZ).lerp(cM, Math.min(1, t / BARVA)); b.setXYZ(i, c.r, c.g, c.b); }
		p.needsUpdate = b.needsUpdate = true; gl.computeVertexNormals(); anodaDole.scale.set(P.anoda, 1, P.anoda);
	};

	// ── ionty: kulička se znaménkem, které je vždy natočené k divákovi ──
	const m4 = new Matrix4(), bod = new Vector3(), smer = new Vector3(), kv = new Quaternion(), mer = new Vector3(), velka = new Sphere(new Vector3(), 50);
	const znak = (s) => { const k = document.createElement('canvas'); k.width = k.height = 128; const g = k.getContext('2d'); g.fillStyle = '#fff'; g.font = `bold ${s.length > 1 ? 82 : 124}px Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 64, s.length > 1 ? 68 : 66); const t = new CanvasTexture(k); t.colorSpace = SRGBColorSpace; const m = new SpriteMaterial({ map: t, transparent: true, depthWrite: false }); m.onBeforeCompile = (q) => { q.vertexShader = q.vertexShader.replace('mvPosition.xy += rotatedPosition;', `mvPosition.xyz *= 1.0 - ${(IONT + 0.02).toFixed(2)} * scale.x / ${(IONT * 1.7).toFixed(3)} / length( mvPosition.xyz ); mvPosition.xy += rotatedPosition;`); }; return m; };
	const znaky = {}; for (const [, s] of Object.values(IONTY).flat()) znaky[s] = znak(s);
	const druhy = [['kationty', 1, KATION], ['anionty', -1, ANIONT]].map(([id, druh, barva], k) => {
		const o = n.pridej(id, new InstancedMesh(new SphereGeometry(IONT, 24, 16), M(id, barva, { kov: 0, drsnost: 0.45 }), 9)); o.frustumCulled = false; o.boundingSphere = velka; o.name = id;
		const g = n.skupina(id), sp = Array.from({ length: 9 }, () => { const q = new Sprite(znaky['+']); q.renderOrder = 1; g.add(q); return q; });
		const sip = n.efekt(new InstancedMesh(new ConeGeometry(0.11, 0.2, 14), new MeshBasicMaterial({ color: k ? '#4c2bb0' : '#a61e1e' }), 9)); sip.frustumCulled = false; sip.name = 'sipky-' + id;
		return { druh, k, o, sp, sip };
	});
	const kresliIonty = () => {
		for (const { druh, k, o, sp, sip } of druhy) {
			const moje = P.ionty.filter((i) => i.druh === druh), z = znaky[IONTY[P.varianta][k][1]]; sip.visible = zapnuto;
			for (let j = 0; j < 9; j++) {
				const i = moje[j], v = i ? Math.max(i.m, 0.001) : 0; bod.set(...(i?.p ?? [0, 1, 0]));
				o.setMatrixAt(j, m4.makeScale(v, v, v).setPosition(bod)); sp[j].visible = v > 0.3; sp[j].material = z; sp[j].position.copy(bod); sp[j].scale.setScalar(IONT * 1.7 * v);
				const [ex, ez] = pole(bod.x, bod.z); smer.set(ex * druh, 0, ez * druh); // šipka = kam iont táhne pole
				sip.setMatrixAt(j, m4.compose(bod.addScaledVector(smer, IONT + 0.13), kv.setFromUnitVectors(NAHORU, smer), mer.setScalar(i && i.vazba == null && !i.mizi ? v : 0)));
			}
			o.count = moje.length; o.instanceMatrix.needsUpdate = sip.instanceMatrix.needsUpdate = true;
		}
	};
	const BUBLIN = 60, bubliny = n.efekt(new InstancedMesh(new SphereGeometry(1, 14, 10), new MeshStandardMaterial({ color: '#d3e34f', roughness: 0.25 }), BUBLIN)); bubliny.frustumCulled = false; bubliny.name = 'bubliny';

	// ── baterie ──
	n.pridej('baterie', box(-0.92, 0.22, 3.68, 4.5, -1.42, -0.9), M('baterie', '#f59f00')); n.pridej('baterie', box(-0.94, 0.24, 3.66, 3.84, -1.42, -0.88), M('baterie', '#343a40'));
	const plech = M('baterie', '#dfe3e6', kov), bila = M('baterie', '#ffffff'), modra = M('baterie', MODRA), cervena = M('baterie', CERVENA);
	for (const [x, m, plus] of [[-0.7, modra, false], [0, cervena, true]]) { n.pridej('baterie', box(x - 0.1, x + 0.1, 4.48, 4.8, ZD - 0.03, ZD + 0.03), plech); n.pridej('baterie', new CylinderGeometry(0.2, 0.2, 0.03, 28).rotateX(Math.PI / 2).translate(x, 4.18, -0.89), m); n.pridej('baterie', box(x - 0.12, x + 0.12, 4.15, 4.21, -0.89, -0.86), bila); if (plus) n.pridej('baterie', box(x - 0.03, x + 0.03, 4.06, 4.3, -0.89, -0.86), bila); }

	// ── vypínač ──
	n.pridej('vypinac', box(0.5, 1.6, 3.9, 4.3, -1.42, -1.3), M('vypinac', '#f8f9fa')); const mosaz = M('vypinac', '#d8b24a', kov), cerna = M('vypinac', '#343a40');
	for (const x of [0.65, 1.45]) n.pridej('vypinac', new CylinderGeometry(0.09, 0.09, 0.3, 20).rotateX(Math.PI / 2).translate(x, 4.1, -1.2), mosaz);
	const packa = n.skupina('vypinac'); packa.position.set(0.65, 4.1, ZD); packa.name = 'packa'; n.pridej('vypinac', box(0, 0.84, -0.045, 0.045, -0.045, 0.045), mosaz, { v: packa }); n.pridej('vypinac', new CylinderGeometry(0.1, 0.1, 0.26, 18).rotateZ(Math.PI / 2).translate(0.95, 0, 0), cerna, { v: packa });
	let uhelPacky = 0.6;

	// ── žárovka ──
	n.pridej('zarovka', box(1.78, 2.62, 3.62, 3.96, -1.42, -0.85), M('zarovka', '#8a6f55')); n.pridej('zarovka', valec(0.17, 3.94, 4.22, 2.2, ZD), M('zarovka', '#c5cbd1', kov));
	const banka = n.pridej('zarovka', new SphereGeometry(0.36, 32, 22).translate(2.2, 4.5, ZD), M('zarovka', '#e4ebf0', { kov: 0.1, drsnost: 0.15 })); banka.name = 'banka';
	const zare = [[0.375, 0.95], [0.5, 0.3], [0.64, 0.15]].map(([r, sila]) => { const o = n.efekt(new Mesh(new SphereGeometry(r, 32, 20), new MeshBasicMaterial({ color: '#ffd43b', transparent: true, depthWrite: false }))); o.position.set(2.2, 4.5, ZD + Math.max(0, r - 0.33)); o.renderOrder = 5; /* zezadu nesmí prosvítat deskou */ o.name = 'zare'; return { o, sila }; });
	let jas = 0;

	// ── ampérmetr ──
	n.pridej('amper', new CylinderGeometry(0.58, 0.58, 0.4, 44).rotateX(Math.PI / 2).translate(-1.9, 4.2, -1.22), M('amper', '#495057')); n.pridej('amper', new CircleGeometry(0.51, 40).translate(-1.9, 4.2, -1.01), M('amper', '#ffffff'));
	const inkoust = M('amper', '#2b2a26'), rudy = M('amper', CERVENA), AX = -1.9, AY = 4.02;
	for (let i = -3; i <= 3; i++) { const u = i * 0.3; n.pridej('amper', box(-0.014, 0.014, 0.44, 0.53, -0.004, 0.004).rotateZ(u).translate(AX, AY, -1), inkoust); }
	for (const [a, b, x, r] of [[0.03, 0.26, -0.052, -0.35], [0.03, 0.26, 0.052, 0.35], [0.12, 0.028, 0, 0]]) n.pridej('amper', new BoxGeometry(a, b, 0.008).rotateZ(r).translate(AX + x, AY - 0.17 - (r ? 0 : 0.04), -1), inkoust); // písmeno A
	const rucicka = n.skupina('amper'); rucicka.position.set(AX, AY, -0.985); rucicka.name = 'rucicka'; n.pridej('amper', box(-0.018, 0.018, -0.04, 0.46, -0.008, 0.008), rudy, { v: rucicka });
	const VYCHYLKA = { voda: 0.6, sul: -0.6, med: -0.6 }; let uhelR = 0.9; // jen názorně, bez stupnice

	// ── dráty a elektrony ──
	const drat = M('draty', '#5c6670', mat), cK = cesta(DO_KATODY), cA = cesta(Z_ANODY);
	for (const [q, vynech] of [[cK, -1], [cA, PACKA]]) for (let i = 0; i < q.v.length; i++) {
		n.pridej('draty', new SphereGeometry(0.045, 12, 8).translate(...q.v[i].toArray()), drat); if (i === q.v.length - 1 || i === vynech) continue;
		smer.subVectors(q.v[i + 1], q.v[i]); const l = smer.length(); bod.addVectors(q.v[i], q.v[i + 1]).multiplyScalar(0.5);
		n.pridej('draty', new CylinderGeometry(0.045, 0.045, l, 12).applyQuaternion(kv.setFromUnitVectors(NAHORU, smer.normalize())).translate(bod.x, bod.y, bod.z), drat);
	}
	const elektrony = [cK, cA].map((q, k) => { const o = n.pridej('draty', new InstancedMesh(new SphereGeometry(0.085, 16, 12), M('draty', '#1c7ed6', { kov: 0, drsnost: 0.4 }), Math.round(q.delka / 0.42))); o.frustumCulled = false; o.boundingSphere = velka; o.name = 'elektrony-' + k; return { q, o }; });
	const sipE = n.efekt(new InstancedMesh(new ConeGeometry(0.17, 0.34, 18), new MeshBasicMaterial({ color: '#0b4a86' }), 2)); sipE.name = 'sipky-elektrony'; sipE.frustumCulled = false;
	[[-1.15, 4.1, ZD + 0.12, 0, -1], [1.45, 3.78, ZD + 0.12, 0, 1]].forEach(([x, y, z, sx, sy], i) => sipE.setMatrixAt(i, m4.compose(bod.set(x, y, z), kv.setFromUnitVectors(NAHORU, smer.set(sx, sy, 0)), mer.setScalar(1))));
	const kresliElektrony = () => { for (const { q, o } of elektrony) { const krok = q.delka / o.count; for (let i = 0; i < o.count; i++) { const d = (i * krok + P.elektrony) % q.delka, usek = q.misto(d, bod, smer), v = Math.min(1, d / 0.12, (q.delka - d) / 0.12) * (q === cA && usek === PACKA && !zapnuto ? 0 : 1); o.setMatrixAt(i, m4.makeScale(v, v, v).setPosition(bod)); } o.instanceMatrix.needsUpdate = true; } };

	// ── popisky: na rozdíl od popisků jádra se vyhnou tlačítkům i sobě navzájem ──
	const je = (...v) => () => v.includes(P.varianta), krokTed = (i) => ted?.krok === i;
	stitky.length = 0;
	stitky.push(
		{ t: 'katoda (−)', b: MODRA, p: [KATODA, -0.2, 0], kdy: je('voda', 'sul'), blizko: 0.5 }, { t: 'anoda (+)', b: CERVENA, p: [ANODA, -0.2, 0], kdy: je('voda', 'sul'), blizko: 0.5 },
		{ t: 'lžička: katoda (−)', b: MODRA, p: [KATODA, -0.2, 0], kdy: je('med'), blizko: 0.5 }, { t: 'měděná anoda (+)', b: CERVENA, p: [ANODA, -0.2, 0], kdy: je('med'), blizko: 0.5 },
		{ t: 'krystal soli', b: '#2b2a26', p: [0, 1.45, 0.4], kdy: () => P.vazanych > 0 }, { t: 'velmi malý proud', b: '#2b2a26', p: [-0.3, 3.1, -0.4], kdy: () => zapnuto && P.varianta === 'voda' },
		{ t: 'elektrony', b: '#0b4a86', p: [-0.5, 3.15, -0.6], kdy: () => zapnuto && krokTed(4) }, { t: 'chlor', b: '#5c6b00', p: [1.25, 2.75, 0.3], kdy: () => zapnuto && P.varianta === 'sul' && P.kAnode > 1 },
		{ t: 'lžička je pokrytá mědí', b: '#a8480c', p: [-0.6, 2.75, 0.6], kdy: () => P.varianta === 'med' && P.hotovo },
	);

	// ── děj ──
	let volba = null, krokMin = -1, ukazka = false, doba = 0, bezelo = false;
	const zesed = (s) => { for (const [id, m] of materialy) { if (s.krok >= 0 && !s.vybrane.includes(id)) m.color.copy(m.userData.barva).lerp(SEDA, 0.2); if (klidne.has(m)) m.emissiveIntensity = 0; if (TISE.includes(id)) { m.emissiveIntensity = 0; if (!s.vybrane.includes(id) && s.krok < 0 && s.vybrane.length) m.color.copy(m.userData.barva).lerp(SEDA, 0.45); } } };
	return function obnov(s) {
		ted = s;
		if (s.varianta !== P.varianta) { P.nova(s.varianta); for (const o of new Set(Object.values(ukaz).flat())) o.visible = ukaz[s.varianta].includes(o); voda.userData.barva.set(KAPALINA[s.varianta][0]); voda.color.copy(voda.userData.barva); }
		const k = popis.kroky[s.krok];
		if (k && (s.krok !== krokMin || s.vybrane !== volba)) { // žák právě zvolil krok
			if (k.krystal) P.krystal(); else if (P.vazanych || k.lzicka) P.nova(s.varianta);
			s.bezi = k.zapnuto && !s.omezeny; if (!s.bezi) s.vykon = 0;
			ukazka = k.zapnuto && s.omezeny; // omezený pohyb: místo děje stojící obrázek
			if (s.omezeny) P.dopredu(k.predem, k.zapnuto);
		} else if (!k && P.vazanych) P.nova(s.varianta); // krok s krystalem byl přerušený
		krokMin = s.krok; volba = s.vybrane; if (!k || s.bezi) ukazka = false;
		if (s.bezi && !bezelo && P.hotovo) P.nova('med'); // další zapnutí po dokončení: nová lžička
		if (s.bezi && P.varianta === 'med' && P.hotovo) s.bezi = false; // hotovo, proud se vypne sám
		zapnuto = s.bezi || ukazka;

		// bez proudu se ionty dál neuspořádaně pohybují; mimo krok se model po dvou sekundách zastaví
		if (s.bezi) doba = 2; else if (bezelo && s.omezeny) doba = 0; else if (s.dt) doba = Math.max(0, doba - s.dt);
		const stale = !!k && !zapnuto && !s.omezeny, neklid = s.bezi || stale ? 1 : Math.min(1, doba);
		if (stale) doba = 2;
		const jede = s.bezi || stale || doba > 0 || (P.bubliny.length > 0 && !s.omezeny); if (jede && s.dt) P.krok(s.dt, zapnuto, neklid);
		if (!s.bezi && s.omezeny && !ukazka) P.bubliny = [];
		bezelo = s.bezi;

		for (const [m, kryti] of [[sklo, 0.09], [voda, KAPALINA[s.varianta][1]]]) { if (!m.transparent) { m.transparent = true; m.needsUpdate = true; } m.opacity = kryti; m.depthWrite = false; }
		zesed(s); obnovLzicku(); kresliIonty(); kresliElektrony(); sipE.visible = zapnuto;
		for (let i = 0; i < BUBLIN; i++) { const q = P.bubliny[i], r = q?.r ?? 0; bubliny.setMatrixAt(i, m4.makeScale(r, r, r).setPosition(...(q?.p ?? [0, 0, 0]))); } bubliny.instanceMatrix.needsUpdate = true;

		const bliz = (a, cil, rychle) => (s.omezeny || Math.abs(cil - a) < 0.004 ? cil : a + (cil - a) * (1 - Math.exp(-(s.dt || 0) * rychle)));
		const cJ = zapnuto && s.varianta !== 'voda' ? 1 : 0, cP = zapnuto ? 0 : 0.6, cR = zapnuto ? VYCHYLKA[s.varianta] : 0.9;
		jas = bliz(jas, cJ, 5); uhelPacky = bliz(uhelPacky, cP, 14); uhelR = bliz(uhelR, cR, 6); packa.rotation.z = uhelPacky; rucicka.rotation.z = uhelR;
		for (const { o, sila } of zare) { o.visible = jas > 0.01; o.material.opacity = sila * jas; }
		model.stav = { P, zapnuto, jas, uhelPacky, uhelR }; // pro zkoušky
		umisti();
		return jede || jas !== cJ || uhelPacky !== cP || uhelR !== cR;
	};
}

// Popisky v obraze: drží se svého místa, ale nikdy nezajedou pod tlačítka, přes sebe ani mimo obraz.
const misto = new Vector3();
function umisti() {
	if (!scena) return;
	const { kamera, model: m } = scena, plocha = m.platno.getBoundingClientRect(), w = plocha.width, h = plocha.height, l = m.lupa.getBoundingClientRect(); if (!w) return;
	kamera.updateMatrixWorld();
	const plno = [{ x0: l.left - plocha.left - 5, x1: l.right - plocha.left + 5, y0: l.top - plocha.top - 5, y1: l.bottom - plocha.top + 5 }];
	for (const q of stitky) {
		q.el.hidden = !q.kdy(); if (q.el.hidden) continue;
		misto.set(...q.p); if (q.blizko) { const { x: kx, z: kz } = kamera.position, d = Math.hypot(kx, kz) || 1; misto.z += (kz / d) * q.blizko; } // jméno elektrody leží pod ní na straně diváka, z boku přímo u ní
		misto.project(kamera); const sw = q.el.offsetWidth, sh = q.el.offsetHeight, mez = (a, lo, hi) => Math.min(hi, Math.max(lo, a));
		const x = mez(((misto.x + 1) / 2) * w - sw / 2, 3, w - sw - 3), y = mez(((1 - misto.y) / 2) * h - sh / 2, 3, h - sh - 3); let nej = null;
		const zkus = (a, b) => { if (a < 3 || b < 3 || a > w - sw - 3 || b > h - sh - 3 || plno.some((o) => a < o.x1 && a + sw > o.x0 && b < o.y1 && b + sh > o.y0)) return; const d = Math.hypot(a - x, 2 * (b - y)); if (!nej || d < nej.d) nej = { a, b, d }; };
		zkus(x, y); if (!nej) for (const a of [x, ...plno.flatMap((o) => [o.x0 - sw - 1, o.x1 + 1])]) for (const b of [y, ...plno.flatMap((o) => [o.y0 - sh - 1, o.y1 + 1])]) zkus(a, b);
		const { a, b } = nej ?? { a: x, b: y }; plno.push({ x0: a - 2, x1: a + sw + 2, y0: b - 1, y1: b + sh + 1 }); q.el.style.transform = `translate(${a.toFixed(1)}px, ${b.toFixed(1)}px)`;
	}
}

export const model = {
	...popis, postav, rychlost: 1,
	/** Záběr: celý pokus a vpravo volný pruh pro tlačítka lupy. */
	zaber() {
		const w = this.platno?.clientWidth || 700, h = this.platno?.clientHeight || 440, SIR = 6.5, VYS = 5.9, volno = 58, bod = h / VYS;
		const navic = (w - SIR * bod) / 2 >= volno ? 0 : Math.min(1.7, (volno * SIR) / (w - volno));
		return [[-3.05, -0.5, -1.4], [Math.round((3.05 + navic) * 100) / 100, 5.05, 1.35]];
	},
	pripoj({ koren, scena: s }) {
		scena = s; const st = s.stav, $ = (v) => koren.querySelector(v); this.platno = $('canvas'); this.lupa = $('.m3-lupa'); s.model = this;
		for (const q of stitky) { q.el = document.createElement('span'); q.el.className = 'm3-sila'; q.el.textContent = q.t; q.el.style.color = q.b; $('.m3-popisky').append(q.el); }
		const legenda = () => IONTY[st.varianta].forEach(([jmeno, z], i) => { $(`[data-el=n${i + 1}]`).textContent = jmeno; $(`[data-el=z${i + 1}]`).textContent = z; });
		koren.addEventListener('click', (e) => { // dřív než jádro: vypínač i jiná kapalina krok ukončí, aby nesvítil starý díl ani neplatící věta
			const b = e.target.closest('button'); if (!b || st.krok < 0) return;
			if (b.dataset.akce === 'chod' || (b.dataset.varianta && b.dataset.varianta !== st.varianta)) s.vyber(null);
		}, true);
		koren.addEventListener('click', legenda); legenda(); s.budik();
	},
	uklid() { scena = null; },
};
