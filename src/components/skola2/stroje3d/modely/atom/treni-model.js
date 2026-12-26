// Nastavení „tření“: stavba 3D dílů a kreslení. Polohy a počty počítá treni.js.
import { Mesh, SphereGeometry, BoxGeometry, CylinderGeometry, BufferGeometry, Float32BufferAttribute, MeshBasicMaterial, Group, Vector3, BackSide } from 'three';
import * as F from './treni.js';
import { kulicky } from './kulicky.js';
import { popis, oziv, STAVY } from './treni-popis.js';

const DILKU = 26, HRAN = 6, TLOUSTKA = 0.034;
/** Pramen vlasů jako tenká trubička, kterou jde ohýbat. */
function vlas(i) {
	const g = new BufferGeometry(), idx = []; g.setAttribute('position', new Float32BufferAttribute(new Float32Array((DILKU + 1) * HRAN * 3), 3));
	for (let a = 0; a < DILKU; a++) for (let b = 0; b < HRAN; b++) { const p = a * HRAN + b, q = a * HRAN + ((b + 1) % HRAN); idx.push(p, p + HRAN, q, q, p + HRAN, q + HRAN); }
	g.setIndex(idx);
	g.ohni = (zved) => { const m = g.attributes.position; for (let a = 0; a <= DILKU; a++) { const [x, y, z] = F.pramen(i, a / DILKU, zved); for (let b = 0; b < HRAN; b++) { const u = (b / HRAN) * 2 * Math.PI; m.setXYZ(a * HRAN + b, x, y + TLOUSTKA * Math.cos(u), z - TLOUSTKA * Math.sin(u)); } } m.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere(); };
	g.ohni(0); return g;
}

