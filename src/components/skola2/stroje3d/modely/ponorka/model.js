// Ponorka s vyrovnávacími nádržemi: stavba 3D dílů a kreslení. Rozměry, objemy a pohyb počítá fyzika.js.
import { InstancedMesh, Mesh, Group, BoxGeometry, CylinderGeometry, ConeGeometry, ExtrudeGeometry, Shape, BufferGeometry, Float32BufferAttribute, MeshBasicMaterial, Matrix4, Quaternion, Vector3, Sphere, BackSide, DoubleSide, Color } from 'three';
import { TAU } from '../../jadro/tvary.js';
import * as F from './fyzika.js';
import { popis } from './popis.js';

const NASOBEK = 6; // uhel v jádru se za jeden děj otočí šestkrát
const SEDA = new Color('#ccd2d8'), W = F.SIRKA, D = F.HLOUBKA;
const barva = (id) => popis.dily.find((d) => d.id === id).barva;
const box = (x0, x1, y0, y1, z0, z1) => new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);

/** Síť z bodů po řádcích: `radku` × `sloupcu`, polohy se přepisují za chodu. */
function sit(casti) {
	const idx = []; let z = 0;
	for (const [r, c] of casti) { for (let i = 0; i < r - 1; i++) for (let j = 0; j < c - 1; j++) { const a = z + i * c + j; idx.push(a, a + 1, a + c, a + 1, a + c + 1, a + c); } z += r * c; }
	const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(new Float32Array(z * 3), 3)); g.setIndex(idx); return g;
}
const hotovo = (g) => { g.attributes.position.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere(); g.computeBoundingBox(); };

/** Zadní polovina obsahu nádrže mezi výškami dole a nahore (voda, nebo vzduch); s = strana ponorky. */
const PRUREZU = 44, OBLOUK = 32, prurezy = F.obrys(F.VLOZKA, F.STENA, F.A - F.VLOZKA, PRUREZU - 1);
const novyObsah = () => sit([[PRUREZU, OBLOUK], [PRUREZU, 2], [PRUREZU, 2], [PRUREZU, 2], [OBLOUK, 2]]);
function nastavObsah(g, s, dole, nahore) {
	const p = g.attributes.position; let q = 0; const bod = (x, y, z) => p.setXYZ(q++, s * x, y, z), z = (r, y) => -Math.sqrt(Math.max(0, r * r - y * y));
	const mez = prurezy.map(([x, r]) => [x, r, Math.min(r, Math.max(-r, dole)), Math.min(r, Math.max(-r, nahore))]);
	for (const [x, r, a, b] of mez) for (let j = 0; j < OBLOUK; j++) { const u0 = Math.asin(r ? a / r : 0), u1 = Math.asin(r ? b / r : 0), y = r * Math.sin(u0 + ((u1 - u0) * j) / (OBLOUK - 1)); bod(x, y, z(r, y)); }
	for (const [x, r, , b] of mez) { bod(x, b, z(r, b)); bod(x, b, 0); }
	for (const [x, r, a] of mez) { bod(x, a, z(r, a)); bod(x, a, 0); }
	for (const [x, , a, b] of mez) { bod(x, a, 0); bod(x, b, 0); }
	const [x, r, a, b] = mez[0]; for (let j = 0; j < OBLOUK; j++) { const u0 = Math.asin(a / r), u1 = Math.asin(b / r), y = r * Math.sin(u0 + ((u1 - u0) * j) / (OBLOUK - 1)); bod(x, y, z(r, y)); bod(x, y, 0); }
	hotovo(g);
}

let scenaApi = null, korenUi = null;

