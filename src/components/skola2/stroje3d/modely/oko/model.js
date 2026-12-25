// Oko: stavba 3D dílů a jejich děj. Průchod paprsků počítá optika.js, tvary dílů jsou v tvar.js, texty v popis.js.
import { Mesh, Group, InstancedMesh, SphereGeometry, CylinderGeometry, ConeGeometry, TorusGeometry, PlaneGeometry, BoxGeometry, BufferGeometry, Float32BufferAttribute, MeshBasicMaterial, MeshStandardMaterial, CanvasTexture, SRGBColorSpace, DoubleSide, Matrix4, Quaternion, Vector3, Color } from 'three';
import { TAU, rotacni } from '../../jadro/tvary.js';
import { geometrie } from '../../jadro/scena.js';
import * as O from './optika.js';
import * as T from './tvar.js';
import { kresliPredmet, BARVY } from './predmet.js';
import { popisPro } from './popis.js';

const SEDA = new Color('#ccd2d8'), OSA_Y = new Vector3(0, 1, 0);
const plynule = (a, cil, dt, doba) => { const d = cil - a, k = dt / doba; return Math.abs(d) <= k ? cil : a + Math.sign(d) * k; };
const hladce = (t) => t * t * (3 - 2 * t);
const basic = (barva, navic = {}) => new MeshBasicMaterial({ color: barva, toneMapped: false, ...navic });

/** Společné pomůcky obou nastavení: materiály, které v kroku zešednou jen trochu, a tyčky mezi dvěma body. */
function pomucky(n) {
	const kryci = [], pruhledne = [], m4 = new Matrix4(), q = new Quaternion(), a = new Vector3(), b = new Vector3(), s = new Vector3();
	return {
		kryci(id, barva, o) { const m = n.material(id, barva, o); kryci.push([id, m]); return m; },
		pruhledny(id, barva, kryti) { const m = n.material(id, barva, { kov: 0, drsnost: 0.25, oboustranny: true }); pruhledne.push([id, m, kryti]); return m; },
		/** Průhledný díl: k viditelnému tvaru patří neviditelný dvojník, který jen zapíše hloubku. Klepnutí tak vybere to, co je nejblíž, i když je to průhledné. */
		dvojnik(o, poradi = 10) { const d = new Mesh(o.geometry, new MeshBasicMaterial({ colorWrite: false, transparent: true, side: DoubleSide })); d.renderOrder = poradi; d.raycast = () => {}; o.add(d); return d; },
		barvy(st) { // jádro nevybrané díly silně zešedí; tady stačí méně, ať je oko pořád čitelné
			if (st.vybrane.length) for (const [id, m] of kryci) if (!st.vybrane.includes(id)) m.color.copy(m.userData.barva).lerp(SEDA, 0.35);
			for (const [id, m, kryti] of pruhledne) { // jádro průhlednost vrací, proto se nastavuje v každém snímku
				const v = st.vybrane.includes(id), k = Math.max(kryti, kryti + (0.5 - kryti) * st.rozlozeni); m.transparent = true; m.depthWrite = false; m.emissiveIntensity = v ? 0.5 : 0; m.opacity = v ? Math.min(0.75, k * 2) : k;
				m.color.copy(m.userData.barva); if (st.vybrane.length && !v) m.color.lerp(SEDA, 0.35);
			}
		},
		tycka(mesh, i, [x0, y0, z0 = 0], [x1, y1, z1 = 0], r) { a.set(x0, y0, z0); b.set(x1, y1, z1); s.subVectors(b, a); const d = s.length(); if (d < 1e-4) return mesh.setMatrixAt(i, m4.makeScale(0, 0, 0)); q.setFromUnitVectors(OSA_Y, s.divideScalar(d)); mesh.setMatrixAt(i, m4.compose(a.add(b).multiplyScalar(0.5), q, s.set(r, d, r))); },
		kulicka(mesh, i, x, y, z, r) { mesh.setMatrixAt(i, m4.makeScale(r, r, r).setPosition(x, y, z)); },
		nic(mesh, i) { mesh.setMatrixAt(i, m4.makeScale(0, 0, 0)); },
		hromada(jmeno, tvar, material, pocet) { const o = n.efekt(new InstancedMesh(tvar, material, pocet)); o.name = jmeno; o.frustumCulled = false; for (let i = 0; i < pocet; i++) o.setMatrixAt(i, m4.makeScale(0, 0, 0)); return o; },
	};
}
const okno = (n, trida, obsah) => { const e = document.createElement('div'); e.className = 'ok-okno ' + trida; e.innerHTML = obsah; n.platno.parentElement.append(e); return e; };
const znak = (o, jmeno) => { o.name = jmeno; return o; };

