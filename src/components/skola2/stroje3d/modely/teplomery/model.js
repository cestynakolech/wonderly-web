// Teploměry a termostat: stavba 3D dílů, chod a ovládání. Čísla počítá vypocet.js.
import { Color, Mesh, Group, BoxGeometry, CylinderGeometry, SphereGeometry, TorusGeometry, TubeGeometry, RingGeometry, CircleGeometry, PlaneGeometry, LatheGeometry, ExtrudeGeometry, ShapeGeometry, Shape, Path, Curve, Vector2, Vector3, BufferGeometry, Float32BufferAttribute, MeshStandardMaterial, MeshBasicMaterial, InstancedMesh, Matrix4, CanvasTexture, SRGBColorSpace } from 'three';
import * as V from './vypocet.js';
import { popisPro, BARVY, vetaTeplomery, vetaTermostat } from './popis.js';

const INK = '#2b2a26', SEDA = new Color('#ccd2d8'), ZHNE = new Color('#ff5a1f'), RAD = Math.PI / 180, PUL = Math.PI / 2;
const TEMPO_KROKU = 0.65; // kroky termostatu jdou pomaleji než chod, aby se stihly přečíst
const pamet = {}; // stav přežije uspání modelu mimo obrazovku

// ── tvary ───────────────────────────────────────────────────────────────────
/** Plocha z mřížky bodů f(i/m, j/k); prepis ji přepočítá na nový tvar. */
function sit(m, k, f) {
	const g = new BufferGeometry(), idx = [];
	for (let i = 0; i < m; i++) for (let j = 0; j < k; j++) { const a = i * (k + 1) + j, b = a + k + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
	g.setAttribute('position', new Float32BufferAttribute(new Float32Array((m + 1) * (k + 1) * 3), 3)); g.setIndex(idx);
	g.userData = { m, k }; return prepis(g, f);
}
function prepis(g, f) {
	const { m, k } = g.userData, a = g.attributes.position;
	for (let i = 0; i <= m; i++) for (let j = 0; j <= k; j++) a.setXYZ(i * (k + 1) + j, ...f(i / m, j / k));
	a.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
}
/** Kovový pás podél křivky u → [x, y, kolmice x, kolmice y], mezi t0 a t1 od křivky a mezi hloubkami z0 a z1. */
function pas(n, id, mat, m, [t0, t1], [z0, z1], krivka, v) {
	const bod = (c, u, t, z) => { const [x, y, nx, ny] = c(u); return [x + nx * t, y + ny * t, z]; }, smes = (a, b, j) => a + (b - a) * j;
	const strany = [(c) => (i, j) => bod(c, i, t1, smes(z0, z1, j)), (c) => (i, j) => bod(c, i, t0, smes(z1, z0, j)), (c) => (i, j) => bod(c, i, smes(t0, t1, j), z1), (c) => (i, j) => bod(c, i, smes(t1, t0, j), z0)];
	const konce = [0, 1].map((u) => (c) => (i, j) => bod(c, u, smes(t0, t1, i), smes(z0, z1, j)));
	const g = [...strany.map((f) => [sit(m, 1, f(krivka)), f]), ...konce.map((f) => [sit(1, 1, f(krivka)), f])];
	for (const [q] of g) n.pridej(id, q, mat, { v });
	return (c) => g.forEach(([q, f]) => prepis(q, f(c)));
}
const obdelnik = (x0, y0, x1, y1, r) => { const s = new Shape(); s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.quadraticCurveTo(x1, y0, x1, y0 + r); s.lineTo(x1, y1 - r); s.quadraticCurveTo(x1, y1, x1 - r, y1); s.lineTo(x0 + r, y1); s.quadraticCurveTo(x0, y1, x0, y1 - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0); return s; };
const kvadr = (x0, x1, y0, y1, z0, z1) => new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
const svisly = (r, y0, y1, x = 0, z = 0) => new CylinderGeometry(r, r, y1 - y0, 28).translate(x, (y0 + y1) / 2, z);
function platno(w, h) { const e = document.createElement('canvas'); e.width = w; e.height = h; const c = e.getContext('2d'); c.textAlign = 'center'; c.textBaseline = 'middle'; const t = new CanvasTexture(e); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return { c, t }; }
const barvaCisla = (t) => (t < 0 ? '#1864ab' : t > 0 ? '#c92a2a' : INK);
const pojmenuj = (nazev, o) => { o.name = nazev; return o; };

/** Jádro v kroku nevybrané díly silně zešedí; tady stačí méně, ať zůstane čitelná stupnice, ručička i displej. */
function barvy(n) {
	const vse = [];
	return { material: (id, b, o) => { const m = n.material(id, b, { oboustranny: true, ...o }); vse.push([id, m]); return m; }, zmirni(s, ostre) { if (s.vybrane.length) for (const [id, m] of vse) if (!s.vybrane.includes(id)) m.color.copy(m.userData.barva).lerp(SEDA, ostre.includes(id) ? 0 : 0.3); else if (['displej', 'rucicka', 'mene', 'kontakty'].includes(id)) m.emissiveIntensity = 0; // tmavé a šedé díly by svit přebarvil
		 } };
}
/** Tabule za modelem: je vidět jen ve složeném stavu, do záběru se nepočítá. */
const tabule = (n, x0, x1, y0, y1, z) => n.efekt(pojmenuj('tabule', new Mesh(new ExtrudeGeometry(obdelnik(x0, y0, x1, y1, 0.2), { depth: 0.08, bevelEnabled: false }).translate(0, 0, z - 0.08), new MeshStandardMaterial({ color: '#e7dcc3', roughness: 0.9 }))));
const slozeny = (s) => s.rozlozeni < 0.03;

// ── tři teploměry ───────────────────────────────────────────────────────────
const TX = -3.05, C = [0.35, 0.02], DX = 3.5; // osa trubičky, střed kruhové stupnice, osa hrotu s čidlem
function stavbaTeplomeru(n) {
	const B = barvy(n), P = V.KAPALINA;
	const deska = tabule(n, -3.8, 4.65, -2.72, 2.42, -0.6);

	// kapalinový: stupnice je v rovině osy trubičky, aby se čtení nezměnilo ani při pohledu ze strany
	const papir = B.material('stupnice', '#fdfcf7', { kov: 0, drsnost: 0.9 }), potisk = B.material('stupnice', '#ffffff', { kov: 0, drsnost: 0.9 });
	const x0 = TX + 0.18, x1 = TX + 1.26, y0 = -2.55, y1 = 2.3, PX = 420, st = platno(Math.round((x1 - x0) * PX), Math.round((y1 - y0) * PX)), { c } = st, naY = (y) => (y1 - y) * PX;
	c.fillStyle = '#fdfcf7'; c.fillRect(0, 0, 9999, 9999); c.fillStyle = INK;
	for (let t = P.od; t <= P.do; t++) { const d = t % 10 ? (t % 5 ? 0.13 : 0.21) : 0.32, w = (t % 10 ? (t % 5 ? 0.012 : 0.018) : 0.032) * PX; c.fillStyle = INK; c.fillRect(0, naY(V.vyskaSloupce(t)) - w / 2, d * PX, w); if (t % 10 === 0) { c.fillStyle = barvaCisla(t); c.font = `bold ${0.33 * PX}px Arial, sans-serif`; c.fillText(V.napis(t), 0.71 * PX, naY(V.vyskaSloupce(t)) + 4); } }
	c.fillStyle = INK; c.font = `bold ${0.3 * PX}px Arial, sans-serif`; c.fillText('°C', 0.71 * PX, naY(-1.95));
	potisk.map = st.t;
	n.pridej('stupnice', kvadr(x0, x1, y0, y1, -0.5, -0.004), papir);
	pojmenuj('stupnice', n.pridej('stupnice', new PlaneGeometry(x1 - x0, y1 - y0).translate((x0 + x1) / 2, (y0 + y1) / 2, 0), potisk));
	// sklo: zadní půlka s plochou řezu; nádobka dole, tenká trubička nahoře
	const sklo = B.material('sklo', '#a5d8ff', { kov: 0, drsnost: 0.25 }), vnitrek = B.material('sklo', '#eaf6ff', { kov: 0, drsnost: 0.5 }), rezSkla = B.material('sklo', '#5faee3', { kov: 0, drsnost: 0.6 });
	const NY = -2.02, obrys = (r, R, vrch) => { const b = [], a1 = Math.acos(r / R); for (let i = 0; i <= 24; i++) { const a = -PUL + ((a1 + PUL) * i) / 24; b.push(new Vector2(R * Math.cos(a), NY + R * Math.sin(a))); } b.push(new Vector2(r, vrch)); return b; };
	const venku = [...obrys(0.165, 0.38, 2.12), new Vector2(0.1, 2.19), new Vector2(0, 2.21)], uvnitr = [...obrys(0.078, 0.3, 2.05), new Vector2(0, 2.05)];
	for (const [b, m] of [[venku, sklo], [uvnitr, vnitrek]]) n.pridej('sklo', new LatheGeometry(b, 32, PUL, Math.PI).translate(TX, 0, 0), m);
	const cely = (b) => [...b, ...b.slice(1, -1).reverse().map((p) => new Vector2(-p.x, p.y))], tvarSkla = new Shape(cely(venku)); tvarSkla.holes.push(new Path(cely(uvnitr)));
	n.pridej('sklo', new ShapeGeometry(tvarSkla).translate(TX, 0, 0.003), rezSkla);
	const lih = B.material('lih', BARVY.lih, { kov: 0, drsnost: 0.35 });
	n.pridej('lih', new LatheGeometry([...obrys(0.068, 0.285, -1.6), new Vector2(0, -1.6)], 32).translate(TX, 0, 0), lih);
	const sloupec = pojmenuj('sloupec', n.skupina('lih')); sloupec.position.set(TX, -1.7, 0); n.pridej('lih', svisly(0.068, 0, 1), lih, { v: sloupec });

	// bimetalový: kruhová stupnice jako prstenec, v otvoru je vidět stočený pásek
	const kov = B.material('kruh', '#adb5bd', { kov: 0.4, drsnost: 0.4 }), dno = B.material('kruh', '#dfe5ea', { kov: 0, drsnost: 0.9 }), kruh = B.material('kruh', '#ffffff', { kov: 0, drsnost: 0.9 });
	const R0 = 1.22, R1 = 1.98, ZK = 0.2, K = platno(2048, 2048), q = 1024 / R1; K.c.fillStyle = '#fdfcf7'; K.c.fillRect(0, 0, 2048, 2048); K.c.translate(1024, 1024);
	for (let t = V.KRUH.od; t <= V.KRUH.do; t++) { const a = V.uhelRucicky(t) * RAD, d = t % 10 ? (t % 5 ? 0.11 : 0.15) : 0.19, w = t % 10 ? (t % 5 ? 0.014 : 0.02) : 0.036; K.c.save(); K.c.rotate(a); K.c.fillStyle = INK; K.c.fillRect((-w / 2) * q, -(1.27 + d) * q, w * q, d * q); K.c.restore(); if (t % 10 === 0) { K.c.fillStyle = barvaCisla(t); K.c.font = `bold ${0.26 * q}px Arial, sans-serif`; K.c.fillText(V.napis(t), 1.7 * q * Math.sin(a), -1.7 * q * Math.cos(a) + 4); } }
	K.c.fillStyle = INK; K.c.font = `bold ${0.3 * q}px Arial, sans-serif`; K.c.fillText('°C', 0, 1.62 * q); kruh.map = K.t;
	const doC = (g) => g.translate(C[0], C[1], 0);
	pojmenuj('kruhova-stupnice', n.pridej('kruh', doC(new RingGeometry(R0, R1, 96).translate(0, 0, ZK)), kruh)); n.pridej('kruh', doC(new CircleGeometry(R1, 96).translate(0, 0, -0.3)), dno);
	for (const r of [R0, R1 + 0.05]) n.pridej('kruh', doC(new CylinderGeometry(r, r, ZK + 0.3 - 0.004, 96, 1, true).rotateX(PUL).translate(0, 0, (ZK - 0.3) / 2)), r === R0 ? dno : kov);
	n.pridej('kruh', doC(new TorusGeometry(R1 + 0.02, 0.07, 12, 96).translate(0, 0, ZK)), kov); n.pridej('kruh', doC(kvadr(-0.12, 0.12, -R0 - 0.02, -V.SPIRALA.ven - 0.03, -0.16, 0.14)), kov); // úchyt vnějšího konce pásku
	const W = V.SPIRALA.vrstva, spirala = n.skupina('pasek'); spirala.position.set(C[0], C[1], 0);
	const vic = B.material('pasek', BARVY.vic, { kov: 0.2, drsnost: 0.5 }), mene = B.material('pasek', BARVY.mene, { kov: 0.35, drsnost: 0.45 }), s0 = V.spirala(V.ROZSAH.zacatek);
	// kov, který se roztahuje víc, je uvnitř závitů: teplem se pásek odmotává
	const vrstvy = [pas(n, 'pasek', vic, 180, [-W, 0], [-0.12, 0.1], s0, spirala), pas(n, 'pasek', mene, 180, [0, W], [-0.12, 0.1], s0, spirala)];
	const rucicka = pojmenuj('rucicka', n.skupina('rucicka')), tmava = B.material('rucicka', '#343a40', { kov: 0.2, drsnost: 0.5 }); rucicka.position.set(C[0], C[1], 0);
	const hrot = new Shape(); hrot.moveTo(-0.06, -0.42); hrot.lineTo(0.06, -0.42); hrot.lineTo(0.055, 0.3); hrot.lineTo(0.012, 1.42); hrot.lineTo(-0.012, 1.42); hrot.lineTo(-0.055, 0.3);
	n.pridej('rucicka', new ExtrudeGeometry(hrot, { depth: 0.03, bevelEnabled: false }).translate(0, 0, ZK + 0.02), tmava, { v: rucicka }); n.pridej('rucicka', new CylinderGeometry(0.13, 0.13, 0.07, 28).rotateX(PUL).translate(0, 0, ZK + 0.05), tmava, { v: rucicka }); n.pridej('rucicka', new CylinderGeometry(0.1, 0.1, ZK + 0.16, 24).rotateX(PUL).translate(0, 0, (ZK - 0.16) / 2), tmava, { v: rucicka });
	const rameno = pojmenuj('konec-pasku', n.skupina('rucicka')); rameno.position.set(C[0], C[1], 0); n.pridej('rucicka', kvadr(0, V.SPIRALA.dovnitr, -0.04, 0.04, -0.1, 0.08), tmava, { v: rameno }); // spojení konce pásku s ručičkou

	// digitální: hrot je rozříznutý, uvnitř čidlo s drátky
	const plast = B.material('displej', '#495057', { kov: 0.05, drsnost: 0.6 }), trubka = B.material('displej', '#ced4da', { kov: 0.5, drsnost: 0.35 }), dutina = B.material('displej', '#f1f3f5', { kov: 0, drsnost: 0.8 }), rezT = B.material('displej', '#868e96', { kov: 0, drsnost: 0.7 }), sklicko = B.material('displej', '#ffffff', { kov: 0, drsnost: 0.6 });
	n.pridej('displej', new ExtrudeGeometry(obdelnik(DX - 0.95, 0.9, DX + 0.95, 2.3, 0.18), { depth: 0.5, bevelEnabled: false }).translate(0, 0, -0.3), plast);
	const L = platno(660, 340); sklicko.map = L.t; pojmenuj('displej', n.pridej('displej', new PlaneGeometry(1.65, 0.85).translate(DX, 1.65, 0.206), sklicko));
	const kreslD = (t) => { L.c.fillStyle = '#dbe4c9'; L.c.fillRect(0, 0, 660, 340); L.c.fillStyle = '#1b1f17'; L.c.font = 'bold 200px Arial, sans-serif'; L.c.fillText(V.stupne(t), 330, 180, 630); L.t.needsUpdate = true; };
	const dolu = (r, d) => [new Vector2(0, d), new Vector2(r * 0.6, d + 0.06), new Vector2(r, d + 0.24), new Vector2(r, 0.9)], ven = dolu(0.24, -1.95), dov = dolu(0.18, -1.88);
	for (const [b, m] of [[ven, trubka], [dov, dutina]]) n.pridej('displej', new LatheGeometry(b, 32, PUL, Math.PI).translate(DX, 0, 0), m);
	const rt = new Shape([...ven, ...ven.slice(1).reverse().map((p) => new Vector2(-p.x, p.y))]), otvor = [...dov.slice(0, 3), new Vector2(0.18, 0.89)]; rt.holes.push(new Path([...otvor, ...otvor.slice(1).reverse().map((p) => new Vector2(-p.x, p.y))]));
	n.pridej('displej', new ShapeGeometry(rt).translate(DX, 0, 0.003), rezT);
	const zelena = B.material('cidlo', BARVY.cidlo, { kov: 0, drsnost: 0.5 }), drat = B.material('cidlo', '#e8590c', { kov: 0.2, drsnost: 0.5 }), drat2 = B.material('cidlo', '#1971c2', { kov: 0.2, drsnost: 0.5 });
	n.pridej('cidlo', new CylinderGeometry(0.115, 0.115, 0.34, 24).translate(DX, -1.57, 0), zelena); n.pridej('cidlo', svisly(0.028, -1.41, 0.9, DX - 0.06), drat); n.pridej('cidlo', svisly(0.028, -1.41, 0.9, DX + 0.06), drat2);

	for (const [t, x] of [['kapalinový', TX + 0.42], ['bimetalový', C[0]], ['digitální', DX]]) n.popisek(t, [x, 2.88, 0], INK, slozeny);
	let ted = null, cislo = null;
	return {
		ukaz(t) {
			if (t === ted) return; ted = t;
			sloupec.scale.y = V.vyskaSloupce(t) + 1.7; rucicka.rotation.z = -V.uhelRucicky(t) * RAD;
			const k = V.spirala(t); vrstvy.forEach((z) => z(k)); rameno.rotation.z = k.konec;
			if (V.stupne(t) !== cislo) { cislo = V.stupne(t); kreslD(t); }
		},
		vzdy(s) { deska.visible = slozeny(s); B.zmirni(s, ['stupnice', 'kruh', 'rucicka', 'displej', 'lih']); },
	};
}

function teplomery(n) {
	const M = stavbaTeplomeru(n), Z = V.ROZSAH, kroky = popisPro('teplomery').kroky, koren = n.platno.closest('[data-m3]'), $ = (j) => koren.querySelector(`[data-te=${j}]`), posuv = $('posuvnik'), udaj = $('udaj'), radek = $('stav');
	const m = (pamet.teplomery ??= { t: Z.zacatek, cil: Z.zacatek, smer: 1 });
	let faze = null, cekej = 0, novy = false, drzi = false, jel = false, vzduch = null, zmenaKroku = false;
	posuv.addEventListener('input', () => { m.cil = Number(posuv.value); faze = null; zmenaKroku = true; n.zrusKrok(); n.zmena(); });
	for (const [d, b] of [['pointerdown', true], ['pointerup', false], ['pointercancel', false]]) posuv.addEventListener(d, () => { drzi = b; });
	const obnov = (s) => {
		const dt = s.dt || 0, k = kroky[s.krok], predtim = m.t; let veta;
		if (zmenaKroku) { zmenaKroku = false; s.bezi = false; } // posuvník převezme řízení
		if (!k) faze = null; else if (novy) { faze = 'zacatek'; cekej = 0.35; }
		novy = false;
		if (k && s.omezeny && faze !== 'hotovo') { m.t = m.cil = k.do; faze = 'hotovo'; s.bezi = false; }
		if (k && s.bezi && faze === 'zacatek') { m.cil = k.od; m.t = V.dojed(m.t, k.od, dt, 75); if (m.t === k.od && (cekej -= dt) <= 0) faze = 'hraje'; veta = `Začínáme od ${V.stupne(k.od)}.`; }
		else if (k && s.bezi && faze === 'hraje') { m.cil = k.do; m.t = V.dojed(m.t, k.do, dt, 8); if (m.t === k.do) { faze = 'hotovo'; s.bezi = false; } }
		else if (s.bezi) { // chod: vzduch se střídavě otepluje a ochlazuje
			if (m.t >= V.CHOD.do) m.smer = -1; else if (m.t <= V.CHOD.od) m.smer = 1;
			m.t += m.smer * V.CHOD.rychlost * dt; m.cil = Math.round(m.t); veta = m.smer > 0 ? 'Vzduch se otepluje. Teploměry se zahřívají.' : 'Vzduch se ochlazuje. Teploměry se ochlazují.';
		} else {
			if (jel && faze !== 'hotovo') m.cil = Math.round(m.t);
			m.t = s.omezeny ? m.cil : V.dojed(m.t, m.cil, dt);
		}
		jel = s.bezi; M.ukaz(m.t); M.vzdy(s);
		veta ??= m.t === m.cil ? vetaTeplomery(m.t) : m.cil > m.t ? 'Teploměry se zahřívají.' : 'Teploměry se ochlazují.';
		if (radek.textContent !== veta) radek.textContent = veta;
		if (m.cil !== vzduch) { vzduch = m.cil; udaj.textContent = V.stupne(vzduch); posuv.setAttribute('aria-valuetext', V.stupne(vzduch)); if (!drzi) posuv.value = vzduch; }
		return m.t !== m.cil || m.t !== predtim;
	};
	return { obnov, novyKrok() { novy = true; }, dohrano: () => faze === 'hotovo' };
}

// ── termostat ───────────────────────────────────────────────────────────────
const PX = -2.7, HX = [-1.75, 0.7], HY = 1.3, RY = 1.2, U = 0.955; // začátek pásku, topné těleso, výška ramene, místo kontaktu na pásku
function stavbaTermostatu(n) {
	const B = barvy(n), D = 0.16, posun = (uhel) => { const o = V.oblouk(uhel); return (u) => { const [x, y, a, b] = o(u); return [PX + x, y, a, b]; }; };
	const deska = tabule(n, -4.35, 3.6, -1.75, 2.75, -0.75);
	const vic = B.material('vic', BARVY.vic, { kov: 0.2, drsnost: 0.5 }), mene = B.material('mene', BARVY.mene, { kov: 0.35, drsnost: 0.45 }), vrstvy = [pas(n, 'vic', vic, 60, [0, D], [-0.36, 0.36], posun(0)), pas(n, 'mene', mene, 60, [-D, 0], [-0.36, 0.36], posun(0))];
	// kontakty: jeden na pásku, druhý na šroubu, který posouvá kolečko
	const stribro = B.material('kontakty', '#dee2e6', { kov: 0.55, drsnost: 0.3 }), dolni = pojmenuj('kontakt-dolni', n.skupina('kontakty', { rozlozeni: [-0.9, -0.35, 0] })), horni = pojmenuj('kontakt-horni', n.skupina('kontakty'));
	n.pridej('kontakty', new SphereGeometry(0.15, 28, 18), stribro, { v: dolni });
	const kx = posun(0)(U)[0]; n.pridej('kontakty', svisly(0.2, 0, 0.13), stribro, { v: horni }); n.pridej('kontakty', svisly(0.075, 0.1, 1.62), stribro, { v: horni });
	n.pridej('kontakty', kvadr(kx - 0.28, 3.1, RY - 0.1, RY + 0.1, -0.16, 0.16), stribro); n.pridej('kontakty', kvadr(2.86, 3.1, RY - 0.22, RY + 0.22, -0.74, 0.16), stribro);
	const kolecko = pojmenuj('kolecko', n.skupina('kolecko')), modra = B.material('kolecko', '#4dabf7', { kov: 0, drsnost: 0.5 }), znacka = B.material('kolecko', '#1864ab', { kov: 0, drsnost: 0.6 });
	n.pridej('kolecko', svisly(0.4, 1.56, 1.84), modra, { v: kolecko }); for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * Math.PI; n.pridej('kolecko', new BoxGeometry(0.07, 0.28, 0.07).rotateY(-a).translate(0.4 * Math.cos(a), 1.7, 0.4 * Math.sin(a)), i ? modra : znacka, { v: kolecko }); } n.pridej('kolecko', kvadr(0, 0.38, 1.84, 1.86, -0.05, 0.05), znacka, { v: kolecko });
	// topné těleso: spirála
	const hrej = B.material('teleso', '#565e66', { kov: 0.3, drsnost: 0.5 }), Z = 9, [h0, h1] = HX;
	class Cara extends Curve { getPoint(u, b = new Vector3()) { const a = u * Z * 2 * Math.PI; return b.set(h0 + (h1 - h0) * u, HY - 0.24 * Math.cos(a), 0.24 * Math.sin(a)); } }
	n.pridej('teleso', new TubeGeometry(new Cara(), 300, 0.062, 10), hrej); for (const x of HX) n.pridej('teleso', kvadr(x - 0.05, x + 0.05, HY - 0.3, HY - 0.18, -0.08, 0.08), hrej);
	// vodiče a držák
	const cu = B.material('vodice', '#c92a2a', { kov: 0, drsnost: 0.5 }), lezi = (x0, x1, y) => n.pridej('vodice', new CylinderGeometry(0.065, 0.065, x1 - x0, 18).rotateZ(PUL).translate((x0 + x1) / 2, y, 0), cu), w0 = HY - 0.24;
	lezi(-4.05, -3.25, 0); lezi(-4.05, h0, w0); lezi(h1, kx - 0.28, w0); for (const y of [0, w0]) n.pridej('vodice', new CylinderGeometry(0.13, 0.13, 0.2, 24).rotateZ(PUL).translate(-4.1, y, 0), cu);
	const drevo = B.material('drzak', '#b08043', { kov: 0, drsnost: 0.8 }); n.pridej('drzak', kvadr(-3.25, PX + 0.02, D, 0.45, -0.5, 0.5), drevo); n.pridej('drzak', kvadr(-3.25, PX + 0.02, -0.45, -D, -0.5, 0.5), drevo); n.pridej('drzak', kvadr(-3.25, PX, -D, D, -0.5, 0.5), drevo);

	// proud: kuličky jdou obvodem, dokud je sepnutý
	const POCET = 30, kulicky = pojmenuj('proud', n.efekt(new InstancedMesh(new SphereGeometry(0.085, 14, 10), new MeshBasicMaterial({ color: '#ffd43b' }), POCET))), obrys = pojmenuj('proud-obrys', n.efekt(new InstancedMesh(new SphereGeometry(0.115, 14, 10), new MeshBasicMaterial({ color: INK }), POCET))), mat = new Matrix4();
	kulicky.frustumCulled = obrys.frustumCulled = false;
	const cesta = (uhel, dy) => { const p = posun(uhel), b = [[-4.1, 0, 0.17], [-3.24, 0, 0.12], [-3.24, 0, 0], [PX, 0, 0], [PX, 0, 0.42]]; for (let i = 0; i <= 14; i++) b.push([...p((U * i) / 14).slice(0, 2), 0.42]); return [...b, [kx, dy, 0.25], [kx, RY, 0.25], [kx - 0.28, w0, 0.25], [h1, w0, 0.12], [h1 - 0.12, HY, 0.3], [h0 + 0.12, HY, 0.3], [h0, w0, 0.12], [-4.1, w0, 0.17]]; };
	n.popisek('sepnuto', [2.95, 0.42, 0.2], '#1b5e20', (s) => slozeny(s) && zapnuto); n.popisek('rozpojeno', [2.95, 0.42, 0.2], '#a61e1e', (s) => slozeny(s) && !zapnuto); n.popisek('přívod proudu', [-3.75, 0.74, 0.2], INK, slozeny);
	let klic = null, zapnuto = true, proud = 0;
	return {
		ukaz(m, s) {
			const uhel = V.uhelPasku(m), nast = V.uhelVolny(m.nastavena), k = uhel.toFixed(5) + nast.toFixed(5); zapnuto = V.sepnuto(m);
			const mista = (a) => { const [x, y, p, q] = posun(a)(U); return [x + p * (D + 0.05), y + q * (D + 0.05)]; }, dy = mista(nast)[1] + 0.15;
			if (k !== klic) { klic = k; const c = posun(uhel); vrstvy.forEach((z) => z(c)); dolni.position.set(...mista(uhel), 0); horni.position.set(kx, dy, 0); kolecko.position.set(kx, dy, 0); kolecko.rotation.y = -((m.nastavena - V.TERMOSTAT.stred) / 25) * Math.PI; }
			deska.visible = slozeny(s); B.zmirni(s, ['kontakty', 'vic', 'mene']);
			const z = V.jeTeple(m), mimo = s.vybrane.length && !s.vybrane.includes('teleso'); hrej.color.copy(hrej.userData.barva).lerp(ZHNE, z); if (mimo) hrej.color.lerp(SEDA, 0.15); hrej.emissive.copy(ZHNE); hrej.emissiveIntensity = z * 0.75 + (s.vybrane.includes('teleso') ? 0.15 : 0);
			if (s.bezi) proud += s.dt || 0;
			kulicky.visible = obrys.visible = zapnuto && slozeny(s);
			if (!kulicky.visible) return;
			const b = cesta(uhel, dy), d = [0]; for (let i = 1; i < b.length; i++) d.push(d[i - 1] + Math.hypot(b[i][0] - b[i - 1][0], b[i][1] - b[i - 1][1]) + 1e-6);
			const cela = d[d.length - 1];
			for (let i = 0, j = 1; i < POCET; i++) { const x = ((i + ((proud * 1.3) / (cela / POCET)) % 1) / POCET) * cela; while (d[j] < x) j++; const B0 = b[j - 1], B1 = b[j]; const e = (x - d[j - 1]) / (d[j] - d[j - 1]), [px, py, pz] = B0.map((q, l) => q + (B1[l] - q) * e); for (const [o, dz] of [[kulicky, 0], [obrys, -0.05]]) o.setMatrixAt(i, mat.makeScale(1, 1, 0.4).setPosition(px, py, pz + dz)); }
			kulicky.instanceMatrix.needsUpdate = obrys.instanceMatrix.needsUpdate = true;
		},
	};
}

