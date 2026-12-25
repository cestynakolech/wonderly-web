// Mléčná dráha: kreslení hvězd, záře a mléčného pásu, tři pohledy a klepnutí. Kde která hvězda je a jak jasná je obloha, počítá galaxie.js.
import {
	Group, Mesh, Points, Sprite, SpriteMaterial, BufferGeometry, BufferAttribute, PlaneGeometry, SphereGeometry, CylinderGeometry, ConeGeometry, TorusGeometry,
	ShaderMaterial, MeshBasicMaterial, DataTexture, CanvasTexture, AdditiveBlending, BackSide, DoubleSide, LinearFilter, RepeatWrapping, SRGBColorSpace, Color, Vector2, Vector3, Raycaster,
} from 'three';
import * as G from './galaxie.js';
import { popis } from './popis.js';

const { TAU, SLUNCE } = G, STUPEN = Math.PI / 180, PRECHOD = 0.85, OTACENI = 0.22; // s; radiánů za sekundu
const POZADI = '#070b1f', ORANZ = '#ff922b', AZ_SLUNCE = Math.atan2(SLUNCE[0], SLUNCE[2]) / STUPEN; // od Slunce se nejdřív díváme ke středu galaxie
const BARVY = ['#ffdf9a', '#c3d1ff', '#7f93e6'].map((b) => new Color().setStyle(b, '')); // příčka, ramena, zbytek disku (rovnou barvy obrazu)
const SVIT = new Color().setStyle('#ff9f3d', '');
const DRUHY = ['pricka', 'ramena', 'disk'];
// záběr = střed a polovina rozměrů kvádru; u Slunce je maličký, kamera je tedy uvnitř disku a otáčením se rozhlíží
const ZABER = { shora: { c: [0, 0, -0.25], h: [5.2, 0.2, 5.45] }, zboku: { c: [0.2, 0, 0], h: [5.5, 0.95, 3] }, odslunce: { c: SLUNCE, h: [0.02, 0.02, 0.02] } };
const POHLED = { shora: [0, 76], zboku: [0, 0], odslunce: [AZ_SLUNCE, 0], nahoru: [AZ_SLUNCE, -34] };
const ZOOM_OBLOHY = Math.tan(13 * STUPEN) / Math.tan(31 * STUPEN); // od Slunce širší zorné pole, 62° místo 26°
let R = null; // stav právě postaveného modelu

const hladce = (x) => x * x * (3 - 2 * x), mezi = (a, b, k) => a + (b - a) * k;

/** Záře galaxie v rovině disku: každý barevný kanál je jedna část (příčka, ramena, zbytek). */
function texturaZare() {
	const N = 320, d = new Uint8Array(N * N * 4), S = G.R * 1.04;
	for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = ((i + 0.5) / N) * 2 * S - S, z = S - ((j + 0.5) / N) * 2 * S, h = G.hustota(x, z), q = (j * N + i) * 4; for (let k = 0; k < 3; k++) d[q + k] = Math.min(255, 255 * Math.sqrt(h[k] / 1.5)); d[q + 3] = 255; }
	const t = new DataTexture(d, N, N); t.minFilter = t.magFilter = LinearFilter; t.needsUpdate = true; return t;
}
function texturaOblohy() {
	const { data, max, sirka, vyska } = G.obloha(), d = new Uint8Array(sirka * vyska * 4);
	for (let i = 0; i < sirka * vyska; i++) { d[i * 4] = 255 * Math.sqrt(data[i * 2] / max); d[i * 4 + 1] = 255 * Math.sqrt(data[i * 2 + 1] / max); d[i * 4 + 3] = 255; }
	const t = new DataTexture(d, sirka, vyska); t.minFilter = t.magFilter = LinearFilter; t.wrapS = RepeatWrapping; t.needsUpdate = true; return t;
}
/** Kulatá značka (Slunce, černá díra, kroužek kolem vybraného dílu); v obraze má pořád stejnou velikost. */
function znacka(kresli) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.translate(64, 64); kresli(x); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t; }
const kruh = (x, r, vypln, cara, sila) => { x.beginPath(); x.arc(0, 0, r, 0, TAU); if (vypln) { x.fillStyle = vypln; x.fill(); } if (cara) { x.strokeStyle = cara; x.lineWidth = sila; x.stroke(); } };

