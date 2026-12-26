// Hrnec s poklicí a Papinův hrnec: stavba 3D dílů a pohyb. Rozměry a průběh vaření jsou ve fyzika.js.
import { InstancedMesh, SphereGeometry, TorusGeometry, CircleGeometry, BufferGeometry, Float32BufferAttribute, MeshBasicMaterial, MeshStandardMaterial, Mesh, Shape, ShapeGeometry, Matrix4, Vector2, ShapeUtils, Color, DoubleSide } from 'three';
import { TAU, rotacni } from '../../jadro/tvary.js';
import { geometrie } from '../../jadro/scena.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as F from './fyzika.js';
import { popis, naTeplote, naTlaku } from './popis.js';

const STROP = 4.3; // výška popisku nad hrncem
const CYKLUS = 30; // sekund na celý pokus od studené vody po vychladnutí
// krok: odkud kam v průběhu pokusu dojede a za kolik sekund; pak v tom stavu zůstane
const KROKY = [[0, 0.33, 7], [0.42, 0.62, 5], [0.04, 0.5, 9], [0.27, 0.42, 6], [0.415, 0.6, 5], [0.415, 0.6, 5]];

/** Rovná plocha profilu pod daným úhlem. */
function plocha(profil, u) {
	const b = profil.map(([x, r]) => new Vector2(x, r)), g = new BufferGeometry();
	g.setAttribute('position', new Float32BufferAttribute(b.flatMap((p) => [p.x, p.y * Math.cos(u), p.y * Math.sin(u)]), 3));
	g.setIndex(ShapeUtils.triangulateShape(b, []).flat()); g.computeVertexNormals();
	return g;
}
function sipka(vyska, sirka) {
	const t = new Shape(), s = sirka / 2, h = sirka * 1.1;
	t.moveTo(-s, 0); t.lineTo(s, 0); t.lineTo(s, vyska - h); t.lineTo(2 * s, vyska - h); t.lineTo(0, vyska); t.lineTo(-2 * s, vyska - h); t.lineTo(-s, vyska - h);
	return new Mesh(new ShapeGeometry(t), new MeshBasicMaterial({ color: '#e8590c', side: DoubleSide }));
}

let ukaz = null; // prvky panelu s teplotou a tlakem

