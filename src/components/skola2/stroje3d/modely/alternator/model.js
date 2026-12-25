// Alternátor: stavba 3D dílů a jejich pohyb. Ovládání, kameru, řez i rozložení řeší jádro.
import { InstancedMesh, ConeGeometry, CylinderGeometry, BoxGeometry, ExtrudeGeometry, TubeGeometry, Shape, CatmullRomCurve3, MeshBasicMaterial, Matrix4, Vector3, Mesh, Group } from 'three';
import { geometrie } from '../../jadro/scena.js';
import { TAU, CIVKY, POMALU, RYCHLE, DILKU, pole, napeti, posunNaboje } from './fyzika.js';
import { vytvorGraf } from './graf.js';
import { popis, popisPro } from './popis.js';
import { nastavGraf } from './perioda.js';

const PI = Math.PI, L = 1.1; // L = půl délky statoru i rotoru
const JADRO = 0.38, R_VNITRNI = 1.12, R_PRSTENEC = 2.2, R_VNEJSI = 2.62;
const ID = ['civka1', 'civka2', 'civka3'];

/** Soustava cívky: x = po obvodu ve směru otáčení, y = od osy ven, z = dopředu k divákovi (−x stroje). */
const soustava = (u) => new Matrix4().makeBasis(new Vector3(0, -Math.sin(u), Math.cos(u)), new Vector3(0, Math.cos(u), Math.sin(u)), new Vector3(-1, 0, 0));

/** Obvod zaobleného obdélníku (půlky a × b); smysl oběhu = kladný proud (vpředu po směru otáčení). */
function obdelnik(a, b, r, dil = 5) {
	const body = [];
	for (const [sx, sz, u0] of [[1, 1, PI / 2], [1, -1, 0], [-1, -1, -PI / 2], [-1, 1, -PI]])
		for (let i = 0; i <= dil; i++) { const u = u0 - ((PI / 2) * i) / dil; body.push([sx * (a - r) + r * Math.cos(u), sz * (b - r) + r * Math.sin(u)]); }
	return body;
}

/** Jeden závit: uzavřená trubka kolem jádra. */
function zavit(a, b, r, tl) {
	const o = obdelnik(a, b, r), pos = [], nor = [], idx = [], m = 8, k = o.length;
	o.forEach((_, i) => {
		const [x, z] = o[i], p = o[(i + k - 1) % k], q = o[(i + 1) % k], d = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / d, nz = (q[0] - p[0]) / d;
		for (let j = 0; j < m; j++) { const c = Math.cos((j / m) * TAU), s = Math.sin((j / m) * TAU); pos.push(x + nx * c * tl, s * tl, z + nz * c * tl); nor.push(nx * c, s, nz * c); }
		for (let j = 0; j < m; j++) { const e = i * m + j, f = i * m + ((j + 1) % m), g = ((i + 1) % k) * m + j, h = ((i + 1) % k) * m + ((j + 1) % m); idx.push(e, f, g, f, h, g); }
	});
	// líc ven: podle normály prvního trojúhelníku
	const v = (i) => new Vector3(...pos.slice(idx[i] * 3, idx[i] * 3 + 3)), n = v(1).sub(v(0)).cross(v(2).sub(v(0)));
	if (n.dot(new Vector3(...nor.slice(idx[0] * 3, idx[0] * 3 + 3))) < 0) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
	return { pos, nor, idx };
}

