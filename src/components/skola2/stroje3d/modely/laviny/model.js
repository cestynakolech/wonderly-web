// Svah s vrstvami sněhu: stavba 3D dílů a kreslení. Průběh děje a síly počítá vypocet.js.
import { Mesh, Group, BoxGeometry, CylinderGeometry, ConeGeometry, IcosahedronGeometry, InstancedMesh, MeshBasicMaterial, MeshStandardMaterial, Matrix4, Quaternion, Vector3, Euler } from 'three';
import * as V from './vypocet.js';
import { popis, BARVY } from './popis.js';

const U = (V.SKLON * Math.PI) / 180, OSA = 1.4; // OSA = výška středu modelu nad zemí, kolem ní se svah naklání
const { D, HL, Y } = V, KULICKA = 0.1, ZBYTEK = 0.35; // z desky, která už skoro celá vyjela, se tenký plátek nekreslí
/** Bod svahu (x po svahu, y kolmo, z k divákovi) → místo ve scéně. */
const doSceny = (x, y, z) => { const v = y - OSA; return [x * Math.cos(U) + v * Math.sin(U), -x * Math.sin(U) + v * Math.cos(U), z]; };

/** Šipka podél svahu: dej(začátek x, y, délka, kdy); záporná délka míří do svahu. */
function sipka(n, svah, barva, jmeno) {
	const g = new Group(), m = new MeshBasicMaterial({ color: barva }), t = new Mesh(new CylinderGeometry(0.1, 0.1, 1, 14).rotateZ(Math.PI / 2).translate(0.5, 0, 0), m), h = new Mesh(new ConeGeometry(0.26, 0.5, 20).rotateZ(-Math.PI / 2).translate(-0.25, 0, 0), m);
	g.add(t, h); g.name = jmeno; svah.add(g);
	return (x, y, l, kdy) => { g.visible = kdy; if (!kdy) return; g.position.set(x, y, HL + 0.35); g.rotation.y = l < 0 ? Math.PI : 0; const d = Math.abs(l); h.position.x = d; t.scale.x = d - 0.4; g.userData.l = l; };
}
function cedulka(n, text, barva) { const c = { misto: [0, 0, 0], kdy: false }; n.popisek(text, c.misto, barva, function () { this.misto.set(...c.misto); return c.kdy; }); return (misto, kdy) => { c.kdy = kdy; if (kdy) c.misto = doSceny(...misto); }; }

