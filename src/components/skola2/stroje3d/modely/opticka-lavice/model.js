// Optická lavice: stavba 3D dílů a jejich děj. Obraz, paprsky i rozmazání počítá fyzika.js, 1 dílek scény = 1 cm.
import { Mesh, Group, InstancedMesh, BoxGeometry, CylinderGeometry, SphereGeometry, ConeGeometry, TorusGeometry, PlaneGeometry, LatheGeometry, BufferGeometry, Float32BufferAttribute, MeshBasicMaterial, MeshStandardMaterial, CanvasTexture, SRGBColorSpace, DoubleSide, Matrix4, Quaternion, Vector2, Vector3, Color } from 'three';
import { rotacni, TAU } from '../../jadro/tvary.js';
import * as O from './fyzika.js';
import { popisPro, stavovaVeta } from './popis.js';

const H = O.VYSKA, KOLEJ = -14.5, SEDA = new Color('#ccd2d8'), SVIT = new Color('#ff7a00'); // KOLEJ = horní plocha lavice
const ZABER_VYS = { zrcadlo: 13.5, cocka: 15.5 }; // nad modelem zůstane místo na popisek obrazu
const PRODLEVA = 2.2; // s mezi zarážkami po Spustit
const ORANZ = '#e67700', MODRA = '#1864ab', ZELENA = '#2b8a3e', ZLUTA = '#e0a800';

/** Zásoba tyček jedné barvy: paprsky (se šipkou uprostřed) a tečkovaná prodloužení. */
function tycky(n, jmeno, barva, r, nejvic) {
	const mat = new MeshBasicMaterial({ color: barva, toneMapped: false }), nad = new MeshBasicMaterial({ color: barva, toneMapped: false, depthTest: false, transparent: true });
	const zasoba = (g, m, co) => { const q = n.efekt(new InstancedMesh(g, m, nejvic)); q.name = `${jmeno}-${co}`; q.frustumCulled = false; q.raycast = () => {}; q.count = 0; return q; };
	const cary = zasoba(new CylinderGeometry(r, r, 1, 8), mat, 'cary'), hroty = zasoba(new ConeGeometry(r * 3.2, r * 9, 12), mat, 'hroty'), tecky = zasoba(new CylinderGeometry(r, r, 1, 8), nad, 'tecky');
	tecky.renderOrder = 6;
	const m4 = new Matrix4(), a = new Vector3(), b = new Vector3(), d = new Vector3(), st = new Vector3(), kv = new Quaternion(), Y = new Vector3(0, 1, 0), mer = new Vector3();
	const poloz = (q, p0, p1, delka) => { a.set(...p0); b.set(...p1); d.copy(b).sub(a); const l = d.length(); if (l < 1e-4 || q.count >= nejvic) return; kv.setFromUnitVectors(Y, d.normalize()); st.copy(a).add(b).multiplyScalar(0.5); q.setMatrixAt(q.count++, m4.compose(st, kv, mer.set(1, delka ?? l, 1))); };
	return {
		smaz() { for (const q of [cary, hroty, tecky]) q.count = 0; },
		cara(p0, p1, sipka) { poloz(cary, p0, p1); if (sipka && Math.hypot(...p0.map((x, i) => p1[i] - x)) > 5) poloz(hroty, p0, p1, 1); },
		tecky(p0, p1) { const l = Math.hypot(...p0.map((x, i) => p1[i] - x)), N = Math.max(1, Math.round(l / 1.5)), k = (t) => p0.map((x, i) => x + (p1[i] - x) * t); for (let i = 0; i < N; i++) poloz(tecky, k((i + 0.25) / N), k((i + 0.75) / N)); },
		hotovo() { for (const q of [cary, hroty, tecky]) { q.instanceMatrix.needsUpdate = true; q.visible = q.count > 0; } },
	};
}