/** Díly, šipky a popisky; civek = 3, nebo 1 (nastavení graf). Vrací rotor, kliku a kreslení šipek. */
function stavba(n, civek = 3) {
	const mista = CIVKY.slice(0, civek), zelezo = { kov: 0.7, drsnost: 0.45 }, m = new Matrix4(), m2 = new Matrix4();
	const krivka = (body, napnuti) => new CatmullRomCurve3(body.map((q) => new Vector3(...q)), false, 'catmullrom', napnuti);

	// ── 1 stator: prstenec, podstavec a ložisko hřídele ──
	const ocel = n.material('stator', '#aab4bd', zelezo), tmava = n.material('stator', '#66727d', { kov: 0.5, drsnost: 0.6 });
	n.rotacni('stator', [[-L, R_PRSTENEC], [-L, R_VNEJSI], [L, R_VNEJSI], [L, R_PRSTENEC]], ocel, { rez: true, dilku: 96 });
	for (const [w, h, d, x, y] of [[3.7, 0.2, 3.0, 0.65, -2.95], [1.8, 0.36, 1.5, 0, -2.68], [0.4, 2.6, 0.5, 1.95, -1.6]]) n.pridej('stator', new BoxGeometry(w, h, d).translate(x, y, 0), tmava);
	n.rotacni('stator', [[1.6, 0.17], [1.6, 0.42], [2.3, 0.42], [2.3, 0.17]], tmava, { dilku: 40 });

	// ── 2 až 4 cívky: jádro s nástavcem, vinutí, dva vývody se svorkami ──
	const tvarJadra = () => {
		const s = new Shape(), kraj = 0.72, bod = (r, u) => [r * Math.sin(u), r * Math.cos(u)];
		s.moveTo(...bod(R_VNITRNI, -kraj));
		for (let i = 1; i <= 16; i++) s.lineTo(...bod(R_VNITRNI, -kraj + (2 * kraj * i) / 16));
		for (const q of [bod(1.2, kraj), [JADRO, 1.33], [JADRO, 2.16], [0, R_PRSTENEC - 0.005], [-JADRO, 2.16], [-JADRO, 1.33], bod(1.2, -kraj)]) s.lineTo(...q);
		return new ExtrudeGeometry(s, { depth: 2 * L, bevelEnabled: false }).translate(0, 0, -L);
	};
	const barvy = ['#f08c4a', '#b197fc', '#69b87a'], soustavy = mista.map(soustava);
	mista.forEach((_, i) => {
		const id = ID[i], S = soustavy[i], drat = n.material(id, barvy[i], { kov: 0.35, drsnost: 0.4 }), svorka = n.material(id, '#d8b24a', { kov: 0.9, drsnost: 0.3 });
		n.pridej(id, tvarJadra().applyMatrix4(S), n.material(id, '#8d979f', zelezo));
		for (const v of [0.06, 0.16]) { // dvě vrstvy po osmi závitech
			const g = new InstancedMesh(geometrie(zavit(JADRO + v, L + v, 0.1 + v, 0.052)), drat, 8);
			for (let k = 0; k < 8; k++) g.setMatrixAt(k, m.copy(S).multiply(m2.makeTranslation(0, 1.4 + k * 0.1, 0)));
			n.pridej(id, g);
		}
		for (const [s, r0] of [[-1, 1.4], [1, 2.1]]) {
			const c = krivka([[0.3 * s, r0, L + 0.2], [0.3 * s, r0 + 0.12, L + 0.27], [0.3 * s, 2.55, L + 0.24], [0.3 * s, 2.72, L + 0.1], [0.3 * s, 2.72, 0.75]], 0.2);
			n.pridej(id, new TubeGeometry(c, 24, 0.04, 8).applyMatrix4(S), drat);
			n.pridej(id, new CylinderGeometry(0.1, 0.1, 0.24, 16).translate(0.3 * s, 2.75, 0.7).applyMatrix4(S), svorka);
		}
	});

	// ── 5 rotor: válcový magnet na hřídeli; úhel 0 = pól N míří na cívku 1 ──
	const rotor = n.skupina('rotor'), vr = { v: rotor };
	const magnet = [[-L, 0.15], [-L, 0.94], [-L + 0.06, 1], [L - 0.06, 1], [L, 0.94], [L, 0.15]];
	n.rotacni('rotor', magnet, n.material('rotor', '#ee6b6b', { kov: 0.25, drsnost: 0.45 }), { ...vr, od: -PI / 2, do: PI / 2, cela: false });
	n.rotacni('rotor', magnet, n.material('rotor', '#5aaee8', { kov: 0.25, drsnost: 0.45 }), { ...vr, od: PI / 2, do: 1.5 * PI, cela: false });
	n.rotacni('rotor', [[-1.4, 0], [-1.4, 0.13], [-1.37, 0.15], [2.75, 0.15], [2.75, 0]], n.material('rotor', '#c5cbd1', { kov: 1, drsnost: 0.25 }), { ...vr, dilku: 32 });
	const bila = n.material('rotor', '#ffffff', { kov: 0, drsnost: 0.6 });
	// písmena jako trubky na čele magnetu, čitelná zepředu
	const pismeno = (body, stred, otoc, napnuti) => n.pridej('rotor', new TubeGeometry(krivka(body.map(([a, b]) => [-L - 0.005, stred + otoc * b, otoc * a]), napnuti), 60, 0.042, 6), bila, vr);
	pismeno([[-0.15, -0.22], [-0.15, 0.22], [0.15, -0.22], [0.15, 0.22]], 0.56, 1, 0.001);
	pismeno([[0.15, 0.15], [0.05, 0.22], [-0.08, 0.21], [-0.15, 0.11], [-0.08, 0.02], [0.08, -0.03], [0.15, -0.12], [0.08, -0.21], [-0.05, -0.22], [-0.15, -0.15]], -0.56, -1, 0.5);

	// ── 6 klika ──
	const klika = n.skupina('klika'), vk = { v: klika }, zluta = n.material('klika', '#e9c46a', { kov: 0.4, drsnost: 0.45 });
	n.rotacni('klika', [[2.4, 0.155], [2.4, 0.3], [2.8, 0.3], [2.8, 0.155]], zluta, { ...vk, dilku: 32 });
	n.pridej('klika', new BoxGeometry(0.2, 1.35, 0.3).translate(2.6, 0.93, 0), zluta, vk);
	n.pridej('klika', new CylinderGeometry(0.18, 0.2, 1.06, 24).rotateZ(PI / 2).translate(3.21, 1.45, 0), n.material('klika', '#8a5a34', { kov: 0, drsnost: 0.6 }), vk);

	// ── šipky: pole v cívce (před jádrem) a proud ve vinutí ──
	const poleM = new MeshBasicMaterial({ color: '#0b7285' }), proudM = new MeshBasicMaterial({ color: '#ffe94a' });
	const KUZELU = 12, RADY = [1.5, 2.0], okruh = obdelnik(JADRO + 0.24, L + 0.24, 0.24), delky = [0];
	okruh.forEach((b, i) => { const c = okruh[(i + 1) % okruh.length]; delky.push(delky[i] + Math.hypot(c[0] - b[0], c[1] - b[1])); });
	const obvod = delky[okruh.length];
	const naOkruhu = (s) => { // místo a směr na obvodu závitu
		s = ((s % obvod) + obvod) % obvod;
		let i = 0; while (delky[i + 1] <= s) i++;
		const a = okruh[i], b = okruh[(i + 1) % okruh.length], d = delky[i + 1] - delky[i], k = (s - delky[i]) / d;
		return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, (b[0] - a[0]) / d, (b[1] - a[1]) / d];
	};
	const sipky = mista.map((_, i) => {
		const g = n.efekt(new Group()), telo = new Mesh(new CylinderGeometry(0.075, 0.075, 1, 12), poleM), hrot = new Mesh(new ConeGeometry(0.2, 0.36, 18), poleM);
		g.add(telo, hrot);
		g.applyMatrix4(soustavy[i].clone().multiply(new Matrix4().makeTranslation(0, 1.72, L + 0.55)));
		const proud = n.efekt(new InstancedMesh(new ConeGeometry(0.085, 0.26, 10), proudM, KUZELU * RADY.length));
		proud.frustumCulled = false;
		return { g, telo, hrot, proud };
	});
	const slozeno = (s) => s.rozlozeni < 0.02;
	mista.forEach((u, i) => n.popisek(civek > 1 ? `cívka ${i + 1}` : 'cívka', [-L - 0.05, 2.45 * Math.cos(u - 0.52), 2.45 * Math.sin(u - 0.52)], ['#b93c08', '#5f3dc4', '#237032'][i], slozeno));

	const smer = new Vector3(), bok = new Vector3(), ven = new Vector3(0, 1, 0), nahoru = new Vector3();
	/** otacky = ot/s, sila 0 až 1 (rozběh), nejvic = otáčky, při kterých jsou šipky proudu největší */
	const ukazSipky = (s, otacky, sila, nejvic = RYCHLE) => {
		const ukaz = slozeno(s) && s.proud;
		sipky.forEach(({ g, telo, hrot, proud }, i) => {
			// délka šipky = jak silné pole cívkou prochází
			const f = pole(s.uhel, i), d = 1.05 * Math.abs(f), z = Math.sign(f) || 1, h = Math.min(1, Math.abs(f) * 2);
			g.visible = ukaz && Math.abs(f) > 0.03;
			telo.scale.y = Math.max(0.001, d - 0.3 * h); telo.position.y = -z * 0.15 * h;
			hrot.scale.setScalar(Math.max(0.001, h)); hrot.position.y = z * (d / 2 - 0.18 * h); hrot.rotation.z = z > 0 ? 0 : PI;
			// šipky proudu: velikost podle napětí, posun podle prošlého náboje
			const u = (napeti(s.uhel, otacky, i) / (DILKU * nejvic)) * sila, v = Math.sign(u) || 1, k = Math.min(1.25, 1.5 * Math.sqrt(Math.abs(u)));
			proud.visible = ukaz && Math.abs(u) > 0.015;
			if (!proud.visible) return;
			for (let j = 0; j < KUZELU * RADY.length; j++) {
				const [a, b, da, db] = naOkruhu(((j % KUZELU) / KUZELU) * obvod + 0.35 * posunNaboje(s.uhel, i));
				smer.set(da * v, 0, db * v); bok.crossVectors(smer, ven);
				m2.makeBasis(bok.multiplyScalar(k), smer.multiplyScalar(k), nahoru.copy(ven).multiplyScalar(k)).setPosition(a, RADY[Math.floor(j / KUZELU)], b);
				proud.setMatrixAt(j, m.copy(soustavy[i]).multiply(m2));
			}
			proud.instanceMatrix.needsUpdate = true;
		});
	};
	return { rotor, klika, ukazSipky };
}