// ══ celé oko ══
const VYCHOZI = { zdrave: 'strom', kratko: 'strom', daleko: 'kvetina' };
const PAPRSKU = 6, CAREK = 5, KULICEK = 3, VRCHOL = '#e8590c', PATA = '#1971c2'; // barvy paprsků jako na obrázcích stránky
const CHVILE = 0.6;

function postavOko(n, model) {
	const P = pomucky(n), vz = (id, barva, o) => P.kryci(id, barva, { kov: 0, drsnost: 0.7, oboustranny: true, ...o });
	const dej = model.dej = { predmet: 'strom', bryle: false, mozek: false, jen: false };

	// ── díly oka: co je blíž k divákovi než rovina řezu, v řezu zmizí ──
	const kus = (id, [a, b], m, poradi) => { for (const cast of ['zadni', 'predni']) { const o = n.pridej(id, T.obal(a, b, { cast }), m, { predni: cast === 'predni' }); if (poradi) { o.renderOrder = poradi; P.dvojnik(o); } } };
	const bila = vz('stena', '#dfe3e6'); kus('stena', T.PROFIL.stena, bila); kus('stena', T.PROFIL.zaves, bila);
	kus('sitnice', T.PROFIL.sitnice, vz('sitnice', '#a78bda'));
	kus('duhovka', T.PROFIL.duhovka, vz('duhovka', '#a9713f'));
	kus('komora', T.PROFIL.komora, P.pruhledny('komora', '#a5d8ff', 0.3), 5);
	kus('rohovka', T.PROFIL.rohovka, P.pruhledny('rohovka', '#74c0fc', 0.5), 6);
	{ // duhovka i rohovka jsou v řezu úzké proužky: na telefonu je chytí i klepnutí těsně vedle
		const [a, b] = T.PROFIL.duhovka, nic = basic('#fff', { transparent: true, colorWrite: false, depthWrite: false }), o = n.pridej('duhovka', T.obal(a.map(([x, r]) => [x - 0.13, r]), b.map(([x, r]) => [x + 0.13, r]), { rez: (x) => T.rezV(x) + 0.05 }), nic); o.name = 'okoli-duhovky';
		n.pridej('rohovka', T.obal(T.OKOLI_ROHOVKY, T.PROFIL.rohovka[0]), nic).name = 'okoli-rohovky';
	}
	// sklivec vyplňuje celé oko, ale klepnout jde jen na jeho střed: kolem něj má přednost sítnice, která leží za ním
	const mSklivec = P.pruhledny('sklivec', '#c3efdc', 0.2), stredSklivce = n.skupina('sklivec'), vypln = n.efekt(new Mesh(geometrie(T.obal(...T.PROFIL.sklivec)), basic('#c3efdc', { transparent: true, opacity: 0.08, depthWrite: false, side: DoubleSide }))); vypln.name = 'vypln'; vypln.renderOrder = 3.2;
	for (const cast of ['zadni', 'predni']) { const o = n.pridej('sklivec', T.obal(...T.PROFIL.sklivec, { cast }), mSklivec, { v: stredSklivce, predni: cast === 'predni' }); o.renderOrder = 4; P.dvojnik(o, 3.5); }
	const cocka = n.pridej('cocka', T.cockaTvar(0.2), P.pruhledny('cocka', '#4dabf7', 0.55)); cocka.renderOrder = 3; P.dvojnik(cocka);
	const N = T.NERV, smer = new Vector3(...N.smer, 0), osaNervu = new Quaternion().setFromUnitVectors(OSA_Y, smer);
	const nerv = n.pridej('nerv', new CylinderGeometry(N.r, N.r * 0.92, N.ke - N.od, 32), vz('nerv', '#f48fb1')); nerv.quaternion.copy(osaNervu); nerv.position.copy(smer).multiplyScalar((N.od + N.ke) / 2);

	// ── brýle: odložené visí nad paprsky ──
	const skla = {};
	for (const id of ['rozptylka', 'spojka']) {
		const g = n.skupina(id); g.name = id; g.position.x = O.X.bryle;
		const sklo = n.pridej(id, T.bryleTvar(id), P.pruhledny(id, '#74c0fc', 0.6), { v: g }); sklo.renderOrder = 3; P.dvojnik(sklo);
		n.pridej(id, new TorusGeometry(T.BRYLE_VYSKA + 0.03, 0.055, 14, 56).rotateY(TAU / 4), vz(id, '#343a40', { drsnost: 0.4 }), { v: g });
		skla[id] = g;
	}

	// ── předměty ──
	const pevne = (barva) => new MeshStandardMaterial({ color: barva, metalness: 0, roughness: 0.8 }), predmety = {};
	{
		const strom = n.efekt(new Group()), { x, h } = O.PREDMET.strom, kmen = pevne(BARVY.kmen), listi = pevne(BARVY.listi), trava = pevne(BARVY.trava); strom.name = 'strom'; strom.position.x = x;
		strom.add(new Mesh(new CylinderGeometry(0.1, 0.14, 0.95, 18).translate(0, -h + 0.52, 0), kmen), new Mesh(new CylinderGeometry(0.46, 0.46, 0.06, 32).translate(0, -h + 0.03, 0), trava));
		for (const [y, r] of [[0.62, 0.43], [0.22, 0.52]]) strom.add(new Mesh(new SphereGeometry(r, 32, 20).translate(0, y, 0), listi));
		const kvet = n.efekt(new Group()), k = O.PREDMET.kvetina, zelen = pevne(BARVY.stonek); kvet.name = 'kvetina'; kvet.position.x = k.x;
		kvet.add(new Mesh(new CylinderGeometry(0.035, 0.035, 0.75, 12).translate(0, -k.h + 0.375, 0), zelen));
		for (const s of [-1, 1]) for (const osa of [0, TAU / 4]) kvet.add(new Mesh(new SphereGeometry(1, 20, 12).scale(0.2, 0.06, 0.07).rotateZ(s * 0.6).translate(s * 0.17, -0.3, 0).rotateY(osa), zelen));
		for (let i = 0; i < 6; i++) kvet.add(new Mesh(new SphereGeometry(1, 20, 14).scale(0.13, 0.25, 0.09).rotateZ(-0.22).translate(0.14, 0.4, 0).rotateY((i * TAU) / 6), pevne(i % 2 ? BARVY.kvet : BARVY.kvet2)));
		Object.assign(predmety, { strom, kvetina: kvet });
	}

	// ── paprsky, čárkované pokračování za sítnicí, kuličky světla ──
	const barvaPaprsku = (o, naJeden) => { for (let i = 0; i < o.count; i++) o.setColorAt(i, new Color(Math.floor(i / naJeden) < 3 ? VRCHOL : PATA)); return o; };
	const valec = new CylinderGeometry(1, 1, 1, 10), koule = new SphereGeometry(1, 14, 10);
	const paprsky = barvaPaprsku(P.hromada('paprsky', valec, basic('#fff'), PAPRSKU * 4), 4), carky = barvaPaprsku(P.hromada('carky', valec, basic('#fff'), PAPRSKU * CAREK), CAREK);
	const svetlo = P.hromada('svetlo', koule, basic('#ffd43b'), PAPRSKU * KULICEK), vzruch = n.efekt(new Group()); vzruch.name = 'vzruch';
	for (let i = 0; i < 3; i++) { const o = new Mesh(new TorusGeometry(N.r + 0.03, 0.045, 10, 36).rotateX(TAU / 4), basic('#ffd43b')); o.quaternion.copy(osaNervu); vzruch.add(o); }

	// ── obraz: na sítnici (rozmazaný podle paprsků) a v místě, kde se paprsky protnou ──
	const platno2d = (v) => Object.assign(document.createElement('canvas'), { width: v, height: v }), POLE = 0.72, V = 192;
	const ostry = platno2d(V), naSitnici = platno2d(V), textura = (c) => { const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t; };
	const tOstry = textura(ostry), tSitnice = textura(naSitnici);
	const zaplata = (() => {
		const m = 18, r = O.R.sitniceIn - 0.012, pos = [], uv = [], idx = [];
		for (let i = 0; i <= m; i++) for (let j = 0; j <= m; j++) { const y = POLE * ((2 * i) / m - 1), z = POLE * ((2 * j) / m - 1); pos.push(Math.sqrt(r * r - y * y - z * z), y, z); uv.push(j / m, i / m); if (i < m && j < m) { const p = i * (m + 1) + j; idx.push(p, p + m + 1, p + 1, p + 1, p + m + 1, p + m + 2); } }
		const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new Float32BufferAttribute(uv, 2)); g.setIndex(idx);
		const o = n.efekt(new Mesh(g, basic('#fff', { map: tSitnice, transparent: true, depthWrite: false, side: DoubleSide }))); o.name = 'obraz-na-sitnici'; o.renderOrder = 1; return o;
	})();
	const vMiste = znak(n.efekt(new Mesh(new PlaneGeometry(2, 2).rotateY(-TAU / 4), basic('#fff', { map: tOstry, transparent: true, depthWrite: false, side: DoubleSide }))), 'obraz-v-miste'); vMiste.renderOrder = 2;
	const ctx = (c) => { const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); return g; };
	/** Předmět s výškou vrcholu `vrchol` (záporná = hlavou dolů); plátno zabírá od −pole do +pole. */
	const nakresli = (c, druh, vrchol, pole) => { const g = ctx(c), k = (c.width / 2 / pole) * Math.abs(vrchol) / O.PREDMET[druh].h; g.translate(c.width / 2, c.height / 2); g.scale(k, -k * Math.sign(vrchol)); kresliPredmet(g, druh); };
	const pomocne = platno2d(V), BODY = [[0, 0]]; for (const [r, m] of [[0.45, 8], [0.85, 16]]) for (let i = 0; i < m; i++) BODY.push([r * Math.cos((i * TAU) / m), r * Math.sin((i * TAU) / m)]);
	function rozmaz(druh, vrchol, polomer) { // každý bod předmětu udělá na sítnici kruhovou skvrnu: součet posunutých ostrých obrazů
		nakresli(pomocne, druh, vrchol, POLE); const g = ctx(naSitnici), k = (V / 2 / POLE) * polomer;
		if (k < 2.2) { g.drawImage(pomocne, 0, 0); return; } // zdravé oko: ostře
		g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1 / BODY.length; for (const [x, y] of BODY) g.drawImage(pomocne, x * k, y * k); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
	}
	const vyrez = okno(n, 'ok-sitnice', '<canvas width="240" height="240" aria-hidden="true"></canvas><b></b><span aria-live="polite"></span>'), [sklo, nadpis, stav] = vyrez.children;
	function kresliVyrez(uhel, kryti) {
		const g = ctx(sklo), r = 120; g.beginPath(); g.arc(r, r, r - 3, 0, TAU); g.fillStyle = '#d9c8f5'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#7048a8'; g.stroke(); g.clip();
		g.translate(r, r); g.rotate(uhel); g.globalAlpha = kryti; g.drawImage(naSitnici, -r, -r, 2 * r, 2 * r); g.globalAlpha = 1;
	}

	// ── popisky ──
	const slozeno = (s) => s.rozlozeni < 0.02, INK = '#2b2a26', DOBRE = '#1f7a36', SPATNE = '#c92a2a';
	let obraz = '', bryleNasazene = false;
	n.popisek('vzdálený strom', [O.PREDMET.strom.x + 0.25, 1.62, 0], INK, (s) => slozeno(s) && dej.predmet === 'strom');
	n.popisek('blízká květina', [O.PREDMET.kvetina.x, 1.2, 0], INK, (s) => slozeno(s) && dej.predmet === 'kvetina');
	for (const [druh, text, x, barva] of [['na', 'obraz na sítnici', 0.9, DOBRE], ['pred', 'obraz před sítnicí', 0.6, SPATNE], ['za', 'obraz až za sítnicí', 1.3, SPATNE]]) n.popisek(text, [x, -2.4, 0], barva, (s) => slozeno(s) && obraz === druh);
	n.popisek('rozptylka (−)', [O.X.bryle, -0.98, 0], INK, (s) => slozeno(s) && s.varianta === 'kratko' && bryleNasazene);
	n.popisek('spojka (+)', [O.X.bryle, -0.98, 0], INK, (s) => slozeno(s) && s.varianta === 'daleko' && bryleNasazene);

	// ── ovládání ──
	const koren = n.platno.closest('[data-m3]'), tl = Object.fromEntries([...koren.querySelectorAll('[data-ok]')].map((b) => [b.dataset.ok, b]));
	const stisk = (b, v) => { if (b.getAttribute('aria-pressed') !== String(v)) b.setAttribute('aria-pressed', String(v)); };
	function tlacitka(vada) {
		stisk(tl.strom, dej.predmet === 'strom'); stisk(tl.kvetina, dej.predmet === 'kvetina'); stisk(tl.bryle, dej.bryle);
		const jde = O.rozmazane(vada, dej.predmet), t = !jde ? 'Brýle netřeba' : dej.bryle ? 'Sundat brýle' : 'Nasadit brýle'; tl.bryle.disabled = !jde; if (tl.bryle.textContent !== t) tl.bryle.textContent = t;
	}
	model.zmen = (co, vada) => { if (co === 'bryle') dej.bryle = !dej.bryle; else { dej.predmet = co; if (!O.rozmazane(vada, co)) dej.bryle = false; } };
	model.uklid = () => vyrez.remove();

	// ── děj ──
	let krok = -1, varianta = null, P1 = O.COCKA.dalka, nasazeni = 0, dosah = O.X.sitnice, otoceni = 0, klic = '', tl0 = 0, prvni = true;
	return function obnov(s) {
		model.ted = s;
		if (s.krok !== krok) { const k = model.kroky[s.krok]?.stav; if (k) Object.assign(dej, { predmet: k.predmet, bryle: !!k.bryle }); dej.mozek = !!k?.mozek; dej.jen = !!k?.jen; }
		if (s.varianta !== varianta) { if (s.krok < 0) { dej.predmet = VYCHOZI[s.varianta]; dej.bryle = false; } nasazeni = 0; }
		krok = s.krok; varianta = s.varianta;
		const vada = s.varianta, je = slozeno(s), dt = s.omezeny || prvni ? 1e3 : s.dt; prvni = false;

		// brýle nejdřív dojedou před oko, teprve pak lámou světlo
		const cilP = O.cocka(vada, dej.predmet), cilN = dej.bryle ? 1 : 0, cilD = dej.jen ? O.X.cocka : O.X.sitnice, cilO = dej.mozek ? 1 : 0;
		P1 = plynule(P1, cilP, dt, CHVILE / 0.12); nasazeni = plynule(nasazeni, cilN, dt, CHVILE); dosah = plynule(dosah, cilD, dt, CHVILE / 2.7); otoceni = plynule(otoceni, cilO, dt, CHVILE);
		bryleNasazene = nasazeni === 1;
		const Pb = (O.BRYLE[vada] ?? 0) * hladce(Math.max(0, (nasazeni - 0.6) / 0.4)), c = O.chod(dej.predmet, P1, Pb), kryti = Math.min(1, Math.max(0, (dosah - 1.2) / 0.4));
		model.vypocet = c; // pro zkoušky
		obraz = dosah < O.X.sitnice ? '' : c.naSitnici ? 'na' : c.ohnisko < O.X.sitnice ? 'pred' : 'za';

		P.barvy(s);
		const tloustka = O.tloustka(P1);
		if (Math.abs(tloustka - tl0) > 1e-4) { tl0 = tloustka; const d = T.cockaTvar(tloustka).pos; const g = cocka.geometry; g.attributes.position.array.set(d); g.attributes.position.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere(); }
		const vyska = T.ODLOZENE * (1 - hladce(Math.min(1, nasazeni / 0.6))); for (const g of Object.values(skla)) g.position.y = vyska + (T.ODLOZENE - vyska) * Math.min(1, s.rozlozeni * 4); // v rozloženém oku mají brýle stálé místo
		vypln.visible = je && s.rez; stredSklivce.scale.setScalar(0.78 + 0.22 * Math.min(1, s.rozlozeni * 2)); stredSklivce.position.x = 0.12 * (1 - Math.min(1, s.rozlozeni * 2));

		// paprsky
		for (const [druh, o] of Object.entries(predmety)) o.visible = je && druh === dej.predmet;
		for (const o of [paprsky, carky, zaplata]) o.visible = je;
		const bezi = s.vykon > 0, za = c.ohnisko > O.X.sitnice + 0.05 && dosah === O.X.sitnice; svetlo.visible = je && bezi; carky.visible = je && za;
		c.paprsky.forEach(({ body, u }, i) => {
			let konec = body.length - 1;
			for (let j = 0; j < 4; j++) { const a = body[j], b = body[j + 1], k = b[0] > dosah + 0.05 ? (dosah - a[0]) / (b[0] - a[0]) : 1; if (k <= 0) { P.nic(paprsky, i * 4 + j); konec = Math.min(konec, j); continue; } P.tycka(paprsky, i * 4 + j, a, [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], 0.028); }
			const [x0, y0] = body[4], x1 = c.ohnisko; for (let j = 0; j < CAREK; j++) { if (!za) { P.nic(carky, i * CAREK + j); continue; } const f = (t) => { const x = x0 + (x1 - x0) * t; return [x, y0 + u * (x - x0)]; }; P.tycka(carky, i * CAREK + j, f((j + 0.35) / CAREK), f((j + 0.95) / CAREK), 0.022); }
			const od = body[0][0], ke = Math.min(dosah, body[4][0]); for (let j = 0; j < KULICEK; j++) { const x = od + (ke - od) * ((s.cas * 0.3 + j / KULICEK) % 1), m = Math.max(1, body.findIndex((b) => b[0] >= x)), a = body[m - 1], b = body[m]; P.kulicka(svetlo, i * KULICEK + j, x, a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]), 0.02, 0.065); }
		});
		for (const o of [paprsky, carky, svetlo]) o.instanceMatrix.needsUpdate = true;
		vzruch.visible = je && dej.mozek; vzruch.children.forEach((o, i) => o.position.copy(smer).multiplyScalar(1.98 + 0.74 * ((s.cas * 0.6 + i / 3) % 1)));

		// obraz: textury se kreslí znovu, jen když se změní
		const k = [dej.predmet, c.vrcholNaSitnici.toFixed(4), c.rozmazani.toFixed(4), c.vyskaObrazu.toFixed(3)].join();
		const zmena = k !== klic; if (zmena) { klic = k; rozmaz(dej.predmet, c.vrcholNaSitnici, c.rozmazani); tSitnice.needsUpdate = true; }
		zaplata.material.opacity = kryti;
		const vzduch = !c.naSitnici && c.ohnisko > -0.7 && c.ohnisko < 2.9; vMiste.visible = je && kryti === 1 && vzduch;
		if (vMiste.visible) { const v = Math.abs(c.vyskaObrazu) * 1.1; if (zmena) { nakresli(ostry, dej.predmet, c.vyskaObrazu, v); tOstry.needsUpdate = true; } vMiste.position.x = c.ohnisko; vMiste.scale.set(v, v, v); vMiste.material.opacity = c.ohnisko > O.X.sitnice ? 0.65 : 0.95; }
		kresliVyrez(hladce(otoceni) * Math.PI, kryti);
		vyrez.hidden = !je; const t1 = otoceni > 0.5 ? 'Co vidíme' : 'Na sítnici', t2 = kryti < 1 ? 'zatím nic' : c.naSitnici ? 'ostře' : 'rozmazaně';
		if (nadpis.textContent !== t1) nadpis.textContent = t1; if (stav.textContent !== t2) { stav.textContent = t2; stav.style.color = t2 === 'rozmazaně' ? SPATNE : t2 === 'ostře' ? DOBRE : INK; }
		tlacitka(vada);
		return P1 !== cilP || nasazeni !== cilN || dosah !== cilD || otoceni !== cilO;
	};
}