/** Svíčka se svícnem v rovině y, z pro obraz na stínítku; tvary jsou stejné jako u 3D svíčky. k = bodů na cm. */
function kresliSvicku(c, k) {
	const ob = (z0, z1, y0, y1, b) => { c.fillStyle = b; c.fillRect(z0 * k, y0 * k, (z1 - z0) * k, (y1 - y0) * k); };
	c.strokeStyle = '#6f8dff'; c.lineWidth = 0.3 * k; c.beginPath(); c.arc(2.05 * k, 0.55 * k, 0.6 * k, 0, TAU); c.stroke();
	ob(-1.6, 1.6, 0, 0.4, '#6f8dff'); ob(-0.65, 0.65, 0.4, 2.6, '#fff0b8');
	c.fillStyle = '#ffa62b'; c.beginPath(); PLAMEN.forEach(([r, y], i) => c[i ? 'lineTo' : 'moveTo'](r * k, y * k)); [...PLAMEN].reverse().forEach(([r, y]) => c.lineTo(-r * k, y * k)); c.fill();
	c.fillStyle = '#fff3a0'; c.beginPath(); c.ellipse(0, 3.35 * k, 0.24 * k, 0.45 * k, 0, 0, TAU); c.fill();
}
const PLAMEN = [[0, 2.65], [0.32, 2.75], [0.52, 3.05], [0.5, 3.4], [0.3, 3.85], [0.12, 4.2], [0, H]];

