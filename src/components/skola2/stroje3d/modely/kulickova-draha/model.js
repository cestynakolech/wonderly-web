// Kuličková dráha: stavba 3D dílů a kreslení. Kde kulička je a kolik má energie, počítá draha.js.
import { Mesh, Group, BoxGeometry, CylinderGeometry, ConeGeometry, SphereGeometry, TorusGeometry, TubeGeometry, ExtrudeGeometry, BufferGeometry, Float32BufferAttribute, CatmullRomCurve3, Shape, MeshBasicMaterial, MeshStandardMaterial, Vector3, BackSide } from 'three';
import * as K from './draha.js';
import { modelGalileo } from './galileo-model.js';
import { popisPro, energie, BARVY, DOLU } from './popis.js';

const TAU = Math.PI * 2, OSA = new Vector3(0, 1, 0), R = K.R, SPODEK = -R - 0.3, BOK = 0.45;
const RYCHLOST = 1.8 / Math.sqrt((2 * K.G * 4) / K.VALENI); // délka oranžové šipky na 1 m/s: z výšky 4 m má 1,8 dílku

function postav(n, popis, deje) {
	const d = K.DRAHY[popis.vychoziNastaveni.draha], pruzna = !!d.pruzina, barva = (id) => popis.dily.find((q) => q.id === id).barva;

	// ── dráha: dřevěný profil, po stranách dva kovové pruty ──
	const useky = pruzna ? [['draha', d.od, 4.55]] : [['start', d.od, -d.udoli], ['hrbol', -d.udoli, d.udoli], ['cil', d.udoli, d.do]];
	const ocel = {};
	for (const [id, a, b] of useky) {
		const dilku = Math.ceil((b - a) * 14), vrch = Array.from({ length: dilku + 1 }, (_, i) => K.povrch(d, a + ((b - a) * i) / dilku));
		const tvar = new Shape(); tvar.moveTo(vrch[0][0], SPODEK); for (const [x, y] of vrch) tvar.lineTo(x, y); tvar.lineTo(vrch[dilku][0], SPODEK); tvar.closePath();
		n.pridej(id, new ExtrudeGeometry(tvar, { depth: 2 * BOK, bevelEnabled: false }).translate(0, 0, -BOK), n.material(id, barva(id), { kov: 0, drsnost: 0.8 }));
		ocel[id] = n.material(id, '#868e96', { kov: 0.6, drsnost: 0.35 });
		const osa = (z) => new CatmullRomCurve3(Array.from({ length: Math.ceil(dilku / 3) + 1 }, (_, i, q) => { const [x, y] = K.povrch(d, a + ((b - a) * i) / Math.ceil(dilku / 3), 0.06); return new Vector3(x, y, z); }));
		for (const z of [-0.36, 0.36]) n.pridej(id, new TubeGeometry(osa(z), dilku * 2, 0.045, 8), ocel[id]);
	}
	const delkaStolu = d.do - d.od + (pruzna ? 2.1 : 0.6), stul = n.efekt(new Mesh(new BoxGeometry(delkaStolu, 0.12, 1.7), new MeshStandardMaterial({ color: '#8a6238', roughness: 0.9 }))); stul.name = 'stul';
	stul.position.set((d.do + d.od) / 2 + (pruzna ? 0.75 : 0), SPODEK - 0.06, 0);

	// ── kulička: fialová 1 kg, tmavá 2 kg; dva pruhy ukazují, že se valí ──
	const kulicka = n.skupina('kulicka'), mKoule = n.material('kulicka', '#5f3dc4', { kov: 0.1, drsnost: 0.35 }), mPruh = n.material('kulicka', '#f1f3f5', { kov: 0.1, drsnost: 0.5 }); kulicka.name = 'kulicka';
	n.pridej('kulicka', new SphereGeometry(R, 40, 28), mKoule, { v: kulicka });
	for (const u of [0, TAU / 4]) n.pridej('kulicka', new TorusGeometry(R - 0.02, 0.045, 10, 48).rotateY(TAU / 4).rotateZ(u), mPruh, { v: kulicka });
	n.tukaci('kulicka', new SphereGeometry(0.5, 16, 12), { v: kulicka });
	const obrys = n.efekt(new Mesh(new SphereGeometry(R * 1.28, 32, 20), new MeshBasicMaterial({ color: '#ff7a00', side: BackSide }))); // vybraná kulička má oranžový obrys

	// ── zarážka drží kuličku na startu, než ji pustíme ──
	const zarazka = n.efekt(new Mesh(new BoxGeometry(0.09, 0.42, 0.62), new MeshStandardMaterial({ color: '#5c6773', roughness: 0.5 })));

	// ── pružina: drát se při stlačení neplacatí, počítá se znovu ──
	let pero = null, talir = null;
	if (pruzna) {
		const P = d.pruzina, zelena = n.material('pruzina', barva('pruzina'), { kov: 0.3, drsnost: 0.4 }), seda = n.material('pruzina', '#495057', { kov: 0.4, drsnost: 0.5 }), celo = P.x + R, stena = celo + P.delka;
		const N = 180, O = 8, ZAVITU = 6, DRAT = 0.06, r = 0.27, g = new BufferGeometry(), idx = [];
		for (let i = 0; i < N; i++) for (let j = 0; j < O; j++) { const a = i * O + j, b = i * O + ((j + 1) % O); idx.push(a, b, a + O, b, b + O, a + O); }
		for (const k of ['position', 'normal']) g.setAttribute(k, new Float32BufferAttribute(new Float32Array((N + 1) * O * 3), 3)); g.setIndex(idx);
		pero = (stlaceni) => {
			const x0 = celo + stlaceni + 0.1, l = stena - x0, p = g.attributes.position, q = g.attributes.normal, st = l / (ZAVITU * TAU), dl = Math.hypot(st, r);
			for (let i = 0; i <= N; i++) { const u = (i / N) * ZAVITU * TAU, c = Math.cos(u), s = Math.sin(u);
				for (let j = 0; j < O; j++) { const f = (j / O) * TAU, a = Math.cos(f), b = Math.sin(f), v = [(-b * r) / dl, a * c - (b * st * s) / dl, a * s + (b * st * c) / dl], k = i * O + j; // a = od osy, b = kolmo na drát i na osu
					q.setXYZ(k, ...v); p.setXYZ(k, x0 + (l * i) / N + DRAT * v[0], r * c + DRAT * v[1], r * s + DRAT * v[2]); } }
			p.needsUpdate = q.needsUpdate = true; g.computeBoundingSphere(); g.computeBoundingBox();
		};
		pero(0); n.pridej('pruzina', g, zelena).name = 'pero';
		talir = n.skupina('pruzina'); talir.name = 'talir'; n.pridej('pruzina', new CylinderGeometry(0.33, 0.33, 0.1, 32).rotateZ(TAU / 4).translate(celo + 0.05, 0, 0), seda, { v: talir });
		n.pridej('pruzina', new BoxGeometry(0.2, 0.95, 0.9).translate(stena + 0.1, 0.17, 0), seda);
	}

	// ── měřítko výšky a čára, podle které se výška porovnává ──
	const teckovana = (x0, x1, y, z, b) => { const g = n.efekt(new Group()), m = new MeshBasicMaterial({ color: b }); for (let x = x0; x < x1; x += 0.3) { const c = new Mesh(new BoxGeometry(Math.min(0.17, x1 - x), 0.03, 0.03), m); c.position.set(x + 0.085, y, z); g.add(c); } return g; };
	let caraStartu = null, slozeno = true; const cary = [], cisla = [];
	const mStart = [0, 0, 0];
	if (pruzna) {
		const x = 4.75, m = n.material('meritko', barva('meritko'), { kov: 0, drsnost: 0.7 }), tm = n.material('meritko', '#1864ab', { kov: 0, drsnost: 0.7 });
		n.pridej('meritko', new BoxGeometry(0.22, 4.35 - SPODEK, 0.12).translate(x, (4.35 + SPODEK) / 2, 0), m);
		for (let h = 0; h <= 4; h++) { n.pridej('meritko', new BoxGeometry(0.34, 0.06, 0.16).translate(x, h, 0), tm); if (h) { cary.push(teckovana(K.misto(d, 1, 10 * h, -1), x, h, -0.5, '#868e96')); const c = [x + 0.62, h, 0]; cisla.push([c, c[0]]); n.popisek(h + ' m', c, '#1864ab', function () { this.misto.set(...c); return true; }); } }
	} else {
		caraStartu = { 10: teckovana(d.od, d.do, d.meritko, 0.5, '#495057'), 4: teckovana(-5.1, d.do, 0.4 * d.meritko, 0.5, '#495057') };
		n.popisek('výška startu', mStart, '#2b2a26', function () { this.misto.set(...mStart); return slozeno; });
	}

	// ── šipky: modrá = výška, oranžová = rychlost; délky jsou z výpočtu ──
	const sipka = (b, r, obe) => {
		const g = n.efekt(new Group()), m = new MeshBasicMaterial({ color: b }), t = new Mesh(new CylinderGeometry(r, r, 1, 12).translate(0, 0.5, 0), m), h = [new Mesh(new ConeGeometry(r * 3, r * 6.4, 16).translate(0, -r * 3.2, 0), m), obe && new Mesh(new ConeGeometry(r * 3, r * 6.4, 16).rotateX(Math.PI).translate(0, r * 3.2, 0), m)].filter(Boolean); g.add(t, ...h);
		return { g, dej(a, smer, l) { const k = Math.min(1, l / (r * (obe ? 14 : 8))), hl = r * 6.4 * k; g.visible = l > 0.06; g.position.set(...a); g.quaternion.setFromUnitVectors(OSA, smer); h.forEach((q) => q.scale.setScalar(k)); h[0].position.y = l; t.position.y = obe ? hl * 0.9 : 0; t.scale.y = Math.max(1e-3, l - hl * (obe ? 1.8 : 0.9)); } };
	};
	const sVyska = sipka(BARVY.ep, 0.045, true), sRychlost = sipka(BARVY.ek, 0.06), sDuch = sipka('#f59f00', 0.045);
	const mHmotnost = [0, 0, 0], mR = [0, 0, 0], mD = [0, 0, 0];
	const naSipce = (text, misto, kdy) => n.popisek(text, misto, '#a33b00', function (s) { this.misto.set(...misto); return misto[1] > -50 && s.proud && kdy(popis.kroky[s.krok]?.sipky); });
	if (pruzna) {
		for (const m of [1, 2]) n.popisek(m + ' kg', mHmotnost, '#2b2a26', function () { this.misto.set(...mHmotnost); return slozeno && deje.n.m === m && deje.stav.start; });
		naSipce('ze 4 m', mR, (q) => q?.[0] === 4); naSipce('z 1 m', mR, (q) => q?.[0] === 1); naSipce('z 1 m', mD, (q) => q?.[1] === 1);
	}

	const koren = n.platno.closest('[data-m3]'), pole = Object.fromEntries(['ep', 'ek', 'epr', 'q', 'celkem'].map((k) => [k, koren.querySelector(`[data-kd=${k}]`)])), pruh = Object.fromEntries(['ep', 'ek', 'epr', 'q'].map((k) => [k, koren.querySelector(`[data-kd-pruh=${k}]`)]));
	const tlacitka = ['h', 'e', 'm'].flatMap((k) => [...koren.querySelectorAll(`[data-kd-${k}]`)].map((b) => [k, b])), skupiny = [...koren.querySelectorAll('[data-kd-volba]')];
	let krok = -1, varianta = null, hotovo = false; const tecna = new Vector3();
	return function obnov(s) {
		// ── rozložení: dokud díly nejsou zpátky u sebe, kulička čeká na začátku jízdy ──
		const K0 = popis.kroky[s.krok]; slozeno = s.rozlozeni < 0.02; deje.rozlozeni = s.rozlozeni;
		if ((!slozeno && (s.bezi || K0)) || K0?.stoj === 0) { const f = K0?.faze[0] ?? 0; s.cykly = Math.floor(s.cykly + 1e-3) + f; s.faze = f; } // i krok, ve kterém kulička jen stojí na startu
		stul.position.y = SPODEK - 0.06 + DOLU * s.rozlozeni; stul.scale.x = 1 + ((pruzna ? 0 : 1.4) * s.rozlozeni) / delkaStolu;
		for (const c of cary) c.visible = slozeno;
		for (const [c, x] of cisla) c[0] = x + popis.dily.find((q) => q.id === 'meritko').rozlozeni[0] * s.rozlozeni;
		// ── volby: krok si nastaví svoje, změna přepínače vrátí kuličku na start ──
		if (s.krok !== krok) { krok = s.krok; if (krok >= 0) Object.assign(deje.n, popis.kroky[krok].nastav); }
		if (s.varianta !== varianta) {
			varianta = s.varianta; hotovo = false;
			if (pruzna) deje.n.z = varianta; else deje.n.treni = varianta === 'treni';
		}
		// ── s třením děj skončí: kulička zůstane stát, další spuštění ji vrátí na start ──
		if (deje.n.treni && s.bezi) {
			if (hotovo) { hotovo = false; s.cykly = Math.ceil(s.cykly); s.faze = 0; }
			else if (s.faze >= K.KONEC + 0.01) { hotovo = true; s.bezi = false; s.vykon = 0; s.cykly = Math.floor(s.cykly) + 0.985; s.faze = 0.985; }
		} else if (deje.n.treni) { if (s.faze >= K.KONEC) { hotovo = true; s.vykon = 0; } else hotovo = false; }
		const E = energie(deje.n), q = (deje.stav = K.stav({ ...deje.n, E }, s.faze)); deje.E = E; deje.cyklus = K.dej({ ...deje.n, E }).cyklus;

		// ── kulička a šipky ──
		const k = d.dy(q.x), nn = Math.hypot(1, k), tezka = deje.n.m === 2, naHore = s.vybrane.includes('kulicka');
		kulicka.position.set(q.x, q.y, 0); kulicka.rotation.z = (-q.s * d.meritko) / R;
		mKoule.color.set(tezka ? '#343a40' : '#5f3dc4'); mPruh.color.set('#f1f3f5'); // barva patří hmotnosti, výběr ukáže obrys
		mKoule.emissiveIntensity = mPruh.emissiveIntensity = 0;
		obrys.visible = naHore; obrys.position.copy(kulicka.position);
		const [px, py] = K.povrch(d, q.x), stran = deje.n.z === 'pruzina' ? -1 : 1;
		zarazka.visible = slozeno && q.start && !(pruzna && deje.n.z === 'pruzina'); zarazka.position.set(q.x + (stran * (R + 0.05)) / nn, q.y + (stran * (R + 0.05) * k) / nn - 0.12, 0); zarazka.rotation.z = Math.atan(k);
		if (pero) { pero(q.stlaceni); talir.position.x = q.stlaceni; }
		sVyska.dej([q.x, 0, 0.62], OSA, q.y); sVyska.g.visible &&= s.proud && slozeno;
		tecna.set(q.smer / nn, (q.smer * k) / nn, 0); const nad = [(-k / nn), 1 / nn], l = q.v * RYCHLOST, od = (o) => [q.x + nad[0] * o, q.y + nad[1] * o, 0];
		sRychlost.dej(od(0.52), tecna, l); sRychlost.g.visible &&= s.proud && slozeno;
		const sipky = popis.kroky[s.krok]?.sipky, stoji = s.krok >= 0 && Math.abs(s.faze - popis.kroky[s.krok].stoj) < 2e-4 && slozeno; // až kulička dojede (jádro krok končí 1e-4 před cílem)
		const lD = sipky?.[1] ? Math.sqrt((2 * K.G * sipky[1]) / K.VALENI) * RYCHLOST : 0; sDuch.dej(od(1.3), tecna, lD); sDuch.g.visible &&= s.proud && stoji;
		mHmotnost.splice(0, 3, q.x, q.y + 0.72, 0);
		const pod = stoji ? 0 : -99; mR.splice(0, 3, q.x + l + 0.95, q.y + 0.62 + pod, 0); mD.splice(0, 3, q.x + lD + 0.95, q.y + 1.7 + pod, 0);
		if (deje.box) deje.stitek.splice(0, 3, q.x - (deje.box.min.x + deje.box.max.x) / 2, q.y + R - deje.box.max.y, 0); // jmenovka jde s kuličkou, ne se středem celé jízdy
		for (const [id, x] of [['start', -0.6], ['cil', 0.6]]) deje.kraje[id].splice(0, 2, x * s.rozlozeni, 1.4 * s.rozlozeni); // rozložené: jmenovka leží na svém dílu, ne pod tlačítky lupy
		if (caraStartu) { for (const [e, c] of Object.entries(caraStartu)) c.visible = slozeno && Number(e) === E; mStart.splice(0, 3, 0, d.meritko * E / 10 + (E === 10 ? 0.3 : 0.5), 0.5); }
		for (const [m, o] of Object.entries(ocel)) if (!s.vybrane.includes(m)) o.emissiveIntensity = 0;

		// ── čísla a pruh energie ──
		const casti = pruzna ? { ep: q.Ep, ek: q.Ek, epr: q.Epr } : { ep: q.Ep, ek: q.Ek, q: q.Q }, J = K.cele(Object.values(casti), E); deje.J = J;
		Object.entries(casti).forEach(([id, v], i) => { const t = J[i] + ' J'; if (pole[id].textContent !== t) pole[id].textContent = t; pruh[id].style.width = ((100 * v) / popis.plny).toFixed(2) + '%'; });
		if (pole.celkem.textContent !== E + ' J') pole.celkem.textContent = E + ' J';
		for (const [v, b] of tlacitka) { const p = String(Number(b.getAttribute('data-kd-' + v)) === deje.n[v]); if (b.getAttribute('aria-pressed') !== p) b.setAttribute('aria-pressed', p); }
		if (pruzna) for (const g of skupiny) { const jak = g.dataset.kdVolba; if (jak !== 'm') g.hidden = (jak === 'h') !== (deje.n.z === 'vyska'); }
		return false;
	};
}

