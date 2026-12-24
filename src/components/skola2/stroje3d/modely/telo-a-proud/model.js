// Cesta proudu tělem: stavba 3D dílů a kreslení. Tvary postav počítá postava.js, děj první pomoci dej.js, texty jsou v popis.js.
import { InstancedMesh, Mesh, Group, BoxGeometry, CylinderGeometry, SphereGeometry, ConeGeometry, TubeGeometry, CatmullRomCurve3, MeshBasicMaterial, MeshStandardMaterial, Matrix4, Quaternion, Vector3, Sphere, Color } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { geometrie } from '../../jadro/scena.js';
import * as P from './postava.js';
import { dej, drat, tyc, M as MALA, JISTIC, ZRANENY } from './dej.js';
import { popis } from './popis.js';

const SEDA = new Color('#ccd2d8'), NAHORU = new Vector3(0, 1, 0), v3 = (p) => new Vector3(...p), FIALOVA = '#5f3dc4', CERVENA = '#c92a2a', ZELENA = '#2b7a34', INKOUST = '#2b2a26';
const box = (x0, x1, y0, y1, z0, z1) => new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
const trubka = (body, r, n = 10) => new TubeGeometry(new CatmullRomCurve3(body.map(v3), false, 'centripetal'), body.length * 8, r, n);
const stitky = [];
let ted = null, scena = null;