// ══ sítnice zblízka ══
const SVETLA = { c: '#ff3b30', z: '#21c24a', m: '#2f7bff', sero: '#c3cbd3' }, DRUH = { c: 'cipkyC', z: 'cipkyZ', m: 'cipkyM', sero: 'tycinky' };
const BARVA = { cipkyC: '#d9383a', cipkyZ: '#2f9e44', cipkyM: '#2a6fd6', tycinky: '#aab2ba' };

function postavSitnici(n, model) {
	const P = pomucky(n), dej = model.dej = { svetla: 'czm' }, zaren = {};
	const { x0, x1, y, z } = T.VRSTVA, deska = n.pridej('vrstva', new BoxGeometry(x1 - x0, 2 * y, 2 * z).translate((x0 + x1) / 2, 0, 0), P.pruhledny('vrstva', '#a78bda', 0.55)); deska.renderOrder = 2; P.dvojnik(deska);
	const tvarC = rotacni(T.BUNKA.cipek, 0, TAU, 28), tvarT = rotacni(T.BUNKA.tycinka, 0, TAU, 28);
	for (const id of Object.values(DRUH)) {
		const m = n.material(id, BARVA[id], { kov: 0, drsnost: 0.55 }), bunky = T.BUNKY.filter((b) => b.druh === id);
		for (const b of bunky) { const g = n.skupina(id); g.position.set(0, b.y, b.z); n.pridej(id, id === 'tycinky' ? tvarT : tvarC, m, { v: g }); }
		const zar = P.hromada('zar-' + id, new SphereGeometry(1, 24, 16).scale(0.95, 0.42, 0.42), basic(BARVA[id], { transparent: true, opacity: 0, depthWrite: false }), bunky.length);
		bunky.forEach((b, i) => P.kulicka(zar, i, 1.55, b.y, b.z, 1)); zar.renderOrder = 3; zaren[id] = { m, zar, svit: new Color(id === 'tycinky' ? '#fff3bf' : BARVA[id]) };
	}
	// světlo: rovnoběžné paprsky zleva, každá barva zvlášť
	const svazky = Object.fromEntries(Object.keys(SVETLA).map((k) => {
		const m = basic(SVETLA[k], { transparent: true }), tyce = P.hromada('paprsky-' + k, new CylinderGeometry(1, 1, 1, 10), m, 5), hroty = P.hromada('hroty-' + k, new ConeGeometry(0.075, 0.2, 14).rotateZ(-TAU / 4), m, 5), kulicky = P.hromada('svetlo-' + k, new SphereGeometry(1, 14, 10), basic(k === 'sero' ? '#e9ecef' : '#ffd43b'), 10);
		const vysky = T.RADY.map((r) => r + (T.PAPRSKY[k] ?? 0)); vysky.forEach((v, i) => { P.tycka(tyce, i, [T.PAPRSEK_OD, v, 0.4], [T.PAPRSEK_DO - 0.15, v, 0.4], k === 'sero' ? 0.018 : 0.034); P.kulicka(hroty, i, T.PAPRSEK_DO - 0.08, v, 0.4, 1); });
		return [k, { m, tyce, hroty, kulicky, vysky, sila: 0 }];
	}));
	const vjemOkno = okno(n, 'ok-barva', '<i></i><span aria-live="polite"></span>'), [vzorek, napis] = vjemOkno.children, koren = n.platno.closest('[data-m3]'), scenaEl = n.platno.parentElement;
	const INK = '#2b2a26', sviti = (k) => (k === 'sero' ? dej.svetla === 'sero' : dej.svetla !== 'sero' && dej.svetla.includes(k));
	n.popisek('světlo', [-2.4, 2.28, 0.4], INK, () => dej.svetla && dej.svetla !== 'sero'); n.popisek('slabé světlo', [-2.4, 2.28, 0.4], INK, () => dej.svetla === 'sero');
	for (const [k, i, text, barva] of [['c', 0, 'červená', '#c92a2a'], ['z', 2, 'zelená', '#1f7a36'], ['m', 4, 'modrá', '#1558b0'], ['sero', 1, 'tyčinky', INK]]) n.popisek(text, [2.85, T.RADY[i] + 0.1, 0.8], barva, () => sviti(k));
	const tl = [...koren.querySelectorAll('[data-ok]')];
	model.zmen = (co) => { if (co === 'sero') dej.svetla = dej.svetla === 'sero' ? '' : 'sero'; else { const m = new Set(dej.svetla === 'sero' ? '' : dej.svetla); if (!m.delete(co)) m.add(co); dej.svetla = ['c', 'z', 'm'].filter((x) => m.has(x)).join(''); } };
	model.uklid = () => { vjemOkno.remove(); scenaEl.classList.remove('ok-tma'); };

	let krok = -1, prvni = true, ceka = false;
	return function obnov(s) {
		model.ted = s;
		if (s.krok !== krok) { krok = s.krok; const k = model.kroky[krok]?.stav; if (k) dej.svetla = k.svetla; }
		if (dej.svetla) { if (ceka) { ceka = false; s.bezi = true; } } else if (s.bezi) { ceka = true; s.bezi = false; } // ve tmě není co pouštět, s novým světlem se děj rozjede dál
		const dt = s.omezeny || prvni ? 1e3 : s.dt; prvni = false;
		P.barvy(s);
		let dal = false;
		for (const [k, v] of Object.entries(svazky)) {
			const cil = sviti(k) ? 1 : 0; v.sila = plynule(v.sila, cil, dt, 0.35); dal ||= v.sila !== cil;
			v.m.opacity = v.sila * (k === 'sero' ? 0.75 : 1); v.tyce.visible = v.hroty.visible = v.sila > 0; v.kulicky.visible = v.sila > 0 && s.vykon > 0;
			if (v.kulicky.visible) { const od = T.PAPRSEK_OD, d = T.PAPRSEK_DO - od; for (let i = 0; i < 10; i++) P.kulicka(v.kulicky, i, od + d * ((s.cas * 0.45 + i * 0.5 + (i >> 1) * 0.13) % 1), v.vysky[i >> 1], 0.4, k === 'sero' ? 0.05 : 0.075); v.kulicky.instanceMatrix.needsUpdate = true; }
			// buňka reaguje jen na své světlo: rozzáří se, ostatní zůstanou tmavší
			const { m, zar, svit } = zaren[DRUH[k]], vybrana = s.vybrane.includes(DRUH[k]);
			m.color.copy(m.userData.barva); if (!vybrana) m.color.lerp(SEDA, 0.4 * (1 - v.sila));
			if (v.sila > 0) { m.emissive.copy(svit); m.emissiveIntensity = 0.75 * v.sila; }
			zar.visible = v.sila > 0; zar.material.opacity = 0.3 * v.sila;
		}
		const w = T.vjem(dej.svetla); if (napis.textContent !== w.text) { napis.textContent = w.text; vzorek.style.background = w.barva; }
		scenaEl.classList.toggle('ok-tma', !dej.svetla || dej.svetla === 'sero');
		for (const b of tl) { const v = String(sviti(b.dataset.ok)); if (b.getAttribute('aria-pressed') !== v) b.setAttribute('aria-pressed', v); }
		return dal;
	};
}