function postav(n) {
	const { rotor, klika, ukazSipky } = stavba(n);

	// ── voltmetr a graf ──
	let ukazka = false, krokMinule = -1, cyklyMinule = 0, minule = null, prvni = true;
	const graf = vytvorGraf((rychle) => { model.rychlost = rychle ? RYCHLE : POMALU; if (minule) graf.ukaz({ ...minule, otacky: model.rychlost }); });

	return function obnov(s) {
		if (prvni) { // bez pohybu skočí krok rovnou na konec svého úseku, tam platí jeho věta
			prvni = false;
			if (s.omezeny) model.kroky = popis.kroky.map((k) => (k.faze ? { ...k, faze: [k.faze[1], k.faze[1]] } : k));
		}
		rotor.rotation.x = klika.rotation.x = s.uhel;

		// zastavený krok je okamžik z chodu; ručně zastavený rotor stojí a napětí nemá
		if (s.krok !== krokMinule) {
			if (s.krok >= 0) { model.rychlost = s.krok === 4 ? RYCHLE : POMALU; ukazka = true; }
			krokMinule = s.krok;
		}
		if (s.bezi || s.vykon > 0) ukazka = false; else if (s.krok >= 0 && s.cykly !== cyklyMinule) ukazka = true;
		cyklyMinule = s.cykly;
		const rezim = ukazka ? 'ukazka' : s.vykon >= 1 ? 'chod' : s.vykon > 0 ? 'rozbeh' : 'stoji';
		minule = { uhel: s.uhel, cykly: s.cykly, vykon: s.vykon, otacky: model.rychlost, rezim, civka: s.vybrane.length === 1 ? Math.max(0, ID.indexOf(s.vybrane[0])) : 0, vsechny: s.krok === 5 };
		graf.ukaz(minule);

		ukazSipky(s, model.rychlost, rezim === 'stoji' ? 0 : rezim === 'rozbeh' ? s.vykon : 1);
	};
}

export const model = { ...popis, rychlost: POMALU, otacekNaCyklus: 1, postav };

/** Nastavení „graf“: jedna cívka a bod, který kreslí sinusoidu podle polohy rotoru. */
export const modelPro = (nastaveni) => (nastaveni === 'graf' ? nastavGraf(popisPro(nastaveni), stavba) : model);