function postav(n) {
	const materialy = [], mat = (id, b, o = { kov: 0, drsnost: 0.6 }) => { const m = n.material(id, b, o); materialy.push([id, m]); return m; };
	const spoj = (g) => mergeGeometries(g.map((x) => { const y = x.index ? x.toNonIndexed() : x; y.deleteAttribute('uv'); return y; }));

	// ── velká postava: průhledné tělo, uvnitř orgány ──
	const kuze = mat('telo', '#6fa3c0', { kov: 0, drsnost: 0.4 }), gTelo = geometrie(P.sit(P.telo(P.HLAVNI), 0.07));
	kuze.onBeforeCompile = (q) => { q.fragmentShader = q.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n\tgl_FragColor.a = mix( 0.2, 0.95, pow( 1.0 - abs( dot( normalize( normal ), normalize( vViewPosition ) ) ), 1.7 ) );'); }; // u obrysu je kůže hustší, aby byl tvar vidět
	const hull = n.pridej('telo', gTelo, kuze); hull.raycast = () => {}; hull.renderOrder = 3; hull.name = 'telo';
	n.tukaci('telo', gTelo);
	const srdce = n.skupina('srdce'); srdce.position.set(...P.SRDCE); srdce.name = 'srdce'; n.pridej('srdce', geometrie(P.sit(P.srdce(), 0.028)).translate(...P.SRDCE.map((v) => -v)), mat('srdce', '#e03131', { kov: 0, drsnost: 0.4 }), { v: srdce });
	n.pridej('mozek', geometrie(P.sit(P.mozek(), 0.026)), mat('mozek', '#f29cb7'));
	const mSval = mat('svaly', '#e8875f'), svaly = P.SVALY.map(([a, b, r]) => { const g = n.skupina('svaly'), p = v3(a), q = v3(b), s = q.clone().sub(p), d = s.length(); g.position.copy(p).add(q).multiplyScalar(0.5); g.quaternion.setFromUnitVectors(NAHORU, s.normalize()); n.pridej('svaly', new SphereGeometry(1, 22, 16).scale(r, d / 2, r), mSval, { v: g }); return g; });
	// tenké trubky mají pro klepnutí širší neviditelný obal, jinak by je prst na telefonu minul
	const siroky = (o, tvary) => { const p = new Mesh(spoj(tvary), new MeshBasicMaterial()); o.raycast = (paprsek, zasahy) => { const q = []; p.matrixWorld = o.matrixWorld; p.raycast(paprsek, q); for (const x of q) { x.object = o; zasahy.push(x); } }; return o; };
	siroky(n.pridej('nervy', spoj(P.NERVY.map((c) => trubka(c, 0.05, 8))), mat('nervy', '#ffd43b')), P.NERVY.map((c) => trubka(c, 0.09, 8)));
	const mCesta = mat('cesta', '#b197fc'), cesty = {};
	for (const [v, c] of Object.entries(P.CESTY)) cesty[v] = siroky(n.pridej('cesta', spoj([...c.map((q) => trubka(q, 0.045)), new SphereGeometry(0.12, 20, 14).translate(...c[0][0])]), mCesta), [...c.map((q) => trubka(q, 0.075, 8)), new SphereGeometry(0.13, 12, 8).translate(...c[0][0])]);

	// ── šipky proudu ──
	const KROK = 0.42, sipky = {}, m4 = new Matrix4(), kv = new Quaternion(), mer = new Vector3(), bod = new Vector3(), smer = new Vector3();
	for (const [v, c] of Object.entries(P.CESTY)) {
		const cary = c.map((q) => { const k = new CatmullRomCurve3(q.map(v3), false, 'centripetal'); k.arcLengthDivisions = 200; const d = k.getLength(); return { k, d, pocet: Math.floor(d / KROK) }; }), o = n.efekt(new InstancedMesh(new ConeGeometry(0.13, 0.36, 18), new MeshBasicMaterial({ color: FIALOVA }), cary.reduce((a, q) => a + q.pocet, 0)));
		o.name = 'sipky-' + v; o.frustumCulled = false; o.boundingSphere = new Sphere(new Vector3(), 50); sipky[v] = { o, cary };
	}
	let posun = 0;
	const kresliSipky = (v, sila) => { for (const [w, { o, cary }] of Object.entries(sipky)) { o.visible = w === v && sila > 0; if (!o.visible) continue; let i = 0; for (const { k, d, pocet } of cary) for (let j = 0; j < pocet; j++) { const q = ((j + posun) % pocet) / pocet, r = sila * Math.min(1, (q * d) / 0.2, ((1 - q) * d) / 0.2); k.getPointAt(q, bod); k.getTangentAt(q, smer); o.setMatrixAt(i++, m4.compose(bod, kv.setFromUnitVectors(NAHORU, smer), mer.setScalar(Math.max(1e-4, r)))); } o.instanceMatrix.needsUpdate = true; } };
	const podstavec = n.efekt(new Mesh(new CylinderGeometry(1.5, 1.6, 0.12, 56).translate(0, -0.08, 0), new MeshStandardMaterial({ color: '#e5dcc8', roughness: 0.9 })));

	// ── místnost první pomoci ──
	const mistnost = n.efekt(new Group()), hmota = (b) => new MeshStandardMaterial({ color: b, roughness: 0.9 });
	mistnost.add(new Mesh(box(-4.1, 5, -0.12, 0, -1.45, 3.15), hmota('#e0c9a4')), new Mesh(box(-4.1, 5, 0, 3.3, -1.45, -1.35), hmota('#f3eada')), new Mesh(box(-4.1, 5, 0, 0.14, -1.35, -1.31), hmota('#c9b48f')));
	const { x: JX, y: JY, z: JZ } = JISTIC;
	n.pridej('jistic', box(JX - 0.42, JX + 0.42, JY - 0.55, JY + 0.55, JZ, JZ + 0.14), mat('jistic', '#f8f9fa')); n.pridej('jistic', box(JX - 0.33, JX + 0.33, JY - 0.42, JY + 0.42, JZ + 0.13, JZ + 0.16), mat('jistic', '#adb5bd'));
	const paka = n.skupina('jistic'); paka.position.set(JX, JY, JZ + 0.16); paka.name = 'paka'; n.pridej('jistic', box(-0.13, 0.13, -0.05, 0.26, -0.03, 0.12), mat('jistic', '#343a40'), { v: paka });
	const lide = {}, postava = (id, poza, barva) => { const g = n.skupina(id); g.name = id + '-' + poza; n.pridej(id, geometrie(P.sit(P.telo(P[poza]), 0.105)).scale(MALA, MALA, MALA), barva, { v: g }); return g; };
	const modra = mat('zachrance', '#4dabf7'); for (const [k, poza] of [['stoji', 'STOJI'], ['jistic', 'U_JISTICE'], ['vola', 'VOLA'], ['kleci', 'KLECI']]) { lide[k] = postava('zachrance', poza, modra); lide[k].visible = false; }
	const zraneny = postava('zraneny', 'LEZI', mat('zraneny', '#9775fa')); zraneny.position.set(ZRANENY.x, 0.21, ZRANENY.z); zraneny.quaternion.setFromRotationMatrix(m4.makeBasis(new Vector3(0, 0, 1), new Vector3(1, 0, 0), new Vector3(0, 1, 0)));
	const dospely = postava('dospely', 'S_TYCI', mat('dospely', '#69b578')); dospely.scale.setScalar(1.06);
	const hul = n.skupina('tyc'); hul.name = 'tyc'; const hulTvar = n.pridej('tyc', new CylinderGeometry(0.05, 0.05, 1, 14), mat('tyc', '#c49a6c'), { v: hul });
	const telefon = n.skupina('telefon'); telefon.name = 'telefon'; n.pridej('telefon', box(-0.13, 0.13, -0.24, 0.24, -0.03, 0.03), mat('telefon', '#343a40'), { v: telefon }); for (const z of [-1, 1]) n.pridej('telefon', box(-0.1, 0.1, -0.18, 0.18, z * 0.033 - 0.003, z * 0.033 + 0.003), mat('telefon', '#a5d8ff'), { v: telefon });
	const izolace = n.pridej('drat', trubka(drat(0).slice(0), 0.055), mat('drat', '#ff922b')), konec = n.pridej('drat', new SphereGeometry(0.085, 16, 12), mat('drat', '#c2703d', { kov: 0.6, drsnost: 0.4 }));
	const zare = n.efekt(new Mesh(izolace.geometry, new MeshBasicMaterial({ color: '#ffd43b', transparent: true, opacity: 0.45, depthWrite: false }))); zare.name = 'zare'; zare.renderOrder = 4;
	let dratTed = -1;
	const kresliDrat = (p) => { if (p === dratTed) return; dratTed = p; const b = drat(p); izolace.geometry.dispose(); zare.geometry.dispose(); izolace.geometry = trubka(b, 0.055); zare.geometry = trubka(b, 0.13); konec.position.set(...b[0]); };

	// ── popisky ──
	const st = {}, vKroku = (...k) => k.includes(ted?.krok), varianta = (v) => ted?.varianta === v;
	stitky.length = 0;
	stitky.push(
		{ t: 'levá ruka', b: INKOUST, p: [2.2, 4.72, 0.3], kdy: () => varianta('ruka') && !vKroku(1, 2) }, { t: 'pravá ruka', b: INKOUST, p: [-1.75, 2.6, 0.14], kdy: () => varianta('ruka') && !vKroku(1, 2) },
		{ t: 'srdce bije pravidelně', b: ZELENA, p: [0.17, 3.2, 0.5], kdy: () => vKroku(1) && !st.chveje }, { t: 'srdce se chvěje', b: CERVENA, p: [0.17, 3.2, 0.5], kdy: () => vKroku(1) && st.chveje },
		{ t: 'sval je v křeči', b: CERVENA, p: [1.45, 4.62, 0], kdy: () => vKroku(2) && st.krec > 0.5 }, { t: 'mozek', b: INKOUST, p: [-1.05, 5.55, 0], kdy: () => varianta('hlava') },
		{ t: 'drát pod napětím', b: CERVENA, p: () => { const q = drat(dratTed)[2]; return [q[0] + 0.3, 0.05, q[2] + 0.45]; }, kdy: () => varianta('pomoc') && st.d.proud },
		{ t: 'jiný případ: vypnout nejde', b: CERVENA, p: [JX + 1, JY + 1.15, JZ], kdy: () => varianta('pomoc') && st.d.usek === 1 },
		{ t: 'dospělý', b: INKOUST, p: () => [st.d.dospely.x, 3.75, st.d.dospely.z], kdy: () => varianta('pomoc') && st.d.usek === 1 },
		{ t: 'proud je vypnutý', b: ZELENA, p: [JX + 0.3, JY + 0.8, JZ], kdy: () => varianta('pomoc') && !st.d.proud && st.d.usek === 0 },
		{ t: 'proud je vypnutý jističem', b: ZELENA, p: [JX + 0.3, JY + 1, JZ], kdy: () => varianta('pomoc') && st.d.usek > 1 },
		{ t: '155', trida: 'tp-155', b: '#fff', p: [-1.2, 2.75, 1.2], kdy: () => varianta('pomoc') && st.d.usek === 2 },
	);

	// ── děj ──
	let volba = null, krokMin = -1, t = 0, ukazka = false, bezelo = false, zastavil = false;
	const mAdult = new Matrix4(), a3 = new Vector3(), b3 = new Vector3();
	return function obnov(s) {
		ted = s;
		const pomoc = s.varianta === 'pomoc', k = pomoc ? null : popis.kroky[s.krok];
		if (s.krok !== krokMin || s.vybrane !== volba) { t = 0; zastavil = false; } else if (bezelo && !s.bezi) zastavil = true;
		krokMin = s.krok; volba = s.vybrane; bezelo = s.bezi;
		ukazka = !!k && s.omezeny && !s.bezi && !zastavil; // omezený pohyb: krok je stojící obrázek
		if (s.bezi && s.dt) t += s.dt;
		if (ukazka) t = 9;
		const sila = pomoc ? 0 : ukazka ? 1 : s.vykon;

		podstavec.visible = !pomoc; mistnost.visible = pomoc;
		for (const [id, m] of materialy) if (s.krok >= 0 && !s.vybrane.includes(id)) m.color.copy(m.userData.barva).lerp(SEDA, 0.35);
		if (!kuze.transparent) { kuze.transparent = true; kuze.needsUpdate = true; } kuze.depthWrite = false; if (s.krok >= 0) kuze.emissiveIntensity = 0;
		for (const v of ['ruka', 'hlava']) cesty[v].visible = s.varianta === v;

		// proud: v kroku Srdce a Křeč přijde až po chvíli, aby byl vidět rozdíl
		const ceka = s.krok === 1 ? 2.6 : s.krok === 2 ? 1.2 : 0, proud = sila * Math.min(1, Math.max(0, (t - ceka) / 0.5 + (ceka ? 0 : 1)));
		if (s.bezi && proud > 0 && s.dt) posun += (s.dt * 1.1 * sila) / KROK;
		kresliSipky(s.varianta, proud);
		st.proud = proud; st.chveje = s.krok === 1 && proud > 0.5; st.krec = s.krok === 2 ? proud : 0;
		// srdce: pravidelný stah, nebo jen drobné nepravidelné chvění
		const u = (t % 0.9) / 0.9, stah = Math.exp(-(((u - 0.2) / 0.09) ** 2)) * 0.13, chvej = 0.022 * Math.sin(29 * t) + 0.018 * Math.sin(43 * t + 1);
		st.srdce = pomoc || !sila ? 1 : st.chveje ? 1 + (ukazka ? 0 : chvej * sila) : 1 - stah * sila; srdce.scale.setScalar(st.srdce); srdce.rotation.z = st.chveje && !ukazka ? 0.05 * Math.sin(37 * t) * sila : 0;
		for (const g of svaly) g.scale.set(1 + 0.38 * st.krec, 1 - 0.1 * st.krec, 1 + 0.38 * st.krec);

		// první pomoc
		const d = st.d = dej(s.faze), z = d.zachrance;
		zare.visible = pomoc && d.proud; paka.rotation.x = d.paka > 0 ? (1 - d.paka) * 2.6 : 2.6;
		if (pomoc) {
			for (const [p, g] of Object.entries(lide)) g.visible = p === z.poza;
			const g = lide[z.poza]; g.position.set(z.x, 0, z.z); g.rotation.set(z.poza === 'kleci' ? 0.07 * d.stlaceni : 0, z.ry, 0);
			dospely.position.set(d.dospely.x, 0, d.dospely.z); dospely.rotation.y = -Math.PI / 2 + d.dospely.uhel; dospely.updateMatrix(); mAdult.copy(dospely.matrix).scale(mer.setScalar(1 / 1.06));
			const [q, h] = tyc(d.dospely.sklon); a3.set(...q).applyMatrix4(mAdult); b3.set(...h).applyMatrix4(mAdult); smer.subVectors(b3, a3); const l = smer.length(); hulTvar.scale.set(1, l, 1); hul.position.copy(a3).add(b3).multiplyScalar(0.5); hul.quaternion.setFromUnitVectors(NAHORU, smer.normalize());
			if (d.telefon === 'zem') { telefon.position.set(z.x - 0.75, 0.04, ZRANENY.z + 0.85); telefon.rotation.set(-Math.PI / 2, 0, 0.3); } else { const r = z.poza === 'vola' ? P.VOLA.rukaL : P.STOJI.rukaP, vys = z.poza === 'vola' ? 0.2 : -0.12; bod.set(r[0] * MALA, r[1] * MALA + vys, r[2] * MALA + 0.1).applyAxisAngle(NAHORU, z.ry); telefon.position.set(z.x + bod.x, bod.y, z.z + bod.z); telefon.rotation.set(0, z.ry, 0); }
			kresliDrat(d.drat);
		}
		model.stav = { ...st, sila, t, cesta: s.varianta }; // pro zkoušky
		umisti();
	};
}

// Popisky v obraze: drží se svého místa, ale nikdy nezajedou pod tlačítka, přes sebe ani mimo obraz (stejně jako v modelu elektrolyza).
const misto = new Vector3();
function umisti() {
	if (!scena) return;
	const { kamera, model: m } = scena, plocha = m.platno.getBoundingClientRect(), w = plocha.width, h = plocha.height, l = m.lupa.getBoundingClientRect(); if (!w) return;
	kamera.updateMatrixWorld();
	const plno = [{ x0: l.left - plocha.left - 5, x1: l.right - plocha.left + 5, y0: l.top - plocha.top - 5, y1: l.bottom - plocha.top + 5 }];
	for (const q of stitky) {
		q.el.hidden = !q.kdy(); if (q.el.hidden) continue;
		misto.set(...(typeof q.p === 'function' ? q.p() : q.p)).project(kamera); const sw = q.el.offsetWidth, sh = q.el.offsetHeight, mez = (a, lo, hi) => Math.min(hi, Math.max(lo, a));
		const x = mez(((misto.x + 1) / 2) * w - sw / 2, 3, w - sw - 3), y = mez(((1 - misto.y) / 2) * h - sh / 2, 3, h - sh - 3); let nej = null;
		const zkus = (a, b) => { if (a < 3 || b < 3 || a > w - sw - 3 || b > h - sh - 3 || plno.some((o) => a < o.x1 && a + sw > o.x0 && b < o.y1 && b + sh > o.y0)) return; const d = Math.hypot(a - x, 2 * (b - y)); if (!nej || d < nej.d) nej = { a, b, d }; };
		zkus(x, y); if (!nej) for (const a of [x, ...plno.flatMap((o) => [o.x0 - sw - 1, o.x1 + 1])]) for (const b of [y, ...plno.flatMap((o) => [o.y0 - sh - 1, o.y1 + 1])]) zkus(a, b);
		const { a, b } = nej ?? { a: x, b: y }; plno.push({ x0: a - 2, x1: a + sw + 2, y0: b - 1, y1: b + sh + 1 }); q.el.style.transform = `translate(${a.toFixed(1)}px, ${b.toFixed(1)}px)`;
	}
}

// ── záběr a pohled: krok přiblíží místo, o kterém mluví ──
const CELA = [[-1.6, -0.12, -0.4], [2.6, 6.15, 0.5]], ZABERY = { 1: [[-1.1, 2.85, -0.3], [2.55, 5.05, 0.5]], 2: [[-1.1, 2.85, -0.3], [2.55, 5.05, 0.5]], 4: [[-4, 0, -1.35], [1.9, 3, 1.6]], 5: [[-2.4, 0, -0.6], [4.9, 3, 2.9]], 6: [[-4, 0, -1.35], [2.2, 3.1, 1.8]], 7: [[-1.1, 0, -0.9], [2.4, 2, 1.9]] };
export const model = {
	...popis, postav, rychlost: 0.065, otacekNaCyklus: 1,
	zaber: () => ZABERY[ted?.krok] ?? (ted?.varianta === 'pomoc' ? [[-4, 0, -1.35], [4.9, 3.1, 2.9]] : CELA),
	get pohled() { const p = ted?.varianta === 'pomoc' ? [{ 4: 6, 7: 8 }[ted.krok] ?? -4, 19] : popis.pohled.slozeny; return { slozeny: p, rozlozeny: p }; },
	// Jádro drží střed pohledu a největší vzdálenost podle posledního záběru; při přiblížení na krok by kamera skočila.
	pripoj({ koren, scena: s }) {
		scena = s; s.model = this; const $ = (v) => koren.querySelector(v), stav = s.stav; this.platno = $('canvas'); this.lupa = $('.m3-lupa');
		let nejdal = s.ovl.maxDistance; Object.defineProperties(s.ovl, { maxDistance: { get: () => nejdal, set: (d) => { nejdal = Math.max(nejdal, d); } }, maxTargetRadius: { get: () => 14, set() {} } });
		for (const q of stitky) { q.el = document.createElement('span'); q.el.className = 'm3-sila ' + (q.trida ?? ''); q.el.textContent = q.t; q.el.style.color = q.b; $('.m3-popisky').append(q.el); }
		koren.addEventListener('click', (e) => { // dřív než jádro: Zastavit, Přehrát i jiná volba krok ukončí, aby nezůstal svítit starý díl ani neplatná věta
			const d = e.target.closest('button')?.dataset; if (!d) return;
			if (stav.krok >= 0 && (d.akce === 'chod' || (d.varianta && d.varianta !== stav.varianta))) s.vyber(null);
			// první pomoc začíná vždy od začátku a krok rovnou svou dobou, ne rychlým projetím ostatních
			const faze = popis.kroky[d.krok ?? (d.akce === 'dalsi' ? (stav.krok + 1) % popis.kroky.length : -1)]?.faze;
			if (faze) stav.cykly = Math.floor(stav.cykly) + faze[0]; else if (d.varianta === 'pomoc' && stav.varianta !== 'pomoc') stav.cykly = 0;
		}, true);
		s.budik();
	},
	uklid() { scena = null; },
};
