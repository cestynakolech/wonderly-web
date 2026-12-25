// Záření a stínění: stavba 3D dílů a kreslení. Kam které záření doletí a kolik ho dopadne na dozimetr, počítá zareni.js.
import { Mesh, Group, InstancedMesh, BoxGeometry, CylinderGeometry, SphereGeometry, TorusGeometry, TubeGeometry, CatmullRomCurve3, MeshBasicMaterial, MeshStandardMaterial, Matrix4, Quaternion, Vector3, Color, Float32BufferAttribute } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as Z from './zareni.js';
import { popis } from './popis.js';

const TAU = Math.PI * 2, SEDA = new Color('#ccd2d8'), OSA = new Vector3(1, 0, 0);
const POCET = Z.POCET, DOJEZD = 0.45, BARVA = { alfa: '#c92a2a', beta: '#1864ab', gama: '#5f3dc4' };
const L = Z.KONEC.zmizi + DOJEZD - Z.START; // dráha za jeden cyklus
const deje = { deska: null, d: Z.DOZIMETR.blizko, cil: Z.DOZIMETR.blizko, sviti: 0 }; // stav modelu, i pro zkoušky

const obarvi = (g, b) => { const c = new Color(b), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, 3 * i); g.setAttribute('color', new Float32BufferAttribute(a, 3)); return g; };
/** Tvar jednoho kousku záření: alfa = 2 protony a 2 neutrony, beta = malá kulička se znaménkem minus, gama = vlnka podél letu. */
const tvar = {
	alfa() { const r = 0.072, k = r * 0.75; return mergeGeometries([[1, 1, 1, '#e03131'], [-1, -1, 1, '#e03131'], [1, -1, -1, '#adb5bd'], [-1, 1, -1, '#adb5bd']].map(([x, y, z, b]) => obarvi(new SphereGeometry(r, 14, 10).translate(x * k, y * k, z * k), b))); },
	beta() { return mergeGeometries([obarvi(new SphereGeometry(0.075, 16, 12), '#1c7ed6'), ...[1, -1].map((s) => obarvi(new BoxGeometry(0.085, 0.024, 0.02).translate(0, 0, s * 0.075), '#ffffff'))]); },
	gama() { const b = []; for (let i = 0; i <= 36; i++) b.push(new Vector3(-0.33 + (0.66 * i) / 36, 0.1 * Math.sin((TAU * 3 * i) / 36), 0)); return obarvi(new TubeGeometry(new CatmullRomCurve3(b), 54, 0.022, 6), '#7048e8'); },
};