function postav(n) {
	const uklid = [], uloz = (x) => { uklid.push(x); return x; };
	const galaxie = n.efekt(new Group()), svet = galaxie.parent; galaxie.name = 'galaxie'; svet.background = new Color(POZADI);

	// ── hvězdy: jedno kreslení pro všechny ──
	const h = G.hvezdy(), g = uloz(new BufferGeometry()); g.setAttribute('position', new BufferAttribute(h.misto, 3)); g.setAttribute('druh', new BufferAttribute(h.druh, 1)); g.setAttribute('vel', new BufferAttribute(h.vel, 1));
	const u = { barva: { value: BARVY.map((b) => b.clone()) }, sila: { value: [1, 1, 1] }, bod: { value: new Vector2(1, 4) }, vyska: { value: 600 } };
	const hvezdy = new Points(g, uloz(new ShaderMaterial({
		uniforms: u, transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending,
		vertexShader: 'attribute float druh; attribute float vel; uniform vec3 barva[3]; uniform float sila[3]; uniform vec2 bod; uniform float vyska; varying vec3 vB;\nvoid main() { int k = int(druh + 0.5); vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; gl_PointSize = clamp(0.034 * vel * vyska * projectionMatrix[1][1] * 0.5 / max(0.02, -p.z), bod.x, bod.y); vB = mix(barva[k], vec3(1.0), 0.25) * sila[k] * (0.45 + 0.4 * vel); }',
		fragmentShader: 'varying vec3 vB;\nvoid main() { float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vB * smoothstep(1.0, 0.35, r), 1.0); }',
	}))); hvezdy.name = 'hvezdy'; hvezdy.frustumCulled = false; hvezdy.renderOrder = 2; galaxie.add(hvezdy);

	// ── záře v rovině disku ──
	const uZ = { mapa: { value: uloz(texturaZare()) }, barva: u.barva, sila: u.sila, kryti: { value: 1 } };
	const zare = new Mesh(uloz(new PlaneGeometry(G.R * 2.08, G.R * 2.08).rotateX(-TAU / 4)), uloz(new ShaderMaterial({
		uniforms: uZ, transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending, side: DoubleSide,
		vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
		fragmentShader: 'uniform sampler2D mapa; uniform vec3 barva[3]; uniform float sila[3]; uniform float kryti; varying vec2 v;\nvoid main() { vec3 h = texture2D(mapa, v).rgb; h *= h; gl_FragColor = vec4((barva[0] * h.r * sila[0] + barva[1] * h.g * sila[1] * 0.75 + barva[2] * h.b * sila[2] * 1.3) * kryti, 1.0); }',
	}))); zare.name = 'zare'; zare.renderOrder = 1; galaxie.add(zare);

	// ── obloha u Slunce: jas v každém směru je součet hvězd modelu podél pohledu ──
	const uO = { mapa: { value: null }, kryti: { value: 0 }, pas: { value: 1 }, vybPas: { value: 0 }, vybMimo: { value: 0 }, uSlunce: { value: G.SLUNCE_U + Math.PI }, mez: { value: G.OBLOHA.mez }, hrana: { value: G.PAS_MEZ } };
	const obloha = new Mesh(uloz(new SphereGeometry(60, 48, 32)), uloz(new ShaderMaterial({
		uniforms: uO, transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending, side: BackSide,
		vertexShader: 'varying vec3 s; void main() { s = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
		fragmentShader: `uniform sampler2D mapa; uniform float kryti, pas, vybPas, vybMimo, uSlunce, mez, hrana; varying vec3 s;
void main() { vec3 d = normalize(s); float b = asin(clamp(d.y, -1.0, 1.0)), l = (atan(-d.z, d.x) - uSlunce) / ${TAU.toFixed(8)};
	vec2 h = texture2D(mapa, vec2(l, clamp(b / mez * 0.5 + 0.5, 0.0, 1.0))).rg; h *= h;
	vec3 c = (mix(vec3(0.62, 0.70, 1.0), vec3(1.0, 0.66, 0.28), vybPas * 0.75) * pow(h.r, 0.7) * 1.25 + vec3(1.0, 0.82, 0.52) * pow(h.g, 0.8) * 1.1) * pas;
	c += (vec3(0.11, 0.055, 0.01) * smoothstep(hrana * 0.98, hrana * 1.02, abs(b)) + vec3(0.9, 0.5, 0.15) * smoothstep(0.006, 0.002, abs(abs(b) - hrana))) * vybMimo;
	gl_FragColor = vec4(c * kryti, 1.0); }`,
	}))); obloha.name = 'obloha'; obloha.position.set(...SLUNCE); obloha.renderOrder = 0; obloha.visible = false; galaxie.add(obloha);

	// ── značky ──
	const dejZnacku = (jmeno, misto, kresli) => { const t = uloz(znacka(kresli)), s = new Sprite(uloz(new SpriteMaterial({ map: t, depthTest: false, depthWrite: false, transparent: true, toneMapped: false }))); s.name = jmeno; s.position.set(...misto); s.renderOrder = 6; galaxie.add(s); return s; };
	const zSlunce = dejZnacku('slunce', SLUNCE, (x) => { const p = x.createRadialGradient(0, 0, 20, 0, 0, 62); p.addColorStop(0, 'rgba(255,212,59,.75)'); p.addColorStop(1, 'rgba(255,212,59,0)'); kruh(x, 62, p); kruh(x, 29, '#ffd43b', '#fff', 6); });
	const zDira = dejZnacku('dira', [0, 0, 0], (x) => { kruh(x, 40, '#000', ORANZ, 11); });
	const zSmer = dejZnacku('smer', [0, 0, 0], (x) => { x.setLineDash([26, 17]); kruh(x, 48, null, '#ffd8a8', 9); });
	const kSlunce = dejZnacku('kruh-slunce', SLUNCE, (x) => kruh(x, 56, null, ORANZ, 10)), kDira = dejZnacku('kruh-dira', [0, 0, 0], (x) => kruh(x, 56, null, ORANZ, 10));
	const obrys = dejZnacku('obrys-pricky', [0, 0, 0], (x) => kruh(x, 60, null, ORANZ, 5)); // z boku se tečky příčky kryjí a barva zaniká, proto obrys

	// ── šipky a hranice disku ──
	const cara = new Vector3(), osa = new Vector3(0, 1, 0);
	const sipka = (kam, a, b, barva, r, oba, prerusovana) => {
		const m = uloz(new MeshBasicMaterial({ color: barva, depthTest: false, transparent: true, toneMapped: false })), A = new Vector3(...a), B = new Vector3(...b), s = cara.copy(B).sub(A).clone(), l = s.length(); s.normalize();
		const dej = (geo, kde, smer) => { const o = new Mesh(uloz(geo), m); o.position.copy(A).addScaledVector(s, kde); o.quaternion.setFromUnitVectors(osa, smer); o.renderOrder = 5; kam.add(o); }, hrot = r * 9, od = oba ? hrot : 0, tyc = l - hrot - od, dilu = prerusovana ? Math.max(1, Math.round(tyc / 0.42)) : 1;
		for (let i = 0; i < dilu; i++) dej(new CylinderGeometry(r, r, (tyc / dilu) * (prerusovana ? 0.6 : 1), 8), od + (tyc * (i + 0.5)) / dilu, s);
		dej(new ConeGeometry(r * 3.6, hrot, 16), l - hrot / 2, s); if (oba) dej(new ConeGeometry(r * 3.6, hrot, 16), hrot / 2, s.clone().negate());
	};
	const skupina = (jmeno, kam = svet) => { const o = new Group(); o.name = jmeno; kam.add(o); return o; };
	const prumer = skupina('prumer'), tloustka = skupina('tloustka'), podel = skupina('podel');
	sipka(prumer, [-G.R, 0, -5.35], [G.R, 0, -5.35], '#a5d8ff', 0.03, true);
	for (const s of [-1, 1]) sipka(tloustka, [5.3, s * 0.85, 0], [5.3, s * G.TL, 0], '#a5d8ff', 0.028, false);
	for (const s of [-1, 1]) { const o = new Mesh(uloz(new CylinderGeometry(0.018, 0.018, 0.5, 8).rotateZ(TAU / 4)), prumer.children[0].material); o.position.set(5.3, s * G.TL, 0); o.renderOrder = 5; tloustka.add(o); }
	sipka(podel, [SLUNCE[0] - 0.3, 0, SLUNCE[2]], [-5.05, 0, SLUNCE[2]], '#ffd43b', 0.034, false, true); sipka(podel, [SLUNCE[0] + 0.3, 0, SLUNCE[2]], [5.05, 0, SLUNCE[2]], '#ffd43b', 0.034, false, true);
	const okraj = new Mesh(uloz(new TorusGeometry(G.R, 0.03, 8, 160).rotateX(TAU / 4)), uloz(new MeshBasicMaterial({ color: ORANZ, depthTest: false, transparent: true, toneMapped: false }))); okraj.name = 'okraj'; okraj.renderOrder = 4; galaxie.add(okraj);

	// ── stav pohledu ──
	const st = { pohled: 'shora', e: 1, fi: 0, fiOd: 0, od: ZABER.shora, c: [...ZABER.shora.c], h: [...ZABER.shora.h], nebe: 0, nebeOd: 0, pivot: 0, pivotOd: 0 };
	R = { st, galaxie, scena: null, stop: new AbortController(), uklid() { this.stop.abort(); uklid.forEach((x) => x.dispose()); } };
	/** Začátek přechodu: odkud se jede; natočení galaxie se cestou vrátí na nulu. */
	const zacni = R.zacni = () => {
		st.od = { c: [...st.c], h: [...st.h] }; st.fiOd = st.fi - TAU * Math.round(st.fi / TAU); st.nebeOd = st.nebe; st.pivotOd = st.pivot;
		st.e = n.omezeny || !R.scena ? 1 : 0; if (st.e === 1) st.fi = 0;
	};
	const pivot = new Vector3(), q = new Vector3(), w = new Vector3();
	/** Kolik jednotek scény má v místě p jeden bod obrazu. */
	const naBod = R.naBod = (p) => { const k = R.scena.kamera; k.getWorldDirection(w); return (2 * Math.abs(q.copy(p).sub(k.position).dot(w)) * Math.tan(13 * STUPEN)) / (k.zoom * (n.platno.clientHeight || 1)); };
	const vMiste = R.vMiste = (o, kam = new Vector3()) => o.getWorldPosition(kam);
	const predKamerou = (p) => { const k = R.scena.kamera; k.getWorldDirection(w); if (q.copy(p).sub(k.position).dot(w) <= 0.02) return false; q.copy(p).project(k); return Math.abs(q.x) < 0.98 && Math.abs(q.y) < 0.98; };

	// ── popisky: místo se počítá od značky o daný počet bodů obrazu ──
	const nahoru = new Vector3(), M = new Vector3();
	const popisek = (t, barva, kde, posun, kdy) => n.popisek(t, [0, 0, 0], barva, function (s) {
		if (!R?.scena || !kdy(s)) return false; const p = kde(M); if (!predKamerou(p)) return false;
		nahoru.set(0, 1, 0).applyQuaternion(R.scena.kamera.quaternion); this.misto.copy(p).addScaledVector(nahoru, posun * naBod(p)); return true;
	});
	const vyb = (s, id) => s.vybrane.includes(id), klid = () => st.e >= 1;
	popisek('Slunce', '#8a5a00', (m) => vMiste(zSlunce, m), -19, (s) => s.varianta !== 'odslunce' && klid() && !vyb(s, 'slunce'));
	popisek('Slunce', '#8a5a00', (m) => vMiste(zSlunce, m), -34, (s) => s.varianta !== 'odslunce' && klid() && vyb(s, 'slunce') && !(s.varianta === 'zboku' && s.krok === 4));
	popisek('Slunce a Země (my)', '#8a5a00', (m) => vMiste(zSlunce, m), -34, (s) => s.varianta === 'zboku' && klid() && s.krok === 4);
	popisek('Sagittarius A*', '#2b2a26', (m) => vMiste(zDira, m), 40, (s) => s.varianta !== 'odslunce' && klid() && vyb(s, 'dira'));
	popisek('střed galaxie', '#2b2a26', (m) => vMiste(zDira, m), 44, (s) => s.varianta === 'odslunce' && klid() && !vyb(s, 'dira') && !vyb(s, 'mimo'));
	const smer = (l, b) => (m) => { const u = G.SLUNCE_U + Math.PI + l * STUPEN, q = b * STUPEN; return galaxie.localToWorld(m.set(SLUNCE[0] + 20 * Math.cos(u) * Math.cos(q), 20 * Math.sin(q), SLUNCE[2] - 20 * Math.sin(u) * Math.cos(q))); };
	popisek('mléčný pás', '#2b2a26', smer(23, -10), -14, (s) => s.varianta === 'odslunce' && klid() && vyb(s, 'pas'));
	popisek('mimo pás', '#2b2a26', smer(0, 27), 0, (s) => s.varianta === 'odslunce' && klid() && vyb(s, 'mimo'));
	popisek('Sagittarius A*', '#2b2a26', (m) => vMiste(zDira, m), 44, (s) => s.varianta === 'odslunce' && klid() && vyb(s, 'dira'));
	popisek('asi 100 000 světelných let', '#1864ab', (m) => m.set(0, 0, -5.35), 4, (s) => prumer.visible && s.varianta === 'shora' && klid());
	popisek('asi 3 000 světelných let', '#1864ab', (m) => m.set(4.2, 0.85, 0), 26, (s) => tloustka.visible && s.varianta === 'zboku' && klid());
	popisek('díváme se podél disku', '#8a5a00', (m) => m.set(-2.9, 0, SLUNCE[2]), 44, (s) => podel.visible && klid());

	const cile = [0, 1, 2].map((i) => ({ barva: BARVY[i].clone(), sila: 1 }));
	return function obnov(s) {
		const v = s.krok >= 0 ? popis.kroky[s.krok].varianta : s.varianta, klic = s.krok >= 0 ? 'k' + s.krok : 'v' + v;
		if (klic !== st.klic && !(s.krok < 0 && v === st.pohled)) { // nový pohled: kamera přeletí, natočení se vrátí
			zacni();
			if (v !== st.pohled) R.scena?.vychozi(); // i když si žák předtím pohled natočil sám
			st.pohled = v;
		}
		st.klic = klic;
		const prelet = st.e < 1; if (prelet) st.e = Math.min(1, st.e + s.dt / PRECHOD);
		const e = hladce(st.e), od = st.od, cil = ZABER[st.pohled], uSlunce = st.pohled === 'odslunce' ? 1 : 0;
		for (let i = 0; i < 3; i++) { st.c[i] = mezi(od.c[i], cil.c[i], e); st.h[i] = od.h[i] * (cil.h[i] / od.h[i]) ** e; }
		if (prelet) st.fi = st.fiOd * (1 - e); else if (!s.omezeny || s.bezi) st.fi += s.dt * s.vykon * OTACENI;
		st.nebe = mezi(st.nebeOd, uSlunce, e ** 3); st.pivot = mezi(st.pivotOd, uSlunce, e);
		// galaxie se natáčí kolem svého středu, od Slunce kolem nás
		galaxie.rotation.y = st.fi; pivot.set(...SLUNCE).multiplyScalar(st.pivot); galaxie.position.copy(pivot).sub(q.copy(pivot).applyAxisAngle(osa, st.fi)); galaxie.updateMatrixWorld(true);

		// ── vybraný díl svítí oranžově, ostatní potemní, ale zůstanou vidět ──
		const vybrano = s.vybrane.length > 0, znak = vyb(s, 'slunce') || vyb(s, 'dira'), celyDisk = vyb(s, 'disk'), nebeV = st.pohled === 'odslunce', bokem = st.pohled === 'zboku';
		DRUHY.forEach((id, i) => { const c = cile[i], ja = !nebeV && (vyb(s, id) || (celyDisk && bokem)); c.barva.copy(BARVY[i]); c.sila = nebeV ? 1 : ja ? 1.35 : celyDisk ? 0.7 : vybrano ? (znak ? 0.5 : 0.3) : 1; if (ja) c.barva.lerp(SVIT, i === 2 ? 0.5 : 0.7); if (ja && i === 2 && s.varianta === 'shora') c.sila = 2.1; 
			if (bokem) { c.sila = ja ? 0.3 : c.sila * 0.42; if (ja) c.barva.copy(SVIT); } else if (nebeV) { c.sila = vyb(s, 'mimo') ? 0.6 : 0.75; if (vyb(s, 'pas')) c.barva.lerp(SVIT, 0.55); }
			u.barva.value[i].copy(c.barva); u.sila.value[i] = c.sila; });
		okraj.visible = celyDisk && s.varianta === 'shora' && !nebeV; prumer.visible = celyDisk && s.varianta === 'shora'; tloustka.visible = celyDisk && s.varianta === 'zboku'; podel.visible = s.varianta === 'zboku' && vyb(s, 'slunce') && Math.abs(st.fi) < 0.02;
		uO.kryti.value = st.nebe; uO.vybPas.value = vyb(s, 'pas') ? 1 : 0; uO.vybMimo.value = vyb(s, 'mimo') ? 1 : 0; uO.pas.value = vyb(s, 'mimo') || vyb(s, 'dira') ? 0.45 : 1; uZ.kryti.value = 1 - st.nebe;
		zare.visible = st.nebe < 0.99; obloha.visible = st.nebe > 0.01; if (obloha.visible && !uO.mapa.value) uO.mapa.value = uloz(texturaOblohy());
		if (!R.scena) return false;

		// ── kamera: od Slunce širší záběr, + a − mění jeho šířku ──
		const { kamera, ovl, renderer } = R.scena, a = ovl.minDistance / 0.22, d = kamera.position.distanceTo(ovl.target), blizko = Math.abs(d - a) < 0.0102 ? 1 : a / d;
		const zoom = mezi(1, ZOOM_OBLOHY * Math.min(3.2, Math.max(0.75, blizko)), st.nebe);
		if (Math.abs(kamera.zoom - zoom) > 1e-4) { kamera.zoom = zoom; kamera.updateProjectionMatrix(); }
		kamera.updateMatrixWorld(); ovl.cursor.set(...st.c); ovl.rotateSpeed = nebeV ? -0.25 : 1; // u Slunce táhneme oblohu, ne galaxii
		const hustotaBodu = renderer.getPixelRatio(); u.vyska.value = n.platno.clientHeight * hustotaBodu; u.bod.value.set(1.35 * hustotaBodu, 3.4 * hustotaBodu);
		const velikost = (o, bodu) => o.scale.setScalar(bodu * naBod(vMiste(o, M))), mimoNebe = st.nebe < 0.5;
		zSlunce.visible = mimoNebe; kSlunce.visible = mimoNebe && vyb(s, 'slunce'); zDira.visible = mimoNebe; kDira.visible = vyb(s, 'dira'); zSmer.visible = !mimoNebe && !vyb(s, 'dira') && !vyb(s, 'mimo');
		velikost(zSlunce, vyb(s, 'slunce') ? 46 : 34); velikost(kSlunce, 52); velikost(zDira, vyb(s, 'dira') ? 30 : 20); velikost(kDira, mimoNebe ? 46 : 52); velikost(zSmer, 38);
		obrys.visible = bokem && vyb(s, 'pricka'); { const f = G.PRICKA_U + st.fi - Math.atan2(kamera.position.x - ovl.target.x, kamera.position.z - ovl.target.z); obrys.scale.set(2.3 * Math.hypot(G.PRICKA.a * Math.cos(f), G.PRICKA.b * Math.sin(f)), 2.6 * G.PRICKA.v, 1); }
		return st.e < 1;
	};
}