export function modelPro(nastaveni = 'energie') {
	if (nastaveni === 'galileo') return modelGalileo();
	const popis = popisPro(nastaveni), deje = { n: { ...popis.vychoziNastaveni }, stav: { start: true }, E: 0, J: [], cyklus: 8, rozlozeni: 0, stitek: [0, 0, 0], kraje: { start: [0, 0, 0], cil: [0, 0, 0] } };
	/** Volby pod modelem a skok na začátek kroku, aby kulička nejela přes celý děj. */
	const pripoj = ({ koren, scena, karta }) => {
		const s = scena.stav, puvodni = scena.krok, rozloz = scena.rozloz, chod = scena.chod, prepni = scena.varianta;
		deje.box = scena.boxDilu('kulicka', 0);
		scena.rozloz = (t) => { if (t > 0) { chod(false); s.vykon = 0; s.cykly = Math.floor(s.cykly + 1e-3); } rozloz(t); }; // rozebraná dráha nejede, kulička se vrátí na začátek
		scena.chod = (b) => { if (b && s.rozlozeniCil > 0) rozloz(0); chod(b); }; // Pustit kuličku dráhu nejdřív složí
		scena.krok = (i) => { s.cykly = Math.floor(s.cykly + 1e-3) + popis.kroky[i].faze[0]; puvodni(i); };
		scena.varianta = (id) => { const jina = id !== s.varianta; prepni(id); if (jina && s.krok < 0) { scena.chod(false); s.vykon = 0; s.cykly = Math.floor(s.cykly + 1e-3); s.faze = 0; } }; // přepínač vrátí kuličku na start hned, takže po probuzení může zase jet
		koren.addEventListener('click', (e) => {
			for (const k of ['h', 'e', 'm']) { const b = e.target.closest(`[data-kd-${k}]`); if (!b) continue;
				scena.vyber(null); deje.n[k] = Number(b.getAttribute('data-kd-' + k)); scena.chod(false); s.vykon = 0; s.cykly = Math.floor(s.cykly + 1e-3); scena.budik(); karta(); }
		}, true);
	};
	const zaber = (a, b) => a.map((r, i) => r.map((v, j) => v + (b[i][j] - v) * deje.rozlozeni)); // záběr složený a rozložený
	return { ...popis, dily: popis.dily.map((d) => (d.id === 'kulicka' ? { ...d, stitekPosun: deje.stitek } : deje.kraje[d.id] ? { ...d, stitekPosun: deje.kraje[d.id] } : d)), deje, postav: (n) => postav(n, popis, deje), pripoj, get rychlost() { return 1 / deje.cyklus; }, otacekNaCyklus: 1, zaber: () => (nastaveni === 'zachovani' ? zaber([[-5.85, -0.72, -0.8], [5.85, 3.2, 0.8]], [[-6.75, -1.72, -0.8], [6.75, 3.2, 0.8]]) : zaber([[-5.15, -0.72, -0.8], [5.6, 5.05, 0.8]], [[-5.15, -1.72, -0.8], [8.7, 5.05, 0.8]])) };
}
export const model = modelPro();
