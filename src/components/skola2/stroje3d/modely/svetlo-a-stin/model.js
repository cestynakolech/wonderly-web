// Lampa, předmět a stín: stavba 3D dílů a kreslení. Hranice stínu, polostínu i jas každého místa počítá svetlo.js.
import { Mesh, Group, BoxGeometry, CylinderGeometry, ConeGeometry, SphereGeometry, TorusGeometry, PlaneGeometry, BufferGeometry, Float32BufferAttribute, MeshBasicMaterial, MeshStandardMaterial, Vector2, Vector3, Color, DoubleSide } from 'three';
import * as S from './svetlo.js';
import { popis } from './popis.js';

const TAU = Math.PI * 2, SEDA = new Color('#ccd2d8'), OSA = new Vector3(0, 1, 0), DILKU = 96;
const PAPRSEK = { horni: '#e8590c', dolni: '#1864ab' };
const deje = { d: S.poloha(0), a: 0, plny: 0, polo: 0 }; // pro zkoušky

function postav(n) {
	const materialy = [], mat = (id, b, o) => { const m = n.material(id, b, o); materialy.push([id, m]); return m; };
	const barva = (id) => popis.dily.find((d) => d.id === id).barva, X = S.STINITKO;

	// ── plochy, na které dopadá světlo: jas každého bodu počítá grafická karta stejně jako svetlo.js ──
	const uSv = { value: new Vector2(deje.d, 0) };
	const naSvetle = (m) => {
		m.onBeforeCompile = (sh) => {
			sh.uniforms.uSv = uSv;
			sh.vertexShader = 'varying vec3 vSv;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n\tvSv = (modelMatrix * vec4(transformed, 1.0)).xyz;');
			sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + S.SHADER).replace('#include <color_fragment>', '#include <color_fragment>\n\tdiffuseColor.rgb *= mix(vec3(0.075, 0.09, 0.14), vec3(1.0), osvit(vSv));');
		};
		return m;
	};
	const papir = (id) => naSvetle(mat(id, '#fff8df', { kov: 0, drsnost: 1 }));

	// ── stůl: nejde vybrat, jen nese ostatní; padá na něj stín stojánku ──
	const deska = new Mesh(new BoxGeometry(S.DESKA.do - S.DESKA.od, 0.14, 2 * S.DESKA.bok), new MeshStandardMaterial({ color: '#8a6238', roughness: 0.9 })); deska.position.set((S.DESKA.do + S.DESKA.od) / 2, S.STUL - 0.08, 0); n.efekt(deska);
	const vrchStolu = new Mesh(new PlaneGeometry(S.DESKA.do - S.DESKA.od, 2 * S.DESKA.bok).rotateX(-TAU / 4), naSvetle(new MeshStandardMaterial({ color: '#9c7347', roughness: 1 }))); vrchStolu.position.set((S.DESKA.do + S.DESKA.od) / 2, S.STUL, 0); vrchStolu.name = 'stul'; n.efekt(vrchStolu);

	// ── stínítko ──
	const vyska = S.STENA.nahore - S.STUL;
	n.pridej('stinitko', new BoxGeometry(0.12, vyska, 2 * S.STENA.bok).translate(X + 0.065, S.STUL + vyska / 2, 0), mat('stinitko', '#a5b1bd', { kov: 0, drsnost: 0.8 }));
	n.pridej('stinitko', new PlaneGeometry(2 * S.STENA.bok, vyska).rotateY(-TAU / 4).translate(X, S.STUL + vyska / 2, 0), papir('stinitko')).name = 'papir';

	// ── stín a polostín na stínítku: vlastní plošky, aby šly vybrat; jas mají ze stejného výpočtu jako stínítko ──
	const mezikruzi = () => { const g = new BufferGeometry(), idx = []; for (let i = 0; i < DILKU; i++) { const a = 2 * i; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setAttribute('position', new Float32BufferAttribute(new Float32Array((DILKU + 1) * 6), 3)); g.setIndex(idx); return g; };
	/** Plocha mezi dvěma kružnicemi kolem osy x: mezikruží (x0 = x1) nebo plášť kužele. */
	const prepis = (g, x0, r0, x1, r1) => { const p = g.attributes.position; for (let i = 0; i <= DILKU; i++) { const u = (TAU * i) / DILKU, c = Math.cos(u), s = Math.sin(u); p.setXYZ(2 * i, x0, r0 * c, r0 * s); p.setXYZ(2 * i + 1, x1, r1 * c, r1 * s); } p.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere(); g.computeBoundingBox(); };
	const gStin = mezikruzi(), gPolo = mezikruzi(); prepis(gStin, X, 0, X, 1); prepis(gPolo, X, 1, X, 1.5);
	const kruh = (id, g) => { const m = papir(id); m.side = DoubleSide; const o = n.pridej(id, g, m); o.name = id; return o; };
	kruh('stin', gStin); kruh('polostin', gPolo);

	// ── předmět: přední stěna kotouče leží přesně v rovině x = d, paprsky se za ní už jen rozbíhají ──
	const predmet = n.skupina('predmet'), modra = mat('predmet', '#a9b6c2', { kov: 0.35, drsnost: 0.45 }), tmava = mat('predmet', '#495057', { kov: 0.4, drsnost: 0.5 }); predmet.name = 'predmet';
	n.pridej('predmet', new CylinderGeometry(S.KOTOUC, S.KOTOUC, 0.05, 72).rotateZ(TAU / 4).translate(0.025, 0, 0), modra, { v: predmet });
	n.pridej('predmet', new CylinderGeometry(S.TYC, S.TYC, -S.STUL - S.KOTOUC, 16).translate(0.035, (S.STUL - S.KOTOUC) / 2, 0), tmava, { v: predmet });
	n.pridej('predmet', new CylinderGeometry(0.34, 0.38, 0.06, 40).translate(0.035, S.STUL + 0.03, 0), tmava, { v: predmet });

	// ── zdroje: střed svítící plochy je v počátku ──
	const zdroj = {}, sklo = {}, zare = {};
	for (const co of ['bodovy', 'plosny']) {
		const v = zdroj[co] = n.skupina('zdroj'), a = S.ZDROJ[co] || 0.09, seda = mat('zdroj', '#5c6773', { kov: 0.4, drsnost: 0.5 }), m = sklo[co] = mat('zdroj', '#fff3bf', { kov: 0, drsnost: 0.6 }); v.name = 'zdroj-' + co;
		const plochost = co === 'plosny' ? S.PLOCHOST : 1; n.pridej('zdroj', new SphereGeometry(a, 64, 40).scale(plochost, 1, 1), m, { v });
		const hrdlo = a * 0.93; n.pridej('zdroj', new CylinderGeometry(co === 'bodovy' ? 0.05 : 0.13, co === 'bodovy' ? 0.065 : 0.16, 0.2, 28).translate(0, -hrdlo - 0.1, 0), seda, { v });
		n.pridej('zdroj', new CylinderGeometry(0.05, 0.05, -S.STUL - hrdlo - 0.2, 16).translate(0, (S.STUL - hrdlo - 0.2) / 2, 0), seda, { v });
		n.pridej('zdroj', new CylinderGeometry(0.4, 0.45, 0.08, 40).translate(0, S.STUL + 0.04, 0), seda, { v });
		if (co === 'bodovy') n.tukaci('zdroj', new SphereGeometry(0.42, 16, 12), { v }); // na telefonu má žárovka jen pár bodů
		zare[co] = n.efekt(new Group()); // záře nejde vybrat a nepočítá se do záběru
		for (const [r, o] of [[1.35, 0.3], [1.9, 0.14]]) { const z = new Mesh(new SphereGeometry(co === 'bodovy' ? a * r * 1.5 : a * (1 + (r - 1) * 0.4), 32, 20), new MeshBasicMaterial({ color: '#ffd43b', transparent: true, opacity: o, depthWrite: false })); if (co === 'plosny') z.scale.x = 0.5; zare[co].add(z); }
	}

	// ── prostor stínu, hranice na stínítku, paprsky ──
	const plast = (b, o) => { const m = new Mesh(mezikruzi(), new MeshBasicMaterial({ color: b, transparent: true, opacity: o, side: DoubleSide, depthWrite: false })); return n.efekt(m); };
	const vPlny = plast('#212529', 0.16), vPolo = plast('#495057', 0.09);
	const obruc = (b) => n.efekt(new Mesh(new TorusGeometry(1, 0.014, 8, 96).rotateY(TAU / 4), new MeshBasicMaterial({ color: b }))), oPlny = obruc('#f8f9fa'), oPolo = obruc('#495057');
	const zvyrazni = (jmeno) => { const o = n.efekt(new Mesh(new TorusGeometry(1, 0.03, 10, 96).rotateY(TAU / 4), new MeshBasicMaterial({ color: '#ff7a00' }))); o.name = jmeno; return o; }, zVnitrni = zvyrazni('zvyrazneni-vnitrni'), zVnejsi = zvyrazni('zvyrazneni-vnejsi');
	const usecka = (skupina, m, r, hrot) => {
		const g = new Group(), t = new Mesh(new CylinderGeometry(r, r, 1, 10).translate(0, 0.5, 0), m), h = hrot && new Mesh(new ConeGeometry(0.085, 0.26, 16).translate(0, -0.13, 0), m); g.add(t); if (h) g.add(h); skupina.add(g);
		const A = new Vector3(), B = new Vector3();
		return (a, b) => { A.set(...a); B.set(...b).sub(A); const l = B.length(); g.position.copy(A); g.quaternion.setFromUnitVectors(OSA, B.normalize()); t.scale.y = hrot ? l - 0.2 : l; if (h) h.position.y = l; };
	};
	const barvy = { horni: new MeshBasicMaterial({ color: PAPRSEK.horni }), dolni: new MeshBasicMaterial({ color: PAPRSEK.dolni }) }, paprsky = {};
	for (const co of ['bodovy', 'plosny']) { const g = n.efekt(new Group()); g.name = 'paprsky-' + co; paprsky[co] = { g, cary: S.PAPRSKY[co].map((p) => [p, usecka(g, p.a < 0 ? barvy.dolni : barvy.horni, 0.024, true)]) }; }

	// ── popisky s čárkou k místu na stínítku; místo popisku se mění s velikostí stínu ──
	const cary = n.efekt(new Group()), cStin = usecka(cary, new MeshBasicMaterial({ color: '#f8f9fa' }), 0.02), skupinaPolo = new Group(); cary.add(skupinaPolo); const cPolo = usecka(skupinaPolo, new MeshBasicMaterial({ color: '#2b2a26' }), 0.02);
	const mista = { stin: [X, 0, 0], polostin: [X, 0, 0] };
	const popisek = (t, co, kdy) => n.popisek(t, mista[co], '#2b2a26', function (s) { this.misto.set(...mista[co]); return kdy(s); });
	popisek('stín', 'stin', (s) => s.varianta === 'bodovy'); popisek('plný stín', 'stin', (s) => s.varianta === 'plosny'); popisek('polostín', 'polostin', (s) => s.varianta === 'plosny');

	let klic = '';
	const posuv = n.platno.closest('[data-m3]').querySelector('[data-ss=poloha]');
	return function obnov(s) {
		const d = S.poloha(s.faze), a = S.ZDROJ[s.varianta], P = a > 0;
		// jádro nevybrané díly silně zešedí; stínítko tu musí zůstat světlé, aby byl stín pořád vidět
		if (s.vybrane.length) for (const [id, m] of materialy) if (!s.vybrane.includes(id)) m.color.copy(m.userData.barva).lerp(SEDA, ['stinitko', 'stin', 'polostin'].includes(id) ? 0 : 0.35);
		for (const [co, m] of Object.entries(sklo)) { m.emissive.set('#ffd43b'); m.emissiveIntensity = 0.75; zdroj[co].visible = zare[co].visible = co === s.varianta; if (s.vybrane.includes('zdroj')) { m.emissive.set('#ff922b'); m.emissiveIntensity = 0.9; } }
		for (const [co, { g }] of Object.entries(paprsky)) g.visible = s.proud && co === s.varianta;
		// vybraný stín neoranžoví celý, to by nevypadal jako stín: obtáhne se jen jeho hranice
		for (const [id, m] of materialy) if (id === 'stin' || id === 'polostin') m.emissiveIntensity = 0;
		zVnitrni.visible = s.vybrane.includes('stin') || s.vybrane.includes('polostin'); zVnejsi.visible = s.vybrane.includes('polostin');
		vPolo.visible = oPolo.visible = oPlny.visible = skupinaPolo.visible = P;
		const ted = d + '|' + a;
		if (ted === klic) return false;
		klic = ted;
		const plny = S.plnyStin(d, a), polo = S.polostin(d, a);
		Object.assign(deje, { d, a, plny, polo });
		uSv.value.set(d, a); predmet.position.x = d;
		prepis(gStin, X - 0.012, 0, X - 0.012, plny); if (P) prepis(gPolo, X - 0.012, plny, X - 0.012, polo);
		prepis(vPlny.geometry, d + 0.05, S.KOTOUC, X - 0.02, plny); if (P) prepis(vPolo.geometry, d + 0.05, S.KOTOUC, X - 0.02, polo);
		for (const [o, r] of [[oPlny, plny], [oPolo, polo], [zVnitrni, plny], [zVnejsi, polo]]) { o.position.x = X - 0.02; o.scale.set(1, r, r); }
		for (const { cary: c } of Object.values(paprsky)) for (const [p, nastav] of c) { const [k, l] = S.paprsek(p, d); nastav(S.bod(k[0], k[1]), S.bod(l[0] - 0.02, l[1])); }
		mista.stin = [X - 0.05, -Math.min(2.45, polo + 0.4), -0.75]; mista.polostin = [X - 0.05, Math.min(2.72, polo + 0.45), 0.5];
		cStin([X - 0.05, -0.3 * plny, -0.2 * plny], mista.stin);
		const stred = (plny + polo) / 2; cPolo([X - 0.05, stred * Math.cos(0.15), stred * Math.sin(0.15)], mista.polostin);
		if (!posuv.dataset.drzi && Math.abs(posuv.value - d) > 0.02) posuv.value = d;
		posuv.setAttribute('aria-valuetext', d < 4.2 ? 'blíž k lampě' : d > 4.8 ? 'blíž ke stínítku' : 'uprostřed');
		return false;
	};
}

/** Posuvník polohy předmětu: ruční zásah zruší krok i chod. */
function pripoj({ koren, scena, karta }) {
	const s = scena.stav, posuv = koren.querySelector('[data-ss=poloha]');
	posuv.addEventListener('input', () => { if (s.krok >= 0) scena.vyber(null); scena.chod(false); s.vykon = 0; s.cykly = Math.floor(s.cykly) + S.fazePro(Number(posuv.value)); karta(); });
	posuv.addEventListener('pointerdown', () => { posuv.dataset.drzi = 'ano'; });
	for (const t of ['pointerup', 'pointercancel', 'blur']) posuv.addEventListener(t, () => { delete posuv.dataset.drzi; });
}

export const model = { ...popis, postav, pripoj, deje, rychlost: 0.32, otacekNaCyklus: 4, zaber: () => [[-0.1, -2.8, -2], [8.5, 2.9, 2.7]] };