function postav(n) {
	const materialy = [], zaklad = n.material; n = { ...n, material: (id, b, o) => { const m = zaklad(id, b, o); materialy.push([id, m]); return m; } };
	const telesa = Object.fromEntries(['trup', 'nadrze', 'voda', 'vzduch'].map((id) => [id, n.skupina(id)]));
	// při rozložení jede každá nádrž i se svým obsahem na svou stranu
	const strany = Object.fromEntries(['nadrze', 'voda', 'vzduch'].map((id) => [id, Object.fromEntries([-1, 1].map((s) => [s, n.skupina(id, { v: telesa[id], rozlozeni: [s * F.ROZLOZENI.nadrze[0], 0, 0] })]))]));
	const pojmenuj = (nazev, m) => { m.name = nazev; return m; };

	// ── trup: dutý, v řezu bez přední poloviny ──
	const v = telesa.trup, plech = n.material('trup', barva('trup'), { kov: 0.1, drsnost: 0.45 }), tmavy = n.material('trup', '#c98a0c', { kov: 0.1, drsnost: 0.5 }), sklo = n.material('trup', '#22577a', { kov: 0.2, drsnost: 0.2 }), kov = n.material('trup', '#868e96', { kov: 0.6, drsnost: 0.4 });
	const skorapka = (o0, o1, x0, x1a, x1b) => [...F.obrys(o0, x0, x1a), ...F.obrys(o1, x0 === -F.A ? o1 - F.A : x0, x1b).reverse()];
	n.rotacni('trup', skorapka(0, F.PLAST, -F.A, F.A, F.A - F.PLAST), plech, { v, rez: true, dilku: 96 });
	const V = F.VEZ, vez = new Group(); vez.rotation.z = Math.PI / 2; v.add(vez); // osa x tvaru míří nahoru
	n.rotacni('trup', [[V.od, V.r - 0.05], [V.od, V.r], [V.vrch - V.zkos, V.r], [V.vrch, V.r - V.zkos], [V.vrch, 0], [V.vrch - 0.05, 0], [V.vrch - 0.05, V.r - 0.12], [V.vrch - 0.1, V.r - 0.05]], plech, { v: vez, rez: true });
	const K = F.KORMIDLO;
	// kormidla začínají až na povrchu trupu, dovnitř nádrže nesahají
	const kormidlo = (v0, v1) => { const t = new Shape(), kraj = F.obrys(0.02, 0.02 - F.A, K.x1, 16).reverse(); // od x1 ke špičce
		const nahore = v1 > 0, dole = v0 < 0; t.moveTo(K.x0, dole ? v0 : 0); if (dole) { t.lineTo(K.x1, v0); kraj.forEach(([x, r]) => t.lineTo(x, -r)); } else t.lineTo(0.02 - F.A, 0);
		if (nahore) { [...kraj].reverse().forEach(([x, r]) => t.lineTo(x, r)); t.lineTo(K.x1, v1); t.lineTo(K.x0, v1); } else t.lineTo(K.x0, 0); t.closePath();
		return new ExtrudeGeometry(t, { depth: K.tl, bevelEnabled: false }).translate(0, 0, -K.tl / 2); };
	n.pridej('trup', kormidlo(-K.vyska, K.vyska), tmavy, { v });
	n.pridej('trup', kormidlo(0, K.sirka).rotateX(-Math.PI / 2), tmavy, { v }); n.pridej('trup', kormidlo(-K.sirka, 0).rotateX(-Math.PI / 2), tmavy, { v, predni: true });
	n.pridej('trup', new CylinderGeometry(0.06, 0.06, 0.3, 16).rotateZ(Math.PI / 2).translate(-2.52, 0, 0), kov, { v });
	for (let i = 0; i < 3; i++) n.pridej('trup', box(-0.02, 0.02, 0.04, 0.4, -0.07, 0.07).rotateY(0.5).rotateX((i * TAU) / 3).translate(-2.63, 0, 0), kov, { v });
	for (const x of [-0.5, 0, 0.5]) for (const s of [-1, 1]) n.pridej('trup', new CylinderGeometry(0.13, 0.13, 0.05, 28).rotateX(Math.PI / 2).translate(x, 0.12, s * (Math.sqrt(F.polomer(x) ** 2 - 0.0144) + 0.0)), sklo, { v, predni: s > 0 });

	// ── vyrovnávací nádrže vpředu a vzadu ──
	const plechN = n.material('nadrze', barva('nadrze'), { kov: 0.25, drsnost: 0.5 }), otvor = n.material('nadrze', '#0b4a86', { kov: 0, drsnost: 0.7 }), rN = F.polomer(F.STENA, F.PLAST), OTVOR = 1.35;
	for (const s of [-1, 1]) {
		const p = [...F.obrys(F.PLAST, F.STENA - F.PREPAZKA, F.A - F.PLAST), ...F.obrys(F.VLOZKA, F.STENA, F.A - F.VLOZKA).reverse(), [F.STENA, 0], [F.STENA - F.PREPAZKA, 0]].map(([x, r]) => [s * x, r]);
		n.rotacni('nadrze', p, plechN, { v: strany.nadrze[s], rez: true, dilku: 96 });
		// otvor dole, kterým teče voda
		n.pridej('nadrze', box(s * OTVOR - 0.08, s * OTVOR + 0.08, -F.polomer(OTVOR) - 0.015, -F.polomer(OTVOR, F.VLOZKA) + 0.01, -0.08, 0.012), otvor, { v: strany.nadrze[s] });
	}
	const obsah = {}, pruhledne = [];
	for (const [id, kryti] of [['voda', 0.9], ['vzduch', 0.62]]) {
		const m = n.material(id, barva(id), { kov: 0, drsnost: 0.5, oboustranny: true }); pruhledne.push([m, kryti]);
		m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -8; // obsah leží přesně na stěně nádrže, bez posunu by zrnil
		obsah[id] = [-1, 1].map((s) => { const g = novyObsah(); nastavObsah(g, s, -1, 1); const o = pojmenuj(`${id}-${s < 0 ? 'vzadu' : 'vpredu'}`, n.pridej(id, g, m, { v: strany[id][s] })); o.renderOrder = 3; return { s, o }; });
	}

	// trup se při rozložení rozevře na přední a zadní půlku, zvedne se nad nádrže a zase se zavře
	const pulkyTrupu = []; v.traverse((o) => { if (!o.isMesh) return; o.geometry.computeBoundingBox(); const { min, max } = o.geometry.boundingBox; pulkyTrupu.push([o, o.material !== kov && max.z > 0.02 && min.z > -0.02 ? 1 : -1]); });
	const plynule = (a, b, t) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };

	// ── voda kolem a dno; v řezu bez přední poloviny ──
	const voda = n.material('more', '#4dabf7', { kov: 0, drsnost: 0.6 }); voda.side = BackSide; pruhledne.push([voda, 0.55]);
	const moreRez = pojmenuj('more-rez', n.pridej('more', box(-W, W, F.DNO + 0.015, 0, -D, 0), voda)), moreCele = pojmenuj('more-cele', n.pridej('more', box(-W, W, F.DNO + 0.015, 0, -D, D), voda));
	moreRez.renderOrder = moreCele.renderOrder = 1;
	const pisek = new MeshBasicMaterial({ color: '#d9c08a' }), pisekRez = new MeshBasicMaterial({ color: '#b89a5e' });
	const pisekVzadu = n.efekt(new Mesh(box(-W, W, F.DNO - 0.22, F.DNO, -D, 0), [pisekRez, pisekRez, pisek, pisekRez, pisekRez, pisekRez]));
	const pisekVpredu = n.efekt(new Mesh(box(-W, W, F.DNO - 0.22, F.DNO, 0, D), [pisekRez, pisekRez, pisek, pisekRez, pisekRez, pisekRez]));
	// hladina: má výřez tam, kde z vody kouká ponorka, aby nebyla vidět uvnitř trupu
	const X = 160, stanice = Array.from({ length: X }, (_, i) => -W + (2 * W * i) / (X - 1)), hladM = new MeshBasicMaterial({ color: '#339af0', transparent: true, opacity: 0.45, depthWrite: false, side: DoubleSide });
	const hladiny = [-1, 1].map((s) => { const o = n.efekt(new Mesh(sit([[X, 2]]), hladM)); o.name = 'hladina'; o.renderOrder = 2; return { s, g: o.geometry, o }; });
	const cary = [0, 1].map(() => n.efekt(new Mesh(new BoxGeometry(1, 0.035, 0.02).translate(0.5, 0, 0.005), new MeshBasicMaterial({ color: '#0b4a86' }))));

	// ── šipky: proud vody u otvorů a obě síly ──
	const VN = 3, proud = n.efekt(new InstancedMesh(new ConeGeometry(0.1, 0.24, 14), new MeshBasicMaterial({ color: '#0b4a86' }), 2 * VN)); proud.name = 'sipky-voda'; proud.frustumCulled = false; proud.boundingSphere = new Sphere(new Vector3(), 50);
	const m4 = new Matrix4(), bod = new Vector3(), kv = new Quaternion(), mer = new Vector3(), NAHORU = new Vector3(0, 1, 0), DOLU = new Vector3(0, -1, 0);
	const sila = (nazev, b, s) => {
		const g = n.efekt(new Group()), m = new MeshBasicMaterial({ color: b, depthTest: false, transparent: true }); g.name = nazev;
		const tyc = new Mesh(new CylinderGeometry(0.055, 0.055, 1, 16).translate(0, 0.5, 0), m), hrot = new Mesh(new ConeGeometry(0.15, 0.3, 20).translate(0, -0.15, 0), m);
		tyc.renderOrder = hrot.renderOrder = 10; g.add(tyc, hrot); g.rotation.z = s < 0 ? Math.PI : 0;
		return { g, delka(d) { tyc.scale.y = Math.max(0.01, d - 0.28); hrot.position.y = d; } };
	};
	const tihova = sila('sipka-tihova', '#c92a2a', -1), vztlakova = sila('sipka-vztlakova', '#2b8a3e', 1), DELKA = 1.5; // délka šipky, když je síla stejná jako tíha vytlačené vody
	// popisky jedou s ponorkou, proto je umisťuje model
	const vrstva = [], stitek = (b) => { const o = { text: '', b, el: null, misto: new Vector3(), vid: false }; vrstva.push(o); return o; };
	const lT = stitek('#c92a2a'), lV = stitek('#2b8a3e'), lP = stitek('#0b4a86'), lN = stitek('#2b2a26'); lT.text = 'tíhová síla'; lV.text = 'vztlaková síla';
	function popisky() {
		if (!scenaApi) return;
		const k = scenaApi.kamera, w = n.platno.clientWidth, h = n.platno.clientHeight; k.updateMatrixWorld();
		for (const o of vrstva) {
			if (!o.el) { o.el = document.createElement('span'); o.el.className = 'm3-sila'; o.el.style.color = o.b; korenUi.querySelector('.m3-popisky').append(o.el); }
			o.el.hidden = !o.vid; if (!o.vid) continue;
			if (o.el.textContent !== o.text) o.el.textContent = o.text;
			bod.copy(o.misto).project(k); const pul = o.el.offsetWidth / 2 + 3, x = ((bod.x + 1) / 2) * w, y = ((1 - bod.y) / 2) * h - o.el.offsetHeight / 2;
			o.el.style.transform = `translate(${Math.min(w - pul, Math.max(pul, x + (o.strana ?? 0) * (pul + 4))).toFixed(1)}px, ${Math.min(h - o.el.offsetHeight - 2, Math.max(2, y)).toFixed(1)}px) translateX(-50%)`;
		}
	}
	lT.strana = 1; lV.strana = -1; // vpravo nahoře jsou tlačítka lupy, vlevo dole popisek proudu
	let pole = null; const cislo = (x) => String(x).replace(/\B(?=(\d{3})+$)/g, '\u00a0');
	function panel(p) {
		if (!korenUi) return;
		pole ??= Object.fromEntries([...korenUi.querySelectorAll('[data-p]')].map((e) => [e.dataset.p, e]));
		const nove = { kg: `${cislo(p.kg)} kg`, hustota: `${cislo(p.hustota)} kg/m³`, soud: p.hustota < F.VODA ? 'menší než' : p.hustota > F.VODA ? 'větší než' : 'stejná jako' };
		for (const k in nove) if (pole[k].textContent !== nove[k]) pole[k].textContent = nove[k];
	}

	const dno = [pisek, pisekRez]; let minule = null, hladinaTed = null, stala = true;
	return function obnov(s) {
		const roz = s.rozlozeni, slozeno = roz < 0.02, rozlozeno = roz > 0.98, okoli = Math.max(0, 1 - roz * 5); // voda kolem a dno při rozkládání zmizí
		if (s.vykon > 0 && (rozlozeno || (slozeno && stala))) { const t = s.faze * F.DOBA, t2 = rozlozeno ? F.dalsiRuch(t, stala) : F.hnedRuch(t); if (t2 !== t) { s.cykly += (t2 - t) / F.DOBA; s.faze = s.cykly % 1; } }
		stala = !(s.vykon > 0);
		const p = F.ponorka(s.faze), hybe = s.vykon > 0 || (minule !== null && s.cykly !== minule); minule = s.cykly;
		const k = model.kroky[s.krok], vKroku = !!k && s.faze >= k.faze[0] - 1e-6 && s.faze <= k.stoj + 1e-6;
		// šipky a jejich popisky jen za chodu a v právě ukazovaném kroku; při dojíždění na začátek kroku a po Zastavit ne
		const ukaz = (slozeno || rozlozeno) && (k ? vKroku : s.vykon > 0);
		for (const g of Object.values(telesa)) g.position.y = p.y * (1 - roz);
		telesa.trup.position.y += F.ROZLOZENI.trup[1] * (plynule(0.15, 0.85, roz) - roz);
		const rozevreni = 1.2 * plynule(0, 0.2, roz) * (1 - plynule(0.8, 1, roz)); for (const [o, strana] of pulkyTrupu) o.position.z = strana * rozevreni;
		if (hladinaTed !== p.hladina) {
			hladinaTed = p.hladina;
			for (const { s: str, o } of obsah.voda) { o.visible = p.f > 0; if (o.visible) nastavObsah(o.geometry, str, -1, p.hladina); }
			for (const { s: str, o } of obsah.vzduch) { o.visible = p.f < 1; if (o.visible) nastavObsah(o.geometry, str, p.hladina, 1); }
		}
		// jádro nevybrané díly silně zešedí; v krocích stačí méně a voda ani vzduch nesmějí zoranžovět
		for (const [m, kryti] of pruhledne) { if (!m.transparent) { m.transparent = true; m.needsUpdate = true; } m.opacity = m === voda ? kryti * okoli : kryti; m.depthWrite = m !== voda; }
		hladM.opacity = 0.45 * okoli; for (const m of dno) { m.transparent = okoli < 1; m.opacity = okoli; }
		for (const [id, m] of scenaApi ? [...scenaApi.dily].flatMap(([i, d]) => d.materialy.map((x) => [i, x])) : materialy) { if (s.krok >= 0 && !s.vybrane.includes(id)) m.color.copy(m.userData.barva).lerp(SEDA, 0.15); if (id === 'voda' || id === 'vzduch' || id === 'more') m.emissiveIntensity = 0; }
		moreRez.visible = s.rez && okoli > 0; moreCele.visible = !s.rez && okoli > 0; pisekVzadu.visible = okoli > 0; pisekVpredu.visible = !s.rez && okoli > 0;
		// hladina kolem ponorky
		let x0 = null, x1 = null;
		const pul = stanice.map((x) => { const z = F.polosirka(x, -p.y); if (z > 0) { x0 ??= x; x1 = x; } return z; });
		for (const { s: str, g, o } of hladiny) { o.visible = okoli > 0 && (str < 0 || !s.rez); const a = g.attributes.position; stanice.forEach((x, i) => { a.setXYZ(2 * i, x, 0, str * Math.min(D, pul[i])); a.setXYZ(2 * i + 1, x, 0, str * D); }); hotovo(g); }
		for (const [i, [a, b]] of [[-W, x0 ?? W], [x1 ?? W, W]].entries()) { cary[i].visible = b - a > 0.01; cary[i].position.set(a, 0, s.rez ? 0 : D); cary[i].scale.x = Math.max(0.01, b - a); if (!s.rez) { cary[i].visible = i === 0; cary[i].scale.x = 2 * W; } if (!slozeno) cary[i].visible = false; }

		const yN = p.y * (1 - roz) + F.ROZLOZENI.nadrze[1] * roz, xN = OTVOR + F.ROZLOZENI.nadrze[0] * roz; // kde jsou teď nádrže
		const tece = ukaz && hybe && Math.abs(p.tok) > 0.01; proud.visible = tece;
		if (tece) {
			const dovnitr = p.tok > 0, dole = yN - F.polomer(OTVOR), DRAHA = 0.75; kv.setFromUnitVectors(NAHORU, dovnitr ? NAHORU : DOLU);
			for (let i = 0; i < 2 * VN; i++) { const q = (((i % VN) / VN + p.t * 0.7) % 1), y = dovnitr ? dole - DRAHA * (1 - q) : dole - DRAHA * q; mer.setScalar(Math.min(1, q / 0.15, (1 - q) / 0.15) * Math.min(1, 0.4 + Math.abs(p.tok) * 3)); proud.setMatrixAt(i, m4.compose(bod.set(i < VN ? -xN : xN, y - 0.1, 0.08), kv, mer)); }
			proud.instanceMatrix.needsUpdate = true;
		}
		lP.vid = tece; lP.text = p.tok > 0 ? 'voda přitéká' : 'voda odtéká';
		tihova.g.visible = vztlakova.g.visible = lT.vid = lV.vid = ukaz && slozeno;
		tihova.g.position.set(0, p.y, 0.05); vztlakova.g.position.set(0, p.y, 0.05); tihova.delka(DELKA * p.tihova); vztlakova.delka(DELKA * p.vztlakova);
		lT.misto.set(0.12, p.y - DELKA * p.tihova + 0.1, 0.05); lV.misto.set(-0.12, p.y + DELKA * p.vztlakova - 0.05, 0.05);
		if (tece) lP.misto.set(-xN - 0.3 - 0.9 * roz, yN - 1.55 + 0.2 * roz, 0);
		// vybraný díl v nádržích právě není: řekne to popisek, jinak by voda i vzduch vypadaly stejně
		const chybi = s.krok >= 0 ? '' : s.vybrane.includes('voda') && p.f <= 0 ? 'voda tu teď není' : s.vybrane.includes('vzduch') && p.f >= 1 ? 'vzduch tu teď není' : s.vybrane.includes('more') && !slozeno ? 'voda je kolem složené ponorky' : '';
		lN.vid = !!chybi; lN.text = chybi; if (s.vybrane.includes('more')) lN.misto.set(0, yN - 2.2, 0.05); else lN.misto.set(xN + 0.1, yN, 0.05);
		korenUi?.classList.toggle('bez-voda', p.f <= 0); korenUi?.classList.toggle('bez-vzduch', p.f >= 1); // co v nádržích není, nemá jmenovku
		popisky(); panel(p); model.ted = p;
		return hybe && !(s.vykon > 0); // po dojetí kroku ještě jeden snímek v klidu, aby nezůstaly svítit šipky proudu
	};
}

export const model = {
	...popis, postav, rychlost: NASOBEK / F.DOBA, otacekNaCyklus: NASOBEK,
	zaber() { // složená ponorka s vodou kolem, rozložená jen díly
		const t = scenaApi?.stav.rozlozeni ?? 0, mezi = (a, b) => a.map((x, i) => x + (b[i] - x) * t);
		return [mezi([-W, F.DNO - 0.22, -D * 0.6], [-3.55, -2.75, -0.4]), mezi([W, scenaApi && scenaApi.renderer.domElement.clientWidth < 500 ? 1.9 : 1.35, scenaApi && !scenaApi.stav.rez ? D : 0], [3.55, 2.67, 0.4])];
	},
	pripoj({ koren, scena }) { korenUi = koren; scenaApi = scena; scena.budik(); },
	uklid() { korenUi = scenaApi = null; },
};