function postav(n) {
	const materialy = [], mat = (id, b, o) => { const m = n.material(id, b, o); materialy.push([id, m]); return m; };
	const stul = (g, b) => n.efekt(new Mesh(g, new MeshStandardMaterial({ color: b, roughness: 0.9 })));
	const Y = Z.STUL.y, sx = (Z.STUL.od + Z.STUL.do) / 2, delka = Z.STUL.do - Z.STUL.od;
	stul(new BoxGeometry(delka, 0.14, 2 * Z.STUL.bok).translate(sx, Y - 0.07, 0), '#a9794a').name = 'stul';
	stul(new BoxGeometry(Z.DOZIMETR.daleko - Z.DOZIMETR.blizko + 1, 0.02, 0.16).translate((Z.DOZIMETR.daleko + Z.DOZIMETR.blizko) / 2 + 0.2, Y + 0.01, 0), '#5f4327'); // drážka, po které dozimetr jezdí

	// ── zářič ──
	const vzorek = mat('zaric', '#ffd43b', { kov: 0, drsnost: 0.5 }), drzak = mat('zaric', '#495057', { kov: 0.4, drsnost: 0.5 });
	n.pridej('zaric', new SphereGeometry(0.27, 36, 24), vzorek).name = 'vzorek';
	n.pridej('zaric', new CylinderGeometry(0.17, 0.07, 0.16, 28).translate(0, -0.28, 0), drzak);
	n.pridej('zaric', new CylinderGeometry(0.05, 0.05, -Y - 0.36, 16).translate(0, (Y - 0.36) / 2, 0), drzak);
	n.pridej('zaric', new CylinderGeometry(0.36, 0.42, 0.08, 36).translate(0, Y + 0.04, 0), drzak);
	n.tukaci('zaric', new SphereGeometry(0.46, 16, 12));

	// ── desky: v modelu je vždy nejvýš jedna, stojí na stejném místě ──
	const D = Z.DESKA, desky = {}, vzhled = { papir: ['#ffffff', 0, 0.95], hlinik: ['#d5dde5', 0.75, 0.32], olovo: ['#5c677a', 0.45, 0.55], beton: ['#b5ab97', 0, 1] };
	for (const id of Z.DESKY) {
		const v = desky[id] = n.skupina(id), t = D.tloustka[id], [b, kov, drsnost] = vzhled[id], m = mat(id, b, { kov, drsnost }); v.name = 'deska-' + id;
		n.pridej(id, new BoxGeometry(t, 2 * D.pul, 2 * D.pul).translate(D.x + t / 2, 0, 0), m, { v });
		const noha = mat(id, '#495057', { kov: 0.4, drsnost: 0.5 });
		for (const s of [-1, 1]) n.pridej(id, new BoxGeometry(t + 0.24, -Y - D.pul + 0.14, 0.12).translate(D.x + t / 2, (Y - D.pul + 0.14) / 2, s * 0.8), noha, { v });
		if (id === 'papir') { const cara = mat(id, '#9ec5e8', { kov: 0, drsnost: 1 }); for (let i = -4; i <= 4; i++) n.pridej(id, new BoxGeometry(0.004, 0.018, 2.2).translate(D.x - 0.002, i * 0.25, 0), cara, { v }); } // linkovaný list
		if (id === 'beton') { const kam = [mat(id, '#8a8172', { kov: 0, drsnost: 1 }), mat(id, '#d6cdbb', { kov: 0, drsnost: 1 })]; // kamínky na povrchu
			for (let i = 0; i < 90; i++) { const a = Z.smer(i + 7), r = 0.03 + 0.04 * a.los, u = 1.17 * a.x, w = 1.17 * (((i * 0.6180339) % 1) * 2 - 1), kde = i % 3 === 0 ? [D.x + t * (0.08 + 0.84 * a.los), u, D.pul] : i % 3 === 1 ? [D.x, u, w] : [D.x + t * (0.08 + 0.84 * a.los), D.pul, w];
				n.pridej(id, new SphereGeometry(r, 8, 6).scale(i % 3 === 1 ? 0.15 : 1, i % 3 === 2 ? 0.15 : 1, i % 3 === 0 ? 0.15 : 1).translate(...kde), kam[i % 2], { v }); } }
	}

	// ── dozimetr: měřicí plocha k zářiči, nahoře deset světel natočených k divákovi ──
	const P = Z.DOZIMETR.pul, doz = n.skupina('dozimetr'), telo = mat('dozimetr', '#2f9e44', { kov: 0.05, drsnost: 0.6 }), plocha = mat('dozimetr', '#e6fcf5', { kov: 0, drsnost: 0.9 }), tmava = mat('dozimetr', '#343a40', { kov: 0.2, drsnost: 0.6 }); doz.name = 'dozimetr';
	n.pridej('dozimetr', new BoxGeometry(0.02, 2 * P, 2 * P).translate(0.01, 0, 0), plocha, { v: doz }).name = 'plocha';
	n.pridej('dozimetr', new BoxGeometry(0.3, 2 * P + 0.12, 2 * P + 0.12).translate(0.17, 0, 0), telo, { v: doz });
	for (const s of [-1, 1]) n.pridej('dozimetr', new BoxGeometry(0.5, -Y - P + 0.02, 0.14).translate(0.17, (Y - P) / 2, s * 0.6), tmava, { v: doz });
	n.pridej('dozimetr', new BoxGeometry(0.36, 0.44, 2 * P + 0.12).translate(0.17, P + 0.27, 0), tmava, { v: doz });
	const led = Array.from({ length: Z.SVETEL }, (_, i) => { const m = mat('dozimetr', '#5c636a', { kov: 0, drsnost: 0.5 }), o = n.pridej('dozimetr', new SphereGeometry(0.08, 16, 12).scale(0.5, 1, 1).translate(-0.02, P + 0.27, -0.9 + i * 0.2), m, { v: doz }); o.name = 'svetlo'; return m; });

	// ── záření: kousky letí po přímkách, výběr dílu je nechytá (letí i před deskou) ──
	const lety = {}, mz = {};
	for (const druh of Z.DRUHY) { const m = mz[druh] = new MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }); m.emissive.set(BARVA[druh]); m.emissiveIntensity = 0.12; const o = lety[druh] = n.efekt(new InstancedMesh(tvar[druh](), m, POCET)); o.frustumCulled = false; o.name = 'zareni-' + druh; }
	const zasahy = n.efekt(new InstancedMesh(new TorusGeometry(0.13, 0.035, 8, 24).rotateY(TAU / 4), new MeshBasicMaterial({ color: '#f76707' }), 60)); zasahy.frustumCulled = false; zasahy.name = 'zasahy';

	// ── dolet alfy ve vzduchu: oblouk nad stolem ──
	const dolet = n.efekt(new Group()); dolet.name = 'dolet';
	for (let i = 0; i < 13; i++) dolet.add(new Mesh(new TorusGeometry(Z.DOLET, 0.022, 8, 10, 0.055).rotateZ(1.75 + i * 0.09), new MeshBasicMaterial({ color: BARVA.alfa })));

	// ── vybraná deska a dozimetr dostanou oranžový rám; celé zbarvit by změnilo barvu materiálu ──
	const ram = (pul, jmeno) => { const g = n.efekt(new Group()), m = new MeshBasicMaterial({ color: '#ff7a00' }), a = 2 * pul + 0.12; g.name = jmeno; for (const z of [-1, 1]) g.add(new Mesh(new BoxGeometry(0.07, 0.07, a).translate(0, z * pul, 0), m), new Mesh(new BoxGeometry(0.07, a, 0.07).translate(0, 0, z * pul), m)); return g; };
	const ramDesky = ram(D.pul, 'ram-desky'), ramDoz = ram(P + 0.05, 'ram-dozimetru'); ramDesky.position.x = D.x;

	// ── popisky ──
	const beze = (s, id) => s.varianta === id, INK = '#2b2a26';
	for (const [id, t] of [['alfa', 'α jádro helia'], ['beta', 'β⁻ elektron'], ['gama', 'γ vlnění']]) n.popisek(t, [0, 0.72, 0], BARVA[id], (s) => beze(s, id));
	n.popisek('doletí asi 5 cm', [0.8 * Z.DOLET * Math.cos(2.25), 0.8 * Z.DOLET * Math.sin(2.25), 0], BARVA.alfa, (s) => s.varianta === 'alfa');
	for (const [id, t] of [['papir', 'papír'], ['hlinik', 'hliník'], ['olovo', 'olovo'], ['beton', 'beton']]) n.popisek(t, [D.x + D.tloustka[id] / 2, Y - 0.5, Z.STUL.bok], INK, () => deje.deska === id);
	for (const [id, t] of [['nic', 'nedopadá nic'], ['nejmin', 'dopadá velmi málo'], ['malo', 'dopadá málo'], ['mene', 'dopadá méně'], ['hodne', 'dopadá hodně']]) n.popisek(t, [0, 0, 0], INK, function () { this.misto.set(deje.d + 0.17, Y + 0.02, 1.2); return Z.slovo(deje.sviti) === id; });

	const koren = n.platno.closest('[data-m3]'), posuv = koren.querySelector('[data-rz=vzdalenost]'), tl = [...koren.querySelectorAll('[data-rz-deska]')];
	const q = new Quaternion(), poz = new Vector3(), mer = new Vector3(), sm = new Vector3(), mt = new Matrix4();
	let klic = '', stisk = null;
	return function obnov(s) {
		// krok i výběr desky ze seznamu nastaví, co v modelu stojí: vybraná deska je tak vždy vidět
		const ted = s.krok + '|' + s.vybrane.join();
		if (ted !== klic) { klic = ted; const k = popis.kroky[s.krok]; if (k) { deje.deska = k.deska; deje.cil = k.vzdalenost; } else { const v = s.vybrane.find((x) => Z.DESKY.includes(x)); if (v) deje.deska = v; } }
		const r = deje.cil - deje.d, hybe = Math.abs(r) > 0.004;
		deje.d = !hybe || s.omezeny ? deje.cil : deje.d + r * (1 - Math.exp(-s.dt * 4.5));
		const { deska, d } = deje;
		for (const id of Z.DESKY) desky[id].visible = id === deska;
		doz.position.x = d;

		// jádro nevybrané díly silně zešedí; tady musí být pořád vidět, co kudy letí
		if (s.vybrane.length) for (const [id, m] of materialy) if (!s.vybrane.includes(id)) m.color.copy(m.userData.barva).lerp(SEDA, 0.3);
		for (const [id, m] of materialy) if (id !== 'zaric') m.emissiveIntensity = 0;
		ramDesky.visible = !!deska && s.vybrane.includes(deska); ramDoz.visible = s.vybrane.includes('dozimetr'); ramDoz.position.x = d;
		if (!s.vybrane.includes('zaric')) { vzorek.emissive.set('#ffd43b'); vzorek.emissiveIntensity = 0.35; } else { vzorek.emissive.set('#ff7a00'); vzorek.emissiveIntensity = 0.8; }
		deje.sviti = Z.svetla(Z.podil(s.varianta, deska, d));
		led.forEach((m, i) => { const on = i < deje.sviti; m.color.set(on ? '#ffa94d' : '#5c636a'); m.emissive.set('#ffd43b'); m.emissiveIntensity = on ? 0.9 : 0; });
		dolet.visible = s.varianta === 'alfa';

		let z = 0; const sit = lety[s.varianta];
		for (const druh of Z.DRUHY) lety[druh].visible = druh === s.varianta;
		for (let i = 0; i < POCET; i++) {
			const u = s.cykly + ((i * 0.6180339887) % 1), kolo = Math.floor(u), a = Z.smer(i + POCET * kolo), o = Z.osud(a, s.varianta, deska, d), l = Z.START + (u - kolo) * L, za = l - o.konec;
			let vel = Math.min(1, (l - Z.START) / 0.25);
			if (za > 0) vel *= Math.max(0, 1 - za / (o.kde === 'dozimetr' || o.kde === 'stul' ? 0.12 : 0.3)); // na konci dráhy se rychle ztratí
			if (o.kde === 'pryc') vel *= Math.min(1, Math.max(0, (Z.KONEC.zmizi - l) / (Z.KONEC.zmizi - Z.KONEC.slabne)));
			sm.set(a.x, a.y, a.z); poz.copy(sm).multiplyScalar(Math.min(l, o.konec));
			if (s.varianta === 'gama') q.setFromUnitVectors(OSA, sm); else q.identity();
			sit.setMatrixAt(i, mt.compose(poz, q, mer.setScalar(Math.max(1e-4, vel))));
			if (o.kde === 'dozimetr' && za > 0 && za < DOJEZD && z < 60) { poz.x = d - 0.03; zasahy.setMatrixAt(z++, mt.compose(poz, q.identity(), mer.setScalar(0.5 + 1.6 * (za / DOJEZD)))); }
		}
		sit.instanceMatrix.needsUpdate = true; zasahy.count = z; zasahy.instanceMatrix.needsUpdate = true;

		if (stisk !== deska) { stisk = deska; for (const b of tl) b.setAttribute('aria-pressed', String(b.dataset.rzDeska === (deska ?? ''))); }
		if (!posuv.dataset.drzi && Math.abs(posuv.value - deje.cil) > 0.03) posuv.value = deje.cil;
		posuv.setAttribute('aria-valuetext', d < 3 ? 'blízko' : d > 4.1 ? 'daleko' : 'uprostřed');
		return hybe;
	};
}

/** Tlačítka desek a posuvník vzdálenosti: ruční zásah zruší krok. */
function pripoj({ koren, scena, karta }) {
	const s = scena.stav, posuv = koren.querySelector('[data-rz=vzdalenost]');
	koren.addEventListener('click', (e) => { const b = e.target.closest('[data-rz-deska]'); if (!b) return; const id = b.dataset.rzDeska || null; scena.vyber(id); deje.deska = id; scena.budik(); karta(); });
	posuv.addEventListener('input', () => { if (s.krok >= 0) { const v = s.vybrane.find((x) => Z.DESKY.includes(x)); scena.vyber(v ?? null); karta(); } deje.d = deje.cil = Number(posuv.value); scena.budik(); });
	posuv.addEventListener('pointerdown', () => { posuv.dataset.drzi = 'ano'; });
	for (const t of ['pointerup', 'pointercancel', 'blur']) posuv.addEventListener(t, () => { delete posuv.dataset.drzi; });
}

export const model = { ...popis, postav, pripoj, deje, rychlost: 0.26, zaber: () => [[-1.35, Z.STUL.y - 0.14, -1.6], [5.4, 2.05, 1.6]] };