/** Klepnutí počítáme přímo z tvaru galaxie: hvězdy jsou drobné a do teček by se prst netrefil. */
function pripoj({ koren, scena }) {
	const platno = koren.querySelector('canvas'), { kamera, ovl } = scena, s = scena.stav, paprsek = new Raycaster(), bod = new Vector2(), o = new Vector3(), d = new Vector3(), p = new Vector3(), k = new Vector3(), M = new Vector3();
	R.scena = scena; ovl.enablePan = false;
	koren.querySelector('[data-akce=vychozi]').addEventListener('click', () => { if (!R) return; scena.chod(false); R.zacni(); scena.budik(); }, { signal: R.stop.signal }); // ↺ vrátí i natočení galaxie
	scena.dilNa = (x, y) => {
		const w = platno.clientWidth, h = platno.clientHeight; kamera.updateMatrixWorld();
		const odZnacky = (misto) => { R.galaxie.localToWorld(M.set(...misto)); kamera.getWorldDirection(k); if (p.copy(M).sub(kamera.position).dot(k) <= 0) return 999; M.project(kamera); return Math.hypot(((M.x + 1) / 2) * w - x, ((1 - M.y) / 2) * h - y); };
		const stred = odZnacky([0, 0, 0]);
		paprsek.setFromCamera(bod.set((x / w) * 2 - 1, 1 - (y / h) * 2), kamera);
		R.galaxie.worldToLocal(o.copy(paprsek.ray.origin)); d.copy(paprsek.ray.origin).add(paprsek.ray.direction); R.galaxie.worldToLocal(d).sub(o).normalize();
		if (s.varianta === 'odslunce') return stred < 24 ? 'dira' : Math.abs(Math.asin(d.y)) < G.PAS_MEZ ? 'pas' : 'mimo';
		const slunce = odZnacky(SLUNCE); if (slunce < 20 && slunce <= stred) return 'slunce'; if (stred < 14) return 'dira';
		if (Math.abs(d.y) > 0.16) { // rovina disku je natočená k nám
			const t = -o.y / d.y; if (t < 0) return null; const X = o.x + d.x * t, Z = o.z + d.z * t, [a, b] = G.vPricce(X, Z), r = G.kRameni(X, Z);
			if ((a / G.PRICKA.a) ** 2 + (b / (G.PRICKA.b * 1.15)) ** 2 < 1) return 'pricka';
			if (r.r > G.R * 1.03) return null;
			return s.varianta === 'shora' && r.r > G.R0 * 0.85 && r.r < G.R * 0.97 && r.d < G.sirkaRamene(r.r) * 1.7 ? 'ramena' : 'disk';
		}
		// disk je vidět z boku: rozhoduje výška nad rovinou v místě nejblíž středu
		const t = -(o.x * d.x + o.z * d.z) / (d.x * d.x + d.z * d.z), Y = Math.abs(o.y + d.y * t), sx = d.z / Math.hypot(d.x, d.z), sz = -d.x / Math.hypot(d.x, d.z), X = Math.abs((o.x + d.x * t) * sx + (o.z + d.z * t) * sz), bodu = R.naBod(p.set(0, 0, 0)), delka = Math.hypot(...[Math.cos(G.PRICKA_U) * sx - Math.sin(G.PRICKA_U) * sz].map((c) => c * G.PRICKA.a), G.PRICKA.b);
		if (X < delka * 0.85 && Y < Math.max(G.PRICKA.v, 14 * bodu)) return 'pricka';
		return X < G.R * 1.03 && Y < Math.max(G.TL, 14 * bodu) ? 'disk' : null;
	};
	const otoc = scena.otoc; scena.otoc = (a, v) => (s.varianta === 'odslunce' ? otoc(-a, -v) : otoc(a, v)); // šipka doprava = podívat se doprava
	scena.budik();
}

const kvadr = ({ c, h }) => [c.map((x, i) => x - h[i]), c.map((x, i) => x + h[i])];
export const model = {
	...popis, postav, pripoj, rychlost: 0.4,
	zaber: () => kvadr(R?.st ?? ZABER.shora),
	get pohled() { const s = R?.scena?.stav, p = POHLED[s?.krok === 6 ? 'nahoru' : s?.varianta ?? 'shora']; return { slozeny: p, rozlozeny: p }; },
	uklid() { R?.uklid(); R = null; },
	get rizeni() { return R; }, // pro zkoušky
};