/** Tlačítka modelu: zruší krok a výběr; rozložené oko se nejdřív složí. */
function pripoj({ koren, scena, karta }) {
	const s = scena.stav, model = scena.model;
	koren.addEventListener('click', (e) => {
		const b = e.target.closest('button'); if (!b) return;
		if (b.dataset.varianta && b.dataset.varianta !== s.varianta) { scena.vyber(null); scena.vychozi(); }
		if (b.dataset.ok) { scena.vyber(null); if (s.rozlozeniCil > 0) scena.rozloz(0); model.zmen(b.dataset.ok, s.varianta); scena.budik(); }
		if (b.dataset.akce === 'chod' && !s.bezi && model.dej.svetla === '') { scena.vyber(null); model.dej.svetla = 'czm'; } // Pustit světlo ve tmě rozsvítí všechna tři
		if (b.dataset.akce === 'chod' && !s.bezi && s.rozlozeniCil > 0) scena.rozloz(0); // světlo je vidět jen ve složeném oku
	}, true);
}

export function modelPro(nastaveni = 'oko') {
	let platno = null; const nizky = () => !!platno && innerWidth < 1000 && platno.clientHeight < 300 && platno.clientWidth > 1.5 * platno.clientHeight, tesne = () => !!platno && innerWidth >= 1000 && platno.clientWidth < 640;
	const model = { ...popisPro(nastaveni), pripoj, rychlost: 0.2, ted: null, zaber: () => T.zaber(nastaveni, model.ted?.varianta ?? 'zdrave', hladce(model.ted?.rozlozeni ?? 0), platno?.clientWidth < 640, nizky(), tesne()) };
	model.postav = (n) => { model.ted = null; platno = n.platno; return (nastaveni === 'oko' ? postavOko : postavSitnici)(n, model); };
	return model;
}
export const model = modelPro('oko');
