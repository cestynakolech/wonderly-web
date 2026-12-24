// Transformátor: stavba 3D dílů a jejich děj. Ovládání, kameru, řez i rozložení řeší jádro.
import { InstancedMesh, ConeGeometry, CylinderGeometry, BoxGeometry, SphereGeometry, CircleGeometry, ExtrudeGeometry, TubeGeometry, Shape, CatmullRomCurve3, MeshBasicMaterial, Matrix4, Vector3, Mesh, Group } from 'three';
import { TAU, KMITY, VARIANTY, stridavy, nabeh, stejnosmerny, naboj, krokPole } from './fyzika.js';
import { X0, SL, OKNO, DRAT, STOUPANI, civka, trubka, slouc, cesta } from './vinuti.js';
import { popis } from './popis.js';

const VEN = X0 + SL, VRCH = OKNO + 2 * SL, STRED = OKNO + SL, ROZTEC = 1.13;

function postav(n) {
	const jen = (o, ano) => o.layers.set(ano ? 0 : 1); // vrstva 1 se nekreslí ani nejde klepnout
	const krivka = (body, r, uz = false) => new TubeGeometry(new CatmullRomCurve3(body.map((q) => new Vector3(...q)), uz), 40, r, 8);

	// ── jádro: tenké plechy; horní díl se při rozložení zvedne, aby šly cívky sundat ──
	const plechy = ['#aab4bd', '#7f8b95'].map((b) => n.material('jadro', b, { kov: 0.6, drsnost: 0.45 })), rezM = n.material('jadro', '#e6b59c', { kov: 0, drsnost: 0.8 });
	const vicko = n.skupina('jadro', { rozlozeni: [0, 3.4, 0] });
	const u = new Shape(); [[-VEN, -VRCH], [VEN, -VRCH], [VEN, OKNO], [X0 - SL, OKNO], [X0 - SL, -OKNO], [-X0 + SL, -OKNO], [-X0 + SL, OKNO], [-VEN, OKNO]].forEach((b, i) => (i ? u.lineTo(...b) : u.moveTo(...b)));
	const h = new Shape(); [[-VEN, OKNO], [VEN, OKNO], [VEN, VRCH], [-VEN, VRCH]].forEach((b, i) => (i ? h.lineTo(...b) : h.moveTo(...b)));
	const PLECHU = 10, T = (2 * SL) / PLECHU;
	for (let i = 0; i < PLECHU; i++) for (const [tvar, v] of [[u], [h, vicko]]) {
		const zadni = i === PLECHU / 2 - 1; // jeho přední plocha je plocha řezu
		const g = new ExtrudeGeometry(tvar, { depth: T - (zadni ? 0 : 0.014), bevelEnabled: false }).translate(0, 0, -SL + i * T);
		n.pridej('jadro', new Mesh(g, zadni ? [rezM, plechy[i % 2]] : plechy[i % 2]), null, { v, predni: i >= PLECHU / 2 });
	}

	n.tukaci('jadro', new BoxGeometry(2 * (X0 - SL), 2 * OKNO, 0.02)); // klepnutí do okna jádra vybere jádro

	// ── cívky: skutečná šroubovice i s přívody, pro každý počet závitů jedna ──
	const cary = {}, tvary = [];
	const postavCivku = (id, strana, svorky, barva, tmava) => {
		const drat = n.material(id, barva, { kov: 0.35, drsnost: 0.4 }), rez = n.material(id, tmava, { kov: 0, drsnost: 0.8 });
		cary[id] = {};
		for (const N of [10, 2]) {
			const kusy = civka(strana, N, svorky), kresli = (k) => slouc(k.map((q) => trubka(q.body)));
			const casti = [n.pridej(id, kresli(kusy.filter((q) => !q.predni)), drat), n.pridej(id, kresli(kusy.filter((q) => q.predni)), drat, { predni: true })];
			const konce = new InstancedMesh(new CircleGeometry(DRAT, 16), rez, 2 * N), m = new Matrix4();
			kusy.filter((q) => q.zadni).forEach((q, i) => [q.body[0], q.body[q.body.length - 1]].forEach((b, j) => konce.setMatrixAt(2 * i + j, m.makeTranslation(b[0], b[1], 0.004))));
			casti.push(n.pridej(id, konce)); // plochy řezu: vepředu je zakrývají přední půlky závitů
			casti.forEach((o) => tvary.push([o, id, N]));
			cary[id][N] = { ...cesta(kusy.flatMap((q, i) => (i ? q.body.slice(1) : q.body))), pul: (N * STOUPANI) / 2 };
		}
	};
	postavCivku('primarni', -1, [0.75, -0.75], '#f08c4a', '#a8480c');
	postavCivku('sekundarni', 1, [-0.72, -0.72], '#69b87a', '#22702f');

	// ── zdroj: skříňka se značkou střídavého napětí, nebo baterka ──
	const skrin = n.material('zdroj', '#9fb7e8', { kov: 0.1, drsnost: 0.6 }), tma = n.material('zdroj', '#2f3a4a', { kov: 0.1, drsnost: 0.7 }), zlata = n.material('zdroj', '#d8b24a', { kov: 0.9, drsnost: 0.3 }), bila = n.material('zdroj', '#ffffff', { kov: 0, drsnost: 0.6 }), pas = n.material('zdroj', '#e0a63a', { kov: 0.2, drsnost: 0.5 });
	const ZX = -3.6, prid = (id, g, m) => n.pridej(id, g, m);
	const stridave = [prid('zdroj', new BoxGeometry(1.1, 2.2, 1.1).translate(ZX, 0, 0), skrin), prid('zdroj', krivka([[-0.36, 0], [-0.2, 0.24], [0, 0], [0.2, -0.24], [0.36, 0]].map(([x, y]) => [ZX + x, y, 0.58]), 0.05), tma)];
	const stala = [prid('zdroj', new BoxGeometry(1.1, 1.5, 1.1).translate(ZX, -0.35, 0), tma), prid('zdroj', new BoxGeometry(1.1, 0.7, 1.1).translate(ZX, 0.75, 0), pas),
		...[[0.4, 0.08, 0.72], [0.08, 0.4, 0.72], [0.4, 0.08, -0.72]].map(([a, b, y]) => prid('zdroj', new BoxGeometry(a, b, 0.05).translate(ZX, y, 0.57), bila))];
	for (const [y, z] of [[0.75, -0.2], [-0.75, 0.2]]) prid('zdroj', new CylinderGeometry(0.13, 0.13, 0.14, 18).rotateZ(TAU / 4).translate(-2.99, y, z), zlata);

	// ── žárovka v objímce ──
	const drevo = n.material('zarovka', '#8a6f55', { kov: 0, drsnost: 0.7 }), kov = n.material('zarovka', '#c5cbd1', { kov: 0.9, drsnost: 0.3 }), sklo = n.material('zarovka', '#e4ebf0', { kov: 0.1, drsnost: 0.15 }), ZA = 3.6, YB = 0.55;
	prid('zarovka', new BoxGeometry(1.1, 0.62, 1.1).translate(ZA, -0.72, 0), drevo);
	prid('zarovka', new CylinderGeometry(0.27, 0.27, 0.5, 28).translate(ZA, -0.2, 0), kov);
	prid('zarovka', new SphereGeometry(0.55, 36, 24).translate(ZA, YB, 0), sklo);
	for (const z of [-0.2, 0.2]) prid('zarovka', new CylinderGeometry(0.13, 0.13, 0.14, 18).rotateZ(TAU / 4).translate(2.99, -0.72, z), kov);
	const zar = [[0.57, 0.92], [0.8, 0.28], [1.05, 0.14]].map(([r, sila]) => { const o = n.efekt(new Mesh(new SphereGeometry(r, 32, 20), new MeshBasicMaterial({ color: '#ffd43b', transparent: true, depthWrite: false }))); o.position.set(ZA, YB, 0); return { o, sila }; });

	// ── šipky proudu podél drátu ──
	const zluta = new MeshBasicMaterial({ color: '#ffe500' });
	const proudy = Object.entries(cary).map(([id, c]) => {
		const max = Math.ceil(c[10].delka / ROZTEC), mk = (g, m) => { const o = n.efekt(new InstancedMesh(g, m, max)); o.frustumCulled = false; return o; };
		return { id, telo: mk(new ConeGeometry(0.17, 0.44, 16), zluta) };
	});

	// ── šipky pole: stojí na jednom okruhu jádrem, mění velikost a směr ──
	const modra = new MeshBasicMaterial({ color: '#0b4f9e' }), okruh = [];
	for (const [x, y, sx, sy] of [[-X0, -0.95, 0, 1], [-X0, 0, 0, 1], [-X0, 0.95, 0, 1], [-1.1, STRED, 1, 0], [0, STRED, 1, 0], [1.1, STRED, 1, 0], [X0, 0.95, 0, -1], [X0, 0, 0, -1], [X0, -0.95, 0, -1], [1.1, -STRED, -1, 0], [0, -STRED, -1, 0], [-1.1, -STRED, -1, 0]]) okruh.push({ x, y, sx, sy });
	const pole = n.efekt(new Group()), telaP = new InstancedMesh(new CylinderGeometry(0.075, 0.075, 0.42, 12).translate(0, -0.13, 0), modra, 12), hrotyP = new InstancedMesh(new ConeGeometry(0.2, 0.34, 18).translate(0, 0.2, 0), modra, 12);
	telaP.frustumCulled = hrotyP.frustumCulled = false; pole.add(telaP, hrotyP);

	// ── popisky ──
	const slozeno = (s) => s.rozlozeni < 0.02, je = (...v) => (s) => slozeno(s) && v.includes(s.varianta);
	const oranz = '#b93c08', zel = '#1f6b2c';
	n.popisek('500 závitů', [-X0, -VRCH - 0.1, SL], oranz, je('dolu', 'baterka')); n.popisek('100 závitů', [X0, -VRCH - 0.1, SL], zel, je('dolu', 'baterka'));
	n.popisek('100 závitů', [-X0, -VRCH - 0.1, SL], oranz, je('nahoru')); n.popisek('500 závitů', [X0, -VRCH - 0.1, SL], zel, je('nahoru'));
	const jde = (v) => (s) => je(v)(s) && deje;
	for (const v of ['dolu', 'nahoru']) n.popisek('U₁ = 200 V', [ZX, -1.3, 0], oranz, jde(v));
	n.popisek('U₂ = 40 V', [ZA, -1.3, 0], zel, jde('dolu')); n.popisek('U₂ = 1 000 V', [ZA, -1.3, 0], zel, jde('nahoru'));
	n.popisek('U₂ = 0 V', [ZA, -1.3, 0], zel, (s) => jde('baterka')(s) && Math.abs(fyz.zmena) < 0.02); n.popisek('krátký pulz', [ZA, -1.3, 0], zel, (s) => je('baterka')(s) && Math.abs(fyz.zmena) >= 0.02);

	// ── děj ──
	let cas = 0, zablesk = -9, sili = false; // pojistka proti blikání
	let deje = false, variantaMinule = null, krokMinule = -1, volba = null, bezelo = false, vypnuto = false, poleDC = 0, nabojDC = [0, 0], vykonMinule = 0, navic = [0, 0], jas = 0, fyz = { pole: 0, zmena: 0, i1: 0, i2: 0 };
	const m = new Matrix4(), smer = new Vector3(), bok = new Vector3(), ven = new Vector3(), nic = new Matrix4().makeScale(0, 0, 0);

	return function obnov(s) {
		const dc = s.varianta === 'baterka', v = VARIANTY[s.varianta], [K1, K2] = v.kresleno;
		if (s.varianta !== variantaMinule) {
			variantaMinule = s.varianta; poleDC = 0;
			for (const [o, id, N] of tvary) jen(o, N === (id === 'primarni' ? K1 : K2));
			stridave.forEach((o) => jen(o, !dc)); stala.forEach((o) => jen(o, dc));
		}
		if (s.krok !== krokMinule) { if (dc && s.krok >= 0) poleDC = 0; krokMinule = s.krok; } // krok s baterkou = znovu zapnout

		// zastavený krok je okamžik ze střídavého chodu; tlačítkem vypnutý zdroj nemá proud ani pole
		// a když žák v kroku zdroj sám vypne, zůstane vypnutý, dokud krok nezvolí znovu (každá volba kroku má nový seznam `vybrane`)
		if (s.vybrane !== volba) { volba = s.vybrane; vypnuto = false; } else if (bezelo && !s.bezi) vypnuto = true;
		bezelo = s.bezi;
		const ukazka = s.krok >= 0 && !s.bezi && !vypnuto && (s.omezeny || !!model.kroky[s.krok].faze);
		let hybe = false, zarCil;
		if (s.varianta !== 'dolu') s.faze = 0.9; // kroky s fází patří variantě dolu: v jiných by je jádro označovalo jako právě běžící
		deje = ukazka || s.bezi || s.vykon > 0;
		if (dc) {
			const cil = ukazka || s.bezi ? 1 : 0;
			poleDC = s.omezeny ? cil : krokPole(poleDC, cil, s.dt);
			fyz = stejnosmerny(poleDC, cil);
			nabojDC[0] += fyz.i1 * s.dt * 1.2; nabojDC[1] += fyz.i2 * s.dt * 1.2;
			hybe = poleDC !== cil; zarCil = Math.min(1, (fyz.zmena * 1.3) ** 2);
		} else {
			const f = stridavy(s.uhel), v = ukazka ? 1 : s.vykon, dv = ukazka || !s.dt ? 0 : (s.vykon - vykonMinule) / s.dt;
			const { a, ...n } = nabeh(s.uhel, v, dv);
			fyz = n;
			// `naboj` počítá posun šipek pro ustálený proud; při náběhu a doběhu se přičte rozdíl, aby se šipky posouvaly tam, kam ukazují
			if (!ukazka && v < 1) ['i1', 'i2'].forEach((i, k) => { navic[k] += (n[i] - v * f[i]) * TAU * KMITY * s.dt; });
			zarCil = a * a; // vlákno při rychlém střídání nestihne vychladnout, svítí stále
		}
		vykonMinule = s.vykon;
		// jas se mění plynule a znovu se rozsvítit smí nejdřív za 0,4 s, i když žák rychle mačká tlačítko
		cas += s.dt;
		const chce = zarCil;
		if (zarCil <= jas) sili = false;
		else if (!sili) { if (cas - zablesk < 0.4) zarCil = jas; else { sili = true; zablesk = cas; } }
		jas = s.omezeny ? zarCil : jas + (zarCil - jas) * (1 - Math.exp(-s.dt / 0.18));
		if (Math.abs(jas - chce) < 0.01) jas = chce; else hybe = true;
		model.fyz = { ...fyz, jas }; // pro zkoušky
		const videt = slozeno(s);
		for (const { o, sila } of zar) { o.visible = videt && jas > 0.01; o.material.opacity = sila * jas; }

		const ukaz = videt && s.proud, q = dc ? nabojDC : Object.values(naboj(s.uhel)).map((x, k) => x + navic[k]);
		proudy.forEach(({ id, telo }, k) => {
			const c = cary[id][k ? K2 : K1], i = k ? fyz.i2 / 0.35 : fyz.i1, vel = Math.min(1, 1.15 * Math.sqrt(Math.abs(i))), z = Math.sign(i) || 1, pocet = Math.floor(c.delka / ROZTEC), krok = c.delka / pocet;
			telo.visible = ukaz && Math.abs(i) > 0.03;
			if (!telo.visible) return;
			const posun = 0.9 * (k ? q[1] / 0.35 : q[0]);
			for (let j = 0; j < telo.count; j++) {
				let mat = nic;
				if (j < pocet) {
					const d = (((j * krok + posun) % c.delka) + c.delka) % c.delka, { misto: b, smer: t } = c.naMiste(d);
					const kraj = Math.min(1, d / 0.25, (c.delka - d) / 0.25); // u svorek se šipka plynule ztratí
					const vRezu = s.rez && b[2] > -0.3 && Math.abs(b[0]) < X0 + SL + 0.14 && Math.abs(b[1]) < c.pul + 0.01;
					if (!vRezu && kraj > 0.05) {
						smer.set(...t).multiplyScalar(z); bok.set(0, 1, 0); if (Math.abs(smer.y) > 0.9) bok.set(1, 0, 0);
						ven.crossVectors(bok, smer).normalize(); bok.crossVectors(smer, ven);
						const r = vel * kraj; mat = m.makeBasis(bok.multiplyScalar(r), smer.multiplyScalar(r), ven.multiplyScalar(r)).setPosition(...b);
					}
				}
				telo.setMatrixAt(j, mat);
			}
			telo.instanceMatrix.needsUpdate = true;
		});

		const p = fyz.pole, z = Math.sign(p) || 1, r = Math.sqrt(Math.abs(p));
		pole.visible = ukaz && Math.abs(p) > 0.02;
		if (pole.visible) {
			okruh.forEach(({ x, y, sx, sy }, i) => {
				// bez řezu leží šipky na přední stěně jádra; kde ji zakrývá cívka, nejsou
				const pul = (x < 0 ? K1 : K2) * STOUPANI / 2, kryje = !s.rez && sy !== 0 && Math.abs(y) < pul + 0.45;
				smer.set(sx * z, sy * z, 0); bok.set(smer.y, -smer.x, 0); ven.set(0, 0, 1);
				const mat = kryje ? nic : m.makeBasis(bok.multiplyScalar(r), smer.multiplyScalar(r), ven.multiplyScalar(r)).setPosition(x, y, s.rez ? 0.12 : SL + 0.12);
				telaP.setMatrixAt(i, mat); hrotyP.setMatrixAt(i, mat);
			});
			telaP.instanceMatrix.needsUpdate = hrotyP.instanceMatrix.needsUpdate = true;
		}
		return hybe;
	};
}

export const model = { ...popis, rychlost: KMITY, otacekNaCyklus: 1, postav };