function postav(n, st) {
	const K = kulicky(n, { protony: F.R_NUKLEON, neutrony: F.R_NUKLEON, elektrony: F.R_ELEKTRON }), dej = (st.dej = F.vytvorDej(st.nabito));
	// ── dva atomy ──
	const mlha = K.material('obal', '#3f8fd0', 1), koule = new SphereGeometry(F.R_OBAL, 56, 36); mlha.side = BackSide;
	const obaly = F.STREDY.map((c) => {
		for (const q of F.nukleony) K.castice(q.proton ? 'protony' : 'neutrony', q.misto.map((x, k) => x + c[k]));
		const m = new Mesh(koule, mlha); m.position.set(...c); n.pridej('obal', m, null).raycast = () => {}; n.tukaci('obal', koule.clone().translate(...c)); return m;
	});
	const elektrony = [0, 1].flatMap((a) => Array.from({ length: F.NEUTRAL }, (_, i) => ({ a, i, g: K.castice('elektrony') })));
	// ── vlasy a hřeben ──
	const hneda = n.material('vlasy', '#7a4a1f', { kov: 0, drsnost: 0.6 }), vlasy = Array.from({ length: F.VLASY.pramenu }, (_, i) => vlas(i));
	for (const g of vlasy) n.pridej('vlasy', new Mesh(g, hneda), null).frustumCulled = false;
	n.tukaci('vlasy', new BoxGeometry(F.VLASY.delka, 1.5, 0.3).translate(F.VLASY.od + F.VLASY.delka / 2, F.VLASY.y - 0.1, -0.2));
	const zelena = n.material('hreben', '#2f9e44', { kov: 0.05, drsnost: 0.4 }), hreben = n.skupina('hreben');
	n.pridej('hreben', new BoxGeometry(0.2, 1.75, 0.42).translate(0, 0, 0.62), zelena, { v: hreben });
	for (let i = 0; i < 10; i++) n.pridej('hreben', new CylinderGeometry(0.035, 0.02, 1.05, 8).rotateX(-Math.PI / 2).translate(0, -0.77 + i * 0.171, -0.1), zelena, { v: hreben });
	hreben.rotation.y = 0.85; // zuby míří šikmo dozadu, aby byly zepředu vidět
	// ── čáry „tady je ten atom“ ──
	const seda = new MeshBasicMaterial({ color: '#495057' }), cary = [0, 0, 1, 1].map((a, j) => ({ a, bok: j % 2 ? 1 : -1, m: n.efekt(new Mesh(new CylinderGeometry(0.018, 0.018, 1, 6), seda)) }));
	const tecky = [0, 1].map(() => n.efekt(new Mesh(new SphereGeometry(0.085, 14, 10), seda))), A = new Vector3(), B = new Vector3(), nahoru = new Vector3(0, 1, 0);
	const natahni = (m) => { m.position.addVectors(A, B).multiplyScalar(0.5); B.sub(A); m.scale.y = B.length(); m.quaternion.setFromUnitVectors(nahoru, B.normalize()); };

	// ── popisky ──
	const INK = '#2b2a26', BARVA = { 6: INK, 5: '#c92a2a', 7: '#1864ab' }, vrch = 0.75 + F.R_OBAL;
	F.STREDY.forEach(([x], a) => {
		n.popisek(['atom z vlasů', 'atom z hřebene'][a], [x, vrch + 1.12, 0], INK, () => true);
		for (const k of a ? [6, 7] : [6, 5]) n.popisek(STAVY[k], [x, vrch + 0.22, 0], BARVA[k], () => dej.pocty[a] === k);
	});
	const nabite = (a) => dej.pocty[a] !== F.NEUTRAL, dole = F.VLASY.y - 0.95;
	n.popisek('vlasy', [-3.1, dole, 0], INK, () => !nabite(0)); n.popisek('vlasy: kladný náboj', [-3.1, dole, 0], BARVA[5], () => nabite(0));
	n.popisek('hřeben', [2.6, dole, 0], INK, () => !nabite(1)); n.popisek('hřeben: záporný náboj', [2.6, dole, 0], BARVA[7], () => nabite(1));
	const sipka = K.sipka(); sipka.position.set(0, -1.15, 0.4); sipka.namir([1, 0, 0]); let leti = false;
	n.popisek('elektron přechází', [0, -1.5, 0.4], '#c2410c', () => leti);

	let posledniKrok = null, zvedMinule = -1;
	st.udelej = (co) => {
		n.zrusKrok();
		if (co === 'cesej') { dej.ucesej(0); if (n.omezeny) dej.dokonci(); else n.rozjed(); } else dej.nastav(false);
		n.zmena();
	};
	return function obnov(s) {
		if (s.krok >= 0 && s.vybrane !== posledniKrok) { // každý krok začíná stejně, ať se na něj klepne kdykoli
			posledniKrok = s.vybrane; const co = popis.kroky[s.krok].dej;
			if (co === 'pred') dej.nastav(false); else if (co === 'cesani') dej.ucesej(s.uhel); else dej.pribliz();
			if (n.omezeny) dej.dokonci();
		}
		if (n.omezeny) dej.dokonci();
		dej.posun(s.dt * (s.bezi ? 1 : 5), s.uhel); st.nabito = dej.nabito || dej.cesani !== null; // po Zastavit se děj rychle dokončí, aby obraz, panel i věta seděly
		for (const { a, i, g } of elektrony) g.position.set(...(a === 0 && i === dej.elektron && dej.p > 0 ? F.cesta(i, dej.p, s.uhel) : F.vObalu(a, i, s.uhel)));
		leti = dej.leti; sipka.visible = leti;
		const [x, z] = dej.hreben; hreben.position.set(x, F.HREBEN.y, z);
		if (dej.zved !== zvedMinule) { zvedMinule = dej.zved; for (const g of vlasy) g.ohni(dej.zved); }
		const body = [F.pramen(6, 0.45, dej.zved), [x + 0.05, F.HREBEN.y + 0.6, z + 0.75]];
		body.forEach((b, a) => tecky[a].position.set(...b));
		const lupa = x > 0.4; tecky[1].visible = lupa; // když hřeben jede přes vlasy, čáry by se křížily
		for (const { a, bok, m } of cary) { m.visible = a === 0 || lupa; const c = F.STREDY[a]; A.set(...body[a]); B.set(c[0] + bok * F.R_OBAL * 0.82, c[1] - F.R_OBAL * 0.57, 0); natahni(m); }

		K.pruhledne(mlha, s.vybrane.includes('obal') ? 0.42 : 0.26); K.barvy(s.vybrane); st.naZmenu?.(dej.pocty);
		return !dej.klid;
	};
}

export function vytvorModel() {
	const st = { nabito: false }; // st přežije uspání modelu
	return {
		...popis, postav: (n) => postav(n, st), rychlost: 0.11, otacekNaCyklus: 1, stav: st,
		zaber: () => (innerWidth <= 640 ? [[-5.2, -5.9, -0.4], [5.2, 4.4, 0.4]] : [[-5.2, -4.7, -0.4], [5.2, 5.6, 0.4]]), // tlačítka lupy jsou na telefonu dole, jinak nahoře
		pripoj({ koren, scena }) { const p = oziv(koren, (co) => st.udelej(co)); st.naZmenu = p.ukaz; st.odpoj = p.uklid; scena.budik(); },
		uklid() { st.odpoj?.(); st.naZmenu = st.udelej = null; },
	};
}
