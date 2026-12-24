// Společné jádro 3D strojů: scéna, kamera, rozložení, řez, chod, výběr dílu a kroky.
// O konkrétním stroji nic neví, vše dostává v objektu `model` (viz NAVOD-DALSI-MODEL.md, nepovinná pole ZMENY.md).
import {
	WebGLRenderer, Scene, PerspectiveCamera, PMREMGenerator, Group, Mesh, InstancedMesh, BufferGeometry, Float32BufferAttribute,
	MeshStandardMaterial, DoubleSide, DirectionalLight, HemisphereLight, Vector2, Vector3, Box3, Raycaster, ShapeUtils, Color, Matrix4, NeutralToneMapping, TOUCH,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { rotacni, TAU } from './tvary.js';

const STUPEN = Math.PI / 180;
const REZ_BARVA = '#b2503a';
const SVIT = new Color('#ff7a00'), SEDA = new Color('#ccd2d8');

export function geometrie(d) {
	if (d.isBufferGeometry) return d;
	const g = new BufferGeometry();
	g.setAttribute('position', new Float32BufferAttribute(d.pos, 3));
	g.setIndex(d.idx);
	if (d.nor) g.setAttribute('normal', new Float32BufferAttribute(d.nor, 3)); else g.computeVertexNormals();
	return g;
}

/** Rovná plocha profilu [x, r] pod daným úhlem = místo, kde je díl rozříznutý. */
function celo(profil, uhel) {
	const b = profil.map(([x, r]) => new Vector2(x, r)), c = Math.cos(uhel), s = Math.sin(uhel);
	const g = new BufferGeometry();
	g.setAttribute('position', new Float32BufferAttribute(b.flatMap((p) => [p.x, p.y * c, p.y * s]), 3));
	g.setIndex(ShapeUtils.triangulateShape(b, []).flat());
	g.computeVertexNormals();
	return g;
}

export function vytvorScenu(platno, model, { omezeny = false, naZmenu = () => {} } = {}) {
	const renderer = new WebGLRenderer({ canvas: platno, antialias: true, alpha: true });
	renderer.toneMapping = NeutralToneMapping;
	const scena = new Scene(), kamera = new PerspectiveCamera(26, 1, 0.1, 300);
	const prostredi = () => { // odrazy se počítají na grafické kartě: po její ztrátě a obnově znovu, jinak model ztmavne
		const pmrem = new PMREMGenerator(renderer);
		scena.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
		pmrem.dispose();
	};
	prostredi();
	scena.environmentIntensity = 0.75;
	const slunce = new DirectionalLight('#ffffff', 1.9);
	slunce.position.set(-4, 8, 7);
	scena.add(slunce, new HemisphereLight('#ffffff', '#b9a98c', 0.7));

	// ── stavba modelu ──────────────────────────────────────────────────────
	const dily = new Map(), jednotky = [], kTuknuti = [], predniMeshe = [], popisky = [];
	const jednotka = (skupina, dil, posun) => { const j = { skupina, dil, posun, box: new Box3() }; skupina.userData.jednotka = j; jednotky.push(j); return j; };
	for (const d of model.dily) {
		const skupina = new Group();
		scena.add(skupina);
		dily.set(d.id, { ...d, skupina, materialy: [] });
		jednotka(skupina, d.id, d.rozlozeni);
	}
	const dej = (id) => { const d = dily.get(id); if (!d) throw new Error('Neznámý díl: ' + id); return d; };

	const n = {
		platno, omezeny,
		/** Model si změnil něco svého (posuvník, přepínač): překreslit obraz. */
		prekresli() { budik(); },
		/** Totéž a navíc přepsat kartu a tlačítka. */
		zmena() { platno.dispatchEvent(new CustomEvent('m3-zmena', { bubbles: true })); budik(); },
		rozjed() { api.chod(true); },
		zrusKrok() { s.krok = -1; s.vybrane = []; usek = null; vzhled(); },
		/** Skupina uvnitř dílu, kterou model hýbe (otáčení, píst…); s `rozlozeni` se při rozložení posune ještě zvlášť. */
		skupina(id, { rozlozeni, v } = {}) {
			const g = new Group();
			(v ?? dej(id).skupina).add(g);
			if (rozlozeni) { const obal = new Group(); g.parent.add(obal); obal.add(g); jednotka(obal, id, rozlozeni); }
			return g;
		},
		material(id, barva, { kov = 0.5, drsnost = 0.5, oboustranny = false } = {}) {
			const m = new MeshStandardMaterial({ color: barva, metalness: kov, roughness: drsnost, ...(oboustranny && { side: DoubleSide }) });
			m.userData.barva = m.color.clone();
			dej(id).materialy.push(m);
			return m;
		},
		/** Přidá tvar: {pos, nor, idx}, BufferGeometry, nebo hotový Mesh. predni: true = v řezu zmizí. */
		pridej(id, tvar, material, { v, predni = false } = {}) {
			const m = tvar.isObject3D ? tvar : new Mesh(geometrie(tvar), material);
			m.userData.dil = id;
			(v ?? dej(id).skupina).add(m);
			kTuknuti.push(m);
			if (predni) predniMeshe.push(m);
			return m;
		},
		/** Rotační těleso z profilu [x, r]. rez: true = přední půlka (k divákovi) v řezu zmizí a plochy řezu jsou barevné. */
		rotacni(id, profil, material, { v, od = 0, do: k = TAU, dilku = 72, rez = false, predni = false, cela = true } = {}) {
			const kus = (a, b, p) => {
				n.pridej(id, rotacni(profil, a, b, dilku), material, { v, predni: p });
				if (cela && b - a < TAU - 1e-6) {
					const d = dej(id);
					d.rezMat ??= n.material(id, REZ_BARVA, { kov: 0, drsnost: 0.75, oboustranny: true });
					for (const u of [a, b]) n.pridej(id, celo(profil, u), d.rezMat, { v, predni: p });
				}
			};
			if (rez) { kus(Math.PI, TAU, false); kus(0, Math.PI, true); } else kus(od, k, predni);
		},
		/** Neviditelný plný tvar, aby šlo klepnout i do mezer (třeba mezi lopatky). */
		tukaci(id, tvar, { v, predni } = {}) {
			const m = n.pridej(id, Array.isArray(tvar) ? rotacni(tvar, 0, TAU, 24) : tvar, n.neviditelny ??= new MeshStandardMaterial(), { v, predni });
			m.visible = false;
			m.userData.neviditelny = true;
		},
		/** Efekt (plamen, šipky, světlo): nejde vybrat a nepočítá se do záběru. */
		efekt(o) { scena.add(o); return o; },
		/** Popisek v obraze, viditelný, když kdy(stav) platí. */
		popisek(text, misto, barva, kdy) { popisky.push({ text, misto: new Vector3(...misto), barva, kdy }); },
	};
	const obnovModel = model.postav(n);

	// ── stav ────────────────────────────────────────────────────────────────
	const naCyklus = model.otacekNaCyklus ?? 1;
	const s = {
		varianta: model.vychoziVarianta ?? model.varianty?.[0].id ?? null, rychlost: (model.rychlosti?.find((r) => r.vychozi) ?? model.rychlosti?.[0])?.nasobek ?? 1,
		rozlozeni: 0, rozlozeniCil: 0, rez: !!model.rezNaZacatku, bezi: false, proud: !!model.proud, vykon: 0,
		cykly: 0, faze: 0, uhel: 0, cas: 0, dt: 0, krok: -1, vybrane: [], omezeny,
	};
	// varianta stroje: díl s polem `varianty` je vidět jen v nich; `dily` a `kroky` varianty přepisují texty (model se tím nemění)
	const videt = (d) => !d.varianty || d.varianty.includes(s.varianta);
	const prepis = () => model.varianty?.find((v) => v.id === s.varianta);
	const dil = (d) => ({ ...d, ...prepis()?.dily?.[d.id] });
	const krok = (i) => model.kroky[i] && { ...model.kroky[i], ...prepis()?.kroky?.[i] };
	let usek = null; // přehrávaný úsek cyklu { cil, rychlost } u kroků s fází
	const dopocitej = () => { s.faze = ((s.cykly % 1) + 1) % 1; s.uhel = s.cykly * naCyklus * TAU; };

	// ── rozměry: každá jednotka přes celý cyklus pohybu ─────────────────────
	const bod = new Vector3(), mat = new Matrix4();
	for (let f = 0; f < 8; f++) {
		s.cykly = f / 8; dopocitej(); obnovModel(s); scena.updateMatrixWorld(true);
		for (const m of kTuknuti) {
			if (m.userData.neviditelny) continue;
			let p = m; while (!p.userData.jednotka) p = p.parent;
			const j = p.userData.jednotka;
			if (m.isInstancedMesh) { m.computeBoundingBox(); j.box.union(m.boundingBox.clone().applyMatrix4(m.matrixWorld)); continue; }
			const a = m.geometry.attributes.position;
			for (let i = 0; i < a.count; i++) j.box.expandByPoint(bod.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld));
		}
	}
	s.cykly = 0; dopocitej();
	const posunJednotky = (j, t) => { // posun dílu + vlastní posun skupiny uvnitř dílu
		const p = new Vector3(...j.posun);
		if (j.skupina.parent !== scena) p.add(new Vector3(...dej(j.dil).rozlozeni));
		return p.multiplyScalar(t);
	};
	const boxDilu = (id, t) => jednotky.filter((j) => j.dil === id && !j.box.isEmpty()).reduce((b, j) => b.union(j.box.clone().translate(posunJednotky(j, t))), new Box3());

	// ── kamera ──────────────────────────────────────────────────────────────
	const ovl = new OrbitControls(kamera, platno);
	// dotyk: jeden prst do stran otáčí, svisle posouvá stránku; dva prsty naklánějí a přibližují
	platno.style.touchAction = 'pan-y'; // OrbitControls si samo nastaví none, proto až za ním
	ovl.touches.TWO = TOUCH.DOLLY_ROTATE;
	const dotyk = (e) => {
		const prstu = e.targetTouches.length;
		if (prstu > 1 && e.cancelable) e.preventDefault(); // dva prsty stránku neposouvají
		if (e.type === 'touchmove') return;
		// jeden prst nenaklání: jinak by se model překlápěl při každém projetí stránky
		if (ovl.minPolarAngle === ovl.maxPolarAngle) ovl._sphericalDelta.phi = 0; // zahodit náklon nasbíraný při zámku (three 0.188.0)
		[ovl.minPolarAngle, ovl.maxPolarAngle] = prstu === 1 ? [ovl.getPolarAngle(), ovl.getPolarAngle()] : [0.15, Math.PI - 0.15];
	};
	for (const t of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) platno.addEventListener(t, dotyk, { passive: false });
	ovl.enableDamping = !omezeny; ovl.dampingFactor = 0.12;
	ovl.zoomToCursor = true;
	ovl.minPolarAngle = 0.15; ovl.maxPolarAngle = Math.PI - 0.15;
	let sleduj = true, okamzite = true, spinave = true, rucne = false; // rucne = pohled si natočil žák
	ovl.addEventListener('start', () => { sleduj = false; rucne = true; });
	ovl.addEventListener('change', () => { spinave = true; });
	const smer = new Vector3(), vpravo = new Vector3(), nahoru = new Vector3();
	const boxModelu = () => { const [a, b] = model.zaber(); return new Box3(new Vector3(...a), new Vector3(...b)); }; // model si záběr určuje sám
	let klicZaberu = '';
	function zaber(t) {
		const e = t * t * (3 - 2 * t), [a, b] = [(s.rez && model.pohled.rez) || model.pohled.slozeny, model.pohled.rozlozeny];
		const az = (a[0] + (b[0] - a[0]) * e) * STUPEN, vy = (a[1] + (b[1] - a[1]) * e) * STUPEN;
		smer.set(Math.sin(az) * Math.cos(vy), Math.sin(vy), Math.cos(az) * Math.cos(vy));
		vpravo.set(Math.cos(az), 0, -Math.sin(az)); nahoru.crossVectors(smer, vpravo);
		const boxy = model.zaber ? [boxModelu()] : model.dily.filter(videt).map((d) => boxDilu(d.id, t));
		const navic = t < 0.02 && krok(s.krok)?.zaber;
		if (navic) boxy.push(new Box3(new Vector3(...navic[0]), new Vector3(...navic[1])));
		const cil = boxy.reduce((x, y) => x.union(y), new Box3()).getCenter(new Vector3());
		// při rozložení zůstane nahoře i dole místo na jmenovky
		const tv = Math.tan((kamera.fov * STUPEN) / 2) * (1 - Math.min(0.4, (2 * 40 * t) / vyska)), th = Math.tan((kamera.fov * STUPEN) / 2) * kamera.aspect;
		// skutečné obrysy v obraze; střed se dorovná, aby byl stroj uprostřed i v perspektivě
		let d = 0;
		for (let kolo = 0; kolo < 4; kolo++) {
			let x0 = 9, x1 = -9, y0 = 9, y1 = -9; d = 0;
			const body = boxy.flatMap((q) => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => new Vector3(i & 1 ? q.max.x : q.min.x, i & 2 ? q.max.y : q.min.y, i & 4 ? q.max.z : q.min.z).sub(cil)));
			for (const p of body) d = Math.max(d, Math.abs(p.dot(vpravo)) / th + p.dot(smer), Math.abs(p.dot(nahoru)) / tv + p.dot(smer));
			for (const p of body) { const h = d - p.dot(smer), x = p.dot(vpravo) / h / th, y = p.dot(nahoru) / h / tv; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
			cil.addScaledVector(vpravo, ((x0 + x1) / 2) * d * th).addScaledVector(nahoru, ((y0 + y1) / 2) * d * tv);
		}
		return { cil, vzdalenost: d * (1.05 + 0.03 * t), smer: smer.clone() };
	}
	function meze() {
		const a = zaber(0).vzdalenost, b = zaber(1).vzdalenost;
		ovl.minDistance = a * 0.22; ovl.maxDistance = Math.max(a, b) * 1.7;
		const vse = model.zaber ? boxModelu() : model.dily.filter(videt).reduce((x, d) => x.union(boxDilu(d.id, 1)), new Box3());
		ovl.maxTargetRadius = vse.getSize(new Vector3()).length() / 2;
	}

	// ── zvýraznění a zprůhlednění ───────────────────────────────────────────
	const vPozadi = new Set();
	function vzhled() {
		vPozadi.clear();
		if (s.rozlozeni < 0.5) {
			const k = krok(s.krok);
			if (k?.odkryj) k.odkryj.forEach((x) => vPozadi.add(x));
			else for (const id of s.vybrane) ((s.rez ? dej(id).odkryjVRezu : dej(id).odkryj) ?? []).forEach((x) => vPozadi.add(x));
			s.vybrane.forEach((x) => vPozadi.delete(x));
		}
		for (const [id, d] of dily) {
			d.skupina.visible = videt(d);
			const duch = vPozadi.has(id), vyb = s.vybrane.includes(id);
			for (const m of d.materialy) {
				if (m.transparent !== duch) { m.transparent = duch; m.depthWrite = !duch; m.needsUpdate = true; }
				m.opacity = duch ? 0.13 : 1;
				m.emissive.copy(SVIT); m.emissiveIntensity = vyb ? 0.2 : 0;
				m.color.copy(m.userData.barva); // vybraný díl svítí, ostatní zešednou
				if (s.vybrane.length && !vyb) m.color.lerp(SEDA, 0.62);
			}
		}
		for (const m of predniMeshe) m.visible = !s.rez && !m.userData.neviditelny;
		spinave = true;
	}

	// ── popisky (HTML nad plátnem) ──────────────────────────────────────────
	const vrstva = document.createElement('div');
	vrstva.className = 'm3-popisky'; vrstva.setAttribute('aria-hidden', 'true');
	platno.after(vrstva);
	const stitek = (html, trida) => { const e = document.createElement('span'); e.className = trida; e.innerHTML = html; vrstva.append(e); return e; };
	const jmenovky = model.dily.map((d, i) => ({ d, el: stitek(`<b>${i + 1}</b><i>${d.nazev}</i>`, 'm3-jmeno') }));
	for (const p of popisky) { p.el = stitek(p.text, 'm3-sila'); p.el.style.color = p.barva; }
	let sirka = 1, vyska = 1;
	const naPlatno = (v) => { v.project(kamera); return [((v.x + 1) / 2) * sirka, ((1 - v.y) / 2) * vyska]; };
	function umisti() {
		const vidno = s.rozlozeni > 0.96;
		const hotove = [];
		for (const { d, el } of jmenovky) {
			el.hidden = !vidno || !videt(d);
			if (el.hidden) continue;
			const b = boxDilu(d.id, s.rozlozeni), dole = d.stitek === 'dole';
			b.getCenter(bod); bod.y = dole ? b.min.y : b.max.y;
			if (d.stitekPosun) bod.add(new Vector3(...d.stitekPosun));
			const [px, py] = naPlatno(bod), w = el.offsetWidth / 2 + 3, h = el.offsetHeight + 3;
			const x = Math.min(sirka - w, Math.max(w, px));
			let y = Math.min(vyska - h, Math.max(3, dole ? py + 5 : py - h - 2));
			// když by se jmenovky kryly, další ustoupí dál od stroje
			for (let k = 0; k < 6; k++) { const q = hotove.find((o) => Math.abs(o.x - x) < o.w + w && Math.abs(o.y - y) < h); if (!q) break; y = q.y + (dole ? h : -h); }
			hotove.push({ x, y, w });
			el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translateX(-50%)`;
			el.classList.toggle('m3-vybrany', s.vybrane.includes(d.id));
		}
		for (const p of popisky) {
			p.el.hidden = !p.kdy(s);
			if (p.el.hidden) continue;
			const [x, y] = naPlatno(bod.copy(p.misto)), w = p.el.offsetWidth / 2 + 3;
			p.el.style.transform = `translate(${Math.min(sirka - w, Math.max(w, x)).toFixed(1)}px, ${Math.min(vyska - p.el.offsetHeight - 2, y - 8).toFixed(1)}px) translateX(-50%)`;
		}
	}

	// ── smyčka: kreslí jen tehdy, když se něco mění ─────────────────────────
	let id = 0, posledni = 0, viditelne = true, pomerMax = Math.min(window.devicePixelRatio || 1, 2), pomer = pomerMax, pomale = 0, zrusena = false;
	const mereni = { snimku: 0, ms: 0 };
	function snimek(ted) {
		id = 0;
		const skutecne = posledni ? ted - posledni : 16, dt = Math.min(skutecne, 100) / 1000;
		posledni = ted;
		mereni.snimku++; mereni.ms += skutecne;
		let dal = false;

		if (s.rozlozeni !== s.rozlozeniCil) {
			const r = s.rozlozeniCil - s.rozlozeni, predtim = s.rozlozeni;
			s.rozlozeni = omezeny || Math.abs(r) < 0.002 ? s.rozlozeniCil : s.rozlozeni + r * (1 - Math.exp(-dt * 9));
			if ((predtim < 0.5) !== (s.rozlozeni < 0.5)) vzhled();
			spinave = dal = true;
		}
		if (usek) { // krok svázaný s polohou stroje: dojeď na začátek doby, pak ji pomalu přehraj
			const c = usek.casti[0], r = c.cil - s.cykly, k = dt * c.rychlost;
			if (r <= k) { s.cykly = c.cil; usek.casti.shift(); if (!usek.casti.length) usek = null; } else s.cykly += k;
			s.cas += dt; spinave = dal = true;
		} else {
			const cil = s.bezi ? 1 : 0;
			if (s.vykon !== cil) {
				s.vykon = cil > s.vykon ? Math.min(1, s.vykon + dt / 1.2) : Math.max(0, s.vykon - dt / 1.6);
				spinave = true; // i snímek, ve kterém se stroj právě zastavil
			}
			if (s.vykon > 0) { s.cykly += (dt * s.vykon * model.rychlost * s.rychlost) / naCyklus; s.cas += dt * s.vykon; spinave = dal = true; }
		}
		dopocitej();
		s.dt = dt; // skutečný čas snímku pro model s vlastní dynamikou

		if (sleduj) {
			const z = zaber(s.rozlozeni), k = omezeny || okamzite ? 1 : 1 - Math.exp(-dt * 8);
			const smerTed = kamera.position.clone().sub(ovl.target), dTed = smerTed.length() || 1;
			smerTed.normalize().lerp(z.smer, k).normalize();
			// při oddalování jde vzdálenost hned za díly, aby nic nevyjelo ze záběru
			const d = z.vzdalenost > dTed && s.rozlozeni !== s.rozlozeniCil ? z.vzdalenost : dTed + (z.vzdalenost - dTed) * k;
			ovl.target.lerp(z.cil, k);
			kamera.position.copy(ovl.target).addScaledVector(smerTed, d);
			if (ovl.target.distanceTo(z.cil) > 0.004 || Math.abs(d - z.vzdalenost) > 0.01 || smerTed.distanceTo(z.smer) > 0.001) dal = true;
			else sleduj = s.rozlozeni !== s.rozlozeniCil;
			okamzite = false; spinave = true;
		}
		if (ovl.update()) dal = true;

		if (spinave) {
			spinave = false;
			for (const j of jednotky) j.skupina.position.set(...j.posun).multiplyScalar(s.rozlozeni);
			const pokracuj = obnovModel(s) === true; // model vrátil true = sám se ještě hýbe
			if (model.zaber && model.zaber().join() !== klicZaberu) { klicZaberu = model.zaber().join(); meze(); if (!rucne) sleduj = true; dal = true; }
			renderer.render(scena, kamera);
			umisti();
			naZmenu(s, krokPodleFaze());
			if (pokracuj) spinave = dal = true;
		}
		// slabší počítač: raději méně bodů než trhaný pohyb
		if (dal && skutecne < 400) {
			pomale = skutecne > 34 ? pomale + 1 : Math.max(0, pomale - 0.5);
			if (pomale > 24 && pomer > 0.75) { pomale = 0; pomer = Math.max(0.75, pomer * 0.75); velikost(); }
		}
		if (dal || spinave) dalsi(); else posledni = 0;
	}
	const dalsi = () => { if (!id && viditelne && !zrusena) id = requestAnimationFrame(snimek); };
	const budik = () => { spinave = true; dalsi(); };
	ovl.addEventListener('change', dalsi);
	ovl.addEventListener('start', dalsi);

	const krokPodleFaze = () => model.kroky.findIndex((k) => k.faze && (k.varianta ?? s.varianta) === s.varianta && s.faze >= k.faze[0] && s.faze < k.faze[1]);

	function velikost() {
		const w = platno.clientWidth, h = platno.clientHeight;
		if (!w || !h) return;
		if (w !== sirka || h !== vyska) { sleduj = true; okamzite = true; }
		sirka = w; vyska = h;
		renderer.setPixelRatio(pomer); renderer.setSize(w, h, false);
		kamera.aspect = w / h; kamera.updateProjectionMatrix();
		meze(); budik();
	}
	const pozorVelikost = new ResizeObserver(velikost);
	pozorVelikost.observe(platno);
	const pozorVidet = new IntersectionObserver((z) => { viditelne = z[z.length - 1].isIntersecting; posledni = 0; if (viditelne) budik(); });
	pozorVidet.observe(platno);
	platno.addEventListener('webglcontextrestored', () => { prostredi(); budik(); });

	// ── klepnutí ────────────────────────────────────────────────────────────
	const paprsek = new Raycaster(), mys = new Vector2();
	// skryté tvary (i ty, které schoval model) klepnutí nechytají; pomocné plochy z `tukaci` ano
	const kresliSe = (o) => { for (; o; o = o.parent) if (!o.visible && !o.userData.neviditelny) return false; return true; };
	function dilNa(x, y) {
		const cile = kTuknuti.filter((m) => kresliSe(m) && !(s.rez && predniMeshe.includes(m)));
		// platí to, co je v tom místě opravdu vidět; pak pomocná plocha; nakonec těsné okolí prstu
		const zasah = (x1, y1, pomocne) => {
			mys.set((x1 / sirka) * 2 - 1, 1 - (y1 / vyska) * 2);
			paprsek.setFromCamera(mys, kamera);
			const z = paprsek.intersectObjects(cile, false).filter((q) => pomocne || !q.object.userData.neviditelny);
			return (z.find((q) => !vPozadi.has(q.object.userData.dil)) ?? z[0])?.object.userData.dil;
		};
		const presne = zasah(x, y, false) ?? zasah(x, y, true);
		if (presne) return presne;
		for (const [dx, dy] of [[0, -9], [9, 0], [0, 9], [-9, 0], [13, 13], [-13, 13], [13, -13], [-13, -13]]) { const d = zasah(x + dx, y + dy, true); if (d) return d; }
		return null;
	}

	function varianta(id) {
		if (id === s.varianta || !model.varianty?.some((v) => v.id === id)) return;
		if ((krok(s.krok)?.varianta ?? id) !== id) { s.krok = -1; s.vybrane = []; usek = null; } // krok patří jiné variantě, jeho díly přestanou svítit
		s.varianta = id;
		if (s.krok >= 0) s.vybrane = [...krok(s.krok).dily]; // krok trvá dál: svítí díly, o kterých mluví v nové variantě
		s.vybrane = s.vybrane.filter((x) => videt(dej(x)));
		for (const { d, el } of jmenovky) el.querySelector('i').textContent = dil(d).nazev;
		if (!rucne) sleduj = true;
		meze(); vzhled(); budik();
	}

	const api = {
		stav: s, model, dily, renderer, scena, kamera, ovl, mereni, dilNa, boxDilu, jednotky, budik,
		varianta, videt, dil, krokTed: krok,
		rychlost(r) { s.rychlost = r; budik(); },
		rozloz(t) { rucne = false; s.rozlozeniCil = Math.min(1, Math.max(0, t)); s.krok = -1; usek = null; sleduj = true; vzhled(); dalsi(); },
		rez(b) { s.rez = b; if (!rucne) sleduj = true; vzhled(); dalsi(); },
		chod(b) { usek = null; s.bezi = b; budik(); },
		proud(b) { s.proud = b; budik(); },
		vyber(idDilu) { s.vybrane = idDilu ? [idDilu] : []; if (s.krok >= 0) { s.krok = -1; } vzhled(); dalsi(); },
		krok(i) {
			if (model.kroky[i].varianta) varianta(model.kroky[i].varianta);
			const k = krok(i);
			s.krok = i; s.vybrane = [...k.dily]; s.rozlozeniCil = 0; s.rez = !model.bez?.includes('rez') && (k.rez ?? true); sleduj = true; rucne = false; usek = null;
			if (k.faze) {
				s.bezi = false; s.vykon = 0;
				let od = Math.floor(s.cykly) + k.faze[0]; if (od < s.cykly - 1e-6) od += 1;
				const delka = (k.stoj ?? k.faze[1]) - k.faze[0], konec = od + delka; // stoj = kde se uvnitř doby zastavit
				if (omezeny) s.cykly = k.stoj != null ? konec : (od + konec) / 2; // bez pohybu: rovnou na místo zastavení, jinak doprostřed doby
				else usek = { casti: [{ cil: od, rychlost: Math.max(0.5, (od - s.cykly) / 0.6) }, { cil: konec - 1e-4, rychlost: delka / (k.trvani ?? 2.4) }] };
			} else if (!omezeny) s.bezi = true;
			vzhled(); dalsi();
		},
		vychozi() { sleduj = true; rucne = false; budik(); },
		priblizit(k) {
			sleduj = false; rucne = true;
			const v = kamera.position.clone().sub(ovl.target);
			v.setLength(Math.min(ovl.maxDistance, Math.max(ovl.minDistance, v.length() * k)));
			kamera.position.copy(ovl.target).add(v); budik();
		},
		otoc(dAz, dVys) {
			sleduj = false; rucne = true;
			const v = kamera.position.clone().sub(ovl.target), r = v.length();
			const az = Math.atan2(v.x, v.z) + dAz * STUPEN, vy = Math.min(1.4, Math.max(-1.4, Math.asin(v.y / r) + dVys * STUPEN));
			kamera.position.copy(ovl.target).add(v.set(Math.sin(az) * Math.cos(vy), Math.sin(vy), Math.cos(az) * Math.cos(vy)).multiplyScalar(r)); budik();
		},
		zrus() { zrusena = true; cancelAnimationFrame(id); pozorVelikost.disconnect(); pozorVidet.disconnect(); ovl.dispose(); vrstva.remove(); renderer.dispose(); model.uklid?.(); },
	};
	vzhled();
	velikost();
	return api;
}
