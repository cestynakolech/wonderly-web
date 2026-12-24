// Lom ve skle a optické vlákno: stavba 3D dílů a pohyb. Úhly a cesty paprsku počítá fyzika.js.
import { Mesh, Group, InstancedMesh, BufferGeometry, Float32BufferAttribute, CylinderGeometry, ConeGeometry, SphereGeometry, BoxGeometry, CircleGeometry, ExtrudeGeometry, EdgesGeometry, LineSegments, LineBasicMaterial, MeshBasicMaterial, DoubleSide, Shape, Matrix4, Vector3, Color } from 'three';
import * as F from './fyzika.js';
import { popis } from './popis.js';
import { VYCHOZI, oziv } from './panel.js';

const PI = Math.PI, SEDA = new Color('#ccd2d8'), NAHORU = new Vector3(0, 1, 0);
const SKLO_Z = [-0.2, 0.55], ROZESTUP = 0.34, KULICEK = 40; // hloubka půlválce; rozestup značek v sekundách letu
const ODSTUP = 1.4; // o kolik se při rozložení odsune svítilna od vlákna
const slozeno = (s) => s.rozlozeni < 0.02; // jen ve složeném stavu svítí paprsek
const cil = { ...VYCHOZI }, P = { ...VYCHOZI }; // cil = nastavení, P = co je právě nakreslené (k cíli dojede do půl sekundy)
let ted = null, ukaz = () => {}, jednotky = [];
const deje = { rozhrani: null, vlakno: null, kulicky: [] }; // pro zkoušky