function termostat(n) {
	const M = stavbaTermostatu(n), osa = V.casovaOsa(), N = V.TERMOSTAT.nastaveni, koren = n.platno.closest('[data-m3]'), $ = (j) => koren.querySelector(`[data-te=${j}]`), posuv = $('posuvnik'), radek = $('stav'), pruh = $('teplota'), znacka = $('znacka');
	const p = (pamet.termostat ??= { m: V.novyTermostat(), cil: N.zacatek }), VEL = ['teleso', 'vzduch', 'pasek', 'nastavena'];
	let faze = null, u = 0, od = null, novy = false, drzi = false, hodnota = null;
	posuv.addEventListener('input', () => { p.cil = Number(posuv.value); faze = null; n.zrusKrok(); n.zmena(); });
	for (const [d, b] of [['pointerdown', true], ['pointerup', false], ['pointercancel', false]]) posuv.addEventListener(d, () => { drzi = b; });
	const obnov = (s) => {
		const dt = s.dt || 0, k = V.KROKY_TERMOSTATU[s.krok], m = p.m; let veta;
		if (!k) faze = null; else if (novy) { faze = 'zacatek'; u = 0; od = { ...m }; p.cil = osa[s.krok].od.nastavena; }
		novy = false;
		if (k && s.omezeny && faze !== 'hotovo') { Object.assign(m, osa[s.krok].do); faze = 'hotovo'; s.bezi = false; }
		if (k && s.bezi && faze === 'zacatek') { // krátký přejezd do stavu, ve kterém krok začíná
			const c = osa[s.krok].od, stejny = VEL.every((v) => Math.abs(c[v] - od[v]) < 1); u = stejny ? 1 : Math.min(1, u + dt / 0.6);
			for (const v of VEL) m[v] = od[v] + (c[v] - od[v]) * u * u * (3 - 2 * u);
			if (u === 1) faze = 'hraje'; else veta = 'Nastavujeme začátek kroku.';
		} else {
			const r = p.cil - m.nastavena; m.nastavena = s.omezeny || Math.abs(r) < 90 * dt ? p.cil : m.nastavena + Math.sign(r) * 90 * dt;
			if (s.bezi) { const pred = { ...m }; V.posunTermostat(m, dt * (k ? TEMPO_KROKU : 1)); if (k && k.konec(m, pred)) { faze = 'hotovo'; s.bezi = false; } }
		}
		M.ukaz(m, s);
		veta ??= vetaTermostat(V.sepnuto(m), s.bezi);
		if (radek.textContent !== veta) radek.textContent = veta;
		pruh.style.width = Math.max(3, V.naPruhu(m.pasek)).toFixed(1) + '%'; znacka.style.left = V.naPruhu(m.nastavena).toFixed(1) + '%';
		if (p.cil !== hodnota) { hodnota = p.cil; if (!drzi) posuv.value = hodnota; posuv.setAttribute('aria-valuetext', hodnota < N.zacatek ? 'nižší' : hodnota > N.zacatek ? 'vyšší' : 'střední'); }
		return m.nastavena !== p.cil;
	};
	return { obnov, novyKrok() { novy = true; }, dohrano: () => faze === 'hotovo' };
}