function postav(n) {
	const ocel = { kov: 0.7, drsnost: 0.34 }, mat = { kov: 0.1, drsnost: 0.55 };
	const stoj = {}; // svislé skupiny dílů: osa rotačních těles (x) míří nahoru
	for (const d of popis.dily) { const g = n.skupina(d.id); stoj[d.id] = n.skupina(d.id, { v: g }); stoj[d.id].rotation.z = Math.PI / 2; stoj[d.id].userData.posuv = g; }
	/** Výseč od úhlu a do b; na rovině řezu červená plocha, jinde konce v barvě dílu. */
	const rezMat = {};
	const slouc = (id, casti, v) => { for (const [m, [zadek, predek]] of casti) for (const [g, predni] of [[zadek, false], [predek, true]]) if (g.length) n.pridej(id, mergeGeometries(g.map((x) => { x.deleteAttribute('uv'); return x; })), m, { v, predni }); };
	const vysece = (id, profil, m, useky, v) => {
		rezMat[id] ??= n.material(id, '#b2503a', { kov: 0, drsnost: 0.75, oboustranny: true });
		const konce = n.material(id, m.userData.barva, { kov: m.metalness, drsnost: m.roughness, oboustranny: true });
		const casti = new Map([m, konce, rezMat[id]].map((x) => [x, [[], []]]));
		for (const [a, b] of useky) {
			const deleni = [a, ...[0, Math.PI, TAU].filter((x) => x > a + 1e-6 && x < b - 1e-6), b];
			for (let i = 1; i < deleni.length; i++) {
				const [c, d] = [deleni[i - 1], deleni[i]], predni = +(((((c + d) / 2) % TAU) + TAU) % TAU < Math.PI);
				casti.get(m)[predni].push(geometrie(rotacni(profil, c, d, 96)));
				for (const u of [c, d]) casti.get(Math.abs(Math.sin(u)) < 1e-6 ? rezMat[id] : konce)[predni].push(plocha(profil, u));
			}
		}
		slouc(id, casti, v);
	};
	const ctyri = (pul) => [0, 1, 2, 3].map((k) => [(k * TAU) / 4 - pul, (k * TAU) / 4 + pul]);
	const cele = (id, profil, m, v = stoj[id]) => n.rotacni(id, profil, m, { v, rez: true, dilku: 96 });

	// plotýnka: deska a kruh, který se rozžhaví
	const deska = n.material('plotynka', '#343a40', { kov: 0.2, drsnost: 0.3 }), zhave = n.material('plotynka', '#5c5f66', { kov: 0.1, drsnost: 0.6 });
	n.rotacni('plotynka', F.P.deska, deska, { v: stoj.plotynka }); n.rotacni('plotynka', F.P.plotna, zhave, { v: stoj.plotynka });
	const STUDENA = new Color('#5c5f66'), HORKA = new Color('#ff3b14'), SEDA = new Color('#ccd2d8');

	// hrnec: nádoba je společná, okraj má Papinův hrnec s výstupky
	const kov = n.material('hrnec', '#c3cad1', ocel);
	cele('hrnec', F.P.hrnec, kov);
	const okraj = { bezny: n.skupina('hrnec', { v: stoj.hrnec }), tlakovy: n.skupina('hrnec', { v: stoj.hrnec }) };
	cele('hrnec', F.P.lem, kov, okraj.bezny); cele('hrnec', F.P.limec, kov, okraj.tlakovy);
	vysece('hrnec', F.P.vystupek, kov, ctyri(F.ZUB), okraj.tlakovy);
	const ucho = n.material('hrnec', '#495057', mat), uchoRez = n.material('hrnec', '#b2503a', { kov: 0, drsnost: 0.75, oboustranny: true });
	const usi = new Map([ucho, uchoRez].map((x) => [x, [[], []]]));
	for (const s of [-1, 1]) for (const predni of [true, false]) { // ucho ze dvou půlek, dělí je rovina řezu
		const g = new TorusGeometry(0.42, 0.085, 12, 12, Math.PI / 2).rotateX(Math.PI / 2); // oblouk od +x k +z
		if (!predni) g.scale(1, 1, -1); if (s < 0) g.scale(-1, 1, 1);
		if ((predni ? 1 : -1) * s < 0) { const i = g.index; for (let q = 0; q < i.count; q += 3) { const a = i.getX(q); i.setX(q, i.getX(q + 1)); i.setX(q + 1, a); } }
		g.computeVertexNormals(); g.translate(s * 2.1, 1.75, 0);
		usi.get(ucho)[+predni].push(g); usi.get(uchoRez)[+predni].push(new CircleGeometry(0.085, 16).translate(s * 2.52, 1.75, 0));
	}
	slouc('hrnec', usi, stoj.hrnec.userData.posuv);
	// dva body bez plochy: v záběru zůstane nad hrncem místo pro páru a popisek
	n.pridej('hrnec', { pos: [0, STROP, 0, 0, STROP, 0, 0, STROP, 0], nor: [0, 1, 0, 0, 1, 0, 0, 1, 0], idx: [0, 1, 2] }, ucho);

	// voda: průhledná, aby byly vidět bubliny
	const modra = n.material('voda', '#4dabf7', { kov: 0, drsnost: 0.2, oboustranny: true });
	for (const [a, b, predni] of [[Math.PI, TAU, false], [0, Math.PI, true]]) {
		n.pridej('voda', rotacni(F.P.voda, a, b, 96), modra, { v: stoj.voda, predni });
		for (const u of [a, b]) n.pridej('voda', plocha(F.P.voda, u), modra, { v: stoj.voda, predni });
	}

	// poklice s otvorem vzadu
	const zelena = n.material('poklice', '#63a088', { kov: 0.45, drsnost: 0.4 }), [vnitrek, pas, kraj] = F.P.poklice, zad = (3 * Math.PI) / 2;
	cele('poklice', vnitrek, zelena); cele('poklice', kraj, zelena);
	vysece('poklice', pas, zelena, [[-Math.PI / 2 + F.DIRA.pul, zad - F.DIRA.pul]], stoj.poklice);
	cele('poklice', F.P.knoflik, n.material('poklice', '#343a40', mat));

	// Papinův hrnec: víko se zuby, těsnění, ventil
	const fialova = n.material('viko', '#9d90d4', { kov: 0.45, drsnost: 0.4 });
	cele('viko', F.P.viko, fialova);
	vysece('viko', F.P.zub, fialova, ctyri(F.OZUB), stoj.viko);
	cele('tesneni', F.P.tesneni, n.material('tesneni', '#e64980', { kov: 0, drsnost: 0.7 }));
	cele('ventil', F.P.ventil, n.material('ventil', '#f2b705', { kov: 0.4, drsnost: 0.4 }));

	// bubliny a pára
	const mnoho = (pocet, dilky, m) => { const o = n.efekt(new InstancedMesh(new SphereGeometry(1, ...dilky), m, pocet)); o.frustumCulled = false; o.renderOrder = 2; return o; };
	const bubliny = mnoho(F.BUBLIN, [12, 8], new MeshStandardMaterial({ color: '#ffffff', emissive: '#9fd3ff', emissiveIntensity: 0.25, roughness: 0.25 }));
	const modre = new MeshBasicMaterial({ color: '#1864ab' });
	const tecky = mnoho(F.TECEK, [6, 5], modre), venku = mnoho(60, [6, 5], modre);
	const m4 = new Matrix4(), umisti = (sit, k, b, r) => sit.setMatrixAt(k, m4.makeScale(r, r, r).setPosition(b.x, b.y, b.z));

	// teplo, které odchází do kuchyně: bez poklice velké šipky, s poklicí malé
	const sipky = { bez: [-1.2, 0, 1.2].map((x) => [x, 2.75, 1, 0.24]), poklice: [-1.2, 1.2].map((x) => [x, 3.05, 0.5, 0.13]) };
	for (const v in sipky) sipky[v] = sipky[v].map(([x, y, h, w]) => { const s = n.efekt(sipka(h, w)); s.position.set(x, y, -0.3); return s; });
	n.popisek('do kuchyně uniká teplo', [0, STROP, 0], '#c2410c', (s) => teplo(s) && s.varianta === 'bez');
	n.popisek('uniká méně tepla', [0, STROP, 0], '#c2410c', (s) => teplo(s) && s.varianta === 'poklice');
	n.popisek('pára uniká ventilem', [0, STROP, 0], '#1864ab', (s) => slozeny(s) && s.varianta === 'tlakovy' && ted.var > 0.3);
	n.popisek('studený hrnec bez tlaku', [-3.5, -3.5, 0], '#237a35', (s) => !slozeny(s) && s.varianta === 'tlakovy'); // bezpečnost: otevřít jde jen vychladlý hrnec
	const slozeny = (s) => s.rozlozeni < 0.02, teplo = (s) => slozeny(s) && ted.hreje > 0.5 && ted.teplota > 45;

	let p = 0, cas = 0, minule = 0, krok = -1, varianta = null, odKroku = 0, ted = F.prubeh('poklice', 0);
	model.obnov = function obnov(s) {
		const dt = Math.max(0, s.cas - minule); minule = s.cas;
		if (s.varianta !== varianta) { varianta = s.varianta; p = 0; } // jiný hrnec = pokus od začátku se studenou vodou
		if (!slozeny(s)) p = 0; // rozložit jde jen vychladlý hrnec bez tlaku
		else if (s.krok >= 0) {
			const [a, b, trva] = KROKY[s.krok];
			if (s.krok !== krok) { p = a; odKroku = 0; } else odKroku += dt;
			p = s.omezeny ? b : Math.min(b, a + ((b - a) * odKroku) / trva);
		} else p = (p + dt / CYKLUS) % 1;
		krok = slozeny(s) ? s.krok : -1;
		cas += dt;
		model.kresli(s, p, cas);
	};
	/** Nakreslí stav v bodě p pokusu; volá ji i zkouška fyziky. */
	model.kresli = (s, p, cas) => {
		const v = s.varianta, t = s.rozlozeni, stoji = slozeny(s); ted = model.ted = { p, ...F.prubeh(v, p) };
		for (const d of popis.dily) { // cesta při rozložení; jádro samo posouvá díl rovně, tady je rozdíl
			if (d.id === 'plotynka' || d.id === 'hrnec') continue;
			const [x, y] = F.cesta(d.id, d.rozlozeni, t), nad = d.id === 'ventil' ? F.ZDVIH * ted.var : 0;
			stoj[d.id].userData.posuv.position.set(x - d.rozlozeni[0] * t, y - d.rozlozeni[1] * t + nad, 0);
		}
		for (const id of ['viko', 'tesneni', 'ventil']) stoj[id].userData.posuv.rotation.y = F.otoceniVika(t);
		okraj.tlakovy.visible = v === 'tlakovy'; okraj.bezny.visible = v !== 'tlakovy';
		zhave.color.copy(STUDENA).lerp(HORKA, stoji ? ted.hreje : 0); if (s.vybrane.length && !s.vybrane.includes('plotynka') && t < 0.5) zhave.color.lerp(SEDA, 0.25);
		modra.transparent = true; modra.opacity = 0.42 + 0.5 * Math.min(1, t * 2); modra.depthWrite = t > 0.5;

		const skryt = (b, r) => s.rez && b.z > -r; // v řezu zůstává jen zadní půlka
		for (let k = 0; k < F.BUBLIN; k++) { const b = F.bublina(k, cas, ted.var); umisti(bubliny, k, b, skryt(b, b.r) ? 0 : b.r); }
		const strop = v === 'tlakovy' ? 2.64 : 2.55;
		for (let k = 0; k < F.TECEK; k++) { const b = F.tecka(k, cas, strop), je = Math.min(1, Math.max(0, ted.para * F.TECEK_NA_JEDNU - k)); umisti(tecky, k, b, skryt(b, 0) ? 0 : 0.032 * je); }
		for (let k = 0; k < 60; k++) { const b = F.unik(v, k, cas); umisti(venku, k, b, k >= (F.UNIKA[v] * (ted.var - 0.1)) / 0.9 || skryt(b, 0) ? 0 : (v === 'tlakovy' ? 0.026 : 0.032) * b.mizi); }
		for (const x of [bubliny, tecky, venku]) { x.visible = stoji; x.instanceMatrix.needsUpdate = true; }
		for (const q in sipky) for (const x of sipky[q]) x.visible = v === q && teplo(s);

		if (ukaz) {
			ukaz.teplota.style.width = naTeplote(ted.teplota) + '%'; ukaz.tlak.style.width = naTlaku(ted.tlak) + '%';
			const tlak = v === 'tlakovy' && ted.tlak > 105;
			const veta = !stoji ? (v === 'tlakovy' ? 'Hrnec je studený a bez tlaku, proto jde otevřít.' : 'Hrnec je studený.')
				: p === 0 ? 'Voda je studená.' : p >= F.VYPNUTO ? (tlak ? 'Plotýnka je vypnutá. V hrnci je ještě tlak, neotevírat!' : 'Plotýnka je vypnutá, voda chladne.')
					: ted.var > 0 ? (tlak ? 'Voda vře, teplota se nemění. Pod tlakem neotevírat!' : 'Voda vře, teplota se nemění.') : tlak ? 'Tlak i teplota rostou. Pod tlakem neotevírat!' : 'Voda se ohřívá.';
			if (ukaz.stav.textContent !== veta) ukaz.stav.textContent = veta;
		}
	};
	return model.obnov;
}

export const model = {
	...popis, rychlost: 0.4, otacekNaCyklus: 1, postav,
	pripoj({ koren, scena }) { const q = (x) => koren.querySelector(`[data-hrnec="${x}"]`); ukaz = { teplota: q('teplota'), tlak: q('tlak'), stav: q('stav') }; scena.budik();
		// přepnutí na jiný hrnec zruší krok; s ním zhasnou i jeho díly (dřív než hrnec přepne jádro)
		koren.addEventListener('click', (e) => { const v = e.target.closest('[data-varianta]')?.dataset.varianta; if (v && v !== scena.stav.varianta && scena.stav.krok >= 0) scena.vyber(null); }, true);
	},
};

/** Jiné použití hrnce se stáhne jen na stránce, která ho má. */
export const modelPro = async (nastaveni) => (nastaveni === 'hospodareni' ? (await import('./hospodareni-model.js')).model : undefined);