function postav(n) {
	const sklenene = [], stale = [], obycejne = [];
	const mat = (id, b, o, druh = obycejne) => { const m = n.material(id, b, o); druh.push([id, m]); return m; };
	const nic = () => {}, bezZasahu = (m) => { m.raycast = nic; return m; };
	const neviditelny = new MeshBasicMaterial();
	/** Pomocná plocha pro prst. Přednost: tenký paprsek uvnitř skla vyhraje nad sklem, které je blíž k oku. */
	const tukaci = (id, tvar, v, prednost = 0) => {
		const m = new Mesh(tvar, neviditelny); m.visible = false; m.userData.neviditelny = true;
		if (prednost) m.raycast = function (r, zasahy) { const od = zasahy.length; Mesh.prototype.raycast.call(this, r, zasahy); for (let i = od; i < zasahy.length; i++) zasahy[i].distance -= prednost; };
		return n.pridej(id, m, null, { v });
	};
	const sk = Object.fromEntries(popis.dily.map((d) => [d.id, n.skupina(d.id)]));

	/** Čára, kterou jde za běhu natáhnout mezi dva body; volitelně se šipkou uprostřed. */
	const valec = new CylinderGeometry(1, 1, 1, 14).translate(0, 0.5, 0), hrotTvar = new ConeGeometry(0.13, 0.3, 20);
	function usek(id, m, r, prst, prednost) {
		const g = new Group(), t = new Mesh(valec, m), h = new Mesh(hrotTvar, m), p = tukaci(id, valec, g, prednost); sk[id].add(g);
		n.pridej(id, t, null, { v: g }); n.pridej(id, h, null, { v: g });
		const smer = new Vector3();
		g.natahni = (a, b, { sipka = null, sila = 1 } = {}) => {
			smer.set(b[0] - a[0], b[1] - a[1], 0); const d = smer.length(); g.visible = d > 1e-4; if (!g.visible) return;
			g.position.set(a[0], a[1], 0); g.quaternion.setFromUnitVectors(NAHORU, smer.divideScalar(d));
			t.scale.set(r * sila, d, r * sila); p.scale.set(prst, d, prst); h.visible = sipka !== null; h.position.y = d * (sipka ?? 0.5);
		};
		return g;
	}
	const svitilna = (id) => { // svítí směrem +y, ústí v počátku
		const g = n.skupina(id, { v: sk[id] }), telo = mat(id, '#3f6fb5', { kov: 0.2, drsnost: 0.45 }), hlava = mat(id, '#2f3b4d', { kov: 0.4, drsnost: 0.4 }), sklicko = mat(id, '#ffe066', { kov: 0, drsnost: 0.4 }, stale);
		n.pridej(id, new CylinderGeometry(0.13, 0.13, 0.5, 28).translate(0, -0.52, 0), telo, { v: g });
		n.pridej(id, new CylinderGeometry(0.2, 0.14, 0.26, 28).translate(0, -0.15, 0), hlava, { v: g });
		n.pridej(id, new CylinderGeometry(0.16, 0.16, 0.03, 28).translate(0, -0.01, 0), sklicko, { v: g });
		tukaci(id, new CylinderGeometry(0.32, 0.32, 0.95, 12).translate(0, -0.4, 0), g, 200);
		g.namir = (bod, smer) => { g.position.set(bod[0], bod[1], 0); g.quaternion.setFromUnitVectors(NAHORU, new Vector3(smer[0], smer[1], 0).normalize()); };
		return g;
	};
	const hranaMat = new LineBasicMaterial({ color: '#0b7285' }), ORANZ = '#f25c05';

	// ── jedno rozhraní ──
	const lampa = svitilna('svitilna');
	{ // půlválec skla: rovná stěna nahoře je rozhraní
		const s = new Shape(); s.moveTo(-F.SKLO_R, 0); s.absarc(0, 0, F.SKLO_R, PI, 2 * PI, false); s.closePath();
		const g = new ExtrudeGeometry(s, { depth: SKLO_Z[1] - SKLO_Z[0], bevelEnabled: false, curveSegments: 64 }).translate(0, 0, SKLO_Z[0]);
		bezZasahu(n.pridej('sklo', g, mat('sklo', '#7fdcea', { kov: 0, drsnost: 0.12 }, sklenene), { v: sk.sklo }));
		bezZasahu(n.pridej('sklo', new LineSegments(new EdgesGeometry(g, 20), hranaMat), null, { v: sk.sklo }));
		tukaci('sklo', g, sk.sklo);
	}
	{
		const h = SKLO_Z[1] - SKLO_Z[0] + 0.02, z = (SKLO_Z[0] + SKLO_Z[1]) / 2;
		bezZasahu(n.pridej('rozhrani', new BoxGeometry(2 * F.SKLO_R, 0.035, h).translate(0, -0.0175, z), mat('rozhrani', '#1098ad', { kov: 0, drsnost: 0.4 }), { v: sk.rozhrani }));
		tukaci('rozhrani', new BoxGeometry(2 * F.SKLO_R, 0.26, h).translate(0, 0, z), sk.rozhrani, 30);
	}
	{ // kolmice: čárkovaná, sahá dál než sklo
		const m = mat('kolmice', '#343a40', { kov: 0, drsnost: 0.7 }), v = sk.kolmice;
		for (let y = -2.7; y < 2.6; y += 0.36) n.pridej('kolmice', new CylinderGeometry(0.028, 0.028, 0.21, 10).translate(0, y + 0.105, -0.06), m, { v });
		tukaci('kolmice', new CylinderGeometry(0.16, 0.16, 5.4, 10), v, 50);
	}
	{ // deska se stupnicí po 10°, za sklem
		const v = sk.deska, zz = SKLO_Z[0] - 0.02, kotouc = new CylinderGeometry(F.KONEC, F.KONEC, 0.1, 96).rotateX(PI / 2).translate(0, 0, zz - 0.05);
		bezZasahu(n.pridej('deska', kotouc, mat('deska', '#f3ead6', { kov: 0, drsnost: 0.9 }), { v })); tukaci('deska', kotouc, v);
		const tma = mat('deska', '#495057', { kov: 0, drsnost: 0.9 });
		for (let u = 0; u < 360; u += 10) { const d = u % 90 === 0 ? 0.34 : u % 30 === 0 ? 0.26 : 0.15; bezZasahu(n.pridej('deska', new BoxGeometry(u % 30 ? 0.022 : 0.036, d, 0.01).translate(0, F.KONEC - 0.05 - d / 2, zz + 0.004).rotateZ((-u * PI) / 180), tma, { v })); }
	}
	const paprskyM = (id) => mat(id, ORANZ, { kov: 0, drsnost: 0.6 }, stale);
	const sada = (id, kolik, r, prst, prednost) => { const m = paprskyM(id); return Array.from({ length: kolik }, () => usek(id, m, r, prst, prednost)); };
	const dopad = sada('dopadajici', 2, 0.05, 0.16, 100), odchod = sada('dalsi', 2, 0.05, 0.16, 100);

	// výseče úhlů α a β
	const vysec = (barva) => { const m = n.efekt(new Mesh(new BufferGeometry(), new MeshBasicMaterial({ color: barva, transparent: true, opacity: 0.8, side: DoubleSide, depthWrite: false }))); m.position.z = 0.01; m.renderOrder = 2; return m; };
	const uhelA = vysec('#9775fa'), uhelB = vysec('#ffa03a'), uhelV = vysec('#9775fa');
	/** Výseč od směru `od` ke směru `k` (jednotkové vektory). */
	const nakresli = (m, od, k, r) => {
		const a = Math.atan2(od[1], od[0]); let d = Math.atan2(k[1], k[0]) - a; d = Math.atan2(Math.sin(d), Math.cos(d));
		m.visible = Math.abs(d) > 0.01; m.geometry.dispose(); m.geometry = new CircleGeometry(r, 28, d < 0 ? a + d : a, Math.abs(d)); m.userData.uhel = (Math.abs(d) * 180) / PI;
	};

	// ── vlákno: hadice podél osy, při ohýbání se přepočítá ──
	const STANIC = 90, DILKU = 28;
	const hadice = (r, posunOdOsy = 0) => {
		const g = new BufferGeometry(), idx = [], pocet = (STANIC + 1) * (DILKU + 1);
		g.setAttribute('position', new Float32BufferAttribute((pocet + 2 * (DILKU + 2)) * 3, 3)); g.setAttribute('normal', new Float32BufferAttribute((pocet + 2 * (DILKU + 2)) * 3, 3));
		for (let i = 0; i < STANIC; i++) for (let j = 0; j < DILKU; j++) { const a = i * (DILKU + 1) + j, b = a + DILKU + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
		for (const [k, s] of [[0, 1], [1, -1]]) { const z = pocet + k * (DILKU + 2); for (let j = 0; j < DILKU; j++) idx.push(z, ...(s > 0 ? [z + 1 + j, z + 2 + j] : [z + 2 + j, z + 1 + j])); }
		g.setIndex(idx);
		g.ohni = (ohyb) => {
			const p = g.attributes.position, q = g.attributes.normal; let c = 0;
			const bod = (o, j, w, nor) => { const u = (j / DILKU) * 2 * PI, x = Math.cos(u) * w + (w ? posunOdOsy : 0), z = Math.sin(u) * w; p.setXYZ(c, o.bod[0] + o.ven[0] * x, o.bod[1] + o.ven[1] * x, z); if (nor) q.setXYZ(c, ...nor); else q.setXYZ(c, o.ven[0] * Math.cos(u), o.ven[1] * Math.cos(u), Math.sin(u)); c++; };
			for (let i = 0; i <= STANIC; i++) { const o = F.osa((i / STANIC) * F.DELKA, ohyb); for (let j = 0; j <= DILKU; j++) bod(o, j, r); }
			for (const [s, z] of [[0, -1], [F.DELKA, 1]]) { const o = F.osa(s, ohyb), nor = [o.smer[0] * z, o.smer[1] * z, 0]; bod(o, 0, 0, nor); for (let j = 0; j <= DILKU; j++) bod(o, j, r, nor); }
			p.needsUpdate = q.needsUpdate = true; g.computeBoundingSphere();
		};
		g.ohni(P.ohyb); return g;
	};
	const lampa2 = svitilna('svitilna2');
	const telo = hadice(F.A), kraje = [hadice(0.018, F.A), hadice(0.018, -F.A)], prst = hadice(F.A + 0.14);
	bezZasahu(n.pridej('vlakno', telo, mat('vlakno', '#7fdcea', { kov: 0, drsnost: 0.12 }, sklenene), { v: sk.vlakno }));
	{ const m = mat('vlakno', '#0b7285', { kov: 0, drsnost: 0.6 }); for (const k of kraje) bezZasahu(n.pridej('vlakno', k, m, { v: sk.vlakno })); }
	tukaci('vlakno', prst, sk.vlakno);
	const cesta = sada('paprsek', 16, 0.042, 0.1, 100);
	const mistaM = mat('odrazy', '#7048e8', { kov: 0, drsnost: 0.5 }, stale), kulickaM = new SphereGeometry(0.075, 20, 14), kulickaP = new SphereGeometry(0.19, 12, 8);
	const mista = Array.from({ length: 12 }, () => { const g = n.skupina('odrazy', { v: sk.odrazy }); n.pridej('odrazy', kulickaM, mistaM, { v: g }); tukaci('odrazy', kulickaP, g, 150); return g; });
	const kolmiceV = n.efekt(new Group()); // kolmice v místě, kde je úhel dopadu nejmenší
	for (const y of [-0.42, -0.26, -0.1, 0.06, 0.22, 0.38]) kolmiceV.add(new Mesh(new CylinderGeometry(0.02, 0.02, 0.1, 8).translate(0, y, 0), new MeshBasicMaterial({ color: '#343a40' })));

	// ── značky pohybu světla: stejné časové rozestupy, ve skle proto menší vzdálenosti ──
	const kulicky = n.efekt(new InstancedMesh(new SphereGeometry(0.085, 18, 12), new MeshBasicMaterial({ color: '#ffe45e' }), KULICEK)); kulicky.frustumCulled = false; kulicky.name = 'kulicky';
	const obrys = n.efekt(new InstancedMesh(new SphereGeometry(0.108, 18, 12), new MeshBasicMaterial({ color: '#7a3b00', side: 1 }), KULICEK)); obrys.frustumCulled = false; // tmavý obrys (jen zadní strany)
	const m4 = new Matrix4();

	// ── popisky ──
	const INK = '#2b2a26', ALFA = '#5f3dc4', BETA = '#a84300', TYRKYS = '#0b5c6b';
	const naRozhrani = (s) => s.varianta !== 'vlakno', ven = (s) => s.varianta === 'ven';
	/** Popisek, který si místo (a text) určuje sám podle nakresleného stavu. */
	const popisek = (t, b, kdy, kde, text) => n.popisek(t, [0, 0, 0], b, function (s) { if (!kdy(s)) return false; const q = kde(s); this.misto.set(q[0], q[1], q[2] ?? 0); if (text) { const x = text(s); if (this.el.textContent !== x) this.el.textContent = x; } return true; });
	/** Písmeno úhlu: v ose výseče, u malého úhlu na druhé straně paprsku, aby ho nezakrylo. */
	const uVysece = (smer, y, uhel) => { const u = (uhel < 46 ? uhel + 20 : uhel / 2) * F.RAD, r = uhel < 46 ? 1.4 : 1.3; return [smer * r * Math.sin(u), y * r * Math.cos(u) + 0.08]; };
	popisek('α', ALFA, (s) => naRozhrani(s) && deje.rozhrani.alfa > 1, (s) => uVysece(-1, ven(s) ? -1 : 1, deje.rozhrani.alfa));
	popisek('β', BETA, (s) => naRozhrani(s) && deje.rozhrani.beta > 1, (s) => uVysece(1, ven(s) ? 1 : -1, deje.rozhrani.beta));
	popisek('vzduch', INK, naRozhrani, (s) => (ven(s) ? [-1.75, 1.45] : [1.75, 1.45]));
	popisek('sklo', TYRKYS, naRozhrani, (s) => (ven(s) ? [0.5, -1.62] : [-0.6, -1.62]));
	popisek('kolmice', INK, naRozhrani, (s) => [-0.8, ven(s) ? 2.45 : -2.3]);
	popisek('rozhraní', TYRKYS, naRozhrani, (s) => (ven(s) ? [-1.5, 0.48, SKLO_Z[1]] : [1.5, 0.48, SKLO_Z[1]]));
	popisek('úplný odraz', ALFA, (s) => ven(s) && deje.rozhrani.stav === 'odraz', () => [1.35, 0.5]);
	const jeVlakno = (s) => s.varianta === 'vlakno' && slozeno(s);
	popisek('α', ALFA, jeVlakno, () => { const q = F.nejmensi(deje.vlakno); return [q.bod[0] - q.normala[0] * 0.78, q.bod[1] - q.normala[1] * 0.78]; }, () => `α = ${Math.round(F.nejmensi(deje.vlakno).uhel)}°`);
	popisek('světlo vychází', INK, jeVlakno, () => F.podKoncem(deje.vlakno));

	function obnovRozhrani(s) {
		const r = deje.rozhrani = F.rozhrani(P.alfa, s.varianta === 'ven'), sila = (id) => (s.vybrane.includes(id) ? 1.35 : 1);
		const useky = (kam, u, id, sipky) => kam.forEach((g, i) => (u[i] ? g.natahni(u[i][0], u[i][1], { sipka: sipky[u.length - 1][i], sila: sila(id) }) : (g.visible = false)));
		useky(dopad, r.dopad, 'dopadajici', [[0.5], [null, 0.4]]); useky(odchod, r.odchod, 'dalsi', [[0.62], [0.62, 0.9]]);
		lampa.namir(r.dopad[0][0], [-r.od[0], -r.od[1]]);
		const y = s.varianta === 'ven' ? -1 : 1;
		nakresli(uhelA, [0, y], r.od, 0.85); uhelB.visible = false; if (r.beta !== null) nakresli(uhelB, [0, -y], r.dal, 0.85);
		return [...r.dopad, ...r.odchod];
	}
	let ohnuto = P.ohyb;
	function obnovVlakno(s) {
		const v = deje.vlakno = F.vlakno(P.ohyb), sila = s.vybrane.includes('paprsek') ? 1.35 : 1;
		if (ohnuto !== P.ohyb) { ohnuto = P.ohyb; for (const g of [telo, prst, ...kraje]) g.ohni(P.ohyb); }
		const u = [[v.zacatek, v.body[0], false], ...v.body.slice(1).map((b, i) => [v.body[i], b, true]), [v.body.at(-1), v.vystup.konec, false]];
		cesta.forEach((g, i) => (u[i] && slozeno(s) ? g.natahni(u[i][0], u[i][1], { sipka: i === 0 ? 0.5 : i === u.length - 1 ? 0.85 : null, sila }) : (g.visible = false)));
		mista.forEach((g, i) => { g.visible = !!v.odrazy[i] && slozeno(s); if (g.visible) { g.position.set(...v.odrazy[i].bod, 0); g.scale.setScalar(s.vybrane.includes('odrazy') ? 1.3 : 1); } });
		lampa2.namir(odsunuta(v, s.rozlozeni), v.smerVstupu);
		if (!slozeno(s)) for (const j of jednotky) { // jmenovky jádro umisťuje podle obrysu dílu a ten se tu ohýbá
			const b = j.dil === 'vlakno' ? osaBody(P.ohyb) : j.dil === 'svitilna2' ? [0, 0.77].map((d) => zpatky(odsunuta(v, s.rozlozeni), v.smerVstupu, d)) : null;
			if (b) j.box.setFromPoints(b.map(([x, y]) => new Vector3(x, y, 0))).expandByScalar(j.dil === 'vlakno' ? F.A : 0.2);
		}
		const q = F.nejmensi(v), i = v.odrazy.indexOf(q), zpet = [v.body[i][0] - q.bod[0], v.body[i][1] - q.bod[1]], d = Math.hypot(...zpet);
		kolmiceV.position.set(...q.bod, 0.02); kolmiceV.quaternion.setFromUnitVectors(NAHORU, new Vector3(...q.normala, 0));
		nakresli(uhelV, q.normala, [zpet[0] / d, zpet[1] / d], 0.27); uhelV.position.set(...q.bod, 0.02);
		return u;
	}

	let krok = -1;
	model.nastavKrok = (i) => { const k = popis.kroky[i]; if (k) cil[k.varianta === 'vlakno' ? 'ohyb' : 'alfa'] = k.nastav; };
	return function obnov(s) {
		ted = s;
		if (s.krok !== krok) { krok = s.krok; model.nastavKrok(krok); }
		let hybe = false;
		for (const co of ['alfa', 'ohyb']) if (P[co] !== cil[co]) { const r = cil[co] - P[co]; P[co] = s.omezeny || Math.abs(r) < 0.25 ? cil[co] : P[co] + r * (1 - Math.exp(-s.dt / 0.12)); hybe ||= P[co] !== cil[co]; }
		const vl = s.varianta === 'vlakno';
		const u = vl ? obnovVlakno(s) : obnovRozhrani(s);
		if (vl) uhelA.visible = uhelB.visible = false; else uhelV.visible = false;
		kolmiceV.visible = vl && slozeno(s); uhelV.visible &&= slozeno(s);

		// sklo je průhledné vždy (jádro průhlednost při každém výběru vrací); nevybrané díly zešednou jen málo, paprsky vůbec
		for (const [id, m] of sklenene) { if (!m.transparent || m.depthWrite) { m.transparent = true; m.depthWrite = false; m.needsUpdate = true; } m.opacity = s.vybrane.includes(id) ? 0.62 : 0.4; m.color.copy(m.userData.barva); }
		if (s.vybrane.length) for (const [id, m] of obycejne) if (!s.vybrane.includes(id)) m.color.copy(m.userData.barva).lerp(SEDA, 0.3);
		for (const [, m] of stale) { m.color.copy(m.userData.barva); m.emissive.copy(m.userData.barva); m.emissiveIntensity = 0.45; }

		// kuličky: poloha podle doby letu, rychlost ve skle je 1,5krát menší
		const leti = s.vykon > 0 && (!vl || slozeno(s)); kulicky.visible = obrys.visible = leti; deje.kulicky = [];
		if (leti) {
			const casy = u.map(([a, b, sklo]) => Math.hypot(b[0] - a[0], b[1] - a[1]) / (sklo ? F.C_SKLO : F.C_VZDUCH)), cely = casy.reduce((a, b) => a + b, 0);
			for (let i = 0; i < KULICEK; i++) {
				let t = (s.cas % ROZESTUP) + i * ROZESTUP, k = 0; const je = t < cely;
				while (je && t > casy[k]) t -= casy[k++];
				const [a, b] = u[k], q = je ? t / casy[k] : 0, x = a[0] + (b[0] - a[0]) * q, y = a[1] + (b[1] - a[1]) * q;
				for (const m of [kulicky, obrys]) m.setMatrixAt(i, m4.makeScale(...Array(3).fill(je ? 1 : 0)).setPosition(x, y, 0.03));
				if (je) deje.kulicky.push([x, y, u[k][2]]);
			}
			kulicky.instanceMatrix.needsUpdate = obrys.instanceMatrix.needsUpdate = true;
		}
		ukaz(s.varianta, cil, slozeno(s));
		return hybe;
	};
}

const zpatky = (bod, smer, d) => [bod[0] - smer[0] * d, bod[1] - smer[1] * d];
const odsunuta = (v, t) => zpatky(v.zacatek, v.smerVstupu, ODSTUP * t);
const osaBody = (o) => Array.from({ length: 31 }, (_, i) => F.osa((i / 30) * F.DELKA, o).bod);

/** Záběr: na rozhraní stálý, u vlákna podle ohybu, aby bylo co největší. */
function zaber() {
	const v = ted?.varianta ?? popis.vychoziVarianta;
	if (v === 'dovnitr') return [[-3.25, -3, -0.3], [3, 3.3, 0.55]];
	if (v === 'ven') return [[-3.25, -3.3, -0.3], [3, 3, 0.55]];
	const o = Math.round(cil.ohyb), c = F.vlakno(o), q = F.nejmensi(c), okolo = ([x, y], a, b) => [[x - a, y - b], [x + a, y + b]], body = osaBody(o).flatMap((b) => okolo(b, 0.45, 0.45)), r = ted.rozlozeniCil;
	if (r > 0) body.push(...okolo(zpatky(odsunuta(c, r), c.smerVstupu, 0.77), 0.2, 0.2)); // rozložené: jen vlákno a odsunutá svítilna
	else body.push(c.vystup.konec, ...okolo(F.podKoncem(c), 0.6, 0.6), ...okolo([q.bod[0] - q.normala[0] * 0.78, q.bod[1] - q.normala[1] * 0.78], 0.6, 0.35), zpatky(c.zacatek, c.smerVstupu, 0.85));
	const x = body.map((b) => b[0]), y = body.map((b) => b[1]), z = (a) => Math.round(a * 100) / 100;
	return [[z(Math.min(...x) - 0.1), z(Math.min(...y) - 0.1), -F.A], [z(Math.max(...x) + 0.1), z(Math.max(...y) + 0.1), F.A]];
}

function pripoj({ koren, scena, karta }) {
	const s = scena.stav, posuv = koren.querySelector('.m3-posuv input'), svetlo = ['paprsek', 'odrazy'];
	jednotky = scena.jednotky;
	/** Rozloženým vláknem nic neletí: pohyb se zastaví a výběr paprsku zhasne. */
	const zhasni = () => { if (!s.rozlozeniCil) return; if (s.bezi) scena.chod(false); if (s.vybrane.some((x) => svetlo.includes(x))) scena.vyber(null); karta(); };
	posuv.addEventListener('input', zhasni);
	const lupa = koren.querySelector('.m3-lupa'), panel = oziv(koren, (co, hodnota) => {
		if (s.krok >= 0) scena.vyber(null); // ruční nastavení krok zruší, aby u jiného obrazu nezůstala jeho věta
		cil[co] = P[co] = hodnota;
		if (co === 'ohyb') scena.vychozi(); // tvar se změnil: celé vlákno zpátky do záběru
		karta(); scena.budik();
	});
	ukaz = (varianta, nastaveni, cely) => { panel(varianta, nastaveni, cely); const dole = varianta !== 'dovnitr'; if (lupa.classList.contains('m3-dole') !== dole) lupa.classList.toggle('m3-dole', dole); }; // na telefonu by tlačítka kryla vrchol oblouku a paprsek mířící vpravo nahoru
	koren.addEventListener('click', (e) => {
		const b = e.target.closest('button'); if (!b) return;
		if (b.dataset.krok || b.dataset.akce === 'dalsi') { model.nastavKrok(s.krok); scena.budik(); }
		if (b.dataset.akce === 'rozloz') zhasni();
		else if (s.rozlozeniCil && (b.dataset.varianta || svetlo.includes(b.dataset.dil) || (b.dataset.akce === 'chod' && s.bezi))) { scena.rozloz(0); karta(); } // pohyb a paprsek patří ke složenému
		if (b.dataset.varianta) scena.vychozi(); // po otočení nebo přiblížení by druhý obraz nebyl celý vidět
	});
	ukaz(s.varianta, cil, true);
}

export const model = { ...popis, postav, pripoj, zaber, rychlost: 0.2, ov: { P, cil, deje, F } }; // ov = pro zkoušky