// ── společné ────────────────────────────────────────────────────────────────
const ZABER = {
	teplomery: [[[-3.8, -2.72, -0.5], [4.65, 2.9, 0.3]], [[-5.3, -3.45, -0.5], [6.1, 3.25, 0.3]]],
	termostat: [[[-4.35, -1.75, -0.5], [3.6, 2.75, 0.5]], [[-4.9, -2.4, -0.5], [4.6, 3.75, 0.5]]],
};
export function modelPro(nastaveni = 'teplomery') {
	let t = 0, chod;
	const [a, b] = ZABER[nastaveni];
	return {
		...popisPro(nastaveni), rychlost: 0.5,
		postav(n) { chod = (nastaveni === 'termostat' ? termostat : teplomery)(n); return (s) => { t = s.rozlozeni; return chod.obnov(s); }; },
		zaber: () => a.map((q, i) => q.map((x, k) => x + (b[i][k] - x) * t)),
		pripoj({ scena, karta }) {
			const krok = scena.krok, spustit = scena.chod;
			scena.krok = (i) => { chod.novyKrok(); krok(i); }; // i opakované klepnutí na tentýž krok ho přehraje znovu
			scena.chod = (b) => { if (b && scena.stav.krok >= 0 && chod.dohrano()) { scena.vyber(null); karta(); } spustit(b); }; // dohraný krok už nemá co hrát, dál jde volný chod
		},
	};
}
export const model = modelPro();