function postav(n, deje) {
	const mat = (id, barva, drsnost = 0.9) => n.material(id, barva, { kov: 0, drsnost });
	const naSvahu = (id) => { const g = n.skupina(id), v = new Group(); g.add(v); v.rotation.z = -U; v.position.set(...doSceny(0, 0, 0)); return v; };
	const sk = Object.fromEntries(popis.dily.map((d) => [d.id, naSvahu(d.id)]));
	const svah = n.efekt(new Group()); svah.rotation.z = -U; svah.position.set(...doSceny(0, 0, 0));
	const kvadr = (y0, y1) => new BoxGeometry(2 * D, y1 - y0, 2 * HL).translate(0, (y0 + y1) / 2, 0);
	// země s kamínky v řezu
	n.pridej('zeme', kvadr(-V.ZEME, 0), mat('zeme', '#7a5a3c'), { v: sk.zeme });
	const poloha = new Vector3(), otoceni = new Quaternion(), mira = new Vector3(), M = new Matrix4(), sklopeni = new Euler();
	const dej = (mesh, i, x, y, z, a, b, c, uhel = 0) => mesh.setMatrixAt(i, M.compose(poloha.set(x, y, z), otoceni.setFromEuler(sklopeni.set(0, uhel, 0)), mira.set(a, b, c)));
	const mnoho = (id, tvar, material, kolik, v) => { const m = new InstancedMesh(tvar, material, kolik); m.frustumCulled = false; n.pridej(id, m, null, { v }); return m; };
	const kaminky = mnoho('zeme', new IcosahedronGeometry(1, 0), mat('zeme', '#a58a6b'), 40, sk.zeme);
	for (let i = 0; i < 40; i++) { const r = 0.05 + 0.08 * V.nahoda(i); dej(kaminky, i, -D + 0.15 + (2 * D - 0.3) * V.nahoda(i + 50), -0.14 - (V.ZEME - 0.28) * V.nahoda(i + 90), HL, r, r * 0.7, 0.04); }

	/** Drobná zrnka těsně u sebe v předním řezu vrstvy. */
	const drobna = (id, dole, vys, barva, r, v) => {
		const mist = [], radku = Math.round(vys / (r * 1.75)), krokY = vys / radku;
		for (let j = 0; j < radku; j++) for (let x = -D + r + (j % 2) * r; x < D - r * 0.5; x += 2 * r) mist.push([x, dole + krokY * (j + 0.5)]);
		const m = mnoho(id, new IcosahedronGeometry(1, 1), mat(id, barva), mist.length, v);
		/** posun po svahu a horní okraj, nad kterým zrnka ještě nejsou */
		return (posun, vrch) => { mist.forEach(([x, y], i) => { const x1 = x + posun, je = x1 < D - r * 0.5 && y + r * 0.6 <= vrch; const q = je ? r : 1e-4; dej(m, i, Math.min(x1, D - r), Math.min(y, vrch), HL, q, q, je ? 0.05 : 1e-4); }); m.instanceMatrix.needsUpdate = true; };
	};
	n.pridej('pevna', kvadr(Y.pevna, Y.pevna + V.PEVNA), mat('pevna', '#a9cdec'), { v: sk.pevna });
	drobna('pevna', Y.pevna, V.PEVNA, '#d5e8f8', KULICKA, sk.pevna)(0, 99);
	// deska a nový sníh vyjíždějí z výřezu dolním okrajem: pravý konec stojí, levý se posouvá
	const vrstva = (id, b1, b2, dole, nejvic, r) => {
		const k = n.pridej(id, new BoxGeometry(1, 1, 2 * HL).translate(-0.5, 0.5, 0), mat(id, b1), { v: sk[id] }), z = drobna(id, dole, nejvic, b2, r, sk[id]); k.position.set(D, dole, 0);
		return (posun, vys) => { const l = 2 * D - posun; sk[id].visible = l > ZBYTEK && vys > 0.02; k.scale.set(Math.max(0.01, l), Math.max(0.01, vys), 1); z(posun, dole + vys); };
	};
	const deska = vrstva('deska', '#86bbe6', '#bcdcf5', Y.deska, V.DESKA, KULICKA), novy = vrstva('novy', '#e3f1fd', '#ffffff', Y.novy, V.NOVY[1], 0.13);

	// slabá vrstva: velká hranatá zrnka s mezerami, každé ze dvou půlek, aby mohlo prasknout
	const h = V.SLABA / 2, dolniTvar = new CylinderGeometry(0.27, 0.13, h, 6).toNonIndexed().translate(0, h / 2, 0), horniTvar = new CylinderGeometry(0.13, 0.27, h, 6).toNonIndexed().translate(0, -h / 2, 0);
	dolniTvar.computeVertexNormals(); horniTvar.computeVertexNormals();
	const zrnka = []; for (let i = 0; i < 16; i++) for (let j = 0; j < 7; j++) { const q = i * 7 + j; zrnka.push({ x: -D + 0.31 + i * 0.625 + (V.nahoda(q) - 0.5) * 0.06, z: -HL + 0.29 + j * 0.636 + (V.nahoda(q + 200) - 0.5) * 0.06, u: V.nahoda(q + 400) * 3 }); }
	const cele = mat('slaba', '#8f7ae5', 0.6), praskle = mat('slaba', '#f76707', 0.6), sada = (tvar, m) => mnoho('slaba', tvar, m, zrnka.length, sk.slaba);
	const dolni = [sada(dolniTvar, cele), sada(dolniTvar, praskle)], horni = [sada(horniTvar, cele), sada(horniTvar, praskle)];
	let prasklych = 0;
	const slaba = (q) => {
		prasklych = 0;
		zrnka.forEach(({ x, z, u }, i) => {
			const p = V.odZacatku(x, z) < q.prasklo, y = p ? 0.8 : 1, xh = x + q.posun, je = xh < D - 0.2, m = je ? q.horni : 0; // prasklé půlky od sebe odskočí
			if (p) prasklych++;
			for (const k of [0, 1]) {
				const ted = k === (p ? 1 : 0), a = ted ? 1 : 1e-4, b = ted && m > 0.02 ? 1 : 1e-4;
				dej(dolni[k], i, x, Y.slaba, z, a, a * y, a, u); dej(horni[k], i, Math.min(xh, D - 0.2), Y.deska - (b === 1 ? h * (1 - m) : 0), z, b, b * y * Math.max(m, 0.02), b, u);
			}
		});
		for (const m of [...dolni, ...horni]) m.instanceMatrix.needsUpdate = true;
	};

	// padající vločky (jen v obraze, nejdou vybrat)
	const VLOCEK = 90, vlocky = n.efekt(new InstancedMesh(new IcosahedronGeometry(1, 0), new MeshStandardMaterial({ color: '#5c9bd1', roughness: 1 }), VLOCEK)); vlocky.frustumCulled = false; vlocky.name = 'vlocky';
	const snez = (f, vrch, kdy) => {
		vlocky.visible = kdy; if (!kdy) return;
		for (let i = 0; i < VLOCEK; i++) { const v = V.vlocka(f, V.nahoda(i + 700)), [x, y, z] = doSceny(-D + 0.2 + (2 * D - 0.4) * V.nahoda(i + 800), vrch, -HL + 2 * HL * V.nahoda(i + 900)), r = v === null ? 1e-4 : 0.075; dej(vlocky, i, x, y + 1.7 * (v ?? 0), z, r, r, r, i); }
		vlocky.instanceMatrix.needsUpdate = true;
	};

	const tah = sipka(n, svah, BARVY.tah, 'sipka-tah'), drzi = sipka(n, svah, BARVY.drzi, 'sipka-drzi');
	const cTah = cedulka(n, 'tah dolů', BARVY.tah), cDrzi = cedulka(n, 'soudržnost a tření', BARVY.drzi), cTreni = cedulka(n, 'tření', BARVY.drzi), cPras = cedulka(n, 'prasklina', BARVY.prasklina);
	const pole = n.platno.closest('[data-m3]').querySelector('[data-la=stav]');
	// věty platí, i když je děj zrovna zastavený
	const VETY = { lezi: 'Sníh zatím leží. To neznamená, že je tu bezpečno.', praska: 'Ve slabé vrstvě je prasklina.', sjizdi: 'Slabá vrstva praskla a deska se utrhla.', pryc: 'Deska je pryč. Vrstva pod ní zůstala.', znovu: 'Na svah zase napadne sníh.' };
	let klic = '';

	return function obnov(s) {
		const slozeno = s.rozlozeni < 0.02; deje.rozlozeni = s.rozlozeni;
		if (!slozeno && (s.bezi || s.krok >= 0)) { s.cykly = Math.floor(s.cykly + 1e-3); s.faze = 0; } // dokud vrstvy nejsou u sebe, děj čeká na začátku
		const q = V.stav(s.faze), F = V.sily(q), sip = s.proud && slozeno, zbyva = 2 * D - q.posun;
		if (klic !== String(s.faze)) { klic = String(s.faze); deska(q.posun, q.deska); novy(q.posun, q.novy); slaba(q); }
		snez(s.faze, Y.deska + q.deska + q.novy, slozeno && (s.faze < 0.5 || q.doba === 'znovu'));
		const jePrasklina = q.doba === 'praska' && prasklych > 0, stoji = q.doba === 'lezi' || q.doba === 'praska', je = sip && (stoji || (q.doba === 'sjizdi' && zbyva > 4.4)), x0 = stoji ? 0 : D - zbyva / 2;
		tah(x0 + 0.2, Y.deska + 0.55, F.tah, je); drzi(x0 - 0.2, Y.deska + 0.1, -F.drzi, je);
		cTah([x0 + 0.2 + F.tah * 0.6, Y.novy + q.novy + 0.75, HL], je); cDrzi([x0 - 1.7, -0.75, HL + 0.3], je && stoji); cTreni([x0 - 1.2, -0.75, HL + 0.3], je && !stoji);
		cPras([2.4, Y.pevna - 0.45, HL + 0.3], slozeno && jePrasklina);
		deje.ted = { ...q, ...F, sipky: je, slozeno };
		const t = !slozeno ? 'Vrstvy jsou od sebe. Najdi tu s velkými zrnky.' : VETY[q.doba === 'sjizdi' && zbyva <= ZBYTEK ? 'pryc' : q.doba === 'praska' && !jePrasklina ? 'lezi' : q.doba];
		if (pole.textContent !== t) pole.textContent = t;
		return false;
	};
}

