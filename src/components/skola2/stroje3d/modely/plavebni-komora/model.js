// Plavební komora a spojené nádoby: stavba 3D dílů a kreslení. Rozměry a děj počítá fyzika.js.
import { InstancedMesh, Mesh, BoxGeometry, CylinderGeometry, TorusGeometry, ConeGeometry, LatheGeometry, TubeGeometry, ExtrudeGeometry, CatmullRomCurve3, Shape, BufferGeometry, Float32BufferAttribute, MeshBasicMaterial, Matrix4, Quaternion, Vector2, Vector3, Sphere, Plane, Color } from 'three';
import * as F from './fyzika.js';
import { popis, POHLED_NADOB } from './popis.js';

const CYKLUS = 45, NASOBEK = 6; // sekund na celý děj; uhel v jádru se otočí šestkrát
const W = F.SIRKA, ZAD = 0.9;   // tloušťka zadní stěny
const SEDA = new Color('#ccd2d8'), VODNI = ['voda', 'hladina', 'propojeni', 'nizsi', 'vyssi', 'trubice'];
const NAHORU = new Vector3(0, 1, 0);
const barva = (id) => popis.dily.find((d) => d.id === id).barva;

/** Mnohoúhelníky (seznamy bodů) → tvar s ostrými hranami. Líc = body proti směru hodin. */
function zPloch(plochy) {
	const pos = [], idx = [];
	for (const p of plochy) { const z = pos.length / 3; pos.push(...p.flat()); for (let i = 1; i < p.length - 1; i++) idx.push(z, z + i, z + i + 1); }
	const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** Voda mezi x0 a x1. hrotVlevo, hrotVpravo = o kolik je střed kraje posunutý (klín vrat). */
const plochyVody = (x0, x1, dno, y, hrotVlevo, hrotVpravo) => [
	[[x1 + hrotVpravo, y, 0], [x1, y, -W], [x0, y, -W], [x0 + hrotVlevo, y, 0], [x0, y, W], [x1, y, W]], // hladina
	[[x0, dno, W], [x1, dno, W], [x1, y, W], [x0, y, W]], // přední stěna výřezu
	...(hrotVlevo ? [] : [[[x0, dno, -W], [x0, dno, W], [x0, y, W], [x0, y, -W]]]), ...(hrotVpravo ? [] : [[[x1, dno, W], [x1, dno, -W], [x1, y, -W], [x1, y, W]]]),
];
/** Místa po lomené čáře: bod a směr ve vzdálenosti d od začátku. */
function cesta(body) {
	const v = body.map((b) => new Vector3(...b)), d = [0]; for (let i = 1; i < v.length; i++) d.push(d[i - 1] + v[i].distanceTo(v[i - 1]));
	return { delka: d[d.length - 1], v, misto(q, bod, smer) { let i = 1; while (i < d.length - 1 && d[i] < q) i++; smer.subVectors(v[i], v[i - 1]).normalize(); bod.copy(v[i - 1]).addScaledVector(smer, q - d[i - 1]); } };
}

/** Klidné úseky děje: od téhle fáze už se nic viditelně nehýbe a pohyb začne až na konci úseku (fáze nad 1 = v dalším kole). */
const KLID = {
	komora: [[-0.028, 0.02], [0.125, 0.15], [0.195, 0.225], [0.409, 0.435], [0.48, 0.505], [0.615, 0.65], [0.736, 0.75], [0.972, 1.02]],
	nadoby: [[-0.295, 0.05], [0.205, 0.55], [0.705, 1.05]],
};
const konecKlidu = (varianta, f) => KLID[varianta].find(([od, doKdy]) => f >= od && f < doKdy)?.[1] ?? f;

let ted = null; // živý stav jádra: podle něj se řídí záběr, pohled a kroky

function postav(n) {
	const mat = { kov: 0, drsnost: 0.75 }, box = (x0, x1, y0, y1, z0, z1) => new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
	const materialy = [], puvodni = n.material; n = { ...n, material: (id, b, o) => { const m = puvodni(id, b, o); materialy.push([id, m]); return m; } };
	const pojmenuj = (nazev, m) => { m.name = nazev; return m; };
	const [KL, KP] = F.KRAJ, P = F.PRAH, S = F.SPODEK;

	// ── komora: stěny a dno, vpředu rozříznuté ──
	const beton = n.material('komora', barva('komora'), mat), rezany = n.material('komora', '#8f8a7c', mat);
	n.pridej('komora', box(-2.75, F.HORNI, S, 0, -W - ZAD, W), beton); n.pridej('komora', box(F.HORNI, 4.9, S, P, -W - ZAD, W), beton);
	n.pridej('komora', box(-2.75, 3.75, 0, F.VRSEK, -W - ZAD, -W), beton);
	n.pridej('komora', box(-2.75, F.HORNI, S, 0, W, W + 0.01), rezany); n.pridej('komora', box(F.HORNI, 4.9, S, P, W, W + 0.01), rezany);
	for (const [x, y] of [[F.DOLNI, 0], [F.HORNI, P]]) for (const z of [-F.VRATA.osa, F.VRATA.osa]) n.pridej('komora', new CylinderGeometry(0.09, 0.09, F.VRSEK - y, 14).translate(x, (F.VRSEK + y) / 2, z), rezany);

	// ── obě části řeky: břeh, dno a voda se stálou hladinou ──
	const pruhledne = []; // [materiál, krytí, zapisuje hloubku]
	const voda = (id) => { const m = n.material(id, barva(id), { kov: 0, drsnost: 0.18 }); pruhledne.push([m, 0.62, true]); return m; };
	const hranaMat = {};
	const hrana = (id, x0, x1, y) => n.pridej(id, box(x0, x1, y - 0.03, y + 0.03, W, W + 0.02), hranaMat[id] = n.material(id, '#0b4a86', mat));
	for (const [id, x0, x1, xv0, dno, breh, y, a, b] of [['nizsi', KL, -2.75, KL, 0, 1.6, F.NIZKA, 0, F.HROT], ['vyssi', 4.9, KP, F.HORNI, P, 3.45, F.VYSOKA, F.HROT, 0]]) {
		const zeme = n.material(id, '#a58862', mat), trava = n.material(id, '#8cbf6a', mat), rez = n.material(id, '#84694a', mat);
		n.pridej(id, box(x0, x1, S, dno, -W - ZAD, W), zeme); n.pridej(id, box(x0, x1, S, dno, W, W + 0.01), rez);
		n.pridej(id, box(x0, x1, dno, breh, -W - ZAD, -W), zeme); n.pridej(id, box(x0, x1, breh, breh + 0.08, -W - ZAD, -W + 0.03), trava);
		const xv1 = id === 'nizsi' ? F.DOLNI : KP;
		pojmenuj('voda-' + id, n.pridej(id, zPloch(plochyVody(xv0, xv1, dno, y, a, b)), voda(id))); hrana(id, xv0, xv1, y);
	}
	// voda v komoře: výška se mění
	const vKomore = pojmenuj('voda-komora', n.pridej('voda', zPloch(plochyVody(F.DOLNI, F.HORNI, 0, 1, F.HROT, 0.001)), voda('voda'))), hranaKomory = hrana('voda', F.DOLNI, F.HORNI, 0);
	const nastavVodu = (y) => {
		const a = vKomore.geometry.attributes.position, b = plochyVody(F.DOLNI, F.HORNI, 0, y, F.HROT, y > P ? F.HROT : 1e-6).flat(); // nad prahem sahá voda až ke klínu horních vrat
		b.forEach((q, i) => a.setXYZ(i, ...q)); a.needsUpdate = true; vKomore.geometry.computeBoundingSphere(); vKomore.geometry.computeBoundingBox(); hranaKomory.position.y = y;
	};

	// ── vrata: dvě křídla, zavřená tvoří klín proti vyšší hladině ──
	const kridla = {};
	for (const [id, x, y0] of [['dolni', F.DOLNI, 0], ['horni', F.HORNI, P]]) {
		const m = n.material(id, barva(id), { kov: 0.15, drsnost: 0.6 }), tmava = n.material(id, id === 'dolni' ? '#3f6608' : '#533674', { kov: 0.15, drsnost: 0.6 }), { delka, tl, vrch, uhel } = F.VRATA;
		kridla[id] = [-1, 1].map((s) => {
			const g = n.skupina(id); g.position.set(x, 0, s * F.VRATA.osa);
			const t = new Shape(), k = s * (tl / 2) * Math.tan(uhel); // konec křídla je zkosený, aby obě dosedla
			t.moveTo(0, -tl / 2); t.lineTo(delka + k, -tl / 2); t.lineTo(delka - k, tl / 2); t.lineTo(0, tl / 2);
			pojmenuj('vrata-' + id, n.pridej(id, new ExtrudeGeometry(t, { depth: vrch - y0, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y0, 0), m, { v: g }));
			for (let i = 0; i < 3; i++) { const y = y0 + 0.15 + ((vrch - y0 - 0.3) * i) / 2; n.pridej(id, box(0.12, delka - 0.12, y - 0.05, y + 0.05, -tl / 2 - 0.025, tl / 2 + 0.025), tmava, { v: g }); }
			return { g, s };
		});
	}
	const nastavVrata = (id, o) => { for (const { g, s } of kridla[id]) g.rotation.y = s * (1 - o) * (Math.PI / 2 - F.VRATA.uhel); };

	// ── loď: spodek po čáru ponoru je tmavý ──
	const lod = n.skupina('lod'), L = F.LOD, lodni = [];
	const lm = (b, o) => { const m = n.material('lod', b, { kov: 0.05, drsnost: 0.55, oboustranny: true, ...o }); m.clippingPlanes = [new Plane(new Vector3(1, 0, 0), -KL), new Plane(new Vector3(-1, 0, 0), KP)]; return m; };
	const pudorys = (y) => { const k = 0.78 + (0.22 * y) / L.bok, d = 0.92 + (0.08 * y) / L.bok, p = [[-L.pul, 0.6], [-1.2, L.pulSirky], [0.45, L.pulSirky], [0.95, 0.5], [L.pul, 0.03]].map(([x, z]) => [x > 0 ? x * d : x, z * k]); return [...p, ...[...p].reverse().map(([x, z]) => [x, -z])].map(([x, z]) => [x, y, z]); };
	const trup = (y0, y1, viko) => { const a = pudorys(y0), b = pudorys(y1), N = a.length, p = a.map((_, i) => [a[i], a[(i + 1) % N], b[(i + 1) % N], b[i]]); if (viko === 'dno') p.push([...a].reverse()); else p.push(b); return zPloch(p); };
	const naLod = (nazev, g, m) => { const o = pojmenuj(nazev, n.pridej('lod', g, m, { v: lod })); lodni.push(o); return o; };
	naLod('trup-spodek', trup(0, L.ponor, 'dno'), lm('#8a1c1c')); naLod('trup-vrsek', trup(L.ponor, L.bok, 'paluba'), lm(barva('lod')));
	naLod('kajuta', box(-1.05, 0.1, L.bok, L.bok + 0.42, -0.42, 0.42), lm('#fff3bf')); naLod('okna', box(-0.95, 0, L.bok + 0.15, L.bok + 0.32, -0.43, 0.43), lm('#22577a'));
	naLod('strecha', box(-1.13, 0.18, L.bok + 0.42, L.bok + 0.48, -0.48, 0.48), lm('#ffffff')); naLod('komin', new CylinderGeometry(0.1, 0.1, 0.3, 16).translate(-0.7, L.bok + 0.63, 0), lm('#343a40'));
	for (const o of lodni) o.raycast = (r, z) => { const od = z.length; Mesh.prototype.raycast.call(o, r, z); for (let i = z.length - 1; i >= od; i--) if (z[i].point.x < KL || z[i].point.x > KP) z.splice(i, 1); }; // za okrajem výřezu loď není
	lodni[0].onBeforeRender = (r) => { r.localClippingEnabled = true; };

	// ── propojení u dna, uzávěry a šipky proudu ──
	const D = F.KANAL, dutina = n.material('propojeni', '#4a90d0', mat), uzaver = n.material('propojeni', '#2b2a26', mat), h = D.sirka / 2;
	for (const c of [D.horni, D.dolni]) for (let i = 1; i < c.length; i++) { const [[xa, ya], [xb, yb]] = [c[i - 1], c[i]], sv = xa === xb; // rohy se překryjí
		n.pridej('propojeni', sv ? box(xa - h, xa + h, Math.min(ya, yb) - (Math.min(ya, yb) < P && Math.min(ya, yb) !== 0 ? h : 0), Math.max(ya, yb), W, W + 0.02) : box(Math.min(xa, xb), Math.max(xa, xb), ya - h, ya + h, W, W + 0.02), dutina); }
	const klapka = (x, y) => n.pridej('propojeni', box(x - 0.07, x + 0.07, y - h - 0.03, y + h + 0.03, W, W + 0.06), uzaver);
	const klapky = [pojmenuj('uzaver-horni', klapka(D.uzaverHorni, D.horni[2][1])), pojmenuj('uzaver-dolni', klapka(D.uzaverDolni, D.dolni[1][1]))];
	const sipky = (nazev, pocet, b) => { const o = n.efekt(new InstancedMesh(new ConeGeometry(0.13, 0.36, 14), new MeshBasicMaterial({ color: b }), pocet)); o.name = nazev; o.frustumCulled = false; o.boundingSphere = new Sphere(new Vector3(), 50); return o; };
	const m4 = new Matrix4(), bod = new Vector3(), smer = new Vector3(), kv = new Quaternion(), mer = new Vector3();
	/** Šipky rozmístěné po cestě: posunuté o `posun`, veliké podle rychlosti (záporná = teče opačně). */
	function proud(sit, od, pocet, c, posun, rychlost) {
		const krok = c.delka / pocet, v = Math.abs(rychlost) < 0.02 ? 0 : Math.min(1, 0.35 + Math.abs(rychlost));
		for (let i = 0; i < pocet; i++) {
			const q = (((i + 0.5) * krok + posun) % c.delka + c.delka) % c.delka; c.misto(q, bod, smer); if (rychlost < 0) smer.negate();
			const kraj = Math.min(1, q / 0.22, (c.delka - q) / 0.22); mer.setScalar(v * Math.max(0, kraj)); sit.setMatrixAt(od + i, m4.compose(bod, kv.setFromUnitVectors(NAHORU, smer), mer));
		}
		sit.instanceMatrix.needsUpdate = true;
	}
	const naRezu = (c) => cesta(c.map(([x, y]) => [x, y, W + 0.12])), cHorni = naRezu(D.horni), cDolni = naRezu(D.dolni);
	const sHorni = sipky('sipky-horni', 6, '#ffffff'), sDolni = sipky('sipky-dolni', 7, '#ffffff');

	// ── spojené nádoby ──
	const T = F.TRUBICE, sklo = (id) => { const m = n.material(id, '#8fb8d8', { kov: 0, drsnost: 0.15, oboustranny: true }); pruhledne.push([m, 0.24, false]); return m; };
	const zvedane = n.skupina('zvedana'), stul = n.efekt(new Mesh(box(-5.3, 3.9, -0.16, -0.02, -1.15, 1.15), n.material('trubice', '#c9a57b', mat)));
	const skla = { zvedana: sklo('zvedana'), nadoby: sklo('nadoby') }, vodaM = n.material('hladina', barva('hladina'), { kov: 0, drsnost: 0.35 }), svetla = n.material('hladina', '#a5d8ff', { kov: 0, drsnost: 0.35 });
	const hrdlo = pruhledne[pruhledne.push([n.material('trubice', barva('trubice'), { kov: 0, drsnost: 0.3 }), 0.55, false]) - 1][0], RAD = 48, VRSTEV = 40;
	/** Svislé těleso s vodorovnými kruhy; r(y) poloměr, posun(y) posunutí kruhu do strany. */
	const teleso = (N, r, y0, y1, g) => { // g = přepsat stávající tvar
		const pos = g?.attributes.position.array ?? new Float32Array((VRSTEV + 1) * (RAD + 1) * 3); let q = 0;
		for (let j = 0; j <= VRSTEV; j++) { const y = y0 + ((y1 - y0) * j) / VRSTEV; for (let i = 0; i <= RAD; i++) { const u = ((i % RAD) * 2 * Math.PI) / RAD; pos[q++] = N.x + N.posun(y) + r(y) * Math.sin(u); pos[q++] = F.PATA + y; pos[q++] = r(y) * Math.cos(u); } }
		if (!g) { g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); const idx = []; for (let j = 0; j < VRSTEV; j++) for (let i = 0; i < RAD; i++) { const a = j * (RAD + 1) + i, b = a + RAD + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); } g.setIndex(idx); }
		g.attributes.position.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
	};
	const sloupce = F.NADOBY.map((N, k) => {
		const id = k ? 'nadoby' : 'zvedana', v = k ? undefined : zvedane, ven = (y) => N.r(y) + 0.05, vv = n.skupina('hladina');
		n.pridej(id, teleso(N, ven, 0, F.VYSKA), skla[id], { v }).raycast = () => {}; n.tukaci(id, teleso(N, ven, 0, F.VYSKA), { v });
		const okraj = n.material(id, k ? '#5c6670' : barva(id), { kov: 0.1, drsnost: 0.4 });
		for (const y of [0, F.VYSKA]) n.pridej(id, new TorusGeometry(ven(y), 0.05, 10, 56).rotateX(Math.PI / 2).translate(N.x + N.posun(y), F.PATA + y, 0), okraj, { v });
		n.pridej(id, new CylinderGeometry(ven(0), ven(0), 0.04, 40).translate(N.x, F.PATA - 0.02, 0), okraj, { v });
		if (k) n.pridej('trubice', new CylinderGeometry(T.r, T.r, F.PATA - T.y - 0.04, 18).translate(N.x, (F.PATA + T.y - 0.04) / 2, 0), hrdlo);
		const r = N.r;
		return { N, k, r, vv, telo: pojmenuj('sloupec-' + k, n.pridej('hladina', teleso(N, r, 0.001, 1), vodaM, { v: vv })), vrch: pojmenuj('hladina-' + k, n.pridej('hladina', new CylinderGeometry(1, 1, 0.004, RAD).translate(0, -0.002, 0), svetla, { v: vv })) };
	});
	// stojan, po kterém se nádoba zvedá
	const kovany = n.material('zvedana', '#495057', { kov: 0.5, drsnost: 0.4 });
	n.pridej('zvedana', new CylinderGeometry(0.06, 0.06, 4.75, 16).translate(-5.1, 2.35, 0), kovany); n.pridej('zvedana', new CylinderGeometry(0.2, 0.24, 0.12, 24).translate(-5.1, 0.04, 0), kovany);
	n.pridej('zvedana', box(-5.18, -4.88, F.PATA + 1.9, F.PATA + 2.05, -0.08, 0.08), kovany, { v: zvedane }); n.pridej('zvedana', new TorusGeometry(0.92, 0.05, 10, 56).rotateX(Math.PI / 2).translate(-4, F.PATA + 1.97, 0), kovany, { v: zvedane });
	// trubice u dna a hadice stálé délky; když je nádoba dole, přebytek hadice leží na stole
	const KON = F.NADOBY[4].x;
	n.pridej('trubice', new CylinderGeometry(T.r, T.r, KON - T.zacatek + T.r, 18).rotateZ(Math.PI / 2).translate((KON + T.zacatek + T.r) / 2, T.y, 0), hrdlo);
	n.pridej('trubice', new CylinderGeometry(T.r + 0.05, T.r + 0.05, 0.16, 18).rotateZ(Math.PI / 2).translate(T.zacatek, T.y, 0), n.material('trubice', '#495057', mat));
	const tvarHadice = (z, b) => { const y0 = F.PATA - 0.04 + z, A = [[-4, y0], [-4, T.y + 0.3 * z], [-3.6, T.y], [T.zacatek, T.y]], p = []; for (let i = 0; i <= 28; i++) { const t = i / 28, w = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3]; p.push([0, 1].map((o) => w.reduce((s, q, j) => s + q * A[j][o], 0)).concat(b * Math.sin(Math.PI * t) ** 2)); } return p; };
	const DELKA = cesta(tvarHadice(F.ZDVIH, 0.1)).delka;
	const bodyHadice = (z) => { let a = 0, b = 2.5; for (let i = 0; i < 30; i++) { const c = (a + b) / 2; if (cesta(tvarHadice(z, c)).delka < DELKA) a = c; else b = c; } return tvarHadice(z, a); };
	const tvarTrubky = (p) => new TubeGeometry(new CatmullRomCurve3(p.map((q) => new Vector3(...q))), 48, T.r, 14);
	let zdvihHadice = 0, body = bodyHadice(0); const hadice = pojmenuj('hadice', n.pridej('trubice', tvarTrubky(body), hrdlo));
	const useky = [1, 2, 3].map((k) => ({ k, pocet: Math.round((F.NADOBY[k + 1].x - F.NADOBY[k].x) / 0.6), c: cesta([[F.NADOBY[k].x, T.y, 0], [F.NADOBY[k + 1].x, T.y, 0]]) }));
	const vHadici = 5, sTrubice = sipky('sipky-trubice', vHadici + useky.reduce((a, u) => a + u.pocet, 0), '#0b4a86');
	const cara = n.efekt(new Mesh(new BoxGeometry(8.8, 0.04, 0.04), new MeshBasicMaterial({ color: '#e8590c' }))); cara.name = 'cara-hladiny';

	// ── popisky ──
	let k = F.komora(0), q = F.nadoby(0);
	const vKom = (s) => s.varianta === 'komora', srovnane = () => Math.max(...q.hladiny) - Math.min(...q.hladiny) < 0.012;
	n.popisek('nižší hladina', [-4.2, 0.62, W], '#1864ab', vKom); n.popisek('vyšší hladina', [5.2, 2.5, W], '#1864ab', vKom);
	n.popisek('voda přitéká sama', [0, 4.85, -W], '#1864ab', (s) => vKom(s) && tece && k.pritok > 0); n.popisek('voda odtéká', [0, 4.85, -W], '#1864ab', (s) => vKom(s) && tece && k.odtok > 0);
	n.popisek('v komoře i ve vyšší části stejně vysoko', [0, 4.85, -W], '#c2410c', (s) => vKom(s) && F.VYSOKA - k.hladina < 1e-6);
	n.popisek('hladiny jsou stejně vysoko', [-0.7, 4.35, 0], '#c2410c', (s) => !vKom(s) && srovnane()); n.popisek('voda teče z vyšší hladiny do nižší', [-0.7, 4.35, 0], '#1864ab', (s) => !vKom(s) && tece && !srovnane());

	let varianta = null, minule = null, tece = false, bezel = false;
	return function obnov(s) {
		ted = s; tece = s.vykon > 0 || s.cykly !== minule; minule = s.cykly;
		if (varianta !== null && varianta !== s.varianta && s.krok < 0) s.cykly = s.faze = s.uhel = 0; // ručně přepnutá varianta začíná od začátku
		// po Spustit, po probuzení i po volbě varianty za chodu se klid přeskočí a děj jede hned plnou rychlostí, aby byl pohyb vidět do 1 s; krok přeskočí klid, kterým začíná
		const start = s.bezi && (!bezel || varianta !== s.varianta), p = popis.kroky[s.krok], naZacatku = !s.bezi && tece && p?.varianta === s.varianta && s.faze >= p.faze[0] && konecKlidu(s.varianta, p.faze[0]) < p.stoj;
		if (start) s.vykon = 1;
		if (start || (naZacatku && s.faze < konecKlidu(s.varianta, p.faze[0]))) { const o = konecKlidu(s.varianta, s.faze) - s.faze; s.cykly += o; s.faze = (s.faze + o) % 1; s.uhel += o * NASOBEK * 2 * Math.PI; }
		bezel = s.bezi; varianta = s.varianta;
		for (const [m, kryti, hloubka] of pruhledne) { if (!m.transparent) { m.transparent = true; m.needsUpdate = true; } m.opacity = kryti; m.depthWrite = hloubka; }
		// jádro nevybrané díly silně zešedí; v krocích stačí méně, ať je pořád poznat voda, a voda sama nesmí oranžovět
		for (const [id, m] of materialy) { if (s.krok >= 0 && !s.vybrane.includes(id)) m.color.copy(m.userData.barva).lerp(SEDA, 0.22); if (VODNI.includes(id)) m.emissiveIntensity = 0; }
		const kom = vKom(s); stul.visible = sTrubice.visible = !kom; sHorni.visible = sDolni.visible = kom; cara.visible = false;
		if (kom) {
			k = F.komora(s.faze); nastavVodu(k.hladina); nastavVrata('dolni', k.dolni); nastavVrata('horni', k.horni);
			lod.position.set(k.x, k.naHladine - L.ponor, 0);
			klapky[0].position.y = k.horniKanal * (D.sirka + 0.08); klapky[1].position.y = -k.dolniKanal * (D.sirka + 0.08);
			proud(sHorni, 0, 6, cHorni, k.posunPritoku * cHorni.delka * 2, tece && k.pritok); proud(sDolni, 0, 7, cDolni, k.posunOdtoku * cDolni.delka * 2, tece && k.odtok);
			return;
		}
		q = F.nadoby(s.faze); zvedane.position.y = q.zdvih;
		for (const o of sloupce) { const v = q.vody[o.k], z = o.k ? 0 : q.zdvih; teleso(o.N, o.r, 0.001, v, o.telo.geometry); o.vv.position.y = z; o.vrch.position.set(o.N.x + o.N.posun(v), F.PATA + v + 0.002, 0); o.vrch.scale.set(o.r(v), 1, o.r(v)); }
		if (Math.abs(q.zdvih - zdvihHadice) > 1e-6) { zdvihHadice = q.zdvih; body = bodyHadice(q.zdvih); hadice.geometry.dispose(); hadice.geometry = tvarTrubky(body); }
		proud(sTrubice, 0, vHadici, cesta([...body, [F.NADOBY[1].x, T.y, 0]]), -q.proteklo[0] * 3, tece && -q.Q[0] / 12);
		let od = vHadici; for (const u of useky) { const dal = (p) => p.reduce((a, b, i) => a + (i > u.k ? b : 0), 0); proud(sTrubice, od, u.pocet, u.c, dal(q.proteklo) * 3, tece && dal(q.Q) / 12); od += u.pocet; }
		if (srovnane()) { cara.visible = true; cara.position.set(-0.6, q.hladiny[1] + 0.015, 0); }
	};
}

// Jádro hledá rozsvícený krok podle fáze bez ohledu na variantu, proto fázi hlásí jen kroky právě zobrazené varianty.
const kroky = popis.kroky.map((p) => { const { faze, ...zbytek } = p; return Object.defineProperty({ ...zbytek }, 'faze', { enumerable: true, get: () => ((ted?.varianta ?? popis.vychoziVarianta) === p.varianta ? faze : undefined) }); });
const nadobyTed = () => ted?.varianta === 'nadoby';
export const model = {
	...popis, kroky, postav, rychlost: NASOBEK / CYKLUS, otacekNaCyklus: NASOBEK,
	zaber: () => (nadobyTed() ? [[-5.3, -0.16, -0.9], [3.9, 4.75, 0.9]] : [[F.KRAJ[0], F.SPODEK, -W], [F.KRAJ[1], 4.3, W]]),
	get pohled() { return nadobyTed() ? POHLED_NADOB : popis.pohled; },
};