function postav(n, nastaveni, ovladac) {
	const ZRC = nastaveni === 'zrcadlo', barva = (id) => popis.dily.find((d) => d.id === id).barva, popis = popisPro(nastaveni);
	const materialy = [], mat = (id, b, o) => { const m = n.material(id, b, o); materialy.push([id, m]); return m; }, vlastni = []; // vlastni = materiály, které jádro nešedí ani nezneprůhlední
	const svuj = (id, m) => { vlastni.push([id, m]); return m; };
	const kov = { kov: 0.55, drsnost: 0.4 }, matny = { kov: 0, drsnost: 0.75 };
	const box = (x0, x1, y0, y1, z0, z1) => new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
	const pojmenuj = (jmeno, o) => { o.name = jmeno; return o; };
	/** Sloupek s patkou, na kterém díl stojí na lavici. */
	const stojan = (id, v, nahore, m) => { n.pridej(id, new CylinderGeometry(0.32, 0.32, nahore - KOLEJ, 16).translate(0, (nahore + KOLEJ) / 2, 0), m, { v }); n.pridej(id, box(-1.3, 1.3, KOLEJ, KOLEJ + 1, -2.5, 2.5), m, { v }); };

	// ── lavice se stupnicí, pro každou délku jedna ──
	const lavice = Object.fromEntries(popis.varianty.map(({ id }) => {
		const { od, do: kam } = O.PRVKY[id], g = n.skupina('lavice'), drevo = mat('lavice', '#d9b382', matny), tma = mat('lavice', '#3b3a36', matny);
		n.pridej('lavice', box(od, kam, KOLEJ - 2.4, KOLEJ, -2.2, 2.2), drevo, { v: g });
		for (let x = Math.ceil(od / 2) * 2; x < kam; x += 2) { const velka = x % 6 === 0; n.pridej('lavice', box(x - 0.09, x + 0.09, KOLEJ + 0.01, KOLEJ + 0.05, velka ? -0.6 : 1.1, 2.2), tma, { v: g }); n.pridej('lavice', box(x - 0.09, x + 0.09, KOLEJ - (velka ? 0.9 : 0.5), KOLEJ, 2.2, 2.24), tma, { v: g }); }
		return [id, g];
	}));
	// optická osa
	const osa = tycky(n, 'osa', '#495057', 0.06, 70);

	// ── značky na ose a na lavici: ohniska, střed křivosti, vrchol ──
	const znacky = [];
	const znacka = (id, varianty, x, b, naOse = true) => {
		const g = n.skupina(id), m = mat(id, b, { kov: 0, drsnost: 0.6 }); g.position.x = x; znacky.push({ g, varianty });
		n.pridej(id, box(-1.7, 1.7, KOLEJ - 2.7, KOLEJ + 0.1, 2.2, 2.7), m, { v: g });
		if (naOse) n.pridej(id, new SphereGeometry(0.5, 24, 16), m, { v: g });
		n.tukaci(id, new SphereGeometry(1.5, 12, 8), { v: g }); n.tukaci(id, box(-2.3, 2.3, KOLEJ - 3.6, KOLEJ + 1.4, 1.6, 3), { v: g });
	};
	const napis = (t, x, varianty) => n.popisek(t, [x, KOLEJ - 0.1, 2.8], '#2b2a26', (s) => varianty.includes(s.varianta));
	if (ZRC) {
		for (const [s, v] of [[-1, ['dute', 'reflektor']], [1, ['vypukle']]]) { znacka('ohnisko', v, s * O.F, '#ff922b'); napis('F', s * O.F, v); znacka('stred', v, s * O.R, '#4dabf7'); napis('S', s * O.R, v); }
		znacka('zrcadlo', ['dute', 'vypukle', 'reflektor'], 0, '#adb5bd'); napis('V', 0, ['dute', 'vypukle', 'reflektor']);
	} else {
		const v = ['spojka', 'rozptylka']; for (const s of [-1, 1]) { znacka('ohniska', v, s * O.F, '#ff922b'); znacka('ohniska', v, s * 2 * O.F, '#ffc078'); napis('2f', s * 2 * O.F, v); }
		napis('F', -O.F, ['spojka']); napis('F´', O.F, ['spojka']); napis('F´', -O.F, ['rozptylka']); napis('F', O.F, ['rozptylka']);
	}

	// ── zrcadla nebo čočky ──
	const prvky = {};
	if (ZRC) for (const druh of ['dute', 'vypukle']) {
		const g = prvky[druh] = n.skupina('zrcadlo'), f = O.PRVKY[druh].f, N = 24, r = O.OTVOR.zrcadlo, plocha = (i) => { const q = (r * i) / N; return [O.plochaZrcadla(f, q), q]; };
		const predek = Array.from({ length: N + 1 }, (_, i) => plocha(i)), zadek = predek.map(([x, q]) => [x + 0.7, q]).reverse();
		// lesklá strana je zvlášť, aby bylo poznat, která plocha odráží
		n.pridej('zrcadlo', new LatheGeometry(predek.map(([x, q]) => new Vector2(q, x)), 72).rotateZ(-Math.PI / 2), svuj('zrcadlo', new MeshStandardMaterial({ color: '#eaf4ff', metalness: 1, roughness: 0.06, side: DoubleSide })), { v: g });
		n.pridej('zrcadlo', rotacni([...predek.map(([x, q]) => [x + 0.05, q]), ...zadek], 0, TAU, 72), mat('zrcadlo', '#6c7a89', kov), { v: g });
		n.pridej('zrcadlo', new TorusGeometry(r + 0.15, 0.42, 14, 72).rotateY(TAU / 4).translate(O.plochaZrcadla(f, r) + 0.35, 0, 0), mat('zrcadlo', '#495057', kov), { v: g });
		const p = n.skupina('zrcadlo', { v: g }); p.position.x = O.plochaZrcadla(f, r) + 0.35; stojan('zrcadlo', p, -r, mat('zrcadlo', '#495057', kov));
	} else for (const druh of ['spojka', 'rozptylka']) {
		const g = prvky[druh] = n.skupina('cocka'), N = 24, r = O.OTVOR.cocka, sila = (q) => (druh === 'spojka' ? 0.35 + 1.75 * (1 - (q / r) ** 2) : 0.4 + 1.6 * (q / r) ** 2);
		const pul = (s) => Array.from({ length: N + 1 }, (_, i) => [s * sila((r * i) / N), (r * i) / N]);
		const sklo = pojmenuj('sklo-' + druh, n.pridej('cocka', rotacni([...pul(1), ...pul(-1).reverse()], 0, TAU, 72), svuj('cocka', new MeshStandardMaterial({ color: '#8fd0f7', metalness: 0, roughness: 0.08, transparent: true, opacity: 0.42, depthWrite: false })), { v: g })); sklo.renderOrder = 3;
		n.pridej('cocka', new TorusGeometry(r + 0.2, 0.4, 14, 72).rotateY(TAU / 4), mat('cocka', '#495057', kov), { v: g }); stojan('cocka', g, -r, mat('cocka', '#495057', kov));
	}

	// ── svíčka se svícnem; ouško ukáže, kam se obraz převrátil do stran ──
	const svicka = (id, v, m) => {
		const p = (g, x) => n.pridej(id, g, x, { v });
		return [p(new CylinderGeometry(1.6, 1.6, 0.4, 40).translate(0, 0.2, 0), m.svicen), p(new TorusGeometry(0.6, 0.15, 12, 32).rotateY(TAU / 4).translate(0, 0.55, 2.05), m.svicen),
			p(new CylinderGeometry(0.65, 0.65, 2.2, 32).translate(0, 1.5, 0), m.vosk), p(new LatheGeometry(PLAMEN.map(([r, y]) => new Vector2(r, y)), 32), m.plamen)];
	};
	let predmet, zarovka, duch;
	{
		predmet = pojmenuj('svicka', n.skupina('svicka')); const plamen = svuj(null, new MeshBasicMaterial({ color: '#ff9f1a', toneMapped: false }));
		svicka('svicka', predmet, { svicen: mat('svicka', '#3b5bdb', { kov: 0.1, drsnost: 0.45 }), vosk: mat('svicka', '#fff3c4', matny), plamen });
		stojan('svicka', predmet, 0, mat('svicka', '#495057', kov)); n.tukaci('svicka', new CylinderGeometry(2.4, 2.4, 7, 12).translate(0, 2.4, 0), { v: predmet });
		const m = (b) => svuj('obraz', new MeshStandardMaterial({ color: b, metalness: 0, roughness: 0.7, transparent: true, opacity: 0.62, depthTest: false, depthWrite: false }));
		duch = pojmenuj('obraz', n.skupina('obraz'));
		// obraz je vidět i v zrcadle (skrz jeho plochu), klepnutí na něj proto platí dřív než na to, co je před ním
		for (const [i, q] of svicka('obraz', duch, { svicen: m('#4263eb'), vosk: m('#ffe066'), plamen: m('#ff7b00') }).entries()) { q.renderOrder = 7 + i; q.raycast = function (p, zasahy) { const z = []; Mesh.prototype.raycast.call(this, p, z); for (const x of z) { x.distance *= 1e-3; zasahy.push(x); } }; }
	}
	if (ZRC) {
		zarovka = pojmenuj('zarovka', n.skupina('zarovka'));
		n.pridej('zarovka', new SphereGeometry(1.25, 36, 24), svuj(null, new MeshBasicMaterial({ color: '#ffe45c', toneMapped: false })), { v: zarovka });
		n.pridej('zarovka', new CylinderGeometry(0.7, 0.7, 1.5, 28).translate(0, -1.9, 0), mat('zarovka', '#868e96', kov), { v: zarovka }); stojan('zarovka', zarovka, -2.4, mat('zarovka', '#495057', kov));
		n.tukaci('zarovka', new SphereGeometry(2.3, 12, 8), { v: zarovka });
	}
	const zare = n.efekt(new Mesh(new SphereGeometry(1, 28, 18), new MeshBasicMaterial({ color: '#ffd43b', transparent: true, opacity: 0.28, depthWrite: false, toneMapped: false }))); zare.name = 'zare';

	// ── stínítko: obraz se na něj kreslí tak, jak na něj paprsky dopadnou ──
	const P = O.STINITKO.pul, BODU = 20; let stinitko, platno, promitni = () => {};
	if (!ZRC) {
		stinitko = pojmenuj('stinitko', n.skupina('stinitko')); const ram = mat('stinitko', '#adb5bd', kov);
		n.pridej('stinitko', box(0.05, 0.6, -P - 0.4, P + 0.4, -P - 0.4, P + 0.4), ram, { v: stinitko }); const st = n.skupina('stinitko', { v: stinitko }); st.position.x = 0.5; stojan('stinitko', st, -P, mat('stinitko', '#495057', kov));
		const el = document.createElement('canvas'), c = el.getContext('2d'); el.width = el.height = 2 * P * BODU;
		const tex = new CanvasTexture(el); tex.colorSpace = SRGBColorSpace; tex.anisotropy = 4;
		const v = n.skupina('obraz'); stinitko.userData.obraz = v;
		platno = pojmenuj('platno', n.pridej('obraz', new PlaneGeometry(2 * P, 2 * P).rotateY(-TAU / 4), new MeshBasicMaterial({ map: tex, toneMapped: false }), { v }));
		platno.userData.el = el;
		// body čočky, přes které jde světlo: rozmazaný obraz je součet ostrých obrazů posunutých podle nich
		const vzorky = [[0, 0]]; for (const [r, k] of [[0.36, 6], [0.68, 12], [0.95, 18]]) for (let i = 0; i < k; i++) vzorky.push([r * Math.cos((TAU * i) / k), r * Math.sin((TAU * i) / k)]);
		const okraj = 1, predloha = document.createElement('canvas'); predloha.width = predloha.height = 2 * (P + okraj) * BODU; const cp = predloha.getContext('2d', { willReadFrequently: true });
		// hodně rozmazaný obraz: stačí hrubší síť, ale bodů čočky musí být mnohem víc, jinak by byly vidět jednotlivé kopie svíčky
		const HR = 5, hw = 2 * P * HR, hrube = document.createElement('canvas'), ch = hrube.getContext('2d'); hrube.width = hrube.height = hw;
		const husteji = Array.from({ length: 320 }, (_, i) => { const r = Math.sqrt((i + 0.5) / 320), u = i * 2.399963; return [r * Math.cos(u), r * Math.sin(u)]; }), ZEM = [32, 38, 46];
		const rozmaz = (meritko, prumer) => {
			const k = Math.abs(meritko), pw = Math.min(predloha.width, Math.ceil(6.4 * k * HR) + 4), ph = Math.min(predloha.height, Math.ceil(4.7 * k * HR) + 4), x0 = -2.8 * k, y0 = -0.15 * k; // výřez kolem převrácené svíčky (cm od osy; vpravo a dolů kladně)
			cp.setTransform(1, 0, 0, 1, 0, 0); cp.fillStyle = '#20262e'; cp.fillRect(0, 0, pw, ph); cp.setTransform(meritko, 0, 0, -meritko, -x0 * HR, -y0 * HR); kresliSvicku(cp, HR);
			const d = cp.getImageData(0, 0, pw, ph).data, sou = new Float32Array(hw * hw * 3), N = husteji.length;
			for (const [z, y] of husteji) {
				const px = Math.round((x0 + (z * prumer) / 2 + P) * HR), py = Math.round((y0 + (y * prumer) / 2 + P) * HR), od = Math.max(0, -px), kam = Math.min(pw, hw - px);
				for (let j = Math.max(0, -py); j < ph && j + py < hw; j++) for (let i = od; i < kam; i++) { const q = (j * pw + i) * 4, w = ((j + py) * hw + i + px) * 3; sou[w] += d[q] - ZEM[0]; sou[w + 1] += d[q + 1] - ZEM[1]; sou[w + 2] += d[q + 2] - ZEM[2]; }
			}
			const o = ch.createImageData(hw, hw); for (let i = 0; i < hw * hw; i++) { for (let b = 0; b < 3; b++) o.data[i * 4 + b] = ZEM[b] + sou[i * 3 + b] / N; o.data[i * 4 + 3] = 255; }
			ch.putImageData(o, 0, 0);
		};
		promitni = (prvek, a) => {
			const s = stinitko.position.x, { meritko, rozmazani } = O.naStinitku(prvek, a, s), W = el.width, S = W / 2; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.fillStyle = '#20262e'; c.fillRect(0, 0, W, W);
			if (a === null) { const r = Math.max(0.35, rozmazani / 2); c.globalAlpha = Math.min(1, Math.max(0.22, (2.2 / r) ** 2)); c.fillStyle = '#ffe680'; c.beginPath(); c.arc(S, S, r * BODU, 0, TAU); c.fill(); }
			else {
				if (rozmazani > 1.8) { rozmaz(meritko, rozmazani); c.drawImage(hrube, 0, 0, W, W); tex.needsUpdate = true; return; }
				const V = predloha.width, ok = okraj * BODU; cp.setTransform(1, 0, 0, 1, 0, 0); cp.fillStyle = '#20262e'; cp.fillRect(0, 0, V, V); cp.setTransform(meritko, 0, 0, -meritko, V / 2, V / 2); kresliSvicku(cp, BODU); // na plátně jde y dolů
				const v = rozmazani < 0.05 ? [[0, 0]] : vzorky; v.forEach(([z, y], i) => { c.globalAlpha = 1 / (i + 1); c.drawImage(predloha, (z * rozmazani * BODU) / 2 - ok, (y * rozmazani * BODU) / 2 - ok); }); c.globalAlpha = 1;
			}
			tex.needsUpdate = true;
		};
	}

	// ── paprsky ──
	const zlute = tycky(n, 'zlute', ZLUTA, 0.075, 60), barevne = { rovnobezny: tycky(n, 'rovnobezny', ORANZ, 0.15, 60), ohniskovy: tycky(n, 'ohniskovy', MODRA, 0.15, 60), stredovy: tycky(n, 'stredovy', ZELENA, 0.15, 60) };
	// průsvitný svazek kolem osy (rovnoběžné paprsky, žárovka)
	const DILKU = 48, svazek = n.efekt(new Mesh(new BufferGeometry(), new MeshBasicMaterial({ color: '#ffd43b', transparent: true, opacity: 0.2, depthWrite: false, side: DoubleSide, toneMapped: false }))); svazek.name = 'svazek'; svazek.frustumCulled = false;
	const kresliSvazek = (rezy) => { const pos = [], idx = []; for (const [x, r] of rezy) for (let i = 0; i <= DILKU; i++) { const u = (TAU * i) / DILKU; pos.push(x, r * Math.cos(u), r * Math.sin(u)); } for (let k = 0; k < rezy.length - 1; k += 2) for (let i = 0; i < DILKU; i++) { const q = k * (DILKU + 1) + i, w = q + DILKU + 1; idx.push(q, w, q + 1, q + 1, w, w + 1); } svazek.geometry.dispose(); const g = svazek.geometry = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setIndex(idx); };

	function kresli(s) {
		const prvek = s.varianta, { f, zrcadlo, bod, od } = O.PRVKY[prvek], a = st.rovne ? null : st.a, osove = st.rovne || bod, zdroj = bod ? [0, 0] : [H, 0], zaStin = ZRC ? null : st.s;
		for (const q of [zlute, ...Object.values(barevne)]) q.smaz();
		svazek.visible = !!(s.proud && osove);
		if (s.proud) {
			const o = a === null ? null : O.obraz(f, a), I = o && Number.isFinite(o.a2) ? [O.mistoObrazu(prvek, a), o.m * zdroj[0], 0] : null;
			const jeden = (q, t, sipka) => { const p = O.paprsek(prvek, a, zdroj, q), z = a === null ? [od, ...q] : [-a, ...zdroj]; t.cara(z, p.Q, sipka); t.cara(p.Q, O.konec(prvek, p, zaStin), sipka); return p; };
			const hladky = (p, t, kam) => { if (Math.hypot(...kam) < 60) t.tecky(p.Q, kam); };
			for (const q of O.zlute(prvek, a)) { const p = jeden(q, zlute, osove); if (a === null && f < 0) hladky(p, zlute, [zrcadlo ? -f : f, 0, 0]); }
			if (!osove) for (const { druh, q } of O.vyznacne(prvek, a)) { const p = jeden(q, barevne[druh], true); if (I && o.druh === 'zdanlivy') hladky(p, barevne[druh], I); }
			if (osove) {
				const p = O.paprsek(prvek, a, [0, 0], [O.svazekR(a), 0]), k = O.konec(prvek, p, zaStin), x = p.dir[1] ? -p.Q[1] / p.dir[1] : -1, stred = O.naPaprsku(p, x), protne = x > 0 && Math.abs(stred[0]) < Math.abs(k[0]); // kde svazek protne osu
				kresliSvazek([a === null ? [od, O.PRSTENEC] : [-a, 0], p.Q, ...(protne ? [p.Q, stred, stred, [k[0], Math.abs(k[1])]] : [p.Q, [k[0], Math.abs(k[1])]])].map((q) => q.slice(0, 2)));
			}
		}
		for (const q of [zlute, ...Object.values(barevne)]) q.hotovo();
	}

	// ── stav a ovládání ──
	const st = ovladac.st = { a: 30, aCil: 30, s: 32, sCil: 32, rovne: false }; // Cil = kam díl právě jede
	const koren = n.platno.closest('[data-m3]'), $ = (co) => koren.querySelector(`[data-ol="${co}"]`), el = Object.fromEntries(['svicka', 'stinitko', 'cislo-svicka', 'cislo-stinitko', 'nazev-svicka', 'rovne', 'stav'].map((x) => [x, $(x)]));
	const pis = (e, t) => { if (e && e.textContent !== t) e.textContent = t; };
	let varianta = null, krok = -1, jel = false, casovac = 0, stav = null, klic = '', klicO = '';
	function panel() {
		const s = stav, bod = O.PRVKY[s.varianta].bod;
		for (const [co, v] of [['svicka', st.aCil], ['stinitko', st.sCil]]) if (el[co]) { if (Number(el[co].value) !== v) el[co].value = v; el[co].setAttribute('aria-valuetext', `${v} cm`); pis(el['cislo-' + co], `${v} cm`); }
		pis(el['nazev-svicka'], bod ? 'Žárovka od zrcadla' : `Svíčka od ${ZRC ? 'zrcadla' : 'čočky'}`);
		el.rovne.hidden = !!bod; el.rovne.setAttribute('aria-pressed', String(st.rovne));
		pis(el.stav, stavovaVeta(s.varianta, st.aCil, st.sCil, st.rovne));
	}
	const rucne = () => { n.zrusKrok(); stav.bezi = false; stav.vykon = 0; };
	el.svicka.addEventListener('input', () => { rucne(); st.aCil = Number(el.svicka.value); st.rovne = false; panel(); n.zmena(); });
	el.stinitko?.addEventListener('input', () => { rucne(); st.sCil = Number(el.stinitko.value); panel(); n.zmena(); });
	el.rovne.addEventListener('click', () => { rucne(); st.rovne = !st.rovne; panel(); n.zmena(); });

	// ── popisky obrazu ──
	const maObraz = (s) => !st.rovne && !O.PRVKY[s.varianta].bod && Math.abs(st.a - st.aCil) < 0.05;
	const uObrazu = (druh, posun) => function (s) { const o = O.obraz(O.PRVKY[s.varianta].f, st.a); if (!maObraz(s) || o.druh !== druh) return false; if (!ZRC && druh === 'skutecny') { this.misto.set(st.s, P + 3.6, 0); return O.ostry(s.varianta, st.a, st.s); } this.misto.set(O.mistoObrazu(s.varianta, st.a), posun(o.m * H, O.PRVKY[s.varianta].f), 0); return true; };
	n.popisek('skutečný obraz', [0, 0, 0], '#5f3dc4', uObrazu('skutecny', (y) => y - 2.6)); n.popisek('zdánlivý obraz', [0, 0, 0], '#5f3dc4', uObrazu('zdanlivy', (y, f) => (f > 0 ? y + 3.6 : -4.2)));
	n.popisek('obraz nevznikne', [ZRC ? -22 : 14, 13.5, 0], '#5f3dc4', (s) => maObraz(s) && O.obraz(O.PRVKY[s.varianta].f, st.a).druh === 'zadny');

	for (let x = -34; x < 40; x += 1) osa.cara([x, 0, 0], [x + 0.55, 0, 0]);
	osa.hotovo();

	return function obnov(s) {
		stav = s;
		if (s.varianta !== varianta) { // žárovka začíná v ohnisku, svíčka před ním
			const b = O.PRVKY[s.varianta].bod, bylo = varianta && O.PRVKY[varianta].bod; varianta = s.varianta; if (b) { st.a = st.aCil = 12; st.rovne = false; } else if (bylo) st.a = st.aCil = 30;
		}
		if (s.krok !== krok || (ovladac.znovu && s.krok >= 0)) {
			krok = s.krok; const k = popis.kroky[krok]?.kam;
			if (k) { // když svíčka už stojí na místě, rozjede se znovu odjinud, ať je co sledovat
				st.rovne = !!k.rovne;
				if (k.a) { if (Math.abs(st.a - k.a) < 1 && k.od) st.a = k.od; st.aCil = k.a; }
				if (k.s) { if (k.odS) st.s = k.odS; st.sCil = k.s; }
			}
		}
		ovladac.znovu = false;
		if (s.krok >= 0) { s.bezi = false; s.vykon = 0; }
		if (st.rovne && s.krok < 0 && ['svicka', 'obraz'].some((x) => s.vybrane.includes(x))) st.rovne = false; // svíčka se vrátí, když ji žák hledá

		// Spustit: svíčka jede po zarážkách ke zrcadlu nebo k čočce, stínítko hledá ostrý obraz
		if (s.bezi) {
			if (!jel) { casovac = 0; st.rovne = false; }
			casovac -= s.dt;
			if (casovac <= 0) { casovac = PRODLEVA; st.aCil = st.aCil > O.MISTA[0] ? st.aCil - 6 : O.MISTA[O.MISTA.length - 1]; const o = O.obraz(O.PRVKY[varianta].f, st.aCil); if (!ZRC && o.druh === 'skutecny') st.sCil = o.a2; }
		}
		jel = s.bezi;
		let hybe = false;
		for (const [x, cil, rychlost] of [['a', 'aCil', 5], ['s', 'sCil', 3]]) {
			const r = st[cil] - st[x]; if (!r) continue;
			st[x] = s.omezeny || Math.abs(r) < 0.03 ? st[cil] : st[x] + r * (1 - Math.exp(-Math.max(s.dt, 0.001) * rychlost)); hybe = true;
		}

		// jádro nevybrané díly silně zešedí; tady stačí méně, ať je lavice pořád čitelná
		if (s.vybrane.length) for (const [id, m] of materialy) if (!s.vybrane.includes(id)) m.color.copy(m.userData.barva).lerp(SEDA, 0.3);
		for (const [id, m] of vlastni) if (m.emissive) { m.emissive.copy(SVIT); m.emissiveIntensity = s.vybrane.includes(id) ? 0.22 : 0; }

		const prvek = O.PRVKY[varianta], o = O.obraz(prvek.f, st.a), k = [varianta, st.a, st.s, st.rovne, s.proud].join();
		if (k !== klic) {
			klic = k;
			for (const [id, g] of Object.entries(lavice)) g.visible = id === varianta;
			for (const { g, varianty } of znacky) g.visible = varianty.includes(varianta);
			for (const [id, g] of Object.entries(prvky)) g.visible = id === varianta || (id === 'dute' && varianta === 'reflektor');
			predmet.visible = !st.rovne; predmet.position.x = -st.a; if (zarovka) zarovka.position.x = -st.a;
			zare.visible = !st.rovne; zare.position.set(-st.a, prvek.bod ? 0 : 3.4, 0); zare.scale.setScalar(prvek.bod ? 2.1 : 1.35);
			const xo = O.mistoObrazu(varianta, st.a), m = o.m;
			duch.visible = !st.rovne && !prvek.bod && Number.isFinite(m) && Math.abs(m) < 2.6 && (ZRC || o.druh === 'zdanlivy'); // příliš velký a vzdálený obraz se do lavice nevejde
			if (duch.visible) { duch.position.x = xo; duch.scale.setScalar(Math.abs(m)); duch.rotation.x = m < 0 ? Math.PI : 0; } // převrácený = otočený o půl otáčky kolem osy, tedy svisle i stranově
			if (stinitko) { platno.userData.dil = !st.rovne && O.ostry(varianta, st.a, st.s) ? 'obraz' : 'stinitko'; stinitko.position.x = st.s; stinitko.userData.obraz.position.x = st.s; const p = [varianta, st.a, st.s, st.rovne].join(); if (p !== klicO) { klicO = p; promitni(varianta, st.rovne ? null : st.a); } }
			kresli(s);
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

export function modelPro(nastaveni = 'zrcadlo') {
	const popis = popisPro(nastaveni), ovladac = {}; let ted = popis.vychoziVarianta;
	return {
		...popis, ovladac, rychlost: 0.2,
		postav: (n) => { const obnov = postav(n, nastaveni, ovladac); return (s) => { ted = s.varianta; return obnov(s); }; },
		pripoj: (x) => pripoj(x, ovladac),
		zaber: () => { const { od, do: kam } = O.PRVKY[ted]; return [[od, KOLEJ - 2.4, -8], [kam, ZABER_VYS[nastaveni], 8]]; },
	};
}
export const model = modelPro('zrcadlo');