/** Záběr: krajní body vrstev složeného a rozloženého modelu. */
const zaberOd = (dole, vrch) => { const b = [-D, D].flatMap((x) => [dole, vrch].map((y) => doSceny(x, y, 0))); return [[0, 1].map((i) => Math.min(...b.map((q) => q[i]))).concat(-HL), [0, 1].map((i) => Math.max(...b.map((q) => q[i]))).concat(HL)]; };
const zmensi = (z, k) => { const s = z[0].map((x, i) => (x + z[1][i]) / 2); return z.map((r) => r.map((x, i) => s[i] + (x - s[i]) * k)); }; // rohy kvádru kolem šikmých vrstev jsou prázdné
const KRAJE = [zaberOd(-V.ZEME, Y.novy + V.NOVY[1] + 0.3), zmensi(zaberOd(-V.ZEME - 2.8, Y.novy + V.NOVY[0] + 2.8), 0.86)];

export function vytvorModel() {
	const deje = { rozlozeni: 0, stitky: Object.fromEntries(popis.dily.map((d) => [d.id, [0, 0, 0]])) };
	const pripoj = ({ scena }) => {
		const s = scena.stav, puvodni = scena.krok, rozloz = scena.rozloz, chod = scena.chod, celyCyklus = () => { s.cykly = Math.floor(s.cykly + 1e-3); };
		scena.rozloz = (t) => { if (t > 0) { chod(false); s.vykon = 0; celyCyklus(); s.faze = 0; } rozloz(t); };
		scena.chod = (b) => { if (b && s.rozlozeniCil > 0) rozloz(0); chod(b); };
		scena.krok = (i) => { scena.proud(popis.kroky[i].sily); celyCyklus(); puvodni(i); };
		// jmenovka patří k dolnímu konci vrstvy, ne nad střed nakloněného kvádru
		const vyska = { novy: Y.novy + 0.5, deska: Y.deska + 0.65, slaba: Y.slaba + 0.3, pevna: 0.3, zeme: -0.8 };
		popis.dily.forEach((d, i) => { const b = scena.boxDilu(d.id, 0), [x, y, z] = doSceny(D + 0.7, vyska[d.id], 0), stranou = 0.75 * (2 - i); /* ať se na nízkém displeji nekryjí */ deje.stitky[d.id].splice(0, 3, x + stranou - (b.min.x + b.max.x) / 2, y - b.max.y, z - (b.min.z + b.max.z) / 2); });
	};
	const zaber = () => KRAJE[0].map((r, i) => r.map((x, j) => x + (KRAJE[1][i][j] - x) * deje.rozlozeni));
	return { ...popis, dily: popis.dily.map((d) => ({ ...d, stitekPosun: deje.stitky[d.id] })), deje, postav: (n) => postav(n, deje), pripoj, rychlost: 1 / V.CYKLUS, otacekNaCyklus: 1, zaber };
}
export const model = vytvorModel();
